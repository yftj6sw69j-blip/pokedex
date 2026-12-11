// Offline support: app files network-first (so updates arrive), pictures cache-first.
const APP='pokedex-app-v47',IMG='pokedex-img-v1';
const SHELL=['./','index.html','style.css?v=26','app.js?v=14','features.js?v=15','sync.js?v=6','toolbar.js?v=10','polish.js?v=11','play.js?v=12','battle.js?v=13','dexui.js?v=7','extras.js?v=4','cardup.js?v=4','today.js?v=2','special.js?v=5','cert.js?v=4','suggest.js?v=1','deck.js?v=2','versions.js?v=3','value.js?v=4','vault.js?v=2','mix.js?v=4','achieve.js?v=2','binder.js?v=5','treasure.js?v=3','tcgdeck.js?v=1','shop.js?v=1','addplus.js?v=4','wrapped.js?v=3','scan2.js?v=2','wow.js?v=3','rewards.js?v=1','binder2.js?v=3','binder3.js?v=1','sale.js?v=1','spguide.js?v=4','world.js?v=3','more.css?v=11','wish.html','vendor/qrcode.js?v=1','vendor/jsQR.js?v=1','dex.txt?v=1','flavor.txt?v=1','icon.svg','apple-touch-icon.png','icon-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>![APP,IMG].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(u.hostname==='raw.githubusercontent.com'||u.hostname==='images.pokemontcg.io'){
    e.respondWith(caches.open(IMG).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r}));return}
  if(u.origin===location.origin){e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(APP).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))}});
