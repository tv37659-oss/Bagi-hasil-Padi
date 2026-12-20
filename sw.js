const CACHE_NAME = 'gabah-digital-v5';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      for (const asset of ASSETS) {
        try {
          const res = await fetch(new Request(asset, { cache: 'reload' }));
          if (res && res.ok) {
            await cache.put(asset, res);
          }
        } catch (_) {}
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k.startsWith('gabah-digital-') && k !== CACHE_NAME)
          .map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached =
        (await cache.match('./index.html')) ||
        (await cache.match('./')) ||
        (await caches.match(event.request, { ignoreSearch: true }));

      const networkFetch = fetch(event.request)
        .then(res => {
          if (res && res.ok) {
            cache.put('./index.html', res.clone());
          }
          return res;
        })
        .catch(() => null);

      return cached || (await networkFetch) || Response.error();
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;

    try {
      const res = await fetch(event.request);
      if (res && res.ok) {
        cache.put(event.request, res.clone());
      }
      return res;
    } catch (_) {
      return (await cache.match('./index.html')) || Response.error();
    }
  })());
});
