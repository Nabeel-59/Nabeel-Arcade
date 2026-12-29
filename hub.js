'use strict';
/* NABEEL ARCADE website: Home, Leaderboard and My profile pages. */
const APP_VERSION = '23';
const $ = id => document.getElementById(id);
const gameExit = document.getElementById('gameExit');
if (gameExit) gameExit.onclick = () => closeGame();
const GAMES = window.ARCADE_GAMES, DIFFS = ['easy', 'normal', 'hard'], DN = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const routeTab = () => { const h = location.hash.replace(/^#\/?/, ''); return h === 'ranks' ? 'ranks' : h === 'me' ? 'me' : 'games'; };
let tab = routeTab(), sel = { game: 'arcade', diff: 'normal' }, me = null, token = 0, installEvent = null;
$('ver').textContent = APP_VERSION;

/* ---------- helpers ---------- */
function toast(msg, cls) {
  const d = document.createElement('div'); d.textContent = msg; if (cls) d.className = cls; $('toast').appendChild(d);
  setTimeout(() => d.remove(), 3600);
}

/* ---------- browser alerts ---------- */
function paintNotifyButton() {
  const b = $('notify');
  if (!b) return;
  if (!('Notification' in window)) {
    b.textContent = 'Alerts unavailable'; b.disabled = true;
    b.title = 'This browser does not support notifications.';
    return;
  }
  b.disabled = false;
  if (Notification.permission === 'granted') {
    b.textContent = 'Alerts enabled'; b.classList.add('on');
    b.title = 'Achievement alerts are enabled in this browser.';
  } else if (Notification.permission === 'denied') {
    b.textContent = 'Alerts blocked'; b.classList.remove('on');
    b.title = 'Allow notifications for this site in your browser settings.';
  } else {
    b.textContent = 'Enable alerts'; b.classList.remove('on');
    b.title = 'Allow Nabeel Arcade to show achievement notifications.';
  }
}
async function sendBrowserAlert(title, body, tag) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, { body, icon: 'art/icon-192.png', badge: 'art/icon-192.png', tag });
        return;
      }
    }
    new Notification(title, { body, icon: 'art/icon-192.png', tag });
  } catch (_) { /* Browser or device may suppress notifications. */ }
}
async function enableAlerts() {
  const b = $('notify');
  if (!('Notification' in window)) {
    toast('This browser does not support notifications.');
    paintNotifyButton();
    return;
  }
  if (Notification.permission === 'denied') {
    toast('Alerts are blocked. Allow notifications for this site in browser settings.');
    paintNotifyButton();
    return;
  }
  if (Notification.permission === 'granted') {
    paintNotifyButton();
    toast('Achievement alerts are already enabled.');
    return;
  }
  if (b) { b.disabled = true; b.textContent = 'Please allow...'; }
  try {
    const permission = await Notification.requestPermission();
    paintNotifyButton();
    if (permission === 'granted') {
      toast('Alerts enabled! You will receive achievement alerts while the arcade is active.');
      await sendBrowserAlert('Nabeel Arcade', 'Achievement alerts are now enabled on this device.', 'arcade-alerts-enabled');
    } else if (permission === 'denied') {
      toast('Notifications were blocked. You can allow them in browser site settings.');
    } else {
      toast('Notification permission was not granted.');
    }
  } catch (_) {
    paintNotifyButton();
    toast('Could not enable notifications in this browser.');
  }
}
$('notify').addEventListener('click', enableAlerts);
paintNotifyButton();
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; };
const initial = n => esc((n || '?').trim().charAt(0).toUpperCase());
async function paintChip() {
  const on = navigator.onLine, c = $('chip');
  c.classList.toggle('off', !on); c.classList.remove('wait');
  c.querySelector('b').textContent = on ? 'Online' : 'Offline';
  $('userPill').hidden = !me; if (me) { $('userAv').textContent = (me.nick || '?').charAt(0).toUpperCase(); $('userName').textContent = me.nick; }
}
const bestChips = (ov, pd, g) => DIFFS.map(d => {
  const b = ov.stats.best[g.id + '|' + d]; if (b === undefined) return '';
  const r = pd && pd.bests.find(x => x.game_id === g.id && x.difficulty === d && x.best === b);
  return '<span>' + DN[d] + ' <b>' + b + '</b>' + (r && r.pos ? ' #' + r.pos : '') + '</span>';
}).join('') || '<span>No scores yet</span>';
const rowHtml = x => '<div class="row r' + x.pos + (x.me ? ' me' : '') + '"><span class="pos">' + x.pos + '</span><span class="nm">' + esc(x.nickname) + '</span><span class="v">' + x.value + '</span></div>';

