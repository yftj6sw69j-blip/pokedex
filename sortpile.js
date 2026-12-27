/* sortpile.js: the sorting pile. Real cards that still have to go into the real binder, always in binder order.
   1 THE PILE     one line per card (not per Pokémon). Cards only join when he scans them here or taps "+ Sorting pile".
   2 THE SCANNER  Card Lens with a different ending: it reads the card, shows its rarity and price, puts it in the pile and
                  says which two cards to slide it between, so the pile in his hand is in order too.
   3 THE PAGE     binder by binder, page by page. "All in" when a page is done.
   JOURNEY (MeFit motion rules: one object, no fades): the card drops into its gap between its neighbours → on the page the
   same picture flies on an arc into its pocket on the little page → the row closes up behind it.
   Saved on this device only, like the binder's settings. */

const FP_KEY='pokedex.sort.v1',FP_TITLE='Sorting pile';
/* cards: {id, n (Pokédex number), q copies, h 1 = scanned, so it is in the pile in his hand, e the card itself while it isn't in the Pokédex}
   done:  the ones just put in, newest first. old: numbers cleared from the old list, until he says they can go */
let FP={v:0,cards:[],done:[],old:[]};
{const ok=x=>x&&typeof x.id==='string'&&x.n>=1&&x.n<=1025,fix=x=>({...x,id:WRONG_CARDS[x.id]?.id||x.id,q:Math.max(1,x.q|0)});
  try{const s=JSON.parse(localStorage.getItem(FP_KEY)||'{}');FP={v:s.v||0,cards:(s.cards||[]).filter(ok).map(fix),done:(s.done||[]).filter(ok).map(fix),old:s.old||[]}}catch(e){}}
let _fpN=null; // copies waiting, by Pokédex number
function fpSave(){_fpN=null;bStamp++;try{localStorage.setItem(FP_KEY,JSON.stringify(FP));}catch(e){toast('Storage is full. Save a backup, then use fewer photos.');return false}fpBadge();return true}
const fpOwned=()=>{const M=new Map();for(const n in own)for(const c of own[n])if(!M.has(c.id))M.set(c.id,c);return M};
// a Pokémon from the old list with no card in the Pokédex has the id "dex-906"
const fpCard=(x,M)=>M.get(x.id)||x.e||(x.id==='dex-'+x.n?{id:x.id,no:x.n,name:byNo(x.n)?.name||'',img:ART(x.n),none:1}:null);
// the pile in binder order. A card taken out of the Pokédex leaves the pile by itself
function fpRows(){if(!BLOC.length)bLayout();const M=fpOwned();return FP.cards.map(x=>({x,c:fpCard(x,M),w:bWhere(x.n),got:M.has(x.id)})).filter(r=>r.c).sort((a,b)=>a.w.g-b.w.g||a.w.slot-b.w.slot||(a.x.id<b.x.id?-1:1))}
const fpCount=()=>fpRows().reduce((s,r)=>s+r.x.q,0);
const fpHas=n=>fpRows().some(r=>r.x.n===n);
// every copy of this Pokémon he has is still in the pile, so its pocket is really empty
function fpWaiting(n){if(!_fpN){_fpN={};FP.cards.forEach(x=>{if(!x.e)_fpN[x.n]=(_fpN[x.n]||0)+x.q})}return (_fpN[n]||0)>=(own[n]||[]).length&&has(n)}
function fpAdd(c,o={}){const have=FP.cards.find(x=>x.id===c.id);if(have){if(o.h)have.h=1;else have.q=Math.max(have.q,(own[have.n]||[]).filter(y=>y.id===c.id).length);fpSave();return have}
  const x={id:c.id,n:c.no,q:1};if(o.h)x.h=1;if(!ownedCard(c.id))x.e={...c};FP.cards=FP.cards.filter(y=>y.id!=='dex-'+c.no);FP.cards.push(x);FP.done=FP.done.filter(y=>y.id!==c.id||y.e);fpSave();return x}

/* ---------- once: from the old list ----------
   Matt, 2026-12-27: binder 1 is up to date, so its list is emptied; nothing is in binder 2 yet, so every card he has for it
   goes in the pile. Anyone with a single binder, and friends, keep exactly what was on their list. */
