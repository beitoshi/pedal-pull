const D=+new URL(location).searchParams.get("d")||3000;
self.addEventListener("install",()=>self.skipWaiting());self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{if(/css\/[456]-/.test(e.request.url))e.respondWith(new Promise(r=>setTimeout(r,D)).then(()=>fetch(e.request.url)))});
