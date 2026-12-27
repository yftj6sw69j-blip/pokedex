'use strict';
/* rarity.js: one look for every rarity, used wherever a card shows up (grid, search, big card, packs, catch).
   Each has its own colour, printed symbol, foil pattern and burst. The pattern moves with his finger or the
   phone's tilt and sweeps once when a card opens. Loads first; the moments that use it are in catch.js. Nothing here loops: every burst has an end. */
// n = how grand the moment is (0 to 6). Order matters: the first match wins.
const RL=[
  {k:'sir', re:/special illustration/i,                                   s:'★★', c:'#ff8ad8',c2:'#ffe27a',n:6},
  {k:'gold',re:/mega.hyper/i,                                             s:'✦',  c:'#ffcf3a',c2:'#fff3b0',n:6},
  {k:'gold',re:/hyper|secret|rainbow|gold|crown/i,                        s:'★★★',c:'#ffcf3a',c2:'#fff3b0',n:6},
  {k:'art', re:/illustration|trainer gallery/i,                           s:'★',  c:'#ff9d6b',c2:'#8ac6ff',n:5},
  {k:'rad', re:/radiant|amazing|shiny|ace spec/i,                         s:'✦',  c:'#6ff0e4',c2:'#c9a2ff',n:4},
  {k:'ultra',re:/ultra|full art|vmax|vstar/i,                             s:'★★', c:'#ff7ad0',c2:'#d9e4ff',n:4},
  {k:'dbl', re:/double|holo (v|ex|gx|lv|star)|\bv\b|\bex\b|\bgx\b|break|prime|legend/i,s:'★★',c:'#b084ff',c2:'#ffe27a',n:3},
  {k:'holo',re:/holo/i,                                                   s:'★',  c:'#8fd8ff',c2:'#ffb3ec',n:2},
  {k:'promo',re:/promo/i,                                                 s:'★',  c:'#2fd3c4',c2:'#ffffff',n:1},
  {k:'unc', re:/uncommon/i,                                               s:'◆',  c:'#3ddc84',c2:'#d9ffe8',n:1},
  {k:'com', re:/common/i,                                                 s:'●',  c:'#cfd6e6',c2:'#ffffff',n:0},
  {k:'rare',re:/rare/i,                                                   s:'★',  c:'#4aa8ff',c2:'#ffffff',n:1}];
const RL_NONE={k:'com',s:'●',c:'#cfd6e6',c2:'#ffffff',n:0};
function rlOf(r){r=typeof r==='string'?r:(r&&r.rarity)||'';return RL.find(x=>x.re.test(r))||RL_NONE}
const rlName=r=>r||'Card';
const rlChip=(r,cls='')=>{const L=rlOf(r);return `<span class="rl-chip rl-${L.k} ${cls}"><i>${L.s}</i>${esc(rlName(r))}</span>`};
const rlFoil=r=>{const L=rlOf(r);return L.k==='com'?'':`<i class="rf rf-${L.k}" aria-hidden="true"></i><i class="rf-sw" aria-hidden="true"></i>`};
// one sweep of light across a card, then rest
function rlSweep(host,ms=1100){if(RM)return;host?.querySelectorAll('.rf-sw').forEach(x=>x.animate([{transform:'translateX(-120%)'},{transform:'translateX(120%)'}],{duration:ms,easing:'cubic-bezier(.2,0,0,1)'}))}

