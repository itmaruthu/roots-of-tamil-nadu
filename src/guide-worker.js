// VERSION and FILES are generated from the public guide bundle at build time.
const root = new URL('./',self.location.href);
const guide = new URL('aatruppadai.html',root).href;
const urls = new Set(FILES.map(file=>new URL(file,root).href));
const prefix = 'roots-guide-' + root.pathname + ':';
const name = prefix + VERSION;

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache = await caches.open(name);
    await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const stale = (await caches.keys()).filter(k=>k.startsWith(prefix) && k!==name);
    await Promise.all(stale.map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const navigation = req.mode === 'navigate' && url.origin + url.pathname === guide;
  if (!navigation && !urls.has(req.url)) return;
  event.respondWith((async()=>{
    const cache = await caches.open(name);
    if (navigation) {
      try { return await fetch(req); }
      catch { return await cache.match(guide) || Response.error(); }
    }
    return await cache.match(req) || fetch(req);
  })());
});
