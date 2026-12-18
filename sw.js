const V="ft-v23";
const FILES=["./","index.html","app.js","data.js","quotes.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","vendor/zxing.min.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))));self.clients.claim()});
// Network first so updates arrive; fall back to cache offline.
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
// Reminders from the Fuel & Train Worker.
self.addEventListener("push",e=>{let m;try{m=e.data.json()}catch(x){m={title:"Fuel & Train",body:e.data?e.data.text():""}}
  e.waitUntil(self.registration.showNotification(m.title||"Fuel & Train",{body:m.body||"",tag:m.tag||"ft",icon:"icon-192.png",badge:"icon-192.png",data:{url:m.url||"./"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const u=new URL((e.notification.data&&e.notification.data.url)||"./",self.registration.scope);const d=u.searchParams.get("d");
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{const c=cs[0];if(c){if(d)c.postMessage({go:d});return c.focus()}return clients.openWindow(u.href)}))});
