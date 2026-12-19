/* NABEEL ARCADE service worker: lets the whole arcade (hub + games) open without internet.
   Change VERSION every time you upload a new release, so phones drop the old cache. */
const VERSION = 'nabeel-arcade-v3';
const FILES = [
  './', 'index.html', 'hub.css', 'hub.js', 'arcade.js', 'games.js', 'config.js',
  'games/bsit-flap/index.html', 'games/bsit-flap/style.css', 'games/bsit-flap/game.js', 'games/bsit-flap/sync.js',
  'games/bsit-flap/assets/hero.jpg', 'games/bsit-flap/assets/villain.jpg', 'games/bsit-flap/assets/gameover.png', 'games/bsit-flap/assets/start.png',
  'games/dodge-boy/index.html'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Game files: open from the saved copy at once, refresh it quietly in the background.
   Requests to other sites (the Supabase server) are never touched. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  /* settings file: always try the internet first so a changed API_URL shows up at once */
  if (new URL(req.url).pathname.endsWith('/config.js')) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return r;
    }).catch(() => hit || caches.match('index.html'));
    return hit || net;
  }));
});
