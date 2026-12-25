'use strict';
/* dreambook.js: My Dream binder and everything inside it. The packs themselves are in dream.js.
   Dream score, the card spin, Hall of Fame, Find a card, Favourite nine, Dreams come true and "Safe copy saved".
   JOURNEY (MeFit: one object, no fades): the card he taps flies up out of its place → it spins and its score counts up on the
     back → it spins round to the picture → it shrinks back into its place.
   DREAM SCORE: points by rarity (DL_PTS), double for a 1st Edition, each different card once. It is a score and not money:
     nothing can be bought with it, and it is never added to what his real cards are worth.
     The only pounds here are on the back of a spun card ("The real one is worth about…"). They follow the grown-ups' £ switch
     and every card gets one: a real shop price if there is one, or a guess from its rarity that says it is an estimate.
   REAL ODDS: only for sets whose packs somebody has counted (NM_ODDS in nums.js). Never put a guess in here.
   KEPT IN DREAM (so it is in family sync and the backup file): hall = records, nine = his favourite nine.
     DREAM.tru[id]: 2 = he dreamed it first and got the real one later, 1 = he has both, order not known.
   KEPT ON THIS PHONE ONLY: DL_KEY = each card's name and rarity (looked up again if lost), DLS_KEY = when the last safe copy went up,
     DLP_KEY = prices.
   Nothing in this file loops. Names start dl, classes dl-. */

const DL_KEY='pokedex.dreaminfo.v1',DLS_KEY='pokedex.dreamsafe.v1',DLP_KEY='pokedex.dreamprice.v1';
let DLI={},DLS=null;try{DLI=JSON.parse(localStorage.getItem(DL_KEY)||'{}')}catch(e){}try{DLS=JSON.parse(localStorage.getItem(DLS_KEY)||'null')}catch(e){}
const dlSave=()=>{try{localStorage.setItem(DL_KEY,JSON.stringify(DLI))}catch(e){}};
{const _sfDl=startFresh;startFresh=function(){localStorage.removeItem(DL_KEY);localStorage.removeItem(DLS_KEY);localStorage.removeItem(DLP_KEY);return _sfDl()}}

/* ---------- the score ---------- */
const DL_PTS={com:10,unc:20,rare:50,promo:50,holo:100,dbl:250,rad:500,ultra:500,art:1000,gold:2500,sir:2500};
const dlPts=(id,r)=>DL_PTS[rlOf(r).k]*(dIsFirst(id)?2:1);
const dlN=n=>Math.round(n).toLocaleString('en-GB');
const dlSet=id=>{const s=dSid(id);return DREAM.sets?.[s]?.name||DR_ALL.find(x=>x.id===dBase(s))?.name||''};
// every dream card he has, oldest first: {id, name, r rarity, v points, i order, known}
const dlAll=()=>Object.keys(DREAM.cards).map((id,i)=>{const x=DLI[dBase(id)];return {id,i,name:x?.[0]||'',r:x?.[1]||'',v:x?dlPts(id,x[1]):0,known:!!x}});
const dlScore=(A=dlAll())=>A.reduce((s,x)=>s+x.v,0);
// best first. Level on points: the one that is harder to pull from a real pack (when that has been counted), then the newest
const dlTop=A=>{const L=A.filter(x=>x.known).sort((a,b)=>b.v-a.v||b.i-a.i),k=L.findIndex(x=>x.v<(L[6]?.v||0)),top=k<0?L:L.slice(0,k);
  const o=new Map(top.map(x=>{const O=dlO(x.id,x.r);return [x,O?.hit?O.any:99]}));return [...top.sort((a,b)=>b.v-a.v||o.get(a)-o.get(b)||b.i-a.i),...(k<0?[]:L.slice(k))]};
const dlNote=P=>{let n=0;P.forEach(c=>{const id=dBase(c[0]);if(!DLI[id]){DLI[id]=[c[1],c[2]];n++}});if(n)dlSave()};
// names and rarities of cards opened before this version: from the albums saved on the phone, then the card library, 50 at a time
let dlBusy=null;const dlLost=new Set();
function dlFill(){return dlBusy=dlBusy||(async()=>{const miss=()=>[...new Set(Object.keys(DREAM.cards).map(dBase))].filter(id=>!DLI[id]&&!dlLost.has(id));if(!miss().length)return false;
  try{const C=JSON.parse(localStorage.getItem(DSET_KEY)||'{}'),want=new Set(miss());for(const k in C)dlNote(C[k].L.filter(c=>want.has(c[0])))}catch(e){}
  const M=miss();for(let i=0;i<M.length;i+=50){const part=M.slice(i,i+50),j=await tcgTry(`${TCG}?q=${encodeURIComponent(part.map(id=>`id:"${id}"`).join(' OR '))}&pageSize=60&select=id,name,rarity`,3);
    if(!j)break;dlNote((j.data||[]).map(c=>[c.id,c.name,dRar(c.rarity)]));part.forEach(id=>{if(!DLI[id])dlLost.add(id)})}
  return true})().finally(()=>{dlBusy=null})}

