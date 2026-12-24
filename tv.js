/* tv.js: Christmas TV mode. He mirrors the phone to the TV and turns it sideways: every card he scans bursts onto the
   big screen with its rarity and what it is worth, beside a count of the day's cards and the best one so far.
   Works the same as the ordinary scanner underneath: the same reader, the same saving, XP, packs, trophies and undo.
   Only the picture is different. Medals and level-up scenes are shaped for an upright phone, so they wait in their queue
   and play when he leaves TV mode.
   JOURNEY (MeFit: one object, no fades): the card in the camera box → flies to the middle of the stage → turns over into
     its real picture → "Yes" → light gathers, it spins, its rarity burst goes off → a copy drops into the row in the snow
     → and if it is the best one today, another flies to the "Best so far" frame.
   SIZES: everything is in --u, one hundredth of the screen height (or of width ÷ 1.7 on squarer screens), so it looks
     the same on any phone and on the TV. Smallest words are 4u: 43 lines tall on a 1080 TV.
   TODAY'S CARDS: nothing new is saved. They are the cards in `own` whose date is today, the same as the Christmas recap,
     and the best is the rarest, then the dearest.
   BATTERY: snow and lights move by transform and opacity only, and rest after 5 minutes without a touch. The phone is kept
     awake while TV mode is open (mirroring stops when an iPhone locks), for up to 30 minutes without a touch.
   Loads after xmas.js. Class names start tv-. */
const TV={on:false,busy:false,run:0,card:null,state:'',list:[],lock:null,last:0,t:0,el:null,lvl:0};
const tvQ=s=>TV.el.querySelector(s);
const tvDay=d=>{d=new Date(d);return isNaN(d)?'':d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()};
// today's cards, newest first. A card that counts for two Pokémon is saved under both: show it once
function tvPulls(day=new Date()){const k=tvDay(day),seen=new Set(),L=[];
  for(const n in own)for(const c of own[n]){if(c.traded||!c.date||tvDay(c.date)!==k)continue;const id=c.id+'~'+(c.copy||0);if(seen.has(id))continue;seen.add(id);L.push({...c,no:c.no||+n})}
  return L.sort((a,b)=>a.date<b.date?1:-1)}
const tvBest=L=>L.reduce((m,c)=>{if(!m)return c;const a=rlOf(c).n,b=rlOf(m).n;return a>b||a===b&&(gOf(c.id,c)||0)>(gOf(m.id,m)||0)?c:m},null);
const tvSame=(a,b)=>!!a&&!!b&&sameCard(a,b);
const tvPic=(c,big)=>{const s=c.photo||(big?c.imgL:'')||c.img;return s?`<img class="cardimg" data-no="${c.no}" src="${esc(s)}" alt="${esc(c.name)}">`:`<span class="tv-art"><img src="${ART(c.no)}" alt="${esc(c.name)}"></span>`};
const tvTitle=(d=new Date())=>d.getMonth()===11&&d.getDate()===25?'Christmas Day':d.getMonth()===11&&d.getDate()===24?'Christmas Eve':d.getMonth()===11&&d.getDate()===26?'Boxing Day':'Today';

/* ---------- the stage ---------- */
function tvScene(){const q=(()=>{let s=77;return ()=>(s=s*16807%2147483647)/2147483647})();
  let st='';for(let i=0;i<46;i++)st+=`<circle cx="${(q()*1600).toFixed(0)}" cy="${(q()*420).toFixed(0)}" r="${(1+q()*1.8).toFixed(1)}"/>`;
  const fir=(x,y,s)=>`<path d="M${x} ${y-s*2.3}l${s*.5} ${s*.8}h-${s*.22}l${s*.45} ${s*.75}h-${s*.25}l${s*.42} ${s*.75}h-${s*1.8}l${s*.42}-${s*.75}h-${s*.25}l${s*.45}-${s*.75}h-${s*.22}z"/>`;
  return `<svg class="tv-sky" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#dcecff" opacity=".75">${st}</g>
   <path d="M0 640C220 540 380 600 560 560S980 470 1180 550 1460 520 1600 570V900H0Z" fill="#1d4066"/><g fill="#143150">${[[90,622,34],[150,612,46],[1290,566,40],[1360,560,54],[1440,556,38],[1520,560,48]].map(a=>fir(...a)).join('')}</g>
   <path d="M0 740C260 640 520 720 800 680S1340 640 1600 710V900H0Z" fill="#2f5c8c"/></svg>`}
