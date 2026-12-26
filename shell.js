'use strict';
/* NABEEL ARCADE shell: opening scene (hub + games) and the "Update available" button (hub). */
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #nbIntro{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(circle,#2a1d5c,#05030c 70%);color:#fff;font-family:system-ui,sans-serif;text-align:center;cursor:pointer;transition:opacity .6s}
  #nbIntro b{font-size:clamp(30px,9vw,72px);letter-spacing:.12em;background:linear-gradient(90deg,#ffd34d,#fff,#ffd34d);-webkit-background-clip:text;background-clip:text;color:transparent;animation:nbIn 1.6s ease both}
  #nbIntro i{width:min(320px,70vw);height:2px;background:#ffd34d;animation:nbLine 1.4s .6s ease both}
  #nbIntro small{font-size:clamp(11px,3vw,16px);letter-spacing:.2em;opacity:.8;animation:nbIn 1.2s 1.1s ease both}
  @keyframes nbIn{from{opacity:0;transform:scale(1.35);filter:blur(12px)}}
  @keyframes nbLine{from{transform:scaleX(0)}}
  #nbUp{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9998;display:flex;gap:12px;align-items:center;padding:10px 12px 10px 18px;border-radius:99px;background:#fff;color:#0b0818;font:700 14px system-ui,sans-serif;box-shadow:0 8px 30px #0008;white-space:nowrap}
  #nbUp button{border:0;border-radius:99px;padding:10px 18px;background:#6b4cff;color:#fff;font:800 14px system-ui,sans-serif;cursor:pointer}`;
  document.head.appendChild(css);

  const intro = document.createElement('div');
  intro.id = 'nbIntro';
  intro.innerHTML = '<b>NABEEL ARCADE</b><i></i><small>A Project of Nabeel Corporation</small>';
  document.body.appendChild(intro);
  const end = () => { intro.style.opacity = 0; setTimeout(() => intro.remove(), 600); };
  intro.onclick = end; setTimeout(end, 3200);

  if (window.top !== window || !('serviceWorker' in navigator)) return;
  let asked = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
  function offer(worker) {
    if (document.getElementById('nbUp')) document.getElementById('nbUp').remove();
    const bar = document.createElement('div');
    bar.id = 'nbUp';
    bar.innerHTML = '<span>Update available</span><button>Update</button>';
    bar.querySelector('button').onclick = () => { asked = true; worker.postMessage('update'); };
    document.body.appendChild(bar);
    if ('Notification' in window && Notification.permission === 'granted') {
      navigator.serviceWorker.ready.then(r => r.showNotification('Nabeel Arcade update available', { body: 'A new version is ready. Tap Update in the arcade.', icon: 'art/icon-192.png', tag: 'arcade-update-ready' })).catch(() => {});
    }
  }
  addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const watch = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    const check = () => reg.update().catch(() => {});
    setInterval(check, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  }).catch(() => {}));
})();