/* ---------- records ---------- */
// some can only be counted from the day this arrived: since = that day, for a binder that was already going
function dlHall(){if(!DREAM.hall)DREAM.hall={since:DREAM.opened>1?today():'',g:0,gs:[],best:null};return DREAM.hall}
// called as a pack's cards go in the binder (dreamKeep): adds up the pack and keeps the records
function dlKept(s,P,neu){dlNote(P);const H=dlHall(),v=P.reduce((t,c)=>t+dlPts(c[0],c[2]),0),pts=P.reduce((t,c,i)=>t+(neu[i]?dlPts(c[0],c[2]):0),0);let rec=false;
  if(DREAM.opened%DR_GOLD===0){H.g++;H.gs=[...H.gs,P[P.length-1][0]].slice(-9)} // golden packs are always lucky, so they don't count for the luckiest
  else if(!H.best||v>H.best.v){rec=!!H.best;H.best={v,s:s.id,name:s.name,p:P.map(c=>c[0]),d:today()}}
  return {pts,rec}}
{const _ukDl=useKeep;useKeep=function(b){const h=DREAM.hall,n=DREAM.nine;_ukDl(b); // a copy brought back never loses a better record or a page made here
  const H=DREAM.hall;let ch=false;if(h&&H&&h!==H){if(h.best&&(!H.best||h.best.v>H.best.v)){H.best=h.best;ch=true}if(h.g>H.g){H.g=h.g;H.gs=h.gs;ch=true}}if(n?.some(Boolean)&&!DREAM.nine?.some(Boolean)){DREAM.nine=n;ch=true}if(ch)saveDream()}}

/* ---------- how rare it is in a real pack ---------- */
const dlO=(id,r)=>typeof nmOdds==='function'?nmOdds({setId:dRaw(dBase(id)),rarity:r}):null;
function dlOdds(id,r){const O=dlO(id,r);return O?.hit?`About 1 in ${nmIn(O.any)} real packs has ${O.mix?'a card like this':esc(nmA(nmRarSay(r)))}`:''}
// the lines under an opened pack
function dlSum(P,o){const best=[...P].sort((a,b)=>dlPts(b[0],b[2])-dlPts(a[0],a[2]))[0],odd=dlOdds(best[0],best[2]);
  return `${o.pts?`<p class="dw-got">${o.rec?'<b class="dl-rec">Your luckiest pack ever!</b> ':''}<b>+${dlN(o.pts)}</b> Dream score</p>`:o.rec?'<p class="dw-got"><b class="dl-rec">Your luckiest pack ever!</b></p>':''}${odd?`<p class="dl-odd">Dream packs are extra lucky. ${odd}.</p>`:''}`}

/* ---------- the spin: his score counts up on the back of the card ----------
   inn = the .dr-in being turned (180° is the picture, 0° is the back), o = {S stage, cx, cy, w, h of the card on screen} */
function dlWorth(f,id,r){const w=f.querySelector('.dl-gbp');if(!showGBP()){w.remove();return}let done=false;
  const show=([g,e])=>{w.innerHTML=`The real one is worth <b>about ${fmtGBP(g)}</b>${e?' <span class="dl-est">estimate</span>':''}`};
  const t=setTimeout(()=>{if(!done)show(dlGuess(id,r))},3500); // a slow line: the estimate first, the shop price when it comes
  dlPrice(id,r).then(p=>{done=true;clearTimeout(t);show(p)})}

/* ---------- what the real card is worth: [pounds, 1 if it is our estimate] ----------
   TCGdex is asked first, one card at a time. The Pokémon TCG API has no prices at all for several new sets (Ascended Heroes,
   Perfect Order, Pitch Black…) and turned down more than half of our requests when this was written (December 2026).
   Kept apart from PRICES, which adds up his real collection. */
let DLP={};try{DLP=JSON.parse(localStorage.getItem(DLP_KEY)||'{}')}catch(e){}
const dlGet=async u=>{try{const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);try{const r=await fetch(u,{signal:c.signal});return r.ok?await r.json():null}finally{clearTimeout(t)}}catch(e){return null}};
const dlGuess=(id,r,g)=>[dIsFirst(id)?Math.round((g??estOf(r,dRaw(dBase(id)))??.05)*300)/100:estOf(r,dRaw(id))??.05,1]; // no 1st Edition price: three times the normal card, as for his real cards
const DL_TS={}; // each set's card list from TCGdex: number → its id there
function dlTdxId(id){const b=dBase(id),s=dRaw(b);DL_TS[s]=DL_TS[s]||dlGet(`https://api.tcgdex.net/v2/en/sets/${encodeURIComponent(mvTdx(s))}`).then(d=>{if(!d?.cards){delete DL_TS[s];return null}return Object.fromEntries(d.cards.map(c=>[cardNum(c.localId).toLowerCase(),c.id]))});
  return DL_TS[s].then(M=>M?.[cardNum(dNum(b)).toLowerCase()])}