const tvLights=()=>xmOn()?`<span class="tv-lights" aria-hidden="true">${Array.from({length:9},(_,i)=>`<span><svg viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M0 2Q50 34 100 2" fill="none" stroke="#0b1f16" stroke-width="2.4"/></svg>${[[14,34],[38,62],[62,62],[86,34]].map(([x,y],j)=>`<i class="${(i*4+j)%2?'b':'a'}" style="left:${x}%;top:${y}%;--k:${xmCol[(i*4+j)%4]}"></i>`).join('')}</span>`).join('')}</span>`:'';
function tvBuild(){const el=document.createElement('div');el.className='tv';el.setAttribute('role','dialog');el.setAttribute('aria-label','TV mode');
  const snow=xmOn()&&!XM().noSnow;
  el.innerHTML=`${tvScene()}${snow?'<span class="tv-sn s3"></span><span class="tv-sn s2"></span><span class="tv-sn s1"></span>':''}${tvLights()}
   <div class="tv-in">
    <div class="tv-left"><div class="tv-top"><button class="tv-x" aria-label="Close TV mode">×</button><b>${tvTitle()}</b></div><div class="tv-n" aria-live="polite"><span></span></div><div class="tv-nl"></div><div class="tv-sub"></div></div>
    <div class="tv-slot"><div class="tv-hero"><div class="tv-flip"><div class="tv-f"></div><div class="tv-b fx-ov cb-back"><span class="dr-back"></span></div></div></div></div>
    <div class="tv-info" aria-live="polite"></div>
    <div class="tv-right"><div class="tv-lab">Best so far</div><button class="tv-best" aria-label="Best card today"></button><div class="tv-bn"></div><div class="tv-bv"></div></div>
   </div>
   <div class="tv-pick" hidden></div>
   <div class="tv-row"></div>
   <svg class="tv-bank" viewBox="0 0 1600 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 46C160 10 300 40 470 34S760 4 930 30 1260 48 1400 26 1550 30 1600 22V120H0Z" fill="#eaf3ff"/><path d="M0 78C240 52 420 82 700 66S1240 88 1600 60V120H0Z" fill="#c9def5"/></svg>
   <div class="tv-btns"><button class="tv-type">Type it</button><button class="tv-scan"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3.500"/></svg><span>Scan a card</span></button></div>
   <form class="tv-form" autocomplete="off" hidden><input placeholder="025/198 or Pikachu" enterkeyhint="search" aria-label="Card number or Pokémon name"><button type="submit">Find</button><button type="button" class="tv-fx" aria-label="Close">×</button></form>
   <div class="tv-turn"><svg viewBox="0 0 160 120" aria-hidden="true"><rect x="6" y="8" width="148" height="88" rx="8" fill="#0a1420" stroke="#8fd0ff" stroke-width="4"/><path d="M56 110h48" stroke="#8fd0ff" stroke-width="6" stroke-linecap="round"/><g class="tv-ph"><rect x="64" y="24" width="32" height="56" rx="6" fill="#fff"/><rect x="68" y="29" width="24" height="46" rx="2" fill="#e0263c"/></g></svg>
    <h2>Put your cards on the TV</h2><ol><li><b>Open Control Centre</b> and tap Screen Mirroring. Pick your TV.</li><li><b>Check the rotation lock is off.</b> It's the padlock with an arrow round it, also in Control Centre.</li><li><b>Turn your phone sideways.</b></li></ol><button class="tv-out">Close TV mode</button></div>`;
  return el}
function tvSize(){if(!TV.el)return;TV.el.style.setProperty('--u',(Math.min(innerHeight,innerWidth/1.7)/100).toFixed(3)+'px');document.documentElement.style.setProperty('--tvu',(Math.min(innerHeight,innerWidth/1.7)/100).toFixed(3)+'px')}
function tvAwake(){TV.last=Date.now();TV.el?.classList.remove('rest');if(TV.lock||!navigator.wakeLock||document.hidden)return;TV.lock=1;
  navigator.wakeLock.request('screen').then(l=>{if(!TV.on){l.release();TV.lock=null;return}TV.lock=l;l.addEventListener('release',()=>{if(TV.lock===l)TV.lock=null})}).catch(()=>{TV.lock=null})}
function tvSleep(){const l=TV.lock;TV.lock=null;l?.release?.().catch?.(()=>{})}

function openTV(from){if(TV.on||busy||catching||!DEX.length)return;const b=from?.getBoundingClientRect?.();TV.on=true;TV.busy=TV.hold=false;TV.run++;TV.card=null;TV.state='';TV.el=tvBuild();
  scanMode='add';pileOn=false;if(typeof hideUndo==='function')hideUndo();document.body.appendChild(TV.el);document.documentElement.classList.add('tv-on');tvSize();tvAwake();
  const L=tvPulls();TV.card=L[0]||null;tvDraw();waitPrices(L.map(c=>c.id)).then(()=>{if(TV.on&&!TV.busy)tvDraw()});
  const x=b?.width?b.left+b.width/2:innerWidth/2,y=b?.width?b.top+b.height/2:innerHeight;
  if(!RM)TV.el.animate([{clipPath:`circle(0px at ${x}px ${y}px)`},{clipPath:`circle(${Math.hypot(innerWidth,innerHeight)}px at ${x}px ${y}px)`}],{duration:620,easing:'cubic-bezier(.2,0,0,1)'});
  clearInterval(TV.t);TV.t=setInterval(()=>{const q=Date.now()-TV.last;if(q>3e5)TV.el?.classList.add('rest');if(q>18e5)tvSleep()},15000);
  if(cur!==2&&!ocrWarm&&navigator.mediaDevices?.getUserMedia){ocrWarm=true;setTimeout(()=>ocrWorker().catch(()=>{ocrWarm=false}),900)}} // the reader warms up while he turns the phone
