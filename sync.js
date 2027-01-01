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
  if(!r.ok)throw new Error('sync '+r.status);return r.json()}
const WORDS=['pika','char','bulba','squirt','eevee','snor','gengar','lucario','mew','onix','abra','jolt','vapor','flare','umbre','espeon','togepi','psy','geo','zubat','oddish','ditto','lapras','dratini'];
function newCode(){const a=new Uint32Array(4);crypto.getRandomValues(a);return `${WORDS[a[0]%WORDS.length]}-${WORDS[a[1]%WORDS.length]}-${WORDS[a[2]%WORDS.length]}-${String(a[3]%10000).padStart(4,'0')}`}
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
  const other=typeof ocSnap==='function'?ocSnap():undefined;return {own:strip(own),fav,wish,gone:GONE,...(other?{other}:{}),dreams:JSON.parse(JSON.stringify(DKEEP.by)),extra:{prof,packs,seenTiers,celebrated}}}
// two copies of one card saved under the same copy number: the later one gets the next free number, so sync can tell them apart
function splitCopies(L){const used=new Set(),again=[];[...L].sort((a,b)=>(a.date||'')<(b.date||'')?-1:(a.date||'')>(b.date||'')?1:0).forEach(c=>{const k=c.id+'~'+(c.copy||0);used.has(k)?again.push(c):used.add(k)});
  again.forEach(c=>{let i=1;while(used.has(c.id+'~'+i))i++;c.copy=i;used.add(c.id+'~'+i)});return L}
// merge: every card from both sides (matched by tag, then by copy number, keeping a local photo) except the ones taken out on
// either side, the newest shiny/holo ticks, wish/fav from both, packs from both, newest profile.
// A device still on an old version sends no "gone" list and may send a removed card again: ours is kept, so it stays out here.
function mergeIn(d){if(!d||!d.own)return;takeKeeps(d.dreams);if(typeof ocMerge==='function')ocMerge(d.other);const front={};for(const n in fav)front[n]=(own[n]||[])[fav[n]];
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
    sync.at=at||new Date().toISOString();saveSync();
    if(now!==was||!quiet){applyProfile();renderHome();if(!$('#v-dex').hidden)renderGrid()}if(!quiet)toast('Synced with the family')}
  catch(e){if(!quiet)toast('Couldn\'t sync. Check the internet and try again')}finally{syncBusy=false}}
function queueSync(){if(!syncOn()||!sync.code)return;clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow(true),2500)}
function syncSection(){if(!syncOn())return '';
  return `<div class="sec">Family sync</div>${sync.code?
   `<p class="hint">This device is linked. Type the same code on another phone or tablet to share the collection.${sync.at?' Last synced '+new Date(sync.at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'.':''}</p>
    <div class="code">${esc(sync.code)}</div><div class="backup"><button class="photo-btn" id="syNow">Sync now</button><button class="ghost" id="syOff">Unlink this device</button></div>
    ${dreamN(bestKeep())>Object.keys(DREAM.cards).length?`<p class="hint">Another device has a Dream binder with ${dreamN(bestKeep())} cards. If that phone is lost or replaced, you can bring them back here.</p><div class="backup"><button class="ghost" id="syDream">Bring back dream cards</button></div>`:''}`:
   `<p class="hint">Keep the collection the same on every family device. Make a secret code here, then type it on the other device. Anyone with the code can see and change the collection, so keep it in the family. Photos you take stay on the device that took them. If the same player uses both devices, levels, coins, packs and dream cards match too.</p>
    <div class="backup"><button class="photo-btn" id="syNew">Make a family code</button></div>
    <form class="find" id="syForm" style="margin-top:8px"><input class="search" id="syCode" placeholder="Already have a code? Type it" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="go" type="submit">Link</button></form>`}`}
document.addEventListener('click',async e=>{
  if(e.target.closest('#syNew')){forgetKeeps();sync.code=newCode();saveSync();await syncNow();refreshSheet()}
  if(e.target.closest('#syNow')){await syncNow();refreshSheet()}
  if(e.target.closest('#syDream')){const b=bestKeep();if(b){useKeep(b);renderHome();refreshSheet();toast('Dream cards are back')}}
  if(e.target.closest('#syOff')){const b=e.target.closest('#syOff');if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Tap again to unlink';return}forgetKeeps();sync={code:'',at:''};saveSync();refreshSheet();toast('This device is unlinked')}});
document.addEventListener('submit',async e=>{if(e.target.id!=='syForm')return;e.preventDefault();const c=$('#syCode').value.trim().toLowerCase();
  if(c.length<12){toast('That code looks too short');return}if(c!==sync.code)forgetKeeps();sync.code=c;saveSync();await syncNow();refreshSheet()});
function initSync(){if(!syncOn())return;save0=save;save=function(){save0();queueSync()};save20=save2;save2=function(){save20();queueSync()};
  addEventListener('online',()=>syncNow(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow(true)});
  if(sync.code)syncNow(true)}
