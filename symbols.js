/* symbols.js: "Card symbols", the key to the little marks printed on real cards and on the paper card list in the box.
   A real card sits on the stage with a magnifier on its bottom corner. Tap any symbol and the card turns over into one
   that has it, so he sees the symbol, where it is and what kind of card it means, all at once.
   JOURNEY (MeFit: one object, no fades): the card spins once, changing while it is edge-on, and the strip inside the
   magnifier slides along with it. BATTERY: nothing here loops.
   FACTS: every symbol was checked against the printed corner of the example card it shows (December 2026). Pack odds are the
   counted ones in nums.js for Pitch Black, never a guess. What each mark is called comes from Pokémon's own card list.
   Loads after nums.js and other.js. Names start ks, classes ks-. */

/* ---------- the symbols, drawn the way they are printed ---------- */
const ksPts=(x,y,R,r,n)=>Array.from({length:n*2},(_,i)=>{const a=-Math.PI/2+i*Math.PI/n,q=i%2?r:R;return (x+Math.cos(a)*q).toFixed(2)+','+(y+Math.sin(a)*q).toFixed(2)}).join(' ');
const ksStar=(x,y,R,f,s,w=1.4)=>`<polygon points="${ksPts(x,y,R,R*.45,5)}" fill="${f}" ${s?`stroke="${s}" stroke-width="${w}" stroke-linejoin="round"`:''}/>`;
// two stars sit on a slope and three in a pyramid, just like on the card
const ksTwo=(a,b)=>ksStar(8.4,9,6.6,...a)+ksStar(20.6,14,6.6,...b);
const KSYM_INK='#15161c',KSYM_GOLD=['#f6ae1e','#b87400',.8],KSYM_SILVER=['#b9c0cc','#6b7382',.9];
const KSYM_ART={
  com:[`<circle cx="12" cy="12" r="7.4" fill="${KSYM_INK}"/>`],unc:[`<path d="M12 2.6 20.4 12 12 21.4 3.6 12z" fill="${KSYM_INK}"/>`],rare:[ksStar(12,12.8,10,KSYM_INK)],
  dbl:[ksTwo([KSYM_INK],[KSYM_INK]),29],ultra:[ksTwo(KSYM_SILVER,KSYM_SILVER),29],art:[ksStar(12,12.8,10,...KSYM_GOLD)],sir:[ksTwo(KSYM_GOLD,KSYM_GOLD),29],
  mega:[`<polygon points="${ksPts(12,12,11,4.4,4)}" fill="#ffd21f" stroke="${KSYM_INK}" stroke-width="1.6" stroke-linejoin="round"/><polygon points="${ksPts(12,12,5,2,4)}" fill="${KSYM_INK}"/>`],
  hyper:[ksStar(14.5,6.6,5.6,...KSYM_GOLD)+ksStar(8,17,5.6,...KSYM_GOLD)+ksStar(21,17,5.6,...KSYM_GOLD),29],ace:[ksStar(12,12.8,10,'#f0409a','#a3125e',.8)],
  attack:[ksTwo(['#ff9ccb','#e0218a'],['#8fdcae','#0f9a5c']),29],shiny:[ksStar(12,12.8,8.8,'#fff','#f6a500',2.6)],shinyu:[ksTwo(['#fff','#f6a500',2.2],['#fff','#f6a500',2.2]),29],
  bw:[ksTwo(['#e2333c','#e2333c',1],['#fff','#e2333c',1.4]),29],
  promo:[ksStar(12,12.8,11,KSYM_INK)+`<rect x="1" y="10" width="22" height="6.4" rx="1.4" fill="#fff" stroke="${KSYM_INK}" stroke-width="1"/><text x="12" y="15" text-anchor="middle" font-size="5.6" font-weight="800" font-family="Inter Tight,Arial,sans-serif" fill="${KSYM_INK}">PROMO</text>`],
  sec:[`<text x="26" y="17" text-anchor="middle" font-size="14" font-weight="800" font-style="italic" font-family="Inter Tight,Arial,sans-serif" fill="${KSYM_INK}"><tspan fill="#c4133a">116</tspan>/084</text>`,52],
  old:[ksStar(12,12.8,9.4,'#fff',KSYM_INK,1.8)]};