async function closeTV(){if(!TV.on)return;TV.run++;TV.on=false;TV.busy=false;clearInterval(TV.t);tvSleep();const el=TV.el,sc=$('#scanner');if(sc&&!sc.hidden)closeScanner();
  if(!RM)await el.animate([{clipPath:`circle(${Math.hypot(innerWidth,innerHeight)}px at 50% 100%)`},{clipPath:'circle(0px at 50% 100%)'}],{duration:320,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'}).finished.catch(()=>{});
  el.remove();if(TV.on)return;TV.el=null;document.documentElement.classList.remove('tv-on');renderHome();renderGrid();
  // several levels in one sitting: one medal for the highest, not one each
  const lv=celebQ.filter(x=>x.kind==='level');if(lv.length>1){const top=lv.reduce((m,x)=>x.lv>m.lv?x:m);for(let i=celebQ.length-1;i>=0;i--)if(celebQ[i].kind==='level'&&celebQ[i]!==top)celebQ.splice(i,1)}
  setTimeout(runCeleb,500)}

/* ---------- what is on it ---------- */
const tvMoney=(c,g)=>{const v=cardGBP(c.id,c);g=g===undefined?v.g:g;if(g==null)return '';return showGBP()?`${fmtGBP(g)}${v.est?'<small>estimate</small>':''}`:'🪙'.repeat(coinsOf(g))};
const tvSet=c=>`${esc(c.set||'')}${c.number?' · '+esc(c.number)+(c.total?'/'+esc(c.total):''):''}`;
const tvM=(cls,h)=>h?`<div class="mask ${cls}"><span>${h}</span></div>`:'';
// a long word shrinks to fit rather than breaking: letters average 0.6 of the type size
function tvSay(html){const i=tvQ('.tv-info');i.innerHTML=html;const nm=i.querySelector('.tv-name');if(nm)nm.style.setProperty('--fit',(i.clientWidth/(.6*Math.max(...nm.textContent.split(/\s+/).map(w=>w.length)))).toFixed(1)+'px');tvFit(i);riseIn(i)}
// snug: a long name plus a long fact still fits beside the card. Measured with the price at its full size, so nothing moves when it lands
function tvFit(i){const w=i.querySelector('.tv-val.wait');w?.classList.remove('wait');i.classList.remove('snug');i.classList.toggle('snug',i.offsetHeight>i.parentNode.clientHeight-8);w?.classList.add('wait')}
function tvFace(c){if(!TV.el)return;const f=tvQ('.tv-f');f.className='tv-f '+(c.imgL||c.photo||c.img?'':'plain');f.innerHTML=tvPic(c,1)+rlFoil(c);tvQ('.tv-slot').style.setProperty('--c',rlOf(c).c);tvQ('.tv-slot').classList.remove('tv-gift')}
function tvShow(c,extra=''){TV.card=c;TV.state='show';tvFace(c);tvSay(tvM('tv-chip',c.rarity?rlChip(c.rarity,'lg'):'')+tvM('tv-name',esc(c.name))+tvM('tv-val',tvMoney(c))+tvM('tv-set',tvSet(c))+extra+(typeof nmTv==='function'?nmTv(c):''))}
function tvEmpty(){TV.card=null;TV.state='empty';const s=tvQ('.tv-slot'),f=tvQ('.tv-f');s.classList.add('tv-gift');f.className='tv-f';f.innerHTML=xmGift('#e0263c','#ffe27a');
  tvSay(tvM('tv-name','Which card will be first?')+tvM('tv-set','Open a pack, then tap Scan a card.'))}
function tvStats(L){const n=L.length,first=new Set();L.forEach(c=>{if((own[c.no]||[]).every(x=>x.date&&tvDay(x.date)===tvDay(new Date())))first.add(c.no)});
  const g=L.reduce((s,c)=>s+(gOf(c.id,c)||0),0);return {n,label:n===1?'card today':'cards today',sub:[first.size?`<b>${first.size}</b> new Pokémon`:'',showGBP()&&g>=.01?`<b>${fmtGBP(g)}</b> in all`:''].filter(Boolean).join('<br>')}}
function tvBestDraw(b){const e=tvQ('.tv-best'),r=tvQ('.tv-right');r.classList.toggle('none',!b);if(!b){e.innerHTML='';tvQ('.tv-bn').textContent='';tvQ('.tv-bv').innerHTML='';return}
  const k=b.id+'~'+(b.copy||0);if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=tvPic(b)}e.style.setProperty('--c',rlOf(b).c);tvQ('.tv-bn').textContent=b.name;tvQ('.tv-bv').innerHTML=tvMoney(b)}
const TV_ROW=16;
function tvRowDraw(L,fresh){const R=tvQ('.tv-row'),old=new Map([...R.children].map(e=>[e.dataset.k,e.getBoundingClientRect().left]));
  R.innerHTML=L.slice(0,TV_ROW).map((c,i)=>`<button data-k="${esc(c.id)}~${c.copy||0}" style="--c:${rlOf(c).c};--r:${[-3,2,-1,3,-2][(L.length-i)%5]}deg" aria-label="${esc(c.name)}">${tvPic(c)}</button>`).join('')+(L.length>TV_ROW?`<b>+${L.length-TV_ROW}</b>`:'');
  if(fresh&&!RM){R.scrollLeft=0;[...R.children].forEach(e=>{const o=old.get(e.dataset.k),n=e.getBoundingClientRect().left;
    if(o!==undefined)play(620,t=>{e.style.translate=`${(o-n)*(1-springX(t/1000,.5,.12))}px 0`});else if(e.dataset.k)play(620,t=>{e.style.translate=`0 ${(1-springX(t/1000,.5,.15))*110}%`})})}}
function tvDraw(){if(!TV.on||!TV.el)return;const L=tvPulls(),S=tvStats(L);tvQ('.tv-n').innerHTML=`<span>${S.n}</span>`;tvQ('.tv-nl').textContent=S.label;tvQ('.tv-sub').innerHTML=S.sub;if(!TV.hold)tvBestDraw(tvBest(L));tvRowDraw(L);
  if(TV.state==='ask'||TV.state==='find'||TV.state==='pick')return;
  // the card on the stage may have been taken out (undo, or on another phone)
  const c=TV.card&&L.find(x=>tvSame(x,TV.card))||L[0];if(!c){if(TV.state!=='empty')tvEmpty();return}
  if(TV.state!=='show'||!tvSame(c,TV.card))tvShow(c);else{const v=tvQ('.tv-val>span'),h=tvMoney(c);if(h&&!v)tvShow(c);else if(v&&v.innerHTML!==h)v.innerHTML=h}}

/* ---------- moving the card on the stage ---------- */
function tvPose(x,y,s,ry=0,rz=0){if(!TV.el)return;tvQ('.tv-hero').style.transform=`translate(${x}px,${y}px) scale(${s}) rotate(${rz}deg)`;tvQ('.tv-flip').style.transform=`rotateY(${ry}deg)`;const a=((ry%360)+360)%360,bk=a>90&&a<270;tvQ('.tv-f').style.visibility=bk?'hidden':'';tvQ('.tv-b').style.visibility=bk?'visible':'hidden'}
function tvRest(){if(TV.el){tvQ('.tv-hero').style.transform=tvQ('.tv-flip').style.transform='';tvQ('.tv-f').style.visibility='';tvQ('.tv-b').style.visibility='hidden'}}
const tvBox=()=>{const r=tvQ('.tv-slot').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}};
// from wherever it is on screen (the camera box, or a card in the list) to the middle of the stage, on an arc
async function tvFly(r,turn){const C=tvBox(),a={x:r.left+r.width/2,y:r.top+r.height/2},s0=r.height/C.h;await play(680,t=>{const u=t/680,q=springX(t/1000,.52,.1)+antic(u)*(1-u),p=arcPoint(a,C,clamp01(q),.18);tvPose(p.x-C.x,p.y-C.y,lerp(s0,1,q),turn?180+180*HAND(u):0)});tvRest()}
async function tvTurnTo(c,pre){await pre;let sw=false;await play(520,t=>{const d=360*HAND(t/520);if(!sw&&d>180){sw=true;tvFace(c)}tvPose(0,0,1,d)});if(!sw)tvFace(c);tvRest();if(TV.el)rlSweep(tvQ('.tv-f'))}

