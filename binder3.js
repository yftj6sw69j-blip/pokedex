/* binder3.js: a colour for each binder, and "Where they go" after a pile of new cards is scanned.
   Cards waiting to go into the real binder live in sortpile.js. Nothing joins that pile unless he puts it there. */
const BN_COL=['#ff5a5f','#3d8bff','#3ddc84','#b06bff','#ff9f1c','#17c3b2'];
const bnCol=b=>BN_COL[(b-1)%BN_COL.length];
function bnGroups(L){const G={};L.forEach(x=>{(G[x.w.b]=G[x.w.b]||[]).push(x)});return Object.keys(G).map(Number).sort((a,b)=>a-b).map(b=>({b,L:G[b]}))}

// after scanning a pile: show which binder each card goes in, straight away
if(typeof pileSummary==='function'){const _psB3=pileSummary;pileSummary=function(){const cards=pileList.map(x=>x.card),nos=[...new Set(pileList.map(x=>x.p.no))];const r=_psB3();
  setTimeout(()=>{const body=$('#sheet .sh-body');if(!body||$('#sheet .sh-title')?.textContent!=='Pile added!'||body.querySelector('.b3-where')||!nos.length)return;bLayout();
    const L=nos.map(n=>({n,w:bWhere(n)})).sort((a,b)=>a.w.g-b.w.g||a.w.slot-b.w.slot),G=bnGroups(L),bx=bBinders()>1,left=cards.filter(c=>!FP.cards.some(x=>x.id===c.id));
    body.insertAdjacentHTML('beforeend',`<div class="b3-where"><div class="sec">Where they go</div>${G.map(g=>`<div class="b3-grp" style="--bc:${bnCol(g.b)}">${bx?`<div class="b3-gh"><span class="b3-hb">Binder ${g.b}</span><small>${g.L.length} card${g.L.length===1?'':'s'}</small></div>`:''}
      ${g.L.map(x=>`<div class="b3-gi"><img src="${ART(x.n)}" alt=""><b>${esc(byNo(x.n).name)}</b><span>page ${x.w.p} · pocket ${x.w.slot}</span></div>`).join('')}</div>`).join('')}
      <button class="cta b3-go">${left.length?'Put these in my sorting pile':'Back to my sorting pile'}</button></div>`);
    body.querySelector('.b3-go').addEventListener('click',()=>{left.forEach(c=>fpAdd(c));if(sheetStack[sheetStack.length-2]?.title===FP_TITLE)backSheet();else openSheet(FP_TITLE,fpPage,{replace:true})});riseIn(body.querySelector('.b3-where'))},700);return r}}
