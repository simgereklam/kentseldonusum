/* Network freshness only; no media caching or application changes. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin)return;
 if(r.mode!=='navigate'&&!/\.(?:html|js|css)$/i.test(u.pathname))return;
 e.respondWith(fetch(r,{cache:'no-store'}).catch(()=>fetch(r)));
});

// Release freshness revision 2026-12-06.
