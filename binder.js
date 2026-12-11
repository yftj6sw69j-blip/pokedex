'use strict';
/* binder.js: where each Pokémon lives in the real card binder.
   Search a Pokémon (or the name off a card) → binder, page, pocket and side, shown on the open binder
   with the same artwork / silhouettes as the Pokédex. Counts pages to flick from the last lookup,
   sorts a pile of new cards into binder order, and keeps the binder's layout settings.
   Saved on this device only (key pokedex.binder.v1). Motion: house curves, wipes and slides, no fades. */
const BINDER_KEY='pokedex.binder.v1';
const BD={pockets:9,ppb:0,gb:false,p1r:true,pile:[],hist:[],cur:0};
try{const s=JSON.parse(localStorage.getItem(BINDER_KEY)||'{}');
  if([4,9,12].includes(s.pockets))BD.pockets=s.pockets;if(Number.isInteger(s.ppb)&&s.ppb>=0)BD.ppb=s.ppb;
  if(typeof s.gb==='boolean')BD.gb=s.gb;if(typeof s.p1r==='boolean')BD.p1r=s.p1r;
  const ok=n=>Number.isInteger(n)&&n>=1&&n<=1025;
  if(Array.isArray(s.pile))BD.pile=s.pile.filter(x=>x&&ok(x.n)).map(x=>({n:x.n,done:!!x.done}));
  if(Array.isArray(s.hist))BD.hist=s.hist.filter(ok).slice(0,8);if(ok(s.cur))BD.cur=s.cur}catch(e){}
function bSave(){try{localStorage.setItem(BINDER_KEY,JSON.stringify(BD))}catch(e){}}

/* ---------- layout maths ---------- */
const B_ENDS=[151,251,386,493,649,721,809,905,1025];
const bGen=n=>B_ENDS.findIndex(x=>n<=x)+1,bGenStart=g=>g===1?1:B_ENDS[g-2]+1;
let BLOC=[],BPAGES=[];
function bLayout(){BLOC=[null];BPAGES=[];let g=0,s=0;const P=BD.pockets;
  for(let n=1;n<=1025;n++){if(n>1&&(s===P||(BD.gb&&bGenStart(bGen(n))===n))){g++;s=0}
    (BPAGES[g]=BPAGES[g]||Array(P).fill(0))[s]=n;BLOC[n]={g,s};s++}}
const bCols=()=>BD.pockets===9?3:BD.pockets===12?4:2;
function bWhere(n){const {g,s}=BLOC[n],cols=bCols(),B=BD.ppb>0?BD.ppb:1e9;
  return {b:Math.floor(g/B)+1,p:g%B+1,slot:s+1,r:Math.floor(s/cols),c:s%cols,cols,rows:BD.pockets/cols,g}}
const bSide=p=>BD.p1r?(p%2?'right':'left'):(p%2?'left':'right');
const bSpread=p=>BD.p1r?Math.floor(p/2):Math.floor((p-1)/2);
const bSpreadPages=i=>BD.p1r?[i*2,i*2+1]:[i*2+1,i*2+2];
const bBinders=()=>BD.ppb>0?Math.ceil(BPAGES.length/BD.ppb):1;
const bPagesIn=b=>BD.ppb>0?Math.min(BD.ppb,BPAGES.length-(b-1)*BD.ppb):BPAGES.length;
const B_ROW={2:['top','bottom'],3:['top','middle','bottom']};
const B_COL={2:['left','right'],3:['left','middle','right'],4:['far left','second from left','second from right','far right']};
const bSpot=w=>`${B_ROW[w.rows][w.r]} row, ${B_COL[w.cols][w.c]}`;

/* ---------- search: names, numbers, or the whole name off a card ---------- */
const bNorm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/♀/g,' f').replace(/♂/g,' m').replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
const B_DROP=/\b(mega|ex|gx|v|vmax|vstar|vunion|break|lv ?x|prime|star|radiant|shiny|alolan|galarian|hisuian|paldean|dark|light|shining|primal|tera|team rockets?)\b/g;
let BKEYS=null;
function bSearch(raw){if(!BKEYS)BKEYS=DEX.map(p=>bNorm(p.name));const t=bNorm(raw);if(!t)return[];
  if(/^\d+$/.test(t)){const n=+t;return n>=1&&n<=DEX.length?[n]:[]}
  const ex=BKEYS.indexOf(t);if(ex>=0)return[ex+1];const w=' '+t+' ';
  const inCard=BKEYS.map((k,i)=>[k,i]).filter(([k])=>w.includes(' '+k+' ')).sort((a,b)=>b[0].length-a[0].length).map(x=>x[1]+1);
  const st=t.replace(B_DROP,' ').replace(/\s+/g,' ').trim(),terms=[...new Set([t,st].filter(Boolean))];
  const pre=BKEYS.map((k,i)=>[k,i]).filter(([k])=>terms.some(s=>k.startsWith(s))).map(x=>x[1]+1);
  const sub=BKEYS.map((k,i)=>[k,i]).filter(([k])=>terms.some(s=>s.length>2&&k.includes(s))).map(x=>x[1]+1);
  return[...new Set([...inCard,...pre,...sub])].slice(0,8)}

