'use strict';
/* Family sync: one secret code links every device in the family to the same collection.
   The code never leaves the device in plain form on the server side (the database stores a sha256 of it)
   and the app can only reach two functions, never the table. Photos stay on the device that took them. */
const SYNC_URL='https://ypjsenxoegsfiadquwle.supabase.co',SYNC_KEY='sb_publishable_Sov6Yp2802dT1qNLrIeH5w_64uAL-tU'; // Supabase project URL and publishable (anon) key, both safe to ship in a web app
const SKEY='pokedex.sync.v1';
let sync={code:'',at:''},syncTimer=0,syncBusy=false;
try{sync={...sync,...JSON.parse(localStorage.getItem(SKEY)||'{}')}}catch(e){}
const syncOn=()=>!!(SYNC_URL&&SYNC_KEY)&&!window.FRIEND; // a friend's copy never joins family sync
function saveSync(){try{localStorage.setItem(SKEY,JSON.stringify(sync))}catch(e){}}
async function rpc(fn,body){const r=await fetch(`${SYNC_URL}/rest/v1/rpc/${fn}`,{method:'POST',headers:{'content-type':'application/json',apikey:SYNC_KEY},body:JSON.stringify(body)});
  if(!r.ok){const t=await r.text().catch(()=>'');throw new Error(t.includes('old code is off')?'code off':'sync '+r.status)}const t=await r.text();return t?JSON.parse(t):null}
/* Family codes are 16 random letters and digits (80 bits), too many to guess. No i, l, o or u, so nothing is easy to misread.
   Older codes were three words and four digits. They keep working until the family moves (family/setup.sql):
   one phone makes the new code, the old one still opens the same collection, then it is switched off from any moved phone. */
const CODE_ABC='0123456789abcdefghjkmnpqrstvwxyz',OLD_CODE=/^[a-z]+-[a-z]+-[a-z]+-\d{4}$/;
function newCode(){let c;do{c=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>CODE_ABC[b%32]).join('').match(/.{4}/g).join('-')}while(OLD_CODE.test(c));return c}
// what he typed, tidied: capitals, spaces and missing dashes are fine, and so is O for 0 or I and L for 1. '' = not a code
function readCode(t){const c=t.trim().toLowerCase().replace(/[\s\u2010-\u2015-]+/g,'-');if(OLD_CODE.test(c))return c;
  const k=c.replace(/-/g,'').replace(/o/g,'0').replace(/[il]/g,'1');return k.length===16&&[...k].every(x=>CODE_ABC.includes(x))?k.match(/.{4}/g).join('-'):''}
/* Dream cards: every device keeps a safe copy of its own Dream binder in the family data, under its own id. Copies are never
   mixed, so spent packs and dust can't come back and one person's packs never land in another's binder. A device with no dream
   packs opened yet (a new phone) takes the fullest copy. Every device also carries the others' copies, in case one still on
   an old version saves the family data without them. */
