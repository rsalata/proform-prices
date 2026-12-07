const CACHE_PREFIX = 'proform-team-hub-';
const CACHE_NAME = CACHE_PREFIX + '682fb85cebda22a6';
const ASSETS = ["./index.html", "./prices.html", "./guide.html", "./app.js", "./hub.js", "./featured.js", "./guide-prices.js", "./products.js", "./release.js", "./pwa.css", "./manifest.json", "./icon.png", "./logo.png", "./icon-192.png", "./icon-512.png", "./assets/guide-1.webp", "./assets/guide-10.webp", "./assets/guide-11.webp", "./assets/guide-12.webp", "./assets/guide-13.webp", "./assets/guide-14.webp", "./assets/guide-15.webp", "./assets/guide-16.webp", "./assets/guide-17.webp", "./assets/guide-18.webp", "./assets/guide-19.webp", "./assets/guide-2.webp", "./assets/guide-20.webp", "./assets/guide-21.webp", "./assets/guide-22.webp", "./assets/guide-23.webp", "./assets/guide-24.webp", "./assets/guide-25.webp", "./assets/guide-26.webp", "./assets/guide-3.webp", "./assets/guide-4.webp", "./assets/guide-5.webp", "./assets/guide-6.webp", "./assets/guide-7.webp", "./assets/guide-8.webp", "./assets/guide-9.webp"];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS.map(path => new Request(path, {cache:'reload'})))));
});
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME && (key.startsWith(CACHE_PREFIX) || key.startsWith('proform-price-lookup-'))).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (url.pathname === new URL(self.registration.scope).pathname) url.pathname += 'index.html';
  url.hash = ''; url.search = '';
  event.respondWith(caches.open(CACHE_NAME).then(async cache => (await cache.match(url.href)) || fetch(event.request)));
});
