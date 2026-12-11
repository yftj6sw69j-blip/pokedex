/* Put-away list, sorted binder by binder.
   Every card he adds joins the list by itself. The list splits into a coloured stack per binder
   (sort the pile into stacks first), then page order inside each binder, so each binder is opened once, front to back. */
const BN_COL=['#ff5a5f','#3d8bff','#3ddc84','#b06bff','#ff9f1c','#17c3b2'];
const bnCol=b=>BN_COL[(b-1)%BN_COL.length];
function bnToPile(n){if(!n||typeof BD==='undefined')return;const it=BD.pile.find(x=>x.n===n);if(it){if(it.done){it.done=false}}else BD.pile.push({n,done:false});bSave()}
// every add, one at a time or from a scanned pile, goes on the list
if(typeof afterCatch==='function')afterCatch=(function(prev){return async function(p,card,lb,la){try{bnToPile(p.no)}catch(e){}return prev(p,card,lb,la)}})(afterCatch);
if(typeof pileAdd==='function'){const _paB3=pileAdd;pileAdd=function(c){const r=_paB3(c);try{const n=c.nationalPokedexNumbers?.[0];if(n&&has(n))bnToPile(n)}catch(e){}return r}}

function bnGroups(L){const G={};L.forEach(x=>{(G[x.w.b]=G[x.w.b]||[]).push(x)});return Object.keys(G).map(Number).sort((a,b)=>a-b).map(b=>({b,L:G[b]}))}
bPile=function(){const ul=$('#bdPile');if(!ul)return;bLayout();const bx=bBinders()>1;
  const L=BD.pile.map(x=>({...x,w:bWhere(x.n)})).sort((a,b)=>a.done-b.done||a.w.g-b.w.g||a.w.slot-b.w.slot);
  if(!L.length){ul.innerHTML='<li class="bd-none">Nothing to put away. Cards you add will show up here.</li>';$('#bdPileBtns').innerHTML='';return}
  const todo=L.filter(x=>!x.done),G=bnGroups(todo);
  const row=(x,prev)=>{let note='';if(prev&&!x.done){const t=bSpread(x.w.p)-bSpread(prev.p);note=t===0?'same open pages':`turn ${t} more`}const p=byNo(x.n);
    return `<li class="${x.done?'done':''}" style="--bc:${bnCol(x.w.b)}"><span class="bd-pos">${bx?`<i class="b3-b">B${x.w.b}</i>`:''}p${x.w.p}<small>pocket ${x.w.slot}</small></span>
     <button class="bd-ptx" data-bn="${x.n}"><span class="bd-pa ${has(x.n)?'':'missing'}" style="${bVars(x.n)}"><img class="art" src="${ART(x.n)}" alt="" loading="lazy"></span><span><span class="t1">${esc(p.name)}</span><span class="t2">${bSide(x.w.p)} page, ${bSpot(x.w)}${note?' · '+note:''}</span></span></button>
     <button class="bd-tick" data-bt="${x.n}" aria-label="${x.done?'Undo':'Done'}: ${esc(p.name)}"><span class="ball"></span></button></li>`};
  let html='';
  if(bx&&G.length)html+=`<li class="b3-stacks"><b>First, sort your pile into ${G.length} stack${G.length===1?'':'s'}</b><span class="b3-sr">${G.map(g=>`<span class="b3-st" style="--bc:${bnCol(g.b)}"><i>${g.L.length}</i><em>Binder ${g.b}</em></span>`).join('')}</span></li>`;
  G.forEach(g=>{if(bx)html+=`<li class="b3-h" style="--bc:${bnCol(g.b)}"><span class="b3-hb">Binder ${g.b}</span><span>${g.L.length} card${g.L.length===1?'':'s'} · pages ${g.L[0].w.p}–${g.L[g.L.length-1].w.p}</span></li>`;let prev=null;g.L.forEach(x=>{html+=row(x,prev);prev=x.w})});
  const done=L.filter(x=>x.done);if(done.length){html+=`<li class="b3-h b3-dh"><span>Put away ✓</span><span>${done.length}</span></li>`;done.forEach(x=>{html+=row(x,null)})}
  ul.innerHTML=html;
  $('#bdPileBtns').innerHTML=`<span class="muted">${todo.length} to put away</span><button class="ghost" id="bdClrDone">Remove done</button><button class="ghost" id="bdClrAll">Empty list</button>`};
// the sheet text: the list now fills itself
if(typeof openBinder==='function'){const _obB3=openBinder;openBinder=function(n){const r=_obB3(n);setTimeout(()=>{const ul=$('#bdPile');const h=ul?.previousElementSibling,s=h?.previousElementSibling;
  if(h&&h.classList.contains('hint'))h.innerHTML='Every card you add lands here. They\'re sorted binder by binder, then page by page, so you open each binder once and go front to back. Tap the ball when it\'s in.';
  if(s&&s.classList.contains('sec'))s.textContent='Cards to put away';bPile()},60);return r}}
function bnOpenPile(){openBinder();setTimeout(()=>{$('#bdPile')?.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})},450)}

// after scanning a pile: show which binder each card goes in, straight away
if(typeof pileSummary==='function'){const _psB3=pileSummary;pileSummary=function(){const nos=[...new Set(pileList.map(x=>x.p.no))];const r=_psB3();
  setTimeout(()=>{const body=$('#sheet .sh-body');if(!body||$('#sheet .sh-title')?.textContent!=='Pile added!'||body.querySelector('.b3-where')||!nos.length)return;bLayout();
    const L=nos.map(n=>({n,w:bWhere(n)})).sort((a,b)=>a.w.g-b.w.g||a.w.slot-b.w.slot),G=bnGroups(L),bx=bBinders()>1;
    body.insertAdjacentHTML('beforeend',`<div class="b3-where"><div class="sec">Where they go</div>${G.map(g=>`<div class="b3-grp" style="--bc:${bnCol(g.b)}">${bx?`<div class="b3-gh"><span class="b3-hb">Binder ${g.b}</span><small>${g.L.length} card${g.L.length===1?'':'s'}</small></div>`:''}
      ${g.L.map(x=>`<div class="b3-gi"><img src="${ART(x.n)}" alt=""><b>${esc(byNo(x.n).name)}</b><span>page ${x.w.p} · pocket ${x.w.slot}</span></div>`).join('')}</div>`).join('')}
      <button class="cta b3-go" data-fn="bnOpenPile">📒 Open my put-away list</button></div>`);riseIn(body.querySelector('.b3-where'))},700);return r}}

/* the binder doors show how many cards are waiting to go in */
function bnBadge(){try{const n=BD.pile.filter(x=>!x.done).length,h=$('#v-home .bd-home small');if(h)h.textContent=n?`${n} card${n===1?'':'s'} to put away, sorted by binder`:'Find any card\'s page and pocket in the binder';
  const b=$('#v-dex .bd-open');if(b){b.dataset.n=n||'';b.classList.toggle('b3-has',!!n)}}catch(e){}}
bnBadge();if(typeof bSave==='function'){const _bsB3=bSave;bSave=function(){const r=_bsB3();bnBadge();return r}}
