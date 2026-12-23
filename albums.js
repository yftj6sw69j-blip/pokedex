/* albums.js: the Albums tab. A trophy cabinet on top, five kinds of album, and each kind drawn as
   the thing it is: card sets are binders on a shelf, regions are landscapes, types are orbs,
   fun collections are display cases.
   Motion (MeFit): nothing fades. The thumb slides on SNAP, a new shelf wipes in behind a mask on LIFT
   with a 3-frame (50 ms) stagger, a binder's cover swings open on its spine and the album page follows.
   BATTERY: nothing in this file loops. Every move is one-shot. Only the chosen kind is in the page. */

/* ---------- pieces ---------- */
const AB_CATS=[['set','Sets','<path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM6 3v18M10 8h5"/>'],['gen','Regions','<path d="M3 19l6-11 4 7 2-3 6 7z"/><circle cx="17" cy="6" r="2"/>'],
  ['type','Types','<path d="M12 3c4 5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2-6 6-11z"/>'],['mini','Fun','<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.700 9.600 9z"/>'],['fam','Families','<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.3 11l9.4-4M7.3 13l9.4 4"/>']];
const AB_KEY='pokedex.abcat';let abCat='set';try{const k=localStorage.getItem(AB_KEY);if(AB_CATS.some(c=>c[0]===k))abCat=k}catch(e){}
const MED={gold:'Gold trophy',silver:'Silver trophy',bronze:'Bronze trophy',none:'No trophy yet'};
// progress with the three trophy marks on it: Bronze at 10%, Silver at half, Gold at the end
const abMeter=a=>`<span class="ab-m" style="--p:${a.have?Math.max(a.p,.02):0}"><i></i><u style="left:10%" class="${a.p>=.1?'on':''}"></u><u style="left:50%" class="${a.p>=.5?'on':''}"></u></span>`;
const abMedal=a=>{const t=tier(a.p);return t==='none'?'':`<span class="ab-md ${t}" aria-hidden="true"></span>`};
const abSay=a=>esc(`${a.name}, ${a.have} of ${a.tot}, ${MED[tier(a.p)]}`);
const abVars=(a,i)=>{const c=tc(a.key);return `--c:${c[0]};--d:${c[1]};--p:${a.p};--i:${Math.min(i,8)}`};
const abNext=a=>a.p>=1?'Complete!':a.have?nextTierText(a):'Not started yet';
const LANG_FLAG={ja:'🇯🇵','zh-tw':'🇹🇼'};
const abFlag=sid=>{const m=/^tdx-(ja|zh-tw)-/.exec(sid);return m?LANG_FLAG[m[1]]+' ':''};

/* ---------- card sets: binders on a shelf ---------- */
function setBest(){const by={},rank={u:0,r:1,c:2};for(const n in own)own[n].forEach(c=>{if(c.setId)(by[cardSet(c.setId)]=by[cardSet(c.setId)]||[]).push({c,no:+n})});
  for(const k in by){const seen=new Set();by[k]=by[k].sort((x,y)=>(rank[x.c.tier]??2)-(rank[y.c.tier]??2)).filter(x=>{const n=cardNum(x.c.number);return seen.has(n)?false:seen.add(n)}).slice(0,3)}return by}
/* A set with no logo in either library gets its name in our own foil lettering (never a copy of the real logo).
   The words go on 1 to 3 lines, whichever lets the letters be biggest in a space 2.3 times as wide as it is tall. */
function abTitle(name){const W=String(name).split(/\s+/).filter(Boolean),wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)>0x2e80?1.05:/[MW]/i.test(c)?.92:/[IJ1.,:'’]/i.test(c)?.42:.7),0);let best=null;
  const fit=L=>{const w=92/Math.max(...L.map(wide)),h=80/L.length,z=Math.min(w,h/2.3);if(!best||z>best.z)best={z,w,h,L}};
  fit([W.join(' ')]);for(let i=1;i<W.length;i++){fit([W.slice(0,i).join(' '),W.slice(i).join(' ')]);for(let j=i+1;j<W.length;j++)fit([W.slice(0,i).join(' '),W.slice(i,j).join(' '),W.slice(j).join(' ')])}
  return `<b class="bk-tt" style="--w:${best.w.toFixed(1)};--h:${best.h.toFixed(1)}">${best.L.map(l=>`<span data-t="${esc(l)}">${esc(l)}</span>`).join('')}</b>`}