/* ---------- scanning ---------- */
function tvScan(){if(TV.busy)return;if(!navigator.mediaDevices?.getUserMedia){tvType();return}tvPickOff();TV.run++;const b=$('#scanBtn'),r=tvQ('.tv-scan').getBoundingClientRect();sfx?.('tap');
  b.getBoundingClientRect=()=>r; // the camera opens out of the button he tapped, not the one on the Add page
  scanMode='add';pileOn=false;cbSnap=null;openScanner().catch(()=>{});setTimeout(()=>{delete b.getBoundingClientRect},400)}
const _ohTv=onScanHit;onScanHit=async function(a){return TV.on&&scanMode==='add'?tvHit(a):_ohTv(a)};
// typing instead: from the camera screen or the button
function tvType(){if(TV.busy)return;const f=tvQ('.tv-form');f.hidden=false;f.querySelector('input').focus()}
async function tvLook(hit,no,sig){let L=[],R=null;
  if(hit){const q=parseQuery(hit);if(q.kind==='num'){L=await tcg(`number:"${q.num}" set.printedTotal:${q.tot}`).catch(e=>{if(no)return [];throw e});if(!L.length&&!no)L=await tcg(`number:"${q.num}" set.total:${q.tot}`);if(no)L=L.filter(c=>c.nationalPokedexNumbers.includes(no))}}
  if(L.length||!no)return {L,sure:L.length===1,close:0};
  try{L=await scanPrints(no)}catch(e){L=await tcg(`nationalPokedexNumbers:${no}`)}
  R=sig?await rankScanned(L,sig):null;return {L:R?R.L:L,sure:!!R?.sure||L.length===1,close:R&&!R.sure?R.close:0}}