/* ---------- pieces ---------- */
const bVars=n=>{const p=byNo(n),c=tc(p.types[0]);return `--c:${c[0]};--d:${c[1]}`};
function bPocket(n,hit){const p=byNo(n),got=has(n);
  return `<button class="bd-pk ${got?'':'missing'} ${hit?'hit':''}" data-bn="${n}" style="${bVars(n)}" aria-label="${got?esc(p.name):'Not caught yet'}, number ${n}${hit?', this card':''}">
  <img class="art" src="${ART(n)}" alt="" loading="lazy" decoding="async"><span class="bd-no">${n}</span><span class="bd-nm">${got?esc(p.name):'???'}</span></button>`}
let bTap=null,bView=null,bSlide=0,bLast=-1,bHits=[],bSel=0;

function bRender(body){if(!body)return;body.innerHTML=`
  <div class="bd-find"><span class="ball" aria-hidden="true"></span><input class="bd-q" id="bdQ" type="search" autocomplete="off" enterkeyhint="search" placeholder="Type a Pokémon or the name on the card" aria-label="Pokémon name or number"><ul class="bd-list" id="bdList" role="listbox"></ul></div>
  <p class="hint" style="margin:8px 2px 0">"Mega", "ex", "Alolan" and trainer names are ignored. A number works too.</p>
  <div id="bdHero"></div><div class="bd-flick" id="bdFlick" hidden></div><div class="bd-recent" id="bdRecent"></div>
  <div class="sec">Your open binder</div>
  <div class="bd-nav"><button id="bdPv" aria-label="Previous pages">‹</button><span id="bdLbl"></span><button id="bdNx" aria-label="Next pages">›</button></div>
  <div class="bd-spread" id="bdSpread"></div>
  <p class="hint">Tap a pocket to see who lives there. Gold ring: this card. Silhouette: still to catch.</p>
  <div class="sec">Sort a pile of new cards</div>
  <p class="hint" style="margin-top:0">Look up each new card and tap <b>Add to pile</b>. They line up in binder order, so you go through the binder once, front to back.</p>
  <ul class="bd-pile" id="bdPile"></ul><div class="bd-prow" id="bdPileBtns"></div>
  <details class="bd-set"><summary>Binder settings</summary>
   <div class="bd-sg">
    <div><b>Pockets per page</b><div class="bd-seg" id="bdSegP"><button data-p="4">4</button><button data-p="9">9</button><button data-p="12">12</button></div></div>
    <label><b>Pages in each binder</b><input id="bdPpb" type="number" min="0" max="999" inputmode="numeric"><small>Count both sides of every sheet. A 360-card, 9-pocket binder has 40 pages. Use 0 if it's all one binder.</small></label>
    <label class="bd-chk"><input type="checkbox" id="bdGb"> Each generation starts on a fresh page</label>
    <label class="bd-chk"><input type="checkbox" id="bdP1r"> Page 1 is on the right when the binder opens</label>
   </div></details>
  <p class="hint">Assumes one card per Pokémon in Pokédex order, with spares kept elsewhere. Saved on this device.</p>`;
  bWire(body);bAll()}
function bAll(){bHero();bSpreadDraw();bPile();bSettings()}

function bPick(n,keep){BD.cur=n;$('#bdList')&&($('#bdList').innerHTML='');
  if(BD.hist[0]!==n){BD.hist=[n,...BD.hist.filter(x=>x!==n)].slice(0,8)}bSave();
  if(!keep){const nv=bWhere(n);bSlide=bView&&(nv.b!==bView.b||bSpread(nv.p)!==bSpread(bView.p))?(nv.g>bView.g?1:-1):0;bView=nv}
  bAll()}
