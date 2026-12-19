'use strict';
/* NABEEL ARCADE home screen: Games, Ranks and Me. */
const $ = id => document.getElementById(id);
const APP_VERSION = '4';
const GAMES = window.ARCADE_GAMES, DIFFS = ['easy', 'normal', 'hard'], DN = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let tab = 'games', sel = { game: 'arcade', diff: 'normal' }, me = null, token = 0;

/* ---------- small helpers ---------- */
function toast(msg, cls) {
  const d = document.createElement('div'); d.textContent = msg; if (cls) d.className = cls; $('toast').appendChild(d);
  setTimeout(() => d.remove(), 3600);
}
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; };
async function paintChip() {
  const n = await Arcade.pendingCount(), on = navigator.onLine, c = $('chip');
  c.classList.toggle('off', !on); c.classList.toggle('wait', n > 0 && Arcade.hasApi());
  c.querySelector('b').textContent = !Arcade.hasApi() ? 'Saved on this phone' : n ? n + ' pending' + (on ? '' : ' (offline)') : on ? 'Synced' : 'Offline';
}

/* ---------- Games tab ---------- */
async function viewGames() {
  const [ov, prof] = await Promise.all([Arcade.overview(), Arcade.profile()]);
  const pd = prof && prof.data, pts = pd && pd.points;
  let h = '<div class="strip">' +
    '<div class="tile"><b>' + (pts ? pts.total : '-') + '</b><small>ARCADE POINTS</small></div>' +
    '<div class="tile"><b>' + (pts ? '#' + pts.pos : '-') + '</b><small>POSITION</small></div>' +
    '<div class="tile"><b>' + ov.stats.total + '</b><small>PLAYS</small></div></div>';
  for (const g of GAMES) {
    const chips = DIFFS.map(d => {
      const b = ov.stats.best[g.id + '|' + d]; if (b === undefined) return '';
      const r = pd && pd.bests.find(x => x.game_id === g.id && x.difficulty === d && x.best === b);
      return '<span>' + DN[d] + ' <b>' + b + '</b>' + (r && r.pos ? ' #' + r.pos : '') + '</span>';
    }).join('') || '<span>No scores yet</span>';
    h += '<article class="card" style="--c:' + g.color + '"><div class="ic">' + g.icon + '</div><div class="tx"><h3>' + esc(g.title) + '</h3><p>' + esc(g.desc) + '</p><div class="bests">' + chips + '</div></div><button class="go" data-g="' + g.id + '">PLAY</button></article>';
  }
  h += '<p class="note">More games are coming. Scores and achievements from all games count together.</p>';
  return h;
}

/* ---------- Ranks tab ---------- */
async function viewRanks() {
  const pills = ['arcade'].concat(GAMES.map(g => g.id));
  let h = '<div class="pills">' + pills.map(id => '<button data-b="' + id + '" class="' + (sel.game === id ? 'on' : '') + '">' + (id === 'arcade' ? 'Overall' : esc(GAMES.find(g => g.id === id).title)) + '</button>').join('') + '</div>';
  if (sel.game !== 'arcade') h += '<div class="pills">' + DIFFS.map(d => '<button data-d="' + d + '" class="' + (sel.diff === d ? 'on' : '') + '">' + DN[d] + '</button>').join('') + '</div>';
  if (!Arcade.hasApi()) return h + '<p class="empty">The online leaderboard is not switched on yet.<br>Ask Nabeel to finish the setup.</p>';
  const r = await Arcade.board(sel.game, sel.game === 'arcade' ? undefined : sel.diff);
  if (!r || r.failed) return h + '<p class="empty">' + (r && r.failed ? 'The server is not answering right now.<br>This page will refresh by itself.' : 'Go online once to load the leaderboard.') + '</p>';
  const rows = r.data.rows || [];
  if (sel.game === 'arcade') h += '<p class="note">Overall = position points on every board (1st = 10 ... 10th = 1) + 5 per achievement</p>';
  if (!rows.length) h += '<p class="empty">No scores yet. Be the first!</p>';
  h += rows.map(x => '<div class="row r' + x.pos + (x.me ? ' me' : '') + '"><span class="pos">' + x.pos + '</span><span class="nm">' + esc(x.nickname) + '</span><span class="v">' + x.value + '</span></div>').join('');
  if (r.data.mine) h += '<div class="gap">...</div><div class="row me"><span class="pos">' + r.data.mine.pos + '</span><span class="nm">' + esc(r.data.mine.nickname) + '</span><span class="v">' + r.data.mine.value + '</span></div>';
  const pend = await Arcade.pendingCount();
  h += '<p class="note">' + (r.live ? 'Live now' : 'Offline: saved list from ' + ago(r.t)) + (pend ? ' | your ' + pend + ' unsynced play' + (pend > 1 ? 's' : '') + ' will count after sync' : '') + '</p>';
  return h;
}