async function tvHit({hit,no,sig}){const snap=cbSnap;cbSnap=null;lastBag=scanBag?{...scanBag,at:Date.now()}:null;scanBag=null;TV.busy=true;const run=++TV.run;TV.state='find';tvAwake();
  tvSay(tvM('tv-name',no?`It's ${esc(byNo(no).name)}!`:'Got it!')+tvM('tv-set','Finding your exact card…'));const s=tvQ('.tv-slot');s.classList.remove('tv-gift');
  if(snap){const f=tvQ('.tv-f');f.className='tv-f';snap.cv.className='cardimg';f.replaceChildren(snap.cv)}
  await wait(260);sfx?.('ball');closeScanner();if(snap)await tvFly(snap.r);await tvGot(run,hit,no,sig)}
async function tvGot(run,hit,no,sig){let F;try{F=await tvLook(hit,no,sig)}catch(e){F=null}if(!TV.on||run!==TV.run)return;TV.busy=false;
  if(F&&F.sure){tvAsk(toEntry(F.L[0]),F);return}if(F&&F.L.length){tvPicker(F,no);return}
  TV.state='ask';tvSay(tvM('tv-name',F?'I can\'t find that card':'The card library isn\'t answering')+tvM('tv-set',F?'Try scanning again, or type its number.':'Check the internet, then scan it again.')+`<div class="tv-act">${no?`<button data-tv="bare" data-no="${no}">Add ${esc(byNo(no).name)} without the picture</button>`:''}<button class="q" data-tv="skip">Leave it</button></div>`)}
async function tvAsk(card,F,from){if(!TV.on)return;TV.busy=true;TV.state='ask';TV.list=F||TV.list;TV.ask=card;const run=TV.run,had=(own[card.no]||[]).filter(c=>c.id===card.id).length;
  const pre=preload(card.imgL||card.img);if(from){tvFace(card);await tvFly(from)}else await tvTurnTo(card,pre);if(!TV.on||run!==TV.run)return;TV.busy=false;
  tvSay(tvM('tv-lab',had?'Another one?':'Is this your card?')+tvM('tv-name',esc(card.name))+(had?'':tvM('tv-set',tvSet(card)))+`<div class="tv-act"><button class="yes" data-tv="yes">Yes, it's mine!</button>${had?'<button class="q" data-tv="rev">It\'s a reverse holo</button>':''}<button class="q" data-tv="no">${TV.list?.L?.length>1?'No, show others':'Not this one'}</button></div>`)}
function tvPicker(F,no){TV.state='pick';TV.list=F;const P=tvQ('.tv-pick');P.innerHTML=`<div class="tv-ph2"><b>${F.close?'Is it one of these?':'Which one is yours?'}</b><button class="q" data-tv="skip">None of these</button></div><div class="tv-list">${F.L.slice(0,60).map((c,i)=>`<button data-i="${i}" aria-label="${esc(c.name)}, ${esc(c.set.name)} ${esc(c.number)}"><span class="tv-li ${i<F.close?'close':''}"><img src="${esc(c.images.small)}" alt="" loading="lazy"></span><small>${esc(c.set.name)} · ${esc(c.number)}</small></button>`).join('')}</div>`;
  P.hidden=false;TV.el.classList.add('picking');P.querySelector('.tv-list').scrollLeft=0}
function tvPickOff(){const P=tvQ('.tv-pick');P.hidden=true;P.innerHTML='';TV.el.classList.remove('picking')}
function tvSkip(){tvPickOff();TV.state='';TV.ask=null;TV.run++;tvRest();tvDraw()}

