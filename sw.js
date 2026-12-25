const V="ft-v30";
const FILES=["./","index.html","app.js","data.js","quotes.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","vendor/zxing.min.js"];
const SHELL=new Set(FILES.map(f=>new URL(f,self.registration.scope).pathname));
// cache:"reload" skips the browser's own cache, so a release never stores a stale file.
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// The app opens from the phone, so it is instant on a weak signal. A release is a changed V above: the browser then installs
// this file again, downloads everything fresh, and app.js reloads the page. Without a new V, phones keep the old files.
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;const u=new URL(e.request.url);
  if(u.origin!==location.origin||!SHELL.has(u.pathname))return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
// Reminders from the Fuel & Train Worker.
self.addEventListener("push",e=>{let m;try{m=e.data.json()}catch(x){m={title:"Fuel & Train",body:e.data?e.data.text():""}}
  e.waitUntil(self.registration.showNotification(m.title||"Fuel & Train",{body:m.body||"",tag:m.tag||"ft",icon:"icon-192.png",badge:"icon-192.png",data:{url:m.url||"./"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const u=new URL((e.notification.data&&e.notification.data.url)||"./",self.registration.scope);const d=u.searchParams.get("d");
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{const c=cs[0];if(c){if(d)c.postMessage({go:d});return c.focus()}return clients.openWindow(u.href)}))});
