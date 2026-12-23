/* NABEEL ARCADE service worker: lets the whole arcade (hub + games) open without internet.
   Change VERSION every time you upload a new release, so phones drop the old cache. */
const VERSION = 'nabeel-arcade-v11';
const FILES = [
  './', 'index.html', 'hub.css', 'hub.js', 'arcade.js', 'shell.js', 'profile.js', 'games.js', 'config.js', 'manifest.webmanifest',
  'art/bsit-flap.jpg', 'art/dodge-boy.jpg', 'art/icon-192.png', 'art/icon-512.png', 'art/studio-icon.svg',
  'games/bsit-flap/index.html', 'games/bsit-flap/style.css', 'games/bsit-flap/game.js', 'games/bsit-flap/sync.js',
  'games/bsit-flap/assets/hero.jpg', 'games/bsit-flap/assets/villain.jpg', 'games/bsit-flap/assets/gameover.png', 'games/bsit-flap/assets/start.png',
  'games/dodge-boy/index.html',
  'games/the-four/index.html', 'games/the-four/style.css', 'games/the-four/game.js'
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
