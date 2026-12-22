'use strict';
/* dexhero.js: the look of the Pokédex tab. The chosen region is a landscape he looks into, the other regions are
   round badges below it, type orbs carry a progress ring, and each tile is a glossy slot.
   Journey: his finger pushes the land sideways → the next region wipes in on the same line → its starters rise from the ground.
   Depth: sky, far, mid and near land sit at 12 / 8 / 4, so they move at ⅓ : ½ : 1 of the finger (screen speed ∝ 1/depth).
   BATTERY: nothing here loops. Moves are one-shot, and the shine on tiles is tied to scrolling, so it rests when he does. */

/* ---------- scenery: [sky top, sky low, far, mid, near, sun], drawn on a 360 × 170 stage ---------- */
const DH_PAL=[['#120b2e','#4a1d5c','#3a2a78','#2a1d5e','#170f3a','#ffe9b0'],['#1c7f78','#c9f0a0','#5fae8c','#2f8a4e','#12502c','#fff6c4'],['#1b3f8f','#8fd0ff','#5a8fd6','#2c5fb0','#123066','#fff0d0'],
  ['#5b1230','#ff9a4a','#a8402c','#7a2420','#3d0f14','#ffd98a'],['#4a3a92','#ffc3e6','#a99ce0','#6a5cb4','#2f2766','#ffffff'],['#14224f','#ffb34f','#4d5590','#2b3266','#121736','#ffe08a'],
  ['#7a2f7e','#ffd0c2','#c77bb4','#8d4488','#46204d','#fff3dc'],['#3a1b5e','#ff8f6a','#7d4482','#4d2a63','#1d1233','#ffe39a'],['#33506a','#dfe9ee','#8ca3b4','#4c6b62','#20352f','#ffffff'],['#241a56','#c98bff','#6d5bc0','#463a8c','#1c1645','#e9dcff']];