const ksSym=k=>{const [a,w=24]=KSYM_ART[k];return `<svg class="ks-s" viewBox="0 0 ${w} 24" style="aspect-ratio:${w}/24" aria-hidden="true">${a}</svg>`};

/* ---------- what each one means ----------
   [name, how it looks, what it is, example card (TCGdex), its name, colour class in rarity.css, how often] */
const KSYM={
  com:['Common','One black circle','The cards you see the most.','me/me05/001','Tropius','com','4 in every pack'],
  unc:['Uncommon','One black diamond','A bit harder to find than a common.','me/me05/024','Manectric','unc','3 in every pack'],
  rare:['Rare','One black star','The picture is shiny.','me/me05/028','Miraidon','rare','A rare or better in every pack'],
  dbl:['Double rare','Two black stars','A powerful Pokémon ex.','me/me05/048','Mega Darkrai ex','dbl','double rare'],
  ultra:['Ultra rare','Two silver or white stars','An ex or a Trainer that fills the card.','me/me05/101','Mega Darkrai ex','ultra','ultra rare'],
  art:['Illustration rare','One gold star','A painting that covers the whole card.','me/me05/085','Fomantis','art','illustration rare'],
  sir:['Special illustration rare','Two gold stars','An ex or a Trainer in its own amazing painting.','me/me05/116','Mega Darkrai ex','sir','special illustration rare'],
  mega:['Mega hyper rare','A gold star with four points','Gold all over! Most sets only have one.','me/me05/120','Mega Darkrai ex','gold','mega hyper rare'],
  hyper:['Hyper rare','Three gold stars','The gold cards from before the Mega Evolution sets.','sv/sv08/247','Pikachu ex','gold'],
  ace:['ACE SPEC','One pink star','A super strong Trainer or Energy card. A deck can only have one.','sv/sv05/153','Master Ball','ultra'],
  attack:['Mega attack rare','One pink and one green star','A Mega Pokémon with giant Japanese writing.','me/me02.5/269','Mega Gengar ex','ultra'],
  shiny:['Shiny rare','One hollow gold star','A Pokémon in its rare shiny colours.','sv/sv04.5/092','Oddish','rad'],
  shinyu:['Shiny ultra rare','Two hollow gold stars','A shiny Pokémon ex that fills the whole card.','sv/sv04.5/217','Gardevoir ex','gold'],
  bw:['Black White rare','One full star and one hollow star','All one colour! Only in Black Bolt and White Flare.','sv/sv10.5b/171','Victini','ultra'],
  promo:['Promo','A star that says PROMO','From a box, tin or event, not a normal pack.','sv/svp/001','Sprigatito','promo'],
  // these two are kinds of card, not symbols, so a secret card is under its own symbol as well
  sec:['Secret extra','A number bigger than its set','An extra card hidden in the packs. This one is number 116 in a set of 84!','me/me05/116','Mega Darkrai ex','sir'],
  old:['Older and other','A black or white star, or no star','V, VMAX, GX, EX, old shinies, old promos and other cards without a symbol of their own.','swsh/swsh12.5/019','Charizard VSTAR','holo','Mostly before 2023']};
