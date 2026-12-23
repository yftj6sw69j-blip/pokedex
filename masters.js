/* masters.js: master sets. Every card in a set, in every version it comes in: normal or holo, plus reverse holo.
   WHAT HE HAS is read from the cards already saved, nothing is moved or rewritten: a copy tagged "Reverse holo" fills the
   reverse space, any other copy fills the normal (or holo) one. Trainer and Energy cards can't live in the Pokédex, so
   they are ticks in prof.mv: { 'set|number|n or r': time }, minus time = taken off (newest wins when phones sync).
   WHICH VERSIONS EXIST comes from TCGdex, one set at a time, kept 14 days in the browser's cache storage. It has no
   reverse holos (or no holos) for a lot of sets before 2023, so versets.txt holds those, made from the Pokémon TCG API's
   price list: set|holo numbers|reverse numbers. Only what comes in packs counts: stamped, jumbo and blister-only foils don't.
   Motion (MeFit): a new tick stamps in on SNAP, bars fill on LIFT, the card he picks lifts out of its space and into the
   ball, nothing fades. BATTERY: nothing here loops. */

const MV_URL='https://pokedex.local/masterset/',MV_KEEP=12096e5,mvMem=new Map();
const MV_L={n:'Normal',h:'Holo',r:'Reverse'},MV_WHAT={n:'No shine at all',h:'The picture (or the whole card) shines',r:'Everything shines except the picture'};
// these two are numbered differently by the two libraries, so his cards can't be matched to them
const MV_NOT=['cel25c','me55c'];
const mvCan=sid=>!!sid&&!sid.startsWith('tdx-')&&!MV_NOT.includes(sid);
// our set id back to TCGdex's (the opposite of cardSet in app.js)
const MV_INV=Object.fromEntries(Object.entries(TDX_SET).map(([a,b])=>[b,a]));
const mvTdx=s=>MV_INV[s]||(/^(sv|me)\d+(pt5)?$/.test(s)?s.replace(/^(sv|me)(\d+)(pt5)?$/,(m,a,b,c)=>a+b.padStart(2,'0')+(c?'.5':'')):s.replace(/^swsh12pt5$/,'swsh12.5').replace(/^(sm3|sm7|swsh3|swsh4)5$/,'$1.5'));

/* ---------- which versions exist ---------- */
let mvOldP=null;
function mvOld(){return mvOldP=mvOldP||fetch('versets.txt?v=1').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{const o={},un=s=>{const S=new Set();(s||'').split(',').filter(Boolean).forEach(x=>{const m=/^(\d+)-(\d+)$/.exec(x);if(m)for(let i=+m[1];i<=+m[2];i++)S.add(String(i));else S.add(x)});return S};
  t.trim().split('\n').forEach(l=>{const [s,h,r]=l.split('|');o[s]={h:un(h),r:un(r)}});return o}).catch(e=>{mvOldP=null;throw e})}
// [first version, reverse?] from TCGdex's list, leaving out stamped, jumbo and blister-only prints
function mvSlots(c){const v=c.variants||{},P=(c.variants_detailed||[]).filter(d=>d&&d.type&&!(d.stamp&&d.stamp.length)&&(!d.size||d.size==='standard'));
  let n=P.some(d=>d.type==='normal'),h=P.some(d=>d.type==='holo'&&(!d.foil||!n)),r=P.some(d=>d.type==='reverse');
  if(!n&&!h&&!r){n=!!v.normal;h=!!v.holo&&!n;r=!!v.reverse}
  if(n&&h)/^(common|uncommon)/i.test(c.rarity||'')?h=false:n=false;
  return (h?'h':n||!r?'n':'')+(r?'r':'')}
