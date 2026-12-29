// Astrojit Lightweight PWA Service Worker (Safe static icon/manifest caching only; never blocks page navigation or Vite chunks)
const CACHE_NAME = 'astrojit-pwa-v4';
const PRECACHE_URLS = [
  '/manifest.json?v=4',
  '/pwa-icon-192.png?v=4',
  '/pwa-icon-512.png?v=4',
  '/pwa-icon-maskable-192.png?v=4',
  '/pwa-icon-maskable-512.png?v=4',
  '/apple-touch-icon.png?v=4',
  '/astrojit-loading-banner.webp?v=4',
];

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
  // Never intercept page navigations, backend APIs, or Vite hashed /assets/ bundles
  if (request.mode === 'navigate') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/assets/')) return;

  // Network-first for lightweight static files (icons, manifest)
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
