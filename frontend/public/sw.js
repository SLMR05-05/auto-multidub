const CACHE_NAME = 'auto-multidub-v2';
const APP_SHELL = ['/', '/manifest.json', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys
      .filter((key) => /^auto-multidub-v\d+$/.test(key) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // Media IDs are only unique within their route. An image and audio can both have ID 1.
  if (url.pathname.startsWith('/api/v1/media/') || url.pathname.startsWith('/api/v1/app/offline-packages/')) {
    event.respondWith((async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      try {
        const res = await fetch(event.request);
        if (res.status === 200 && !event.request.headers.has('range')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => undefined);
        }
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