/* ---------- "Yes, it's mine!" ---------- */
async function tvYes(card,sp){if(TV.busy||!card)return;TV.busy=true;TV.hold=true;TV.ask=null; // hold: the frame keeps the old best until the new one flies in
  const run=TV.run,p=byNo(card.no),isNew=!has(p.no),L=rlOf(card),before=tvPulls(),oldBest=tvBest(before);
  const lb=lvOf(xpOf(albums())),x0=xpOf(albums());snapTiers();card.date=new Date().toISOString();const cp=nextCopy(p.no,card.id);if(cp)card.copy=cp;if(sp){card.sp=[sp];card.spSet=1}
  // saved before anything moves, so closing the app half way never loses the card
  (own[p.no]=own[p.no]||[]).push(card);(card.also||[]).forEach(n=>{if(byNo(n)&&!(own[n]||[]).some(c=>sameCard(c,card)))(own[n]=own[n]||[]).push({...card,no:n,also:[]})});delete wish[p.no];save();
  TV.card=card;TV.state='show';const price=waitPrices([card.id]).catch(()=>{}),la=lvOf(xpOf(albums())),xp=xpOf(albums())-x0;
  try{if(!await afterCatch(p,card,lb,la))celebrateAfter(lb,la)}catch(e){console.error(e)}
  tvQ('.tv-info').innerHTML='';const el=TV.el,C=tvBox(),S=fxStage(el),gone=()=>!TV.on||TV.el!==el;let rays=null;
  // light gathers for longer the rarer it is, then it spins and its own burst goes off
  const hold=[120,220,420,700,900,1050,1200][L.n];if(!RM){if(L.n>=3){rays=document.createElement('div');rays.className='fx-rays tv-rays';rays.style.setProperty('--rc',L.c);rays.style.left=C.x+'px';rays.style.top=C.y+'px';el.insertBefore(rays,tvQ('.tv-in'));
      rays.animate([{transform:'rotate(0) scale(0)'},{transform:'rotate(26deg) scale(1)',offset:.12,easing:'cubic-bezier(.05,.7,.1,1)'},{transform:'rotate(80deg) scale(1)',offset:.93,easing:'cubic-bezier(.3,0,.8,.15)'},{transform:'rotate(96deg) scale(0)'}],{duration:8000}).onfinish=()=>rays.remove()}
    for(let i=0;i<12+L.n*12;i++){const an=fxRnd(0,TAU),q=fxRnd(C.h*.8,C.h*1.5),tt=fxRnd(.28,.55);fxAdd(S,'spark',C.x+Math.cos(an)*q,C.y+Math.sin(an)*q,-Math.cos(an)*q/tt,-Math.sin(an)*q/tt,fxRnd(3,6),i%2?L.c:L.c2,tt,{drag:0,delay:fxRnd(0,hold/1000*.6)})}}
  await play(hold,t=>{if(gone())return;const u=t/hold;tvPose(0,0,1-.06*Math.sin(Math.PI/2*u),0,Math.sin(u*Math.PI*8)*u*(L.n>=3?3:1))});if(gone()){S.end();return}
  const turns=L.n>=3?1080:L.n?720:360,D=L.n>=3?1250:800;let hit=false;sfx?.('ball');
  await play(D,t=>{if(gone())return;const q=springX(t/1000,L.n>=3?.85:.55,.08);tvPose(0,0,lerp(.94,1,clamp01(q))+.12*Math.sin(Math.PI*clamp01(q)),turns*q);if(!hit&&q>.84){hit=true;rlBurst(S,L,C.x,C.y,C.w,C.h);if(L.n>=3)fxBurst(S,C.x,C.y,[L.c,L.c2,'#ffffff','#ffd23f'],24+L.n*8,Math.sqrt(innerHeight/844)*1.1);sfx?.(L.n>=3?'level':'flip');buzz(L.n>=3?[30,40,60]:20)}});
  if(gone()){S.end();return}tvRest();rlSweep(tvQ('.tv-f'));
  // the count goes up and the card drops into the snow
  const all=tvPulls(),N=tvStats(all),n=tvQ('.tv-n');n.innerHTML=`<span class="old">${before.length}</span><span class="new">${N.n}</span>`;if(RM)n.innerHTML=`<span>${N.n}</span>`;tvQ('.tv-nl').textContent=N.label;tvQ('.tv-sub').innerHTML=N.sub;tvRowDraw(all,true);
  if(typeof nmTv==='function'&&nmTv(card,true).includes('tv-fact rec')){sfx?.('level');fxBurst(S,C.x,C.y,['#ffe27a','#ffcf3a','#ffffff'],50,Math.sqrt(innerHeight/844))} // a record is broken (nums.js)
  tvShow(card,tvM('tv-line',`${isNew?'A new Pokémon!':`${esc(p.name)} number ${(own[p.no]||[]).length}`} · +${xp.toLocaleString('en-GB')} XP${la>lb?` · <em>Level ${la}!</em>`:''}`));
  if(typeof showUndo==='function')showUndo(p,card);
  // what it is worth: count up when the price arrives
  const inf=tvQ('.tv-info');if(!inf.querySelector('.tv-val')){inf.querySelector('.tv-name').insertAdjacentHTML('afterend',tvM('tv-val wait','What\'s it worth?'));tvFit(inf)}
  tvQ('.tv-scan span').textContent='Next card';TV.busy=false;rlDone(S);const ok=()=>!gone()&&run===TV.run&&TV.state==='show'&&tvSame(TV.card,card);
  await Promise.race([price,wait(RM?1:9000)]);if(gone())return;await wait(150);const g=gOf(card.id,card),v=ok()&&inf.querySelector('.tv-val>span');
  if(v){v.parentElement.classList.remove('wait');if(g==null)v.parentElement.remove();else if(showGBP()){const T0=g>=5?1500:800,dp=g<100?2:0;if(g>=5)tvCoins(C,g);await play(T0,t=>{if(v.isConnected)v.textContent=g<1?Math.round(g*100*GLIDE(t/T0))+'p':'£'+(g*GLIDE(t/T0)).toFixed(dp)});if(v.isConnected)v.innerHTML=tvMoney(card,g)}else v.innerHTML=tvMoney(card,g)}
  // the best one today flies to its frame
  if(gone())return;TV.hold=false;if(TV.busy)return;const now=tvPulls(),b=tvBest(now);tvQ('.tv-sub').innerHTML=tvStats(now).sub;if(b&&tvSame(b,card)&&!tvSame(b,oldBest))await tvCrown(b,C,!!oldBest&&ok());else tvBestDraw(b);
  renderHome();renderGrid()}