/* ---------- Home page ---------- */
async function viewHome() {
  const [ov, prof, top] = await Promise.all([Arcade.overview(), Arcade.profile(), Arcade.board('arcade')]);
  const pd = prof && prof.data, pts = pd && pd.points, rows = (top && top.data && top.data.rows) || [];
  const done = Object.keys(ov.unlocked).length, total = ov.catalog.achievements.length;
  let h = '<section class="hero"><div><span class="eyebrow">FREE &middot; WORKS OFFLINE &middot; MADE BY NABEEL</span>' +
    '<h1>' + (me ? 'Welcome back,<br>' + esc(me.nick) + '!' : 'Play mini games.<br>Beat your friends.') + '</h1>' +
    '<p class="lead">Your friends are already here. Jump in, set a high score and claim the top spot! 🏆 Play on phone or laptop, even offline, and your scores will sync when you are back online.</p>' +
    '<div class="cta"><button class="btn lime" data-scroll="games-grid">Play now</button><a class="btn alt" href="#/ranks" data-t="ranks">See leaderboard</a></div>' +
    '<div class="facts"><div><b>' + GAMES.length + '</b><span>GAMES</span></div><div><b>' + (pd ? pd.players : '-') + '</b><span>PLAYERS</span></div><div><b>' + ov.stats.total + '</b><span>YOUR PLAYS</span></div></div></div>' +
    '<div class="hero-art" aria-hidden="true"><img class="a1" src="' + esc(GAMES[GAMES.length - 1].art) + '" alt=""><img class="a2" src="' + esc(GAMES[0].art) + '" alt=""></div></section>';
  h += '<div class="sec" id="games-grid"><h2>Our games</h2></div><div class="cols"><div><div class="games">';
  for (const g of GAMES) {
    h += '<article class="gcard" style="--c:' + esc(g.color) + '"><div class="gart"><img src="' + esc(g.art) + '" alt="" loading="lazy"><span class="tag">' + g.icon + '</span></div><div class="gbody"><h3>' + esc(g.title) + '</h3><p>' + esc(g.desc) + '</p><div class="bests">' + bestChips(ov, pd, g) + '</div><button class="go" data-g="' + g.id + '">Play now</button></div></article>';
  }
  h += '<article class="gcard soon"><div><span style="font-size:36px">&#10024;</span><b>More games coming</b>New mini games are added all the time.</div></article></div></div>' +
    '<aside>' +
    '<section class="panel"><h3>Your stats</h3><div class="mini"><div><b>' + (pts ? pts.total : '-') + '</b><small>POINTS</small></div><div><b>' + (pts ? '#' + pts.pos : '-') + '</b><small>RANK</small></div><div><b>' + done + '/' + total + '</b><small>BADGES</small></div></div>' +
    '<div class="progress"><i style="width:' + Math.round(100 * done / Math.max(1, total)) + '%"></i></div><a class="more" href="#/me" data-t="me">View my profile</a></section>' +
    '<section class="panel"><h3>Top players</h3>' + (!Arcade.hasApi() ? '<p class="note">The online leaderboard is not switched on yet.</p>' : rows.length ? rows.slice(0, 5).map(rowHtml).join('') : '<p class="note">' + (top && top.failed ? 'The server is not answering right now.' : 'No scores yet. Be the first!') + '</p>') + '<a class="more" href="#/ranks" data-t="ranks">Full leaderboard</a></section>' +
    '<section class="panel"><h3>How it works</h3><ol class="steps"><li>Pick a nickname (no password).</li><li>Play any game and set a score.</li><li>Earn points and badges, climb the board.</li></ol></section>' +
    '</aside></div>';
  return h;
}