function abBook(a,i,best){const L=best[a.setId]||[],m=(L.length-1)/2;
  // the cards fan from one pivot below them: 11° and 26% of a card's width apart
  return `<button class="bk t-${tier(a.p)}" data-album="${esc(a.id)}" aria-label="${abSay(a)}" style="${abVars(a,i)}">
   <span class="bk-in" aria-hidden="true">${'<i></i>'.repeat(9)}</span>
   <span class="bk-cv"><span class="bk-sp"></span><span class="bk-top">${setPic(a.setId,'logo','bk-logo')}${abTitle(a.name)}</span>
    <span class="bk-win">${L.map((x,k)=>`<img src="${esc(x.c.photo||x.c.img||ART(x.no))}" data-no="${x.no}" class="bk-c ${x.c.photo||x.c.img?'':'art'}" alt="" loading="lazy" style="--a:${(k-m)*11}deg;--x:${(k-m)*26}%">`).join('')}</span>
    <span class="bk-lb"><span class="bk-nm">${abFlag(a.setId)}${esc(a.name)}</span><span class="bk-ct"><b>${a.have}</b>/${a.tot}</span>${abMeter(a)}</span>${abMedal(a)}</span></button>`}
function abSets(A){if(!A.set.length)return `<button class="ab-empty" data-abadd><span class="ab-ghost"></span><b>Your first binder goes here</b><small>Add a card and its set gets its own binder.</small><span class="ab-go">Add a card</span></button>`;
  const best=setBest();return `${typeof openMasters==='function'?`<button class="mv-door" data-fn="openMasters"><span class="mv-cr" aria-hidden="true">👑</span><span class="mv-dt"><b>Master sets</b><small>Every card in normal, holo and reverse</small></span><span class="chev" aria-hidden="true">›</span></button>`:''}<div class="ab-shelf">${A.set.map((a,i)=>abBook(a,i,best)).join('')}</div>`}

// a card picture that won't load is swapped for the Pokémon's artwork
document.addEventListener('error',e=>{const im=e.target;if(im.classList?.contains('bk-c')&&!im.classList.contains('art')){im.classList.add('art');im.src=ART(+im.dataset.no)}},true);

/* ---------- regions: landscapes ---------- */
function abRegion(a,i){const g=+a.id.slice(4);return `<button class="rg region r${g} t-${tier(a.p)}" data-album="${a.id}" aria-label="${abSay(a)}" style="${abVars(a,i)}">
   <svg class="rg-land" viewBox="0 0 360 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${70+g*3%17} Q60 ${28+g*11%30} 120 66 T230 ${52+g*7%22} T360 48 V120 H0z"/><path d="M0 98 Q90 ${66+g*5%16} 180 94 T360 ${80+g*3%14} V120 H0z"/></svg>
   <span class="rg-arts" aria-hidden="true">${GEN_STARTERS[g].map((n,k)=>`<img src="${ART(n)}" alt="" loading="lazy" class="${has(n)?'':'sil'}" style="--k:${k}">`).join('')}</span>
   <span class="rg-tx"><small>Gen ${g}</small><b>${esc(GENS[g-1][1])}</b><span class="rg-ct"><b>${a.have}</b> of ${a.tot}</span></span>${abMeter(a)}${abMedal(a)}</button>`}

/* ---------- types: orbs, each holding his newest Pokémon of that type ---------- */
function abNewest(a){let b=null,d='';a.all.forEach(p=>(own[p.no]||[]).forEach(c=>{if(!b||(c.date||'')>d){b=p.no;d=c.date||''}}));return b}
function abOrb(a,i){const k=a.id.slice(5),n=abNewest(a);return `<button class="ob t-${tier(a.p)}" data-album="${a.id}" aria-label="${abSay(a)}" style="${abVars(a,i)}">
   <span class="ob-r"><span class="ob-b">${n?`<img src="${ART(n)}" alt="" loading="lazy">`:`<em>${TYPE_IC[k]||''}</em>`}</span>${n?`<em class="ob-ic">${TYPE_IC[k]||''}</em>`:''}${abMedal(a)}</span><b>${esc(T[k][3])}</b><span class="ob-ct">${a.have}/${a.tot}</span></button>`}

/* ---------- fun collections: display cases, the ones he has stand in front ---------- */
function abCase(a,i){const L=[...a.all.filter(p=>has(p.no)),...a.all.filter(p=>!has(p.no))].slice(0,5);
  return `<button class="dc t-${tier(a.p)}" data-album="${a.id}" aria-label="${abSay(a)}" style="${abVars(a,i)}"><span class="dc-tx"><b>${esc(a.name)}</b><span class="rg-ct"><b>${a.have}</b> of ${a.tot} · ${abNext(a)}</span></span>
   <span class="dc-sh" aria-hidden="true">${L.map(p=>`<img src="${ART(p.no)}" alt="" loading="lazy" class="${has(p.no)?'':'sil'}">`).join('')}</span>${abMeter(a)}${abMedal(a)}</button>`}