const DKEEP_KEY='pokedex.dreams.v1',DKEEP_MAX=4;let DKEEP={id:'',by:{}};try{DKEEP={...DKEEP,...JSON.parse(localStorage.getItem(DKEEP_KEY)||'{}')}}catch(e){}
const saveKeep=()=>{try{localStorage.setItem(DKEEP_KEY,JSON.stringify(DKEEP))}catch(e){}};
const dreamN=k=>Object.keys(k?.d?.cards||{}).length;
function keepMine(){if(typeof DREAM==='undefined'||!DREAM.opened&&!Object.keys(DREAM.cards).length)return;
  if(!DKEEP.id)DKEEP.id=[...crypto.getRandomValues(new Uint8Array(6))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const {img,ok,...d}=JSON.parse(JSON.stringify(DREAM)); // picture addresses are looked up again when needed
  if(flat(d)===flat(DKEEP.by[DKEEP.id]?.d))return;DKEEP.by[DKEEP.id]={at:new Date().toISOString(),d};
  const old=Object.keys(DKEEP.by).filter(k=>k!==DKEEP.id).sort((a,b)=>dreamN(DKEEP.by[b])-dreamN(DKEEP.by[a]));old.slice(DKEEP_MAX-1).forEach(k=>delete DKEEP.by[k]);saveKeep()}
const bestKeep=()=>Object.keys(DKEEP.by).filter(k=>k!==DKEEP.id).map(k=>DKEEP.by[k]).sort((a,b)=>dreamN(b)-dreamN(a))[0];
function takeKeeps(K){for(const k in K||{}){const x=K[k];if(k===DKEEP.id||!x?.d||typeof x.d.cards!=='object')continue;if(!DKEEP.by[k]||x.at>DKEEP.by[k].at)DKEEP.by[k]=x}
  saveKeep();const b=bestKeep();if(dreamN(b)&&typeof DREAM!=='undefined'&&!DREAM.opened&&!Object.keys(DREAM.cards).length&&!_dBusy)useKeep(b)}
// brings a copy back. Anything already opened here stays, and so do the packs waiting here if there are more of them
function useKeep(b){const d=JSON.parse(JSON.stringify(b.d)),top=(x,y)=>{if(!y)return x;const o={...x};for(const k in y)o[k]=Math.max(o[k]||0,y[k]);return o},had=DREAM.opened>0,cards={...d.cards};for(const id in DREAM.cards)cards[id]=Math.max(cards[id]||0,DREAM.cards[id]);
  DREAM={...DREAM,...d,cards,opened:Math.max(d.opened||0,DREAM.opened),bank:Math.max(d.bank||0,had&&DREAM.bank||0),seen:top(d.seen,had&&DREAM.seen),sets:{...d.sets,...DREAM.sets},tru:{...d.tru,...DREAM.tru},gift:0};
  saveDream();if(had)keepMine()}
const forgetKeeps=()=>{DKEEP={id:'',by:{}};saveKeep()}; // another family's code: never carry copies across
function snapshot(){keepMine();const strip=o=>{const r={};for(const n in o)r[n]=o[n].map(c=>{const {photo,...rest}=c;return rest});return r};
  return {own:strip(own),fav,wish,gone:GONE,dreams:JSON.parse(JSON.stringify(DKEEP.by)),extra:{prof,packs,seenTiers,celebrated}}}
// two copies of one card saved under the same copy number: the later one gets the next free number, so sync can tell them apart
function splitCopies(L){const used=new Set(),again=[];[...L].sort((a,b)=>(a.date||'')<(b.date||'')?-1:(a.date||'')>(b.date||'')?1:0).forEach(c=>{const k=c.id+'~'+(c.copy||0);used.has(k)?again.push(c):used.add(k)});
  again.forEach(c=>{let i=1;while(used.has(c.id+'~'+i))i++;c.copy=i;used.add(c.id+'~'+i)});return L}
// merge: every card from both sides (matched by tag, then by copy number, keeping a local photo) except the ones taken out on
// either side, the newest shiny/holo ticks, wish/fav from both, packs from both, newest profile.
// A device still on an old version sends no "gone" list and may send a removed card again: ours is kept, so it stays out here.
function mergeIn(d){if(!d||!d.own)return;takeKeeps(d.dreams);const front={};for(const n in fav)front[n]=(own[n]||[])[fav[n]];
  for(const k in d.gone||{})GONE[k]=[...new Set([...(GONE[k]||[]),...d.gone[k]])].sort();
  for(const n of new Set([...Object.keys(own),...Object.keys(d.own)])){const stay=c=>liveTags(n,c).length>0;
    const mine=splitCopies(own[n]||[]).filter(stay),theirs=splitCopies(d.own[n]||[]).filter(stay),left=new Set(mine),hit=new Map();
    const pair=same=>theirs.forEach(c=>{if(hit.has(c))return;const m=[...left].find(m=>m.id===c.id&&same(m,c));if(m){hit.set(c,m);left.delete(m)}});
    pair((m,c)=>{const t=cardTags(c);return cardTags(m).some(x=>t.includes(x))});pair(sameCard);
    theirs.forEach(c=>{const m=hit.get(c);if(!m){mine.push(c);return}
      const tags=[...cardTags(m),...cardTags(c)];if(c.date&&(!m.date||c.date<m.date))m.date=c.date;m.tags=tags;
      if((c.spAt||0)>(m.spAt||0)){m.sp=c.sp||[];m.spSet=1;m.spAt=c.spAt}});
    mine.forEach(c=>{if(c.tags){c.tags=liveTags(n,c).filter(t=>t!==c.date).sort();if(!c.tags.length)delete c.tags}});
    if(mine.length)own[n]=splitCopies(mine);else delete own[n]}
  fav={...(d.fav||{}),...fav};for(const n in fav){const i=front[n]?(own[n]||[]).indexOf(front[n]):-1;if(i>=0)fav[n]=i;else if(!own[n])delete fav[n];else if(fav[n]>=own[n].length)fav[n]=0}
  wish={...(d.wish||{}),...wish};
  const ex=d.extra||{};const seen=new Set(packs.map(p=>p.date));(ex.packs||[]).forEach(p=>{if(!seen.has(p.date))packs.push(p)});packs.sort((a,b)=>b.date.localeCompare(a.date));
  if(ex.prof&&ex.prof.name&&(!prof.name||prof.name==='Trainer'))prof={...prof,...ex.prof,onboarded:true};
  save0();save20()}
let save0=null,save20=null; // the plain saves: merging must never queue another sync, or it loops forever and drains the battery
// same data = same text, whatever order the server hands the keys back in
const flat=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);
async function syncNow(quiet){if(!syncOn()||!sync.code)return;if(syncBusy){queueSync();return}syncBusy=true;
  try{const got=await rpc('pokedex_get',{p_code:sync.code});const was=flat(snapshot());if(got&&got.data)mergeIn(got.data);
    const now=flat(snapshot());let at='';if(!got||!got.data||flat(got.data)!==now)at=await rpc('pokedex_put',{p_code:sync.code,p_data:snapshot()}); // only send when something is different
    sync.at=at||new Date().toISOString();delete sync.off;if(got?.old)sync.old=got.old;else delete sync.old;saveSync();
    if(now!==was||!quiet){applyProfile();renderHome();if(!$('#v-dex').hidden)renderGrid()}if(!quiet)toast('Synced with the family')}
  catch(e){if(e.message==='code off'){if(!sync.off||!quiet)toast('This phone needs the new family code. Your cards are safe');sync.off=1;saveSync()}else if(!quiet)toast('Couldn\'t sync. Check the internet and try again')}finally{syncBusy=false}}
