// Nabeel Arcade API. Public catalog/leaderboards; authenticated profile/register/sync.
import { createClient } from "npm:@supabase/supabase-js@2";

function serviceKey(): string {
  const direct = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (direct) return direct;
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === "string") return parsed;
      if (parsed && typeof parsed === "object") {
        const values = Object.values(parsed).filter((v): v is string => typeof v === "string");
        const modernSecret = values.find(v => v.startsWith("sb_secret_"));
        if (modernSecret) return modernSecret;
        // If the environment contains legacy JWT keys, accept only the service_role token.
        const serviceJwt = values.find(v => {
          if (!v.startsWith("eyJ")) return false;
          try {
            const part = v.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
            const payload = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, "=")));
            return payload.role === "service_role";
          } catch { return false; }
        });
        return serviceJwt || "";
      }
    } catch { return ""; }
  }
  return "";
}
const url = Deno.env.get("SUPABASE_URL") || "";
const key = serviceKey();
if (!url || !key) console.error("Missing Supabase server credentials.");
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers:{...CORS,"Content-Type":"application/json","Cache-Control":"no-store"}});
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NICK=/^[A-Za-z0-9_ ]{3,16}$/;
const DIFFS=["easy","normal","hard"];
const MAX_BATCH=25,MAX_PER_MINUTE=120;
const goodNick=(n:unknown)=>typeof n==="string"&&NICK.test(n)&&n.trim()===n;
async function authenticatedUser(req:Request){
  const h=req.headers.get("Authorization")||"";
  const token=h.startsWith("Bearer ")?h.slice(7):"";
  if(!token)return null;
  const {data,error}=await db.auth.getUser(token);
  return error?null:data.user||null;
}
async function ensurePlayer(userId:string,nickname:string){
  const {data:found,error:e}=await db.from("players").select("player_id,nickname").eq("auth_user_id",userId).maybeSingle();
  if(e) return {error:reply(500,{error:"server_error"})};
  if(found){
    if(nickname && nickname!==found.nickname){
      if(!goodNick(nickname))return{error:reply(400,{error:"bad_nickname"})};
      const {data,error}=await db.from("players").update({nickname}).eq("player_id",found.player_id).select("player_id,nickname").single();
      if(error)return{error:error.code==="23505"?reply(409,{error:"nickname_taken"}):reply(500,{error:"server_error"})};
      return{player:data};
    }
    return{player:found};
  }
  if(!goodNick(nickname))return{needsNickname:true};
  const {data,error}=await db.from("players").insert({player_id:crypto.randomUUID(),auth_user_id:userId,nickname}).select("player_id,nickname").single();
  if(error)return{error:error.code==="23505"?reply(409,{error:"nickname_taken"}):reply(500,{error:"server_error"})};
  return{player:data};
}
async function checkAchievements(playerId:string){
  const[ach,done,stats,ranks]=await Promise.all([
    db.from("achievements").select("achievement_id,rule"),
    db.from("unlocked").select("achievement_id").eq("player_id",playerId),
    db.from("player_stats").select("game_id,difficulty,plays,best").eq("player_id",playerId),
    db.from("board_best").select("pos").eq("player_id",playerId)
  ]);
  if(ach.error||done.error||stats.error||ranks.error)return{fresh:[],all:(done.data||[]).map((r:any)=>r.achievement_id)};
  const have=new Set((done.data||[]).map((r:any)=>r.achievement_id)),rows=(stats.data||[]) as any[];
  const total=rows.reduce((n,r)=>n+Number(r.plays),0),tried=new Set(rows.map(r=>r.game_id)).size;
  const bestPos=Math.min(...((ranks.data||[]) as any[]).map(r=>Number(r.pos)),9999),fresh:string[]=[];
  for(const a of (ach.data||[]) as any[]){
    if(have.has(a.achievement_id))continue;const r=a.rule||{};let ok=false;
    if(r.type==="total_plays")ok=total>=r.count;
    else if(r.type==="games_tried")ok=tried>=r.count;
    else if(r.type==="plays")ok=rows.filter(x=>x.game_id===r.game).reduce((n,x)=>n+Number(x.plays),0)>=r.count;
    else if(r.type==="score")ok=rows.some(x=>(!r.game||x.game_id===r.game)&&(!r.difficulty||x.difficulty===r.difficulty)&&Number(x.best)>=r.min);
    else if(r.type==="rank")ok=bestPos<=r.max;
    if(ok)fresh.push(a.achievement_id);
  }
  if(fresh.length)await db.from("unlocked").upsert(fresh.map(id=>({player_id:playerId,achievement_id:id})),{onConflict:"player_id,achievement_id",ignoreDuplicates:true});
  return{fresh,all:[...have,...fresh]};
}
Deno.serve(async(req)=>{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
  if(req.method!=="POST")return reply(405,{error:"use_post"});
  let b:any;try{b=await req.json();}catch{return reply(400,{error:"bad_json"});}
  if(!b||typeof b.action!=="string")return reply(400,{error:"bad_action"});
  if(b.action==="hub"){
    const[g,a]=await Promise.all([
      db.from("games").select("game_id,title,max_score").eq("enabled",true).order("sort"),
      db.from("achievements").select("achievement_id,title,description,icon,rule,sort").order("sort")
    ]);
    return g.error||a.error?reply(500,{error:"server_error"}):reply(200,{ok:true,games:g.data,achievements:a.data});
  }
  if(b.action==="leaderboard"){
    const user=await authenticatedUser(req);
    let mineId:string|null=null;
    if(user){const p=await db.from("players").select("player_id").eq("auth_user_id",user.id).maybeSingle();mineId=p.data?.player_id||null;}
    if(b.game_id==="arcade"){
      const{data,error}=await db.from("arcade_points").select("player_id,nickname,total,pos").order("total",{ascending:false}).order("nickname").limit(50);
      if(error)return reply(500,{error:"server_error"});
      let mine=null;
      if(mineId&&!(data||[]).some((r:any)=>r.player_id===mineId)){const r=await db.from("arcade_points").select("nickname,total,pos").eq("player_id",mineId).maybeSingle();if(r.data)mine={pos:r.data.pos,nickname:r.data.nickname,value:r.data.total};}
      return reply(200,{ok:true,rows:(data||[]).map((r:any)=>({pos:r.pos,nickname:r.nickname,value:r.total,me:r.player_id===mineId})),mine});
    }
    if(typeof b.game_id!=="string"||!DIFFS.includes(b.difficulty))return reply(400,{error:"bad_board"});
    const{data,error}=await db.from("board_best").select("player_id,nickname,best,pos").eq("game_id",b.game_id).eq("difficulty",b.difficulty).order("best",{ascending:false}).order("nickname").limit(50);
    if(error)return reply(500,{error:"server_error"});
    let mine=null;
    if(mineId&&!(data||[]).some((r:any)=>r.player_id===mineId)){const r=await db.from("board_best").select("nickname,best,pos").eq("game_id",b.game_id).eq("difficulty",b.difficulty).eq("player_id",mineId).maybeSingle();if(r.data)mine={pos:r.data.pos,nickname:r.data.nickname,value:r.data.best};}
    return reply(200,{ok:true,rows:(data||[]).map((r:any)=>({pos:r.pos,nickname:r.nickname,value:r.best,me:r.player_id===mineId})),mine});
  }
  const user=await authenticatedUser(req);
  if(!user)return reply(401,{error:"authentication_required"});
  if(b.action==="register"){
    if(b.nickname!==""&&!goodNick(b.nickname))return reply(400,{error:"bad_nickname"});
    const p=await ensurePlayer(user.id,b.nickname||"");
    if(p.error)return p.error;
    if(p.needsNickname)return reply(400,{error:"nickname_required"});
    return reply(200,{ok:true,player:p.player});
  }
  const own=await db.from("players").select("player_id,nickname").eq("auth_user_id",user.id).maybeSingle();
  if(own.error)return reply(500,{error:"server_error"});
  if(!own.data)return reply(404,{error:"no_player"});
  const playerId=own.data.player_id;
  if(b.action==="delete_account"){
    if(b.confirm!=="DELETE")return reply(400,{error:"confirmation_required"});
    const removed=await db.from("players").delete().eq("player_id",playerId).eq("auth_user_id",user.id);
    if(removed.error)return reply(500,{error:"account_delete_failed"});
    const authRemoved=await db.auth.admin.deleteUser(user.id);
    if(authRemoved.error)return reply(500,{error:"auth_delete_failed_contact_support"});
    return reply(200,{ok:true});
  }
  if(b.action==="profile"){
    const[pts,stats,boards,un,count]=await Promise.all([
      db.from("arcade_points").select("nickname,total,board_points,ach_count,pos").eq("player_id",playerId).maybeSingle(),
      db.from("player_stats").select("game_id,difficulty,plays,best").eq("player_id",playerId),
      db.from("board_best").select("game_id,difficulty,pos").eq("player_id",playerId),
      db.from("unlocked").select("achievement_id,unlocked_at").eq("player_id",playerId),
      db.from("players").select("player_id",{count:"exact",head:true})
    ]);
    if(pts.error||stats.error||boards.error||un.error)return reply(500,{error:"server_error"});
    if(!pts.data)return reply(404,{error:"no_player"});
    const pos=new Map(((boards.data||[]) as any[]).map(r=>[r.game_id+"|"+r.difficulty,r.pos]));
    return reply(200,{ok:true,players:count.count||0,points:pts.data,bests:((stats.data||[]) as any[]).map(r=>({game_id:r.game_id,difficulty:r.difficulty,plays:Number(r.plays),best:r.best,pos:pos.get(r.game_id+"|"+r.difficulty)||null})),unlocked:(un.data||[]).map((r:any)=>r.achievement_id)});
  }
  if(b.action==="sync"){
    const list=Array.isArray(b.scores)?b.scores.slice(0,MAX_BATCH):[];
    const since=new Date(Date.now()-60000).toISOString();
    const{count}=await db.from("plays").select("submission_id",{count:"exact",head:true}).eq("player_id",playerId).gte("created_at",since);
    if((count||0)+list.length>MAX_PER_MINUTE)return reply(429,{error:"slow_down"});
    const{data:games}=await db.from("games").select("game_id,max_score").eq("enabled",true);
    const max=new Map(((games||[]) as any[]).map(g=>[g.game_id,g.max_score]));
    const results:Record<string,string>={},good:any[]=[];
    for(const s of list){
      const valid=s&&UUID.test(s.submission_id||"")&&max.has(s.game_id)&&DIFFS.includes(s.difficulty)&&Number.isInteger(s.score)&&s.score>=0&&s.score<=Number(max.get(s.game_id));
      if(!valid){if(s&&typeof s.submission_id==="string")results[s.submission_id]="rejected";continue;}
      results[s.submission_id]="ok";good.push({submission_id:s.submission_id,player_id:playerId,game_id:s.game_id,difficulty:s.difficulty,score:s.score});
    }
    if(good.length){const{error}=await db.from("plays").upsert(good,{onConflict:"submission_id",ignoreDuplicates:true});if(error)return reply(500,{error:"server_error"});}
    const ach=await checkAchievements(playerId);
    return reply(200,{ok:true,results,unlocked:ach.all,fresh:ach.fresh});
  }
  return reply(400,{error:"bad_action"});
});