// the Pokémon on a card when the library hasn't filled in its number yet (brand-new sets)
function mvMon(name){if(/nidoran/i.test(name))return [name.includes('♂')?32:29];const q=normName(name);let b=null;DEX.forEach(p=>{const k=normName(p.name);if(k&&q.includes(k)&&(!b||k.length>normName(b.name).length))b=p});return b?[b.no]:[]}
async function mvGet(sid){const t=mvTdx(sid),old=(await mvOld())[sid],L=[];let name='',total=0;
  for(let page=1;page<=5;page++){const query=`{cards(filters:{id:"${t}-"},pagination:{page:${page},count:100}){id localId name category rarity dexId image set{name cardCount{official}} variants{normal reverse holo} variants_detailed{type size stamp foil}}}`;
    let C=null;for(let a=0;a<3&&!C;a++){const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),15000);
      try{const r=await fetch(TDX+'graphql',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query}),signal:ctl.signal});C=(await r.json()).data?.cards||null}catch(e){}finally{clearTimeout(to)}if(!C)await new Promise(r=>setTimeout(r,600*(a+1)))}
    if(!C){if(L.length&&page>1&&L.length%100===0&&L.length>=total)break;throw new Error('library')}
    C.forEach(c=>{if(!c.id.startsWith(t+'-'))return;name=name||c.set?.name||'';total=total||c.set?.cardCount?.official||0;const num=cardNum(c.localId),mon=c.category==='Pokemon';
      let v=mvSlots(c);if(old)v=(old.h.has(num)?'h':'n')+(old.r.has(num)?'r':'');
      L.push({k:num,l:c.localId,n:c.name,m:mon?(c.dexId?.length?c.dexId:mvMon(c.name)).filter(byNo):0,i:c.image||'',r:c.rarity||'',v,...((c.variants_detailed||[]).some(d=>d.type==='reverse'&&d.foil)?{f:1}:{})})});
    if(C.length<100)break}
  if(!L.length)throw new Error('empty');
  L.sort((a,b)=>{const x=/^\d+$/.test(a.k),y=/^\d+$/.test(b.k);return x&&y?a.k-b.k:x?-1:y?1:a.k.localeCompare(b.k,'en',{numeric:true})});return {t:Date.now(),name,total,L}}
// memory first, then the copy on this device, then the library. An out-of-date copy is better than none when offline.
function mvLoad(sid){const had=mvMem.get(sid);if(had)return had.p;const o={d:null};o.p=(async()=>{const C=await spCache();let c=null;try{const r=C&&await C.match(MV_URL+sid);if(r)c=await r.json()}catch(e){}
    if(!c||Date.now()-c.t>MV_KEEP)try{const d=await mvGet(sid);c=d;try{C&&await C.put(MV_URL+sid,new Response(JSON.stringify(d),{headers:{'content-type':'application/json'}}))}catch(e){}}catch(e){if(!c)throw e}
    return o.d=c})();mvMem.set(sid,o);o.p.catch(()=>mvMem.delete(sid));return o.p}

/* ---------- what he has ---------- */
const mvRev=c=>(c.sp||[]).includes('reverse');
// his copies from one set, by card number. A tag-team card is saved under both Pokémon but is one card.
function mvCopies(sid){const M={},seen=new Map();for(const n in own)own[n].forEach(c=>{if(!c.setId||!c.number||cardSet(c.setId)!==sid)return;const u=c.id+'~'+(c.copy||0);const s=seen.get(u);if(s){if((c.also||[]).length)Object.assign(s,{c,no:+n});return}const e={c,no:+n},k=cardNum(c.number);seen.set(u,e);(M[k]=M[k]||[]).push(e)});return M}
const mvTick=(sid,x,v)=>((prof.mv||{})[`${sid}|${x.k}|${v==='r'?'r':'n'}`]||0)>0;
// the copies that fill one space. A version he tagged that this card isn't listed in still counts, in the space it has.
const mvIn=(x,v,M)=>(M[x.k]||[]).filter(({c})=>x.v.length<2||(mvRev(c)?'r':x.v[0])===v);
const mvHas=(sid,x,v,M)=>x.m?mvIn(x,v,M).length:mvTick(sid,x,v)?1:0;
function mvCount(sid,d,M=mvCopies(sid)){const o={have:0,tot:0,n:[0,0],h:[0,0],r:[0,0]};d.L.forEach(x=>[...x.v].forEach(v=>{const h=mvHas(sid,x,v,M)?1:0;o.tot++;o[v][1]++;o.have+=h;o[v][0]+=h}));o.p=o.tot?o.have/o.tot:0;mvDone(sid,o.tot>0&&o.have===o.tot);return o}
// finished sets are remembered for the trophies, and forgotten again if a card leaves
function mvDone(sid,yes){const D=prof.mvDone||{};if(!!D[sid]===yes)return;if(yes)D[sid]=today();else delete D[sid];prof.mvDone=D;save2()}
const mvWon=()=>Object.keys(prof.mvDone||{}).length;
ACH.push(['mset1','👑','Master collector','Finish a master set: every version of every card',()=>mvWon()>=1,1000,mvWon,1],['mset3','🏰','Grand master','Finish 3 master sets',()=>mvWon()>=3,1000,mvWon,3]);

