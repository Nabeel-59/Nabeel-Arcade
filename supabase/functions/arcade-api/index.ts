// NABEEL ARCADE server logic. Supabase Edge Function name: arcade-api
// One URL. The browser sends JSON with an "action":
//   hub          -> list of games and achievements
//   register     -> claim or confirm a nickname
//   sync         -> upload finished plays (up to 25 at once); returns new achievements
//   leaderboard  -> ranking of one game board, or the overall "arcade" ranking
//   profile      -> one player's stats, positions and achievements
import { createClient } from "npm:@supabase/supabase-js@2";

function secretKey(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try { const all = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); return Object.values(all)[0] as string; } catch { return ""; }
}
const db = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), { auth: { persistSession: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NICK = /^[A-Za-z0-9_ ]{3,16}$/;
const DIFFS = ["easy", "normal", "hard"];
const MAX_BATCH = 25;        // plays per upload
const MAX_PER_MINUTE = 120;  // plays per player per minute

const goodNick = (n: unknown) => typeof n === "string" && NICK.test(n) && n.trim() === n;
const sameNick = (a: string, b: string) => a === b;

// Make sure the player exists with this nickname. Returns null if fine, or a Response to send back.
async function ensurePlayer(player_id: string, nickname: string): Promise<Response | null> {
  const { data: found, error: e1 } = await db.from("players").select("nickname").eq("player_id", player_id).maybeSingle();
  if (e1) return reply(500, { error: "server_error" });
  if (found) {
    if (sameNick(found.nickname, nickname)) return null;
    const { error } = await db.from("players").update({ nickname }).eq("player_id", player_id);
    if (error) return error.code === "23505" ? reply(409, { error: "nickname_taken" }) : reply(500, { error: "server_error" });
    return null;
  }
  const { error } = await db.from("players").insert({ player_id, nickname });
  if (error) return error.code === "23505" ? reply(409, { error: "nickname_taken" }) : reply(500, { error: "server_error" });
  return null;
}

// Check every achievement for this player and save the new ones. Returns the ids unlocked just now.
async function checkAchievements(player_id: string): Promise<{ fresh: string[]; all: string[] }> {
  const [ach, done, stats, ranks] = await Promise.all([
    db.from("achievements").select("achievement_id,rule"),
    db.from("unlocked").select("achievement_id").eq("player_id", player_id),
    db.from("player_stats").select("game_id,difficulty,plays,best").eq("player_id", player_id),
    db.from("board_best").select("pos").eq("player_id", player_id),
  ]);
  const have = new Set((done.data ?? []).map((r: any) => r.achievement_id));
  const rows = (stats.data ?? []) as any[];
  const totalPlays = rows.reduce((n, r) => n + Number(r.plays), 0);
  const tried = new Set(rows.map((r) => r.game_id)).size;
  const bestPos = Math.min(...((ranks.data ?? []) as any[]).map((r) => Number(r.pos)), 9999);
  const fresh: string[] = [];
  for (const a of (ach.data ?? []) as any[]) {
    if (have.has(a.achievement_id)) continue;
    const r = a.rule ?? {};
    let ok = false;
    if (r.type === "total_plays") ok = totalPlays >= r.count;
    else if (r.type === "games_tried") ok = tried >= r.count;
    else if (r.type === "plays") ok = rows.filter((x) => x.game_id === r.game).reduce((n, x) => n + Number(x.plays), 0) >= r.count;
    else if (r.type === "score") ok = rows.some((x) => (!r.game || x.game_id === r.game) && (!r.difficulty || x.difficulty === r.difficulty) && Number(x.best) >= r.min);
    else if (r.type === "rank") ok = bestPos <= r.max;
    if (ok) fresh.push(a.achievement_id);
  }
  if (fresh.length) await db.from("unlocked").upsert(fresh.map((id) => ({ player_id, achievement_id: id })), { onConflict: "player_id,achievement_id", ignoreDuplicates: true });
  return { fresh, all: [...have, ...fresh] as string[] };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return reply(405, { error: "use_post" });
  let b: any;
  try { b = await req.json(); } catch { return reply(400, { error: "bad_json" }); }

  if (b.action === "hub") {
    const [g, a] = await Promise.all([
      db.from("games").select("game_id,title,max_score").eq("enabled", true).order("sort"),
      db.from("achievements").select("achievement_id,title,description,icon,rule,sort").order("sort"),
    ]);
    return g.error || a.error ? reply(500, { error: "server_error" }) : reply(200, { ok: true, games: g.data, achievements: a.data });
  }

  if (b.action === "leaderboard") {
    const me = UUID.test(b.player_id ?? "") ? b.player_id : null;
    if (b.game_id === "arcade") {
      const { data, error } = await db.from("arcade_points").select("player_id,nickname,total,pos").order("total", { ascending: false }).order("nickname").limit(50);
      if (error) return reply(500, { error: "server_error" });
      let mine = null;
      if (me && !(data ?? []).some((r: any) => r.player_id === me)) {
        const r = await db.from("arcade_points").select("nickname,total,pos").eq("player_id", me).maybeSingle();
        if (r.data) mine = { pos: r.data.pos, nickname: r.data.nickname, value: r.data.total };
      }
      return reply(200, { ok: true, rows: (data ?? []).map((r: any) => ({ pos: r.pos, nickname: r.nickname, value: r.total, me: r.player_id === me })), mine });
    }
    if (typeof b.game_id !== "string" || !DIFFS.includes(b.difficulty)) return reply(400, { error: "bad_board" });
    const { data, error } = await db.from("board_best").select("player_id,nickname,best,pos").eq("game_id", b.game_id).eq("difficulty", b.difficulty)
      .order("best", { ascending: false }).order("nickname").limit(50);
    if (error) return reply(500, { error: "server_error" });
    let mine = null;
    if (me && !(data ?? []).some((r: any) => r.player_id === me)) {
      const r = await db.from("board_best").select("nickname,best,pos").eq("game_id", b.game_id).eq("difficulty", b.difficulty).eq("player_id", me).maybeSingle();
      if (r.data) mine = { pos: r.data.pos, nickname: r.data.nickname, value: r.data.best };
    }
    return reply(200, { ok: true, rows: (data ?? []).map((r: any) => ({ pos: r.pos, nickname: r.nickname, value: r.best, me: r.player_id === me })), mine });
  }

  if (b.action === "profile") {
    if (!UUID.test(b.player_id ?? "")) return reply(400, { error: "bad_player" });
    const [pts, stats, boards, un, count] = await Promise.all([
      db.from("arcade_points").select("nickname,total,board_points,ach_count,pos").eq("player_id", b.player_id).maybeSingle(),
      db.from("player_stats").select("game_id,difficulty,plays,best").eq("player_id", b.player_id),
      db.from("board_best").select("game_id,difficulty,pos").eq("player_id", b.player_id),
      db.from("unlocked").select("achievement_id,unlocked_at").eq("player_id", b.player_id),
      db.from("players").select("player_id", { count: "exact", head: true }),
    ]);
    if (!pts.data) return reply(404, { error: "no_player" });
    const posOf = new Map(((boards.data ?? []) as any[]).map((r) => [r.game_id + "|" + r.difficulty, r.pos]));
    return reply(200, { ok: true, players: count.count ?? 0, points: pts.data,
      bests: ((stats.data ?? []) as any[]).map((r) => ({ game_id: r.game_id, difficulty: r.difficulty, plays: Number(r.plays), best: r.best, pos: posOf.get(r.game_id + "|" + r.difficulty) ?? null })),
      unlocked: (un.data ?? []).map((r: any) => r.achievement_id) });
  }

  // register and sync need a valid player
  if (!UUID.test(b.player_id ?? "") || !goodNick(b.nickname)) return reply(400, { error: "bad_player" });

  if (b.action === "register") {
    return (await ensurePlayer(b.player_id, b.nickname)) ?? reply(200, { ok: true });
  }

  if (b.action === "sync") {
    const list = Array.isArray(b.scores) ? b.scores.slice(0, MAX_BATCH) : [];
    const bad = await ensurePlayer(b.player_id, b.nickname);
    if (bad) return bad;
    const since = new Date(Date.now() - 60_000).toISOString();
    const { count } = await db.from("plays").select("submission_id", { count: "exact", head: true }).eq("player_id", b.player_id).gte("created_at", since);
    if ((count ?? 0) + list.length > MAX_PER_MINUTE) return reply(429, { error: "slow_down" });
    const { data: games } = await db.from("games").select("game_id,max_score").eq("enabled", true);
    const max = new Map(((games ?? []) as any[]).map((g) => [g.game_id, g.max_score]));
    const results: Record<string, string> = {};
    const good: any[] = [];
    for (const s of list) {
      const okShape = s && UUID.test(s.submission_id ?? "") && max.has(s.game_id) && DIFFS.includes(s.difficulty) &&
        Number.isInteger(s.score) && s.score >= 0 && s.score <= (max.get(s.game_id) as number);
      if (!okShape) { if (s && typeof s.submission_id === "string") results[s.submission_id] = "rejected"; continue; }
      results[s.submission_id] = "ok";
      good.push({ submission_id: s.submission_id, player_id: b.player_id, game_id: s.game_id, difficulty: s.difficulty, score: s.score });
    }
    if (good.length) {
      // duplicates are ignored, so uploading the same play twice is harmless
      const { error } = await db.from("plays").upsert(good, { onConflict: "submission_id", ignoreDuplicates: true });
      if (error) return reply(500, { error: "server_error" });
    }
    const ach = await checkAchievements(b.player_id);
    return reply(200, { ok: true, results, unlocked: ach.all, fresh: ach.fresh });
  }
  return reply(400, { error: "bad_action" });
});
