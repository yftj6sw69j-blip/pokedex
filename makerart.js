'use strict';
/* makerart.js: paints the cards he designs himself (maker.js is the page where he makes them).
   The look is the app's own: gem-shaped power marks, a picture window whose shape is part of the frame, the name under the
   picture and a four-point score star. It does not follow the layout, symbols or characters of any real card game.
   Everything is painted on one canvas, so a finished card costs no battery and can be printed as it is.
   All sizes are in card units: 630 × 880, ten to the millimetre of a real 63 × 88 mm card. */
const CM_W=630,CM_H=880,CM_R=34;
const CM_AX=30,CM_AY=30,CM_AW=570,CM_AH=540,CM_K=1.8; // the picture's box, and the pixels it is kept at per card unit

/* ---------- powers: [key, name, light, mid, deep, mark on a 100 × 100 box centred on 0] ---------- */
const CM_POWERS=[
  ['ember','Ember','#ffd27a','#ff6a2b','#5a1408','<path d="M4-44C10-26 34-16 32 12A32 32 0 0 1-32 14C-32 0-22-6-20-20C-12-14-8-8-8-2C2-10 6-26 4-44ZM2 40A14 14 0 0 0 14 24C14 14 4 10 4 0C-6 8-14 14-14 26A15 15 0 0 0 2 40Z"/>'],
  ['tide','Tide','#a6f0ff','#1f9be6','#08285a','<path d="M-42 24C-40-16-12-40 18-36C36-33 44-18 38-6C34 2 22 4 18-4C16-8 18-12 22-13C10-20-6-8-4 8C-2 22 18 26 42 18V34H-42Z"/>'],
  ['storm','Storm','#e4dcff','#7a68f0','#1f1660','<path d="M-22 6A17 17 0 0 1-20-28A24 24 0 0 1 24-26A16 16 0 0 1 26 6Z"/><path d="M-14 14L-24 40M4 14L-6 40M22 14L12 40" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round"/>'],
  ['bloom','Bloom','#e6ff9a','#3fb85a','#0b3a20','<path fill-rule="evenodd" d="M0-12C-16-24-16-44 0-44S16-24 0-12ZM11-4C16-23 35-29 40-14S30 6 11-4ZM7 10C27 11 38 27 26 36S5 30 7 10ZM-7 10C-5 30-14 45-26 36S-27 11-7 10ZM-11-4C-30 6-45 1-40-14S-16-23-11-4Z"/><circle cy="1" r="8"/>'],
  ['frost','Frost','#d6f4ff','#4fb9e2','#0d3a56','<path d="M0-42V42M-36-21L36 21M-36 21L36-21M-11-36L0-26L11-36M-11 36L0 26L11 36M-37-8L-23-13L-26-28M37 8L23 13L26 28M37-8L23-13L26-28M-37 8L-23 13L-26 28" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['stone','Stone','#ffe3b0','#b98146','#3b2210','<path d="M-44 32L-14-28L2 0L12-16L44 32Z"/><path d="M-14-28L-24-8L-14-12L-6-4L-4-10Z" fill="#fff" fill-opacity=".001"/>'],
  ['cosmic','Cosmic','#ffc6f4','#b04be0','#2a0c52','<circle r="22"/><path d="M-20 12C-40 22-48 26-44 14C-41 6-30-2-26-4M20-12C40-22 48-26 44-14C38 2-4 26-24 26" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round"/>'],
  ['shadow','Shadow','#cfd3ff','#5b5f9e','#11122e','<path d="M8-40A40 40 0 1 0 38 20A33 33 0 0 1 8-40Z"/><path d="M26-30L30-19L41-15L30-11L26 0L22-11L11-15L22-19Z"/>'],
  ['gizmo','Gizmo','#e8f6ff','#6f8ba6','#17283a','<path fill-rule="evenodd" d="M-8-42H8L11-30L21-25L32-32L42-20L34-9L36 2L46 8L42 23L29 23L21 32L23 44L8 48L0 38H-6L-14 46L-28 39L-26 27L-33 18L-45 16L-46 1L-35-5L-32-15L-39-26L-28-37L-17-31L-10-33ZM0-12A15 15 0 1 0 .1-12Z" transform="scale(.9) translate(0 -2)"/>'],
  ['heart','Heart','#ffd9e4','#ff4f86','#5c0a2c','<path d="M0 38C-52 4-46-36-20-36C-8-36 0-26 0-20C0-26 8-36 20-36C46-36 52 4 0 38Z"/>'],
  ['tune','Tune','#c8ffe9','#12b39a','#04403c','<path d="M-16-32L32-42V20A14 12 0 1 1 22 9V-20L-6-14V30A14 12 0 1 1-16 19Z"/>'],
  ['sweet','Sweet','#fff0b8','#ff8fb8','#6b1f4a','<circle r="21"/><path d="M18-10L42-24L38 0L42 24L18 10ZM-18-10L-42-24L-38 0L-42 24L-18 10Z"/>']];
const cmPow=k=>CM_POWERS.find(p=>p[0]===k)||CM_POWERS[0];
const CM_STATS=['Speed','Strength','Brains','Luck'],CM_POINTS=24; // points to share out, 1 to 10 each

/* ---------- frames: the picture window as a list of points, so the same shape cuts the picture, the shine and the drawing pad ---------- */
const cmArc=(x,y,r,a,b,n=10)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return [x+Math.cos(t)*r,y+Math.sin(t)*r]});
const cmRnd=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
const CM_FRAMES=[
  // the window's lower edge climbs like the tail of a comet
  ['comet','Comet',()=>[...cmArc(56,56,26,180,270),...cmArc(574,56,26,270,360),[600,470],...Array.from({length:19},(_,i)=>{const t=(i+1)/19;return [600-570*t,470+92*(1-(1-t)**2.2)]})],{gem:[540,500,58],name:[44,640,0]}],
  // a shield with an arched top and a point where the gem sits
  ['crest','Crest',()=>[...cmArc(0,0,1,180,360,36).map(([x,y])=>[315+285*x,215+185*y]),[600,455],...Array.from({length:12},(_,i)=>{const t=(i+1)/12;return [600-285*t,455+90*t**1.6]}),...Array.from({length:12},(_,i)=>{const t=1-(i+1)/12;return [30+285*t,455+90*t**1.6]})],{gem:[315,528,54],name:[315,656,1]}],
  // stepped corners, 19 units a step
  ['arcade','Arcade',()=>{const s=19,L=30,R=600,T=30,B=562;return [[L+2*s,T],[R-2*s,T],[R-2*s,T+s],[R-s,T+s],[R-s,T+2*s],[R,T+2*s],[R,B-4*s],[R-2*s,B-4*s],[R-2*s,B-2*s],[R-6*s,B-2*s],[R-6*s,B],[L+2*s,B],[L+2*s,B-s],[L+s,B-s],[L+s,B-2*s],[L,B-2*s],[L,T+2*s],[L+s,T+2*s],[L+s,T+s],[L+2*s,T+s]]},{gem:[540,526,54],name:[44,644,0]}],
  // scalloped like a hedge
  ['wild','Wild',()=>{const P=[],side=(x0,y0,x1,y1,n)=>{const w=Math.hypot(x1-x0,y1-y0)/n,a=Math.atan2(y1-y0,x1-x0),d=a*180/Math.PI;for(let i=0;i<n;i++){const cx=x0+(x1-x0)*(i+.5)/n,cy=y0+(y1-y0)*(i+.5)/n;P.push(...cmArc(cx,cy,w/2,d+180,d+360,9).map(([x,y])=>[cx+(x-cx)*(Math.abs(Math.sin(a))>.5?.5:1),cy+(y-cy)*(Math.abs(Math.cos(a))>.5?.5:1)]))}};side(48,52,582,52,8);side(582,52,582,540,7);side(582,540,48,540,8);side(48,540,48,52,7);return P},{gem:[92,526,54],name:[44,654,0]}],
  // a page from a sketchbook: the picture is stuck in a little crooked, with torn edges
  ['sketch','Sketchbook',()=>{const r=cmRnd(23),P=[],L=(a,b,n)=>{for(let i=0;i<n;i++){const t=i/n;P.push([a[0]+(b[0]-a[0])*t+(r()-.5)*5,a[1]+(b[1]-a[1])*t+(r()-.5)*5])}};L([58,44],[592,34],34);L([592,34],[598,548],32);L([598,548],[66,560],34);L([66,560],[58,44],32);return P},{gem:[540,548,54],name:[76,644,0],light:1}],
  // a burst out of a comic panel
  ['comic','Comic',()=>{const P=[[32,32],[598,32],[598,500]],n=9;for(let i=0;i<n;i++){const x=598-566*(i+.5)/n;P.push([x+14,566-(i%2)*16],[x-24,500+(i%3)*9])}P[P.length-1]=[32,506];return P},{gem:[90,520,56],name:[44,650,0]}]];
