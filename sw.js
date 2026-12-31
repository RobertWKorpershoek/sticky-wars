// Offline cache. Install: everything the game needs is stored (bypassing the browser's HTTP cache), so it also
// starts without internet. Fetch: network first, so a new version shows on the first start after it is published;
// when the network is slow (over 2.5 s) or gone, the cached copy is used. Raise VERSION when files are added or removed.
const VERSION='sw-v28';
const CORE=['./','index.html','game.js','camp.js','daily.js','coach.js','achieve.js','challenge.js','rival.js','duels.js','view.js','sound.js','manifest.webmanifest',
 'icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png',
 'fonts/inter-latin-400-normal.woff2','fonts/inter-latin-600-normal.woff2',
 'fonts/space-grotesk-latin-500-normal.woff2','fonts/space-grotesk-latin-700-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 // no-cache: ask the server whether the file changed instead of trusting the HTTP cache (GitHub Pages keeps files 10 min)
 const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(VERSION).then(c=>c.put(r,cp))}return res});
 e.waitUntil(net.then(()=>{},()=>{}));
 const cached=()=>caches.match(r,{ignoreSearch:true}).then(hit=>hit||(r.mode==='navigate'?caches.match('index.html'):undefined));
 const slow=new Promise(ok=>setTimeout(ok,2500)).then(cached);
 e.respondWith(Promise.race([net.catch(cached),slow.then(h=>h||net)]).then(res=>res||cached()).then(res=>res||Response.error()));
});
