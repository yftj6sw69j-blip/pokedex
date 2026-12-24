'use strict';
/* catch.js: picking or scanning a card, catching it in the ball, and digging up a treasure.
   JOURNEYS (MeFit motion rules: one object, one journey, no fades)
   Pick:  the card he tapped lifts out of the list (or out of the camera box) → turns over as it flies →
          light builds in its rarity colour → it turns back round and its own rarity burst goes off.
   Catch: the "Yes" button becomes the ball → it opens → the card turns to light and is pulled in →
          the ball drops, shakes three times, clicks shut → flies to the Pokédex tab.
   Dig:   three taps dig the mound away → the chest jumps out → lid opens → the card rises out of it.
   BATTERY: all drawn on fx.js canvases that stop when nothing moves. Nothing here loops forever. */

/* ---------- where it shows ---------- */
// the big card: its glow and the name of its rarity underneath
const _paintRl=paint;paint=function(p){_paintRl(p);const o=topCard(p.no);if(o)hero.dataset.rl=rlOf(o).k;else delete hero.dataset.rl;rlTag(open&&o)};
function rlTag(o){let t=$('#rlTag');if(!o||!o.rarity){t?.remove();return}if(!t){t=document.createElement('div');t.id='rlTag';stage.appendChild(t)}
  const C=cardRect();t.style.top=(C.y+C.h/2+16)+'px';t.innerHTML=`<div class="mask">${rlChip(o.rarity)}</div>`;t.classList.remove('in');void t.offsetWidth;t.classList.add('in')}
// opening a card: it lands, light sweeps over the foil, and the rarer ones throw their burst
const _openTileRl=openTile;openTile=async function(el){await _openTileRl(el);if(!open)return;const o=topCard(open.p.no);if(!o)return;rlTag(o);rlSweep(front);const L=rlOf(o);if(!L.n||RM)return;
  const C=cardRect(),S=fxStage(stage);rlBurst(S,{...L,n:Math.min(L.n,3)},C.x,C.y,C.w,C.h);rlDone(S)};
const _closeTileRl=closeTile;closeTile=async function(){if(open&&!busy)$('#rlTag')?.remove();const r=await _closeTileRl();if(!open)delete hero.dataset.rl;return r};
// take a canvas away once its last piece has landed
function rlDone(S){const t=setInterval(()=>{if(S.parts.length||S.draw)return;clearInterval(t);S.end()},400)}