// TCGdex's prices in the shape value.js reads, so both libraries go through the same rules
function dlShape(p){const c=p?.cardmarket,t=p?.tcgplayer,N={'normal':'normal','holofoil':'holofoil','unlimited':'unlimited','unlimited-holofoil':'unlimitedHolofoil','reverse-holofoil':'reverseHolofoil','1st-edition':'1stEdition','1st-edition-normal':'1stEditionNormal','1st-edition-holofoil':'1stEditionHolofoil'},tp={};
  for(const k in N)if(t?.[k])tp[N[k]]={market:t[k].marketPrice,mid:t[k].midPrice,low:t[k].lowPrice};
  return {...(c?{cardmarket:{prices:{trendPrice:c.trend,avg7:c.avg7,avg30:c.avg30,averageSellPrice:c.avg,avg1:c.avg1,lowPrice:c.low,reverseHoloTrend:c['trend-holo']}}}:{}),...(Object.keys(tp).length?{tcgplayer:{prices:tp}}:{})}}
async function dlPrice(id,r){const b=dBase(id),first=dIsFirst(id),old=DLP[id],P=PRICES[b];if(old&&Date.now()-old[2]<(old[1]?864e5:6048e5))return old;
  if(!first&&P&&!P.e&&P.g!=null&&priceFresh(b))return [P.g,0]; // the same figure as on his real card
  let normal=null,asked=false;const read=c=>{asked=true;const g=gbpOf(c);if(g!=null)normal=normal??g;return first?variantsOf(c)?.f:g};
  let g=null;const t=await dlTdxId(id),d=t&&await dlGet(`https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(t)}`);if(d)g=read(dlShape(d.pricing));
  if(g==null)for(let i=0;i<3;i++){const j=await dlGet(`${TCG}?q=${encodeURIComponent(`id:"${b}"`)}&select=id,cardmarket,tcgplayer`);if(j){const c=(j.data||[])[0];if(c)g=read(c);break}await wait(700)}
  const out=g!=null?[g,0]:dlGuess(id,r,normal);if(asked){DLP[id]=[...out,Date.now()];try{localStorage.setItem(DLP_KEY,JSON.stringify(DLP))}catch(e){}}return out}

