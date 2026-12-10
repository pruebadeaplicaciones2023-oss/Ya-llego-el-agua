const VERSION='agua-ui-1',UI=['./','./index.html','./style.css','./app.js','./config.js','./drop.svg','./manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(UI))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ids=>Promise.all(ids.filter(id=>id.startsWith('agua-ui-')&&id!==VERSION).map(id=>caches.delete(id))))));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 e.respondWith(fetch(req).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||(req.mode==='navigate'?caches.match('./'):Response.error()))));
});
