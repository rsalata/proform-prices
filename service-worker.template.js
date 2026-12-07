const CACHE_PREFIX = 'proform-team-hub-';
const CACHE_NAME = CACHE_PREFIX + '__VERSION__';
const ASSETS = __ASSETS__;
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
