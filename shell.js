'use strict';
/* NABEEL ARCADE shell: opening scene (hub + games) and the "Update available" button (hub). */
(() => {
  const css = document.createElement('style');
  css.textContent = `
  #nbIntro{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(28px,6vh,52px);overflow:hidden;padding:24px;background:radial-gradient(ellipse at 50% 42%,#211a36 0%,#0b0818 58%,#05040a 100%);color:#fff;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;opacity:1;transition:opacity .36s ease}
  #nbIntro:before{content:"";position:absolute;width:min(72vw,620px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(255,125,35,.10),transparent 68%);pointer-events:none}
  #nbIntro .nbIntroBrand,#nbIntro .nbIntroCredit,#nbIntro .nbIntroSkip{position:relative;z-index:1}
  #nbIntro .nbIntroBrand{display:flex;flex-direction:column;align-items:center;gap:10px;animation:nbBrandIn .75s cubic-bezier(.2,.8,.2,1) both}
  #nbIntro .nbIntroArcadeMark{width:clamp(76px,17vw,112px);height:clamp(76px,17vw,112px);object-fit:contain;border-radius:22px;filter:drop-shadow(0 12px 28px rgba(0,0,0,.35))}
  #nbIntro .nbIntroTitle{font:900 clamp(30px,7vw,58px)/1.02 "Arial Black",Impact,system-ui,sans-serif;letter-spacing:.055em;color:#fff;text-shadow:0 4px 22px rgba(0,0,0,.35)}
  #nbIntro .nbIntroTitle strong{color:#b8ff3d}
  #nbIntro .nbIntroTagline{font-size:clamp(10px,2vw,13px);font-weight:800;letter-spacing:.24em;color:#aaa2c7}
  #nbIntro .nbIntroCredit{display:flex;align-items:center;justify-content:center;gap:10px;min-height:44px;padding:8px 15px;border:1px solid rgba(255,255,255,.10);border-radius:999px;background:rgba(255,255,255,.045);color:#bdb8ce;font-size:clamp(10px,2.4vw,13px);font-weight:700;letter-spacing:.12em;animation:nbCreditIn .65s .35s ease both}
  #nbIntro .nbIntroCredit img{width:34px;height:34px;object-fit:cover;border-radius:50%;background:#000}
  #nbIntro .nbIntroCredit strong{color:#ff8128;font-weight:900}
  #nbIntro .nbIntroSkip{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));border:1px solid rgba(255,255,255,.2);border-radius:99px;padding:9px 15px;background:rgba(255,255,255,.06);color:#eee;font:800 11px system-ui,sans-serif;letter-spacing:.12em;cursor:pointer}
  #nbIntro.nbIntroOut{opacity:0;pointer-events:none}
  @keyframes nbBrandIn{from{opacity:0;transform:translateY(14px) scale(.96);filter:blur(8px)}to{opacity:1;transform:none;filter:blur(0)}}
  @keyframes nbCreditIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  @media(max-width:420px){#nbIntro{gap:30px}#nbIntro .nbIntroArcadeMark{width:82px;height:82px}#nbIntro .nbIntroCredit{gap:8px;padding:7px 12px}}
  @media(prefers-reduced-motion:reduce){#nbIntro .nbIntroBrand,#nbIntro .nbIntroCredit{animation:none}#nbIntro{transition:none}}
  #nbUp{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9998;display:flex;gap:12px;align-items:center;padding:10px 12px 10px 18px;border-radius:99px;background:#fff;color:#0b0818;font:700 14px system-ui,sans-serif;box-shadow:0 8px 30px #0008;white-space:nowrap}
  #nbUp button{border:0;border-radius:99px;padding:10px 18px;background:#6b4cff;color:#fff;font:800 14px system-ui,sans-serif;cursor:pointer}`;
  document.head.appendChild(css);

  // Show the studio splash only on the main Nabeel Arcade hub.
  // Game pages and embedded game frames are deliberately left untouched.
  const isArcadeHub = !!document.querySelector('#view');
  if (window.top === window && isArcadeHub) {
    const intro = document.createElement('div');
    intro.id = 'nbIntro';
    intro.setAttribute('role', 'presentation');
    intro.innerHTML = `
      <div class="nbIntroBrand">
        <img class="nbIntroArcadeMark" src="art/studio-icon.svg" alt="">
        <div class="nbIntroTitle">NABEEL <strong>ARCADE</strong></div>
        <div class="nbIntroTagline">PLAY · EXPLORE · ENJOY</div>
      </div>
      <div class="nbIntroCredit">
        <img src="art/grdy-fox-mark.webp" alt="">
        <span>A <strong>GRDYFOX</strong> PROJECT</span>
      </div>
      <button class="nbIntroSkip" type="button" aria-label="Skip intro">SKIP</button>`;
    document.body.appendChild(intro);

    let closed = false;
    const end = () => {
      if (closed) return;
      closed = true;
      intro.classList.add('nbIntroOut');
      setTimeout(() => intro.remove(), 360);
    };
    const timer = setTimeout(end, 2300);
    intro.querySelector('.nbIntroSkip').addEventListener('click', e => {
      e.stopPropagation();
      clearTimeout(timer);
      end();
    });
    intro.addEventListener('click', () => {
      clearTimeout(timer);
      end();
    });
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clearTimeout(timer);
      setTimeout(end, 700);
    }
  }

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