const cmFrame=k=>CM_FRAMES.find(f=>f[0]===k)||CM_FRAMES[0];
const cmWinC={},cmWin=k=>cmWinC[k]=cmWinC[k]||cmFrame(k)[2]().map(([x,y])=>[Math.max(CM_AX,Math.min(CM_AX+CM_AW,x)),Math.max(CM_AY,Math.min(CM_AY+CM_AH,y))]);
const cmPath=P=>{const p=new Path2D();P.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p};
// the same shape for CSS: which part of the card the foil covers
function cmClip(frame,shine){const pc=([x,y])=>`${(x/CM_W*100).toFixed(2)}% ${(y/CM_H*100).toFixed(2)}%`,P=cmWin(frame).map(pc);
  if(shine==='picture')return `polygon(${P.join(',')})`;
  if(shine==='frame')return `polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${P.join(',')},${P[0]},0% 0%)`;return 'none'}

/* ---------- backgrounds behind a drawing: x 0 to 570, y 0 to 540 ---------- */
const CM_SCENES=[['rays','Sunburst'],['hills','Hills'],['space','Space'],['sea','Under the sea'],['city','City'],['dots','Comic dots'],['paper','Paper']];
const cmMix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function cmScene(g,k,pow){const [, ,c1,c2,c3]=cmPow(pow),W=CM_AW,H=CM_AH,r=cmRnd(91);
  const lg=(a,b,m)=>{const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,a);if(m)q.addColorStop(.55,m);q.addColorStop(1,b);return q};
  if(k==='paper'){g.fillStyle='#fbf8ee';g.fillRect(0,0,W,H);g.strokeStyle='#bcd3e855';g.lineWidth=1.5;for(let i=19;i<W;i+=19){g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.moveTo(0,i);g.lineTo(W,i);g.stroke()}return}
  if(k==='rays'){const q=g.createRadialGradient(W/2,H*.56,20,W/2,H*.56,430);q.addColorStop(0,c1);q.addColorStop(.5,c2);q.addColorStop(1,cmMix(c2,c3,.7));g.fillStyle=q;g.fillRect(0,0,W,H);
    g.fillStyle=c1+'48';for(let i=0;i<16;i++){const a=i*Math.PI/8,b=a+Math.PI/16;g.beginPath();g.moveTo(W/2,H*.56);g.lineTo(W/2+600*Math.cos(a),H*.56+600*Math.sin(a));g.lineTo(W/2+600*Math.cos(b),H*.56+600*Math.sin(b));g.fill()}return}
  if(k==='hills'){g.fillStyle=lg(cmMix(c1,'#ffffff',.35),c2,c1);g.fillRect(0,0,W,H);g.fillStyle='#ffffffb8';g.beginPath();g.arc(430,120,54,0,7);g.fill();
    [[330,34,.18],[390,46,.45],[450,28,.75]].forEach(([y,h,t],i)=>{g.fillStyle=cmMix(c2,c3,t);g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=10)g.lineTo(x,y+h*Math.sin(x/W*Math.PI*(2+i*.7)+i*1.9));g.lineTo(W,H);g.fill()});return}
  if(k==='space'){g.fillStyle=lg('#070a1e',cmMix(c2,c3,.35),cmMix(c3,'#070a1e',.4));g.fillRect(0,0,W,H);for(let i=0;i<110;i++){g.fillStyle='#ffffff'+(['66','aa','ff'][i%3]);g.beginPath();g.arc(r()*W,r()*H,.8+r()*r()*3.4,0,7);g.fill()}
    g.save();g.translate(118,122);g.rotate(-.35);const q=g.createLinearGradient(-50,-50,50,50);q.addColorStop(0,c1);q.addColorStop(1,c2);g.strokeStyle=c1+'cc';g.lineWidth=8;g.beginPath();g.ellipse(0,0,88,20,0,Math.PI,2*Math.PI);g.stroke();g.fillStyle=q;g.beginPath();g.arc(0,0,50,0,7);g.fill();g.beginPath();g.ellipse(0,0,88,20,0,0,Math.PI);g.stroke();g.restore();return}
  if(k==='sea'){g.fillStyle=lg(c1,c3,c2);g.fillRect(0,0,W,H);g.fillStyle='#ffffff22';for(let i=0;i<6;i++){const x=i*110-40;g.beginPath();g.moveTo(x,0);g.lineTo(x+50,0);g.lineTo(x+190,H);g.lineTo(x+60,H);g.fill()}
    g.strokeStyle='#ffffff99';g.lineWidth=3;for(let i=0;i<26;i++){const s=4+r()*15;g.beginPath();g.arc(r()*W,r()*H,s,0,7);g.stroke()}
    g.lineCap='round';g.lineWidth=16;for(let i=0;i<11;i++){const x=20+i*54,h=50+r()*90;g.strokeStyle=cmMix(c3,c2,(i%3)*.16);g.beginPath();g.moveTo(x,H+10);g.quadraticCurveTo(x+26,H-h*.5,x-4,H-h);g.stroke()}return}
  if(k==='city'){g.fillStyle=lg(cmMix(c3,'#05060f',.35),c1,c2);g.fillRect(0,0,W,H);[[.5,46,150],[.85,58,60]].forEach(([t,w,b],q)=>{for(let x=-10;x<W;x+=w+3){const h=b+r()*170;g.fillStyle=cmMix(c2,cmMix(c3,'#05060f',.4),t);g.fillRect(x,H-h,w,h);g.fillStyle=c1+(q?'d0':'66');for(let y=H-h+14;y<H-12;y+=22)for(let i=9;i<w-10;i+=16)if(r()<.5)g.fillRect(x+i,y,8,11)}});return}
  g.fillStyle=c1;g.fillRect(0,0,W,H);g.fillStyle=c2;const s=19;for(let y=0,j=0;y<H+s;y+=s*.866,j++)for(let x=j%2?s/2:0;x<W+s;x+=s){const q=s*.62*Math.min(1,Math.hypot(x-W/2,y-H*.5)/330);g.beginPath();g.arc(x,y,q,0,7);g.fill()}}