// family sync: the newest tick or untick wins
function mvMerge(a,b){const o={...(a||{})};for(const k in b||{})if(!(k in o)||Math.abs(b[k])>Math.abs(o[k]))o[k]=b[k];return o}
{const _mi=mergeIn;mergeIn=function(d){const mine=prof.mv,theirs=d&&d.extra&&d.extra.prof&&d.extra.prof.mv;if(!theirs)return _mi(d);
  const all=mvMerge(mine,theirs);prof.mv=all;const r=_mi(d);if(prof.mv!==all){prof.mv=all;save20()}return r}}

/* ---------- pieces ---------- */
const mvBar=(o,c='')=>`<span class="mv-bar ${c}" style="--p:${o.have?Math.max(o.p,.015):0}"><i></i></span>`;
const mvImg=x=>x.i?x.i+'/low.webp':x.m&&x.m[0]?ART(x.m[0]):'';
const mvPill=(sid,x,v,M)=>{const n=mvHas(sid,x,v,M);return `<button class="mv-p v-${v} ${n?'on':''}" data-mvp="${v}" aria-pressed="${!!n}" aria-label="${esc(x.n)}, ${MV_L[v]}, ${n?'you have it':'still to find'}"><i></i>${MV_L[v]}${n>1?` <em>×${n}</em>`:''}</button>`};
const mvTile=(sid,x,M)=>{const got=[...x.v].filter(v=>mvHas(sid,x,v,M)).length;
  return `<div class="mv-t ${got===x.v.length?'all':got?'some':'none'}" data-k="${esc(x.k)}"><button class="mv-c" data-mvo aria-label="${esc(x.n)}, number ${esc(x.k)}, ${got} of ${x.v.length} versions"><span class="mv-im">${mvImg(x)?`<img src="${esc(mvImg(x))}" alt="" loading="lazy" decoding="async">`:''}</span><span class="mv-nm"><b>${esc(x.n)}</b><small>${esc(x.k)}</small></span></button><span class="mv-ps">${[...x.v].map(v=>mvPill(sid,x,v,M)).join('')}</span></div>`};
const mvFit=(sid,x,M,f)=>{const h=[...x.v].map(v=>!!mvHas(sid,x,v,M));return f==='need'?h.includes(false):f==='have'?h.includes(true):f==='almost'?h.includes(true)&&h.includes(false):true};
const MV_F=[['all','All'],['need','Still to find'],['almost','One version to go'],['have','I have']];
const mvName=(sid,d)=>{for(const n in own){const c=own[n].find(c=>c.setId===sid);if(c)return c.set}return d.name||'Master set'};

/* ---------- the way in: a row on the set's album page ---------- */
function mvDoor(a){if(!mvCan(a.setId))return '';setTimeout(()=>mvDoorFill(a.setId),30);
  return `<button class="mv-door" data-mv="${esc(a.setId)}"><span class="mv-cr" aria-hidden="true">👑</span><span class="mv-dt"><b>Master set</b><small>Every card in normal, holo and reverse</small>${mvBar({have:0})}</span><span class="chev" aria-hidden="true">›</span></button>`}
async function mvDoorFill(sid){let d;try{d=await mvLoad(sid)}catch(e){return}const o=mvCount(sid,d);
  document.querySelectorAll(`.mv-door[data-mv="${sid}"]`).forEach(b=>{b.classList.toggle('won',o.p>=1);b.querySelector('small').textContent=o.p>=1?`Complete! All ${o.tot} versions`:`${o.have} of ${o.tot} versions`;b.querySelector('.mv-bar').style.setProperty('--p',o.have?Math.max(o.p,.015):0)})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-mv]');if(b)openMaster(b.dataset.mv)});

