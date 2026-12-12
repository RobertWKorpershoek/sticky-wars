// Offline cache. Install: everything the game needs is stored, so it also starts without internet.
// Fetch: answer from the cache straight away and refresh the cached copy in the background when online,
// so a new version arrives on the next start. Raise VERSION when files are added or removed.
const VERSION='sw-v5';
const CORE=['./','index.html','game.js','view.js','sound.js','manifest.webmanifest',
 'icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png',
 'fonts/inter-latin-400-normal.woff2','fonts/inter-latin-600-normal.woff2',
 'fonts/space-grotesk-latin-500-normal.woff2','fonts/space-grotesk-latin-700-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(VERSION).then(c=>c.put(r,cp))}return res});
 e.waitUntil(net.then(()=>{},()=>{}));
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||net.catch(()=>r.mode==='navigate'?caches.match('index.html'):Response.error())));
});
