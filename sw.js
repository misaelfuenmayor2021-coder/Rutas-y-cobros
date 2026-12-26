const CACHE_NAME = 'control-rutas-v10-9-cache-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './pago_movil.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS.map(asset=>new Request(asset,{cache:"reload"})))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('control-rutas-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Una referencia BCV de red nunca se sirve desde una caché del Service Worker.
  const host=new URL(req.url).hostname;
  if(req.cache==='no-store'||['www.bcv.org.ve','bcv.org.ve','ve.dolarapi.com','rates.dolarvzla.com','cablepar.com.ve','raw.githubusercontent.com'].includes(host)||req.url.includes('/Barrainteractivadeperfumes/bcv.json'))return;
  if (req.url.includes('supabase.co')) return;

  if (req.mode === 'navigate' && new URL(req.url).origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const res = await fetch(req);
        if (res && res.ok) {
          await cache.put(req, res.clone());
          return res;
        }
        return (await cache.match(req)) || res;
      } catch (_) {
        return (await cache.match(req)) || (await cache.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