/* ---------- turning it ---------- */
async function dlSpin(inn,c,o){const R=rlOf(c[2]),v=dlPts(c[0],c[2]),toBack=!inn._dl,odd=dlOdds(c[0],c[2]);let f=inn.querySelector('.dl-face');
  if(!f){f=document.createElement('span');f.className='dl-face';f.style.setProperty('--rc',R.c);f.style.setProperty('--rc2',R.c2);
    f.innerHTML=`<small>Dream score</small><b class="dl-num">0</b>${rlChip(c[2])}${dIsFirst(c[0])?'<i>1st Edition: double points!</i>':''}<em class="dl-gbp">Checking the real one…</em>${odd?`<i>${odd}</i>`:''}`;inn.append(f);dlWorth(f,c[0],c[2])}
  // the turn winds back 7% first (18% of the time), then goes round on a spring: one and a half turns to the score, half a turn home
  const a0=toBack?180:0,turn=toBack?540:180,D=toBack?1050:620,A=D*.18,num=f.querySelector('.dl-num');inn._dl=toBack;if(toBack)num.textContent='0';sfx?.('flip');buzz?.(10);
  const turned=play(D+A,t=>{const q=t<A?-.07*Math.sin(Math.PI*t/A)**2:springX((t-A)/1000,toBack?.8:.5,.08);inn.style.transform=`rotateY(${a0+turn*q}deg)`});
  if(!toBack){await turned;inn.style.transform='rotateY(180deg)';return}
  await wait(RM?0:A+D*.55);const T=500+220*R.n;let tick=0;await play(T,t=>{const q=HAND(clamp01(t/T));num.textContent=dlN(v*q);if(R.n>2&&t-tick>140){tick=t;buzz?.(6)}});num.textContent=dlN(v);
  await turned;inn.style.transform='rotateY(0deg)';if(!inn.isConnected||RM)return;
  num.animate([{transform:'scale(1)'},{transform:`scale(${1.08+R.n*.03})`,offset:.3},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.05,.7,.1,1)'});
  if(R.n>2){sfx?.('level');buzz?.([30,40,60]);rlBurst(o.S,R,o.cx,o.cy,o.w,o.h)}else for(let i=0;i<8+R.n*4;i++)fxAdd(o.S,'star',o.cx+fxRnd(-.6,.6)*o.w,o.cy+fxRnd(-.55,.55)*o.h,0,-10,fxRnd(8,14),R.c,.8,{delay:fxRnd(0,.3),drag:0})}

/* ---------- one dream card, up close ---------- */
const dlNine=()=>{const N=DREAM.nine||[];return Array.from({length:9},(_,i)=>N[i]&&DREAM.cards[N[i]]?N[i]:null)};
function dlCard(id,from){if($('.dw-ov'))return;const x=DLI[dBase(id)],nm=x?.[0]||dName(id),r=x?.[1]||'',R=rlOf(r),n=DREAM.cards[id],real=dreamReal().ids.has(id),ov=document.createElement('div');
  ov.className='dr-ov fx-ov dw-ov dl-ov';ov.style.setProperty('--c',R.c);
  const say=document.createElement('div');say.className='dw-say';
  say.innerHTML=`<div class="mask"><span class="dr-nm">${esc(nm)}</span></div>${x?rlChip(r):''}<p>${esc(dlSet(id))}${n>1?` · you have ${n}`:''}${real?' · <b class="dl-y">yours for real</b>':''}</p>
    ${x?'<button class="cta" id="dlSpin">Spin for its score</button>':''}<div class="dl-two"><button class="ghost" id="dlFav"></button><button class="ghost" id="dlNo">Done</button></div>`;ov.append(say);document.body.append(ov);
  // the card gets all the room the words leave: H − words − 52 px of air, at the card's own 63:88 shape
  const H=innerHeight,sh=say.offsetHeight,ch=Math.round(Math.min(H-sh-66,innerWidth*.72*88/63,440)),cw=Math.round(ch*63/88),cx=innerWidth/2,cy=Math.round((H-sh-20-ch)/2+ch/2);say.style.top=cy+ch/2+18+'px';
  ov.insertAdjacentHTML('afterbegin',`<div class="dw-card" style="width:${cw}px;height:${ch}px;left:${cx-cw/2}px;top:${cy-ch/2}px"><div class="dr-in" style="transform:rotateY(180deg)"><span class="dr-back"></span><span class="dr-f"><img src="${dImg(id)}" alt="${esc(nm)}">${x?rlFoil(r):''}${dStamp(id)}</span></div></div>`);
  {const b=new Image();b.onload=()=>{const i=ov.querySelector('.dr-f img');if(i)i.src=b.src};b.src=dImgBig(id)}
  void ov.offsetWidth;ov.classList.add('on');const card=ov.querySelector('.dw-card'),inn=ov.querySelector('.dr-in'),S=fxStage(ov);riseIn(say);
  const spot=()=>{const q=from?.isConnected?from.getBoundingClientRect():null;return q&&q.width&&q.bottom>0&&q.top<H?{x:q.left+q.width/2,y:q.top+q.width*44/63,k:q.width/cw}:{x:cx,y:H+ch,k:.3}},at=(A,q)=>{const p=arcPoint(A,{x:cx,y:cy},clamp01(q),.2);card.style.transform=`translate(${p.x-cx}px,${p.y-cy}px) scale(${lerp(A.k,1,q)})`};
  const A=spot();let gone=false,turning=false,changed=false;play(620,t=>at(A,springX(t/1000,SP.lift.T,SP.lift.b))).then(()=>{if(!gone)rlSweep(ov)});
  const fav=ov.querySelector('#dlFav'),label=()=>{fav.textContent=dlNine().includes(id)?'Out of my nine':'Add to my nine'};label();
  fav.onclick=()=>{const N=dlNine(),i=N.indexOf(id),e=N.indexOf(null);if(i>=0)N[i]=null;else if(e<0){toast('Your favourite nine is full. Take one out first');return}else N[e]=id;DREAM.nine=N;saveDream();changed=true;label();toast(i>=0?'Taken out of your favourite nine':'It\'s in your favourite nine')};
  if(x&&showGBP())dlPrice(id,r); // ready before he spins
  const spin=async()=>{if(turning||gone||!x)return;turning=true;const b=ov.querySelector('#dlSpin');b.disabled=true;await dlSpin(inn,[id,nm,r],{S,cx,cy,w:cw,h:ch});if(!gone){b.disabled=false;b.textContent=inn._dl?'Back to the picture':'Spin it again'}turning=false};
  const away=async()=>{if(gone)return;gone=true;say.innerHTML='';if(inn._dl)dlSpin(inn,[id,nm,r],{S});const B=spot();await play(380,t=>at(B,1-HAND(t/380)));S.end();ov.classList.add('off');setTimeout(()=>{ov.remove();if(changed)refreshSheet()},RM?0:260)};
  card.onclick=spin;const sb=ov.querySelector('#dlSpin');if(sb)sb.onclick=spin;ov.querySelector('#dlNo').onclick=away;ov.addEventListener('click',e=>{if(e.target===ov)away()})}

/* ---------- is there a safe copy? ----------
   sig = what the binder looks like now. It is taken before a sync starts, so a tick can never be shown for something newer than what was sent. */
const dlSig=()=>JSON.stringify([DREAM.opened,Object.values(DREAM.cards).reduce((a,b)=>a+b,0),DREAM.dust||0,DREAM.nine||0]);
{const _snDl=syncNow;syncNow=async function(q){const mine=!syncBusy,sig=dlSig(),was=sync.at,code=sync.code;await _snDl(q);
  if(mine&&code&&sync.code===code&&sync.at!==was){DLS={sig,at:Date.now(),code};try{localStorage.setItem(DLS_KEY,JSON.stringify(DLS))}catch(e){}}dlSafeShow()}}
const dlWhen=t=>{const d=new Date(t),day=d.toDateString(),h=d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),y=new Date(Date.now()-864e5).toDateString();return `${day===new Date().toDateString()?'today':day===y?'yesterday':d.toLocaleDateString('en-GB',{day:'numeric',month:'long'})} at ${h}`};
let dlTrying=false;
function dlSafe(){if(!syncOn())return ['','These cards are only on this phone. A grown-up can save a backup file.','openGrownups'];
  if(!sync.code)return ['no','No safe copy yet. Ask a grown-up to switch on family sync.','openGrownups'];
  const D=DLS&&DLS.code===sync.code?DLS:null;if(D&&D.sig===dlSig())return ['ok',`Safe copy saved ${dlWhen(D.at)}`];
  if(dlTrying||syncBusy)return ['','Saving a safe copy…'];return ['no',`Newest cards not saved yet.${D?` Last saved ${dlWhen(D.at)}.`:''} Tap to try again.`,'dlTry']}