function bHero(){const h=$('#bdHero');if(!h)return;const n=BD.cur;
  if(!n){h.innerHTML='<div class="bd-empty"><b>Which card are we sorting?</b>Search a Pokémon and its pocket lights up in the binder below.</div>';$('#bdFlick').hidden=true;bRecent();return}
  const p=byNo(n),w=bWhere(n),got=has(n),bx=bBinders()>1,inPile=BD.pile.some(x=>x.n===n),fresh=bLast!==n;bLast=n;
  const types=p.types.map(t=>`<span class="tpill" style="--c:${tc(t)[0]}">${tc(t)[3]}</span>`).join('');
  h.innerHTML=`<div class="bd-hero">
   <div class="bd-card ${got?'':'missing'} ${fresh?'wipe':''}" style="${bVars(n)}">${got?`<div class="fx fx-${tc(p.types[0])[2]}"></div>`:''}<span class="bd-no">${pad(n)}</span><img class="art" src="${ART(n)}" alt=""><span class="bd-cn">${got?esc(p.name):'???'}</span></div>
   <div class="bd-info"><div class="bd-name">${esc(p.name)}</div><div class="bd-types">${types}<span>Gen ${p.gen}</span></div>
    <div class="bd-stats">${bx?`<div class="stat"><b>${w.b}</b><span>Binder</span></div>`:''}<div class="stat"><b>${w.p}</b><span>Page</span></div><div class="stat"><b>${w.slot}</b><span>Pocket</span></div>${bx?'':`<div class="stat"><b>${bSide(w.p)==='left'?'Left':'Right'}</b><span>Side</span></div>`}</div></div></div>
   <p class="bd-say">${bx?`Binder <b>${w.b}</b>, page`:'Page'} <b>${w.p}</b> is the <b>${bSide(w.p)}-hand</b> page. It goes in the <b>${bSpot(w)}</b> pocket.</p>
   <p class="bd-status ${got?'got':''}">${got?'★ Already in your Pokédex, so a second card is a spare':'Not in your Pokédex yet. Add the card to catch it!'}</p>
   <button class="cta bd-addbtn" id="bdAddCard"><span class="ball" style="width:24px;height:24px" aria-hidden="true"></span>${got?`Add another ${esc(p.name)} card`:`Add my ${esc(p.name)} card`}</button>
   <button class="bd-pilebtn" id="bdPileAdd">${inPile?'In the pile ✓':'+ Add to pile'}</button>`;
  $('#bdPileAdd').onclick=()=>{if(!BD.pile.some(x=>x.n===n)){BD.pile.push({n,done:false});bSave();bHero();bPile()}else $('#bdPile').scrollIntoView({behavior:RM?'auto':'smooth',block:'center'})};
  // straight from the binder to adding the real card: close the sheet, open Add and find his cards
  $('#bdAddCard').onclick=async()=>{if(typeof sfx==='function')sfx('tap');await closeSheet(true);await go(2);
    const s=$('#search');if(s)s.value=p.name;find(p.name)};
  bFlick();bRecent()}
function bFlick(){const f=$('#bdFlick');if(!f)return;const H=BD.hist;
  if(H.length<2||H[0]!==BD.cur){f.hidden=true;return}f.hidden=false;
  const a=bWhere(H[1]),b=bWhere(H[0]),from=byNo(H[1]).name;let arrow,head,txt;
  if(a.b!==b.b){arrow='⇄';head=`Swap to binder ${b.b}`;txt=`${from} was in binder ${a.b}. Open binder ${b.b} at page ${b.p}.`}
  else{const d=b.p-a.p,t=Math.abs(bSpread(b.p)-bSpread(a.p));arrow=d===0?'•':d>0?'→':'←';
    head=d===0?'Same page':t===0?'Same open pages, other side':`${d>0?'Forward':'Back'} ${t} turn${t===1?'':'s'}`;
    txt=`From ${from} on page ${a.p} to page ${b.p}`+(d?` (${Math.abs(d)} page${Math.abs(d)===1?'':'s'} ${d>0?'on':'back'}).`:'.')}
  f.innerHTML=`<span class="bd-arw">${arrow}</span><div><b></b><small></small></div>`;f.querySelector('b').textContent=head;f.querySelector('small').textContent=txt}
function bRecent(){const r=$('#bdRecent');if(!r)return;const h=BD.hist.filter(n=>n!==BD.cur).slice(0,6);
  r.innerHTML=h.map(n=>`<button class="mini" data-bn="${n}" style="${bVars(n)}"><i class="${has(n)?'':'off'}"></i>${esc(byNo(n).name)}<em>p${bWhere(n).p}</em></button>`).join('')}
