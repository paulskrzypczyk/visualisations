// Keeps a copy of the prop on the device so it opens with no connection.
// Online: always tries for the newest copy first, but never waits more than 2.5 s for it.
const CACHE = 'dual-basis-prop-v1';
const FILES = ['./', './index.html', './icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    const fresh = fetch(req, { cache: 'no-cache' }).then(r => { if (r && r.ok) cache.put(req, r.clone()); return r; });
    if (!cached) return fresh;
    fresh.catch(() => {});
    try {
      const r = await Promise.race([fresh, new Promise((_, no) => setTimeout(no, 2500))]);
      return r && r.ok ? r : cached;
    } catch (_) { return cached; }
  })());
});