const dlSafeHTML=()=>{const [k,t,fn]=dlSafe(),g=k==='ok'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':k==='no'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v7m0 4v.5"/></svg>':'';return `<${fn?`button data-fn="${fn}"`:'span'} class="dl-safe ${k}">${g}<span>${t}</span></${fn?'button':'span'}>`};
function dlSafeShow(){const b=$('#dlSafe');if(b)b.innerHTML=dlSafeHTML()}
async function dlTry(){if(dlTrying)return;dlTrying=true;dlSafeShow();try{for(let i=0;syncBusy&&i<20;i++)await wait(500);await syncNow(true)}finally{dlTrying=false;dlSafeShow()}}

/* ---------- My Dream binder ---------- */
let dlShown=0;
function dlRoll(el,to){const a=Math.min(dlShown,to);dlShown=to;if(a===to){el.textContent=dlN(to);return}play(900,t=>{el.textContent=dlN(lerp(a,to,HAND(clamp01(t/900))))}).then(()=>{el.textContent=dlN(to)})}
const dlPic=id=>id?`<span><img src="${dImg(id)}" alt="" loading="lazy">${dStamp(id)}</span>`:'<span></span>';
const dlDreamt=()=>Object.keys(DREAM.cards).filter(id=>DREAM.tru?.[id]===2&&dreamReal().ids.has(id));
function openDreamBinder(){openSheet('My Dream binder',async body=>{const ids=Object.keys(DREAM.cards),R=dreamReal().ids,real=ids.filter(id=>R.has(id)),H=dHave(),N=dlNine();
  if(!ids.length){body.innerHTML='<p class="hint">Open a dream pack to start your binder!</p>';return}
  const doors=()=>{const T=dlTop(dlAll()),w=real[real.length-1];return `<button class="dl-door wide" data-fn="openDreamHall"><span class="dl-fan">${[T[1],T[0],T[2]].filter(Boolean).map(x=>dlPic(x.id)).join('')}</span><span><b>Hall of Fame</b><small>${T[0]?`Top card: ${esc(T[0].name)}`:'Your best cards and records'}</small></span></button>
    <button class="dl-door" data-fn="openDreamNine"><span class="dl-mini">${N.map(dlPic).join('')}</span><span><b>Favourite nine</b><small>${N.some(Boolean)?`${N.filter(Boolean).length} of 9 chosen`:'Make your own page'}</small></span></button>
    <button class="dl-door" data-fn="openDreamWall"><span class="dl-pair">${w?dlPic(w)+dlPic(w):dlPic('')+dlPic('')}</span><span><b>Dreams come true</b><small>${dlN(real.length)} yours for real</small></span></button>`};
  const A=dlAll(),wait4=A.some(x=>!x.known&&!dlLost.has(dBase(x.id)));
  body.innerHTML=`<div class="dl-hero"><small>Dream score</small><b class="dl-big" id="dlBig">${dlN(Math.min(dlShown,dlScore(A)))}</b><p id="dlAdd">${wait4?'Adding up your cards…':'Rarer cards score more. Tap a card and spin it to see!'}</p>
      <div class="dl-nums"><span><b>${dlN(ids.length)}</b>cards</span><span><b>${dlN(DREAM.opened)}</b>packs</span><span><b>${dlN(DREAM.dust||0)}</b>dream dust</span></div><div id="dlSafe">${dlSafeHTML()}</div></div>
    <button class="dl-find" data-fn="openDreamFind"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>Find a card</button>
    <div class="dl-doors" id="dlDoors">${doors()}</div>
    <div class="sec">Newest dream cards</div><div class="cgrid">${ids.slice(-6).reverse().map(id=>dThumb(id,R.has(id))).join('')}</div>
    <div class="sec">Set albums</div><div class="dw-list" id="dwList"><p class="hint vt-load">Finding sets…</p></div>
    <p class="hint">These are pretend cards, separate from your real Pokédex. A card you already have turns into dream dust, and dust makes any card you choose.</p>`;
  dZoomer(body);const big=body.querySelector('#dlBig');dlRoll(big,dlScore(A));dreamMend(ids);
  if(dlSafe()[2]==='dlTry')dlTry();
  if(wait4)dlFill().then(()=>{if(!big.isConnected)return;dlRoll(big,dlScore());body.querySelector('#dlAdd').textContent=dlAll().some(x=>!x.known&&!dlLost.has(dBase(x.id)))?'Some cards aren\'t counted yet. Look again when you\'re online.':'Rarer cards score more. Tap a card and spin it to see!';body.querySelector('#dlDoors').innerHTML=doors()});
  const S=await dreamSets(),box=body.querySelector('#dwList');if(!box?.isConnected)return;if(!S){box.innerHTML='<p class="hint">Couldn\'t reach the card library. Try again in a moment.</p>';return}
  const L=S.filter(s=>H[s.id]).sort((a,b)=>H[b.id]/dTotal(b)-H[a.id]/dTotal(a));
  box.innerHTML=L.map(s=>`<button class="dw-row" data-s="${esc(s.id)}">${setPic(dBase(s.id),'logo','keep')||'<img alt="">'}<span><b>${esc(s.name)}</b>${dBar(H[s.id],dTotal(s))}</span><em>${H[s.id]} of ${dTotal(s)}</em></button>`).join('');
  box.onclick=e=>{const b=e.target.closest('.dw-row');if(b)openDreamSet(L.find(s=>s.id===b.dataset.s))}})}