/* ---------- the burst for each rarity, drawn round a card of w × h centred on x, y ---------- */
function rlRound(g,x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x-w/2,y-h/2,w,h,r);else g.rect(x-w/2,y-h/2,w,h)}
function rlStar(g,x,y,R,r,n=5,rot=-Math.PI/2){g.beginPath();for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,q=i%2?r:R;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath()}
function rlBurst(S,L,x,y,w,h){if(RM)return;const t0=performance.now(),D=[900,1000,1200,1300,1500,1900,2100][L.n],col=L.k==='sir'?['#ff8ad8','#ffe27a','#7fffd4','#7fb0ff','#c79bff']:L.k==='art'?['#ff9d6b','#ff7ab8','#8ac6ff','#ffe27a']:[L.c,L.c2,'#ffffff'],pick=i=>col[i%col.length];
  const edge=()=>{const a=fxRnd(0,TAU),k=Math.min(w/2/Math.max(.01,Math.abs(Math.cos(a))),h/2/Math.max(.01,Math.abs(Math.sin(a))));return [x+Math.cos(a)*k,y+Math.sin(a)*k,a]};
  // particles: every spark starts on the card's own edge
  for(let i=0;i<14+L.n*9;i++){const [ex,ey,a]=edge(),v=fxRnd(90,300+L.n*90);fxAdd(S,'spark',ex,ey,Math.cos(a)*v,Math.sin(a)*v,fxRnd(3,5+L.n),pick(i),fxRnd(.5,1),{drag:3})}
  if(L.n>=1)for(let i=0;i<4+L.n*3;i++){const [ex,ey,a]=edge(),q=fxRnd(0,50);fxAdd(S,'star',ex+Math.cos(a)*q,ey+Math.sin(a)*q,0,-8,fxRnd(8,12+L.n*2),pick(i),fxRnd(.6,1.1),{delay:fxRnd(.05,.4+L.n*.2),drag:0})}
  if(L.n>=4)for(let i=0;i<L.n*12;i++){const a=-Math.PI/2+fxRnd(-1.1,1.1),v=fxRnd(380,980);fxAdd(S,i%3?'foil':'rib',x,y-h*.2,Math.cos(a)*v,Math.sin(a)*v,fxRnd(5,9),pick(i),fxRnd(1.8,2.8),{g:760,drag:1.5})}
  if(L.k==='gold')for(let i=0;i<60;i++)fxAdd(S,'foil',fxRnd(0,S.W),-20,fxRnd(-20,20),fxRnd(120,260),fxRnd(3,7),i%3?'#ffcf3a':'#fff3b0',fxRnd(2,3.2),{delay:fxRnd(0,1.2),g:120,drag:.4});
  const bolts=Array.from({length:7},()=>{const [ex,ey,a]=edge();let px=ex,py=ey,b=a;return {d:fxRnd(0,.35),p:[[ex,ey],...Array.from({length:5},(_,i)=>{b=a+(i%2?.75:-.75)*fxRnd(.6,1);px+=Math.cos(b)*fxRnd(16,30);py+=Math.sin(b)*fxRnd(16,30);return [px,py]})]}});
  const dots=Array.from({length:44},(_,i)=>{const a=i*2.39996,q=Math.sqrt(i/44);return {a,q,s:fxRnd(4,13),c:['#8fd8ff','#ffb3ec','#fff3a8','#b8ffd9'][i%4],d:q*.3}});
  S.draw=(g,now)=>{const u=(now-t0)/D;if(u>=1){S.draw=null;return false}const e=GLIDE(clamp01(u));g.save();g.globalCompositeOperation='lighter';g.lineJoin='round';
    // everyone gets this: outlines of the card itself spreading out, more of them the rarer it is
    const N=1+Math.ceil(L.n/2);for(let i=0;i<N;i++){const v=clamp01((u-i*.09)/(1-i*.09));if(v<=0)continue;const q=GLIDE(v),s=1+q*(.22+.2*i);g.strokeStyle=pick(i);g.lineWidth=7*(1-q);if(g.lineWidth>.9){rlRound(g,x,y,w*s,h*s,14*s);g.stroke()}}
    if(L.k==='unc')for(let i=0;i<8;i++){const a=i*TAU/8+.4,q=lerp(h*.42,h*.78,e),s=15*Math.sin(Math.PI*u);g.save();g.translate(x+Math.cos(a)*q*.8,y+Math.sin(a)*q);g.rotate(u*2.2);g.fillStyle=pick(i);g.beginPath();g.moveTo(0,-s);g.lineTo(s*.65,0);g.lineTo(0,s);g.lineTo(-s*.65,0);g.fill();g.restore()}
    if(L.k==='rare'||L.k==='promo'||L.k==='holo')for(let i=0;i<2;i++){const v=clamp01((u-i*.12)/.8),q=GLIDE(v),R=lerp(w*.3,h*(.95+.15*i),q);g.strokeStyle=i?L.c2:L.c;g.lineWidth=11*(1-q);if(g.lineWidth>.9){rlStar(g,x,y,R,R*.5);g.stroke()}}
    if(L.k==='holo'||L.k==='rad')dots.forEach(o=>{const v=clamp01((u-o.d)/.65);if(v<=0||v>=1)return;const s=o.s*Math.sin(Math.PI*v);g.fillStyle=o.c+'c0';g.beginPath();g.arc(x+Math.cos(o.a)*o.q*w*1.05,y+Math.sin(o.a)*o.q*h*.85,s,0,TAU);g.fill()});
    if(L.k==='dbl')bolts.forEach(b=>{const v=clamp01((u-b.d)/.4);if(v<=0||v>=1)return;const n=Math.ceil(v*2*(b.p.length-1)),w2=Math.sin(Math.PI*v);[[9,L.c],[3,'#ffffff']].forEach(([lw,c])=>{g.strokeStyle=c;g.lineWidth=lw*w2;g.beginPath();b.p.slice(0,n+1).forEach(p=>g.lineTo(p[0],p[1]));g.stroke()})});
    if(L.k==='ultra'||L.k==='rad')for(let i=0;i<14;i++){const a=i*TAU/14+.2+e*.25,R0=lerp(w*.4,h*.75,e),len=h*.5*Math.sin(Math.PI*clamp01(u));g.strokeStyle=pick(i);g.lineWidth=5*(1-e)+.6;g.lineCap='round';g.beginPath();g.moveTo(x+Math.cos(a)*R0*.8,y+Math.sin(a)*R0);g.lineTo(x+Math.cos(a)*(R0+len)*.8,y+Math.sin(a)*(R0+len));g.stroke()}
    if(L.k==='art'||L.k==='sir')col.forEach((c,i)=>{ // paint strokes wind once round the card, then run off their own ends
      const hd=HAND(clamp01(u*1.35-i*.05)),tl=HAND(clamp01(u*1.35-.38-i*.05)),a0=i*TAU/col.length;if(hd<=tl)return;g.strokeStyle=c;g.lineCap='round';
      const f=(q,o)=>{const a=a0+q*TAU*1.15,R=1+.14*Math.sin(q*9+i);return [x+Math.cos(a)*(w*.74*R+o),y+Math.sin(a)*(h*.62*R+o)]},N=40,th=k=>7*Math.sin(Math.PI*k/N);g.fillStyle=c;g.beginPath();for(let k=0;k<=N;k++)g.lineTo(...f(lerp(tl,hd,k/N),th(k)));for(let k=N;k>=0;k--)g.lineTo(...f(lerp(tl,hd,k/N),-th(k)));g.fill()});
    if(L.k==='gold')for(let i=0;i<3;i++){const v=clamp01((u-.08-i*.1)/.7),q=springX(v*.9,.5,.12),s=26*(v<.75?clamp01(q):1-HAND((v-.75)/.25));if(s<=0)continue;g.fillStyle='#ffcf3a';rlStar(g,x+(i-1)*62,y-h/2-34-(i===1?14:0),s,s*.45);g.fill();g.fillStyle='#fff8d0';rlStar(g,x+(i-1)*62,y-h/2-34-(i===1?14:0),s*.55,s*.25);g.fill()}
    g.restore();return true};S.kick()}
