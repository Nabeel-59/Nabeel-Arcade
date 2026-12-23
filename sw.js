/* NABEEL ARCADE service worker: lets the whole arcade (hub + games) open without internet.
   Change VERSION every time you upload a new release, so phones drop the old cache. */
const VERSION = 'nabeel-arcade-v16';
const FILES = [
  './', 'index.html', 'hub.css', 'hub.js', 'arcade.js', 'shell.js', 'profile.js', 'games.js', 'config.js', 'manifest.webmanifest',
  'art/bsit-flap.jpg', 'art/dodge-boy.jpg', 'art/icon-192.png', 'art/icon-512.png', 'art/studio-icon.svg',
  'games/bsit-flap/index.html', 'games/bsit-flap/style.css', 'games/bsit-flap/game.js', 'games/bsit-flap/sync.js',
  'games/bsit-flap/assets/hero.jpg', 'games/bsit-flap/assets/villain.jpg', 'games/bsit-flap/assets/gameover.png', 'games/bsit-flap/assets/start.png',
  'games/dodge-boy/index.html', 'games/scrap-commandos/index.html', 'games/scrap-commandos/game.js', 'games/scrap-commandos/assets/m4_bags.webp', 'games/scrap-commandos/assets/m4_barrel.webp', 'games/scrap-commandos/assets/m4_crate.webp', 'games/scrap-commandos/assets/m4_disk.webp', 'games/scrap-commandos/assets/m4_gren.webp', 'games/scrap-commandos/assets/m4_gun.webp', 'games/scrap-commandos/assets/m4_kneel.webp', 'games/scrap-commandos/assets/m4_radio.webp', 'games/scrap-commandos/assets/m4_run.webp', 'games/scrap-commandos/assets/m4_veyron.webp', 'games/scrap-commandos/assets/i_ammo.webp', 'games/scrap-commandos/assets/i_disk.webp', 'games/scrap-commandos/assets/i_med.webp', 'games/scrap-commandos/assets/i_nade.webp', 'games/scrap-commandos/assets/i_tags.webp', 'games/scrap-commandos/assets/lose.webp', 'games/scrap-commandos/assets/w_dual.webp', 'games/scrap-commandos/assets/w_flame.webp', 'games/scrap-commandos/assets/w_hmg.webp', 'games/scrap-commandos/assets/w_rpg.webp', 'games/scrap-commandos/assets/w_shot.webp', 'games/scrap-commandos/assets/win.webp', 'games/scrap-commandos/assets/z0.webp', 'games/scrap-commandos/assets/z1.webp', 'games/scrap-commandos/assets/z2.webp', 'games/scrap-commandos/assets/z3.webp', 'games/scrap-commandos/assets/zcrouch.webp', 'games/scrap-commandos/assets/zdown.webp', 'games/scrap-commandos/assets/zidle.webp', 'games/scrap-commandos/assets/zjump.webp', 'games/scrap-commandos/assets/zup.webp', 'games/scrap-commandos/assets/bags.webp', 'games/scrap-commandos/assets/barrel.webp', 'games/scrap-commandos/assets/bg0.webp', 'games/scrap-commandos/assets/bg1.webp', 'games/scrap-commandos/assets/bg2.webp', 'games/scrap-commandos/assets/bg3.webp', 'games/scrap-commandos/assets/bomb.webp', 'games/scrap-commandos/assets/boom.webp', 'games/scrap-commandos/assets/crate.webp', 'games/scrap-commandos/assets/disk.webp', 'games/scrap-commandos/assets/gen.webp', 'games/scrap-commandos/assets/gren.webp', 'games/scrap-commandos/assets/gun.webp', 'games/scrap-commandos/assets/heli.webp', 'games/scrap-commandos/assets/hero0.webp', 'games/scrap-commandos/assets/hero1.webp', 'games/scrap-commandos/assets/hero2.webp', 'games/scrap-commandos/assets/hero3.webp', 'games/scrap-commandos/assets/jeep.webp', 'games/scrap-commandos/assets/jet.webp', 'games/scrap-commandos/assets/kneel.webp', 'games/scrap-commandos/assets/para.webp', 'games/scrap-commandos/assets/radio.webp', 'games/scrap-commandos/assets/run.webp', 'games/scrap-commandos/assets/veyron.webp', 'art/scrap-commandos.jpg', 'games/conference-quest/index.html', 'art/conference-quest.jpg',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))));
});
/* a new version waits until the player taps Update */
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Newest version first: every file is fetched from the internet and the saved copy is only used when
   there is no internet (or it is very slow). So an update always shows up, and offline still works.
   Requests to other sites (the Supabase server) are never touched. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const saved = () => caches.match(req, { ignoreSearch: true }).then(h => h || caches.match('index.html'));
  const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; });
  const slow = new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000));
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(h => h || net)));
});
