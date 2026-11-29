const CACHE_NAME = 'auto-multidub-v1';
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
      const cached = await caches.match(event.request);
      if (cached) return cached;
      const basename = url.pathname.split('/').pop();
      if (basename) {
        const keys = await caches.keys();
        for (const k of keys) {
          const cache = await caches.open(k);
          const reqs = await cache.keys();
          const match = reqs.find((r) => r.url.endsWith('/' + basename) || r.url.endsWith(basename));
          if (match) {
            const r = await cache.match(match);
            if (r) return r;
          }
        }
      }
      try {
        const res = await fetch(event.request);
        const clone = res.clone();
        const cache = await caches.open(CACHE_NAME);
        cache.put(event.request, clone).catch(() => undefined);
        return res;
      } catch {
        return new Response('', { status: 503 });
      }
    })());
    return;
  }
  // Network-first for API and navigation
  if (url.origin !== self.location.origin || event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => undefined);
        return res;
      }).catch(() => caches.match(event.request).then((r) => r || caches.match('/'))),
    );
    return;
  }
});