/* ---------- Hall of Fame ---------- */
const dlRow=ids=>`<div class="dl-strip">${ids.filter(id=>DREAM.cards[id]).map(id=>dThumb(id)).join('')}</div>`;
function openDreamHall(){openSheet('Dream Hall of Fame',body=>{const draw=()=>{const A=dlAll(),T=dlTop(A),H=dlHall(),B=H.best,X=T[0],from=H.since?` Counting since ${new Date(H.since).toLocaleDateString('en-GB',{day:'numeric',month:'long'})}.`:'';
    if(!X){body.innerHTML=`<p class="hint">${!A.length?'Open a dream pack and your best cards go up here!':dlBusy?'Adding up your cards…':'Couldn\'t look up your cards. Try again when you\'re online.'}</p>`;return}
    let odd=null;A.forEach(x=>{const O=x.known&&dlO(x.id,x.r);if(O?.hit&&O.one&&(!odd||O.one<odd.p))odd={x,p:O.one}});
    const most=A.reduce((m,x)=>DREAM.cards[x.id]>(m?DREAM.cards[m.id]:1)?x:m,null);
    body.innerHTML=`<div class="dl-champ" style="--rc:${rlOf(X.r).c}"><button class="dw-c dl-top" data-vbig="1" data-id="${esc(X.id)}"><img src="${dImgBig(X.id)}" alt="">${rlFoil(X.r)}${dStamp(X.id)}</button><small>Your top dream card</small><div class="mask"><span class="dl-cn">${esc(X.name)}</span></div>${rlChip(X.r)}<b class="dl-cv">${dlN(X.v)} points</b></div>
      ${T.length>1?`<div class="sec">Next best</div><div class="cgrid dl-next">${T.slice(1,7).map(x=>`<div>${dThumb(x.id)}<b>${dlN(x.v)}</b></div>`).join('')}</div>`:''}
      <div class="sec">Records</div><div class="dl-recs">
      ${odd?`<section><h3>Rarest in real life</h3><div class="dl-one">${dThumb(odd.x.id)}<p><b>1 in ${nmIn(odd.p)}</b> real packs has this exact ${esc(odd.x.name)}.</p></div></section>`:''}
      <section><h3>Luckiest pack</h3>${B?`<p><b>${dlN(B.v)} points</b> from one ${esc(B.name)} pack on ${new Date(B.d).toLocaleDateString('en-GB',{day:'numeric',month:'long'})}.</p>${dlRow([...B.p].reverse())}`:'<p>Open a dream pack to set this record.</p>'}<small>Golden packs don't count here, because they're always lucky.${from}</small></section>
      <section><h3>Golden packs</h3><p>${H.g?`<b>${H.g}</b> opened. The star of each one:`:`Your next one is ${dCount(DR_GOLD-DREAM.opened%DR_GOLD,'pack')} away.`}</p>${H.gs.length?dlRow([...H.gs].reverse()):''}${from?`<small>${from.trim()}</small>`:''}</section>
      ${most?`<section><h3>Keeps coming back</h3><div class="dl-one">${dThumb(most.id)}<p>You've found ${esc(most.name||'this card')} <b>${DREAM.cards[most.id]} times</b>.</p></div></section>`:''}</div>
      <div class="sec">How cards score</div><div class="dl-table">${[['Common',10],['Uncommon',20],['Rare',50],['Rare holo',100],['Double rare, V, ex or GX',250],['Ultra rare, shiny or radiant',500],['Illustration rare',1000],['Special illustration or gold',2500],['1st Edition','×2']].map(([a,b])=>`<span>${a}</span><b>${typeof b==='number'?dlN(b):b}</b>`).join('')}</div>
      <p class="hint">Each different card counts once. It's just for fun: a Dream score can't buy anything.</p>`;
    rlSweep(body.querySelector('.dl-top'))};
  const had=dlTop(dlAll()).length;draw();dZoomer(body);const again=()=>{if(body.isConnected)draw()};
  const f=dlFill();if(!had)draw();f.then(ch=>ch&&again());if(typeof nmLoad==='function'&&!NMS.size)nmLoad().then(again)})}

/* ---------- Find a card (and choosing one for the favourite nine) ---------- */
const DLF={q:'',r:'',s:'new'},DL_RAR=[['','All'],['s','Super rare'],['u','Ultra rare'],['r','Rare'],['c','Common']],DL_SORT=[['new','Newest first'],['pts','Highest score'],['az','A to Z'],['set','By set'],['many','Most copies']];
const dlKind=r=>{const L=rlOf(r);return L.n>=5?'s':L.n>=3?'u':L.k==='com'||L.k==='unc'?'c':'r'};
const dlPlain=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function dlSearch(){const w=dlPlain(DLF.q).split(' ').filter(Boolean),L=dlAll().filter(x=>(!DLF.r||x.known&&dlKind(x.r)===DLF.r)&&(!w.length||(t=>w.every(k=>t.includes(k)))(dlPlain(`${x.name} ${dlSet(x.id)} ${x.r}`))));
  const by={new:(a,b)=>b.i-a.i,pts:(a,b)=>b.v-a.v||b.i-a.i,az:(a,b)=>a.name.localeCompare(b.name)||b.v-a.v,set:(a,b)=>dlSet(a.id).localeCompare(dlSet(b.id))||dNum(a.id).localeCompare(dNum(b.id),'en',{numeric:true}),many:(a,b)=>DREAM.cards[b.id]-DREAM.cards[a.id]||b.v-a.v};return L.sort(by[DLF.s])}
function openDreamFind(pocket){const pick=typeof pocket==='number';openSheet(pick?'Pick a favourite':'Find a card',body=>{let show=60;const R=dreamReal().ids,N=dlNine();
  body.innerHTML=`<input class="search dl-q" type="search" placeholder="Pokémon, set or rarity" aria-label="Pokémon, set or rarity" autocomplete="off" autocorrect="off" spellcheck="false" value="${esc(DLF.q)}">
    <div class="dw-jump dl-chips">${DL_RAR.map(([k,t])=>`<button data-r="${k}" aria-pressed="${DLF.r===k}">${t}</button>`).join('')}</div>
    <div class="dl-bar"><span id="dlCount" aria-live="polite"></span><select aria-label="Sort">${DL_SORT.map(([k,t])=>`<option value="${k}" ${DLF.s===k?'selected':''}>${t}</option>`).join('')}</select></div><div id="dlRes"></div>`;
  const res=body.querySelector('#dlRes'),draw=()=>{const L=dlSearch().filter(x=>!pick||!N.includes(x.id));body.querySelector('#dlCount').textContent=dCount(L.length,'card');
    res.innerHTML=L.length?`<div class="cgrid dl-grid">${L.slice(0,show).map(x=>dThumb(x.id,R.has(x.id))).join('')}</div>${L.length>show?`<button class="ghost dl-more">Show more (${dlN(L.length-show)} left)</button>`:''}`:`<p class="hint">${DLF.q||DLF.r?'No dream cards match. Try another name, set or rarity.':'Open a dream pack to find some cards!'}</p>`};draw();
  let t=0;body.querySelector('.dl-q').addEventListener('input',e=>{DLF.q=e.target.value;clearTimeout(t);t=setTimeout(()=>{show=60;draw()},140)});
  body.querySelector('select').onchange=e=>{DLF.s=e.target.value;show=60;draw()};
  body.addEventListener('click',e=>{const r=e.target.closest('[data-r]');if(r){DLF.r=r.dataset.r;show=60;body.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-pressed',b===r));draw();return}
    if(e.target.closest('.dl-more')){show+=60;draw();return}
    const b=e.target.closest('[data-vbig]');if(!b)return;if(!pick){dlCard(b.dataset.id,b);return}
    const M=dlNine();M[pocket]=b.dataset.id;DREAM.nine=M;saveDream();dlLand=pocket;tap();closeSheet()});
  dlFill().then(ch=>{if(ch&&body.isConnected)draw()})})}

/* ---------- Favourite nine: a binder page he arranges himself ---------- */
let dlLand=-1; // the pocket a card was just chosen for: it drops in when the page comes back
function openDreamNine(){openSheet('Favourite nine',body=>{let sel=-1,moving=false;const N=dlNine();
  body.innerHTML=`<p class="hint" id="dlTip"></p><div class="dl-page">${N.map((id,i)=>`<button class="dl-pk" data-i="${i}"></button>`).join('')}</div><div class="dl-acts"><button class="photo-btn" id="dlSee">See it big</button><button class="ghost" id="dlOut">Take it out</button></div>`;
  const pk=i=>body.querySelector(`.dl-pk[data-i="${i}"]`),fill=i=>{const id=N[i],b=pk(i);b.innerHTML=id?`<span class="dl-in"><img src="${dImg(id)}" alt="">${dStamp(id)}</span>`:'<i aria-hidden="true">+</i>';b.setAttribute('aria-label',id?`${DLI[dBase(id)]?.[0]||dName(id)}, pocket ${i+1}`:`Pocket ${i+1}, empty. Choose a card`)};
  const mark=()=>{body.querySelectorAll('.dl-pk').forEach((b,i)=>b.classList.toggle('sel',i===sel));body.querySelector('.dl-acts').classList.toggle('on',sel>=0);body.querySelector('#dlTip').textContent=sel>=0?'Now tap the pocket you want it to go in.':N.some(Boolean)?'Tap a card to move it. Tap an empty pocket to add one.':'Tap a pocket and choose a card you love.'};
  N.forEach((_,i)=>fill(i));mark();
  if(dlLand>=0){const e=pk(dlLand)?.firstElementChild;dlLand=-1;if(e&&!RM)play(560,t=>{const q=springX(Math.max(0,t-160)/1000,SP.drop.T-.05,SP.drop.b);e.style.transform=`translateY(${lerp(-60,0,q)}px) scale(${lerp(1.3,1,q)})`}).then(()=>{e.style.transform=''})}
  // both cards travel at once, each on its own arc
  const swap=async(a,b)=>{moving=true;const A=pk(a).getBoundingClientRect(),B=pk(b).getBoundingClientRect(),dx=B.left-A.left,dy=B.top-A.top;[N[a],N[b]]=[N[b],N[a]];DREAM.nine=[...N];saveDream();fill(a);fill(b);sel=-1;mark();tap();
    const f=pk(b).firstElementChild,g=N[a]?pk(a).firstElementChild:null;pk(b).style.zIndex=2;
    await play(560,t=>{const q=clamp01(springX(t/1000,SP.lift.T,0)),p=arcPoint({x:-dx,y:-dy},{x:0,y:0},q,.2);f.style.transform=`translate(${p.x}px,${p.y}px) scale(${1+.08*Math.sin(Math.PI*q)})`;if(g){const o=arcPoint({x:dx,y:dy},{x:0,y:0},q,.2);g.style.transform=`translate(${o.x}px,${o.y}px)`}});
    f.style.transform='';if(g)g.style.transform='';pk(b).style.zIndex='';moving=false};
  body.addEventListener('click',e=>{if(moving)return;const b=e.target.closest('.dl-pk');
    if(b){const i=+b.dataset.i;if(sel<0){if(!N[i]){openDreamFind(i);return}sel=i;tap();mark()}else if(sel===i){sel=-1;mark()}else swap(sel,i);return}
    if(sel>=0&&e.target.closest('#dlSee')){const i=sel;sel=-1;mark();dlCard(N[i],pk(i))}
    else if(sel>=0&&e.target.closest('#dlOut')){N[sel]=null;DREAM.nine=[...N];saveDream();fill(sel);sel=-1;mark();tap()}})})}

/* ---------- Dreams come true: the dream card next to the real one ---------- */
function openDreamWall(){openSheet('Dreams come true',body=>{const R=dreamReal().ids,all=Object.keys(DREAM.cards),both=all.filter(id=>R.has(id)),D=new Set(dlDreamt());
  const card=id=>ownedCard(dBase(id)),day=c=>c?.date?new Date(c.date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'',came=both.filter(id=>D.has(id)).sort((a,b)=>(card(b)?.date||'').localeCompare(card(a)?.date||'')),rest=both.filter(id=>!D.has(id)).reverse();
  const row=(id,first)=>{const c=card(id),d=day(c);return `<article class="dl-true"><div class="dl-pics"><figure>${dThumb(id)}<figcaption>Dream</figcaption></figure><span class="dl-link" aria-hidden="true"></span><figure class="r"><img src="${c?.photo||dImg(id)}" alt="Your real ${esc(DLI[dBase(id)]?.[0]||'card')}"><figcaption>Real</figcaption></figure></div>
      <h3>${esc(DLI[dBase(id)]?.[0]||dName(id))}</h3><p>${first?`You dreamed it first, then got it for real${d?` on ${d}`:''}!`:d?`Real one added ${d}`:'You have the real one too'}</p></article>`};
  body.innerHTML=`<div class="dl-hero dl-wh"><b class="dl-big">${dlN(both.length)}</b><p>of your ${dlN(all.length)} dream cards ${both.length===1?'is':'are'} yours for real</p>${dBar(both.length,all.length)}</div>
    ${came.length?`<div class="sec">Dreams that came true</div>${came.map(id=>row(id,1)).join('')}`:`<p class="hint">Get a real card you've already dreamed and it goes here, side by side. You win ${dCount(DR_PER.tru,'dream pack')} too!</p>`}
    ${rest.length?`<div class="sec">You have both</div>${rest.slice(0,30).map(id=>row(id)).join('')}${rest.length>30?`<p class="hint">And ${rest.length-30} more.</p>`:''}`:''}`;dZoomer(body);
  dlFill().then(ch=>{if(ch&&body.isConnected&&sheetStack[sheetStack.length-1]?.title==='Dreams come true')refreshSheet()})})}