const dhP=(d,c,o)=>`<path d="${d}" fill="${c}"${o?` opacity="${o}"`:''}/>`;
const dhTree=(x,y,h,c)=>dhP(`M${x} ${y-h}l${h*.28} ${h*.42}h${-h*.12}l${h*.2} ${h*.4}H${x-h*.36}l${h*.2} ${-h*.4}h${-h*.12}z`,c);
const dhPalm=(x,y,h,c)=>`<path d="M${x} ${y}q${h*.05} ${-h*.5} ${h*.2} ${-h}" stroke="${c}" stroke-width="${h*.07}" fill="none"/>`+[-1,-.45,.3,.9].map(k=>dhP(`M${x+h*.2} ${y-h}q${k*h*.3} ${-h*.3} ${k*h*.62} ${h*.12}q${-k*h*.3} ${-h*.18} ${-k*h*.62} ${-h*.12}z`,c)).join('');
const dhWin=(x,y,w,h,c)=>{let s='';for(let i=0;i<w;i++)for(let j=0;j<h;j++)if((i*7+j*5+x)%3)s+=`M${x+i*6} ${y+j*8}h3v4h-3z`;return dhP(s,c,.75)};
// far = the landmark each region is known for, mid = the ground behind him
const DH_SC=[
  p=>['<g fill="#fff">'+Array.from({length:34},(_,i)=>`<circle cx="${i*97%360}" cy="${i*53%112}" r="${i%5?.8:1.6}"/>`).join('')+'</g>'+`<ellipse cx="180" cy="214" rx="250" ry="104" fill="${p[2]}"/><path d="M20 134Q180 84 340 134M-20 158Q180 104 380 158M180 110V170M120 114Q96 140 90 170M240 114Q264 140 270 170" stroke="#ffffff30" fill="none"/>`,dhP('M0 150Q90 122 180 142T360 134V170H0z',p[3])],
  p=>[dhP('M150 132L222 44q8-6 16 0l78 88z',p[2])+dhP('M207 62l15-18q8-6 16 0l17 19-12 6-10-7-9 9-9-7z','#f4fff0',.92),dhP('M0 122Q60 88 128 116T260 112T360 100V170H0z',p[3])+dhTree(30,122,30,p[4])+dhTree(52,120,22,p[4])+dhTree(338,112,30,p[4])],
  p=>['<g transform="translate(44 31) scale(.8)">'+[0,1,2,3].map(i=>dhP(`M${226-(26-i*5)} ${118-i*20}q${26-i*5} -5 ${26-i*5} -13q0 8 ${26-i*5} 13l-7 0v8h${-(38-i*10)}v-8z`,p[3])).join('')+dhP('M225 26h2v22h-2z',p[3])+'</g>'+dhP('M96 128Q150 92 214 122T360 112V170H0V134z',p[2]),dhP('M0 124H360V170H0z',p[3])+'<path d="M20 134h60M110 142h46M190 133h70M288 141h50" stroke="#ffffff50" stroke-width="2" stroke-linecap="round"/>'],
  p=>[dhP('M120 134L206 52l10 6 12-4 10 4 9-5L338 134z',p[2])+dhP('M206 52l10 6 12-4 10 4 9-5-6 26-8 26-8-18-7 30-7-32z','#ffd46a',.95),dhP('M0 128Q80 100 160 124T360 116V170H0z',p[3])],
  p=>[dhP('M60 136L128 62 170 104 226 34 284 100 312 74 370 136z',p[2])+dhP('M128 62l-18 20 10-3 7 7 8-8 9 1zM226 34l-26 32 13-5 11 10 10-10 15 6zM312 74l-15 14 12-2 7 5 8-6z','#fff',.95),dhP('M0 126Q90 104 190 124T360 118V170H0z',p[3])+[16,40,64,304,328,350].map((x,i)=>dhTree(x,128,24+i%3*8,p[4])).join('')],
  p=>[dhP('M150 130V84h20v-16h18v-22h6V34h3v12h7v26h16V58h24v28h14V66h20v34h18V80h22v24h42v26z',p[2])+dhWin(156,90,2,4,'#ffe08a')+dhWin(174,74,2,6,'#ffe08a')+dhWin(224,64,3,7,'#ffe08a')+dhWin(262,72,2,6,'#ffe08a')+dhWin(300,86,2,4,'#ffe08a'),dhP('M0 126H360V170H0z',p[3])+`<path d="M-10 122H200M40 126V72M128 126V72M-30 74Q0 118 40 74Q84 128 128 74Q160 118 206 120M52 122V89M64 122V99M76 122V105M92 122V106M104 122V100M116 122V89" stroke="${p[4]}" stroke-width="3" fill="none"/>`],
  p=>['<g transform="translate(48 36) scale(.79)">'+dhP('M222 20l4 0 5 40 10 40 18 32h-18q-17-26-34 0h-18l18-32 10-40z',p[3])+dhP('M210 74h28l3 8h-34zM200 100h48l4 8h-56z','#fff3dc',.75)+dhP('M224 6l7 9-7 9-7-9z','#fff')+'</g>',dhP('M0 130Q70 96 150 122T300 116T360 122V170H0z',p[2])+dhP('M0 142Q110 116 220 138T360 130V170H0z',p[3])],
  p=>[`<circle cx="214" cy="104" r="44" fill="${p[5]}"/>`+dhP('M258 122Q296 72 330 96T372 122z',p[2]),dhP('M0 120H360V170H0z',p[3])+'<path d="M168 126h92M182 134h64M196 142h36" stroke="#ffe39a" stroke-width="3" stroke-linecap="round" opacity=".75"/>'+dhPalm(150,132,52,p[4])+dhPalm(284,134,70,p[4])],
  p=>['<g transform="translate(46 30) scale(.81)">'+dhP('M176 130V74l-4 0V62h6v5h6v-5h6v5h6v-5h6v12h-4v22h20V44h-4V30h7v6h7v-6h7v6h7v-6h7v14h-4v52h20V74h-4V62h6v5h6v-5h6v5h6v-5h6v12h-4v56z',p[2])+dhP('M232 72q7-11 14 0v16h-14zM184 84q4-7 8 0v11h-8zM286 84q4-7 8 0v11h-8z','#ffe9a8',.9)+'</g>',dhP('M0 128Q80 98 170 122T360 108V170H0z',p[3])+dhP('M0 140Q120 116 240 138T360 134V170H0z',p[4],.5)],
  p=>[dhP('M70 134Q104 78 140 82L166 92 206 86 250 94 286 84Q330 84 366 134z',p[2])+dhP('M214 90l10-36 9-14 8 15 9 38z','#e9dcff',.9)+dhP('M186 91l6-22 8-9 5 12 3 17zM256 92l4-19 7-9 6 11 2 15z','#bda4ff',.9),dhP('M0 128Q90 104 176 126T360 116V170H0z',p[3])]];
