const CACHE_NAME = 'auto-multidub-v3';
const APP_SHELL = ['/', '/manifest.json', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Cache-first for media assets, with basename fallback across offline package caches.
  if (url.pathname.startsWith('/api/v1/media/') || url.pathname.startsWith('/api/v1/app/offline-packages/')) {
    event.respondWith((async () => {
      const cached = await caches.match(event.request, { ignoreVary: true });
      if (cached && cached.status === 200) return cached;
      const basename = url.pathname.split('/').pop();
      if (basename) {
        const keys = await caches.keys();
        for (const k of keys) {
          const cache = await caches.open(k);
          const reqs = await cache.keys();
          const match = reqs.find((r) => r.url.endsWith('/' + basename) || r.url.endsWith(basename));
          if (match) {
            const r = await cache.match(match);
            if (r && r.status === 200) return r;
          }
        }
      }
      try {
        const res = await fetch(event.request);
        // Only cache complete successful responses: caching errors or
        // partial (206 Range) bodies poisons playback for later requests.
        if (res.status === 200 && !event.request.headers.has('range')) {
          const clone = res.clone();
          const cache = await caches.open(CACHE_NAME);
          cache.put(event.request, clone).catch(() => undefined);
        }
        return res;
      } catch {
        return new Response('', { status: 503 });
      }
    })());
    return;
  }
  // Network-first for navigations; APIs and cross-origin requests stay untouched so a
  // failed API call can never be replaced by the cached app shell (HTML).
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/')),
    );
  }
});