function bSpreadDraw(){const sp=$('#bdSpread');if(!sp)return;const total=bBinders();if(!bView)bView=bWhere(BD.cur||1);
  const b=Math.min(Math.max(bView.b,1),total),np=bPagesIn(b),lastI=bSpread(np);let i=Math.max(0,Math.min(bSpread(bView.p),lastI));
  const [lp,rp]=bSpreadPages(i),cols=bCols(),off=(b-1)*(BD.ppb>0?BD.ppb:0);
  const one=p=>{if(p<1||p>np)return`<div class="bd-pg blank">${p<1?'Inside cover':'End of binder'}</div>`;
    return`<div class="bd-pg" style="grid-template-columns:repeat(${cols},minmax(0,1fr))"><h3>Page ${p}</h3>`+(BPAGES[off+p-1]||[]).map(n=>n?bPocket(n,n===BD.cur):'<span class="bd-pk vacant"></span>').join('')+'</div>'};
  sp.className='bd-spread';sp.innerHTML=one(lp)+'<div class="bd-rings" aria-hidden="true">'+'<i></i>'.repeat(6)+'</div>'+one(rp);
  if(bSlide&&!RM){void sp.offsetWidth;sp.classList.add(bSlide>0?'in-r':'in-l')}bSlide=0;
  const shown=[lp,rp].filter(p=>p>=1&&p<=np);
  $('#bdLbl').textContent=(total>1?`Binder ${b} · `:'')+(shown.length===2?`Pages ${shown[0]}–${shown[1]}`:`Page ${shown[0]}`);
  $('#bdPv').disabled=i===0&&b===1;$('#bdNx').disabled=i===lastI&&b===total;
  const fp=Math.max(1,bSpreadPages(i)[BD.p1r?1:0]);bView={b,p:fp,g:off+fp-1}}
function bStep(dir){const np=bPagesIn(bView.b),i=bSpread(bView.p)+dir,lastI=bSpread(np);
  if(i<0){if(bView.b>1){const pb=bView.b-1;bView={b:pb,p:bPagesIn(pb)}}else return}
  else if(i>lastI){if(bView.b<bBinders())bView={b:bView.b+1,p:1};else return}
  else bView={b:bView.b,p:Math.max(1,bSpreadPages(i)[BD.p1r?1:0])};
  bSlide=dir;bSpreadDraw()}
function bPile(){const ul=$('#bdPile');if(!ul)return;const bx=bBinders()>1;
  const L=BD.pile.map(x=>({...x,w:bWhere(x.n)})).sort((a,b)=>a.w.g-b.w.g||a.w.slot-b.w.slot);
  if(!L.length){ul.innerHTML='<li class="bd-none">No cards in the pile yet.</li>';$('#bdPileBtns').innerHTML='';return}
  let prev=null;ul.innerHTML=L.map(x=>{let note='';
    if(prev&&!x.done){if(prev.b!==x.w.b)note=`swap to binder ${x.w.b}`;else{const t=bSpread(x.w.p)-bSpread(prev.p);note=t===0?'same open pages':`turn ${t} more`}}
    if(!x.done)prev=x.w;const p=byNo(x.n);
    return`<li class="${x.done?'done':''}"><span class="bd-pos">${bx?'B'+x.w.b+' ':''}p${x.w.p}<small>pocket ${x.w.slot}</small></span>
     <button class="bd-ptx" data-bn="${x.n}"><span class="bd-pa ${has(x.n)?'':'missing'}" style="${bVars(x.n)}"><img class="art" src="${ART(x.n)}" alt="" loading="lazy"></span><span><span class="t1">${esc(p.name)}</span><span class="t2">${bSide(x.w.p)} page, ${bSpot(x.w)}${note?' · '+note:''}</span></span></button>
     <button class="bd-tick" data-bt="${x.n}" aria-label="${x.done?'Undo':'Done'}: ${esc(p.name)}"><span class="ball"></span></button></li>`}).join('');
  const left=BD.pile.filter(x=>!x.done).length;
  $('#bdPileBtns').innerHTML=`<span class="muted">${left} to put away</span><button class="ghost" id="bdClrDone">Remove done</button><button class="ghost" id="bdClrAll">Empty pile</button>`}