const dhSvg=(inner,cls,box='0 0 360 170')=>`<svg class="${cls}" viewBox="${box}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inner}</svg>`;
function dhScene(g){const p=DH_PAL[g],[far,mid]=DH_SC[g](p);
  return `<span class="dh-l" data-z="12">${dhSvg(`<circle cx="${g===7?-60:236}" cy="54" r="12" fill="${p[5]}" opacity=".95"/><circle cx="${g===7?-60:236}" cy="54" r="22" fill="${p[5]}" opacity=".2"/>`+(g?'<path d="M190 48h26M200 54h34M276 68h40M292 74h34" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".22"/>':''),'')}</span><span class="dh-l" data-z="10">${dhSvg(far,'')}</span><span class="dh-l" data-z="8">${dhSvg(mid,'')}</span><span class="dh-l" data-z="4">${dhSvg(dhP('M0 150Q80 132 190 148T360 142V170H0z',p[4]),'')}</span>`}
const dhSky=g=>`linear-gradient(${DH_PAL[g][0]},${DH_PAL[g][1]} 82%)`;
function dhStats(g){const L=g?DEX.filter(p=>p.gen===g):DEX,have=L.filter(p=>has(p.no)).length,tot=L.length;return {name:g?GENS[g-1][1]:'Every region',have,tot,p:tot?have/tot:0,key:g?GENKEY[g-1]:'fire'}}
function dhNext(a){const t=[[.1,'Bronze'],[.5,'Silver'],[1,'Gold']].find(x=>a.p<x[0]);if(!t)return 'Complete!';const n=Math.ceil(t[0]*a.tot)-a.have;return `${n} more for ${t[1]}`}
function dhPage(g){const a=dhStats(g),L=g?GEN_STARTERS[g]:[6,25,150];
  return `<div class="dh-pg t-${tier(a.p)}" data-g="${g}" style="background:${dhSky(g)};--c:${g?tc(a.key)[0]:'#ff7a88'};--p:${a.have?Math.max(a.p,.02):0}">${dhScene(g)}
   <span class="dh-arts">${L.map((n,k)=>`<button class="opencard ${has(n)?'':'sil'}" data-no="${n}" style="--k:${k}" aria-label="${has(n)?esc(byNo(n).name):'Not caught yet, number '+n}"><img src="${ART(n)}" alt=""></button>`).join('')}</span>
   <span class="dh-tx"><small>${g?'Generation '+g:'All generations'}</small><b>${a.name}</b></span>
   <span class="dh-ft"><span class="dh-ct"><b>${a.have}</b> of ${a.tot} caught</span><span class="dh-nx">${dhNext(a)}</span>${abMeter(a)}</span>${abMedal(a)}</div>`}

/* ---------- the window ---------- */
let dhG=-1,dhH='';
function dhDraw(dir){const w=$('#dhero');if(!w||!DEX.length)return;const h=dhPage(gen);if(h===dhH)return; // nothing changed: leave it alone
  const old=w.querySelector('.dh-pg:last-child'),same=dhG===gen,x0=dhX;dhG=gen;dhH=h;dhX=0;
  if(!old||same||RM||!dir||$('#v-dex').hidden){w.innerHTML=h;if(same||RM)w.firstChild.classList.add('still');return}
  w.querySelectorAll('.dh-pg').forEach(x=>{if(x!==old)x.remove()});
  w.insertAdjacentHTML('beforeend',h);const nu=w.lastChild,W=w.clientWidth,o={duration:620,easing:'cubic-bezier(.2,0,0,1)',fill:'backwards'};
  // the seam leans 12° (tan 12° × height) and runs the way his finger went; each layer slides in at its own depth
  const k=Math.tan(12*Math.PI/180)*w.clientHeight,a=dir>0?`polygon(${W+k}px 0,${W+k}px 0,${W}px 100%,${W}px 100%)`:`polygon(${-k}px 0,0 0,${-k}px 100%,${-2*k}px 100%)`,b=dir>0?`polygon(0 0,${W+k}px 0,${W}px 100%,${-k}px 100%)`:`polygon(${-k}px 0,${W+k}px 0,${W}px 100%,${-2*k}px 100%)`;
  nu.animate([{clipPath:a},{clipPath:b}],o).finished.then(()=>old.remove(),()=>{});
  const mv=(pg,from,to)=>pg.querySelectorAll('.dh-l').forEach(l=>l.animate([{transform:`translateX(${from*4/l.dataset.z}px)`},{transform:`translateX(${to*4/l.dataset.z}px)`}],{...o,fill:'both'}));
  mv(nu,dir*W*.4,0);mv(old,x0,-dir*W*.4)}
