/* 離線也能開：先用快取，背景更新。版本變了就整包換新 */
const V="y27-73d3446b98",FILES=["./", "css/app.css", "css/system.css", "fonts/Y27Sans-Variable.woff2", "icons/180.png", "icons/192.png", "icons/512.png", "index.html", "js/app.js", "js/data.js", "js/system.js", "manifest.webmanifest", "vision.webp"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("y27-")&&x!==V&&x!=="y27-fonts").map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
 if(u.origin===location.origin)e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
 else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(caches.open("y27-fonts").then(async c=>await c.match(e.request)||fetch(e.request).then(r=>{if(r.ok||r.type==="opaque")c.put(e.request,r.clone());return r})))});
