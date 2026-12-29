// Astrojit Lightweight PWA Service Worker
// Strictly caches ONLY static PWA icons & manifest — NEVER intercepts HTML, version.json, JS/CSS, or API traffic
const CACHE_NAME = 'astrojit-pwa-v5';
const PRECACHE_URLS = [
  '/manifest.json?v=4',
  '/pwa-icon-192.png?v=4',
  '/pwa-icon-512.png?v=4',
  '/pwa-icon-maskable-192.png?v=4',
  '/pwa-icon-maskable-512.png?v=4',
  '/apple-touch-icon.png?v=4',
  '/astrojit-loading-banner.webp?v=4',
];

const CACHEABLE_EXT_RE = /\.(png|jpg|jpeg|webp|ico|svg)$/i;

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
  // Never intercept page navigations, HTML, scripts, stylesheets, version checks, APIs, or Vite /assets/ bundles
  if (request.mode === 'navigate') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname === '/' ||
    url.pathname === '/index.html' ||
    url.pathname === '/version.json' ||
    url.pathname === '/sw.js' ||
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/assets/')
  ) {
    return;
  }

  const isManifest = url.pathname === '/manifest.json';
  const isStaticImage = CACHEABLE_EXT_RE.test(url.pathname);
  if (!isManifest && !isStaticImage) return;

  // Network-first for lightweight PWA icons & manifest only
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