/* ---------- every set he has started ---------- */
function openMasters(){openSheet('Master sets',body=>{const S=albums().set.filter(a=>mvCan(a.setId));
  body.innerHTML=`<p class="sub">A master set is every card in a set, in every version: normal, holo and reverse holo. Only the biggest collectors finish one!</p>
   ${S.length?`<div class="mv-list">${S.map(a=>mvDoor(a).replace('👑',setPic(a.setId,'symbol','mv-sy')||'👑').replace('<b>Master set</b>',`<b>${esc(a.name)}</b>`).replace('Every card in normal, holo and reverse','Counting…')).join('')}</div>`:'<p class="hint">Add a card first. Its set shows up here.</p>'}`;
  mvLoadAll(S,body)})}
// three at a time, and it stops when he leaves the page
function mvLoadAll(S,body){let i=0;const run=async()=>{while(i<S.length&&body.isConnected){const a=S[i++];try{await mvLoad(a.setId)}catch(e){const s=body.querySelector(`[data-mv="${a.setId}"] small`);if(s)s.textContent='Tap to look it up'}}};run();run();run()}

/* ---------- one master set ---------- */
let mvF='all',mvQ='';
function openMaster(sid,keep){if(!keep){mvF='all';mvQ=''}const had=mvMem.get(sid)?.d;openSheet(had?mvName(sid,had):'Master set',body=>{const d=mvMem.get(sid)?.d;
  if(d){mvDraw(body,sid,d);return}
  body.innerHTML='<p class="sub">Looking up every card in this set…</p><div class="loading"><span class="ball"></span></div>';
  mvLoad(sid).then(d=>{if(!body.isConnected)return;$('#sheet .sh-title').textContent=mvName(sid,d);mvDraw(body,sid,d)},
    ()=>{if(!body.isConnected)return;body.innerHTML='<p class="hint">I couldn\'t reach the card library just now. Check the internet and try again.</p><button class="ghost" id="mvRetry">Try again</button>';body.querySelector('#mvRetry').onclick=()=>refreshSheet()})})}
function mvHead(sid,d,M){const o=mvCount(sid,d,M);
  return `<div class="mv-h ${o.p>=1?'won':''}">${setPic(sid,'logo','mv-logo',d.name)}<div class="mask"><span class="mv-big"><b>${o.have}</b> of ${o.tot}</span></div><div class="mv-say">${o.p>=1?'👑 Master set complete!':o.have?`${o.tot-o.have} version${o.tot-o.have===1?'':'s'} still to find`:'Find your first one!'}</div>${mvBar(o,'big')}
   <div class="mv-3">${['n','h','r'].filter(v=>o[v][1]).map(v=>`<span class="v-${v}"><i></i><b>${o[v][0]}<small>/${o[v][1]}</small></b>${MV_L[v]}</span>`).join('')}</div></div>`}
function mvGrid(sid,d,M){const q=normName(mvQ),L=d.L.filter(x=>mvFit(sid,x,M,mvF)&&(!q||normName(x.n).includes(q)||x.k.toLowerCase()===cardNum(mvQ).toLowerCase()));if(!L.length)return `<p class="hint">${mvF==='need'&&!q?'Nothing left to find. You did it!':mvF==='have'&&!q?'No cards from this set yet.':'No cards match.'}</p>`;
  let h='';for(let i=0;i<L.length;i+=30)h+=`<div class="mv-g">${L.slice(i,i+30).map(x=>mvTile(sid,x,M)).join('')}</div>`;return h}