/* ---------- Me tab ---------- */
async function viewMe() {
  const [ov, prof] = await Promise.all([Arcade.overview(), Arcade.profile()]);
  const pd = prof && prof.data, pts = pd && pd.points, cat = ov.catalog.achievements;
  const have = Object.assign({}, ov.unlocked); if (pd) (pd.unlocked || []).forEach(id => have[id] = have[id] || 1);
  const done = cat.filter(a => have[a.achievement_id]).length;
  let h = '<div class="hero"><h2>' + esc(ov.player ? ov.player.nick : '') + '</h2><p>' + (pts ? 'Position #' + pts.pos + ' of ' + pd.players + ' players' : 'Your position appears after your first sync') + '</p></div>';
  h += '<div class="strip"><div class="tile"><b>' + (pts ? pts.total : '-') + '</b><small>POINTS</small></div><div class="tile"><b>' + ov.stats.total + '</b><small>PLAYS</small></div><div class="tile"><b>' + done + '/' + cat.length + '</b><small>ACHIEVEMENTS</small></div></div>';
  const rowsB = [];
  for (const g of GAMES) for (const d of DIFFS) {
    const b = ov.stats.best[g.id + '|' + d]; if (b === undefined) continue;
    const r = pd && pd.bests.find(x => x.game_id === g.id && x.difficulty === d);
    rowsB.push('<tr><td>' + esc(g.title) + '</td><td>' + DN[d] + '</td><td><b>' + b + '</b></td><td>' + (r && r.pos && r.best === b ? '#' + r.pos : '-') + '</td></tr>');
  }
  h += '<h2>My best scores</h2>' + (rowsB.length ? '<table class="tbl"><tr><th>GAME</th><th>LEVEL</th><th>BEST</th><th>RANK</th></tr>' + rowsB.join('') + '</table>' : '<p class="note">Play a game to see your scores here.</p>');
  h += '<h2>Achievements</h2><div class="grid">' + cat.map(a => '<div class="ach' + (have[a.achievement_id] ? ' on' : '') + '"><span class="i">' + esc(a.icon) + '</span><b>' + esc(a.title) + '</b><small>' + esc(a.description) + '</small></div>').join('') + '</div>';
  h += '<div class="sync"><span>' + (!ov.hasApi ? 'Server not set up: scores are saved on this phone only.' : ov.pending ? ov.pending + ' play' + (ov.pending > 1 ? 's' : '') + ' will upload by themselves' + (navigator.onLine ? ' in a moment' : ' when you are online') : 'All plays are uploaded' + (ov.lastSync ? ' (' + ago(ov.lastSync) + ')' : '')) + '</span>' +
    '</div>';
  h += '<button class="btn alt" id="rename" style="width:100%">Change nickname</button>';
  h += '<p class="note">Arcade version ' + APP_VERSION + ' | <a href="check.html" style="color:var(--lime)">Connection check</a></p>';
  return h;
}