function tvCoins(C,g){if(RM)return;const S=fxStage(TV.el),k=Math.sqrt(innerHeight/844);for(let i=0;i<(g>=20?56:30);i++){const a=-Math.PI/2+fxRnd(-.8,.8),v=fxRnd(520,1150)*k;fxAdd(S,'coin',C.x+fxRnd(-C.w*.4,C.w*.4),C.y+C.h*.4,Math.cos(a)*v,Math.sin(a)*v,fxRnd(6,12),'#ffcf3a',fxRnd(1.6,2.5),{g:1050,drag:.7,delay:fxRnd(0,.5)})}sfx?.('bingo');buzz([30,40,30]);rlDone(S)}
async function tvCrown(b,C,loud){const to=tvQ('.tv-best').getBoundingClientRect(),d=document.createElement('div');if(!RM&&to.width){d.className='tv-copy';d.innerHTML=tvPic(b);d.style.cssText=`width:${C.w}px;height:${C.h}px;left:${C.x-C.w/2}px;top:${C.y-C.h/2}px`;TV.el.appendChild(d);
    const e={x:to.left+to.width/2,y:to.top+to.height/2};await play(720,t=>{const u=t/720,q=HAND(u)+antic(u)*(1-u),p=arcPoint(C,e,clamp01(q),-.18);d.style.transform=`translate(${p.x-C.x}px,${p.y-C.y}px) scale(${lerp(1,to.width/C.w,q)})`})}
  if(!TV.el){d.remove();return}tvBestDraw(b);d.remove();const r=tvQ('.tv-right');if(!RM)tvQ('.tv-best').animate([{scale:'1'},{scale:'1.08',easing:'cubic-bezier(.05,.7,.1,1)'},{scale:'1'}],{duration:420});
  if(loud){sfx?.('pop');const l=r.querySelector('.tv-lab');l.textContent='New best!';l.classList.add('hot');setTimeout(()=>{l.textContent='Best so far';l.classList.remove('hot')},5000)}}