const KSYM_MAIN=['com','unc','rare','dbl','ultra','art','sir','mega'],KSYM_KIND=['sec','old'],KSYM_MORE=Object.keys(KSYM).filter(k=>!KSYM_MAIN.includes(k)&&!KSYM_KIND.includes(k));
const ksImg=k=>`https://assets.tcgdex.net/en/${KSYM[k][3]}/high.webp`;
// the symbol on one of his cards. '' = an older card whose rarity has no symbol of its own
const KSYM_RAR={common:'com',uncommon:'unc',rare:'rare','rare holo':'rare','holo rare':'rare','double rare':'dbl','ultra rare':'ultra','illustration rare':'art','special illustration rare':'sir','mega hyper rare':'mega','hyper rare':'hyper','ace spec rare':'ace','mega attack rare':'attack','shiny rare':'shiny','shiny ultra rare':'shinyu','black white rare':'bw'};
function ksOf(r,setId){const sid=cardSet(setId||''),k=KSYM_RAR[nmRar(r)];if(nmRar(r)==='promo')return /^(svp|mep)$/.test(sid)?'promo':'';
  return k&&(['com','unc','rare'].includes(k)||/^(sv|me|zsv|rsv)/.test(sid))?k:''}
const ksNum=(n,tot)=>/^\d+$/.test(n)&&+tot>0&&+n>+tot;
// is this card in group k? Every card is in a symbol's group or in "old", and secret ones are in "sec" too
const ksIn=(k,r,setId,n,tot)=>k==='sec'?nmRar(r)!=='promo'&&!/^(basep|mep|svp)$/.test(cardSet(setId||''))&&ksNum(cardNum(n||''),tot):ksOf(r,setId)===(k==='old'?'':k);
// the "What is my card?" page shows the same drawing
rarSym=function(r,setId){const k=ksOf(r,setId);return k?`<span class="ks-p">${ksSym(k)}</span>`:''};
function ksOdds(k){const v=KSYM[k][6];if(!v)return '';const p=NM_ODDS.me5.r[v];return p?`About 1 in ${nmIn(p)} packs`:v}

/* ---------- the page ---------- */
let ksNow='com',ksRun=0;
const ksTile=(k,n)=>`<button class="ks-t rl-${KSYM[k][5]}" data-ks="${k}" aria-pressed="${k===ksNow}"><span class="ks-p">${ksSym(k)}</span><b>${KSYM[k][0]}</b>${n?`<em aria-label="you have ${n}">${n}</em>`:''}</button>`;
const ksLens=k=>`<span class="ks-z">${ksSym(k)}<i style="background-image:url('${ksImg(k)}')"></i></span>`;
function ksSay(k,mine){const [nm,look,what,,ex]=KSYM[k],odds=ksOdds(k),L=mine[k]||[];
  return `<div class="mask"><span class="ks-n"><span class="ks-p">${ksSym(k)}</span>${nm}</span></div><p><b>${look}.</b> ${what}</p>
   <div class="ks-f">${odds?`<span>${odds}</span>`:''}<button class="${L.length?'y':''}" data-ksc="${k}">${L.length?`See my ${L.length>1?nmN(L.length)+' cards':'card'}`:'See the ones to find'}<i aria-hidden="true">›</i></button></div>`}