function bSettings(){document.querySelectorAll('#bdSegP button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.p===BD.pockets));
  const pp=$('#bdPpb');if(pp&&document.activeElement!==pp)pp.value=BD.ppb;if($('#bdGb'))$('#bdGb').checked=BD.gb;if($('#bdP1r'))$('#bdP1r').checked=BD.p1r}
function bShowList(){const l=$('#bdList');if(!l)return;
  l.innerHTML=bHits.map((n,i)=>`<li><button role="option" data-bn="${n}" class="${i===bSel?'on':''}"><span class="bd-pa ${has(n)?'':'missing'}" style="${bVars(n)}"><img class="art" src="${ART(n)}" alt="" loading="lazy"></span><span class="nm">${esc(byNo(n).name)}</span><span class="num">${pad(n)}</span></button></li>`).join('')}
function bWire(body){const q=body.querySelector('#bdQ');
  q.addEventListener('input',()=>{bHits=bSearch(q.value);bSel=0;bShowList()});
  q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){bSel=Math.min(bSel+1,bHits.length-1);bShowList();e.preventDefault()}
    else if(e.key==='ArrowUp'){bSel=Math.max(bSel-1,0);bShowList();e.preventDefault()}
    else if(e.key==='Enter'){bHits=bSearch(q.value);if(bHits.length){bPick(bHits[bSel]||bHits[0]);q.blur()}}
    else if(e.key==='Escape')$('#bdList').innerHTML=''});
  // the sheet's body is shared by every sheet, so swap our one tap handler in (adding a new one on each open made ‹ › turn several pages per tap)
  if(bTap)body.removeEventListener('click',bTap);
  bTap=e=>{if(!body.querySelector('#bdSpread'))return;
    if(!e.target.closest('.bd-find'))$('#bdList').innerHTML='';
    const t=e.target.closest('[data-bt]');if(t){const it=BD.pile.find(x=>x.n===+t.dataset.bt);if(it){it.done=!it.done;bSave();bPile()}return}
    if(e.target.closest('#bdClrDone')){BD.pile=BD.pile.filter(x=>!x.done);bSave();bHero();bPile();return}
    if(e.target.closest('#bdClrAll')){BD.pile=[];bSave();bHero();bPile();return}
    if(e.target.closest('#bdPv')){bStep(-1);return}if(e.target.closest('#bdNx')){bStep(1);return}
    const sp=e.target.closest('#bdSegP button');if(sp){BD.pockets=+sp.dataset.p;bLayout();bView=null;bSave();bAll();return}
    const b=e.target.closest('[data-bn]');if(b){const inSp=!!b.closest('#bdSpread');bPick(+b.dataset.bn,inSp);if(!inSp){q.value='';$('#sheet').scrollTo({top:0,behavior:RM?'auto':'smooth'})}}};
  body.addEventListener('click',bTap);
  body.querySelector('#bdPpb').addEventListener('change',e=>{BD.ppb=Math.max(0,Math.min(999,parseInt(e.target.value,10)||0));bView=null;bSave();bAll()});
  body.querySelector('#bdGb').addEventListener('change',e=>{BD.gb=e.target.checked;bLayout();bView=null;bSave();bAll()});
  body.querySelector('#bdP1r').addEventListener('change',e=>{BD.p1r=e.target.checked;bView=null;bSave();bAll()})}

function openBinder(n){bLayout();if(n){BD.cur=n;if(BD.hist[0]!==n)BD.hist=[n,...BD.hist.filter(x=>x!==n)].slice(0,8);bSave()}
  bView=null;bLast=-1;openSheet('My binder',body=>bRender(body))}

/* entry points: a Binder button beside Map in the Pokédex, and a line after each new catch */
(function(){const rc=$('#v-dex .rowctl');if(rc){const b=document.createElement('button');b.className='mapbtn bd-open';b.textContent='📒';
  b.setAttribute('aria-label','My binder: find where cards go');b.addEventListener('click',()=>openBinder());rc.insertBefore(b,$('#sort'))}
  const cta=$('#v-home .cta');if(cta){const h=document.createElement('button');h.className='bd-home';
    h.innerHTML='<span class="bi" aria-hidden="true">📒</span><span><b>Where does it go?</b><small>Find any card\'s page and pocket in the binder</small></span><span class="chev" aria-hidden="true">›</span>';
    h.addEventListener('click',()=>openBinder());cta.after(h)}})();
if(typeof afterCatch==='function'){const _acB=afterCatch;afterCatch=async function(p,card,lb,la){const r=await _acB(p,card,lb,la);
  try{if((own[p.no]||[]).length===1){bLayout();const w=bWhere(p.no);setTimeout(()=>toast(`Binder: ${bBinders()>1?'binder '+w.b+', ':''}page ${w.p}, pocket ${w.slot}`),1500)}}catch(e){}
  return r}}
