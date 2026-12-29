'use strict';
/* Running inside the Nabeel Arcade? Then the Arcade handles nickname, scores and sync. */
const HUB = /[?&]hub=1/.test(location.search);
const HUBNICK = new URLSearchParams(location.search).get('nick') || '';
if (HUB) document.body.classList.add('hub');
window.BSIT_CONFIG = { API_URL: '' };
/* BSIT Flap - Phase 1: playable game, saved on this phone only. Developed by Nabeel. */
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('bsit.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('bsit.' + k, JSON.stringify(v)); } catch (e) {} }
};
const S = {
  music: store.get('music', true), sfx: store.get('sfx', true), diff: store.get('diff', 'normal'),
  nick: store.get('nick', ''), pid: store.get('pid', ''), best: store.get('best', { easy: 0, normal: 0, hard: 0 })
};
if (!S.pid) {
  S.pid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'p-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  store.set('pid', S.pid);
}

/* ---------- constants ---------- */
const W = 360, H = 640, GROUND = 70, PIPE_W = 64, HX = 90, HR = 18, HIT = 13;
const GRAV = 0.38, FLAP = -6.6, MAXV = 10;
const DIFF = {
  easy:   { gap: 175, speed: 2.0, space: 230 },
  normal: { gap: 150, speed: 2.5, space: 215 },
  hard:   { gap: 130, speed: 3.1, space: 200 }
};
const SUBJECTS = ['DSA', 'DLD', 'Networks', 'Calculus', 'OOP', 'Database', 'Soft. Eng.', 'Pak Studies', 'Assignment', 'Quiz', 'Presentation', 'Finals'];
const COLORS = ['#c0392b', '#2c7fb8', '#8e44ad', '#c77d0a', '#168a73', '#4a5d73'];

/* ---------- images ---------- */
const img = {};
['hero.jpg', 'villain.jpg'].forEach(n => { const i = new Image(); i.src = 'assets/' + n; img[n.split('.')[0]] = i; });

/* ---------- audio (synthesised, no files needed) ---------- */
let ac = null;
function audio() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(f, d, type, vol, slide) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.linearRampToValueAtTime(f + slide, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d);
}
const sfx = {
  flap() { if (S.sfx) tone(440, .1, 'square', .06, 220); },
  score() { if (S.sfx) { tone(660, .08, 'square', .06); setTimeout(() => tone(880, .1, 'square', .06), 70); } },
  hit() { if (S.sfx) tone(220, .45, 'sawtooth', .09, -180); }
};
const NOTES = [262, 330, 392, 330, 294, 349, 440, 349, 262, 330, 392, 523, 440, 392, 330, 294];
let musicTimer = null, ni = 0;
function musicSync() {
  if (S.music && !musicTimer) musicTimer = setInterval(() => { tone(NOTES[ni++ % NOTES.length], .2, 'triangle', .035); }, 230);
  if (!S.music && musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}

/* ---------- screens and menu ---------- */
const stage = $('stage'), cv = $('c'), ctx = cv.getContext('2d');
ctx.scale(2, 2);
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
}
addEventListener('resize', fit); fit();
function show(id) { ['menu', 'scores', 'over'].forEach(n => $(n).hidden = n !== id); }
function hideAll() { show(''); }

function net() { const on = navigator.onLine; $('net').classList.toggle('off', !on); $('net').querySelector('b').textContent = on ? 'Online' : 'Offline'; }
addEventListener('online', net); addEventListener('offline', net); net();

function paintToggles() {
  $('tMusic').textContent = 'Music: ' + (S.music ? 'On' : 'Off'); $('tMusic').setAttribute('aria-pressed', S.music);
  $('tSfx').textContent = 'Sound: ' + (S.sfx ? 'On' : 'Off'); $('tSfx').setAttribute('aria-pressed', S.sfx);
  document.querySelectorAll('#diff button').forEach(b => b.classList.toggle('on', b.dataset.d === S.diff));
}
document.querySelectorAll('#diff button').forEach(b => b.onclick = () => { S.diff = b.dataset.d; store.set('diff', S.diff); paintToggles(); });
$('tMusic').onclick = () => { S.music = !S.music; store.set('music', S.music); audio(); musicSync(); paintToggles(); };
$('tSfx').onclick = () => { S.sfx = !S.sfx; store.set('sfx', S.sfx); paintToggles(); };
if (HUB && HUBNICK) { S.nick = HUBNICK; }
$('nick').value = S.nick;
paintToggles();