// what he has, sorted by symbol
function ksMine(){const M={};nmMine().forEach(c=>{const k=ksOf(c.rarity,c.setId)||'old';(M[k]=M[k]||[]).push(c);if(ksIn('sec',c.rarity,c.setId,c.number,c.total))(M.sec=M.sec||[]).push(c)});return M}
const KSYM_BOX=[['n','#15161c','Black box','The normal card','No shine. This is the main one to collect.'],['h','#d2263c','Red box','The shiny card','This card only comes shiny, like every Pokémon ex.'],['r','#2b62d9','Blue box','The reverse holo','A second version of the same card. Everything shines except the picture.']];
function openSymbols(k){ksNow=KSYM[k]?k:'com';openSheet('Card symbols',body=>{const M=ksMine();
  body.innerHTML=`<div class="ks-top rl-${KSYM[ksNow][5]}"><div class="ks-st" role="img" aria-label="A real card with its symbol made bigger">
     <svg class="ks-beam" viewBox="0 0 340 226" aria-hidden="true"><path d="M44.5 192.4 196.5 41.1 278.6 178.6 50.3 212.3z"/><circle cx="49" cy="202" r="11"/></svg>
     <span class="ks-c"><img alt="" src="${ksImg(ksNow)}"></span><span class="ks-l"><span class="ks-r">${ksLens(ksNow)}</span></span></div>
     <div class="ks-say">${ksSay(ksNow,M)}</div></div>
   <div class="ks-g main">${KSYM_MAIN.map(k=>ksTile(k,M[k]?.length)).join('')}</div>
   <p class="hint">Green numbers are how many you have. Tap a symbol, then the button, to see them. The pack numbers are for Pitch Black, counted by people who opened thousands of packs.</p>
   <h3 class="ks-h">Secret and older cards</h3>
   <div class="ks-g">${KSYM_KIND.map(k=>ksTile(k,M[k]?.length)).join('')}</div>
   <h3 class="ks-h">The boxes on the paper list</h3><p class="ks-i">The card list that comes with your cards has little boxes to tick. The colour tells you which version it means.</p>
   <div class="ks-b">${KSYM_BOX.map(([v,c,b,t,s])=>`<div><span class="ks-p"><i style="border-color:${c}"></i></span><span class="ks-m ${v}" aria-hidden="true"><i></i></span><span><small>${b}</small><b>${t}</b>${s}</span></div>`).join('')}</div>
   <h3 class="ks-h">Special symbols</h3><p class="ks-i">These are only in some sets. Tap one to see it.</p>
   <div class="ks-g">${KSYM_MORE.map(k=>ksTile(k,M[k]?.length)).join('')}</div>
   <h3 class="ks-h">Two more clues</h3>
   <div class="ks-b tips"><div><span class="ks-num"><b>116</b>/084</span><span><b>A secret extra card</b>If the first number is bigger than the second, it’s an extra card, and usually a rare one.</span></div>
   <div><span class="ks-num old">${ksSym('com')}${ksSym('unc')}${ksSym('rare')}</span><span><b>Older cards</b>Most cards from before 2023 only use a circle, a diamond or a star. Sometimes the star is white.</span></div></div>`;
  const im=body.querySelector('.ks-c img');im.onerror=()=>im.remove();riseIn(body.querySelector('.ks-say'));
  body.onclick=e=>{const b=e.target.closest('[data-ks]'),c=e.target.closest('[data-ksc]');if(c)openSymbolCards(c.dataset.ksc);else if(b)ksGo(body,b.dataset.ks,M)}})}