(function(){if(FP.v)return;bLayout();const pend=BD.pile.filter(x=>!x.done).map(x=>x.n),put=(n,L)=>{const Q=new Map();L.forEach(c=>Q.set(c.id,(Q.get(c.id)||0)+1));Q.forEach((q,id)=>{if(!FP.cards.some(x=>x.id===id))FP.cards.push({id,n,q})});if(!L.length)FP.cards.push({id:'dex-'+n,n,q:1})};
  if(bBinders()>1&&!window.FRIEND){for(let n=1;n<=1025;n++)if(bWhere(n).b>1&&(has(n)||pend.includes(n)))put(n,own[n]||[]);FP.old=pend.filter(n=>bWhere(n).b===1)}
  else pend.forEach(n=>put(n,(own[n]||[]).slice(-1)));
  FP.v=1;if(fpSave()){BD.pile=[];bSave()}else FP.v=0})();
function fpOldBack(){FP.old.forEach(n=>{const L=own[n]||[],c=L[L.length-1];if(c)fpAdd(c);else if(!FP.cards.some(x=>x.n===n))FP.cards.push({id:'dex-'+n,n,q:1})});FP.old=[];fpSave();refreshSheet()}
function fpOldBye(){FP.old=[];fpSave();refreshSheet()}

/* ---------- what is it worth: the same figure as everywhere else ---------- */
function fpVal(c){if(c.none)return {g:null};let {g,est}=cardGBP(c.id,c);if(g==null){g=estOf(c.rarity,c.setId);est=true}return {g,est}}
const fpMoney=c=>{const {g,est}=fpVal(c);return g==null?'':(showGBP()?`about ${fmtGBP(g)}`:'🪙'.repeat(coinsOf(g)))+(est?' <i>estimate</i>':'')};
const fpS=n=>n===1?'':'s';

/* ---------- 2 · the scanner ---------- */
function openSortScan(){if(!navigator.mediaDevices?.getUserMedia){toast('There is no camera here');return}LN.sort=true;LN.fpLast=null;LN.fpHit=0;openLens();
  setTimeout(()=>{const t=$('#scanner .sc-tip');if(t&&LN.sort)t.textContent='Show me one card after another. Each one goes in your sorting pile.'},90)}
const _lsFP=lnShow;lnShow=function(c,same){const pn=$('#scanner .ln-panel'),again=same&&pn&&!pn.hidden&&pn.dataset.id===c.id,r=_lsFP(c,same);if(LN.sort&&pn&&!again)fpPanel(c,pn);else if(!LN.sort)pn?.classList.remove('fp-on');return r};
function fpPanel(c,pn){pn.classList.add('fp-on');const B=pn.querySelector('.ln-btns');if(!B)return;pn.querySelector('.ln-val')?.insertAdjacentHTML('beforebegin',rlChip(c.rarity||'Promo'));
  if(ocIs(c)){LN.fpLast=null;$('#scMsg').textContent='A trainer or energy card. It has its own binder';B.innerHTML='<span hidden><button data-ln="grade"></button></span><button class="ghost" data-fp="end">Finish</button><button class="cta" data-fp="other">Put in my trainer binder</button>';return}
  pn.querySelector('.ln-bind .chev')?.remove();const was=FP.cards.find(x=>x.id===c.id);LN.fpLast={id:c.id,was:was?{...was}:null};const x=fpAdd(toEntry(c),{h:1});LN.fpHit++;fpGap(c,pn,was&&LN.fpLast.was.h);
  $('#scMsg').textContent='Next card when you\'re ready';B.innerHTML='<span hidden><button data-ln="grade"></button></span><button class="ghost" data-fp="out">Take out</button><button class="ghost" data-fp="more">+1 copy</button><button class="cta" data-fp="end">Finish</button>';lnTally()}
// which two cards of the pile in his hand does it go between? Cards he hasn't scanned here aren't in that pile
function fpGap(c,pn,twice){const say=pn.querySelector('.ln-say,.fp-gap');if(!say)return;const H=fpRows().filter(r=>r.x.h),i=H.findIndex(r=>r.x.id===c.id);if(i<0)return;const a=H[i-1],b=H[i+1],nm=r=>`<b>${esc(r.c.name)}</b>`,me=H[i];
  const t=!a&&!b?'Start your pile with this one':!a?`On top, before ${nm(b)}`:!b?`At the bottom, after ${nm(a)}`:`Between ${nm(a)} and ${nm(b)}`,pic=(r,k)=>`<span class="${k}">${r?`<img src="${esc(r.c.img)}" alt="">`:''}</span>`;
  say.outerHTML=`<div class="fp-gap" aria-live="polite"><div class="fp-fan" aria-hidden="true">${pic(a,'')}${pic(me,'me')}${pic(b,'')}</div><div><p>${t}</p><small>${twice?'Already in your pile · ':''}Card ${i+1} of ${H.length}${me.x.q>1?` · ${me.x.q} copies`:''}</small>${me.got?'':'<small class="fp-new">New! Not in the Pokédex yet</small>'}</div></div>`}
