'use strict';
/* Home page show: game sections by type, a featured banner and scroll effects. Decorates what hub.js draws. */
(() => {
  const CATS = [
    { key: 'action', icon: '💥', title: 'Action & Shooter', line: 'Run, gun and finish the mission.', color: '#ff7a1a', ids: ['scrap-commandos'] },
    { key: 'reflex', icon: '⚡', title: 'Reflex & Flying', line: 'One tap. Perfect timing.', color: '#ff5d73', ids: ['bsit-flap'] },
    { key: 'survival', icon: '🛡️', title: 'Survival & Dodge', line: 'Stay alive as long as you can.', color: '#7a5cff', ids: ['dodge-boy'] },
    { key: 'strategy', icon: '♟️', title: 'Strategy & Puzzle', line: 'Think first, then move.', color: '#22c1c3', ids: [] }
  ];
  const css = document.createElement('style');
  css.textContent = `
  #sxbar{position:fixed;left:0;top:0;height:3px;z-index:60;background:linear-gradient(90deg,var(--lime),var(--coral),var(--violet));transform-origin:0 0;width:100%;transform:scaleX(0)}
  .sx-nav{display:flex;gap:8px;overflow-x:auto;padding:4px 0 14px}.sx-nav button{flex:none;border:1px solid var(--line);border-radius:99px;background:var(--panel);color:var(--text);padding:10px 16px;font:700 13px system-ui;cursor:pointer}.sx-nav button:hover{border-color:var(--lime);transform:translateY(-2px)}
  .sx{margin:0 0 34px;scroll-margin-top:90px}
  .sx-head{position:relative;overflow:hidden;display:flex;gap:14px;align-items:center;padding:18px;border-radius:var(--r);margin-bottom:14px;border:1px solid var(--line);background:linear-gradient(110deg,color-mix(in srgb,var(--c) 45%,#0b0818),var(--panel) 70%)}
  .sx-head::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,#ffffff22 50%,transparent 60%);translate:-100% 0;transition:translate 1s}.sx.in .sx-head::after{translate:100% 0}
  .sx-head i{font-size:38px;font-style:normal;filter:drop-shadow(0 0 14px var(--c))}.sx-head h3{font-size:clamp(18px,4vw,26px)}.sx-head p{color:var(--dim);font-size:14px}
  .sx-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
  .sx .gcard{transition:transform .25s,box-shadow .25s}.sx .gcard:hover{transform:translateY(-6px);box-shadow:0 18px 40px color-mix(in srgb,var(--c) 40%,transparent)}
  .sx .gart{overflow:hidden}.sx .gart img{transition:transform .6s}.sx .gcard:hover .gart img{transform:scale(1.09)}
  .sx-grid .gcard.big{grid-column:1/-1}.gcard.big .gart{aspect-ratio:21/9;height:auto}.gcard.big .gart img{width:100%;height:100%;object-fit:cover}
  .sx-soon{border:2px dashed color-mix(in srgb,var(--c) 55%,transparent);border-radius:var(--r);padding:28px;text-align:center;color:var(--dim)}
  .rv{opacity:0;transform:translateY(46px) scale(.97);transition:opacity .7s,transform .7s cubic-bezier(.2,.8,.2,1)}.rv.in{opacity:1;transform:none}
  .hero-art img{translate:0 var(--py,0)}
  @media(prefers-reduced-motion:reduce){.rv{opacity:1;transform:none;transition:none}.sx-head::after{display:none}}`;
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'sxbar'; document.body.appendChild(bar);
  const seen = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.add(e.target.dataset.rv); io.unobserve(e.target); }
  }), { threshold: 0.08 }) : null;
  function reveal(el, key) {
    el.dataset.rv = key; el.classList.add('rv');
    if (!io || seen.has(key)) el.classList.add('in'); else io.observe(el);
  }
  const make = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
  function build() {
    const games = document.querySelector('#view .games');
    if (!games || games.dataset.sx) return;
    games.dataset.sx = '1';
    const cards = new Map();
    games.querySelectorAll('.gcard:not(.soon)').forEach(c => { const b = c.querySelector('[data-g]'); if (b) cards.set(b.dataset.g, c); });
    const used = new Set(CATS.flatMap(c => c.ids));
    const rest = [...cards.keys()].filter(id => !used.has(id));
    const cats = rest.length ? CATS.concat({ key: 'more', icon: '✨', title: 'More Games', line: 'Fresh from the studio.', color: '#b8ff3d', ids: rest }) : CATS;
    const nav = make('div', 'sx-nav'), wrap = make('div', 'sx-all');
    for (const cat of cats) {
      const sec = make('section', 'sx'); sec.style.setProperty('--c', cat.color);
      sec.appendChild(make('div', 'sx-head', '<i>' + cat.icon + '</i><div><h3>' + cat.title + '</h3><p>' + cat.line + '</p></div>'));
      const grid = make('div', 'sx-grid');
      cat.ids.forEach(id => { const c = cards.get(id); if (!c) return; if (id === 'scrap-commandos') c.classList.add('big'); grid.appendChild(c); reveal(c, id); });
      sec.appendChild(grid.children.length ? grid : make('div', 'sx-soon', '<b>Coming soon</b><br>A new challenge is being prepared.'));
      wrap.appendChild(sec); reveal(sec, cat.key);
      const b = make('button', '', cat.icon + ' ' + cat.title); b.type = 'button';
      b.onclick = () => sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      nav.appendChild(b);
    }
    games.replaceWith(nav, wrap);
    document.querySelectorAll('#view aside .panel').forEach((p, i) => reveal(p, 'panel' + i));
  }
  function scroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
    document.querySelectorAll('.hero-art img').forEach((img, i) => img.style.setProperty('--py', Math.min(scrollY, 600) * (i ? -0.12 : 0.1) + 'px'));
  }
  addEventListener('scroll', scroll, { passive: true });
  new MutationObserver(build).observe(document.getElementById('view'), { childList: true, subtree: true });
  build();
})();
