/* 離線也能開：先用快取，背景更新。版本變了就整包換新 */
const V="y27-b354d70f9f",FILES=["./", "covers/1.webp", "covers/10.webp", "covers/11.webp", "covers/12.webp", "covers/2.webp", "covers/3.webp", "covers/4.webp", "covers/5.webp", "covers/6.webp", "covers/7.webp", "covers/8.webp", "covers/9.webp", "covers/s1.webp", "covers/s11.webp", "covers/s12.webp", "covers/s2.webp", "covers/s5.webp", "covers/s6.webp", "covers/s8.webp", "css/app.css", "css/system.css", "fonts/Y27Sans-Variable.woff2", "icons/180.png", "icons/192.png", "icons/512.png", "index.html", "js/app.js", "js/data.js", "js/system.js", "manifest.webmanifest", "vision.webp"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("y27-")&&x!==V&&x!=="y27-fonts").map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
 /* 中文手寫字分成小塊，用到才存 */
 if(u.origin===location.origin&&u.pathname.includes("/fonts/hand-"))e.respondWith(caches.open("y27-fonts").then(async c=>await c.match(e.request)||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r})));
 else if(u.origin===location.origin)e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
 else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(caches.open("y27-fonts").then(async c=>await c.match(e.request)||fetch(e.request).then(r=>{if(r.ok||r.type==="opaque")c.put(e.request,r.clone());return r})))});
