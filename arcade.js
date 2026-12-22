'use strict';
/* Nabeel Arcade client. Authentication is Google via Supabase Auth.
   Local IndexedDB stores unfinished plays; only a verified Auth session can sync them. */
const Arcade = (() => {
  const API = () => (window.ARCADE_CONFIG || {}).API_URL;
  const cfg = () => window.ARCADE_CONFIG || {};
  let dbp = null, authClient = null, busy = false;
  function auth() {
    if (authClient) return authClient;
    if (!window.supabase || !cfg().SUPABASE_ANON_KEY || cfg().SUPABASE_ANON_KEY.startsWith('PASTE_')) return null;
    authClient = window.supabase.createClient(cfg().SUPABASE_URL, cfg().SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    return authClient;
  }
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('nabeel-arcade', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' });
        if (!d.objectStoreNames.contains('runs')) d.createObjectStore('runs', { keyPath: 'submission_id' });
        if (!d.objectStoreNames.contains('cache')) d.createObjectStore('cache', { keyPath: 'k' });
      };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(store, mode, fn) {
    return open().then(db => new Promise((res, rej) => {
      const t=db.transaction(store,mode), out=fn(t.objectStore(store));
      t.oncomplete=()=>res(out && 'result' in out ? out.result : undefined);
      t.onerror=t.onabort=()=>rej(t.error);
    }));
  }
  const uuid=()=>crypto.randomUUID();
  const emit=(n,d)=>dispatchEvent(new CustomEvent(n,{detail:d}));
  const getMeta=k=>tx('meta','readonly',s=>s.get(k)).then(r=>r?r.v:undefined);
  const setMeta=(k,v)=>tx('meta','readwrite',s=>s.put({k,v}));
  const getCache=k=>tx('cache','readonly',s=>s.get(k)).then(r=>r||null);
  const setCache=(k,v)=>tx('cache','readwrite',s=>s.put({k,v,t:Date.now()}));
  const allRuns=()=>tx('runs','readonly',s=>s.getAll()).then(x=>x||[]);
  async function session() {
    const a=auth(); if(!a) return null;
    const {data,error}=await a.auth.getSession(); if(error) throw error;
    return data.session || null;
  }
  async function api(body, needsAuth=true) {
    const a=auth(), s=await session().catch(()=>null);
    if(needsAuth && !s) throw new Error('Sign in with Google to sync your player profile.');
    const headers={'Content-Type':'application/json','apikey':cfg().SUPABASE_ANON_KEY};
    if(s) headers.Authorization='Bearer '+s.access_token;
    const r=await fetch(API(),{method:'POST',headers,body:JSON.stringify(body)});
    let json={}; try{json=await r.json();}catch(e){}
    return {ok:r.ok,status:r.status,json};
  }
  async function signInWithGoogle() {
    const a=auth(); if(!a) return {ok:false,error:'Add the Supabase publishable key to config.js first.'};
    const {error}=await a.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
    return error ? {ok:false,error:error.message} : {ok:true};
  }
  async function deleteAccount(){\n    const r=await api({action:'delete_account',confirm:'DELETE'});\n    if(!r.ok)return{ok:false,error:r.json.error||'Account deletion failed.'};\n    const a=auth();if(a)await a.auth.signOut();\n    await tx('runs','readwrite',s=>s.clear());await tx('meta','readwrite',s=>s.clear());await tx('cache','readwrite',s=>s.clear());\n    emit('arcade-auth-changed',{});return{ok:true};\n  }\n  async function signOut() {
    const a=auth(); if(a) await a.auth.signOut();
    await setMeta('player',null); emit('arcade-auth-changed',{}); return true;
  }
  const getPlayer=()=>getMeta('player');
  async function resolveAccount(nickname) {
    const s=await session(); if(!s) return {ok:false,error:'Sign in with Google first.'};
    const r=await api({action:'register',nickname:nickname || ''});
    if(r.status===400 && r.json.error==='nickname_required') return {ok:false,needsNickname:true};
    if(!r.ok) return {ok:false,error:r.json.error==='nickname_taken'?'That nickname is already taken. Choose another one.':(r.json.error||'Could not load your player profile.')};
    const p={pid:r.json.player.player_id,nick:r.json.player.nickname};
    await setMeta('player',p); emit('arcade-auth-changed',{}); sync();
    return {ok:true,player:p};
  }
  async function register(nickname) { return resolveAccount(nickname); }
  async function catalog() {
    const c=await getMeta('catalog').catch(()=>null);
    return c&&c.achievements&&c.achievements.length?c:{games:window.ARCADE_GAMES,achievements:window.ARCADE_ACHIEVEMENTS};
  }
  async function refreshCatalog() {
    try { const r=await api({action:'hub'},false); if(r.ok&&r.json.achievements){await setMeta('catalog',{games:r.json.games,achievements:r.json.achievements});return true;} }catch(e){}
    return false;
  }
  function stats(runs) {
    const best={},per={}; for(const r of runs){const k=r.game_id+'|'+r.difficulty;best[k]=Math.max(best[k]||0,r.score);per[r.game_id]=(per[r.game_id]||0)+1;}
    return {total:runs.length,tried:Object.keys(per).length,per,best};
  }
  function ruleMet(rule,st) {
    if(rule.type==='total_plays')return st.total>=rule.count;
    if(rule.type==='games_tried')return st.tried>=rule.count;
    if(rule.type==='plays')return (st.per[rule.game]||0)>=rule.count;
    if(rule.type==='score')return Object.keys(st.best).some(k=>{const[g,d]=k.split('|');return(!rule.game||g===rule.game)&&(!rule.difficulty||d===rule.difficulty)&&st.best[k]>=rule.min;});
    return false;
  }
  async function unlockedKey(){const s=await session().catch(()=>null);return 'unlocked|'+(s?s.user.id:'anonymous');}
  async function unlockedMap(){const k=await unlockedKey();return(await getMeta(k).catch(()=>null))||{};}
  async function checkLocal(){
    const s=await session().catch(()=>null); if(!s)return [];
    const[runs,cat,have]=await Promise.all([allRuns(),catalog(),unlockedMap()]),owned=runs.filter(r=>r.owner_auth_id===s.user.id),st=stats(owned),fresh=[];
    for(const a of cat.achievements)if(!have[a.achievement_id]&&ruleMet(a.rule,st)){have[a.achievement_id]=Date.now();fresh.push(a.achievement_id);}
    if(fresh.length)await setMeta(await unlockedKey(),have);return fresh;
  }
  async function recordRun(game_id,difficulty,score){
    const current=await session().catch(()=>null);
    if(!current) throw new Error('Sign in with Google before saving scores.');
    await tx('runs','readwrite',s=>s.put({submission_id:uuid(),owner_auth_id:current.user.id,game_id,difficulty,score,created_at:new Date().toISOString(),status:'pending'}));
    const fresh=await checkLocal();if(fresh.length)emit('arcade-unlocked',fresh);emit('arcade-sync',{});sync();return fresh;
  }
  const pendingCount=()=>session().then(s=>s?allRuns().then(l=>l.filter(r=>r.status==='pending'&&r.owner_auth_id===s.user.id).length):0).catch(()=>0);
  async function markRuns(ids,status){
    return tx('runs','readwrite',s=>{ids.forEach(id=>{const g=s.get(id);g.onsuccess=()=>{if(g.result){g.result.status=status;s.put(g.result);}};});});
  }
  async function sync(){
    if(!navigator.onLine||busy||!auth())return;
    busy=true;
    try{
      const s=await session();if(!s)return;
      let pend=(await allRuns()).filter(r=>r.status==='pending' && r.owner_auth_id===s.user.id).sort((a,b)=>a.created_at.localeCompare(b.created_at));
      while(pend.length){
        const batch=pend.slice(0,25);let resp;
        try{resp=await api({action:'sync',scores:batch.map(r=>({submission_id:r.submission_id,game_id:r.game_id,difficulty:r.difficulty,score:r.score}))});}
        catch(e){break;}
        if(!resp.ok)break;
        const results=resp.json.results||{};
        await markRuns(batch.filter(r=>results[r.submission_id]==='ok').map(r=>r.submission_id),'synced');
        await markRuns(batch.filter(r=>results[r.submission_id]==='rejected').map(r=>r.submission_id),'rejected');
        const have=await unlockedMap(),fresh=[];
        for(const id of(resp.json.unlocked||[]))if(!have[id]){have[id]=Date.now();fresh.push(id);}
        if(fresh.length){await setMeta(await unlockedKey(),have);emit('arcade-unlocked',fresh);}
        pend=pend.slice(25);if(!batch.length)break;
      }
      await setMeta('lastSync',Date.now());
    }catch(e){}
    busy=false;emit('arcade-sync',{});
  }
  setInterval(()=>{if(navigator.onLine)pendingCount().then(n=>{if(n)sync();});},30000);
  addEventListener('online',sync);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync();});
  addEventListener('load',()=>{refreshCatalog();sync();});
  async function cached(key,body,needsAuth=false){
    let failed=false;
    if(navigator.onLine)try{const r=await api(body,needsAuth);if(r.ok){await setCache(key,r.json);return{data:r.json,t:Date.now(),live:true};}failed=true;}catch(e){failed=true;}
    const c=await getCache(key).catch(()=>null);return c?{data:c.v,t:c.t,live:false}:(failed?{data:null,t:0,live:false,failed:true}:null);
  }
  async function board(game_id,difficulty){
    const s=await session().catch(()=>null), owner=s?s.user.id:'public';
    return cached('board|'+owner+'|'+game_id+'|'+(difficulty||''),{action:'leaderboard',game_id,difficulty},false);
  }
  async function profile(){
    if(!await session().catch(()=>null))return null;
    const s=await session().catch(()=>null); if(!s)return null;
    return cached('profile|'+s.user.id,{action:'profile'},true);
  }
  async function overview(){
    const s=await session().catch(()=>null);
    const[runs,cat,have,me,last]=await Promise.all([allRuns(),catalog(),unlockedMap(),getPlayer(),getMeta('lastSync')]);
    const owned=s?runs.filter(r=>r.owner_auth_id===s.user.id):[];
    return{stats:stats(owned),catalog:cat,unlocked:have,player:me,pending:owned.filter(r=>r.status==='pending').length,lastSync:last||0,hasApi:!!API()};
  }
  async function restoreAccount(){
    if(!auth())return{ok:false,error:'Supabase publishable key is not configured.'};
    if(!await session().catch(()=>null))return{ok:false,signedOut:true};
    return resolveAccount('');
  }
  return{register,getPlayer,recordRun,sync,board,profile,overview,pendingCount,refreshCatalog,hasApi:()=>!!API(),signInWithGoogle,signOut,deleteAccount,restoreAccount,hasAuth:()=>!!auth()};
})();
