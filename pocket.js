'use strict';
/* pocket.js: a pocket swap list on paper, for school, where there is no phone.
   One A4 sheet, folded twice, is the size of a playing card box: four quarters that never print across a fold.
     1 how it works   2 I can swap (his spares, with their stars)   3 I'm looking for   4 room to write down swaps
   ON THE PAPER: his nickname or first name, nothing else about him. No prices, no surname, no codes, no links.
   He picks what goes on it. A grown-up opens the print page (same maths question as My Card Book).
   Paints with the pen from ybpages.js and makes the PDF with ybPdf (yearbook.js). Names start pk. */
const PK_N=12; // three across and four down fit one quarter with pictures 27 mm wide
const pkName=()=>{fbLoad();return FB.me.nick||fbName((prof.name||'').trim().split(/\s+/)[0])||'Trainer'};
// the wish list first, then the next member of a family he has started
function pkWants(){const W=tgWish().map(byNo),s=new Set(W.map(p=>p.no)),F=DEX.filter(p=>!has(p.no)&&!s.has(p.no)&&(p.from&&has(p.from)||(kids[p.no]||[]).some(has)));return [...W,...F].slice(0,36)}
function openPocket(){openSheet('Pocket swap list',body=>{const S=tgSpares().slice(0,60),W=pkWants(),sel={s:new Set(S.slice(0,PK_N).map(x=>x.no)),w:new Set(W.slice(0,PK_N).map(p=>p.no))};
  if(!S.length&&!W.length){body.innerHTML='<p class="sub">Add some cards first. When you have two of the same Pokémon, the second one is a spare you can swap.</p>';return}
  const grid=(k,L)=>`<div class="pk-g" data-k="${k}">${L.map((x,i)=>`<button class="${k}" data-no="${x.no}" ${i>=PK_N&&'hidden'||''}>${k==='s'?thumb(x.c,x.no):`<img src="${ART(x.no)}" alt="" loading="lazy">`}<b>${esc(byNo(x.no).name)}</b>${k==='s'?`<small>${stars(x.v)}</small>`:''}</button>`).join('')}</div>${L.length>PK_N?`<button class="ghost" data-more="${k}">Show ${L.length-PK_N} more</button>`:''}`;
  body.innerHTML=`<p class="sub">A list to print, fold up and take to school. Pick up to ${PK_N} of each.</p>
   <h3 class="tp-h">I can swap <span data-n="s"></span></h3>${S.length?grid('s',S):'<p class="hint">No spares yet. You can still print what you’re looking for.</p>'}
   <h3 class="tp-h">I’m looking for <span data-n="w"></span></h3>${W.length?grid('w',W):'<p class="hint">Your wish list is empty.</p>'}<button class="cta pk-go">Make my list</button>`;
  const paint=()=>{body.querySelectorAll('.pk-g button').forEach(b=>b.setAttribute('aria-pressed',sel[b.parentNode.dataset.k].has(+b.dataset.no)));body.querySelectorAll('[data-n]').forEach(n=>{n.textContent=`${sel[n.dataset.n].size} of ${PK_N}`})};paint();
  body.addEventListener('click',e=>{const m=e.target.closest('[data-more]');if(m){m.previousElementSibling.querySelectorAll('[hidden]').forEach(b=>{b.hidden=false});m.remove();return}
    const b=e.target.closest('.pk-g button');if(b){const s=sel[b.parentNode.dataset.k],n=+b.dataset.no;if(s.has(n))s.delete(n);else if(s.size>=PK_N){toast(`Only ${PK_N} fit. Take one off first`);return}else s.add(n);sfx?.('tap');buzz(6);paint();return}
    if(e.target.closest('.pk-go')){if(!sel.s.size&&!sel.w.size){toast('Pick at least one card');return}pkGate({s:S.filter(x=>sel.s.has(x.no)),w:W.filter(p=>sel.w.has(p.no))})}})})}
function pkGate(P){const a=6+rnd(4),b=6+rnd(4);openSheet('Print my list',body=>{body.innerHTML=`<p class="sub">Ask a grown-up to help with this part. What is ${a} × ${b}?</p><form class="find"><input class="search" inputmode="numeric" placeholder="Answer" aria-label="Answer"><button class="go" type="submit">Open</button></form><p class="hint" role="status"></p>`;
  body.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(+body.querySelector('input').value===a*b)openSheet('Print my list',B=>pkOut(B,P),{replace:true});else body.querySelector('.hint').textContent='Not quite. Ask a grown-up to help.'})})}

