/* finish.js: Finish Line. Pick any English set: how close is he, what is the chance his next pack has a card he needs,
   and when does buying single cards beat buying packs?
   JOURNEY (MeFit: one object, no fades): the ball rolls along the track to where he is now, the count climbs with it, and
     it rolls on from there when he ticks a card or changes the finish line.
   THE MATHS (flModel)
     Commons and uncommons: every ordinary pack has a fixed number, all different (nmFixed in nums.js). With m of C still
       needed and f in a pack, P(none new) = (C-m)/C x (C-m-1)/(C-1) x ... f times.
     Rarer cards: only the counted odds in NM_ODDS, shared equally between the cards of that rarity. Cards that share a
       place in the pack can't come together, so their chances add; different places multiply.
     Plain rares (Scarlet & Violet on): the rare place holds a Rare, Double Rare or Ultra Rare (Bulbapedia, Booster pack),
       so Rare = 100% minus everything rarer that could sit there. Taking all of those off keeps it on the low side.
     Sword & Shield: nobody has published how that place splits between Rare and Rare Holo, so the smaller share is used
       for the chance and no single card gets odds.
     The reverse holo is never counted (its odds aren't published), so the real chance is a little better.
     After N packs a card with chance p is still missing (1-p)^N of the time. Packs are worth it while the new cards in an
       average pack would cost more one by one (guide price + posting) than the pack does.
   HONESTY: a set nobody has counted says so. Never put a guess in here. Pack price and posting are his to change.
   Prices: Pokémon TCG API through gbpOf; without one, estOf's rarity estimate, marked. Cards kept a week on the phone.
   Trainer and Energy cards are the same ticks as master sets (prof.mv). BATTERY: nothing loops. Names start fl, classes fl-. */

const FL_KEY='pokedex.finish.v1',FL_URL='https://pokedex.local/finish/',FL_RAW='https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master/';
// a pack is about £4 to £10 in UK shops (Which?, October 2026). Both numbers can be changed on the page
let FL={pack:5,post:.3,all:false};try{FL={...FL,...JSON.parse(localStorage.getItem(FL_KEY)||'{}')}}catch(e){}
const flSave=()=>{try{localStorage.setItem(FL_KEY,JSON.stringify(FL))}catch(e){}};
if(typeof startFresh==='function'){const _sfFl=startFresh;startFresh=function(){localStorage.removeItem(FL_KEY);return _sfFl()}}

/* ---------- the cards of a set: {k number, n name, r rarity, m is a Pokémon, i picture, b big picture, g £ or null, e 1 = estimate} ---------- */
const flMem=new Map();
function flSlim(L,sid,priced){return L.map(c=>{const g=priced?gbpOf(c):null;return {k:cardNum(c.number),n:c.name,r:nmRar(c.rarity),m:c.supertype==='Pokémon'?1:0,i:c.images?.small||'',b:c.images?.large||'',g:g??estOf(c.rarity,sid),...(g==null?{e:1}:{})}})
  .sort((a,b)=>a.k.localeCompare(b.k,'en',{numeric:true}))}
async function flGet(sid){const L=[];let ok=true;
  for(let page=1;page<=3;page++){const j=await tcgTry(`${TCG}?q=${encodeURIComponent('set.id:'+sid)}&pageSize=250&page=${page}&select=id,name,number,rarity,supertype,images,cardmarket,tcgplayer`,4);if(!j){ok=false;break}
    L.push(...(j.data||[]));if((j.data||[]).length<250)break}
  // cards that library has no price for go to the shared look-up (value.js). After 8 seconds he sees the page, and the rest arrive for next time
  const more=X=>X.length?Promise.race([priceCards(X.map(c=>c.id)),new Promise(r=>setTimeout(r,8000))]):0;
  if(ok&&L.length){await more(L.filter(c=>gbpOf(c)==null));return {t:Date.now(),L:flSlim(L,sid,true)}}
  // the price library is having a bad day: the same card list without prices, tried again tomorrow
  const r=await fetch(`${FL_RAW}cards/en/${sid}.json`);if(!r.ok)throw new Error('library');const G=await r.json();await more(G);return {t:Date.now()-5184e5,L:flSlim(G,sid,false)}}
