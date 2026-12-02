const CACHE_NAME = 'doodle-arena-mod-v11';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './assets/bg_home.jpg',
  './assets/bg_jungle.jpg',
  './assets/bg_desert.jpg',
  './assets/bg_snow.jpg',
  './assets/bg_moon.jpg',
  './assets/audio/menu_theme.wav',
  './assets/audio/battle_theme.wav',
  './assets/audio/explosion.wav',
  './assets/audio/gun_punch.wav',
  './assets/audio/victory.wav',
  './src/style.css',
  './src/main.js',
  './src/net/roomNet.js',
  './src/data/gameData.js',
  './src/audio/sfx.js',
  './src/engine/physics.js',
  './src/engine/ai.js',
  './src/engine/weaponArt.js',
  './src/engine/renderer.js',
  './src/engine/game.js',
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