/* ---------- the ball, drawn so it can open ---------- */
const CB_COL={poke:['#ff7a85','#e2283a','#8c0f1d'],great:['#7fb4ff','#2b6fe6','#123a86'],premier:['#ffffff','#e8eaf2','#a9afc2'],ultra:['#5a5d6b','#26272f','#0c0d12'],luxury:['#5b5248','#25211d','#0b0a08'],dusk:['#4fae72','#1f6b3a','#0b321a'],master:['#c89bff','#8437e0','#3f1280'],heal:['#ffd0ea','#ff6fb8','#a83274']};
// his ball from the Poké Mart, if he has one on
function cbCol(){const k=document.documentElement.dataset.ball||'poke';if(CB_COL[k])return CB_COL[k];const m=typeof MT_BALLS!=='undefined'&&MT_BALLS.find(b=>b[0]===k);return m&&/^#[0-9a-f]{6}$/i.test(m[4])&&/^#[0-9a-f]{6}$/i.test(m[5])?[m[4],m[5],fxShade(m[5],.5)]:CB_COL.poke}
function cbDraw(g,b){const {x,y,r,rot=0,op=0,lit=0,col='#ffffff',sx=1,sy=1}=b;if(r<=0)return;const C=cbCol();g.save();g.translate(x,y);g.rotate(rot);g.scale(sx,sy);
  const half=top=>{g.save();if(top){g.translate(-r,0);g.rotate(-op*1.05);g.translate(r,-op*r*.12)}else g.translate(0,op*r*.1);
    const l=g.createRadialGradient(-r*.35,top?-r*.5:r*.1,r*.1,0,0,r*1.15);if(top){l.addColorStop(0,C[0]);l.addColorStop(.5,C[1]);l.addColorStop(1,C[2])}else{l.addColorStop(0,'#ffffff');l.addColorStop(.6,'#e3e7f0');l.addColorStop(1,'#8f98ae')}
    g.fillStyle=l;g.beginPath();g.arc(0,0,r,top?Math.PI:0,top?TAU:Math.PI);g.closePath();g.fill();g.strokeStyle='#14151b';g.lineWidth=r*.05;g.stroke();g.fillStyle='#14151b';g.fillRect(-r,top?-r*.085:0,r*2,r*.085);
    if(top){g.fillStyle='#ffffff70';g.beginPath();g.ellipse(-r*.42,-r*.56,r*.26,r*.13,-.7,0,TAU);g.fill()}g.restore()};
  half(false);if(op>.01){g.globalCompositeOperation='lighter';const q=r*2.6*op;g.drawImage(fxGlow(col),-q,-q*.7,q*2,q*1.4);g.globalCompositeOperation='source-over'}half(true);
  if(op<.6){g.save();g.scale(1-op*.6,1);g.fillStyle='#14151b';g.beginPath();g.arc(0,0,r*.29,0,TAU);g.fill();g.fillStyle='#f4f6fb';g.beginPath();g.arc(0,0,r*.2,0,TAU);g.fill();g.fillStyle=lit?col:'#c4cad8';g.beginPath();g.arc(0,0,r*.12,0,TAU);g.fill();
    if(lit){g.globalCompositeOperation='lighter';const q=r*1.1*lit;g.drawImage(fxGlow(col),-q,-q,2*q,2*q)}g.restore()}
  g.restore()}

/* ---------- 1. pick or scan: the card itself comes to him ---------- */
let catching=null;const nope=$('#nope');
function cbRays(col){const d=document.createElement('div');d.className='fx-rays cb-rays';d.style.setProperty('--rc',col);const C=cardRect();d.style.left=C.x+'px';d.style.top=C.y+'px';stage.insertBefore(d,hero);
  d.animate([{transform:'rotate(0) scale(0)'},{transform:'rotate(26deg) scale(1)',offset:.14,easing:'cubic-bezier(.05,.7,.1,1)'},{transform:'rotate(74deg) scale(1)'}],{duration:RM?1:6500,easing:'cubic-bezier(.05,.7,.1,1)',fill:'forwards'});return d}
async function catchCard(src,card,snap){if(busy||catching)return;const p=byNo(card.no);if(!p)return;
  if(!card._dupOk&&(own[p.no]||[]).some(c=>c.id===card.id)){askCopy(src,card);return}delete card._dupOk;
  busy=true;catching=p;if(typeof hideUndo==='function')hideUndo();const isNew=!has(p.no),pre=preload(card.imgL),L=rlOf(card),c=tc(p.types[0]);
  const orb=src.querySelector?.('.pimg img')||src,r=snap?snap.r:orb.getBoundingClientRect(),C=cardRect(),w0=Math.max(20,r.width),h0=Math.max(20,r.height),a={x:r.left+w0/2,y:r.top+h0/2};
  stage.style.setProperty('--ox',a.x+'px');stage.style.setProperty('--oy',a.y+'px');stage.classList.add('on');
  hero.style.setProperty('--c',c[0]);hero.style.setProperty('--d',c[1]);hero.dataset.rl=L.k;
  const face=()=>{front.className='face front'+(card.imgL||card.photo?' has-photo':'');front.innerHTML=frontHTML(p,card)};
  front.style.transform='';if(snap){front.className='face front has-photo';front.innerHTML='';snap.cv.className='cardimg';front.appendChild(snap.cv)}else{face();const im=front.querySelector('.cardimg');if(im&&card.img)im.src=card.img} // the small picture he tapped is already loaded
  back.innerHTML='<span class="fx-ov cb-back"><span class="dr-back"></span></span>';
  orb.style.visibility='hidden';hero.hidden=false;setHero(a.x,a.y,w0,h0,8);const S=fxStage(stage);sfx?.('ball');
  // it lifts out on an arc and turns over on the way, dropping sparks of its type colour
  let last=0;await play(680,t=>{const u=t/680,q=springX(t/1000,.52,.1)+antic(u)*(1-u),pt=arcPoint(a,C,clamp01(q),.18);
    setHero(pt.x,pt.y,lerp(w0,C.w,q),lerp(h0,C.h,q),lerp(8,14,clamp01(q)),1,0,180*HAND(clamp01(u*1.1)));
    if(!RM&&t-last>28&&u<.75){last=t;for(let i=0;i<2;i++)fxAdd(S,'spark',pt.x+fxRnd(-w0/2,w0/2),pt.y+fxRnd(0,h0/2),fxRnd(-50,50),fxRnd(20,140),fxRnd(3,7),i?c[0]:'#ffffff',fxRnd(.4,.8),{drag:1})}});
  await pre;face(); // the full picture is ready before it turns round, so nothing pops in late
  // light gathers: the rarer the card, the longer it holds him
  let rays=null;const hold=[0,120,260,480,620,760,860][L.n];
  if(hold&&!RM){if(L.n>=3)rays=cbRays(L.c);for(let i=0;i<8+L.n*8;i++){const an=fxRnd(0,TAU),q=fxRnd(190,330),tt=fxRnd(.28,.5);fxAdd(S,'spark',C.x+Math.cos(an)*q,C.y+Math.sin(an)*q,-Math.cos(an)*q/tt,-Math.sin(an)*q/tt,fxRnd(3,6),i%2?L.c:L.c2,tt,{drag:0,delay:fxRnd(0,hold/1000*.6)})}
    if(L.n>=3)buzz([10,40,10,40,10]);await play(hold,t=>{const u=t/hold;setHero(C.x,C.y,C.w,C.h,14,1+.06*u,Math.sin(u*Math.PI*8)*u*(L.n>=3?3:1),180)})}
  // it turns back round and its own burst goes off
  const turns=L.n>=3?540:180,D=L.n>=3?1000:620,s0=hold&&!RM?1.06:1;let hit=false;
  await play(D,t=>{const q=springX(t/1000,L.n>=3?.72:.46,.08);setHero(C.x,C.y,C.w,C.h,14,lerp(s0,1,clamp01(q)),0,180+turns*q);if(!hit&&q>.84){hit=true;rlBurst(S,L,C.x,C.y,C.w,C.h);sfx?.(L.n>=3?'level':'flip');if(L.n>=3)buzz([30,40,60])}});
  setHero(C.x,C.y,C.w,C.h,14);back.innerHTML='';rlSweep(front);
  const xp=(isNew?100:20)+(card.tier==='r'?150:card.tier==='u'?400:0),line=`${esc(card.set||'')}${card.number?' · '+esc(card.number)+(card.total?'/'+esc(card.total):''):''}`,line2=`${isNew?'A new Pokémon!':'You have '+esc(p.name)+' already'} · +${xp} XP`;
  words.innerHTML=`${card.rarity?`<div class="mask"><span>${rlChip(card.rarity,'lg')}</span></div>`:''}<div class="mask"><span class="big">Is this your card?</span></div><div class="mask"><span class="small">${line}</span></div><div class="mask"><span class="small cb-xp">${line2}</span></div>`;
  // if the card and words don't fit, push the camera up so both stay on screen
  words.hidden=false;words.classList.remove('rise');const wordsH=words.offsetHeight+16,over=Math.max(0,C.y+C.h/2+18+wordsH+120-(innerHeight-16)),lift=Math.min(over,Math.max(0,C.y-C.h/2-14)),k=1-Math.max(0,over-lift)/C.h; // very small phones: the card shrinks too, so its top never leaves the screen
  const w1=C.w*k,h1=C.h*k,y1=C.y-C.h/2-lift+h1/2;
  words.style.top=(y1+h1/2+18)+'px';if(over){words.hidden=true;await play(300,t=>{const e=GLIDE(t/300),y=lerp(C.y,y1,e);setHero(C.x,y,lerp(C.w,w1,e),lerp(C.h,h1,e),14);if(rays)rays.style.top=y+'px'});C.y=y1;C.w=w1;C.h=h1;words.hidden=false}
  void words.offsetWidth;words.classList.add('rise');[...words.querySelectorAll('.mask>span')].forEach((s,i)=>s.style.setProperty('--i',i));
  const by=C.y+C.h/2+18+wordsH;done.textContent='Yes, it\'s mine!';done.style.top=by+'px';done.hidden=false;nope.textContent=snap?'No, show me others':'Not this one';nope.style.top=(by+58)+'px';nope.hidden=false;
  if(!RM)done.animate([{transform:'translateX(-50%) scale(0)'},{transform:'translateX(-50%) scale(1)'}],{duration:SP.snap.T*1250,easing:getComputedStyle(document.documentElement).getPropertyValue('--sp-snap').trim()||'ease-out'});
  catching={p,C,orb,card,a,w0,h0,isNew,xp,S,rays,L};busy=false}

// not his: the card shrinks back into its place in the list, nothing was added
nope.addEventListener('click',async e=>{e.stopPropagation();if(!catching||busy)return;busy=true;const {C,orb,S,rays}=catching;done.hidden=nope.hidden=words.hidden=true;stage.classList.remove('on');rays?.remove();S.parts.length=0;S.end();
  const r=orb.isConnected?orb.getBoundingClientRect():{left:C.x-20,top:innerHeight,width:40,height:56},b={x:r.left+r.width/2,y:r.top+r.height/2};
  await play(480,t=>{const q=HAND(t/480),pt=arcPoint({x:C.x,y:C.y},b,q,-.18);setHero(pt.x,pt.y,lerp(C.w,r.width,q),lerp(C.h,r.height,q),lerp(14,8,q))});
  hero.hidden=true;delete hero.dataset.rl;orb.style.visibility='';catching=null;busy=false;toast('No problem. Pick the card that matches yours')});

/* ---------- 2. "Yes, it's mine!": caught in the ball ---------- */
async function cbCatch({p,C,card,isNew,xp,S,rays,L}){const c=tc(p.types[0]),col=L.n>=2?L.c:c[0],br=done.getBoundingClientRect(),A={x:br.left+br.width/2,y:br.top+br.height/2},R=Math.min(46,C.w*.17),mid={x:C.x,y:C.y},floor=C.y+C.h*.34;
  done.hidden=nope.hidden=words.hidden=true;const b={x:A.x,y:A.y,r:R*.6,rot:0,op:0,lit:0,col};let live=true;S.draw=g=>{if(!live)return false;cbDraw(g,b);return false};
  // his tap hurries it along: time runs three times faster until the ball has clicked
  let rate=1;const hurry=()=>{rate=3};stage.addEventListener('pointerdown',hurry);
  const run=(D,f)=>new Promise(res=>{if(RM){f(D);S.kick();return res()}let T=0,l=performance.now();(function k(now){T=Math.min(D,T+Math.max(0,now-l)*rate);l=now;f(T);S.kick();T<D?requestAnimationFrame(k):res()})(l)});
  await run(420,t=>{const u=t/420,q=HAND(u),pt=arcPoint(A,mid,q,.2);b.x=pt.x;b.y=pt.y;b.r=lerp(R*.6,R,q);b.rot=TAU*q;b.op=springX(Math.max(0,t-300)/1000,.3,0)});b.rot=0;
  // the card turns to light from the ball outwards, then is pulled in
  const wh=document.createElement('i');wh.className='cb-light';wh.style.setProperty('--c',col);front.appendChild(wh);rays?.remove();sfx?.('catch');
  await run(300,t=>{const u=t/300;b.op=lerp(.4,1,GLIDE(u));wh.style.clipPath=`circle(${GLIDE(u)*82}% at 50% 50%)`});
  if(!RM)for(let i=0;i<26;i++){const an=fxRnd(0,TAU),q=fxRnd(110,230),tt=fxRnd(.25,.45);fxAdd(S,'spark',mid.x+Math.cos(an)*q,mid.y+Math.sin(an)*q,-Math.cos(an)*q/tt,-Math.sin(an)*q/tt,fxRnd(3,7),i%2?col:'#ffffff',tt,{drag:0,delay:fxRnd(0,.12)})}
  await run(380,t=>{const q=EXIT(t/380),st=1+.1*Math.sin(Math.PI*q);setHero(mid.x,mid.y,C.w,C.h,14,Math.max(.01,1-q),0,0,1/st,st);b.op=q<.8?1:1-(q-.8)/.2});
  hero.hidden=true;b.op=0;buzz(20);
  // drops, squashes on landing, one small bounce
  await run(420,t=>{const u=t/420,f=u<.55?(u/.55)**2:1-.12*Math.sin(Math.PI*(u-.55)/.45);b.y=lerp(mid.y,floor,f);const k=u>.5&&u<.72?Math.sin(Math.PI*(u-.5)/.22)*.1:0;b.sx=1/(1-k);b.sy=1-k});b.sx=b.sy=1;sfx?.('tap');
  for(let i=0;i<3;i++){await run(400,t=>{const u=t/400,q=Math.sin(TAU*Math.min(1,u/.72))*Math.sin(Math.PI*Math.min(1,u/.72));b.rot=q*.42;b.x=mid.x+q*R*.4;b.lit=u<.72?Math.sin(Math.PI*u/.72):0});buzz(8)}
  b.rot=0;b.x=mid.x;b.lit=1;sfx?.('pop');buzz([20,40,30]);
  if(!RM){for(let i=0;i<3;i++){const an=-Math.PI/2+(i-1)*.62;fxAdd(S,'star',b.x+Math.cos(an)*R*1.4,b.y+Math.sin(an)*R*1.4,Math.cos(an)*150,Math.sin(an)*150,20,'#ffe27a',.95,{drag:3})}
    for(let i=0;i<22+L.n*6;i++){const an=fxRnd(0,TAU),v=fxRnd(120,420);fxAdd(S,'spark',b.x,b.y,Math.cos(an)*v,Math.sin(an)*v,fxRnd(3,7),i%2?col:'#ffe27a',fxRnd(.4,.9),{drag:3})}}
  words.innerHTML=`<div class="mask"><span class="big ${L.n>=3?'gold':''}">${isNew?'Gotcha!':'Another one!'}</span></div><div class="mask"><span class="small">${isNew?esc(p.name)+' joined your Pokédex':'A new '+esc(p.name)+' card'} · +${xp} XP</span></div>`;
  words.style.top=(floor-R-150)+'px';words.hidden=false;words.classList.remove('rise');void words.offsetWidth;words.classList.add('rise');[...words.querySelectorAll('.mask>span')].forEach((s,i)=>s.style.setProperty('--i',i));
  await run(150,t=>{const k=Math.sin(Math.PI*t/150)*.09;b.sx=1+k;b.sy=1/(1+k)});b.sx=b.sy=1;await run(950,()=>{b.lit=.6});words.hidden=true;stage.removeEventListener('pointerdown',hurry);
  // one fact about it in numbers grows out of the ball (nums.js), then goes back in
  if(typeof nmMoment==='function')try{await nmMoment({p,card,L,S,x:b.x,y:b.y,r:R})}catch(err){console.error(err);stage.querySelectorAll('.nm-m').forEach(e=>e.remove())}
  // home: the ball flies to the Pokédex tab
  const tr=$('#tabDex').getBoundingClientRect(),to={x:tr.left+tr.width/2,y:tr.top+14},from={x:b.x,y:b.y};stage.style.setProperty('--ox',to.x+'px');stage.style.setProperty('--oy',to.y+'px');stage.classList.remove('on');rate=1;b.lit=0;
  await run(620,t=>{const u=t/620,q=HAND(u)+antic(u)*(1-u),pt=arcPoint(from,to,clamp01(q),.2);b.x=pt.x;b.y=pt.y;b.r=R*Math.max(0,1-clamp01(q)*.96);b.rot=-TAU*clamp01(q)});
  live=false;S.end();wh.remove()}
done.addEventListener('click',async e=>{e.stopPropagation();if(!catching||busy)return;busy=true;const K=catching,{p,orb,card}=K;
  const levelBefore=lvOf(xpOf(albums()));if(typeof snapTiers==='function')snapTiers();
  // saved before the animation starts, so closing the app half way never loses the card
  (own[p.no]=own[p.no]||[]).push(card);(card.also||[]).forEach(n=>{if(byNo(n)&&!(own[n]||[]).some(c=>sameCard(c,card)))(own[n]=own[n]||[]).push({...card,no:n,also:[]})});delete wish[p.no];save();
  try{await cbCatch(K)}catch(err){console.error(err);K.S.end();K.rays?.remove();done.hidden=nope.hidden=words.hidden=true;stage.classList.remove('on')}
  hero.hidden=true;delete hero.dataset.rl;orb.style.visibility='';const tab=$('#tabDex');tab.classList.remove('pop');void tab.offsetWidth;tab.classList.add('pop');
  if(typeof showUndo==='function')showUndo(p,card);
  if(gen&&gen!==p.gen){gen=p.gen;renderGens()}if(!['all','caught'].includes(filt)&&!p.types.includes(filt)){filt='all';renderFilters()}
  renderHome();renderGrid();$('#results').querySelectorAll('.pick').forEach(el=>{const c=found[+el.dataset.i];if(c&&c.id===card.id&&!el.querySelector('.have'))el.insertAdjacentHTML('beforeend','<span class="have">In your Pokédex</span>')});
  catching=null;busy=false;const levelAfter=lvOf(xpOf(albums()));
  if(typeof afterCatch==='function'&&await afterCatch(p,card,levelBefore,levelAfter))return;
  await go(1);await wait(240);const el=$(`.tile[data-no="${p.no}"]`);if(el){el.scrollIntoView({block:'center',behavior:RM?'auto':'smooth'});await wait(380);
    // ring of light opens out of the tile's centre (a mask, not a fade)
    const rv=document.createElement('div');rv.className='reveal';el.appendChild(rv);
    await play(700,t=>{const u=t/700,o=lerp(0,95,GLIDE(clamp01(u/.55))),i=lerp(0,95,GLIDE(clamp01((u-.2)/.8)));
      rv.style.clipPath=`circle(${o}% at 50% 44%)`;rv.style.setProperty('--in',i+'%')});rv.remove()}
  if(typeof celebrateAfter==='function')celebrateAfter(levelBefore,levelAfter);else if(levelAfter>levelBefore)toast(`Level up! You're now level ${levelAfter}`)});

/* ---------- scanned: the real card in the camera box becomes the card on screen ---------- */
let cbSnap=null;
function cbShoot(){const v=$('#scanner video'),box=$('#scanner .sc-card');if(!v||!v.videoWidth||!box)return null;const b=box.getBoundingClientRect(),vr=v.getBoundingClientRect(),s=Math.max(vr.width/v.videoWidth,vr.height/v.videoHeight),ox=(vr.width-v.videoWidth*s)/2,oy=(vr.height-v.videoHeight*s)/2; // object-fit: cover mapping
  const cv=document.createElement('canvas');cv.width=Math.round(b.width*1.5);cv.height=Math.round(b.height*1.5);cv.getContext('2d').drawImage(v,(b.left-vr.left-ox)/s,(b.top-vr.top-oy)/s,b.width/s,b.height/s,0,0,cv.width,cv.height);
  return {cv,r:{left:b.left,top:b.top,width:b.width,height:b.height},t:Date.now()}}
if(typeof scanHitFx==='function'){const _shCB=scanHitFx;scanHitFx=function(...x){try{if(scanMode==='add'&&!pileOn){cbSnap=cbShoot();const b=$('#scanner .sc-card');if(b&&cbSnap){const f=document.createElement('canvas');f.width=cbSnap.cv.width;f.height=cbSnap.cv.height;f.getContext('2d').drawImage(cbSnap.cv,0,0);f.className='cb-frame';b.prepend(f);setTimeout(()=>f.remove(),6000)}if(b&&!RM){const l=document.createElement('i');l.className='cb-beam';b.appendChild(l);l.animate([{transform:'translateY(0)'},{transform:`translateY(${b.clientHeight-64}px)`}],{duration:620,easing:'cubic-bezier(.2,0,0,1)'}).onfinish=()=>l.remove()}}}catch(e){cbSnap=null}return _shCB(...x)}}
// one clear answer: the card flies straight out of the camera box. Otherwise he picks from the list as before.
async function cbFromScan(sure){const s=cbSnap;cbSnap=null;if(!s||Date.now()-s.t>20000||!sure||!found.length)return;const el=$('#results .pick');if(!el)return;
  for(let i=0;i<20&&($('#scanner')&&!$('#scanner').hidden||busy);i++)await wait(60);if(cur!==2||busy||catching)return;catchCard(el,toEntry(found[0]),s)}
const _findCB=find;find=async function(q){const r=await _findCB(q);await cbFromScan(found.length===1);return r};
if(typeof findScanned==='function'){const _fsCB=findScanned;findScanned=async function(...x){const r=await _fsCB(...x);await cbFromScan(found.length===1||!!$('#results .pick.best-match'));return r}}

/* ---------- 3. Treasure found: dig it up ---------- */
const TF_CHEST=`<svg viewBox="0 0 240 170" class="tf-base"><defs><linearGradient id="tfw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8602a"/><stop offset="1" stop-color="#5a2b10"/></linearGradient><linearGradient id="tfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffcf3a"/><stop offset="1" stop-color="#b87400"/></linearGradient></defs>
  <path d="M10 66h220l-10 92a10 10 0 0 1-10 9H30a10 10 0 0 1-10-9z" fill="url(#tfw)"/><path d="M14 98h212M17 128h206" stroke="#3d1c08" stroke-width="3" opacity=".6"/><path d="M4 58h232v20H4zM18 158h204l-2 9H22z" fill="url(#tfg)"/><path d="M38 78h22l3 89H42zM180 78h22l-4 89h-21z" fill="url(#tfg)"/><g fill="#8a5600"><circle cx="50" cy="96" r="4"/><circle cx="52" cy="146" r="4"/><circle cx="190" cy="96" r="4"/><circle cx="188" cy="146" r="4"/></g>
  <rect x="98" y="62" width="44" height="50" rx="9" fill="url(#tfg)" stroke="#8a5600" stroke-width="3"/><circle cx="120" cy="82" r="7" fill="#3d1c08"/><path d="M117 84h6l3 16h-12z" fill="#3d1c08"/></svg>`;
const TF_LID=`<svg viewBox="0 0 240 74" class="tf-lid"><path d="M8 72V50C8 20 34 4 62 4h116c28 0 54 16 54 46v22z" fill="url(#tfw)"/><path d="M16 38h208" stroke="#3d1c08" stroke-width="3" opacity=".6"/><path d="M4 60h232v14H4zM36 74V14l22-9v69zM182 74V5l22 9v60z" fill="url(#tfg)"/><path d="M62 4h116c10 0 20 2 28 6H34c8-4 18-6 28-6z" fill="url(#tfg)"/></svg><svg viewBox="0 0 240 74" class="tf-in"><path d="M8 74V50C8 20 34 4 62 4h116c28 0 54 16 54 46v24z" fill="url(#tfg)"/><path d="M18 74V52c0-22 20-38 46-38h112c26 0 46 16 46 38v22z" fill="#7a1024"/><path d="M18 74V60h204v14z" fill="#3d0612"/></svg>`;
function treasureShow(card,g,xp){return new Promise(async res=>{const mega=g>=20,W=innerWidth,H=innerHeight,ov=document.createElement('div');ov.className='tf tz-found'+(mega?' mega':'');const L=rlOf(card),cols=mega?['#ffe27a','#ff7af5','#7ae0ff','#ffffff']:['#ffe27a','#ffffff','#ffb300'];
  // sizes: card up to 34% of the height, chest as wide as the card × 1.2, words under the chest
  const ch=Math.min(H*.36,W*.62*1.397,380),cw=ch/1.397,kw=Math.min(W*.72,cw*1.25),kh=kw*170/240,cy=H*.075+ch/2+12,ky=cy+ch/2-kh*.12,cx=W/2,gy=H*.6;
  ov.innerHTML=`<div class="fx-rays"></div><div class="tf-back" style="width:${kw}px;left:${cx-kw/2}px"></div><div class="tf-card" style="width:${cw}px;height:${ch}px;left:${cx-cw/2}px"><div class="tf-flip">${card.photo||card.imgL||card.img?`<img src="${esc(card.photo||card.imgL||card.img)}" alt="${esc(card.name)}">`:`<img class="partart" src="${ART(card.no)}" alt="${esc(card.name)}">`}${rlFoil(card)}</div></div>
    <div class="tf-chest" style="width:${kw}px;left:${cx-kw/2}px">${TF_CHEST}</div>
    <svg class="tf-ground" viewBox="0 0 400 300" preserveAspectRatio="none" style="top:${gy}px;height:${H-gy}px"><defs><linearGradient id="tfs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98f4a"/><stop offset=".25" stop-color="#8f5a26"/><stop offset="1" stop-color="#3a200c"/></linearGradient></defs><path d="M0 60C60 50 90 48 120 36c40-34 120-34 160 0 30 12 60 14 120 24v240H0z" fill="url(#tfs)"/><path d="M0 74c70-12 96-12 128-24 36-26 108-26 144 0 32 12 58 12 128 24" fill="none" stroke="#e8b877" stroke-width="3" opacity=".55"/></svg>
    <svg class="tf-x" viewBox="0 0 100 60" style="left:${cx-50}px;top:${gy+22}px"><path d="M22 10l56 40M78 10L22 50" stroke="#e5283c" stroke-width="13" stroke-linecap="round"/></svg>
    <div class="tf-say" style="top:${H*.2}px"><div class="mask"><span class="tf-h">Something's buried here!</span></div><div class="mask"><span class="tf-p">Tap to dig it up</span></div></div><div class="tz-words tf-words"></div>`;
  document.body.appendChild(ov);const q=s=>ov.querySelector(s),chest=q('.tf-chest'),backL=q('.tf-back'),cardEl=q('.tf-card'),fl=q('.tf-flip'),ground=q('.tf-ground'),X=q('.tf-x'),rays=q('.fx-rays');backL.innerHTML=TF_LID;const lid=backL.querySelector('.tf-lid'),inn=backL.querySelector('.tf-in');rays.style.left=cx+'px';rays.style.top=cy+'px';rays.style.setProperty('--rc',mega?'#ffd76a':'#ffcf3a');
  const lidH=kw*74/240,chestAt=y=>{chest.style.transform=`translateY(${y}px)`;backL.style.transform=`translateY(${y+kh*58/170-lidH*.98}px)`},under=gy+92;chestAt(under);lid.style.transform='';inn.style.transform='scaleY(0)';cardEl.style.visibility='hidden';
  const S=fxStage(ov);let glow=0,beam=0;S.draw=(g,now)=>{if(glow>0){g.save();g.globalCompositeOperation='lighter';const r=W*.62*glow;g.drawImage(fxSoft('#ffcf3a'),cx-r,gy+34-r*.55,r*2,r*1.1);g.restore()}
      if(beam>0){g.save();g.globalCompositeOperation='lighter';const y=ky+kh*.36,r=kw*.75*beam;g.drawImage(fxSoft('#ffe27a'),cx-r,y-r*1.5,r*2,r*2);g.restore()}return false};
  void ov.offsetWidth;ov.classList.add('on');riseIn(q('.tf-say'));sfx?.('tap');
  const dirt=(n,pow)=>{if(RM)return;for(let i=0;i<n;i++){const an=-Math.PI/2+fxRnd(-1,1),v=fxRnd(160,620)*pow;fxAdd(S,'foil',cx+fxRnd(-60,60),gy+34,Math.cos(an)*v,Math.sin(an)*v,fxRnd(5,15),['#8f5a26','#c98f4a','#5a3415','#e8b877'][i%4],fxRnd(.8,1.5),{g:1500,drag:.6})}for(let i=0;i<n*.4;i++)fxAdd(S,'spark',cx+fxRnd(-50,50),gy+30,fxRnd(-220,220),fxRnd(-420,-80),fxRnd(3,6),'#ffe27a',fxRnd(.4,.8),{drag:2,g:300})};
  // three digs: he taps, or it digs itself if he waits
  if(!RM){await wait(500);for(let k=1;k<=3;k++){await new Promise(ok=>{let f=0;const n=()=>{if(f)return;f=1;clearTimeout(t);ov.removeEventListener('pointerdown',n);ok()},t=setTimeout(n,k===1?5000:2200);ov.addEventListener('pointerdown',n)});
      fxRip(2);sfx?.('tap');buzz(25);dirt(16+k*8,.7+k*.18);const g0=glow,k0=k;play(300,t=>{const u=t/300;glow=lerp(g0,k0/3,GLIDE(u));S.kick();const j=Math.sin(u*Math.PI*5)*(1-u)*(3+k0*2);ground.style.transform=`translate(${j}px,${Math.sin(Math.PI*u)*5+(k0-1)*6}px)`;X.style.transform=`translate(${j}px,${(k0-1)*6}px) scale(${Math.max(0,1-(k0-1+u)/3)})`});await wait(230)}}
  q('.tf-say').remove();X.remove();await wait(120);sfx?.('ball');buzz([20,30,50]);dirt(46,1.25);
  // the chest jumps out of the hole while the ground drops away under it
  await play(900,t=>{const u=t/900,s=springX(t/1000,.62,.14);chestAt(lerp(under,ky,s));glow=1-clamp01(u*2);ground.style.transform=`translateY(${EXIT(clamp01(u*1.15))*(H-gy+20)}px)`;S.kick()});ground.remove();glow=0;chestAt(ky);
  // it rattles, then the lid swings back: the front folds down to nothing, the red lining folds up
  await play(520,t=>{const u=t/520,j=Math.sin(u*Math.PI*9)*u*2.6;chest.style.rotate=backL.style.rotate=j+'deg'});chest.style.rotate=backL.style.rotate='';sfx?.('bingo');buzz([30,60,30,60,90]);
  rays.animate([{transform:'rotate(0) scale(0)'},{transform:'rotate(30deg) scale(1)',offset:.12,easing:'cubic-bezier(.05,.7,.1,1)'},{transform:'rotate(96deg) scale(1)'}],{duration:RM?1:mega?10000:7500,easing:'cubic-bezier(.05,.7,.1,1)',fill:'forwards'});
  await play(260,t=>{const u=t/260;lid.style.transform=`scaleY(${Math.max(0,1-EXIT(clamp01(u*2)))})`;inn.style.transform=`scaleY(${GLIDE(clamp01(u*2-1))})`;beam=GLIDE(u);S.kick()});
  const coins=(n,pow)=>{if(RM)return;for(let i=0;i<n;i++){const an=-Math.PI/2+fxRnd(-.62,.62),v=fxRnd(480,1180)*pow;fxAdd(S,'coin',cx+fxRnd(-kw*.3,kw*.3),ky+kh*.3,Math.cos(an)*v,Math.sin(an)*v,fxRnd(8,15),mega&&i%5===0?cols[1+i%2]:'#ffcf3a',fxRnd(1.8,2.8),{g:1050,drag:.7,delay:fxRnd(0,.5)})}};coins(mega?44:30,Math.sqrt(H/844));
  cardEl.style.visibility='';const cardY=ky+kh*.4-ch*.5;let boom=false;
  await play(1150,t=>{const s=springX(t/1000,.78,.1),y=lerp(cardY,cy,s),z=lerp(.25,1,clamp01(s));cardEl.style.transform=`translateY(${y-ch/2}px) scale(${z})`;fl.style.transform=`rotateY(${(mega?720:360)*s}deg)`;beam=1-clamp01(s);S.kick();if(!boom&&s>.9){boom=true;rlBurst(S,{...rlOf('Hyper Rare'),n:mega?6:4,k:mega?'sir':'gold'},cx,cy,cw,ch);fxBurst(S,cx,cy,cols,mega?46:30,1);sfx?.('level');buzz([40,40,80])}});
  fl.style.transform='';rlSweep(cardEl,1300);
  const w=q('.tf-words');w.style.top=(ky+kh+22)+'px';const money=showGBP();w.innerHTML=`<div class="mask"><span class="tz-tagl">${mega?'MEGA TREASURE!':'TREASURE FOUND!'}</span></div><div class="mask"><span class="tz-big">${esc(card.name)}</span></div><div class="mask"><span class="tf-val">${money?fmtGBP(0.01):'🪙'.repeat(coinsOf(g))}</span></div><div class="mask"><span class="tz-small">${xp?'+'+xp+' XP · ':''}Put it in a sleeve to keep it safe!</span></div><div class="mask"><span class="tz-close">Tap to close</span></div>`;riseIn(w);
  if(money){const v=w.querySelector('.tf-val'),dp=g<100?2:0;await play(mega?1700:1100,t=>{v.textContent='£'+(g*GLIDE(t/(mega?1700:1100))).toLocaleString('en-GB',{minimumFractionDigits:dp,maximumFractionDigits:dp})});v.textContent=fmtGBP(g)}
  if(mega){coins(20,.95);fxBurst(S,cx,cy,cols,20,1);sfx?.('bingo')}
  ov.addEventListener('click',async()=>{ov.classList.add('off');await wait(RM?0:280);S.end();ov.remove();res()},{once:true})})}