/* ---------- touches ---------- */
document.addEventListener('click',e=>{const open1=e.target.closest('[data-tvopen]');if(open1){openTV(open1);return}if(!TV.on)return;tvAwake();
  if(e.target.closest('#undoBtn')){TV.card=null;TV.state='';setTimeout(tvDraw,60);return}
  if(e.target.closest('#scanner .sc-type')){setTimeout(tvType,50);return}
  if(!TV.el.contains(e.target))return;const q=s=>e.target.closest(s);
  if(q('.tv-x,.tv-out')){closeTV();return}if(q('.tv-fx')){tvQ('.tv-form').hidden=true;return}if(TV.busy)return;
  if(q('.tv-scan')){if(TV.state==='ask'){TV.ask=null;TV.state=''}tvScan();return}if(q('.tv-type')){tvPickOff();if(TV.state==='pick')TV.state='';tvType();return}
  const li=q('.tv-list [data-i]');if(li){const im=li.querySelector('.tv-li'),r=im.getBoundingClientRect(),c=TV.list.L[+li.dataset.i];tvPickOff();sfx?.('ball');tvAsk(toEntry(c),TV.list,r);return}
  const a=q('[data-tv]');if(a){const k=a.dataset.tv;if(k==='yes')tvYes(TV.ask);else if(k==='rev')tvYes(TV.ask,'reverse');else if(k==='skip')tvSkip();else if(k==='no'){TV.ask=null;if(TV.list?.L?.length>1)tvPicker({...TV.list,close:0});else tvSkip()}
    else if(k==='bare'){const no=+a.dataset.no;tvYes({id:'manual-'+no+'-'+Date.now(),name:byNo(no).name,no,number:'',set:'Added by hand',setId:'',total:0,rarity:'',tier:'c',img:'',imgL:'',date:''})}return}
  const t=q('.tv-row [data-k],.tv-best');if(t&&TV.state==='show'){const c=tvPulls().find(x=>x.id+'~'+(x.copy||0)===t.dataset.k);if(c&&!tvSame(c,TV.card)){sfx?.('flip');TV.run++;TV.busy=true;const r=t.getBoundingClientRect();tvShow(c);tvFly(r).then(()=>{TV.busy=false;if(TV.on){rlSweep(tvQ('.tv-f'));const C=tvBox(),S=fxStage(TV.el);rlBurst(S,{...rlOf(c),n:Math.min(3,rlOf(c).n)},C.x,C.y,C.w,C.h);rlDone(S)}})}}});
document.addEventListener('submit',async e=>{const f=e.target.closest('.tv-form');if(!f)return;e.preventDefault();const v=f.querySelector('input').value.trim();if(!v||TV.busy)return;f.querySelector('input').blur();f.hidden=true;f.reset();
  const q=parseQuery(v);tvPickOff();if(q.kind==='none'){TV.state='ask';tvSay(tvM('tv-name','I couldn\'t find that')+tvM('tv-set','Type the number from the corner, like 025/198, or a name.')+'<div class="tv-act"><button class="q" data-tv="skip">OK</button></div>');return}
  TV.busy=true;TV.state='find';const run=++TV.run;tvSay(tvM('tv-name','Looking…')+tvM('tv-set',esc(v)));tvGot(run,q.kind==='num'?v:null,q.kind==='dex'?q.no:null,null)});
// a card picture that won't load: the Pokémon itself takes its place
document.addEventListener('error',e=>{const im=e.target;if(im.tagName==='IMG'&&im.dataset.no&&im.closest('.tv,.tv-copy'))im.outerHTML=`<span class="tv-art"><img src="${ART(+im.dataset.no)}" alt="${esc(im.alt)}"></span>`},true);
addEventListener('resize',tvSize);addEventListener('orientationchange',()=>[60,350,900].forEach(t=>setTimeout(tvSize,t)));
document.addEventListener('visibilitychange',()=>{if(!TV.on)return;if(document.hidden)TV.lock=null;else{tvAwake();tvDraw()}});
document.addEventListener('keydown',e=>{if(TV.on&&e.key==='Escape')closeTV()});

/* ---------- the rest of the app while the TV is on ---------- */
const _rcTv=runCeleb;runCeleb=async function(){if(TV.on)return;return _rcTv()}; // medals wait
const _clTv=celebLater;celebLater=function(it){if(TV.on){celebQ.push(it);return}return _clTv(it)};
const _tsTv=treasureShow;treasureShow=async function(...a){if(TV.on)return;return _tsTv(...a)}; // the coins have already flown on the TV; its XP is saved by treasure.js
const _rhTv=renderHome;renderHome=function(...a){const r=_rhTv(...a);if(TV.on&&!TV.busy)tvDraw();tvDoor();return r};

/* ---------- ways in: home at Christmas, and the Trainer page all year ---------- */
const tvIcon='<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="5" y="11" width="50" height="33" rx="5" fill="#0a1420" stroke="#fff" stroke-width="3"/><path d="M20 52h20" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="24" y="17" width="12" height="17" rx="2" fill="#ffe27a"/><path d="M9 40q12-7 22-3t20-2v5H9z" fill="#eaf3ff"/></svg>';
function tvDoor(){let d=$('#tvDoor');if(!DEX.length||!xmOn()){d?.remove();return}const at=$('#xmDoor');if(d||!at)return;
  d=document.createElement('button');d.id='tvDoor';d.className='tv-door';d.dataset.tvopen='1';d.innerHTML=`${tvIcon}<span><b>TV mode</b><small>Open your packs on the big screen</small></span><span class="chev" aria-hidden="true">›</span>`;at.after(d)}
const _xdTv=xmDoor;xmDoor=function(){_xdTv();tvDoor()};
TP_TILES['pc-tv']=['play',137,'#4aa8ff','#12305c'];
const _tbTv=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-tv'))g.insertAdjacentHTML('beforeend','<button class="pcard pc-tv" data-tvopen="1"><b>TV mode</b><span>Open packs on the big screen</span></button>');_tbTv()};
if(DEX.length)tvDoor();
