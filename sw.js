/* NABEEL ARCADE service worker: lets the whole arcade (hub + games) open without internet.
   Change VERSION every time you upload a new release, so phones drop the old cache. */
const VERSION = 'nabeel-arcade-v38';
const FILES = [
  'games/scrap-commandos/assets/g_rifle.webp', 'games/scrap-commandos/assets/g_hmg.webp', 'games/scrap-commandos/assets/g_shot.webp', 'games/scrap-commandos/assets/g_dual.webp', 'games/scrap-commandos/assets/g_flame.webp', 'games/scrap-commandos/assets/g_rpg.webp', 'games/scrap-commandos/assets/fx_m1.webp', 'games/scrap-commandos/assets/fx_m2.webp', 'games/scrap-commandos/assets/fx_m3.webp', 'games/scrap-commandos/assets/fx_tr.webp', 'games/scrap-commandos/assets/fx_bl.webp', 'games/scrap-commandos/assets/fx_rk.webp', 'games/scrap-commandos/assets/fx_e0.webp', 'games/scrap-commandos/assets/fx_e1.webp', 'games/scrap-commandos/assets/fx_e2.webp', 'games/scrap-commandos/assets/fx_e3.webp', 'games/scrap-commandos/assets/fx_e4.webp', 'games/scrap-commandos/assets/fx_jet.webp', 'games/scrap-commandos/assets/fx_sp.webp', 'games/scrap-commandos/assets/fx_db.webp', 'games/scrap-commandos/assets/card_bug.webp', 'games/scrap-commandos/assets/card_usman.webp',
  // The Four soundtrack: cache the complete tracks so the game has music offline.
  'games/scrap-commandos/assets/audio/Anvil_Loop.mp3',
  'games/scrap-commandos/assets/audio/Crimson_Dusk_Assault.mp3',
  'games/scrap-commandos/assets/audio/Deployment_Ready.mp3',
  'games/scrap-commandos/assets/audio/Dune_Demon.mp3',
  'games/scrap-commandos/assets/audio/Dune_Run.mp3',
  'games/scrap-commandos/assets/audio/Fortress_Breaker.mp3',
  'games/scrap-commandos/assets/audio/Jungle_Infiltration.mp3',
  'games/scrap-commandos/assets/audio/Molten_Mech_Arena.mp3',
  'games/scrap-commandos/assets/audio/Rotor_Pursuit.mp3',
  'games/scrap-commandos/assets/audio/epilogue_credits.mp3',
  'games/scrap-commandos/controls.js', 'games/scrap-commandos/assets/bug.webp', 'games/scrap-commandos/assets/usman.webp',
  'games/scrap-commandos/index.html', 'games/scrap-commandos/game.js', 'games/scrap-commandos/scene.js', 'games/scrap-commandos/audio.js', 'games/scrap-commandos/credits.js', 'games/scrap-commandos/vfx.js', 'games/scrap-commandos/assets/sprites/fx_sheet.webp', 'games/scrap-commandos/assets/sprites/soldiers_sheet.webp', 'games/scrap-commandos/sheets.js', 'games/scrap-commandos/gui.js', 'games/scrap-commandos/assets/sprites/zubair_sheet.webp', 'games/scrap-commandos/assets/sprites/nabeel_sheet.webp', 'games/scrap-commandos/assets/sprites/zaka_sheet.webp', 'games/scrap-commandos/assets/sprites/daniyal_sheet.webp', 'games/scrap-commandos/assets/sprites/usman_sheet.webp', 'games/scrap-commandos/assets/sprites/bug_sheet.webp', 'games/scrap-commandos/assets/hero0_cheer.webp', 'games/scrap-commandos/assets/hero0_down.webp', 'games/scrap-commandos/assets/hero1_cheer.webp', 'games/scrap-commandos/assets/hero1_down.webp', 'games/scrap-commandos/assets/hero2_cheer.webp', 'games/scrap-commandos/assets/hero2_down.webp', 'games/scrap-commandos/assets/hero3_cheer.webp', 'games/scrap-commandos/assets/hero3_down.webp', 'games/scrap-commandos/dev.js', 'games/scrap-commandos/assets/face0.webp', 'games/scrap-commandos/assets/face1.webp', 'games/scrap-commandos/assets/face2.webp', 'games/scrap-commandos/assets/face3.webp', 'games/scrap-commandos/bosses.js', 'games/scrap-commandos/assets/bs_heli0.webp', 'games/scrap-commandos/assets/bs_heli1.webp', 'games/scrap-commandos/assets/bs_heli2.webp', 'games/scrap-commandos/assets/bs_heli3.webp', 'games/scrap-commandos/assets/bs_mech0.webp', 'games/scrap-commandos/assets/bs_mech1.webp', 'games/scrap-commandos/assets/bs_mech2.webp', 'games/scrap-commandos/assets/bs_mech3.webp', 'games/scrap-commandos/assets/bs_tank0.webp', 'games/scrap-commandos/assets/bs_tank1.webp', 'games/scrap-commandos/assets/bs_tank2.webp', 'games/scrap-commandos/assets/bs_tank3.webp', 'art/scrap-commandos.jpg', 'games/scrap-commandos/assets/bags.webp', 'games/scrap-commandos/assets/barrel.webp', 'games/scrap-commandos/assets/bg0.webp', 'games/scrap-commandos/assets/bg1.webp', 'games/scrap-commandos/assets/bg2.webp', 'games/scrap-commandos/assets/bg3.webp', 'games/scrap-commandos/assets/bomb.webp', 'games/scrap-commandos/assets/boom.webp', 'games/scrap-commandos/assets/crate.webp', 'games/scrap-commandos/assets/disk.webp', 'games/scrap-commandos/assets/e_down.webp', 'games/scrap-commandos/assets/e_gren.webp', 'games/scrap-commandos/assets/e_hit.webp', 'games/scrap-commandos/assets/e_reload.webp', 'games/scrap-commandos/assets/e_run.webp', 'games/scrap-commandos/assets/e_shoot.webp', 'games/scrap-commandos/assets/gen.webp', 'games/scrap-commandos/assets/gren.webp', 'games/scrap-commandos/assets/gun.webp', 'games/scrap-commandos/assets/heli.webp', 'games/scrap-commandos/assets/hero0.webp', 'games/scrap-commandos/assets/hero1.webp', 'games/scrap-commandos/assets/hero2.webp', 'games/scrap-commandos/assets/hero3.webp', 'games/scrap-commandos/assets/i_ammo.webp', 'games/scrap-commandos/assets/i_disk.webp', 'games/scrap-commandos/assets/i_med.webp', 'games/scrap-commandos/assets/i_nade.webp', 'games/scrap-commandos/assets/i_tags.webp', 'games/scrap-commandos/assets/jeep.webp', 'games/scrap-commandos/assets/jet.webp', 'games/scrap-commandos/assets/kneel.webp', 'games/scrap-commandos/assets/lose.webp', 'games/scrap-commandos/assets/para.webp', 'games/scrap-commandos/assets/radio.webp', 'games/scrap-commandos/assets/run.webp', 'games/scrap-commandos/assets/w_dual.webp', 'games/scrap-commandos/assets/w_flame.webp', 'games/scrap-commandos/assets/w_hmg.webp', 'games/scrap-commandos/assets/w_rpg.webp', 'games/scrap-commandos/assets/w_shot.webp', 'games/scrap-commandos/assets/win.webp',
  './', 'index.html', 'hub.css', 'hub.js', 'arcade.js', 'shell.js', 'profile.js', 'showcase.js', 'games.js', 'config.js', 'manifest.webmanifest',
  'art/bsit-flap.jpg', 'art/dodge-boy.jpg', 'art/icon-192.png', 'art/icon-512.png', 'art/studio-icon.svg',
  'games/bsit-flap/index.html', 'games/bsit-flap/style.css', 'games/bsit-flap/game.js', 'games/bsit-flap/sync.js',
  'games/bsit-flap/assets/hero.jpg', 'games/bsit-flap/assets/villain.jpg', 'games/bsit-flap/assets/gameover.png', 'games/bsit-flap/assets/start.png',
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
  if (/\.(mp3|ogg)$/i.test(new URL(req.url).pathname)) {
    // Audio is cache-first. Store complete 200 responses (not partial Range responses)
    // so HTMLAudioElement can play the same track offline later.
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const key = new Request(req.url);
      const savedTrack = await cache.match(key);
      if (savedTrack) return savedTrack;
      const response = await fetch(key, { cache: 'no-cache' });
      if (response.ok && response.status === 200) await cache.put(key, response.clone());
      return response;
    })());
    return;
  }
  const saved = () => caches.match(req, { ignoreSearch: true }).then(h => h || caches.match('index.html'));
  const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; });
  const slow = new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000));
  e.respondWith(Promise.race([net, slow]).catch(() => saved().then(h => h || net)));
});