// while he drags, the land moves with his finger at each layer's depth
let dhX=0;
addEventListener('touchmove',()=>{if(!SW.on||SW.lock!==1||SW.tg.kind!=='gen'||RM)return;const pg=$('#dhero .dh-pg:last-child');if(!pg)return;dhX=follow(SW.tg,SW.dx);pg.querySelectorAll('.dh-l').forEach(l=>{l.style.transition='none';l.style.transform=`translateX(${dhX*4/l.dataset.z}px)`})},{passive:true});
addEventListener('touchend',()=>{if(!dhX)return;const g0=dhG;setTimeout(()=>{if(dhG!==g0)return;dhX=0;$('#dhero')?.querySelectorAll('.dh-l').forEach(l=>{l.style.transition='transform var(--sp-snap-ms) var(--sp-snap)';l.style.transform=''})},0)},{passive:true});

/* ---------- region badges ---------- */
regionCard=function(g){const a=dhStats(g),p=DH_PAL[g],[far,mid]=DH_SC[g](p);
  return `<button class="rcard rb t-${tier(a.p)}" data-rg="${g}" aria-pressed="${gen===g}" aria-label="${g?'Generation '+g+', '+a.name:'All 1,025 Pokémon'}, ${a.have} of ${a.tot} caught" style="--c:${g?tc(a.key)[0]:'#ff7a88'};--p:${a.p}"><span class="rb-r"><span class="rb-i" style="background:${dhSky(g)}">${dhSvg(far+mid,'','144 14 156 156')}</span></span><span class="rb-n">${g?a.name:'All'}</span></button>`};
const _rgDH=renderGens;renderGens=function(){if(!DEX.length)return;_rgDH();dhDraw(0)};
const _sgDH=syncGens;syncGens=function(){const d=GEN_ORDER.indexOf(gen)-GEN_ORDER.indexOf(dhG);_sgDH();dhDraw(Math.sign(d))};

/* ---------- type orbs: a ring shows how many of that type he has in this region ---------- */
const _ssDH=syncSeg;syncSeg=function(i){_ssDH(i);const n={},h={};DEX.forEach(p=>{if(!gen||p.gen===gen)p.types.forEach(t=>{n[t]=(n[t]||0)+1;if(has(p.no))h[t]=(h[t]||0)+1})});
  document.querySelectorAll('#filters .torb').forEach(b=>{const t=b.dataset.ty;b.style.setProperty('--p',n[t]?(h[t]||0)/n[t]:0)})};

/* ---------- tiles: small type gems on the ones he's caught ---------- */
const _thDH=tileHTML;tileHTML=function(p){const h=_thDH(p);return has(p.no)?h.replace('<span class="nm">',`<span class="tg" aria-hidden="true">${p.types.map(t=>`<i style="--c:${tc(t)[0]};--d:${tc(t)[1]}"></i>`).join('')}</span><span class="nm">`):h};

/* ---------- put it on the page ---------- */
(function(){const g=$('#gens');const w=document.createElement('div');w.id='dhero';w.className='dhero';g.before(w);
  $('#v-dex').classList.add('dx');const m=$('#v-dex .mapbtn:not(.bd-open)'),b=$('#v-dex .bd-open'),ic=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  if(m)m.innerHTML=ic('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>')+'Map';if(b)b.innerHTML=ic('<path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM6 3v18M3.500 7.500h4M3.500 16.500h4"/>')+'Binder';
  // the red thumb is measured, so measure again once the tab is on screen
  if(window.ResizeObserver){let w0=0;new ResizeObserver(([r])=>{const w=r.contentRect.width;if(w&&w!==w0)syncSeg(true);w0=w}).observe($('#filters'))}
  if(DEX.length){renderGens();renderFilters();if(!$('#v-dex').hidden)renderGrid()}})();