// the same figure as everywhere else in the app
function flOne(sid,c){c?.L?.forEach(x=>{const id=sid+'-'+x.k;if(priceReal(id)){x.g=PRICES[id].g;delete x.e}});return c}
function flLoad(sid){if(flMem.has(sid))return flMem.get(sid).then(c=>flOne(sid,c));const p=(async()=>{const C=await spCache();let c=null;try{const r=C&&await C.match(FL_URL+sid);if(r)c=await r.json()}catch(e){}
    if(!c||Date.now()-c.t>6048e5)try{const d=await flGet(sid);c=d;try{C&&await C.put(FL_URL+sid,new Response(JSON.stringify(d),{headers:{'content-type':'application/json'}}))}catch(e){}}catch(e){if(!c)throw e}
    return c})();flMem.set(sid,p);p.catch(()=>flMem.delete(sid));return p.then(c=>flOne(sid,c))}

/* ---------- which cards count, and which he has ---------- */
function flSplit(sid,L){const tot=NMS.get(sid)?.tot||0,num=x=>/^\d+$/.test(x.k),main=L.filter(x=>num(x)&&(!tot||+x.k<=tot));return main.length?{main,secret:L.length-main.length}:{main:L,secret:0}}
const flHas=(sid,x,M)=>x.m?!!M[x.k]?.length:mvTick(sid,x,'n')||mvTick(sid,x,'r');

// the same count without the card list, for the page of sets: saved cards and ticks up to the printed total
function flQuick(sid,tot){const K=new Set(Object.keys(mvCopies(sid)));for(const k in prof.mv||{}){const [s,n]=k.split('|');if(s===sid&&prof.mv[k]>0)K.add(n)}
  const N=[...K],num=N.filter(k=>/^\d+$/.test(k));return num.length||!N.length?num.filter(k=>+k<=tot).length:Math.min(tot,N.length)}

/* ---------- the maths ---------- */
const FL_REV1=['ace spec rare','shiny rare','shiny ultra rare','radiant rare','trainer gallery rare holo'],FL_REV2=['illustration rare','special illustration rare'];
const flPlace=r=>FL_REV1.includes(r)?'a':FL_REV2.includes(r)?'b':'rare';
/* all = every card in the set, need = the ones he is missing (within the finish line he picked)
   → {p: chance of at least one new card or null, E: new cards in an average pack, odds: Map(card → chance per pack or null),
      full: every needed card has odds, rows: the working, counted: packs counted or 0} */
function flModel(sid,all,need){const O=NM_ODDS[sid],cnt={},m={},odds=new Map(),rows=[],place={a:0,b:0,rare:0};let none=1;
  all.forEach(x=>cnt[x.r]=(cnt[x.r]||0)+1);need.forEach(x=>m[x.r]=(m[x.r]||0)+1);const per={},fixed=nmFixed(sid,'common');
  for(const r of ['common','uncommon']){const f=nmFixed(sid,r),C=cnt[r]||0;if(!f||C<f)continue;per[r]=f/C;if(!m[r])continue;
    let q=1;for(let j=0;j<f;j++)q*=Math.max(0,C-m[r]-j)/(C-j);none*=q;rows.push({r,need:m[r],of:C,p:1-q,f})}
  if(O){let over=0;
    for(const k in O.r){const G=k.split('+'),C=G.reduce((s,g)=>s+(cnt[g]||0),0),need1=G.reduce((s,g)=>s+(m[g]||0),0),rate=O.r[k]/100,odd=G.some(g=>O.x?.includes(g)),pl=flPlace(G[0]);if(pl==='rare')over+=rate;
      if(!C)continue;if(!odd)G.forEach(g=>per[g]=rate/C);if(!need1)continue;
      const p=odd?(need1===C?rate:0):rate*need1/C;place[pl]+=p;if(p)rows.push({r:G[0],mix:G.length>1,need:need1,of:C,p})}
    if(fixed){const left=Math.max(0,1-over),R=cnt.rare||0,H=cnt['rare holo']||0;
      if(/^swsh/.test(sid)){const p=left*Math.min(R?(m.rare||0)/R:1,H?(m['rare holo']||0)/H:1);if(p){place.rare+=p;rows.push({r:'rare',mix:true,need:(m.rare||0)+(m['rare holo']||0),of:R+H,p})}}
      else if(R){per.rare=left/R;if(m.rare){const p=left*m.rare/R;place.rare+=p;rows.push({r:'rare',need:m.rare,of:R,p})}}}}
  for(const k in place)none*=1-Math.min(1,place[k]);
  let E=0;need.forEach(x=>{const p=per[x.r]??null;odds.set(x,p);E+=p||0});
  const full=need.every(x=>odds.get(x)!=null),know=need.length>0&&none<1&&(fixed>0||full);
  return {p:know?1-none:null,E,odds,full,rows:rows.sort((a,b)=>b.p-a.p),counted:O?.n||0}}
