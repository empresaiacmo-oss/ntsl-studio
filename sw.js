// NTSL Studio — service worker (offline + atualiza quando online)
const CACHE = 'ntsl-studio-v2';
const ASSETS = ['./', './index.html', './data.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(
    ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const fresh = e.request.mode === 'navigate' ||
    /index\.html$|\/$|data\.js$/.test(url.pathname);
  if (fresh) {
    // network-first: pega a versao nova quando online, cai pro cache offline
    e.respondWith(
      fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(e.request).then(h => h || caches.match('./index.html')))
    );
  } else {
    // cache-first p/ assets estaticos (icones, manifest)
    e.respondWith(caches.match(e.request).then(h => h || fetch(e.request)));
  }
});
