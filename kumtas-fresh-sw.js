/* Keep page/code freshness while caching reusable static media separately. */
const MEDIA_CACHE='kumtas-media-v1';
const MEDIA_PATH=/\.(?:avif|webp|png|jpe?g|svg|gif|glb|mp4|webm)$/i;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin)return;
 // Range requests are left to the browser/server so video seeking remains reliable.
 if(MEDIA_PATH.test(u.pathname)&&!r.headers.has('range')){
  const cachePromise=caches.open(MEDIA_CACHE);
  const refreshPromise=cachePromise.then(cache=>fetch(r).then(async response=>{
   const size=Number(response.headers.get('content-length')||0);
   if(response.ok&&response.status===200&&(!size||size<=25000000))await cache.put(r,response.clone());
   return response;
  }));
  // Register background refresh while the fetch event is still active.
  e.waitUntil(refreshPromise.then(()=>{}).catch(()=>{}));
  e.respondWith(cachePromise.then(cache=>cache.match(r)).then(cached=>cached||refreshPromise));
  return;
 }
 if(r.mode!=='navigate'&&!/\.(?:html|js|css)$/i.test(u.pathname))return;
 e.respondWith(fetch(r,{cache:'no-store'}).catch(()=>fetch(r)));
});

// Release freshness revision 2026-12-22; static media uses stale-while-revalidate.
