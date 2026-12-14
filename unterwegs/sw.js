/* Spektron unterwegs – Service Worker (Projektzentrale 1.68.0)
   Macht die Handy-Seite ohne Netz nutzbar. „Network first“ wie die Projektzentrale: online immer die neueste Fassung,
   ohne Netz (oder nach 4 s) die gespeicherte. Nur die eigenen Dateien; Projektdaten gehen nie durch diese Datei
   (sie stehen im Teil hinter „#“, den der Browser nicht anfragt, und danach im localStorage). Eigener Cache-Präfix,
   damit sich Projektzentrale und Handy-Seite nicht gegenseitig die Caches löschen. */
const SCOPE = self.registration.scope;
const PREFIX = 'spektron-unterwegs:' + SCOPE + ':';
const CACHE = PREFIX + 'v2';
const ASSETS = ['./', './index.html', './unterwegs-daten.js', './manifest.webmanifest', '../icon.svg', '../icon-192.png', '../icon-512.png']
  .map(f => new URL(f, SCOPE).href);
const INDEX = new URL('index.html', SCOPE).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !ASSETS.includes(req.url.split('#')[0].split('?')[0]) && !(req.mode === 'navigate' && req.url.startsWith(SCOPE))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fromNet = fetch(req, { cache: 'no-store' }).then(res => {
      if (res.ok && res.type === 'basic') cache.put(req.mode === 'navigate' ? INDEX : req, res.clone());
      return res;
    });
    const timeout = new Promise(res => setTimeout(() => res(null), 4000));
    try{
      const res = await Promise.race([fromNet, timeout]);
      if (res) return res;
    }catch(err){ /* offline */ }
    const cached = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await cache.match(INDEX));
    return cached || fromNet;
  })());
});