/* ---------- Leaderboard page ---------- */
async function viewRanks() {
  const pills = ['arcade'].concat(GAMES.map(g => g.id));
  const title = sel.game === 'arcade' ? 'Overall ranking' : GAMES.find(g => g.id === sel.game).title + ' - ' + DN[sel.diff];
  let h = '<div class="pagehead"><h1>Leaderboard</h1><p>See where you and your friends stand.</p></div><div class="rk"><div class="filters panel"><div class="fl">BOARD</div><div class="pills">' +
    pills.map(id => '<button data-b="' + id + '" class="' + (sel.game === id ? 'on' : '') + '">' + (id === 'arcade' ? 'Overall' : esc(GAMES.find(g => g.id === id).title)) + '</button>').join('') + '</div>' +
    (sel.game !== 'arcade' ? '<div class="fl">DIFFICULTY</div><div class="pills">' + DIFFS.map(d => '<button data-d="' + d + '" class="' + (sel.diff === d ? 'on' : '') + '">' + DN[d] + '</button>').join('') + '</div>' : '') + '</div><div class="board"><div class="sec" style="margin-top:0"><h2>' + esc(title) + '</h2></div>';
  if (!Arcade.hasApi()) return h + '<p class="empty">The online leaderboard is not switched on yet.<br>Ask Nabeel to finish the setup.</p></div></div>';
  const r = await Arcade.board(sel.game, sel.game === 'arcade' ? undefined : sel.diff);
  if (!r || r.failed) return h + '<p class="empty">' + (r && r.failed ? 'The server is not answering right now.' : (navigator.onLine ? 'Loading leaderboard…' : 'Go online once to load the leaderboard.')) + '</p></div></div>';
  const rows = r.data.rows || [];
  if (sel.game === 'arcade') h += '<p class="note" style="text-align:left">Points = position points on every board (1st = 10 ... 10th = 1) + 5 per achievement.</p>';
  if (!rows.length) h += '<p class="empty">No scores yet. Be the first!</p>';
  let rest = rows;
  if (rows.length >= 3) {
    const pod = (x, k, medal) => '<div class="pod p' + k + (x.me ? ' me' : '') + '"><span class="medal">' + medal + '</span><span class="av">' + initial(x.nickname) + '</span><b>' + esc(x.nickname) + '</b><span class="v">' + x.value + '</span></div>';
    h += '<div class="podium">' + pod(rows[1], 2, '&#129352;') + pod(rows[0], 1, '&#129351;') + pod(rows[2], 3, '&#129353;') + '</div>'; rest = rows.slice(3);
  }
  h += rest.map(rowHtml).join('');
  if (r.data.mine) h += '<div class="gap">...</div>' + rowHtml(Object.assign({ me: true }, r.data.mine));
  const pend = await Arcade.pendingCount();
  h += '<p class="note">' + (r.live ? 'Live now' : 'Offline: saved list from ' + ago(r.t)) + (pend ? ' | ' + pend + ' new play' + (pend > 1 ? 's are' : ' is') + ' waiting until you are online' : '') + '</p></div></div>';
  return h;
}

