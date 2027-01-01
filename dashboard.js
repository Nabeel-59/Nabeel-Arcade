'use strict';
/* Neon dashboard: side navigation, daily quests, level and recent badges. All numbers come from real play. */
(() => {
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const today = () => new Date().toDateString();
  const day = () => { const d = read('arcade.today', {}); return d.date === today() ? d : { date: today(), plays: 0, games: [], four: 0 }; };

  addEventListener('message', e => {
    const d = e.data, f = document.getElementById('frame');
    if (!d || d.arcade !== 'score' || !f || e.source !== f.contentWindow || !Number.isInteger(d.score)) return;
    const t = day(); t.plays++; if (!t.games.includes(d.game)) t.games.push(d.game);
    if (d.game === 'scrap-commandos') t.four = Math.max(t.four, d.score);
    write('arcade.today', t);
  });
  addEventListener('arcade-unlocked', e => write('arcade.recent', (e.detail || []).map(id => ({ id, t: Date.now() })).concat(read('arcade.recent', [])).slice(0, 5)));

  const side = el('aside'); side.id = 'side'; document.body.appendChild(side);
  const go = (tab, target) => {
    const link = document.querySelector('.nav a[data-t="' + tab + '"]'); if (link) link.click();
    setTimeout(() => { const n = target && document.querySelector(target); if (n) n.scrollIntoView({ behavior: 'smooth' }); }, 500);
  };
  side.appendChild(el('h4', '', 'QUICK NAV'));
  const links = [['🏠', 'Home', 'games'], ['🎮', 'Games Library', 'games', '#games-grid'], ['🏆', 'Leaderboards', 'ranks'], ['⭐', 'Badges', 'me', '#view .grid'], ['👤', 'My profile', 'me']].map(([i, n, tab, target]) => {
    const b = el('button', '', i + '  ' + n); b.type = 'button'; b.onclick = () => go(tab, target); side.appendChild(b); return b;
  });
  side.appendChild(el('h4', '', 'TOP PLAYERS'));
  const players = el('div'), net = el('div', 'net'); side.append(players, net);

  async function paintSide() {
    links.forEach((b, i) => b.classList.toggle('on', (i === 0 && !/ranks|me/.test(location.hash)) || (i === 2 && /ranks/.test(location.hash)) || (i === 4 && /me/.test(location.hash))));
    net.textContent = navigator.onLine ? '🟢 ONLINE · OFFLINE PLAY READY' : '⬇️ PLAYING OFFLINE';
    let rows = [];
    try { const r = await Arcade.board('arcade'); rows = (r && r.data && r.data.rows) || []; } catch (e) {}
    players.replaceChildren(...(rows.length ? rows.slice(0, 5).map(r => { const p = el('div', 'pl'); p.append(el('span', '', (r.nickname || '?')[0].toUpperCase()), el('b', '', r.nickname), el('em', '', r.value)); return p; }) : [el('div', 'pl', 'No players to show yet')]));
  }

  function row(icon, label, part) {
    const r = el('div', 'dq'), body = el('div', '', label); r.append(el('i', '', icon), body);
    if (part !== undefined) { const m = el('div', 'meter'), s = el('s'); s.style.width = Math.round(100 * Math.min(1, part)) + '%'; m.appendChild(s); body.appendChild(m); }
    return r;
  }
  const panel = (title, rows) => { const p = el('section', 'panel dash'); p.append(el('h3', '', title), ...rows); return p; };

  let busy = false;
  async function decorate() {
    const h1 = document.querySelector('#view .hero h1');
    if (h1 && !h1.dataset.dx && /Welcome back/.test(h1.textContent)) {
      h1.dataset.dx = '1';
      const name = h1.lastChild.textContent;
      h1.lastChild.remove(); h1.appendChild(el('span', 'who', name));
    }
    document.querySelectorAll('#view .sx').forEach(sec => {
      const first = sec.querySelector('.gcard [data-g]'), head = sec.querySelector('.sx-head');
      if (first && head && !head.querySelector('.go')) { const b = el('button', 'btn lime go', '▶ PLAY'); b.type = 'button'; b.dataset.g = first.dataset.g; head.appendChild(b); }
    });
    const aside = document.querySelector('#view .cols aside');
    if (!aside || aside.dataset.dx || busy) return;
    busy = true; aside.dataset.dx = '1';
    try {
      const ov = await Arcade.overview(), prof = await Arcade.profile();
      const pts = (prof && prof.data && prof.data.points && prof.data.points.total) || 0, t = day();
      const level = Math.floor(pts / 25) + 1;
      const quests = panel('🎯 Daily Quests', [
        row('🎮', 'Play 3 games today (' + Math.min(3, t.plays) + '/3)', t.plays / 3),
        row('🕹️', 'Try 2 different games (' + Math.min(2, t.games.length) + '/2)', t.games.length / 2),
        row(t.four >= 1000 ? '✅' : '⭐', 'Score 1,000 in The Four', t.four / 1000)
      ]);
      const stats = aside.querySelector('.panel');
      if (stats) stats.appendChild(row('🚀', 'Level ' + level + ' · ' + (25 - pts % 25) + ' points to next', (pts % 25) / 25));
      const cat = ov.catalog.achievements, recent = read('arcade.recent', []);
      const ids = (recent.length ? recent.map(r => r.id) : Object.keys(ov.unlocked)).slice(0, 3);
      const got = ids.map(id => cat.find(a => a.achievement_id === id)).filter(Boolean);
      const activity = panel('🕒 Recent Badges', got.length ? got.map(a => row(a.icon, 'You unlocked “' + a.title + '”')) : [row('🔒', 'Play a game to unlock your first badge')]);
      if (stats) stats.after(quests, activity); else aside.prepend(quests, activity);
    } catch (e) {}
    busy = false;
  }
  new MutationObserver(decorate).observe(document.getElementById('view'), { childList: true, subtree: true });
  ['online', 'offline', 'hashchange', 'popstate', 'arcade-sync'].forEach(n => addEventListener(n, paintSide));
  document.addEventListener('click', e => { if (e.target.closest('[data-t]')) setTimeout(paintSide, 100); });
  decorate(); paintSide();
})();