const _ltFP=lnTally;lnTally=function(){if(!LN.sort)return _ltFP();const e=$('#scanner .ln-tally'),n=fpRows().filter(r=>r.x.h).reduce((s,r)=>s+r.x.q,0);if(!e||!n)return;e.hidden=false;e.innerHTML=`<b>${n}</b> card${fpS(n)} in order`};
function fpBack(){const l=LN.fpLast;if(!l)return;FP.cards=FP.cards.filter(x=>x.id!==l.id);if(l.was)FP.cards.push(l.was);LN.fpLast=null;LN.fpHit--;fpSave();lnTally()}
const _tpFP=lnTap;lnTap=async function(e){if(!LN.sort)return _tpFP(e);const b=e.target.closest('[data-fp],[data-ln]'),k=b?.dataset.fp,c=LN.card;if(!b)return _tpFP(e);
  if(k==='end'){closeScanner();return}if(!c)return;
  if(k==='other'){ocPocket(c,b);return}
  if(k==='more'){const x=FP.cards.find(y=>y.id===c.id);if(!x)return;x.q++;fpSave();sfx?.('tap');fpGap(c,$('#scanner .ln-panel'));lnTally();return}
  if(k==='out'){fpBack();lnAway();LN.no=0;$('#scMsg').textContent='Taken out. Next card';return}
  if(b.dataset.ln==='not'){fpBack();return _tpFP(e)}}; // the binder line is only for reading here
const _csFP=closeScanner;closeScanner=async function(){const was=LN.sort,n=LN.fpHit;const r=await _csFP();if(was){LN.sort=false;if($('#sheet:not([hidden]) .fp-page'))refreshSheet();else if(n>0)openSorted()}return r};

/* ---------- 3 · the page ---------- */
function openSorted(){return openSheet(FP_TITLE,fpPage)} // a declaration, because data-fn looks it up on window
const fpNew=()=>{const M=fpOwned();return [...FP.cards,...FP.done].filter(x=>x.e&&!M.has(x.id))};
const fpRow=r=>`<li class="fp-row" data-id="${esc(r.x.id)}" data-slot="${r.w.slot}"><span class="fp-no"></span><button class="fp-pic" data-fb="${r.x.n}" aria-label="Show ${esc(r.c.name)} in the binder"><img src="${esc(r.c.img)}" alt="" loading="lazy"></button>
  <span class="fp-tx"><b>${esc(r.c.name)}${r.x.q>1?` ×${r.x.q}`:''}</b><small>${r.c.none?'Card not in the Pokédex yet':`${esc(r.c.set||'')}${r.c.number?` · ${esc(r.c.number)}${r.c.total?'/'+esc(r.c.total):''}`:''}`}</small>${r.c.none?'':`<span class="fp-ch">${rlChip(r.c.rarity||'Promo')}<em data-fv="${esc(r.x.id)}">${fpMoney(r.c)}</em></span>`}<small class="fp-at">Pocket ${r.w.slot} · ${bSpot(r.w)}</small>${r.got||r.c.none?'':'<small class="fp-new">Not in the Pokédex yet</small>'}</span>
  <button class="bd-tick" data-ft="${esc(r.x.id)}" aria-label="${esc(r.c.name)} is in the binder"><span class="ball"></span></button></li>`;
function fpTop(){const R=fpRows(),n=R.reduce((s,r)=>s+r.x.q,0),v=R.reduce((s,r)=>s+(fpVal(r.c).g||0)*r.x.q,0),G=bnGroups(R);
  return `<div><b class="fp-big">${n}</b><span>card${fpS(n)} to put in</span></div>${showGBP()&&v?`<em>about ${fmtGBP(Math.round(v*100)/100)}</em>`:''}${G.length&&bBinders()>1?`<p>${G.map(g=>`<i style="--bc:${bnCol(g.b)}">Binder ${g.b}: ${g.L.reduce((s,r)=>s+r.x.q,0)}</i>`).join('')}</p>`:''}`}