function queueSync(){if(!syncOn()||!sync.code)return;clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow(true),2500)}
const syncWhen=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const syncForm=(label,go)=>`<form class="find" id="syForm" style="margin-top:8px"><input class="search" id="syCode" placeholder="${label}" aria-label="${label}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"><button class="go" type="submit">${go}</button></form>`;
function syncSection(){if(!syncOn())return '';const head='<div class="sec">Family sync</div>',unlink='<button class="ghost" id="syOff">Unlink this device</button>';
  if(!sync.code)return `${head}<p class="hint">Keep the collection the same on every family device. Make a secret code here, then type it on the other device. Anyone with the code can see and change the collection, so keep it in the family. Photos you take stay on the device that took them. Dream cards are kept safe too, but each device keeps its own Dream binder.</p>
    <div class="backup"><button class="photo-btn" id="syNew">Make a family code</button></div>${syncForm('Already have a code? Type it','Link')}`;
  if(sync.off)return `${head}<p class="hint">Your family has a new code and the old one is switched off. All the cards on this phone are safe. Type the new code to share them again. You can find it on the other phone, in this same place.</p>${syncForm('Type the new family code','Link')}<div class="backup" style="margin-top:8px">${unlink}</div>`;
  const weak=OLD_CODE.test(sync.code);
  return `${head}<p class="hint">This device is linked. Type the same code on another phone or tablet to share the collection.${sync.at?' Last synced '+syncWhen(sync.at)+'.':''}</p>
    <div class="code">${esc(sync.code)}</div><div class="backup"><button class="photo-btn" id="syNow">Sync now</button>${weak?'':'<button class="ghost" id="syCopy">Copy the code</button>'}${unlink}</div>
    ${weak?`<div class="sec">Get a safer code</div><p class="hint">This is an older, shorter code. A new one is much harder to guess. Every card stays, and your other phones keep working until you type the new code on them.</p>
    <div class="backup"><button class="photo-btn" id="syMove">Make a safer code</button></div>${syncForm('Made one already? Type it','Link')}`:''}
    ${!weak&&sync.old?`<div class="sec">Old code still works</div><p class="hint">Type the new code on every other phone first. Then switch the old code off, so nobody can guess it. ${sync.old.used_at?`A phone last used the old code on ${syncWhen(sync.old.used_at)}.`:'No phone has used the old code since you changed it.'}</p>
    <div class="backup"><button class="ghost" id="syClose">Switch off the old code</button></div>`:''}
    ${dreamN(bestKeep())>Object.keys(DREAM.cards).length?`<p class="hint">Another device has a Dream binder with ${dreamN(bestKeep())} cards. If that phone is lost or replaced, you can bring them back here.</p><div class="backup"><button class="ghost" id="syDream">Bring back dream cards</button></div>`:''}`}