/* ---------- drawing the current tab ---------- */
async function render() {
  const my = ++token;
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  let html;
  try { html = await (tab === 'games' ? viewGames() : tab === 'ranks' ? viewRanks() : viewMe()); } catch (e) { html = '<p class="empty">Something went wrong. Please reload the page.</p>'; }
  if (my !== token) return;
  const v = $('view'), top = v.scrollTop; v.innerHTML = html; v.scrollTop = top; paintChip();
}
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
$('view').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.g) openGame(t.dataset.g);
  else if (t.dataset.b) { sel.game = t.dataset.b; render(); }
  else if (t.dataset.d) { sel.diff = t.dataset.d; render(); }
  else if (t.id === 'rename') openReg('Choose a new nickname.');
});

/* ---------- registration ---------- */
function openReg(msg, err) {
  $('regMsg').textContent = msg || 'Pick a nickname. Your friends will see it on the leaderboard.';
  $('regErr').hidden = !err; $('regErr').textContent = err || ''; $('nick').value = me ? me.nick : ''; $('reg').hidden = false; $('nick').focus();
}
$('regGo').onclick = async () => {
  const n = $('nick').value.trim(), e = $('regErr');
  if (!/^[A-Za-z0-9_ ]{3,16}$/.test(n)) { e.textContent = 'Use 3 to 16 letters, numbers, spaces or underscores.'; e.hidden = false; return; }
  $('regGo').disabled = true; $('regGo').textContent = 'Checking...';
  const r = await Arcade.register(n);
  $('regGo').disabled = false; $('regGo').textContent = "Let's play";
  if (!r.ok) { e.textContent = r.error; e.hidden = false; return; }
  me = await Arcade.getPlayer(); $('reg').hidden = true; render();
};
$('nick').addEventListener('keydown', e => { if (e.key === 'Enter') $('regGo').click(); });
addEventListener('arcade-nick-conflict', () => openReg('Your nickname was taken by another player. Choose a new one. Your scores are safe.', 'That nickname is already used.'));

/* ---------- playing a game ---------- */
function openGame(id) {
  const g = GAMES.find(x => x.id === id); if (!g || !me) return;
  $('ptitle').textContent = g.title; $('frame').src = g.path + '?hub=1&nick=' + encodeURIComponent(me.nick); $('play').hidden = false;
  history.pushState({ game: id }, '');
}
function closeGame() { $('play').hidden = true; $('frame').src = 'about:blank'; render(); Arcade.sync(); }
$('back').onclick = () => { if (history.state && history.state.game) history.back(); else closeGame(); };
addEventListener('popstate', () => { if (!$('play').hidden) closeGame(); });
addEventListener('message', async e => {
  const d = e.data;
  if (!d || d.arcade !== 'score' || e.source !== $('frame').contentWindow) return;
  const g = GAMES.find(x => x.id === d.game);
  if (!g || !DIFFS.includes(d.difficulty) || !Number.isInteger(d.score) || d.score < 0 || d.score > g.max) return;
  await Arcade.recordRun(g.id, d.difficulty, d.score);
  toast(g.title + ': ' + d.score + ' saved' + (Arcade.hasApi() ? (navigator.onLine ? ' - uploading' : ' - will upload when online') : ''));
});

/* ---------- achievements, sync and connection events ---------- */
addEventListener('arcade-unlocked', async e => {
  const cat = (await Arcade.overview()).catalog.achievements;
  (e.detail || []).forEach((id, i) => { const a = cat.find(x => x.achievement_id === id); if (a) setTimeout(() => toast(a.icon + ' Achievement: ' + a.title, 'ach'), 900 + i * 1200); });
});
setInterval(() => { if (navigator.onLine && $('play').hidden && $('reg').hidden) render(); }, 45000);   /* keep rankings fresh */
let timer = null;
function later() { clearTimeout(timer); timer = setTimeout(() => { paintChip(); if ($('play').hidden && $('reg').hidden) render(); }, 400); }
addEventListener('arcade-sync', later); addEventListener('online', later); addEventListener('offline', later);

/* ---------- start ---------- */
(async function start() {
  me = await Arcade.getPlayer().catch(() => null);
  if (!me) openReg();
  render();
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