function fpDoneBox(){const M=fpOwned(),L=FP.done.map(x=>({x,c:fpCard(x,M)})).filter(r=>r.c);return L.length?`<details class="fp-done"><summary>Just put in: ${L.length}</summary>${L.map(r=>`<div><img src="${esc(r.c.img)}" alt="" loading="lazy"><b>${esc(r.c.name)}</b><button class="ghost" data-fu="${esc(r.x.id)}">Put back</button></div>`).join('')}<button class="ghost" data-fc>Clear this list</button></details>`:''}
function fpPage(body){const R=fpRows(),cam=navigator.mediaDevices?.getUserMedia,N=fpNew().reduce((s,x)=>s+x.q,0),B=bnGroups(R),many=bBinders()>1;
  const pages=L=>{const P=[];L.forEach(r=>{const l=P[P.length-1];l&&l.p===r.w.p?l.L.push(r):P.push({p:r.w.p,w:r.w,L:[r]})});return P};
  const mini=(q,b)=>{const at=new Set(q.L.map(r=>r.w.slot)),N=BPAGES[bOff(b)+q.p-1]||[];return `<span class="fp-mini" style="--n:${q.w.cols}" aria-hidden="true">${Array.from({length:BD.pockets},(_,i)=>`<i class="${at.has(i+1)?'on':N[i]&&bIn(N[i])?'in':''}"></i>`).join('')}</span>`};
  body.innerHTML=`<div class="fp-page"><div class="fp-hero">${fpTop()}</div>
    ${cam?'<button class="cta" data-fn="openSortScan">Scan cards into order</button>':''}
    ${N?`<button class="photo-btn fp-catch" data-fa>Add ${N} new card${fpS(N)} to the Pokédex</button>`:''}
    ${FP.old.length?`<div class="fp-old"><p>I cleared ${FP.old.length} card${fpS(FP.old.length)} from your old binder 1 list, because ${FP.old.length===1?'it\'s':'they\'re'} already in.</p><div><button class="ghost" data-fn="fpOldBye">That's right</button><button class="ghost" data-fn="fpOldBack">Bring them back</button></div></div>`:''}
    ${R.length?'<p class="hint">First card at the top. Tap the ball when a card is in, or All in for the whole page.</p>':'<div class="bd-empty"><b>Nothing to put in</b>Scan your loose cards and they line up here in binder order.</div>'}
    <div class="fp-list">${B.map(g=>`<section class="fp-b" style="--bc:${bnCol(g.b)}">${many?`<h3><span class="b3-hb">Binder ${g.b}</span></h3>`:''}${pages(g.L).map(q=>`<div class="fp-pg"><header>${mini(q,g.b)}<span><b>Page ${q.p}</b><small>${bSide(q.p)==='left'?'Left':'Right'}-hand page</small></span><button class="ghost" data-fg>All in</button></header><ol>${q.L.map(fpRow).join('')}</ol></div>`).join('')}</section>`).join('')}</div>
    <div class="fp-dn">${fpDoneBox()}</div></div>`;
  body.addEventListener('click',e=>{const q=s=>e.target.closest(s);let t;
    if(t=q('[data-ft]')){fpIn([t.closest('.fp-row')]);return}
    if(t=q('[data-fg]')){fpIn([...t.closest('.fp-pg').querySelectorAll('.fp-row:not(.fp-off)')]);return}
    if(t=q('[data-fb]')){tap();openBinder(+t.dataset.fb);return}
    if(q('[data-fa]')){fpCatchAll();return}
    if(t=q('[data-fu]')){const i=FP.done.findIndex(x=>x.id===t.dataset.fu);if(i>=0){const [x]=FP.done.splice(i,1),h=FP.cards.find(y=>y.id===x.id);if(h)h.q+=x.q;else FP.cards.push(x);fpSave();refreshSheet()}return}
    if(q('[data-fc]')){FP.done=fpNew().filter(x=>FP.done.includes(x));fpSave();fpAfter()}});
  // today's prices, a few at a time, written where they stand
  const patch=()=>{if(!body.isConnected)return;const M=fpOwned(),by=new Map(FP.cards.map(x=>[x.id,x]));body.querySelectorAll('[data-fv]').forEach(m=>{const x=by.get(m.dataset.fv),c=x&&fpCard(x,M);if(c)m.innerHTML=fpMoney(c)});body.querySelector('.fp-hero').innerHTML=fpTop()};
  const ids=R.filter(r=>!r.c.none&&!priceFresh(r.x.id)).map(r=>r.x.id);if(ids.length)priceCards(ids,patch).then(patch).catch(()=>{})}
function fpAfter(){const b=$('#sheet .fp-page');if(!b)return;b.querySelector('.fp-hero').innerHTML=fpTop();const o=b.querySelector('.fp-done')?.open;b.querySelector('.fp-dn').innerHTML=fpDoneBox();if(o&&b.querySelector('.fp-done'))b.querySelector('.fp-done').open=true}
// these cards are in the real binder: each picture flies to its pocket on the little page, then the row closes
async function fpIn(rows){rows=rows.filter(r=>r&&!r.classList.contains('fp-off'));if(!rows.length)return;const pg=rows[0].closest('.fp-pg');
  for(const r of rows){r.classList.add('fp-off');const i=FP.cards.findIndex(x=>x.id===r.dataset.id);if(i>=0)FP.done.unshift(...FP.cards.splice(i,1).map(({h,...x})=>x))}
  if(FP.done.length>60)FP.done=FP.done.filter((x,i)=>i<60||x.e);fpSave();
  await Promise.all(rows.map(async(r,k)=>{await wait(RM?0:Math.min(k,8)*50);const im=r.querySelector('img'),to=pg.querySelectorAll('.fp-mini i')[r.dataset.slot-1],a=im?.getBoundingClientRect(),z=to?.getBoundingClientRect(); // 3 frames apart
    if(!RM&&a&&z&&a.top<innerHeight&&a.bottom>0&&z.bottom>0){const f=im.cloneNode();f.className='fp-fly';f.style.width=a.width+'px';f.style.height=a.height+'px';document.body.append(f);im.style.visibility='hidden';
      const A={x:a.left+a.width/2,y:a.top+a.height/2},Z={x:z.left+z.width/2,y:z.top+z.height/2},s1=z.width/a.width,D=420;
      await play(D,t=>{const u=t/D,p=clamp01(HAND(u))+antic(u)*(1-u),q=arcPoint(A,Z,p,.18);f.style.transform=`translate(${q.x-a.width/2}px,${q.y-a.height/2}px) scale(${lerp(1,s1,p)})`});f.remove()}
    if(to)to.className='in';if(k<4&&typeof sfx==='function')sfx('tap')}));
  const shut=async e=>{if(!e?.isConnected)return;if(!RM){const h=e.offsetHeight;e.style.overflow='hidden';await e.animate([{height:h+'px'},{height:'0px',paddingTop:0,paddingBottom:0,marginTop:0,marginBottom:0}],{duration:240,easing:'cubic-bezier(.2,0,0,1)'}).finished.catch(()=>{})}e.remove()};
  const all=!pg.querySelector('.fp-row:not(.fp-off)');if(all&&!pg.dataset.end){pg.dataset.end=1;const s=pg.closest('.fp-b');await shut(pg);if(s&&!s.querySelector('.fp-pg'))s.remove()}else await Promise.all(rows.map(shut));
  if(!FP.cards.length&&$('#sheet .fp-page')&&!$('#sheet .fp-row')){if(typeof sfx==='function')sfx('bingo');refreshSheet()}else fpAfter()}
// the new ones go into the Pokédex together, with their XP, through the same door as pile mode
let _fpA=false;
async function fpCatchAll(){if(_fpA)return;_fpA=true;try{pileLb=lvOf(xpOf(albums()));for(const x of fpNew()){const c=x.e;
    for(let i=0;i<x.q;i++){pileAdd({id:c.id,name:c.name,nationalPokedexNumbers:[c.no,...(c.also||[])],number:c.number,rarity:c.rarity,set:{id:c.setId,name:c.set,printedTotal:c.total},images:{small:c.img,large:c.imgL}});await new Promise(r=>setTimeout(r,4))} // each copy needs its own moment: that is its tag for sync
    delete x.e}fpSave();if(pileList.length)pileSummary()}finally{_fpA=false}}

/* ---------- doors: My binder, Home and the Add page ---------- */
function fpDoor(){const n=fpCount();return `<button class="vr-door" data-fn="openSorted"><span class="vr-di">🗂️</span><span><b>Sorting pile</b><small>${n?`${n} card${fpS(n)} to put in, in binder order`:'Scan loose cards into binder order'}</small></span><span class="chev">›</span></button>`}
function fpBadge(){try{const n=fpCount(),h=$('#v-home .bd-home small');if(h)h.textContent=n?`${n} card${fpS(n)} in your sorting pile`:'Find a card\'s page and pocket';
  const b=$('#v-dex .bd-open');if(b){b.dataset.n=n||'';b.classList.toggle('b3-has',!!n)}const a=$('#fpBtn small');if(a)a.textContent=n?`${n} card${fpS(n)} to put in, in binder order`:'Scan loose cards and line them up for the binder'}catch(e){}}
(function(){const a=$('#lensBtn')||$('#scanBtn');if(!a)return;const b=document.createElement('button');b.id='fpBtn';b.className='ln-door fp-ad';b.innerHTML='<i aria-hidden="true"><em></em></i><span><b>Sorting pile</b><small></small></span><span class="chev" aria-hidden="true">›</span>';b.addEventListener('click',openSorted);a.insertAdjacentElement('afterend',b)})();
fpBadge();