// cards sharing the same odds behave the same, so work with one line per different chance: [chance, how many, their £ added up]
function flBands(M,need){const B=new Map();need.forEach(x=>{const p=M.odds.get(x);if(!p)return;const b=B.get(p)||[p,0,0];b[1]++;b[2]+=(x.g||0)+FL.post;B.set(p,b)});return [...B.values()]}
const flAfter=(B,N)=>B.reduce((s,[p,n])=>s+n*(1-(1-p)**N),0);
// average number of packs until the last card turns up: the sum over k of P(not finished after k packs)
function flAllPacks(B){let s=0,st=1;for(let k=0;k<4e5;k+=st){const f=t=>1-B.reduce((q,[p,n])=>q*(1-(1-p)**t)**n,1),a=f(k),b=f(k+st);s+=st===1?a:st*(a+b)/2;if(a<1e-4)break;if(k>200)st=5;if(k>4000)st=50}return s}
// the new cards in the (N+1)th pack, at what they would cost one by one
const flWorth=(B,N)=>B.reduce((s,[p,,g])=>s+p*(1-p)**N*g,0);
function flTip(B){if(flWorth(B,0)<=FL.pack)return 0;let lo=0,hi=1;while(flWorth(B,hi)>FL.pack&&hi<1e5)hi*=2;while(hi-lo>1){const c=(lo+hi)>>1;flWorth(B,c)>FL.pack?lo=c:hi=c}return hi}

/* ---------- pieces ---------- */
const flNear=n=>{const q=n<20?1:n<200?5:n<2000?50:500;return Math.round(n/q)*q},flAbout=n=>nmN(flNear(n));
const flP=n=>n<10?nmN(n,1):nmN(Math.round(n));
const flMoney=g=>g<1?Math.round(g*100)+'p':g<20?'£'+g.toFixed(2):'£'+(g<1000?nmN(Math.round(g)):flAbout(g));
const FL_FLAG=`<svg class="fl-flag" viewBox="0 0 34 46" aria-hidden="true"><path d="M4 2v42" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M5 4h26v18H5z" fill="#fff"/><path d="M5 4h6.500v6H5zM18 4h6.500v6H18zM11.500 10H18v6h-6.500zM24.500 10H31v6h-6.500zM5 16h6.500v6H5zM18 16h6.500v6H18z" fill="#11151f"/></svg>`;
const flTrack=p=>`<span class="fl-tr" style="--p:${p}"><i></i><span class="fl-run"><span class="ball"></span></span>${FL_FLAG}</span>`;
const flRarSay=(r,mix)=>r==='common'?'Commons':r==='uncommon'?'Uncommons':r==='rare'?'Rares':nmRarSay(r)+(mix?' and similar':'')+' cards';

/* ---------- picking a set ---------- */
let flSets=null;
async function flAllSets(){if(flSets)return flSets;const m=new Date().toISOString().slice(0,7); // a new address each month, or sw.js would keep the first copy for ever
  const r=await fetch(`${FL_RAW}sets/en.json?m=${m}`);if(!r.ok)throw 0;return flSets=(await r.json()).filter(s=>s.printedTotal>=20&&mvCan(s.id)&&!/promo|trainer kit|energies|mcdonald|trick or trade|futsal/i.test(s.name)).map(s=>({id:s.id,name:s.name,series:s.series,date:s.releaseDate,tot:s.printedTotal})).sort((a,b)=>b.date.localeCompare(a.date))}
