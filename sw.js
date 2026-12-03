const CACHE_NAME = 'doodle-arena-mod-v22';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './assets/vendor/phaser.min.js',
  './assets/bg_home.jpg',
  './assets/bg_jungle.jpg',
  './assets/bg_desert.jpg',
  './assets/bg_snow.jpg',
  './assets/bg_moon.jpg',
  './assets/audio/menu_theme.mp3',
  './assets/audio/battle_theme.mp3',
  './assets/audio/fx_explosion.mp3',
  './assets/audio/fx_jetpack.mp3',
  './assets/audio/fx_reload.mp3',
  './assets/audio/victory.wav',
  './assets/audio/gun_deagle.mp3',
  './assets/audio/gun_gdeagle.mp3',
  './assets/audio/gun_magnum.mp3',
  './assets/audio/gun_pistol.mp3',
  './assets/audio/gun_uzi.mp3',
  './assets/audio/gun_mg.mp3',
  './assets/audio/gun_ak47.mp3',
  './assets/audio/gun_m16.mp3',
  './assets/audio/gun_dmr.mp3',
  './assets/audio/gun_sniper.mp3',
  './assets/audio/gun_shotgun.mp3',
  './assets/audio/gun_aa12.mp3',
  './assets/audio/gun_minigun.mp3',
  './assets/audio/gun_smaw.mp3',
  './assets/audio/gun_rg6.mp3',
  './assets/audio/gun_flame.mp3',
  './assets/audio/gun_emp.mp3',
  './assets/audio/gun_phasr.mp3',
  './assets/audio/gun_machete.mp3',
  './src/style.css',
  './src/main.js',
  './src/net/roomNet.js',
  './src/data/gameData.js',
  './src/audio/sfx.js',
  './src/engine/physics.js',
  './src/engine/ai.js',
  './src/engine/weaponArt.js',
  './src/engine/phaserEngine.js',
  './src/engine/renderer.js',
  './src/engine/game.js',
  './src/charRig.js',
  './assets/custom/chars/ranger/body.png',
  './assets/custom/chars/ranger/head.png',
  './assets/custom/chars/ranger/leg.png',
  './assets/custom/chars/desert/body.png',
  './assets/custom/chars/desert/head.png',
  './assets/custom/chars/desert/leg.png',
  './assets/custom/chars/stealth/body.png',
  './assets/custom/chars/stealth/head.png',
  './assets/custom/chars/stealth/leg.png',
  './assets/custom/chars/crimson/body.png',
  './assets/custom/chars/crimson/head.png',
  './assets/custom/chars/crimson/leg.png',
  './assets/custom/chars/inferno/body.png',
  './assets/custom/chars/inferno/head.png',
  './assets/custom/chars/santa/body.png',
  './assets/custom/chars/santa/head.png',
  './assets/custom/chars/santa/leg.png',
  './assets/custom/chars/panda/body.png',
  './assets/custom/chars/panda/head.png',
  './assets/custom/chars/panda/leg.png',
  './assets/custom/chars/zombie/body.png',
  './assets/custom/chars/zombie/head.png',
  './assets/custom/chars/zombie/leg.png',
  './assets/custom/chars/ranger/preview.png',
  './assets/custom/chars/desert/preview.png',
  './assets/custom/chars/stealth/preview.png',
  './assets/custom/chars/crimson/preview.png',
  './assets/custom/chars/inferno/preview.png',
  './assets/custom/chars/santa/preview.png',
  './assets/custom/chars/panda/preview.png',
  './assets/custom/chars/zombie/preview.png',
  './assets/custom/portraits/p01.png',
  './assets/custom/portraits/p02.png',
  './assets/custom/portraits/p03.png',
  './assets/custom/portraits/p04.png',
  './assets/custom/portraits/p05.png',
  './assets/custom/portraits/p06.png',
  './assets/custom/portraits/p07.png',
  './assets/custom/portraits/p08.png',
  './assets/custom/portraits/p09.png',
  './assets/custom/portraits/p10.png',
  './assets/custom/portraits/p11.png',
  './assets/custom/portraits/p12.png',
  './assets/custom/portraits/p13.png',
  './assets/custom/portraits/p14.png',
  './assets/custom/portraits/p15.png',
  './assets/custom/portraits/p16.png',
  './assets/custom/portraits/p17.png',
  './assets/custom/portraits/p18.png',
  './assets/custom/portraits/p19.png',
  './assets/custom/portraits/p20.png',
  './assets/custom/portraits/p21.png',
  './assets/custom/portraits/p22.png',
  './assets/custom/portraits/p23.png',
  './assets/custom/portraits/p24.png',
  './assets/custom/icons/gear.png',
  './assets/custom/icons/music.png',
  './assets/custom/icons/sound.png',
  './assets/custom/icons/mute.png',
  './assets/custom/icons/help.png',
  './assets/custom/icons/star.png',
  './assets/custom/icons/rocket.png',
  './assets/custom/icons/people.png',
  './assets/custom/icons/map.png',
  './assets/custom/icons/skull.png',
  './assets/custom/icons/avatar_face.png',
  './assets/custom/icons/bullet.png',
  './assets/custom/icons/pause.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return res;
      })
      .catch(() => caches.match(event.request).then((hit) => hit || caches.match('./index.html')))
  );
});
