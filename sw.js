// sw.js - updated service worker
const CACHE_NAME = 'career-portal-cache-v2';
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/careers.json',
  '/favicon.ico'
  // Add any additional assets if needed
];

self.addEventListener('install', evt => {
  evt.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[ServiceWorker] Pre-caching files');
      return cache.addAll(FILES_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', evt => {
  evt.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(k => {
          if (k !== CACHE_NAME) {
            console.log('[ServiceWorker] Removing old cache', k);
            return caches.delete(k);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', evt => {
  evt.respondWith(
    caches.match(evt.request).then(cachedResp => {
      if (cachedResp) return cachedResp;

      return fetch(evt.request).then(networkResp => {
        return caches.open(CACHE_NAME).then(cache => {
          // Only cache GET requests
          if (evt.request.method === 'GET') {
            cache.put(evt.request, networkResp.clone());
          }
          return networkResp;
        });
      }).catch(() => {
        // fallback when offline & resource not cached
        if (evt.request.destination === 'document') {
          return caches.match('/index.html');
        }
      });
    })
  );
});