function mvDraw(body,sid,d){const M=mvCopies(sid),by=k=>d.L.find(x=>x.k===k);
  body.innerHTML=`<div id="mvH">${mvHead(sid,d,M)}</div>
   <details class="mv-key"><summary>Which version is my card?</summary>${['n','h','r'].map(v=>`<p class="v-${v}"><i></i><span><b>${MV_L[v]}</b>${MV_WHAT[v]}</span></p>`).join('')}<small>Tilt the card under a light to check.${d.L.some(x=>x.f)?' In this set some reverse cards have a Poké Ball or other pattern. Any of them fills the reverse space.':''} Trainer and Energy cards count too: just tap them.</small></details>
   <div class="filters mv-f">${MV_F.map(([k,l])=>`<button class="chip" data-mvf="${k}" aria-pressed="${mvF===k}">${l}</button>`).join('')}</div>
   <input class="search mv-q" id="mvQ" placeholder="Name or number" aria-label="Find a card in this set" autocomplete="off" value="${esc(mvQ)}"><div id="mvG">${mvGrid(sid,d,M)}</div>`;
  const G=body.querySelector('#mvG');riseIn(body.querySelector('#mvH'));let qt=0;
  body.querySelector('#mvQ').oninput=e=>{mvQ=e.target.value;clearTimeout(qt);qt=setTimeout(()=>{G.innerHTML=mvGrid(sid,d,mvCopies(sid))},180)};
  body.onclick=e=>{const f=e.target.closest('[data-mvf]');if(f){mvF=f.dataset.mvf;body.querySelectorAll('[data-mvf]').forEach(b=>b.setAttribute('aria-pressed',b===f));G.innerHTML=mvGrid(sid,d,mvCopies(sid));sfx?.('tap');return}
    const t=e.target.closest('.mv-t');if(!t)return;const x=by(t.dataset.k),p=e.target.closest('[data-mvp]');
    // Trainer and Energy cards are a straight tick; Pokémon cards open their own page
    if(!x.m&&p){mvToggle(sid,x,p.dataset.mvp);const M2=mvCopies(sid),nu=document.createElement('div');nu.innerHTML=mvTile(sid,x,M2);t.replaceWith(nu.firstElementChild);
      const b=G.querySelector(`[data-k="${CSS.escape(x.k)}"] [data-mvp="${p.dataset.mvp}"]`);if(b.classList.contains('on'))b.classList.add('pop');body.querySelector('#mvH').innerHTML=mvHead(sid,d,M2);riseIn(body.querySelector('#mvH'));return}
    if(e.target.closest('[data-mvo],[data-mvp]'))mvCard(sid,x.k)}}
function mvToggle(sid,x,v){const k=`${sid}|${x.k}|${v==='r'?'r':'n'}`,on=!mvTick(sid,x,v);prof.mv={...(prof.mv||{}),[k]:on?Date.now():-Date.now()};save2();sfx?.(on?'pop':'tap');buzz?.(on?12:6)}

/* ---------- one card: which versions he has, and adding one ---------- */
function mvCard(sid,k){openSheet('Which versions?',body=>{const d=mvMem.get(sid)?.d,x=d&&d.L.find(x=>x.k===k);if(!x)return;const M=mvCopies(sid),two=x.v.length>1;
  const row=v=>{const n=mvHas(sid,x,v,M),other=[...x.v].find(o=>o!==v),spare=x.m&&two&&!n&&mvIn(x,other,M).length;
    return `<div class="mv-row v-${v} ${n?'on':''}"><i></i><span><b>${MV_L[v]}</b><small>${n?`You have ${n>1?n+' of these':'this one'}`:MV_WHAT[v]}</small></span>
     ${x.m?(x.m.length?`<button class="${n?'ghost':'photo-btn'}" data-mva="${v}">${n?'Add another':'I\'ve got it!'}</button>`:''):`<button class="${n?'ghost':'photo-btn'}" data-mvx="${v}">${n?'Take off':'I\'ve got it!'}</button>`}
     ${spare?`<button class="mv-sw" data-mvs="${v}">Is the ${MV_L[other].toLowerCase()} one I added really this one? Change it</button>`:''}</div>`};
  body.innerHTML=`<div class="mv-one"><span class="mv-im big">${x.i?`<img src="${esc(x.i)}/high.webp" alt="${esc(x.n)}">`:mvImg(x)?`<img src="${esc(mvImg(x))}" alt="">`:''}</span><div class="mask"><span class="mv-on">${esc(x.n)}</span></div><p class="muted">${esc(mvName(sid,d))} · ${esc(x.k)}${d.total?'/'+d.total:''}${x.r&&x.r!=='None'?' · '+esc(x.r):''}</p></div>
   <div class="mv-rows">${[...x.v].map(row).join('')}</div>${x.m&&two?'<p class="hint">Cards you add count as '+MV_L[x.v[0]].toLowerCase()+' until you say they\'re reverse holo.</p>':''}`;
  body.onclick=e=>{const a=e.target.closest('[data-mva]'),t=e.target.closest('[data-mvx]'),s=e.target.closest('[data-mvs]');
    if(t){mvToggle(sid,x,t.dataset.mvx);refreshSheet();return}
    if(s){const v=s.dataset.mvs,o=[...x.v].find(q=>q!==v),hit=mvIn(x,o,mvCopies(sid))[0];if(hit)mvRetag(hit,v==='r');refreshSheet();return}
    if(a&&!a.disabled){a.disabled=true;mvAdd(sid,d,x,a.dataset.mva,body.querySelector('.mv-one img'),a)}}})}