/* ---------- families ---------- */
function abFams(){const F=families(),d=F.filter(f=>f.done).length,going=F.filter(f=>f.started&&!f.done).sort((a,b)=>(a.tot-a.have)-(b.tot-b.have)).slice(0,8);
  return `<div class="near"><button class="album" id="openFams"><div class="ic fam-ic" aria-hidden="true"></div><div class="tx"><div class="t1">All evolution families</div><div class="t2">${d} of ${F.length} badges won</div></div><span class="chev">›</span></button>${going.map(famRow).join('')}</div>`}

/* ---------- the page ---------- */
const AB_DRAW={set:abSets,gen:A=>`<div class="ab-col">${A.gen.map(abRegion).join('')}</div>`,type:A=>`<div class="ab-orbs">${[...A.type].sort((a,b)=>b.p-a.p).map(abOrb).join('')}</div>`,mini:A=>`<div class="ab-col">${A.mini.map(abCase).join('')}</div>`,fam:abFams};
function renderAlbums(A){if(!DEX.length||!$('#abBody'))return;A=A||albums();const all=[...A.gen,...A.type,...A.mini,...A.set],n=t=>all.filter(a=>tier(a.p)===t).length;
  $('#abSum').innerHTML=`<button class="ab-cab" data-fn="openTrophies" aria-label="Trophy room: ${n('gold')} gold, ${n('silver')} silver, ${n('bronze')} bronze">${['gold','silver','bronze'].map(t=>`<span class="ab-c"><span class="ab-md big ${t}${n(t)?'':' off'}"></span><b>${n(t)}</b><small>${tierLabel[t]}</small></span>`).join('')}<span class="chev" aria-hidden="true">›</span></button>`;
  const cats=$('#abCats');if(!cats.firstChild)cats.innerHTML=`<i class="ab-th" aria-hidden="true"></i>${AB_CATS.map(([k,l,ic])=>`<button role="tab" data-ab="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg><span>${l}</span></button>`).join('')}`;
  abThumb();$('#abBody').innerHTML=AB_DRAW[abCat](A)}
function abThumb(){const c=$('#abCats');c.style.setProperty('--x',AB_CATS.findIndex(k=>k[0]===abCat)*100+'%');c.querySelectorAll('[data-ab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.ab===abCat))}
// one-shot entrance: the class goes away again, so a later redraw doesn't replay it
let abInT=0;function abEnter(){const b=$('#abBody');if(!b||RM)return;b.classList.remove('ab-enter');void b.offsetWidth;b.classList.add('ab-enter');clearTimeout(abInT);abInT=setTimeout(()=>b.classList.remove('ab-enter'),1300)}
let abBusy=0;
$('#abCats').addEventListener('click',async e=>{const b=e.target.closest('[data-ab]');if(!b||b.dataset.ab===abCat)return;const id=++abBusy,body=$('#abBody');abCat=b.dataset.ab;try{localStorage.setItem(AB_KEY,abCat)}catch(err){}
  abThumb();sfx?.('tap');if(!RM){body.style.transition='clip-path 160ms var(--exit)';body.style.clipPath='inset(0 0 100% 0)';await wait(160);if(id!==abBusy)return}
  body.style.transition='';body.style.clipPath='';renderAlbums();abEnter()});
document.addEventListener('click',e=>{if(e.target.closest('[data-abadd]'))go(2)});
if(typeof onTab==='function'){const _otA=onTab;onTab=function(i,prev){_otA(i,prev);if(i===3)abEnter()}}

/* a binder opens before its page arrives: the cover swings on its spine, then the album sheet rises */
document.addEventListener('click',e=>{const b=e.target.closest('.bk[data-album]');if(!b||RM)return;e.stopPropagation();if(b.classList.contains('open'))return;
  b.classList.add('open');sfx?.('tap');setTimeout(()=>openAlbum(b.dataset.album),260);setTimeout(()=>b.classList.remove('open'),1100)},true);

/* certificates won under a set's other id keep their date */
function abCerts(){const C=prof.certs;if(!C)return;Object.keys(C).forEach(k=>{if(!k.startsWith('set:tdx-en-'))return;const n='set:'+cardSet(k.slice(4));if(!C[n]||C[k]<C[n])C[n]=C[k]})}
if(typeof certFor==='function'){const _cfA=certFor;certFor=function(id,pv){abCerts();return _cfA(id,pv)}}
if(DEX.length)renderAlbums();
