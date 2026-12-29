'use strict';
/* NABEEL ARCADE engine (shared by the whole arcade).
   - keeps the player, every finished play and cached rankings in IndexedDB (works offline)
   - uploads plays when internet is available; a play is marked "synced" only after the server confirms it
   - plays are never deleted */
const Arcade = (() => {
  /* Your Supabase function address (public, not a secret). config.js can override it, but the arcade works even if config.js is wrong or missing. */
  const DEFAULT_API = 'https://pfbpcsczsggbxifabvwm.supabase.co/functions/v1/arcade-api';
  const VAPID_PUBLIC_KEY = 'BAhIrO6CegtyWMvLb15HZRA7ihtmZYwx2wAYCt3rIRDKRhIBDl_q04r-VQR52QX0DT1SyX7u29dxEo_RstR30uc';
  const API = () => (window.ARCADE_CONFIG || {}).API_URL || DEFAULT_API;
  let dbp=null,authClient=null;
  function auth(){if(authClient)return authClient;const cfg=window.ARCADE_CONFIG||{};if(!window.supabase||!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY)throw new Error('Google sign-in is not configured.');authClient=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});return authClient;}
  async function initAuth(){const c=auth(),{data}=await c.auth.getSession();c.auth.onAuthStateChange((_e,s)=>{window.__arcadeSignedIn=!!s;});return data.session||null;}
  async function getSession(){const {data}=await auth().auth.getSession();return data.session||null;}
  async function signIn(){return auth().auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,scopes:'openid email profile'}});}
  async function signOut(){await auth().auth.signOut();await setMeta('player',null);}
  async function resetLegacyLocal(userId){
    if(!userId)throw new Error('Google identity missing.');
    if(await getMeta('localOwnerId')===userId)return;
    const db=await open();
    await new Promise((resolve,reject)=>{const t=db.transaction(['meta','runs','cache'],'readwrite');t.objectStore('meta').clear();t.objectStore('runs').clear();t.objectStore('cache').clear();t.oncomplete=resolve;t.onerror=t.onabort=()=>reject(t.error);});
    await setMeta('rebirthLocalV1',true);await setMeta('localOwnerId',userId);
  }
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB not available'));
      const r = indexedDB.open('nabeel-arcade', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('meta', { keyPath: 'k' });
        d.createObjectStore('runs', { keyPath: 'submission_id' });
        d.createObjectStore('cache', { keyPath: 'k' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(store, mode, fn) {
    return open().then(db => new Promise((res, rej) => {
      const t = db.transaction(store, mode), out = fn(t.objectStore(store));
      t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
      t.onerror = t.onabort = () => rej(t.error);
    }));
  }
  const uuid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'x-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
  const getMeta = k => tx('meta', 'readonly', s => s.get(k)).then(r => r ? r.v : undefined);
  const setMeta = (k, v) => tx('meta', 'readwrite', s => s.put({ k, v }));
  const getCache = k => tx('cache', 'readonly', s => s.get(k)).then(r => r || null);
  const setCache = (k, v) => tx('cache', 'readwrite', s => s.put({ k, v, t: Date.now() }));
  const allRuns = () => tx('runs', 'readonly', s => s.getAll()).then(x => x || []);

  async function api(body) {
    if (!API()) throw new Error('no api');
    const session=await getSession().catch(()=>null),headers={'Content-Type':'application/json'};if(session?.access_token)headers.Authorization='Bearer '+session.access_token;
    const r=await fetch(API(),{method:'POST',headers,body:JSON.stringify(body)});
    let json = {}; try { json = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, json };
  }


  function b64ToBytes(s) {
    const pad = '='.repeat((4 - s.length % 4) % 4);
    const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  }
  async function enablePush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      return { ok: false, error: 'This browser does not support push notifications.' };
    }
    if (!window.isSecureContext) return { ok: false, error: 'Notifications require HTTPS.' };
    const player = await getPlayer();
    if (!player) return { ok: false, error: 'Choose your arcade nickname first.' };
    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permission !== 'granted') return { ok: false, error: 'Notification permission was not granted.' };
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC_KEY) });
    const r = await api({ action: 'push-subscribe', player_id: player.pid, subscription: sub.toJSON() });
    if (!r.ok) return { ok: false, error: r.json.error || 'Could not save this device.' };
    return { ok: true, pushReady: !!r.json.push_ready };
  }
  async function uploadAvatar(file) {
    if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type)) return { ok:false, error:'Choose a JPG, PNG or WebP image.' };
    if (file.size > 5 * 1024 * 1024) return { ok:false, error:'Choose an image smaller than 5 MB.' };
    const player = await getPlayer(); if (!player) return { ok:false, error:'Choose your nickname first.' };
    const image = await new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const side = Math.min(img.width, img.height), c = document.createElement('canvas');
        c.width = c.height = 192;
        c.getContext('2d').drawImage(img, (img.width-side)/2, (img.height-side)/2, side, side, 0, 0, 192, 192);
        URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', .82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image.')); };
      img.src = url;
    }).catch(e => null);
    if (!image) return { ok:false, error:'Could not read this image.' };
    const r = await api({ action:'upload-avatar', player_id:player.pid, image });
    if (!r.ok) return { ok:false, error:r.json.error || 'Upload failed.' };
    return { ok:true, avatar_url:r.json.avatar_url };
  }
  async function removeAvatar() {
    const player = await getPlayer(); if (!player) return { ok:false, error:'Choose your nickname first.' };
    const r = await api({ action:'remove-avatar', player_id:player.pid });
    return r.ok ? {ok:true} : {ok:false,error:r.json.error || 'Could not remove picture.'};
  }

  async function disablePush() {
    const player = await getPlayer();
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return { ok: true };
    if (player) await api({ action: 'push-unsubscribe', player_id: player.pid, endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe();
    return { ok: true };
  }

  /* ----- player ----- */
  const getPlayer = () => getMeta('player');
  async function register(nickname){if(!navigator.onLine)return{ok:false,error:'Connect to the internet to create your account.'};if(!await getSession())return{ok:false,error:'Sign in with Google first.'};const r=await api({action:'register',nickname});if(!r.ok)return{ok:false,error:r.json.error==='nickname_taken'?'That nickname is taken. Choose another one.':'Could not create your account. Please try again.'};await setMeta('player',{pid:r.json.player.player_id,nick:r.json.player.nickname});sync();return{ok:true};}
  async function restorePlayer(){const session=await getSession();if(!session){await setMeta('player',null);return null;}await resetLegacyLocal(session.user.id);const r=await api({action:'me'});if(!r.ok||!r.json.player){await setMeta('player',null);return null;}const p={pid:r.json.player.player_id,nick:r.json.player.nickname};await setMeta('player',p);return p;}

  /* ----- achievements (live list from the database, or the bundled copy) ----- */
  async function catalog() {
    const c = await getMeta('catalog').catch(() => null);
    return (c && c.achievements && c.achievements.length) ? c : { games: window.ARCADE_GAMES, achievements: window.ARCADE_ACHIEVEMENTS };
  }
  async function refreshCatalog() {
    try {
      const r = await api({ action: 'hub' });
      if (r.ok && r.json.achievements) { await setMeta('catalog', { games: r.json.games, achievements: r.json.achievements }); return true; }
    } catch (e) {}
    return false;
  }
  function stats(runs) {
    const best = {}, per = {};
    for (const r of runs) { const k = r.game_id + '|' + r.difficulty; best[k] = Math.max(best[k] || 0, r.score); per[r.game_id] = (per[r.game_id] || 0) + 1; }
    return { total: runs.length, tried: Object.keys(per).length, per, best };
  }
  function ruleMet(rule, st) {
    if (rule.type === 'total_plays') return st.total >= rule.count;
    if (rule.type === 'games_tried') return st.tried >= rule.count;
    if (rule.type === 'plays') return (st.per[rule.game] || 0) >= rule.count;
    if (rule.type === 'score') return Object.keys(st.best).some(k => { const [g, d] = k.split('|'); return (!rule.game || g === rule.game) && (!rule.difficulty || d === rule.difficulty) && st.best[k] >= rule.min; });
    return false;                                        /* "rank" achievements are decided by the server */
  }
  async function unlockedMap() { return (await getMeta('unlocked').catch(() => null)) || {}; }
  async function checkLocal() {
    const [runs, cat, have] = await Promise.all([allRuns(), catalog(), unlockedMap()]), st = stats(runs), fresh = [];
    for (const a of cat.achievements) if (!have[a.achievement_id] && ruleMet(a.rule, st)) { have[a.achievement_id] = Date.now(); fresh.push(a.achievement_id); }
    if (fresh.length) await setMeta('unlocked', have);
    return fresh;
  }

  /* ----- account-bound Operation Mayhem campaign progress ----- */
  const gameProgressKey = owner => 'gameProgress:scrap-commandos:' + owner;
  const cleanGameProgress = p => { const out={version:1,unlocked:Math.max(0,Math.min(3,Number.isInteger(p?.unlocked)?p.unlocked:0)),best:{}}; for(const d of ['easy','normal','hard'])out.best[d]=Math.max(0,Math.min(30000,Number.isInteger(p?.best?.[d])?p.best[d]:0)); return out; };
  const mergeGameProgress = (a,b) => { a=cleanGameProgress(a||{});b=cleanGameProgress(b||{});const out={version:1,unlocked:Math.max(a.unlocked,b.unlocked),best:{}};for(const d of ['easy','normal','hard'])out.best[d]=Math.max(a.best[d],b.best[d]);return out; };
  async function syncGameProgress(owner){if(!navigator.onLine)return false;const session=await getSession().catch(()=>null),player=await getPlayer();if(!session||!player||session.user.id!==owner)return false;const key=gameProgressKey(owner),local=cleanGameProgress(await getMeta(key).catch(()=>null)||{});try{const r=await api({action:'game-progress',progress:local});if(!r.ok||!r.json.progress)return false;await setMeta(key,mergeGameProgress(local,r.json.progress));return true}catch(e){return false}}
  async function loadGameProgress(){const session=await getSession().catch(()=>null),player=await getPlayer();if(!session||!player)return null;const owner=session.user.id,key=gameProgressKey(owner);let local=cleanGameProgress(await getMeta(key).catch(()=>null)||{});if(navigator.onLine){await syncGameProgress(owner);local=cleanGameProgress(await getMeta(key).catch(()=>null)||local)}return {...local,ownerId:owner}}
  async function saveGameProgress(progress){const session=await getSession().catch(()=>null),player=await getPlayer();if(!session||!player)return {ok:false,error:'Account not ready'};const owner=session.user.id,key=gameProgressKey(owner),current=cleanGameProgress(await getMeta(key).catch(()=>null)||{}),merged=mergeGameProgress(current,progress);await setMeta(key,merged);if(navigator.onLine)await syncGameProgress(owner);return {ok:true,progress:merged}}

  /* ----- plays ----- */
  async function recordRun(game_id,difficulty,score){const session=await getSession().catch(()=>null);await tx('runs','readwrite',s=>s.put({submission_id:uuid(),game_id,difficulty,score,created_at:new Date().toISOString(),status:'pending',owner_id:session?.user?.id||null}));
    const fresh = await checkLocal();
    if (fresh.length) emit('arcade-unlocked', fresh);
    emit('arcade-sync', {});
    sync();
    return fresh;
  }
  const pendingCount = () => allRuns().then(l => l.filter(r => r.status === 'pending').length).catch(() => 0);
  async function markRuns(ids, status) {
    return tx('runs', 'readwrite', s => { ids.forEach(id => { const g = s.get(id); g.onsuccess = () => { if (g.result) { g.result.status = status; s.put(g.result); } }; }); });
  }
  let busy = false;
  async function sync() {
    if (!API() || !navigator.onLine || busy) return;
    busy = true;
    try {
      const me=await getPlayer(),session=await getSession();if(!me||!session){busy=false;return;}
      let pend=(await allRuns()).filter(r=>r.status==='pending'&&r.owner_id===session.user.id).sort((a,b)=>a.created_at.localeCompare(b.created_at));
      let first = true;
      while (pend.length || first) {
        first = false;
        const batch = pend.slice(0, 25);
        let resp;
        try {
          resp = await api({ action: 'sync', player_id: me.pid, nickname: me.nick, scores: batch.map(r => ({ submission_id: r.submission_id, game_id: r.game_id, difficulty: r.difficulty, score: r.score })) });
        } catch (e) { break; }                                 /* no internet: keep everything pending */
        if (resp.status === 409) { emit('arcade-nick-conflict', {}); break; }
        if (!resp.ok) break;                                  /* server busy or down: keep pending, retry later */
        const res = resp.json.results || {};
        await markRuns(batch.filter(r => res[r.submission_id] === 'ok').map(r => r.submission_id), 'synced');
        await markRuns(batch.filter(r => res[r.submission_id] === 'rejected').map(r => r.submission_id), 'rejected');
        const have = await unlockedMap(), fresh = [];
        for (const id of (resp.json.unlocked || [])) if (!have[id]) { have[id] = Date.now(); fresh.push(id); }
        if (fresh.length) { await setMeta('unlocked', have); emit('arcade-unlocked', fresh); }
        pend = pend.slice(25);
        if (!batch.length) break;
      }
      await setMeta('lastSync', Date.now());
    } catch (e) { /* storage problem: nothing is lost, try again later */ }
    busy = false;
    emit('arcade-sync', {});
  }
  /* automatic background sync: when the game opens, when internet returns, when you come back to the page, and every 30 seconds while plays are waiting */
  setInterval(() => { if (navigator.onLine) { pendingCount().then(n => { if (n) sync(); }); getSession().then(s => { if (s) syncGameProgress(s.user.id); }).catch(()=>{}); } }, 30000);
  addEventListener('online', () => { sync(); getSession().then(s => { if (s) syncGameProgress(s.user.id); }).catch(()=>{}); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { sync(); getSession().then(s => { if (s) syncGameProgress(s.user.id); }).catch(()=>{}); } });
  addEventListener('load', () => { refreshCatalog(); sync(); });

  /* ----- rankings and profile: fresh from the server, or the last saved copy when offline ----- */
  const refreshes = new Map();
  function refreshCached(key, body) {
    if (!API() || !navigator.onLine || refreshes.has(key)) return refreshes.get(key);
    const task = (async () => {
      try { const r = await api(body); if (r.ok) { await setCache(key, r.json); emit('arcade-data-updated', { key }); return true; } }
      catch (e) {}
      return false;
    })().finally(() => refreshes.delete(key));
    refreshes.set(key, task); return task;
  }
  async function cached(key, body) {
    const c = await getCache(key).catch(() => null);
    if (c) { if (Date.now() - c.t > 60000) refreshCached(key, body); return { data: c.v, t: c.t, live: false, refreshing: Date.now() - c.t > 60000 }; }
    if (API() && navigator.onLine) { refreshCached(key, body); return null; }
    return null;
  }
  async function board(game_id, difficulty) {
    const me = await getPlayer();
    return cached('board|' + game_id + '|' + (difficulty || ''), { action: 'leaderboard', game_id, difficulty, player_id: me && me.pid });
  }
  async function profile() {
    const me = await getPlayer(); if (!me) return null;
    return cached('profile', { action: 'profile', player_id: me.pid });
  }
  async function overview() {                              /* everything the Me screen needs */
    const [runs, cat, have, me, last] = await Promise.all([allRuns(), catalog(), unlockedMap(), getPlayer(), getMeta('lastSync')]);
    return { stats: stats(runs), catalog: cat, unlocked: have, player: me, pending: runs.filter(r => r.status === 'pending').length, lastSync: last || 0, hasApi: !!API() };
  }
  return { register, getPlayer, initAuth, getSession, signIn, signOut, restorePlayer, recordRun, sync, board, profile, overview, pendingCount, refreshCatalog, enablePush, disablePush, uploadAvatar, removeAvatar, loadGameProgress, saveGameProgress, hasApi: () => !!API() };
})();