/* ---------- My profile page ---------- */
async function viewMe() {
  const [ov, prof] = await Promise.all([Arcade.overview(), Arcade.profile()]);
  const pd = prof && prof.data, pts = pd && pd.points, cat = ov.catalog.achievements;
  const have = Object.assign({}, ov.unlocked); if (pd) (pd.unlocked || []).forEach(id => have[id] = have[id] || 1);
  const done = cat.filter(a => have[a.achievement_id]).length, nick = ov.player ? ov.player.nick : '';
  let h = '<section class="prof"><span class="av big">' + initial(nick) + '</span><div><h1>' + esc(nick) + '</h1><p>' + (pts ? 'Rank #' + pts.pos + ' of ' + pd.players + ' players' : 'Your rank appears after your first online score') + '</p></div><button class="btn" id="rename">Change nickname</button><button class="btn alt" id="logout">Log out</button></section>';
  h += '<div class="tiles"><div class="tile"><b>' + (pts ? pts.total : '-') + '</b><small>ARCADE POINTS</small></div><div class="tile"><b>' + ov.stats.total + '</b><small>GAMES PLAYED</small></div><div class="tile"><b>' + done + '/' + cat.length + '</b><small>ACHIEVEMENTS</small></div></div>';
  const rowsB = [];
  for (const g of GAMES) for (const d of DIFFS) {
    const b = ov.stats.best[g.id + '|' + d]; if (b === undefined) continue;
    const r = pd && pd.bests.find(x => x.game_id === g.id && x.difficulty === d);
    rowsB.push('<tr><td>' + esc(g.title) + '</td><td>' + DN[d] + '</td><td><b>' + b + '</b></td><td>' + (r && r.pos && r.best === b ? '#' + r.pos : '-') + '</td></tr>');
  }
  const status = !ov.hasApi ? 'Offline: scores are saved on this device.' : !navigator.onLine ? 'Offline: new scores are saved here and will upload when you are online.' : ov.pending ? 'Online: ' + ov.pending + ' play' + (ov.pending > 1 ? 's are' : ' is') + ' waiting to upload.' : 'Online: your scores are up to date.';
  h += '<div class="two"><section class="panel"><h3>My best scores</h3>' + (rowsB.length ? '<table class="tbl"><tr><th>GAME</th><th>LEVEL</th><th>BEST</th><th>RANK</th></tr>' + rowsB.join('') + '</table>' : '<p class="note">Play a game to see your scores here.</p>') + '</section>' +
    '<section class="panel"><h3>Connection status</h3><div class="connection' + (navigator.onLine ? '' : ' off') + '"><i></i><span>' + status + '</span></div><p class="note" style="text-align:left">You never need to press anything. Plays upload automatically in the background.</p></section></div>';
  h += '<div class="sec"><h2>Achievements</h2></div><div class="grid">' + cat.map(a => '<div class="ach' + (have[a.achievement_id] ? ' on' : '') + '"><span class="i">' + esc(a.icon) + '</span><b>' + esc(a.title) + '</b><small>' + esc(a.description) + '</small></div>').join('') + '</div>';
  return h;
}

/* ---------- drawing the current page ---------- */
async function render(toTop) {
  const my = ++token;
  document.querySelectorAll('.nav a[data-t],.tabs a[data-t],#userPill').forEach(a => a.classList.toggle('on', a.dataset.t === tab && a.id !== 'userPill'));
  let html;
  try { html = await (tab === 'games' ? viewHome() : tab === 'ranks' ? viewRanks() : viewMe()); } catch (e) { html = '<p class="empty">Something went wrong. Please reload the page.</p>'; }
  if (my !== token) return;
  const y = window.scrollY; $('view').innerHTML = html; window.scrollTo(0, toTop ? 0 : y); paintChip();
}
function setTab(t) {
  tab = t; const h = t === 'games' ? '#/' : '#/' + t;
  if (location.hash !== h) history.pushState(null, '', h);
  render(true);
}
document.addEventListener('click', async e => {
  const t = e.target.closest('a[data-t],button,[data-scroll]'); if (!t) return;
  if (t.dataset.t) { e.preventDefault(); setTab(t.dataset.t); }
  else if (t.dataset.scroll) { const el = $(t.dataset.scroll); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (t.dataset.g) openGame(t.dataset.g);
  else if (t.dataset.b) { sel.game = t.dataset.b; render(); }
  else if (t.dataset.d) { sel.diff = t.dataset.d; render(); }
  else if (t.id === 'rename') openReg('Choose a new nickname.');
  else if (t.id === 'logout') {if(confirm('Log out of Nabeel Arcade on this device? Your profile and scores will stay safe.')){await Arcade.signOut();me=null;window.__arcadeSignedIn=false;openReg('You have been logged out. Sign in again to play online.');render();}}
  else if (t.id === 'install' && installEvent) { installEvent.prompt(); installEvent = null; $('install').hidden = true; }
});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { $('install').hidden = true; toast('Arcade installed!'); });