const hasApi = () => !!(window.BSIT_CONFIG || {}).API_URL;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let tab = 'overall';
function localRows(note) {
  $('lbNote').textContent = note;
  $('scoreRows').className = 'rows';
  $('scoreRows').innerHTML = ['easy', 'normal', 'hard'].map(d => '<div><span>' + d[0].toUpperCase() + d.slice(1) + '</span><b>' + (S.best[d] || 0) + '</b></div>').join('');
}
function loadBoard() {
  document.querySelectorAll('#lbTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  if (!hasApi()) return localRows(HUB ? 'Rankings are in the Arcade menu. Your best scores here:' : 'Online ranking is not set up. Your best scores on this phone:');
  $('lbNote').textContent = 'Loading...'; $('scoreRows').innerHTML = '';
  const mine = tab;
  Store.api({ action: 'leaderboard', difficulty: tab }).then(r => {
    if (mine !== tab) return;
    if (!r.ok) throw new Error('server');
    const rows = r.json.rows || [];
    $('lbNote').textContent = rows.length ? 'Scores appear here after they sync.' : 'No scores yet. Be the first!';
    $('scoreRows').className = 'rows lb';
    $('scoreRows').innerHTML = rows.map((x, i) => '<div class="' + (x.nickname === S.nick ? 'me' : '') + '"><span>' + (i + 1) + '. ' + esc(x.nickname) + '</span><b>' + x.best + '</b></div>').join('');
  }).catch(() => { if (mine === tab) localRows('Cannot reach the server. Your best scores on this phone:'); });
}
document.querySelectorAll('#lbTabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; loadBoard(); });
$('openScores').onclick = () => { show('scores'); loadBoard(); };
$('closeScores').onclick = () => show('menu');
$('toMenu').onclick = () => { state = 'menu'; show('menu'); };

function validNick(n) { return /^[A-Za-z0-9_ ]{3,16}$/.test(n) && n.trim() === n; }
let starting = false;
async function begin() {
  if (starting) return;
  const n = $('nick').value.trim(), e = $('err');
  const fail = t => { e.textContent = t; e.hidden = false; };
  if (!validNick(n)) return fail('Use 3 to 16 letters, numbers, spaces or underscores.');
  starting = true; audio();
  if (hasApi() && navigator.onLine) {                 /* the server checks that nobody else has this nickname */
    $('play').textContent = 'Checking...';
    try {
      const r = await Store.api({ action: 'register', player_id: S.pid, nickname: n });
      if (r.status === 409) { $('play').textContent = 'Play'; starting = false; return fail('That nickname is taken. Choose another one.'); }
      if (!r.ok) throw new Error('server');
    } catch (err) { /* server unreachable: play anyway, the server checks again when the score syncs */ }
    $('play').textContent = 'Play';
  }
  starting = false; e.hidden = true; S.nick = n; store.set('nick', n);
  Store.savePlayer(S.pid, n).catch(() => {});
  musicSync(); hideAll(); reset(); state = 'ready'; Store.sync();
}
addEventListener('bsit-nick-conflict', () => {        /* a queued score was refused because the nickname belongs to someone else */
  $('err').textContent = 'Your nickname was taken by another player. Choose a new one, then tap Play. Your scores are safe.';
  $('err').hidden = false;
  if (state !== 'menu') { state = 'menu'; show('menu'); }
});
$('exitArcade').onclick = () => { if (HUB) parent.postMessage({ arcade: 'exit-game' }, '*'); else location.href = '../../'; };
$('play').onclick = begin;
$('again').onclick = () => { audio(); hideAll(); reset(); state = 'ready'; };

/* ---------- game state ---------- */
let state = 'menu', hero, pipes, score, scroll, flash, last = 0, dead = 0;
function reset() { hero = { y: 280, vy: 0, a: 0 }; pipes = []; score = 0; scroll = 0; flash = 0; }
reset();

function flap() {
  if (state === 'ready') state = 'play';
  if (state === 'play') { hero.vy = FLAP; sfx.flap(); }
}
function spawn() {
  const D = DIFF[S.diff], lo = 90 + D.gap / 2, hi = H - GROUND - 90 - D.gap / 2;
  const k = Math.floor(Math.random() * SUBJECTS.length);
  pipes.push({ x: W + 20, gy: lo + Math.random() * (hi - lo), passed: false, label: SUBJECTS[k], c: COLORS[k % COLORS.length] });
}
function die() {
  if (HUB) { try { parent.postMessage({ arcade: 'score', game: 'bsit-flap', difficulty: S.diff, score: score }, '*'); } catch (e) {} }
  state = 'dead'; dead = performance.now(); flash = 1; sfx.hit();
  const isBest = score > (S.best[S.diff] || 0);
  if (isBest) { S.best[S.diff] = score; store.set('best', S.best); }
  const queued = (isBest && score > 0) ? Store.addScore(S.diff, score, S.nick, S.pid) : Promise.resolve();
  queued.catch(() => {}).then(() => { refreshSync(); Store.sync(); });
  setTimeout(() => {
    $('oScore').textContent = score; $('oBest').textContent = S.best[S.diff];
    $('oDiff').textContent = S.diff; $('oNew').hidden = !(isBest && score > 0);
    show('over');
  }, 700);
}
function hits(px, py, r, rx, ry, rw, rh) {
  const cx = Math.max(rx, Math.min(px, rx + rw)), cy = Math.max(ry, Math.min(py, ry + rh));
  return (px - cx) ** 2 + (py - cy) ** 2 < r * r;
}

function update(k) {
  const D = DIFF[S.diff];
  if (state === 'menu' || state === 'ready') { hero.y = 280 + Math.sin(performance.now() / 260) * 8; scroll += D.speed * .5 * k; return; }
  if (state === 'dead') { hero.vy = Math.min(hero.vy + GRAV * k, MAXV); hero.y = Math.min(hero.y + hero.vy * k, H - GROUND - HR); hero.a = 1.2; return; }
  scroll += D.speed * k;
  hero.vy = Math.min(hero.vy + GRAV * k, MAXV); hero.y += hero.vy * k;
  hero.a = Math.max(-.5, Math.min(.9, hero.vy * .07));
  if (hero.y < HR) { hero.y = HR; hero.vy = 0; }
  if (!pipes.length || pipes[pipes.length - 1].x < W - D.space) spawn();
  for (const p of pipes) {
    p.x -= D.speed * k;
    if (!p.passed && p.x + PIPE_W < HX) { p.passed = true; score++; sfx.score(); }
    const top = p.gy - D.gap / 2, bot = p.gy + D.gap / 2;
    if (hits(HX, hero.y, HIT, p.x, 0, PIPE_W, top) || hits(HX, hero.y, HIT, p.x, bot, PIPE_W, H - GROUND - bot)) return die();
  }
  pipes = pipes.filter(p => p.x > -PIPE_W - 10);
  if (hero.y + HIT >= H - GROUND) { hero.y = H - GROUND - HIT; die(); }
}

/* ---------- drawing ---------- */
function face(cx, cy, size) {
  const i = img.villain; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, size / 2, 0, 7); ctx.clip();
  if (i.complete && i.naturalWidth) ctx.drawImage(i, cx - size / 2, cy - size / 2, size, size); else { ctx.fillStyle = '#fff'; ctx.fill(); }
  ctx.restore(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, size / 2, 0, 7); ctx.stroke();
}
function drawPipe(p, gap) {
  const top = p.gy - gap / 2, bot = p.gy + gap / 2, bh = H - GROUND - bot;
  ctx.fillStyle = p.c; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3;
  ctx.fillRect(p.x, 0, PIPE_W, top); ctx.strokeRect(p.x, -2, PIPE_W, top + 2);
  ctx.fillRect(p.x, bot, PIPE_W, bh); ctx.strokeRect(p.x, bot, PIPE_W, bh);
  face(p.x + PIPE_W / 2, top - 29, 50); face(p.x + PIPE_W / 2, bot + 29, 50);
  ctx.fillStyle = '#fff'; ctx.font = '800 11px system-ui,sans-serif'; ctx.textAlign = 'center';
  if (top > 110) ctx.fillText(p.label, p.x + PIPE_W / 2, top - 70);
  if (bh > 110) ctx.fillText(p.label, p.x + PIPE_W / 2, bot + 82);
}
function draw() {
  const D = DIFF[S.diff];
  ctx.fillStyle = '#17302a'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(243,239,228,.07)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let y = 40; y < H - GROUND; y += 32) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
  ctx.strokeStyle = 'rgba(228,87,46,.28)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let x = -((scroll * .5) % 180); x < W; x += 180) { ctx.moveTo(x, 0); ctx.lineTo(x, H - GROUND); } ctx.stroke();
  pipes.forEach(p => drawPipe(p, D.gap));
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(0, H - GROUND, W, GROUND);
  ctx.fillStyle = '#8a6240'; ctx.fillRect(0, H - GROUND, W, 8);
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let x = -(scroll % 40); x < W; x += 40) { ctx.moveTo(x, H - GROUND + 8); ctx.lineTo(x - 14, H); } ctx.stroke();
  ctx.save(); ctx.translate(HX, hero.y); ctx.rotate(hero.a);
  ctx.beginPath(); ctx.arc(0, 0, HR, 0, 7); ctx.save(); ctx.clip();
  const h = img.hero; if (h.complete && h.naturalWidth) ctx.drawImage(h, -HR, -HR, HR * 2, HR * 2); else { ctx.fillStyle = '#ffd23f'; ctx.fill(); }
  ctx.restore(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
  if (state === 'play' || state === 'ready' || state === 'dead') {
    ctx.textAlign = 'center'; ctx.font = '900 54px system-ui,sans-serif'; ctx.lineWidth = 6; ctx.strokeStyle = '#17302a';
    ctx.strokeText(score, W / 2, 90); ctx.fillStyle = '#ffd23f'; ctx.fillText(score, W / 2, 90);
  }
  if (state === 'ready') {
    ctx.fillStyle = '#f3efe4'; ctx.font = '800 22px system-ui,sans-serif'; ctx.fillText('Tap to flap', W / 2, 400);
    ctx.font = '14px system-ui,sans-serif'; ctx.fillText('or press Space', W / 2, 424);
  }
  if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flash * .7 + ')'; ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - .08); }
}
function loop(t) {
  const k = Math.min((t - (last || t)) / 16.667, 2.5); last = t;
  update(k); draw(); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- input ---------- */
stage.addEventListener('pointerdown', e => { if (e.target.closest('button,input')) return; flap(); });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') begin(); return; }
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); flap(); }
  if (e.key === 'Enter' && !$('over').hidden) $('again').click();
});

