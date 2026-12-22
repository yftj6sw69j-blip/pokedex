// Offline support: app files network-first (so updates arrive), pictures cache-first.
const APP='pokedex-app-v75',IMG='pokedex-img-v1';
const SHELL=['./','index.html','style.css?v=29','app.js?v=18','features.js?v=23','sync.js?v=9','toolbar.js?v=11','polish.js?v=13','play.js?v=13','battle.js?v=13','dexui.js?v=8','extras.js?v=5','cardup.js?v=6','today.js?v=2','special.js?v=6','cert.js?v=4','suggest.js?v=1','deck.js?v=2','versions.js?v=4','value.js?v=5','vault.js?v=2','mix.js?v=4','achieve.js?v=4','binder.js?v=7','treasure.js?v=5','tcgdeck.js?v=1','shop.js?v=1','addplus.js?v=5','wrapped.js?v=3','scan2.js?v=3','wow.js?v=6','rewards.js?v=4','binder2.js?v=5','binder3.js?v=2','binder4.js?v=3','sale.js?v=1','mart.js?v=7','spguide.js?v=5','world.js?v=4','fx.css?v=1','rarity.js?v=1','catch.js?v=1','rarity.css?v=1','fx.js?v=4','trainer.js?v=3','trainer.css?v=2','studio.js?v=2','studio.css?v=2','endgame.js?v=1','calm.js?v=1','update.js?v=1','slidein.js?v=1','slidein.css?v=1','more.css?v=17','albums.js?v=1','albums.css?v=1','home.js?v=1','home.css?v=2','xmas.js?v=1','xmas.css?v=1','dexbinder.css?v=2','dexhero.js?v=1','binder5.js?v=2','bookwork.js?v=1','wish.html','vendor/qrcode.js?v=1','vendor/jsQR.js?v=1','dex.txt?v=1','flavor.txt?v=1','icon.svg','apple-touch-icon.png','icon-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(SHELL.map(u=>u.includes('?v=')?u:new Request(u,{cache:'no-cache'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>![APP,IMG].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(u.hostname==='raw.githubusercontent.com'||u.hostname==='images.pokemontcg.io'||u.hostname==='assets.tcgdex.net'){
    e.respondWith(caches.open(IMG).then(async c=>{const hit=await c.match(e.request);
    if(hit&&!(hit.type==='opaque'&&e.request.mode==='cors'))return hit; // bookwork.js can't open a sealed copy: get one that works for both
    const r=await fetch(e.request);if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r}));return}
  // files with a ?v= tag never change under that tag, so use the saved copy and leave the phone's radio asleep
  if(u.origin===location.origin&&u.searchParams.has('v')){e.respondWith(caches.open(APP).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));return}
  if(u.origin===location.origin){
  // 'no-cache' = ask the site if this page changed; without it the phone may reuse its own copy for 10 minutes
  e.respondWith(fetch(new Request(e.request,{cache:e.request.cache==='default'?'no-cache':e.request.cache})).then(r=>{const cp=r.clone();caches.open(APP).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))}});