/* ---------- the sheet ---------- */
async function pkPaint(P,k=YB_DPI/150){try{await Promise.all(['700 90px "Inter Tight"','600 40px "Inter Tight"'].map(f=>document.fonts.load(f)))}catch(e){}
  const cv=document.createElement('canvas');cv.width=Math.round(YB_W*k);cv.height=Math.round(YB_H*k);const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.scale(k,k);g.imageSmoothingQuality='high';
  const p=ybPen(g),QW=YB_W/2,QH=YB_H/2,m=44,RED='#d42339',GRN='#0f7a55',BLU='#2456d6',nm=pkName();
  const star=(x,y,v,r,c='#c98a00')=>{g.fillStyle=c;for(let i=0;i<v;i++){rlStar(g,x+(i-(v-1)/2)*r*2.3,y,r,r*.45,5);g.fill()}};
  // folds: short dashes at the edges only, so nothing is printed along a crease
  g.strokeStyle='#b9c0ce';g.lineWidth=2;[[QW,0,QW,26],[QW,YB_H-26,QW,YB_H],[0,QH,26,QH],[YB_W-26,QH,YB_W,QH]].forEach(([a,b,c,d])=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()});
  // 1 · front
  const bx=QW/2,by=236,R=112;g.save();g.beginPath();g.arc(bx,by,R,0,7);g.clip();g.fillStyle='#fff';g.fillRect(bx-R,by-R,2*R,2*R);g.fillStyle='#e8303f';g.fillRect(bx-R,by-R,2*R,R);g.fillStyle=YB_INK;g.fillRect(bx-R,by-10,2*R,20);g.restore();
  g.lineWidth=10;g.strokeStyle=YB_INK;g.beginPath();g.arc(bx,by,R,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(bx,by,36,0,7);g.fill();g.stroke();
  p.text(`${nm}${/s$/i.test(nm)?'’':'’s'}`,bx,442,52,{w:700,a:'center',max:QW-2*m});p.text('swap list',bx,508,66,{w:700,a:'center',track:-.035});p.text(new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),bx,556,25,{c:YB_GREY,a:'center'});
  p.text('How to swap fairly',m,636,30,{w:700});[[1,'Common card'],[2,'Rare card'],[3,'Ultra rare card']].forEach(([v,t],i)=>{star(m+54,682+i*42,v,14);p.text(t,m+124,692+i*42,25)});p.para('Swap cards with the same stars. Special cards get one more star.',m,822,QW-2*m,21,{c:YB_GREY,lines:2});
  // 2 and 3 · three by four
  const cells=async(x0,y0,t,col,L,draw,none)=>{p.box(x0+m,y0+38,QW-2*m,66,16,col);p.text(t,x0+QW/2,y0+83,36,{w:700,c:'#fff',a:'center'});if(!L.length){p.para(none,x0+m+20,y0+190,QW-2*m-40,27,{c:YB_GREY});return}
    const cw=(QW-2*m)/3,ch=(QH-134)/4;await Promise.all(L.slice(0,PK_N).map((c,i)=>draw(c,x0+m+(i%3+.5)*cw,y0+122+Math.floor(i/3)*ch,cw,ch)))};
  await cells(QW,0,'I can swap',GRN,P.s,async(s,cx,y,cw)=>{const w=91;await p.card({...s.c,no:s.no,name:s.c.name||byNo(s.no).name},cx-w/2-14,y,w);star(cx+w/2+6,y+64,0,9);g.save();g.translate(cx+w/2+4,y+63);g.rotate(Math.PI/2);star(0,0,s.v,11);g.restore();p.text(s.c.name||byNo(s.no).name,cx,y+152,19,{w:700,a:'center',max:cw-8});p.text(s.c.number?`${s.c.set||''} ${s.c.number}`.trim():s.c.set||'',cx,y+172,14.5,{c:YB_GREY,a:'center',max:cw-8,track:0})},'No spares yet.');
  await cells(0,QH,'I’m looking for',RED,P.w,async(q,cx,y,cw)=>{const a=await xrPic(ART(q.no));p.box(cx-66,y,132,132,20,(tc(q.types[0])[0]||'#888')+'2e');if(a)g.drawImage(a,cx-58,y+8,116,116);p.text(q.name,cx,y+154,19,{w:700,a:'center',max:cw-8});p.text('No. '+String(q.no).padStart(4,'0'),cx,y+173,14.5,{c:YB_GREY,a:'center',track:0})},'Ask what they have!');
  // 4 · swaps to write in
  p.box(QW+m,QH+38,QW-2*m,66,16,BLU);p.text('Swaps we agreed',QW+QW/2,QH+83,36,{w:700,c:'#fff',a:'center'});
  for(let i=0;i<4;i++){const y=QH+158+i*158,x=QW+m,e=YB_W-m;p.box(x-10,y-34,e-x+20,140,14,'#eef2fb');p.text('My',x+6,y,23,{w:700});p.line(x+50,y+5,e-6,'#7f8aa3');p.text('for their',x+6,y+42,23,{w:700});p.line(x+110,y+47,e-6,'#7f8aa3');p.text('with',x+6,y+84,23,{w:700});p.line(x+64,y+89,e-6,'#7f8aa3')}
  p.text('Check with both grown-ups first.',QW+QW/2,YB_H-46,23,{c:YB_GREY,a:'center'});return cv}
async function pkOut(body,P){body.innerHTML='<p class="sub" role="status">Making your list…</p>';let cv,pdf;try{cv=await pkPaint(P);pdf=await ybPdf([{b:await cmToBlob(cv,'image/jpeg',.9),w:cv.width,h:cv.height}],'Swap list')}catch(e){console.error(e);body.innerHTML='<p class="sub">The list could not be made this time. Go back and have another go.</p>';return}
  if(!body.isConnected)return;const name='swap-list.pdf',file=new File([pdf],name,{type:'application/pdf'}),can=!!navigator.canShare?.({files:[file]}),url=URL.createObjectURL(pdf);setTimeout(()=>URL.revokeObjectURL(url),18e5);
  body.innerHTML=`<p class="sub">One A4 page. Print it, then fold it in half twice.</p><img class="pk-pg" alt="My swap list" src="${cv.toDataURL('image/jpeg',.8)}">${can?'<button class="cta">Print, save or share</button>':''}<a class="${can?'ghost':'cta'} yb-dl" href="${url}" download="${name}">Save the list</a><p class="hint">${can?'Choose Print from the list.':'Open the saved file and choose Print.'} Pick A4 and colour. It has a first name or nickname on it, and nothing else about you.</p>`;
  body.querySelector('button.cta')?.addEventListener('click',async()=>{try{await navigator.share({files:[file]})}catch(e){if(e?.name!=='AbortError')toast('That did not work. Try Save the list instead')}})}