async function ksGo(body,k,M){const top=body.querySelector('.ks-top'),sh=$('#sheet');
  // a special symbol is tapped further down the page, so go up to the card it changes
  if(top.getBoundingClientRect().bottom<200)sh.scrollTo({top:0,behavior:RM?'auto':'smooth'});
  if(k===ksNow)return;const id=++ksRun;ksNow=k;sfx?.('tap');
  body.querySelectorAll('[data-ks]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ks===k));
  const say=body.querySelector('.ks-say');say.innerHTML=ksSay(k,M);riseIn(say);
  const c=body.querySelector('.ks-c'),r=body.querySelector('.ks-r'),im=new Image();im.alt='';im.src=ksImg(k);
  await Promise.race([im.decode().catch(()=>{}),wait(1200)]); // have the picture ready before the turn starts
  if(id!==ksRun||!body.isConnected)return;
  while(r.children.length>1)r.firstElementChild.remove();r.insertAdjacentHTML('beforeend',ksLens(k));const [a,b]=r.children;let done=false;
  const swap=()=>{if(done)return;done=true;im.onerror=()=>im.remove();c.replaceChildren(...(im.complete&&!im.naturalWidth?[]:[im]));top.className='ks-top rl-'+KSYM[k][5]};
  // half a turn on one Hand-off curve: the card changes at 90°, when it is edge-on. The lens strip follows 2 frames (33 ms) behind
  await play(620,t=>{if(id!==ksRun)return;const d=180*HAND(clamp01(t/580)),q=HAND(clamp01((t-33)/580));if(d>=90)swap();
    c.style.transform=`perspective(900px) rotateY(${d<90?d:d-180}deg)`;a.style.transform=`translateX(${-100*q}%)`;b.style.transform=`translateX(${100-100*q}%)`});
  if(id!==ksRun)return;swap();c.style.transform='';a.remove();b.style.transform=''}

/* ---------- every card with one symbol: the ones he has, or a whole set with the gaps showing ---------- */
const KSYM_SORT=[['new','Newest'],['az','A to Z'],['set','By set']];
const KSYM_SET={me5:'Pitch Black',sv8:'Surging Sparks',sv5:'Temporal Forces',me2pt5:'Ascended Heroes',sv4pt5:'Paldean Fates',zsv10pt5:'Black Bolt',svp:'Scarlet & Violet promos',swsh12pt5:'Crown Zenith'};
let ksTab='mine',ksSort='new',ksSet='';
// one tile per different card, with how many copies. A tag-team card is saved under both Pokémon but is one card
function ksOwned(k){const G=new Map(),seen=new Set();for(const n in own)own[n].forEach((c,i)=>{const u=c.id+'~'+(c.copy||0);if(seen.has(u)||!ksIn(k,c.rarity,c.setId,c.number,c.total))return;seen.add(u);
  const g=G.get(c.id);if(g){g.n++;if((c.date||'')>(g.c.date||''))Object.assign(g,{c,no:+n,i})}else G.set(c.id,{c,no:+n,i,n:1})});return [...G.values()].sort((a,b)=>(b.c.date||'').localeCompare(a.c.date||''))}
const ksPic=(src,no)=>src?`<img src="${esc(src)}" alt="" loading="lazy" decoding="async">`:no?`<img class="partart" src="${ART(no)}" alt="" loading="lazy">`:'';
const ksCard=({c,no,i,n},set=true)=>`<button class="ks-k opencard" data-no="${no}" data-ksi="${i}" aria-label="${esc(c.name)}, ${esc(c.set||'')}${n>1?', you have '+n:''}"><span class="mv-im">${ksPic(c.photo||c.img,no)}</span>${n>1?`<em>×${n}</em>`:''}<b>${esc(c.name)}</b>${set?`<small>${esc(c.set||'')}</small>`:''}</button>`;
// blocks of 30 so the phone only draws what is on screen
const ksGrid=(L,f)=>{let h='';for(let i=0;i<L.length;i+=30)h+=`<div class="ks-cg">${L.slice(i,i+30).map(f).join('')}</div>`;return h};
function ksMineHTML(L){if(!L.length)return '<p class="hint">You don’t have one of these yet. Tap “Whole set” to see the ones to find.</p>';const chips=L.length>3?`<div class="filters">${KSYM_SORT.map(([v,l])=>`<button class="chip" data-kso="${v}" aria-pressed="${ksSort===v}">${l}</button>`).join('')}</div>`:'';
  if(ksSort==='set'&&chips){const S=new Map();L.forEach(x=>{const s=cardSet(x.c.setId);if(!S.has(s))S.set(s,[]);S.get(s).push(x)});
    const num=x=>parseInt(String(x.c.number).replace(/\D/g,''),10)||0;return chips+[...S.values()].sort((a,b)=>b.length-a.length).map(G=>`<h3 class="ks-sh">${esc(G[0].c.set||'Other cards')}<span>${G.length}</span></h3>${ksGrid(G.sort((a,b)=>num(a)-num(b)),x=>ksCard(x,false))}`).join('')}
  return chips+ksGrid(ksSort==='az'?[...L].sort((a,b)=>a.c.name.localeCompare(b.c.name,'en')):L,x=>ksCard(x))}
const ksHas=(k,s,N)=>!!N&&(k==='sec'?N.nums.some(g=>!g.pre&&ksIn('sec','',s,String(g.lo+g.hp.length-1),N.tot)):Object.keys(N.rar).some(r=>ksIn(k,r,s)));
// the sets he has started that hold this symbol, newest first, and always the set of the example card
function ksSets(k){const ex=cardSet('tdx-en-'+KSYM[k][3].split('/')[1]),A=new Map(albums().set.map(a=>[a.setId,a.name]));if(!A.has(ex))A.set(ex,KSYM_SET[ex]||'');
  return [...A].filter(([s])=>mvCan(s)&&(s===ex||ksHas(k,s,NMS.get(s)))).sort((a,b)=>(NMS.get(b[0])?.date||'').localeCompare(NMS.get(a[0])?.date||''))}
async function ksSetDraw(box,k,run){box.innerHTML='<div class="loading"><span class="ball"></span></div>';await nmLoad();const S=ksSets(k);if(!S.some(x=>x[0]===ksSet))ksSet=S[0][0];const sid=ksSet;let d=null;try{d=await mvLoad(sid)}catch(e){}
  if(!box.isConnected||!run())return;const nm=S.find(x=>x[0]===sid)[1]||d?.name||'';
  const pick=S.length>1?`<select class="ks-sel" aria-label="Choose a set">${S.map(([s,n])=>`<option value="${esc(s)}" ${s===sid?'selected':''}>${esc(n||(s===sid?nm:'')||mvMem.get(s)?.d?.name||'Another set')}</option>`).join('')}</select>`:`<h3 class="ks-sh">${esc(nm)}</h3>`;
  if(!d){box.innerHTML=pick+'<p class="hint">I couldn’t reach the card library just now. Check the internet and try again.</p><button class="ghost" data-ksr>Try again</button>';return}
  const M=mvCopies(sid),L=d.L.filter(x=>ksIn(k,x.r,sid,x.k,d.total)),ids=typeof OC!=='undefined'?new Set(OC.cards.map(c=>c.id)):new Set();
  const mine=x=>x.m?(M[x.k]||[]).length:[...x.v].some(v=>mvTick(sid,x,v))||ids.has(sid+'-'+x.k)?1:0,got=L.filter(mine).length;
  box.innerHTML=pick+(L.length?`<p class="ks-got"><b>${got}</b> of ${L.length} found</p>`+ksGrid(L,x=>{const h=x.m&&M[x.k]?.[0],n=mine(x);
    if(h)return ksCard({c:{...h.c,name:x.n},no:h.no,i:own[h.no].indexOf(h.c),n},false).replace('</b>',`</b><small>${esc(x.l)}</small>`);
    return `<button class="ks-k ${n?'':'no'}" data-ksb2="${x.i?esc(x.i)+'/high.webp':''}" aria-label="${esc(x.n)}, number ${esc(x.l)}, ${n?'you have it':'still to find'}"><span class="mv-im">${ksPic(x.i&&x.i+'/low.webp',x.m&&x.m[0])}</span><b>${esc(x.n)}</b><small>${esc(x.l)}</small></button>`}):'<p class="hint">No cards like this are listed for this set yet.</p>')}
function openSymbolCards(k){ksTab=ksOwned(k).length?'mine':'set';ksSet='';openSheet(KSYM[k][0]+' cards',body=>{const L=ksOwned(k),tot=L.reduce((s,x)=>s+x.n,0);let run=0;
  body.innerHTML=`<div class="ks-hd rl-${KSYM[k][5]}"><span class="ks-p">${ksSym(k)}</span><div><div class="mask"><span class="ks-ct">${tot?`${nmN(tot)} card${tot===1?'':'s'}`:'None yet'}</span></div><small>${KSYM[k][1]}${tot>L.length?`. ${nmN(L.length)} different ones`:''}</small></div></div>
   <div class="ks-seg"><button data-kst="mine">Mine</button><button data-kst="set">Whole set</button></div><div id="ksList"></div>`;
  const box=body.querySelector('#ksList'),draw=()=>{const id=++run;body.querySelectorAll('[data-kst]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kst===ksTab));if(ksTab==='mine')box.innerHTML=ksMineHTML(L);else return ksSetDraw(box,k,()=>id===run)};
  const wipe=()=>{if(!RM)box.animate([{clipPath:'inset(0 100% 0 0)',transform:'translateX(24px)'},{clipPath:'inset(0 0 0 0)',transform:'none'}],{duration:420,easing:'cubic-bezier(.2,0,0,1)'})};
  draw();riseIn(body.querySelector('.ks-hd'));
  body.onchange=e=>{if(e.target.matches('.ks-sel')){ksSet=e.target.value;draw()}};
  body.onclick=e=>{const q=s=>e.target.closest(s);let b;
    if(b=q('[data-kst]')){if(ksTab===b.dataset.kst)return;ksTab=b.dataset.kst;sfx?.('tap');draw();wipe()}else if(b=q('[data-kso]')){ksSort=b.dataset.kso;sfx?.('tap');draw();wipe()}else if(q('[data-ksr]'))draw();
    else if(b=q('[data-ksi]'))ksPin(+b.dataset.no,+b.dataset.ksi);else if((b=q('[data-ksb2]'))&&b.dataset.ksb2)vaultZoom(b.dataset.ksb2)}})}
// A Pokémon normally opens on his favourite card of it. From this page it opens on the card he tapped, and his favourite
// goes back when the card is put down, unless he picked another one while it was open.
let ksHeld=null;
function ksPin(no,i){if(open||busy)return;const L=own[no]||[];ksHeld={no,i,had:no in fav,was:L[Math.min(fav[no]||0,L.length-1)],s:SAVES};fav[no]=i}
const _ctKs=closeTile;closeTile=async function(){const r=await _ctKs();if(open||!ksHeld)return r;const H=ksHeld;ksHeld=null;
  if(fav[H.no]===H.i){if(H.had)fav[H.no]=Math.max(0,(own[H.no]||[]).indexOf(H.was));else delete fav[H.no]}
  if(SAVES!==H.s){save();if($('#ksList'))refreshSheet()}return r};

/* ---------- ways in: Trainer > Explore, the Add page, and the rarity on the back of any card ---------- */
TP_TILES['pc-symbols']=['more',561,'#e0a52a','#4a2b06',1];
const _tbKs=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-symbols'))g.insertAdjacentHTML('beforeend','<button class="pcard pc-symbols" data-fn="openSymbols"><b>Card symbols</b><span>What the stars and shapes mean</span></button>');_tbKs()};
$('#v-add .howto')?.insertAdjacentHTML('afterend',`<button class="ks-door" data-fn="openSymbols"><span class="ks-p">${ksSym('com')}${ksSym('unc')}${ksSym('rare')}</span><b>What do the symbols mean?</b><span class="chev" aria-hidden="true">›</span></button>`);
const _bhKs=backHTML;backHTML=function(p){const h=_bhKs(p),o=(own[p.no]||[]).length&&topCard(p.no),k=o&&ksOf(o.rarity,o.setId);
  return k?h.replace(/<span class="(rl-chip [^"]*in-back)">(.*?)<\/span>/,(m,c,t)=>`<button class="${c} ks-back" data-ksb="${k}" aria-label="${esc(o.rarity)}. What does the symbol mean?">${t}<u>What’s this?</u></button>`):h};
$('#stage').addEventListener('click',e=>{const b=e.target.closest('[data-ksb]');if(!b)return;e.stopPropagation();const k=b.dataset.ksb;
  if(typeof open!=='undefined'&&open){closeTile();setTimeout(()=>openSymbols(k),380)}else openSymbols(k)},true); // put the card down first
