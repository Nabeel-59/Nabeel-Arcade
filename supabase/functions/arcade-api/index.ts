// NABEEL ARCADE server logic. Supabase Edge Function name: arcade-api
// One URL. The browser sends JSON with an "action":
//   hub          -> list of games and achievements
//   register     -> claim or confirm a nickname
//   sync         -> upload finished plays (up to 25 at once); returns new achievements
//   leaderboard  -> ranking of one game board, or the overall "arcade" ranking
//   profile      -> one player's stats, positions and achievements
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

function secretKey(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try { const all = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); return Object.values(all)[0] as string; } catch { return ""; }
}
const db = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), { auth: { persistSession: false } });

// Every player-specific action must carry a valid Supabase access token.
async function authenticatedUser(req: Request) {
  const header = req.headers.get("Authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const { data, error } = await db.auth.getUser(match[1]);
  return error ? null : data.user ?? null;
}


const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const PUSH_READY = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
if (PUSH_READY) webpush.setVapidDetails("https://nabeel-59.github.io/Nabeel-Arcade/", VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
async function pushSubscription(subscription: any, payload: any) {
  if (!PUSH_READY) return;
  try { await webpush.sendNotification(subscription, JSON.stringify(payload), { TTL: 3600 }); }
  catch (e: any) {
    const status = Number(e?.statusCode || e?.status || 0);
    if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
  }
}
async function pushPlayer(player_id: string, payload: any) {
  if (!PUSH_READY) return;
  const { data } = await db.from("push_subscriptions").select("subscription").eq("player_id", player_id);
  await Promise.all((data ?? []).map((r: any) => pushSubscription(r.subscription, payload)));
}
async function pushEveryone(payload: any) {
  if (!PUSH_READY) return;
  const { data } = await db.from("push_subscriptions").select("subscription");
  await Promise.all((data ?? []).map((r: any) => pushSubscription(r.subscription, payload)));
}
async function notifyRankChanges() {
  const { data: current, error } = await db.from("arcade_points").select("player_id,nickname,pos");
  if (error || !current) return;
  const { data: old } = await db.from("player_rank_snapshots").select("player_id,rank");
  const previous = new Map((old ?? []).map((r: any) => [r.player_id, Number(r.rank)]));
  const changed = current.filter((r: any) => previous.has(r.player_id) && Number(previous.get(r.player_id)) !== Number(r.pos));
  if (current.length) await db.from("player_rank_snapshots").upsert(
    current.map((r: any) => ({ player_id: r.player_id, rank: Number(r.pos), updated_at: new Date().toISOString() })),
    { onConflict: "player_id" }
  );
  await Promise.all(changed.map((r: any) => {
    const before = Number(previous.get(r.player_id)), after = Number(r.pos), up = after < before;
    return pushPlayer(r.player_id, {
      title: up ? "🏆 Leaderboard position improved!" : "Leaderboard position changed",
      body: up ? "You moved up " + (before - after) + " place(s) to #" + after + " overall." : "Your overall rank changed from #" + before + " to #" + after + ".",
      tag: "arcade-rank-" + after, url: "/Nabeel-Arcade/#/ranks"
    });
  }));
}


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

  const publicAction = ["hub", "leaderboard", "publish-update"].includes(b.action);
  const user = publicAction ? null : await authenticatedUser(req);
  if (!publicAction && !user) return reply(401, { error: "authentication_required" });

  if (b.action === "me") {
    const { data, error } = await db.from("players").select("player_id,nickname").eq("auth_user_id", user.id).maybeSingle();
    if (error) return reply(500, { error: "server_error" });
    return reply(200, { ok: true, player: data ?? null });
  }
  if (b.action === "register") {
    if (!goodNick(b.nickname)) return reply(400, { error: "bad_nickname" });
    const { data: existing, error: lookupError } = await db.from("players").select("player_id,nickname").eq("auth_user_id", user.id).maybeSingle();
    if (lookupError) return reply(500, { error: "server_error" });
    if (existing) {
      const { error } = await db.from("players").update({ nickname: b.nickname }).eq("player_id", existing.player_id).eq("auth_user_id", user.id);
      if (error) return error.code === "23505" ? reply(409, { error: "nickname_taken" }) : reply(500, { error: "server_error" });
      return reply(200, { ok: true, player: { player_id: existing.player_id, nickname: b.nickname } });
    }
    const player_id = crypto.randomUUID();
    const { error } = await db.from("players").insert({ player_id, nickname: b.nickname, auth_user_id: user.id });
    if (error) return error.code === "23505" ? reply(409, { error: "nickname_taken" }) : reply(500, { error: "server_error" });
    return reply(200, { ok: true, player: { player_id, nickname: b.nickname } });
  }

  const ownedActions = ["sync", "profile", "upload-avatar", "remove-avatar", "push-subscribe", "push-unsubscribe"];
  if (ownedActions.includes(b.action)) {
    if (!UUID.test(b.player_id ?? "")) return reply(400, { error: "bad_player" });
    const { data: owned, error } = await db.from("players").select("player_id").eq("player_id", b.player_id).eq("auth_user_id", user.id).maybeSingle();
    if (error) return reply(500, { error: "server_error" });
    if (!owned) return reply(403, { error: "player_not_owned" });
  }

  if (b.action === "game-progress") {
    const { data: player, error: playerError } = await db.from("players").select("player_id").eq("auth_user_id", user.id).maybeSingle();
    if (playerError) return reply(500, { error: "server_error" });
    if (!player) return reply(404, { error: "player_not_registered" });
    const { data: row, error: readError } = await db.from("game_progress").select("progress").eq("player_id", player.player_id).eq("game_id", "scrap-commandos").maybeSingle();
    if (readError) return reply(500, { error: "progress_read_failed" });
    const current = row?.progress ?? { version: 1, unlocked: 0, best: { easy: 0, normal: 0, hard: 0 } };
    if (b.progress === undefined) return reply(200, { ok: true, progress: current });
    const incoming = b.progress;
    const valid = incoming && Number.isInteger(incoming.unlocked) && incoming.unlocked >= 0 && incoming.unlocked <= 3 &&
      incoming.best && ["easy","normal","hard"].every(d => Number.isInteger(incoming.best[d]) && incoming.best[d] >= 0 && incoming.best[d] <= 30000);
    if (!valid) return reply(400, { error: "bad_progress" });
    const merged = { version: 1, unlocked: Math.max(current.unlocked || 0, incoming.unlocked),
      best: { easy: Math.max(current.best?.easy || 0, incoming.best.easy),
              normal: Math.max(current.best?.normal || 0, incoming.best.normal),
              hard: Math.max(current.best?.hard || 0, incoming.best.hard) } };
    const { error: writeError } = await db.from("game_progress").upsert({
      player_id: player.player_id, game_id: "scrap-commandos", progress: merged, updated_at: new Date().toISOString()
    }, { onConflict: "player_id,game_id" });
    return writeError ? reply(500, { error: "progress_save_failed" }) : reply(200, { ok: true, progress: merged });
  }

  if (b.action === "game-progress") {
    const { data: player, error: playerError } = await db.from("players").select("player_id").eq("auth_user_id", user.id).maybeSingle();
    if (playerError) return reply(500, { error: "server_error" });
    if (!player) return reply(404, { error: "player_not_registered" });
    const { data: row, error: readError } = await db.from("game_progress").select("progress").eq("player_id", player.player_id).eq("game_id", "scrap-commandos").maybeSingle();
    if (readError) return reply(500, { error: "progress_read_failed" });
    const current = row?.progress ?? { version: 1, unlocked: 0, best: { easy: 0, normal: 0, hard: 0 } };
    if (b.progress === undefined) return reply(200, { ok: true, progress: current });
    const incoming = b.progress;
    const valid = incoming && Number.isInteger(incoming.unlocked) && incoming.unlocked >= 0 && incoming.unlocked <= 3 && incoming.best && ["easy","normal","hard"].every(d => Number.isInteger(incoming.best[d]) && incoming.best[d] >= 0 && incoming.best[d] <= 30000);
    if (!valid) return reply(400, { error: "bad_progress" });
    const merged = { version: 1, unlocked: Math.max(current.unlocked || 0, incoming.unlocked), best: { easy: Math.max(current.best?.easy || 0, incoming.best.easy), normal: Math.max(current.best?.normal || 0, incoming.best.normal), hard: Math.max(current.best?.hard || 0, incoming.best.hard) } };
    const { error: writeError } = await db.from("game_progress").upsert({ player_id: player.player_id, game_id: "scrap-commandos", progress: merged, updated_at: new Date().toISOString() }, { onConflict: "player_id,game_id" });
    return writeError ? reply(500, { error: "progress_save_failed" }) : reply(200, { ok: true, progress: merged });
  }

  if (b.action === "upload-avatar") {
    if (!UUID.test(b.player_id ?? "") || typeof b.image !== "string" || !b.image.startsWith("data:image/jpeg;base64,") || b.image.length > 210000) return reply(400, { error: "bad_avatar" });
    const { data: player } = await db.from("players").select("player_id").eq("player_id", b.player_id).maybeSingle();
    if (!player) return reply(404, { error: "no_player" });
    let bytes: Uint8Array;
    try { bytes = Uint8Array.from(atob(b.image.slice("data:image/jpeg;base64,".length)), c => c.charCodeAt(0)); } catch { return reply(400, { error: "bad_avatar" }); }
    if (!bytes.length || bytes.length > 150000) return reply(400, { error: "avatar_too_large" });
    const path = b.player_id + ".jpg";
    const { error: uploadError } = await db.storage.from("player-avatars").upload(path, bytes, { contentType: "image/jpeg", upsert: true, cacheControl: "300" });
    if (uploadError) return reply(500, { error: "avatar_upload_failed" });
    const { data: urlData } = db.storage.from("player-avatars").getPublicUrl(path);
    const avatar_url = urlData.publicUrl + "?v=" + Date.now();
    const { error: updateError } = await db.from("players").update({ avatar_url }).eq("player_id", b.player_id);
    if (updateError) return reply(500, { error: "avatar_save_failed" });
    return reply(200, { ok: true, avatar_url });
  }
  if (b.action === "remove-avatar") {
    if (!UUID.test(b.player_id ?? "")) return reply(400, { error: "bad_player" });
    const path = b.player_id + ".jpg";
    await db.storage.from("player-avatars").remove([path]);
    const { error } = await db.from("players").update({ avatar_url: null }).eq("player_id", b.player_id);
    return error ? reply(500, { error: "avatar_remove_failed" }) : reply(200, { ok: true });
  }

  if (b.action === "push-subscribe") {
    if (!UUID.test(b.player_id ?? "") || !b.subscription || typeof b.subscription.endpoint !== "string" ||
        !b.subscription.endpoint.startsWith("https://") || !b.subscription.keys?.p256dh || !b.subscription.keys?.auth) return reply(400, { error: "bad_subscription" });
    const { data: player } = await db.from("players").select("player_id").eq("player_id", b.player_id).maybeSingle();
    if (!player) return reply(404, { error: "no_player" });
    const { error } = await db.from("push_subscriptions").upsert({
      player_id: b.player_id, endpoint: b.subscription.endpoint, subscription: b.subscription,
      updated_at: new Date().toISOString()
    }, { onConflict: "endpoint" });
    return error ? reply(500, { error: "subscription_save_failed" }) : reply(200, { ok: true, push_ready: PUSH_READY });
  }
  if (b.action === "push-unsubscribe") {
    if (!UUID.test(b.player_id ?? "") || typeof b.endpoint !== "string") return reply(400, { error: "bad_subscription" });
    const { error } = await db.from("push_subscriptions").delete().eq("player_id", b.player_id).eq("endpoint", b.endpoint);
    return error ? reply(500, { error: "unsubscribe_failed" }) : reply(200, { ok: true });
  }
  if (b.action === "publish-update") {
    const admin = Deno.env.get("ARCADE_ADMIN_TOKEN") ?? "";
    if (!admin || typeof b.admin_token !== "string" || b.admin_token !== admin) return reply(401, { error: "unauthorized" });
    if (typeof b.version !== "string" || b.version.length > 40 || typeof b.title !== "string" || typeof b.message !== "string") return reply(400, { error: "bad_release" });
    const { error } = await db.from("arcade_releases").upsert({
      id: true, version: b.version, title: b.title.slice(0, 100), message: b.message.slice(0, 240),
      published_at: new Date().toISOString()
    }, { onConflict: "id" });
    if (error) return reply(500, { error: "release_save_failed" });
    await pushEveryone({ title: b.title.slice(0, 100), body: b.message.slice(0, 240), tag: "arcade-update-" + b.version, url: "/Nabeel-Arcade/" });
    return reply(200, { ok: true, sent: PUSH_READY });
  }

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
      const { data, error } = await db.from("arcade_points").select("player_id,nickname,total,pos,avatar_url").order("total", { ascending: false }).order("nickname").limit(50);
      if (error) return reply(500, { error: "server_error" });
      let mine = null;
      if (me && !(data ?? []).some((r: any) => r.player_id === me)) {
        const r = await db.from("arcade_points").select("nickname,total,pos,avatar_url").eq("player_id", me).maybeSingle();
        if (r.data) mine = { pos: r.data.pos, nickname: r.data.nickname, value: r.data.total, avatar_url: r.data.avatar_url };
      }
      return reply(200, { ok: true, rows: (data ?? []).map((r: any) => ({ pos: r.pos, nickname: r.nickname, value: r.total, avatar_url: r.avatar_url, me: r.player_id === me })), mine });
    }
    if (typeof b.game_id !== "string" || !DIFFS.includes(b.difficulty)) return reply(400, { error: "bad_board" });
    const { data, error } = await db.from("board_best").select("player_id,nickname,best,pos,avatar_url").eq("game_id", b.game_id).eq("difficulty", b.difficulty)
      .order("best", { ascending: false }).order("nickname").limit(50);
    if (error) return reply(500, { error: "server_error" });
    let mine = null;
    if (me && !(data ?? []).some((r: any) => r.player_id === me)) {
      const r = await db.from("board_best").select("nickname,best,pos,avatar_url").eq("game_id", b.game_id).eq("difficulty", b.difficulty).eq("player_id", me).maybeSingle();
      if (r.data) mine = { pos: r.data.pos, nickname: r.data.nickname, value: r.data.best, avatar_url: r.data.avatar_url };
    }
    return reply(200, { ok: true, rows: (data ?? []).map((r: any) => ({ pos: r.pos, nickname: r.nickname, value: r.best, avatar_url: r.avatar_url, me: r.player_id === me })), mine });
  }

  if (b.action === "profile") {
    if (!UUID.test(b.player_id ?? "")) return reply(400, { error: "bad_player" });
    const [pts, stats, boards, un, count] = await Promise.all([
      db.from("arcade_points").select("nickname,total,board_points,ach_count,pos,avatar_url").eq("player_id", b.player_id).maybeSingle(),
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

  if (b.action === "sync") {
    const list = Array.isArray(b.scores) ? b.scores.slice(0, MAX_BATCH) : [];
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
    if (ach.fresh.length) {
      const { data: earned } = await db.from("achievements").select("achievement_id,title,description,icon").in("achievement_id", ach.fresh);
      const names = (earned ?? []).map((x: any) => x.title);
      await pushPlayer(b.player_id, {
        title: (earned?.[0]?.icon ?? "🏅") + " Achievement unlocked!",
        body: names.length === 1 ? names[0] : names.length + " new achievements: " + names.join(", "),
        tag: "arcade-achievement-" + ach.fresh[0], url: "/Nabeel-Arcade/#/me"
      });
    }
    await notifyRankChanges();
    return reply(200, { ok: true, results, unlocked: ach.all, fresh: ach.fresh });
  }
  return reply(400, { error: "bad_action" });
});