// the same tag as "Reverse holo" on the back of the card, put on one exact copy
function mvRetag({c,no},rev){const lb=lvOf(xpOf(albums()));spWrite(c,rev?[...new Set([...spOf(c),'reverse'])]:spOf(c).filter(k=>k!=='reverse'));
  refreshTile(no);sfx?.('pop');toast(rev?'Changed to reverse holo':'Reverse holo taken off');const la=lvOf(xpOf(albums()));if(la<lb)spHi=Math.max(spHi,lb);if(la>lb&&la>spHi)setTimeout(()=>celebrateAfter(lb,la),300)}

/* ---------- adding: the same catch as everywhere else, then back here ---------- */
// the card as the collection saves it: a copy of the one he has, or the card library's, or TCGdex's if that is down
async function mvEntry(sid,d,x,v){const had=(mvCopies(sid)[x.k]||[])[0];let e;
  if(had){const {copy,tags,photo,spAt,wasNew,sp,spSet,...rest}=had.c;const no=had.no;e={...rest,no,sp:(sp||[]).filter(k=>k!=='reverse'&&k!=='first'),spSet:1,date:new Date().toISOString()}}
  else{let c=null;try{c=await Promise.race([tcg(`id:"${sid}-${x.k}"`,2).then(L=>L[0]),new Promise(r=>setTimeout(r,7000))])}catch(err){}
    if(c)e=toEntry(c);else{const t=mvTdx(sid),im=x.i?[x.i+'/low.webp',x.i+'/high.webp']:['',''];e={id:`tdx-en-${t}-${x.l}`,name:x.n,no:x.m[0],also:x.m.slice(1),number:x.l,set:d.name,setId:'tdx-en-'+t,total:d.total,rarity:x.r,tier:tierOf(x.r),img:im[0],imgL:im[1],date:new Date().toISOString()}}}
  const n=nextCopy(e.no,e.id);if(n)e.copy=n;if(v==='r'&&x.v.length>1){e.sp=[...new Set([...(e.spSet?e.sp:autoSp(e)),'reverse'])];e.spSet=1}
  e._dupOk=true;return e}
let mvBack=null;
async function mvAdd(sid,d,x,v,img,btn){btn.textContent='One moment…';const card=await mvEntry(sid,d,x,v);if(!btn.isConnected)return;
  if(busy||catching){btn.disabled=false;btn.textContent='I\'ve got it!';return}
  // the picture stays where it is while the page slides away, then lifts off into the catch
  const r=img&&img.getBoundingClientRect(),src=document.createElement('img');src.className='mv-fly';if(img)src.src=img.currentSrc||img.src;
  src.style.cssText=r?`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`:`left:${innerWidth/2-60}px;top:${innerHeight*.3}px;width:120px;height:168px`;document.body.appendChild(src);
  await closeSheet(true);mvBack={sid,src};catchCard(src,card);if(!catching)mvHome(true)}
// home again to the master set page, where the new tick is waiting
function mvHome(show){const b=mvBack;mvBack=null;if(!b)return;b.src.remove();if(show)openMaster(b.sid,true)}
afterCatch=(function(prev){return async function(p,card,lb,la){const mine=mvBack,r=await prev(p,card,lb,la);if(!mine)return r;if(!r)celebrateAfter(lb,la);mvHome(true);return true}})(afterCatch);
nope.addEventListener('click',()=>{if(!mvBack)return;let n=0;const t=setInterval(()=>{if((!catching&&!busy)||n++>40){clearInterval(t);mvHome(true)}},60)});
// Undo while he is looking at the page takes the tick off again
document.addEventListener('click',e=>{if(e.target.closest('#undoBtn')&&$('#mvH'))setTimeout(refreshSheet,30)});
