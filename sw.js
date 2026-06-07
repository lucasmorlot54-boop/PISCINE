// =====================================================
// sw.js — Service Worker (cache hors ligne)
// Stratégie : cache-first, mise à jour en arrière-plan.
// =====================================================

const CACHE = 'piscine-v1';

const FICHIERS = [
  './index.html',
  './css/style.css',
  './js/calculs.js',
  './js/storage.js',
  './js/app.js',
  './manifest.json',
  './icons/icon.svg',
];

// Pré-cache au premier install
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FICHIERS))
  );
  self.skipWaiting();
});

// Nettoie les anciens caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(cles =>
      Promise.all(cles.filter(c => c !== CACHE).map(c => caches.delete(c)))
    )
  );
  self.clients.claim();
});

// Cache-first : retourne le cache si disponible, sinon réseau
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(response => {
        const clone = response.clone();
        caches.open(CACHE).then(cache => cache.put(e.request, clone));
        return response;
      });
    })
  );
});
