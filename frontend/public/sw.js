// Astrojit Lightweight PWA Service Worker (Network-first for HTML, never caches stale hashed /assets/)
const CACHE_NAME = 'astrojit-pwa-v2';
const PRECACHE_URLS = ['/manifest.json', '/astrojit-emblem.webp', '/astrojit-emblem.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never intercept backend APIs or Vite hashed /assets/ bundles
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/assets/')) return;

  // Network-first strategy so users always get fresh index.html on deploy
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (
          response &&
          response.status === 200 &&
          url.origin === self.location.origin &&
          request.mode !== 'navigate'
        ) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => {
        if (request.mode === 'navigate') {
          return caches.match('/').then((cached) => cached || Response.error());
        }
        return caches.match(request);
      })
  );
});