/* ---------- registration ---------- */
function openReg(msg, err) {
  $('regMsg').textContent=msg||'Sign in with Google to create your Arcade account.';$('regErr').hidden=!err;$('regErr').textContent=err||'';const signed=!!window.__arcadeSignedIn;$('googleGo').hidden=signed;$('nickArea').hidden=!signed;$('privacyNotice').hidden=signed;$('nick').value=me?me.nick:'';$('reg').hidden=false;if(signed)$('nick').focus();
}
$('googleGo').onclick=async()=>{const b=$('googleGo');b.disabled=true;b.textContent='Connecting to Google...';const r=await Arcade.signIn();if(r.error){b.disabled=false;b.textContent='Continue with Google';toast('Google sign-in could not start. Check Google provider settings.');}};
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
  $('frame').src = g.path + '?hub=1&nick=' + encodeURIComponent(me.nick); $('play').hidden = false;
  widen(g.path); document.body.style.overflow = 'hidden'; history.pushState({ game: id }, '');
}
// on a laptop or desktop, Operation Mayhem uses the whole window instead of the phone-shaped box
function widen(path) {
  const f = $('frame'), box = f.parentElement;
  if (box.dataset.old === undefined) { box.dataset.old = box.style.cssText; f.dataset.old = f.style.cssText; }
  box.style.cssText = box.dataset.old; f.style.cssText = f.dataset.old;
  if (!path.includes('scrap-commandos') || !matchMedia('(pointer:fine)').matches) return;
  box.style.cssText += ';position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border-radius:0;display:flex;flex-direction:column;transform:none';
  f.style.cssText += ';flex:1;width:100%;height:100%;min-height:0;max-height:none;aspect-ratio:auto';
  f.addEventListener('load', () => f.contentWindow.focus(), { once: true });
}
function closeGame() { $('play').hidden = true; $('frame').src = 'about:blank'; document.body.style.overflow = ''; render(); Arcade.sync(); }
addEventListener('popstate', () => { if (!$('play').hidden) { closeGame(); return; } tab = routeTab(); render(true); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('play').hidden) { e.preventDefault(); if (history.state && history.state.game) history.back(); else closeGame(); } });
addEventListener('message', async e => {
  const d = e.data;
  if (!d || e.source !== $('frame').contentWindow) return;
  if (d.arcade === 'exit-game') {
    closeGame();
    if (history.state && history.state.game) history.replaceState({}, '', location.href);
    return;
  }
  if (d.arcade !== 'score') return;
  const g = GAMES.find(x => x.id === d.game);
  if (!g || !DIFFS.includes(d.difficulty) || !Number.isInteger(d.score) || d.score < 0 || d.score > g.max) return;
  await Arcade.recordRun(g.id, d.difficulty, d.score);
  toast(g.title + ': ' + d.score + ' saved - ' + (navigator.onLine ? 'online' : 'offline'));
});

/* ---------- achievements, sync and connection events ---------- */
addEventListener('arcade-unlocked', async e => {
  const cat = (await Arcade.overview()).catalog.achievements;
  (e.detail || []).forEach((id, i) => {
    const a = cat.find(x => x.achievement_id === id);
    if (a) {
      setTimeout(() => toast(a.icon + ' Achievement: ' + a.title, 'ach'), 900 + i * 1200);
      sendBrowserAlert('Achievement unlocked: ' + a.title, 'You earned a new Nabeel Arcade achievement!', 'arcade-achievement-' + id);
    }
  });
});
/* Cache-first requests refresh stale data quietly; no full-screen 45s rerender. */
let timer = null;
function later() { clearTimeout(timer); timer = setTimeout(() => { paintChip(); if ($('play').hidden && $('reg').hidden) render(); }, 400); }
addEventListener('arcade-sync', later); addEventListener('online', later); addEventListener('offline', later);
addEventListener('arcade-data-updated', () => { if ($('play').hidden && $('reg').hidden) render(); });

/* ---------- start ---------- */
(async function start() {
  try {
    let session = null;
    try { await Arcade.initAuth(); session = await Arcade.getSession(); } catch (_) { session = null; }
    window.__arcadeSignedIn = !!session;
    if (session && navigator.onLine) {
      try { me = await Arcade.restorePlayer(); } catch (_) { me = null; }
    }
    if (!me) { try { me = await Arcade.getPlayer(); } catch (_) { me = null; } }
  } catch (_) { try { me = await Arcade.getPlayer(); } catch (_) { me = null; } }
  if (!me) openReg(navigator.onLine ? undefined : 'Connect to the internet once to set up your Arcade profile. After that, you can play offline.');
  render(true);
})();