const flRow=(id,name,say,p)=>`<button class="fl-row" data-fl="${esc(id)}">${setPic(id,'symbol','fl-sy')||'<span class="fl-sy"></span>'}<span class="fl-rt"><b>${esc(name)}</b><small>${esc(say)}</small></span><span class="chev" aria-hidden="true">›</span>${p==null?'':flTrack(p)}</button>`;
function openFinish(){openSheet('Finish line',body=>{const S=albums().set.filter(a=>mvCan(a.setId)).map(a=>{const have=flQuick(a.setId,a.tot);return {...a,have,p:have/a.tot}}).sort((a,b)=>b.p-a.p);
  body.innerHTML=`<p class="sub">Pick a set. See how close you are and what your next pack might bring.</p>
   ${S.length?`<div class="fl-list">${S.map(a=>flRow(a.setId,a.name,a.p>=1?'Finished!':`${a.have} of ${a.tot} · ${a.tot-a.have} to go`,a.p)).join('')}</div>`:''}
   <div class="sec">${S.length?'Any other set':'Pick a set'}</div><input class="search" id="flQ" placeholder="Set name" aria-label="Find a set" autocomplete="off"><div class="fl-list" id="flOut"><p class="hint">Finding every set…</p></div>`;
  const out=body.querySelector('#flOut'),q=body.querySelector('#flQ'),mine=new Set(S.map(a=>a.setId));let more=12;
  const draw=()=>{const t=normName(q.value),L=flSets.filter(s=>!mine.has(s.id)&&(!t||normName(s.name+s.series).includes(t)));
    out.innerHTML=L.slice(0,more).map(s=>flRow(s.id,s.name,`${s.series} · ${s.date.slice(0,4)} · ${s.tot} cards`)).join('')+(L.length>more?'<button class="ghost" data-flmore>Show more sets</button>':'')||'<p class="hint">No other set has that name.</p>'};
  flAllSets().then(()=>{if(out.isConnected)draw()},()=>{if(out.isConnected)out.innerHTML='<p class="hint">I couldn\'t reach the card library just now. Check the internet and try again.</p>'});
  q.oninput=()=>{more=12;if(flSets)draw()};out.onclick=e=>{if(e.target.closest('[data-flmore]')){more+=24;draw()}}})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fl]');if(b)openFinishSet(b.dataset.fl,b.querySelector('b')?.textContent)});

/* ---------- one set ---------- */
let flSort='low',flN=10;
function openFinishSet(sid,name){name=flSets?.find(s=>s.id===sid)?.name||albums().set.find(a=>a.setId===sid)?.name||name||'Finish line';
  openSheet(name,body=>{body.innerHTML='<p class="sub">Checking every card in this set…</p><div class="loading"><span class="ball"></span></div>';
    Promise.all([flLoad(sid),nmLoad()]).then(([d])=>{if(body.isConnected&&NMS.size)flDraw(body,sid,d,name);else if(body.isConnected)throw 0}).catch(()=>{if(!body.isConnected)return;
      body.innerHTML='<p class="hint">I couldn\'t reach the card library just now. Check the internet and try again.</p><button class="ghost" id="flRetry">Try again</button>';body.querySelector('#flRetry').onclick=()=>refreshSheet()})})}

