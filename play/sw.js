// The way in, also without a connection: this page and what it needs. The closed files are kept by the page itself (door.ts).
const SHELL = 'stm-play-shell-c2e3af1a7848';
const FILES = ['./', './door.js', './lock.json'];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((l) =>
        Promise.all(l.filter((k) => k.startsWith('stm-play-shell-') && k !== SHELL).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('./', { cacheName: SHELL })));
    return;
  }
  if (/\/(door\.js|lock\.json)$/.test(u.pathname))
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { cacheName: SHELL, ignoreSearch: true })));
});