/* ---------- Phase 2: offline storage, sync status, service worker ---------- */
function syncLabel(n) {
  if (!(window.BSIT_CONFIG || {}).API_URL) return 'Saved on this phone';
  if (n === 0) return 'All scores synced';
  return n + ' score' + (n > 1 ? 's' : '') + ' pending' + (navigator.onLine ? '' : ' (offline)');
}
function refreshSync() {
  Store.pending().then(l => {
    const t = syncLabel(l.length);
    $('syncChip').querySelector('b').textContent = t; $('oSync').textContent = t;
    $('syncChip').classList.toggle('wait', l.length > 0 && !!(window.BSIT_CONFIG || {}).API_URL);
  }).catch(() => {});
}
addEventListener('bsit-sync', refreshSync); addEventListener('online', refreshSync); addEventListener('offline', refreshSync);
refreshSync();
Store.loadPlayer().then(p => {                       /* restore identity if the simple storage was cleared */
  if (!p) return;
  if (p.pid) { S.pid = p.pid; store.set('pid', S.pid); }
  if (!S.nick && p.nick) { S.nick = p.nick; store.set('nick', S.nick); $('nick').value = S.nick; }
}).catch(() => {});
Store.bests().then(b => {                            /* restore best scores from the saved score list */
  let ch = false;
  for (const d in b) if (b[d] > (S.best[d] || 0)) { S.best[d] = b[d]; ch = true; }
  if (ch) store.set('best', S.best);
}).catch(() => {});
if (!HUB && 'serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
