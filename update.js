/* update.js: gets new versions onto phones that keep the app open for days.
   A saved iPhone app is woken up, not reloaded, so it can go on running an old version. When the app opens or comes
   back to the front, this asks the site for the page and compares its list of ?v= files with the ones running now.
   Different: reload at once if he has only just come back and nothing is open, otherwise show a button.
   Battery: one small request per visit, at most every 2 minutes. No timers. */
const UPD={at:0,back:Date.now(),touched:false,want:''};
const updList=a=>a.filter(s=>s&&/\?v=\d+$/.test(s)&&!s.startsWith('vendor/')).sort().join(' ');
// listed at the first check, not here: files that load after this one count too, or every check would look like a new version
const updMine=()=>UPD.mine||(UPD.mine=updList([...document.querySelectorAll('script[src],link[href]')].map(e=>e.getAttribute('src')||e.getAttribute('href'))));
const updBusy=()=>!!(document.querySelector('.sheet:not([hidden])')||(typeof open!=='undefined'&&open&&open.p)||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')||[...document.querySelectorAll('video')].some(v=>v.srcObject)||(typeof calmTop==='function'&&(t=>t&&t.id!=='splash')(calmTop()))); // the opening screen isn't something he is busy with
async function updCheck(asked){if(document.readyState==='loading')return null;updMine();if(!asked&&Date.now()-UPD.at<120000)return null;UPD.at=Date.now();
  try{const r=await fetch(window.FRIEND?'./':location.pathname,{cache:'reload'});if(!r.ok)return null;const html=await r.text();
    const now=updList([...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]));if(!now)return null;if(now===UPD.mine)return false;UPD.want=now}catch(e){return null} // offline: try next time
  let tried='';try{tried=sessionStorage.getItem('pokedex.upd')||''}catch(e){}
  if(asked||(tried!==UPD.want&&!UPD.touched&&Date.now()-UPD.back<8000&&!updBusy()))updGo();else updPill();return true}
// the note of what we reloaded for stops a phone that can't get the new files from reloading over and over
function updGo(){try{sessionStorage.setItem('pokedex.upd',UPD.want)}catch(e){}location.reload()}
function updPill(){if($('#updPill'))return;const b=document.createElement('button');b.id='updPill';b.textContent='New version ready. Tap to update';b.onclick=updGo;document.body.appendChild(b)}
// the row in Trainer > Settings
function updRow(){return `<button class="album door" data-fn="updAsk"><div class="ic dic dic-up" aria-hidden="true"></div><div class="tx"><div class="t1">Check for updates</div><div class="t2">${UPD.ver?`You have version ${UPD.ver}`:'Get the newest version of the app'}</div></div><span class="chev" aria-hidden="true">›</span></button>`}
async function updAsk(){const r=await updCheck(true);if(r===false)toast('You have the newest version');else if(r===null)toast("Can't check just now. Is the internet on?")}
window.caches?.keys().then(k=>{UPD.ver=Math.max(0,...k.map(x=>+(/^pokedex-app-v(\d+)$/.exec(x)||[])[1]||0))}).catch(()=>{});
document.addEventListener('pointerdown',()=>{UPD.touched=true},{capture:true,passive:true});
const updBack=()=>{UPD.back=Date.now();UPD.touched=false;updCheck()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updBack()});
addEventListener('pageshow',e=>{if(e.persisted)updBack()});
setTimeout(()=>updCheck(),1500); // by name: news.js adds to it