/* The new code is saved here before the server hears it (sync.next). If the answer gets lost, the next tap asks again with
   the same code, so the collection can never sit under a code nobody has seen. */
async function moveCode(){if(syncBusy){toast('Syncing. Try again in a moment');return}syncBusy=true;
  try{const from=sync.code;sync.next=sync.next||newCode();saveSync();const r=await rpc('pokedex_move',{p_old:from,p_new:sync.next});
    if(r==='ok'){sync.code=sync.next;sync.old={used_at:null};delete sync.next;saveSync();toast('New code ready. Type it on your other phones')}
    else{delete sync.next;saveSync();if(r==='moved')toast('Another phone already made the new code. Look here on that phone and type it in');else toast('Tap Sync now first, then try again')}}
  catch(e){toast('Couldn\'t change the code. Your old one still works')}finally{syncBusy=false}}
async function linkCode(c){let got;try{got=await rpc('pokedex_get',{p_code:c})}catch(e){toast('Couldn\'t check that code. Is the internet on?');return}
  if(!got){toast('That code didn\'t work. Check each letter and try again');return} // a slip must not start a second, empty collection
  if(c!==sync.code&&!(DKEEP.id&&got.data?.dreams?.[DKEEP.id]))forgetKeeps(); // our own copy is in there: same family, new code
  sync={code:c,at:''};saveSync();await syncNow()}
const sureTap=(b,t)=>{if(b.classList.contains('sure'))return true;b.classList.add('sure');b.textContent=t;return false};
document.addEventListener('click',async e=>{const at=s=>e.target.closest(s);
  if(at('#syNew')){forgetKeeps();sync={code:newCode(),at:''};saveSync();await syncNow();refreshSheet()}
  if(at('#syNow')){await syncNow();refreshSheet()}
  if(at('#syMove')){const b=at('#syMove');b.disabled=true;await moveCode();refreshSheet()}
  if(at('#syCopy'))navigator.clipboard?.writeText(sync.code).then(()=>toast('Code copied. Only send it to family'),()=>toast('Couldn\'t copy it. Type it instead'));
  if(at('#syClose')&&sureTap(at('#syClose'),'Tap again if every phone has the new code')){
    try{await rpc('pokedex_close_old',{p_code:sync.code});delete sync.old;saveSync();toast('The old code is off')}catch(e){toast('Couldn\'t switch it off. Try again')}refreshSheet()}
  if(at('#syDream')){const b=bestKeep();if(b){useKeep(b);renderHome();refreshSheet();toast('Dream cards are back')}}
  if(at('#syOff')&&sureTap(at('#syOff'),'Tap again to unlink')){forgetKeeps();sync={code:'',at:''};saveSync();refreshSheet();toast('This device is unlinked')}});
document.addEventListener('submit',async e=>{if(e.target.id!=='syForm')return;e.preventDefault();const c=readCode($('#syCode').value);
  if(!c){toast('That isn\'t a full code. It has 16 letters and numbers');return}await linkCode(c);refreshSheet()});
function initSync(){if(!syncOn())return;save0=save;save=function(){save0();queueSync()};save20=save2;save2=function(){save20();queueSync()};
  addEventListener('online',()=>syncNow(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow(true)});
  if(sync.code)syncNow(true)}