/* ---------- marks and words ---------- */
const cmIcoC={};
function cmIcon(k,col){const id=k+col;return cmIcoC[id]=cmIcoC[id]||new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);
  im.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="-50 -50 100 100" fill="${col}">${cmPow(k)[5].replace(/stroke="#000"/g,`stroke="${col}"`)}</svg>`)})}
const cmHex=(x,y,r)=>Array.from({length:6},(_,i)=>[x+r*Math.cos((i*60-90)*Math.PI/180),y+r*Math.sin((i*60-90)*Math.PI/180)]);
// a cut gem: six facets round a flat top that carries the mark
function cmGem(g,x,y,r,k,icon){const [, ,c1,c2,c3]=cmPow(k),O=cmHex(x,y,r),I=cmHex(x,y,r*.74),lit=[.5,.15,-.35,-.6,-.25,.3];
  g.save();g.lineJoin='round';g.fillStyle='#0007';g.fill(cmPath(cmHex(x,y+r*.09,r*1.13)));g.fillStyle='#fff';g.fill(cmPath(cmHex(x,y,r*1.11)));g.fillStyle=c3;g.fill(cmPath(cmHex(x,y,r*1.04)));
  O.forEach((p,i)=>{const n=(i+1)%6,v=lit[i];g.fillStyle=v>0?cmMix(c2,c1,v*1.4>1?1:v*1.4):cmMix(c2,c3,-v);g.fill(cmPath([p,O[n],I[n],I[i]]))});
  const q=g.createLinearGradient(x-r*.5,y-r*.7,x+r*.4,y+r*.7);q.addColorStop(0,cmMix(c2,c1,.42));q.addColorStop(1,cmMix(c2,c3,.28));g.fillStyle=q;g.fill(cmPath(I));if(icon)g.drawImage(icon,x-r*.56,y-r*.56,r*1.12,r*1.12);g.restore()}
const CM_FONT='"Inter Tight",Inter,system-ui,sans-serif',CM_HAND='"Marker Felt","Chalkboard SE","Comic Sans MS","Inter Tight",sans-serif';
function cmFit(g,t,size,w,font,min=16){let s=size;for(;s>min;s-=1){g.font=`700 ${s}px ${font}`;if(g.measureText(t).width<=w)break}g.font=`700 ${s}px ${font}`;return s}
function cmWrap(g,t,w){const L=[];let l='';for(let q of String(t).split(/\s+/)){while(g.measureText(q).width>w&&q.length>1){let n=q.length;while(n>1&&g.measureText(q.slice(0,n)).width>w)n--;if(l){L.push(l);l=''}L.push(q.slice(0,n));q=q.slice(n)}const n=l?l+' '+q:q;if(g.measureText(n).width>w){L.push(l);l=q}else l=n}if(l)L.push(l);return L}

/* ---------- the four-point score star ---------- */
function cmStar(g,x,y,R,S,C){const at=(i,v)=>[x+[0,1,0,-1][i]*R*v,y+[-1,0,1,0][i]*R*v];g.save();g.lineJoin='round';
  g.lineWidth=1.6;g.strokeStyle=C.line;[1,.66,.33].forEach(v=>g.stroke(cmPath([0,1,2,3].map(i=>at(i,v)))));g.beginPath();for(let i=0;i<4;i++){g.moveTo(x,y);g.lineTo(...at(i,1))}g.stroke();
  const P=[];for(let i=0;i<4;i++){const v=.16+.84*(S[i]||1)/10;P.push(at(i,v));const n=.16+.84*(S[(i+1)%4]||1)/10,m=Math.min(v,n)*.36,a=(i*90-45)*Math.PI/180;P.push([x+Math.cos(a)*R*m*1.2,y+Math.sin(a)*R*m*1.2])}
  g.fillStyle=C.star;g.fill(cmPath(P));g.lineWidth=3.5;g.strokeStyle=C.edge;g.stroke(cmPath(P));
  g.fillStyle=C.ink;[[0,-R-9,'center'],[R+8,6,'left'],[0,R+22,'center'],[-R-8,6,'right']].forEach(([dx,dy,al],i)=>{g.textAlign=al;
    if(i%2){g.font=`700 24px ${C.font}`;g.fillText(S[i],x+dx,y+dy-9);g.font=`600 15px ${C.font}`;g.fillText(CM_STATS[i],x+dx,y+dy+11)}
    else{g.font=`600 15px ${C.font}`;const w=g.measureText(CM_STATS[i]+' ').width;g.font=`700 24px ${C.font}`;const n=g.measureText(S[i]).width;g.textAlign='left';const q=x-(w+n)/2;g.fillText(S[i],q+w,y+dy);g.font=`600 15px ${C.font}`;g.fillText(CM_STATS[i],q,y+dy-1)}});g.restore()}

/* ---------- the body of each frame, painted under the window ---------- */
function cmBody(g,f,pow){const [, ,c1,c2,c3]=cmPow(pow),W=CM_W,H=CM_H,r=cmRnd(57),dk=cmMix(c3,'#05060f',.35);
  const lg=(x0,y0,x1,y1,...S)=>{const q=g.createLinearGradient(x0,y0,x1,y1);S.forEach((c,i)=>q.addColorStop(i/(S.length-1),c));return q};
  if(f==='comet'){g.fillStyle=lg(0,0,W,H,c2,c3,dk);g.fillRect(0,0,W,H);for(let i=0;i<9;i++){const y0=560+i*36,h=5+r()*17;g.fillStyle=[c1+'2e',c2+'66',c1+'1c'][i%3];g.beginPath();g.moveTo(W,y0-150);g.quadraticCurveTo(W*.52,y0-20,-10,y0+30);g.lineTo(-10,y0+30+h*.3);g.quadraticCurveTo(W*.52,y0-20+h,W,y0-150+h*1.5);g.fill()}return}
  if(f==='crest'){g.fillStyle=lg(0,0,0,H,c3,cmMix(c2,c3,.45),dk);g.fillRect(0,0,W,H);g.strokeStyle=c1+'26';g.lineWidth=11;for(let i=0;i<9;i++){g.beginPath();g.moveTo(-10,560+i*38);g.lineTo(W/2,660+i*38);g.lineTo(W+10,560+i*38);g.stroke()}
    [[64,62],[W-64,62]].forEach(([x,y])=>{g.fillStyle=c1;g.fill(cmPath(cmHex(x,y,17)));g.fillStyle=c2;g.fill(cmPath(cmHex(x,y,11)))});return}
  if(f==='arcade'){g.fillStyle=dk;g.fillRect(0,0,W,H);const s=19;for(let y=0;y<H;y+=s)for(let x=0;x<W;x+=s){const v=r();if(v<.34){g.fillStyle=(v<.05?c1:v<.17?c2:c3)+(v<.05?'44':'5c');g.fillRect(x+1,y+1,s-2,s-2)}}g.fillStyle=lg(0,560,0,H,dk+'00',dk+'d8',dk);g.fillRect(0,560,W,H-560);return}
  if(f==='wild'){g.fillStyle=lg(0,0,0,H,cmMix(c2,c3,.25),cmMix(c2,c3,.55),c3);g.fillRect(0,0,W,H);for(let i=0;i<46;i++){const x=r()*W,y=560+r()*330,s=26+r()*46;g.save();g.translate(x,y);g.rotate(r()*6.3);g.fillStyle=[cmMix(c2,c3,.35),cmMix(c2,c3,.8),c3][i%3]+'b0';g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s*.62,s,0);g.quadraticCurveTo(0,s*.62,-s,0);g.fill();g.strokeStyle=c1+'22';g.lineWidth=2;g.beginPath();g.moveTo(-s*.8,0);g.lineTo(s*.8,0);g.stroke();g.restore()}g.fillStyle=lg(0,560,0,H,c3+'20',dk+'c8');g.fillRect(0,560,W,H-560);return}
  if(f==='sketch'){g.fillStyle='#fbf7ea';g.fillRect(0,0,W,H);g.strokeStyle='#9cc3e6aa';g.lineWidth=1.6;for(let y=622;y<H-20;y+=34){g.beginPath();g.moveTo(0,y+.5);g.lineTo(W,y+.5);g.stroke()}g.strokeStyle='#ff8f9acc';g.lineWidth=2;g.beginPath();g.moveTo(62,0);g.lineTo(62,H);g.stroke();
    g.fillStyle=lg(0,0,0,H,'#c9c2ae','#a79f89');for(let y=62;y<H-20;y+=94){g.beginPath();g.arc(27,y,11,0,7);g.fill()}return}
  g.fillStyle=c1;g.fillRect(0,0,W,H);g.fillStyle=c2;const s=15;for(let y=0,j=0;y<H+s;y+=s*.866,j++)for(let x=j%2?s/2:0;x<W+s;x+=s){g.beginPath();g.arc(x,y,s*.6*clamp01((y-380)/470),0,7);g.fill()}}
function cmEdge(g,f,pow,win){const [, ,c1,c2,c3]=cmPow(pow);g.save();g.lineJoin='round';
  if(f==='comic'){g.lineWidth=11;g.strokeStyle='#11121a';g.stroke(win)}
  else if(f==='sketch'){g.fillStyle='#f5e08bcc';[[40,28,-34],[566,16,28]].forEach(([x,y,a])=>{g.save();g.translate(x+24,y+18);g.rotate(a*Math.PI/180);g.fillRect(-52,-16,104,32);g.fillStyle='#ffffff40';g.fillRect(-52,-16,104,9);g.fillStyle='#f5e08bcc';g.restore()})}
  else if(f==='arcade'){g.lineJoin='miter';g.lineWidth=9;g.strokeStyle='#05060f';g.stroke(win);g.lineWidth=5;g.strokeStyle=c1;g.stroke(win)}
  else{g.lineWidth=11;g.strokeStyle=cmMix(c3,'#05060f',.3);g.stroke(win);const q=g.createLinearGradient(0,30,CM_W,570);[c1,'#ffffff',c2,c1,'#ffffff',c2].forEach((c,i)=>q.addColorStop(i/5,c));g.lineWidth=5.5;g.strokeStyle=q;g.stroke(win)}g.restore()}

const cmNo=n=>'No. '+String(n||1).padStart(3,'0');
// the whole front. art = the finished picture (cmCompose), or null for an empty window
async function cmPaint(cv,c,art,w=CM_W*2,by){const icon=await cmIcon(c.power,'#ffffff'),g=cv.getContext('2d'),F=cmFrame(c.frame),o=F[3],[, ,c1,c2,c3]=cmPow(c.power),f=F[0],k=w/CM_W,win=cmPath(cmWin(f));
  cv.width=Math.round(w);cv.height=Math.round(w*CM_H/CM_W);g.scale(k,k);g.imageSmoothingQuality='high';g.save();g.beginPath();g.roundRect?g.roundRect(0,0,CM_W,CM_H,CM_R):g.rect(0,0,CM_W,CM_H);g.clip();
  cmBody(g,f,c.power);
  if(f==='sketch'){g.save();g.shadowColor='#0006';g.shadowBlur=12*k;g.shadowOffsetY=5*k;g.fillStyle='#fff';g.fill(win);g.restore()}
  g.save();g.clip(win);if(art)g.drawImage(art,CM_AX,CM_AY,CM_AW,CM_AH);else{g.translate(CM_AX,CM_AY);cmScene(g,c.scene,c.power)}g.restore();cmEdge(g,f,c.power,win);
  const comic=f==='comic',hand=f==='sketch',ink=hand?cmMix(c3,'#10131f',.3):'#ffffff',soft=hand?'#5a5f70':cmMix(c1,'#ffffff',.55),font=hand?CM_HAND:CM_FONT;
  // the comic frame sets its words in black panels, so they read over the dots
  if(comic){g.fillStyle='#11121a';g.fill(cmPath([[24,592],[606,580],[606,864],[24,864]]));g.fillStyle=c2;g.fill(cmPath([[24,592],[606,580],[606,588],[24,602]]))}
  const [nx,ny,mid]=o.name,left=mid?44:nx,nm=c.name||'My card',nw=mid?542:586-nx,s=cmFit(g,nm,58,nw,font,24);g.textAlign=mid?'center':'left';g.textBaseline='alphabetic';
  if(!hand){g.fillStyle='#0008';g.fillText(nm,nx+1,ny+4)}
  if(hand)g.fillStyle=cmMix(c2,c3,.6);else{const q=g.createLinearGradient(0,ny-s*.75,0,ny+s*.1);q.addColorStop(0,'#ffffff');q.addColorStop(.55,cmMix(c1,'#ffffff',.5));q.addColorStop(1,c1);g.fillStyle=q}g.fillText(nm,nx,ny);
  if(c.title){g.fillStyle=soft;const m=cmFit(g,c.title,25,mid?230:330,font,11);g.font=`600 ${m}px ${font}`;g.fillText(c.title,nx,ny+33)}
  // his special move
  const by0=ny+74;g.textAlign='left';if(c.move){g.fillStyle=cmMix(c2,c1,hand?0:.45);const q=[left+11,by0-9];g.fill(cmPath(Array.from({length:8},(_,i)=>{const a=(i*45-90)*Math.PI/180,R=i%2?5:13;return [q[0]+Math.cos(a)*R,q[1]+Math.sin(a)*R]})));g.fillStyle=ink;cmFit(g,c.move,28,hand?270:296,font,11);g.fillText(c.move,left+32,by0)}
  if(c.text){g.fillStyle=ink;let z=22,L;for(;z>13;z--){g.font=`${hand?600:500} ${z}px ${hand?CM_HAND:'Inter,system-ui,sans-serif'}`;L=cmWrap(g,c.text,hand?284:320);if(L.length*z*1.24<=92)break}g.globalAlpha=.92;L.slice(0,5).forEach((l,i)=>g.fillText(l,left,by0+(c.move?29:0)+i*z*1.24));g.globalAlpha=1}
  cmStar(g,480,771,52,c.stats||[6,6,6,6],hand?{line:'#7b83983a',star:c2+'b0',edge:cmMix(c2,c3,.4),ink:'#2b3042',font}:{line:'#ffffff3d',star:cmMix(c2,c1,.25)+'d0',edge:c1,ink:'#ffffff',font});
  g.font=`600 16px ${font}`;g.fillStyle=soft;g.globalAlpha=.9;g.textAlign='left';let ft=`${cmNo(c.no)}  ·  Made by ${by||'me'}`;g.fillText(ft,left,853,350);g.globalAlpha=1;
  const G=o.gem;cmGem(g,G[0],G[1],G[2],c.power,icon);
  // a light bevel round the card itself
  g.lineWidth=5;const q=g.createLinearGradient(0,0,CM_W,CM_H);q.addColorStop(0,'#ffffffa0');q.addColorStop(.3,'#ffffff18');q.addColorStop(.7,'#00000030');q.addColorStop(1,'#ffffff50');g.strokeStyle=q;g.beginPath();g.roundRect?g.roundRect(2,2,CM_W-4,CM_H-4,CM_R-2):g.rect(2,2,CM_W-4,CM_H-4);g.stroke();g.restore();return cv}
// the back: his power's gem in the middle of a ring of gems
async function cmBackPaint(cv,c,w=CM_W*2,by){const icon=await cmIcon(c.power,'#ffffff'),g=cv.getContext('2d'),[, ,c1,c2,c3]=cmPow(c.power),k=w/CM_W,X=CM_W/2,Y=400;
  cv.width=Math.round(w);cv.height=Math.round(w*CM_H/CM_W);g.scale(k,k);g.beginPath();g.roundRect?g.roundRect(0,0,CM_W,CM_H,CM_R):g.rect(0,0,CM_W,CM_H);g.clip();
  const q=g.createRadialGradient(X,Y,40,X,Y,620);q.addColorStop(0,c2);q.addColorStop(.5,c3);q.addColorStop(1,cmMix(c3,'#05060f',.7));g.fillStyle=q;g.fillRect(0,0,CM_W,CM_H);
  g.lineWidth=2.5;for(let i=1;i<11;i++){g.strokeStyle=c1+(i%2?'38':'1c');g.stroke(cmPath(cmHex(X,Y,70+i*46)))}
  for(let i=0;i<6;i++){const p=cmHex(X,Y,232)[i];g.fillStyle=c1;g.fill(cmPath(cmHex(p[0],p[1],19)));g.fillStyle=c2;g.fill(cmPath(cmHex(p[0],p[1],12)))}
  cmGem(g,X,Y,128,c.power,icon);g.textAlign='center';g.fillStyle='#ffffff';cmFit(g,by||'me',46,480,CM_FONT,22);g.fillText(by||'me',X,756);g.font=`600 21px ${CM_FONT}`;g.fillStyle=cmMix(c1,'#ffffff',.5);g.fillText('An original card by',X,704);g.font=`600 18px ${CM_FONT}`;g.fillText(`${cmNo(c.no)}  ·  ${new Date(c.t0||Date.now()).getFullYear()}`,X,794);
  g.lineWidth=10;g.strokeStyle=c1+'66';g.beginPath();g.roundRect?g.roundRect(20,20,CM_W-40,CM_H-40,22):g.rect(20,20,CM_W-40,CM_H-40);g.stroke();return cv}

/* ---------- his picture: background, then his photo or cut-out, then his drawing ---------- */
const cmCanvas=(w=Math.round(CM_AW*CM_K),h=Math.round(CM_AH*CM_K))=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// pos: middle of the photo (0 to 1 across the box), size (1 = fills the box; a cut-out starts a little inside it), turn in degrees
function cmCompose(c,S,q=1){const cv=cmCanvas(Math.round(CM_AW*CM_K*q),Math.round(CM_AH*CM_K*q)),g=cv.getContext('2d'),k=CM_K*q;g.scale(k,k);g.imageSmoothingQuality='high';cmScene(g,c.scene,c.power);
  if(S.photo){const p=c.pos,im=S.photo,z=(c.kind==='cut'?Math.min(CM_AW*.86/im.width,CM_AH*.86/im.height):Math.max(CM_AW/im.width,CM_AH/im.height))*p.s;
    g.save();g.translate(p.x*CM_AW,p.y*CM_AH);g.rotate(p.r*Math.PI/180);if(c.kind==='cut'){g.shadowColor='#0007';g.shadowBlur=16*k;g.shadowOffsetY=7*k}g.drawImage(im,-im.width*z/2,-im.height*z/2,im.width*z,im.height*z);g.restore()}
  if(S.draw)g.drawImage(S.draw,0,0,CM_AW,CM_AH);return cv}
// photo looks, made once per choice
const CM_LOOKS=[['','Photo'],['comic','Comic'],['glow','Glow'],['pixel','Pixels']];
function cmLook(src,look,pow){if(!look||!src)return src;const w=src.width,h=src.height,cv=cmCanvas(w,h),g=cv.getContext('2d',{willReadFrequently:true});
  if(look==='pixel'){const n=60,s=cmCanvas(n,Math.max(1,Math.round(n*h/w)));const q=s.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(src,0,0,s.width,s.height);g.imageSmoothingEnabled=false;g.drawImage(s,0,0,w,h);return cv}
  g.drawImage(src,0,0);const D=g.getImageData(0,0,w,h),d=D.data,L=new Float32Array(w*h);for(let i=0,j=0;i<L.length;i++,j+=4)L[i]=(d[j]*.3+d[j+1]*.59+d[j+2]*.11)/255;
  if(look==='glow'){const hx=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)),[, ,c1,c2,c3]=cmPow(pow),S=[cmMix(c3,'#05060f',.4),c3,c2,c1,'#ffffff'].map(hx),T=[];for(let v=0;v<256;v++){const t=v/255*4,i=Math.min(3,Math.floor(t)),f=t-i;T.push(S[i].map((a,k)=>a+(S[i+1][k]-a)*f))}
    for(let i=0,j=0;i<L.length;i++,j+=4){const t=T[Math.round(clamp01((L[i]-.5)*1.25+.5)*255)];d[j]=t[0];d[j+1]=t[1];d[j+2]=t[2]}}
  else{const st=v=>Math.round(v*4.5)/4.5,B=new Float32Array(L.length);for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x;B[i]=(L[i]*2+L[i-2]+L[i+2]+L[i-2*w]+L[i+2*w])/6}
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4,l=L[i]||.001,m=.08+.92*st(B[i]||l);for(let k=0;k<3;k++){const v=d[j+k]/255/l;d[j+k]=Math.min(255,255*m*(1+(v-1)*1.2))}
      if(x>3&&y>3&&x<w-4&&y<h-4){const e=Math.abs(B[i+2]-B[i-2])+Math.abs(B[i+2*w]-B[i-2*w]),q=clamp01((e-.13)*7);if(q)for(let k=0;k<3;k++)d[j+k]*=1-q*.9}}}
  g.putImageData(D,0,0);return cv}

/* ---------- a drawing on paper, lifted off the page ----------
   The paper's own brightness is measured in patches, so a shadow across the page doesn't count as ink. Paper reached from
   the edge of the photo is taken away; white inside his outlines stays. Small gaps in a line are closed first. */
function cmCut(src){const w=src.width,h=src.height,N=w*h,g=src.getContext('2d',{willReadFrequently:true}),D=g.getImageData(0,0,w,h),d=D.data,n=12,bw=w/n,bh=h/n,G=[];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const H=[[],[],[]];for(let q=(y*bh)|0;q<(y+1)*bh&&q<h;q+=5)for(let p=(x*bw)|0;p<(x+1)*bw&&p<w;p+=5){const j=(q*w+p)*4;for(let k=0;k<3;k++)H[k].push(d[j+k])}G.push(H.map(a=>{a.sort((u,v)=>u-v);return a[Math.floor(a.length*.85)]||255}))}
  // the light on the page is a smooth surface: fit one through the brightest patches, drop the patches that don't belong (colour, table), fit again
  const base=(x,y)=>[1,x,y,x*x,x*y,y*y],lum=v=>v[0]+v[1]+v[2],at=i=>[(i%n)/n-.5,((i/n)|0)/n-.5];
  const fit=(I,k,m)=>{const A=Array.from({length:m},()=>new Float64Array(m+1));for(const i of I){const b=base(...at(i)),v=k<0?lum(G[i]):G[i][k];for(let r=0;r<m;r++){for(let c=0;c<m;c++)A[r][c]+=b[r]*b[c];A[r][m]+=b[r]*v}}
    for(let r=0;r<m;r++){A[r][r]+=1e-4*I.length;for(let q=r+1;q<m;q++){const f=A[q][r]/A[r][r];for(let c=r;c<=m;c++)A[q][c]-=f*A[r][c]}}const o=new Float64Array(m);for(let r=m-1;r>=0;r--){let v=A[r][m];for(let c=r+1;c<m;c++)v-=A[r][c]*o[c];o[r]=v/A[r][r]}return i=>{const b=base(...at(i));let v=0;for(let r=0;r<m;r++)v+=b[r]*o[r];return v}};
  let I=[];for(let Y=0;Y<n;Y+=3)for(let X=0;X<n;X+=3){let b=Y*n+X;for(let q=0;q<3;q++)for(let p=0;p<3;p++){const i=(Y+q)*n+X+p;if(lum(G[i])>lum(G[b]))b=i}I.push(b)}
  const all=G.map((_,i)=>i);for(let z=0;z<9;z++){const m=z<5?3:6,f=fit(I,-1,m),J=z<4?I.filter(i=>lum(G[i])>f(i)*.9):all.filter(i=>Math.abs(lum(G[i])/f(i)-1)<.1);if(J.length>=8)I=J}
  const m=I.length>20?6:3,ff=[0,1,2].map(k=>fit(I,k,m)),ok=new Set(I),M=G.map((v,i)=>ok.has(i)?v:ff.map(f=>Math.max(40,Math.min(255,f(i)))));
  const ink=new Uint8Array(N);for(let y=0;y<h;y++){const fy=Math.max(0,Math.min(n-1.001,y/bh-.5)),y0=fy|0,ty=fy-y0;for(let x=0;x<w;x++){const fx=Math.max(0,Math.min(n-1.001,x/bw-.5)),x0=fx|0,tx=fx-x0,a=M[y0*n+x0],b=M[y0*n+x0+1],c=M[(y0+1)*n+x0],e=M[(y0+1)*n+x0+1],i=y*w+x,j=i*4;let lo=1;
      for(let k=0;k<3;k++){const p=(a[k]*(1-tx)+b[k]*tx)*(1-ty)+(c[k]*(1-tx)+e[k]*tx)*ty,v=Math.min(1,d[j+k]/(p*.97||1));if(v<lo)lo=v;d[j+k]=v*255}if(lo<.83)ink[i]=1}}
  const grow=(A,r)=>{const T=new Uint8Array(N),O=new Uint8Array(N);for(let y=0;y<h;y++){let c=0;for(let x=-r;x<w;x++){if(x+r<w&&A[y*w+x+r])c++;if(x-r-1>=0&&A[y*w+x-r-1])c--;if(x>=0&&c)T[y*w+x]=1}}
    for(let x=0;x<w;x++){let c=0;for(let y=-r;y<h;y++){if(y+r<h&&T[(y+r)*w+x])c++;if(y-r-1>=0&&T[(y-r-1)*w+x])c--;if(y>=0&&c)O[y*w+x]=1}}return O};
  const R=Math.max(2,Math.round(w/170)),fat=grow(ink,R),Q=new Int32Array(N);
  // joined-up areas of `is` pixels: size, and whether each touches the edge of the photo
  const areas=is=>{const id=new Int32Array(N),A=[null];for(let s=0;s<N;s++){if(!is(s)||id[s])continue;const a={n:0,edge:false},k=A.push(a)-1;let hd=0,tl=0;Q[tl++]=s;id[s]=k;while(hd<tl){const i=Q[hd++],x=i%w,y=(i/w)|0;a.n++;if(!x||!y||x===w-1||y===h-1)a.edge=true;
      if(x&&!id[i-1]&&is(i-1)){id[i-1]=k;Q[tl++]=i-1}if(x<w-1&&!id[i+1]&&is(i+1)){id[i+1]=k;Q[tl++]=i+1}if(y&&!id[i-w]&&is(i-w)){id[i-w]=k;Q[tl++]=i-w}if(y<h-1&&!id[i+w]&&is(i+w)){id[i+w]=k;Q[tl++]=i+w}}}return {id,A}};
  const P=areas(i=>!fat[i]);let border=0,bi=0;for(let x=0;x<w;x++){border+=2;bi+=fat[x]+fat[N-1-x]}for(let y=0;y<h;y++){border+=2;bi+=fat[y*w]+fat[y*w+w-1]}
  // a table showing all round the paper: then the paper is simply the biggest clear area
  if(bi/border>.35){let b=0;P.A.forEach((a,k)=>{if(a&&(!b||a.n>P.A[b].n))b=k});if(b)P.A[b].edge=true}
  let out=new Uint8Array(N);for(let i=0;i<N;i++)if(P.id[i]&&P.A[P.id[i]].edge)out[i]=1;out=grow(out,R);
  const O=areas(i=>!out[i]),inner=O.A.some(a=>a&&!a.edge&&a.n>N*.02),keep=O.A.map(a=>!!a&&a.n>N*.0004&&!(inner&&a.edge));
  let x0=w,y0=h,x1=0,y1=0,tot=0;for(let i=0;i<N;i++){if(!O.id[i]||!keep[O.id[i]]){d[i*4+3]=0;continue}tot++;const x=i%w,y=(i/w)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(tot<N*.006||tot>N*.96)return null;const t=cmCanvas(w,h);t.getContext('2d').putImageData(D,0,0);
  // a white edge, like a sticker cut out with scissors
  const e=Math.round(w/95),pd=e+3,cw=x1-x0+1+2*pd,ch=y1-y0+1+2*pd,wh=cmCanvas(cw,ch),q=wh.getContext('2d');for(let i=0;i<20;i++)q.drawImage(t,pd-x0+Math.cos(i*Math.PI/10)*e,pd-y0+Math.sin(i*Math.PI/10)*e);q.globalCompositeOperation='source-in';q.fillStyle='#fff';q.fillRect(0,0,cw,ch);q.globalCompositeOperation='source-over';q.drawImage(t,pd-x0,pd-y0);return wh}

/* ---------- creature parts: [key, name, size on the picture, svg]. C is his colour, D a darker one ---------- */
const CM_LN='stroke="#1b1d2b" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
const CM_PARTS=[
  ['blob','Blob',300,`<path fill="C" ${CM_LN} d="M-40 36C-50 8-36-40 2-40S46-2 42 34C36 46 26 34 18 40S2 46-6 40S-34 48-40 36Z"/><path fill="#fff" opacity=".35" d="M-24-18C-20-30-8-34 0-32C-10-28-18-22-20-12Z"/>`],
  ['egg','Egg',290,`<path fill="C" ${CM_LN} d="M0-44C22-44 36-10 36 10A36 34 0 0 1-36 10C-36-10-22-44 0-44Z"/><ellipse cy="18" rx="20" ry="20" fill="#fff" opacity=".45"/>`],
  ['drag','Long neck',330,`<path fill="C" ${CM_LN} d="M-46-30C-46-43-27-47-18-38C-9-29-13-15-8-6C4-13 23-9 31 4C36 12 43 11 48 2C52 21 42 31 32 31V43H17V34H-3V43H-18V27C-28 11-24-7-28-19C-37-16-46-19-46-30Z"/><path fill="#fff" opacity=".35" d="M-13 6C-4-3 12-3 20 3C10 3-2 6-9 16Z"/><circle cx="-31" cy="-32" r="3.4" fill="#1b1d2b"/>`],
  ['ghost','Ghost',290,`<path fill="C" ${CM_LN} d="M-34 42V-6C-34-54 34-54 34-6V42L22 32L11 42L0 32L-11 42L-22 32Z"/>`],
  ['worm','Wiggler',310,`<g fill="C" ${CM_LN}><circle cx="34" cy="24" r="13"/><circle cx="16" cy="28" r="15"/><circle cx="-4" cy="22" r="17"/><circle cx="-22" cy="0" r="23"/></g>`],
  ['eyes','Big eyes',120,`<g ${CM_LN}><circle cx="-22" r="20" fill="#fff"/><circle cx="22" r="20" fill="#fff"/></g><g fill="#1b1d2b"><circle cx="-18" cy="2" r="10"/><circle cx="26" cy="2" r="10"/></g><g fill="#fff"><circle cx="-15" cy="-2" r="3.5"/><circle cx="29" cy="-2" r="3.5"/></g>`],
  ['cross','Fierce eyes',120,`<g ${CM_LN} fill="#fff"><path d="M-42-16L-6 0A18 18 0 0 1-42 0Z"/><path d="M42-16L6 0A18 18 0 0 0 42 0Z"/></g><circle cx="-20" cy="2" r="6" fill="#d8203a"/><circle cx="20" cy="2" r="6" fill="#d8203a"/>`],
  ['sleepy','Sleepy eyes',110,`<g fill="none" stroke="#1b1d2b" stroke-width="6" stroke-linecap="round"><path d="M-38-2Q-24 14-10-2M10-2Q24 14 38-2"/></g>`],
  ['eye','One eye',110,`<circle r="34" fill="#fff" ${CM_LN}/><circle r="18" fill="D"/><circle r="9" fill="#1b1d2b"/><circle cx="6" cy="-7" r="5" fill="#fff"/>`],
  ['smile','Smile',90,`<path d="M-34-10Q0 34 34-10Z" fill="#8c1230" ${CM_LN}/><path d="M-12 9Q0 2 12 9Q0 17-12 9Z" fill="#ff7a98"/>`],
  ['fangs','Fangs',100,`<path d="M-40-12Q0 4 40-12Q34 24 0 24T-40-12Z" fill="#8c1230" ${CM_LN}/><path d="M-26-7L-18 10L-10-3ZM26-7L18 10L10-3Z" fill="#fff"/>`],
  ['beak','Beak',90,`<path d="M-26-10Q0-26 26-10L0 26Z" fill="#ffb52e" ${CM_LN}/><path d="M-24-7Q0 6 24-7" fill="none" ${CM_LN}/>`],
  ['horns','Horns',170,`<g fill="#f3ead2" ${CM_LN}><path d="M-18 22C-44 16-46-14-36-34C-32-12-22-4-6 6Z"/><path d="M18 22C44 16 46-14 36-34C32-12 22-4 6 6Z"/></g>`],
  ['ears','Ears',180,`<g fill="C" ${CM_LN}><path d="M-10 24L-34-36L-44 14Z"/><path d="M10 24L34-36L44 14Z"/></g><path d="M-19 14L-33-18L-37 10ZM19 14L33-18L37 10Z" fill="#ff9dba"/>`],
  ['wing','Wing',210,`<path fill="D" ${CM_LN} d="M-40 34C-40-10-10-38 42-38C34-28 38-18 32-10C24-14 18-8 18 4C8-2 0 6 0 18C-10 12-22 20-40 34Z"/>`],
  ['wing2','Other wing',210,`<path transform="scale(-1 1)" fill="D" ${CM_LN} d="M-40 34C-40-10-10-38 42-38C34-28 38-18 32-10C24-14 18-8 18 4C8-2 0 6 0 18C-10 12-22 20-40 34Z"/>`],
  ['tail','Tail',190,`<path fill="C" ${CM_LN} d="M-42 30C-10 40 14 22 16-6L4-4L26-40L42-2L30-5C28 34-6 56-42 42Z"/>`],
  ['feet','Feet',150,`<g fill="C" ${CM_LN}><path d="M-44 18Q-44-10-26-10T-6 18Z"/><path d="M44 18Q44-10 26-10T6 18Z"/></g><path d="M-33 17V8M-20 17V8M33 17V8M20 17V8" ${CM_LN}/>`],
  ['crown','Crown',130,`<path fill="#ffcf3a" ${CM_LN} d="M-38 24L-42-20L-20 0L0-32L20 0L42-20L38 24Z"/><circle cy="10" r="6" fill="#ff4f6a"/>`],
  ['spots','Spots',150,`<g fill="D"><circle cx="-22" cy="-14" r="12"/><circle cx="18" cy="-22" r="8"/><circle cx="8" cy="14" r="14"/><circle cx="-26" cy="22" r="7"/><circle cx="36" cy="6" r="6"/></g>`],
  ['puff','Fire breath',200,`<path fill="#ff7a2b" ${CM_LN} d="M-44 0C-20-10-14-30 4-30C0-20 10-18 20-30C24-18 38-22 44-10C36-4 40 6 46 14C32 12 28 22 18 32C14 22 6 22-2 30C-10 22-20 8-44 0Z"/><path fill="#ffe27a" d="M-30 0C-10-6-4-14 6-16C10-8 22-10 28-6C22 2 26 8 22 14C10 10 4 16-2 16C-10 10-18 4-30 0Z"/>`],
  ['spark','Sparkle',90,`<path fill="#fff6c4" ${CM_LN} d="M0-42Q6-6 42 0Q6 6 0 42Q-6 6-42 0Q-6-6 0-42Z"/>`]];
const cmPartC={};
const cmPartSVG=(k,col)=>`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="-52 -52 104 104">${CM_PARTS.find(p=>p[0]===k)[3].replace(/fill="C"/g,`fill="${col}"`).replace(/fill="D"/g,`fill="${cmMix(col,'#1b1d2b',.4)}"`)}</svg>`;
function cmPart(k,col){const id=k+col;return cmPartC[id]=cmPartC[id]||new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src='data:image/svg+xml,'+encodeURIComponent(cmPartSVG(k,col))})}
const cmStamp=async(g,k,col,x,y,s,r=0)=>{const im=await cmPart(k,col);if(im){g.save();g.translate(x,y);g.rotate(r*Math.PI/180);g.drawImage(im,-s/2,-s/2,s,s);g.restore()}};
// three example cards for the empty page: [card, parts as [part, colour, x, y, size, turn] in picture units]
const CM_SHOW=[[{no:7,name:'Grumblewing',title:'Guards the biscuit tin',move:'Crumb Storm',text:'Flaps so hard that nobody can see the biscuits.',frame:'crest',power:'storm',scene:'hills',stats:[7,8,3,6]},[['wing2','#8f7bff',150,230,210],['wing','#8f7bff',420,230,210],['egg','#8f7bff',285,290,330],['horns','#8f7bff',285,140,170],['cross','#8f7bff',285,240,140],['fangs','#8f7bff',285,315,110],['feet','#8f7bff',285,445,170]]],
  [{no:3,name:'Captain Wobble',title:'Bravest blob in the sea',move:'Jelly Bounce',text:'Bounces off anything. Twice.',frame:'comet',power:'ember',scene:'rays',stats:[5,6,4,9]},[['blob','#ff5d73',285,290,370],['eyes','#ff5d73',290,245,160],['smile','#ff5d73',290,335,120],['crown','#ff5d73',290,105,160]]],
  [{no:5,name:'Leaflet',title:'Very small, very fast',move:'Tickle Trail',text:'Runs over your feet and makes you giggle.',frame:'sketch',power:'bloom',scene:'paper',stats:[10,2,7,5]},[['worm','#5fce6a',300,310,390],['eye','#5fce6a',215,285,100],['ears','#5fce6a',215,205,150],['spark','#5fce6a',470,150,90]]]];
async function cmShow(i,w){const [c,P]=CM_SHOW[i],d=cmCanvas(),g=d.getContext('2d');g.scale(CM_K,CM_K);for(const [k,col,x,y,s,r] of P)await cmStamp(g,k,col,x,y,s,r);return cmPaint(document.createElement('canvas'),c,cmCompose(c,{draw:d}),w,(prof.name||'').trim()||'me')}