function flDraw(body,sid,d,name){let at=0,shown=60,run=0;const got=new Set();
  body.innerHTML=`<div class="fl-h">${setPic(sid,'logo','fl-logo',name)}<div class="fl-big"><b id="flC">0</b> <span id="flT"></span></div><div class="fl-say" id="flS"></div>${flTrack(0)}</div><div id="flSeg"></div><div id="flTick"></div><div id="flPack"></div><div id="flWhat"></div><div id="flBuy"></div><div id="flNeed"></div>`;
  const $f=s=>body.querySelector(s);
  // the ball rolls from where it was to where he is now; it turns once for every circumference it travels
  function roll(p,have){const tr=$f('.fl-h .fl-tr'),C=$f('#flC'),r=tr.querySelector('.ball'),from=at,c0=+C.textContent.replace(/\D/g,'')||0,id=++run,W=tr.clientWidth-60;at=p;
    play(RM?0:900,t=>{if(id!==run)return;const k=RM||t>=900?1:HAND(t/900),v=from+(p-from)*k;tr.style.setProperty('--p',v);r.style.transform=`rotate(${v*W/(Math.PI*30)*360}deg)`;C.textContent=nmN(Math.round(c0+(have-c0)*k))})}
  function calc(){const S=flSplit(sid,d.L),M=mvCopies(sid),scope=FL.all||!S.secret?d.L:S.main,need=scope.filter(x=>!flHas(sid,x,M));return {S,scope,need,have:scope.length-need.length,mod:flModel(sid,d.L,need)}}
  let c=calc();
  function head(){const n=c.need.length;$f('#flT').textContent=`of ${nmN(c.scope.length)} cards`;$f('#flS').textContent=n?`${nmN(n)} to go`:'You crossed the finish line!';$f('.fl-h').classList.toggle('won',!n);roll(c.have/c.scope.length,c.have);
    $f('#flSeg').innerHTML=c.S.secret?`<div class="fl-seg" role="group" aria-label="Where is the finish line?"><button data-flall="0" aria-pressed="${!FL.all}">Main set<small>${c.S.main.length} cards</small></button><button data-flall="1" aria-pressed="${FL.all}">With secret cards<small>${d.L.length} cards</small></button></div>`:'';
    const T=c.need.filter(x=>!x.m).length;$f('#flTick').innerHTML=T?`<button class="fl-tk" data-flt><b>Got any Trainer or Energy cards?</b><span>${T} ${T===1?'is':'are'} not ticked. Tick yours so these numbers are right.</span></button>`:''}
  function pack(){const m=c.mod,el=$f('#flPack');if(!c.need.length){el.innerHTML='';return}
    if(m.p==null){el.innerHTML=`<section class="fl-s"><h3>Your next pack</h3><p>${nmFixed(sid,'common')?'Everything you still need is rarer than an uncommon, and nobody has published a big enough count of opened packs for this set.':'Nobody has published a count of opened packs for this set, so I can\'t work out your chance.'} I won't make a number up.</p></section>`;return}
    const ten=Math.round(m.p*10),miss=!m.counted||c.need.some(x=>m.odds.get(x)==null);
    el.innerHTML=`<section class="fl-s"><h3>Your next pack</h3><div class="fl-pct"><b>${m.p>.995?'Over 99%':m.p<.01?'Under 1%':nmPct(m.p)}</b><span>chance it has a card you need</span></div>
      <div class="fl-ten" role="img" aria-label="About ${ten} packs in every 10">${Array.from({length:10},(_,i)=>`<i class="${i<ten?'on':''}"></i>`).join('')}</div><p>${ten>=10?'Nearly every pack has something new for you.':ten<1?'Fewer than 1 pack in 10 has something new for you.':`About ${ten} pack${ten===1?'':'s'} in every 10 ${ten===1?'has':'have'} something new for you.`}${m.full?` On average you'd get ${flP(m.E)} new card${flP(m.E)==='1'?'':'s'} a pack.`:''}</p>
      <details class="fl-w"><summary>Show me the maths</summary>${m.rows.map(r=>`<div><span><b>${esc(flRarSay(r.r,r.mix))}</b><small>You need ${r.need} of ${r.of}${r.f?` · ${r.f} in every pack`:''}</small></span><em>${nmPct(r.p)}</em></div>`).join('')}
       <p>Each line is the chance of a new one in a single pack. ${m.counted?`The rarer ones come from about ${nmN(m.counted)} real packs that were opened and counted.`:''}${miss?' Some of the cards you need have no published count, so they are left out.':''} The reverse holo isn't counted, so your real chance is a bit better.</p></details></section>`}
  function what(){const el=$f('#flWhat'),m=c.mod;if(!c.need.length||!m.full){el.innerHTML='';return}const B=flBands(m,c.need),tot=c.scope.length,MX=100,y=N=>(c.have+flAfter(B,N))/tot;
    // the curve is drawn from 0 to 100 packs across and 0 to every card up
    const pts=Array.from({length:51},(_,i)=>`${i*6},${(120-y(i*2)*112).toFixed(1)}`);
    el.innerHTML=`<section class="fl-s"><h3>What if you opened more?</h3><div class="fl-cv"><svg viewBox="0 0 300 122" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8H300" class="fin"/><path d="M0 122L${pts.join('L')}L300 122z" class="ar"/><path d="M${pts.join('L')}" class="ln"/></svg><span class="fl-dot"></span><small>Every card</small></div>
      <input type="range" class="nm-sl" id="flR" min="0" max="${MX}" value="${flN}" aria-label="Number of packs"><p class="fl-wh" id="flW" aria-live="polite"></p></section>`;
    const R=$f('#flR'),dot=$f('.fl-dot'),upd=()=>{flN=+R.value;const v=y(flN),h=c.have+flAfter(B,flN);R.style.setProperty('--p',flN/MX);dot.style.left=flN/MX*100+'%';dot.style.top=(120-v*112)/122*100+'%';
      $f('#flW').innerHTML=flN?`<b>${flN} pack${flN===1?'':'s'}</b> would take you to about <b>${nmN(Math.round(h))} of ${tot}</b>${showGBP()?`, for about ${flMoney(flN*FL.pack)}`:''}.`:'Slide to open some packs.'};R.oninput=upd;upd()}
  function buy(){const el=$f('#flBuy'),m=c.mod;if(!c.need.length||!showGBP()){el.innerHTML='';return}
    const np=c.need.filter(x=>x.g==null).length,est=c.need.filter(x=>x.e&&x.g!=null).length,one=c.need.reduce((s,x)=>s+(x.g||0)+FL.post,0);let h='';
    if(m.full){const B=flBands(m,c.need),w=flWorth(B,0),tip=flTip(B),near=flNear(flAllPacks(B)),mx=Math.max(w,FL.pack);
      h=`<p class="fl-ans"><b>${tip?`After about ${flAbout(tip)} more pack${tip===1?'':'s'}`:'Right now'}</b>${tip?'Until then packs are the better buy. After that, single cards are cheaper.':'To finish this set, single cards are already cheaper than packs. Packs are for the fun of the surprise!'}</p>
       <div class="fl-bars"><div><span>One pack costs</span><i style="--p:${FL.pack/mx}"></i><b>${flMoney(FL.pack)}</b></div><div class="v"><span>New cards in it, bought one by one</span><i style="--p:${w/mx}"></i><b>${flMoney(w)}</b></div></div>
       <div class="fl-two"><div><small>Finish with only packs</small><b>about £${nmN(Math.round(near*FL.pack))}</b><span>${nmN(near)} pack${near===1?'':'s'}</span></div><div><small>Finish with only single cards</small><b>about ${flMoney(one)}</b><span>${nmN(c.need.length)} card${c.need.length===1?'':'s'}</span></div></div>`}
    else h=`<p>I can't say when single cards beat packs here, because some of the cards you need have no published pack count. Buying all ${nmN(c.need.length)} one by one would be about <b>${flMoney(one)}</b>.</p>`;
    el.innerHTML=`<section class="fl-s"><h3>When do single cards beat packs?</h3>${h}
      <div class="fl-set">${[['pack','A pack costs',.5,1,30],['post','Posting for each single card',.1,0,5]].filter(q=>m.full||q[0]==='post').map(([k,l,st,lo,hi])=>`<div><span>${l}</span><button data-flst="${k}" data-d="${-st}" data-lo="${lo}" data-hi="${hi}" aria-label="${l}: less">−</button><b>${flMoney(FL[k])}</b><button data-flst="${k}" data-d="${st}" data-lo="${lo}" data-hi="${hi}" aria-label="${l}: more">+</button></div>`).join('')}</div>
      <p class="hint">Change these to match your shop. Card prices are a rough guide for cards in great condition.${est?` ${est} ${est===1?'has':'have'} no shop price yet, so I used an estimate.`:''}${np?` ${np} ${np===1?'has':'have'} no price at all and ${np===1?'is':'are'} not in the total.`:''} Spares you could swap aren't counted.</p></section>`}
  const FL_SORT=[['low','Cheapest'],['high','Dearest'],['no','By number'],['tr','Trainer and Energy']];
  function list(){const el=$f('#flNeed');if(!c.need.length&&!got.size){el.innerHTML='';return}const V=showGBP(),opts=FL_SORT.filter(([k])=>V||k==='no'||k==='tr');if(!opts.some(o=>o[0]===flSort))flSort='no';
    // cards ticked just now stay in the list, so a wrong tap can be undone
    let L=c.scope.filter(x=>c.need.includes(x)||got.has(x));if(flSort==='tr')L=L.filter(x=>!x.m);if(flSort==='low')L=[...L].sort((a,b)=>(a.g??1e9)-(b.g??1e9));if(flSort==='high')L=[...L].sort((a,b)=>(b.g??-1)-(a.g??-1));
    el.innerHTML=`<div class="sec">Cards you need</div><div class="filters fl-f">${opts.map(([k,l])=>`<button class="chip" data-flo="${k}" aria-pressed="${flSort===k}">${l}</button>`).join('')}</div>
     <div class="fl-cards">${L.slice(0,shown).map(x=>{const p=c.mod.odds.get(x)??flModel(sid,d.L,[x]).odds.get(x),on=!x.m&&got.has(x);return `<div class="fl-c" data-k="${esc(x.k)}"><button class="fl-im" data-flz="${esc(x.b||x.i)}" aria-label="See ${esc(x.n)} bigger"><img src="${esc(x.i)}" alt="" loading="lazy" decoding="async"></button><b>${esc(x.n)}</b><small>Number ${esc(x.k)}</small>${p?`<small>1 in ${nmIn(p*100)} packs</small>`:''}${V&&x.g!=null?`<em>${flMoney(x.g)}${x.e?' <i>estimate</i>':''}</em>`:''}${x.m?'':`<button class="fl-got ${on?'on':''}" data-flg aria-pressed="${on}">${on?'Got it':'I have it'}</button>`}</div>`}).join('')||'<p class="hint">None left to find here.</p>'}</div>${L.length>shown?'<button class="ghost" data-flm>Show more cards</button>':''}`}
  function draw(ls=true){head();pack();what();buy();if(ls)list()}
  draw();
  body.onclick=e=>{const t=s=>e.target.closest(s);let b;
    if(b=t('[data-flall]')){const v=b.dataset.flall==='1';if(v===FL.all)return;FL.all=v;flSave();shown=60;c=calc();sfx?.('tap');draw()}
    else if(b=t('[data-flst]')){const k=b.dataset.flst;FL[k]=Math.round(Math.min(+b.dataset.hi,Math.max(+b.dataset.lo,FL[k]+ +b.dataset.d))*100)/100;flSave();sfx?.('tap');const sel=`[data-flst="${k}"][data-d="${b.dataset.d}"]`;buy();what();body.querySelector(sel)?.focus({preventScroll:true})}
    else if(b=t('[data-flo]')){flSort=b.dataset.flo;shown=60;sfx?.('tap');list()}
    else if(t('[data-flt]')){flSort='tr';shown=60;list();$f('#flNeed').scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}
    else if(t('[data-flm]')){shown+=60;list()}
    else if(b=t('[data-flz]')){if(b.dataset.flz)vaultZoom(b.dataset.flz)}
    else if(b=t('[data-flg]')){const x=d.L.find(x=>x.k===b.closest('.fl-c').dataset.k),on=flHas(sid,x,{});
      if(on)['n','r'].forEach(v=>{if(mvTick(sid,x,v))mvToggle(sid,x,v)});else mvToggle(sid,x,'n');got.add(x);
      b.classList.toggle('on',!on);b.setAttribute('aria-pressed',!on);b.textContent=on?'I have it':'Got it';c=calc();draw(false)}}}

/* ---------- ways in: the set's album page and the Trainer page ---------- */
const flDoor=a=>mvCan(a.setId)?`<button class="mv-door fl-door" data-fl="${esc(a.setId)}"><span class="mv-cr" aria-hidden="true">${FL_FLAG}</span><span class="mv-dt"><b>Finish line</b><small>What will it take to finish this set?</small></span><span class="chev" aria-hidden="true">›</span></button>`:''; // drawn by openAlbum (features.js)
const _tbFl=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-finish'))g.insertAdjacentHTML('beforeend','<button class="pcard pc-finish" data-fn="openFinish"><b>Finish line</b><span>How close is each set?</span></button>');_tbFl()};
