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
const CM_SCENES=[['white','White'],['rays','Sunburst'],['hills','Hills'],['space','Space'],['sea','Under the sea'],['city','City'],['dots','Comic dots'],['paper','Paper']];
const cmMix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function cmScene(g,k,pow){const [, ,c1,c2,c3]=cmPow(pow),W=CM_AW,H=CM_AH,r=cmRnd(91);
  const lg=(a,b,m)=>{const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,a);if(m)q.addColorStop(.55,m);q.addColorStop(1,b);return q};
  if(k==='white'){g.fillStyle='#ffffff';g.fillRect(0,0,W,H);const q=g.createRadialGradient(W/2,H/2,W*.42,W/2,H/2,W*.74);q.addColorStop(0,c1+'00');q.addColorStop(1,c1+'70');g.fillStyle=q;g.fillRect(0,0,W,H);return}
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
function cmCompose(c,S,q=1){const cut=c.kind==='cut'&&!(c.look==='ai'&&c.full),cv=cmCanvas(Math.round(CM_AW*CM_K*q),Math.round(CM_AH*CM_K*q)),g=cv.getContext('2d'),k=CM_K*q;g.scale(k,k);g.imageSmoothingQuality='high';cmScene(g,c.scene,c.power);
  if(S.photo){const p=c.pos,im=S.photo,z=(cut?Math.min(CM_AW*.95/im.width,CM_AH*.95/im.height):Math.max(CM_AW/im.width,CM_AH/im.height))*p.s;
    g.save();g.translate(p.x*CM_AW,p.y*CM_AH);g.rotate(p.r*Math.PI/180);if(cut){const W=c.scene==='white',[, , ,c2,c3]=cmPow(c.power);for(const [q,b,y] of W?[[c2+'59',34,10],[c3+'73',7,3]]:[['#00000080',30,12],['#00000073',6,3]]){g.shadowColor=q;g.shadowBlur=b*k;g.shadowOffsetY=y*k;g.drawImage(im,-im.width*z/2,-im.height*z/2,im.width*z,im.height*z)}g.shadowColor='#0000'}g.drawImage(im,-im.width*z/2,-im.height*z/2,im.width*z,im.height*z);g.restore()}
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
   First find the sheet: the clear, bright shape with straight sides, so a sofa or a table never comes along. Then take the
   light out of the paper so it is truly white, and keep his drawing as one solid white shape: only paper reached from the
   edge of the sheet is taken away, so a pale face stays filled. */
const cmAreas=(w,h,is)=>{const N=w*h,id=new Int32Array(N),A=[null],Q=new Int32Array(N);for(let s=0;s<N;s++){if(id[s]||!is(s))continue;const a={n:0,edge:false,x0:w,y0:h,x1:0,y1:0},k=A.push(a)-1;let hd=0,tl=0;Q[tl++]=s;id[s]=k;
    while(hd<tl){const i=Q[hd++],x=i%w,y=(i/w)|0;a.n++;if(x<a.x0)a.x0=x;if(x>a.x1)a.x1=x;if(y<a.y0)a.y0=y;if(y>a.y1)a.y1=y;if(!x||!y||x===w-1||y===h-1)a.edge=true;
      if(x&&!id[i-1]&&is(i-1)){id[i-1]=k;Q[tl++]=i-1}if(x<w-1&&!id[i+1]&&is(i+1)){id[i+1]=k;Q[tl++]=i+1}if(y&&!id[i-w]&&is(i-w)){id[i-w]=k;Q[tl++]=i-w}if(y<h-1&&!id[i+w]&&is(i+w)){id[i+w]=k;Q[tl++]=i+w}}}return {id,A}};
const cmGrow=(A,w,h,r)=>{const N=w*h,T=new Uint8Array(N),O=new Uint8Array(N);for(let y=0;y<h;y++){let c=0;for(let x=-r;x<w;x++){if(x+r<w&&A[y*w+x+r])c++;if(x-r-1>=0&&A[y*w+x-r-1])c--;if(x>=0&&c)T[y*w+x]=1}}
  for(let x=0;x<w;x++){let c=0;for(let y=-r;y<h;y++){if(y+r<h&&T[(y+r)*w+x])c++;if(y-r-1>=0&&T[(y-r-1)*w+x])c--;if(y>=0&&c)O[y*w+x]=1}}return O};
// the sheet of paper as a small mask, 1 = paper. A page that fills the photo gives all ones
function cmSheet(src){const k=Math.min(1,320/Math.max(src.width,src.height)),w=Math.round(src.width*k),h=Math.round(src.height*k),N=w*h,s=cmCanvas(w,h),g=s.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data,L=new Float32Array(N),V=new Float32Array(N);for(let i=0;i<N;i++)V[i]=Math.min(d[i*4],d[i*4+1],d[i*4+2]);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let t=0,c=0;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++)if(x+p>=0&&x+p<w&&y+q>=0&&y+q<h){t+=V[(y+q)*w+x+p];c++}L[y*w+x]=t/c}
  const srt=Float32Array.from(L).sort(),lo=srt[(N*.02)|0],hi=srt[(N*.95)|0],C=[];
  for(let t=1;t<20;t++){const v=lo+(hi-lo)*t/20,R=cmAreas(w,h,i=>L[i]>v);let b=0;R.A.forEach((a,j)=>{if(a&&(!b||a.n>R.A[b].n))b=j});if(!b||R.A[b].n<N*.1)continue;
    // the outline pulled tight round it, like a rubber band
    const P=[];for(let y=0;y<h;y++){let a=-1,z=-1;for(let x=0;x<w;x++)if(R.id[y*w+x]===b){if(a<0)a=x;z=x}if(a>=0)P.push([a,y],[z,y])}P.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);
    const cr=(o,p,q)=>(p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0]),half=Z=>{const H=[];for(const p of Z){while(H.length>1&&cr(H[H.length-2],H[H.length-1],p)<=0)H.pop();H.push(p)}H.pop();return H},H=[...half(P),...half([...P].reverse())];
    const M=new Uint8Array(N);let ha=0;for(let y=0;y<h;y++){let a=1e9,z=-1e9;H.forEach((p,i)=>{const q=H[(i+1)%H.length];if((p[1]<=y&&q[1]>=y)||(q[1]<=y&&p[1]>=y)){const x=p[1]===q[1]?null:p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]);for(const u of x===null?[p[0],q[0]]:[x]){if(u<a)a=u;if(u>z)z=u}}});for(let x=Math.max(0,Math.ceil(a-.01));x<=z+.01&&x<w;x++){M[y*w+x]=1;ha++}}
    const out=cmAreas(w,h,i=>R.id[i]!==b);let holes=0;out.A.forEach(a=>{if(a&&!a.edge)holes+=a.n});const solid=Math.min(1,(R.A[b].n+holes)/ha);
    // how sharply it drops at its sides: paper on a table does, a shadow doesn't
    let st=0,sn=0;const cx=H.reduce((a,p)=>a+p[0],0)/H.length,cy=H.reduce((a,p)=>a+p[1],0)/H.length;H.forEach((p,i)=>{const q=H[(i+1)%H.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(!l)return;let nx=(q[1]-p[1])/l,ny=-(q[0]-p[0])/l;const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;if((mx-cx)*nx+(my-cy)*ny<0){nx=-nx;ny=-ny}
      for(let u=0;u<l;u+=2){const x=p[0]+(q[0]-p[0])*u/l,y=p[1]+(q[1]-p[1])*u/l,ox=Math.round(x+nx*4),oy=Math.round(y+ny*4),ix=Math.round(x-nx*4),iy=Math.round(y-ny*4);if(ox<0||oy<0||ox>=w||oy>=h||ix<0||iy<0||ix>=w||iy>=h)continue;sn++;const I=L[iy*w+ix];if(L[oy*w+ox]<I*.86)st++}});
    if(sn<(w+h)*.12)continue;const sc=solid**3*(st/sn);if(sc>.3)C.push({M,t:v,s:sc})}
  // a table can look like the sheet too, with the real one inside it. Go in only when what lies between isn't just paper in shadow
  const top=Math.max(0,...C.map(c=>c.s)),look=is=>{let n=0,a=[0,0,0],r=0;for(let i=0;i<N;i++)if(is(i)){n++;for(let c=0;c<3;c++)a[c]+=d[i*4+c];r+=Math.abs(V[i]-L[i])/(L[i]+1)}const z=a[0]+a[1]+a[2]||1;return {n,c:a.map(v=>v/z),r:r/(n||1)}};
  let best=C.find(c=>c.s===top)||null;for(const c of C)if(best&&c.t>best.t&&c.s>top*.74){const o=best.M,z=look(i=>o[i]&&!c.M[i]),y=look(i=>c.M[i]&&L[i]>c.t);if(z.n<N*.03||Math.hypot(...z.c.map((v,k)=>v-y.c[k]))>.03||z.r>y.r*2.2)best=c}
  const M=best?best.M:new Uint8Array(N).fill(1);
  if(best){// slivers of table inside the rubber band, where the paper curls: they look like the table next to them
    const B=new Float32Array(N*4),r=14;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!M[i])continue;let near=false;for(const [p,q] of [[r,0],[-r,0],[0,r],[0,-r]]){const X=x+p,Y=y+q;if(X>=0&&Y>=0&&X<w&&Y<h&&!M[Y*w+X])near=true}if(!near||L[i]>best.t)continue;
      let n=0,a=[0,0,0];for(let q=-r;q<=r;q+=2)for(let p=-r;p<=r;p+=2){const X=x+p,Y=y+q;if(X<0||Y<0||X>=w||Y>=h||M[Y*w+X])continue;const j=(Y*w+X)*4;n++;for(let c=0;c<3;c++)a[c]+=d[j+c]}if(n){const z=a[0]+a[1]+a[2]+1,e=[0,1,2].map(c=>{let v=0,m=0;for(let q=-2;q<3;q++)for(let p=-2;p<3;p++){const X=x+p,Y=y+q;if(X>=0&&Y>=0&&X<w&&Y<h&&M[Y*w+X]){v+=d[(Y*w+X)*4+c];m++}}return v/m}),o=e[0]+e[1]+e[2]+1;if(Math.hypot(...e.map((v,c)=>v/o-a[c]/z))<.034&&Math.abs(o-z/n)<66)B[i]=1}}
    // only long ones: a wing or a tail that runs off the side of the page is his drawing
    const Z=cmAreas(w,h,i=>B[i]);for(let i=0;i<N;i++)if(B[i]){const a=Z.A[Z.id[i]];if(Math.max(a.x1-a.x0,a.y1-a.y0)<Math.max(w,h)*.2)B[i]=0}
    let go=true;while(go){go=false;for(let i=0;i<N;i++)if(M[i]&&B[i]){const x=i%w,y=(i/w)|0;if((x&&!M[i-1])||(x<w-1&&!M[i+1])||(y&&!M[i-w])||(y<h-1&&!M[i+w])){M[i]=0;go=true}}}}
  return {M,w,h,all:!best}}
// pencil lines in a page's brightness (0 to 1), however faint, as a mask. Faint ones count only when they belong to a long line
function cmLines(lw,rim,w,h){const N=w*h,U=Math.max(w,h),v=cmBlur(lw,w,h,1,1),r=Math.max(4,Math.round(U/200)),s=Math.round(r*.71),O=new Float32Array(N),D=[[r,0],[0,r],[s,s],[s,-s]];
  for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){const i=y*w+x;if(rim[i])continue;let b=0;for(const [p,q] of D){const j=q*w+p,m=Math.min(v[i-j],v[i+j]);if(m-v[i]>b*m)b=(m-v[i])/m}O[i]=b}
  const Z=cmAreas(w,h,i=>O[i]>.075),st=new Uint32Array(Z.A.length),M=new Uint8Array(N);for(let i=0;i<N;i++)if(O[i]>.18)st[Z.id[i]]++;
  // the printed lines of a lined page: many long, straight, faint ones, all running the same way
  // (looked for on every third pixel, which is plenty for lines this long)
  {const q=3,W=(w/q)|0,H=(h/q)|0,F=new Uint8Array(W*H);for(let y=0;y<H*q;y++)for(let x=0;x<W*q;x++)if(O[y*w+x]>.03)F[((y/q)|0)*W+((x/q)|0)]=1;
    for(const V of [0,1]){const a=V?H:W,b=V?W:H,L=Math.round(U/q*.3),R=new Uint8Array(W*H),hit=new Uint8Array(b);for(let t=-5;t<=5;t++)for(let y=0;y<b;y++){let c=0;const at=x=>{const Y=y+Math.round((x-a/2)*t/40);return Y<0||Y>=b?-1:V?x*W+Y:Y*W+x},on=x=>{const i=at(x);return i<0?0:F[i]};
        for(let x=0;x<a;x++){c+=on(x);if(x>=L)c-=on(x-L);if(x>=L-1&&c>L*.85){hit[y]=1;for(let u=x-L+1;u<=x;u++){const i=at(u);if(i>=0)R[i]=1}}}}
      let n=0;for(let y=1;y<b;y++)if(hit[y]&&!hit[y-1])n++;if(n>=5){const g=cmGrow(R,W,H,1);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(g[Math.min(H-1,(y/q)|0)*W+Math.min(W-1,(x/q)|0)])Z.id[y*w+x]=0}}}
  for(let i=0;i<N;i++){const k=Z.id[i],a=Z.A[k];if(k&&st[k]>6&&Math.max(a.x1-a.x0,a.y1-a.y0)>U/45)M[i]=1}return M}
// clean: the picture is finished art on plain white, not a photo of paper. Its colours are left exactly as they are
function cmCut(src,clean){const w=src.width,h=src.height,N=w*h,g=src.getContext('2d',{willReadFrequently:true}),D=g.getImageData(0,0,w,h),d=D.data,n=16,bw=w/n,bh=h/n,G=[],S=clean?{all:true}:cmSheet(src),own=clean?new Uint8ClampedArray(d):d;
  // the sheet at full size, a hair inside its real edge
  const off=new Uint8Array(N);if(!S.all)for(let y=0;y<h;y++){const Y=Math.min(S.h-1,(y/h*S.h)|0);for(let x=0;x<w;x++)if(!S.M[Y*S.w+Math.min(S.w-1,(x/w*S.w)|0)])off[y*w+x]=1}
  const rim=S.all?off:cmGrow(off,w,h,Math.round(Math.max(w,h)/170));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const H=[[],[],[]];let seen=0;for(let q=(y*bh)|0;q<(y+1)*bh&&q<h;q+=5)for(let p=(x*bw)|0;p<(x+1)*bw&&p<w;p+=5){const i=q*w+p;seen++;if(rim[i])continue;for(let k=0;k<3;k++)H[k].push(d[i*4+k])}G.push(H[0].length>seen*.25?H.map(a=>{a.sort((u,v)=>u-v);return a[Math.floor(a.length*.8)]}):null)}
  // the light on the page is a smooth surface: fit one through the brightest patches, drop the patches that don't belong (colour), fit again
  const base=(x,y)=>[1,x,y,x*x,x*y,y*y],lum=v=>v[0]+v[1]+v[2],at=i=>[(i%n)/n-.5,((i/n)|0)/n-.5];
  const fit=(I,k,m)=>{const A=Array.from({length:m},()=>new Float64Array(m+1));for(const i of I){const b=base(...at(i)),v=k<0?lum(G[i]):G[i][k];for(let r=0;r<m;r++){for(let c=0;c<m;c++)A[r][c]+=b[r]*b[c];A[r][m]+=b[r]*v}}
    for(let r=0;r<m;r++){A[r][r]+=1e-4*I.length;for(let q=r+1;q<m;q++){const f=A[q][r]/A[r][r];for(let c=r;c<=m;c++)A[q][c]-=f*A[r][c]}}const o=new Float64Array(m);for(let r=m-1;r>=0;r--){let v=A[r][m];for(let c=r+1;c<m;c++)v-=A[r][c]*o[c];o[r]=v/A[r][r]}return i=>{const b=base(...at(i));let v=0;for(let r=0;r<m;r++)v+=b[r]*o[r];return v}};
  const all=G.map((v,i)=>v?i:-1).filter(i=>i>=0);if(all.length<9)return null;
  let I=[];for(let Y=0;Y<n;Y+=4)for(let X=0;X<n;X+=4){let b=-1;for(let q=0;q<4;q++)for(let p=0;p<4;p++){const i=(Y+q)*n+X+p;if(G[i]&&(b<0||lum(G[i])>lum(G[b])))b=i}if(b>=0)I.push(b)}
  for(let z=0;z<9;z++){const m=z<5?3:6,f=fit(I,-1,m),J=z<4?I.filter(i=>lum(G[i])>f(i)*.9):all.filter(i=>Math.abs(lum(G[i])/f(i)-1)<.09);if(J.length>=6)I=J}
  const m=I.length>20?6:3,ff=[0,1,2].map(k=>fit(I,k,m)),ok=new Set(I),M=G.map((v,i)=>ok.has(i)?v:ff.map(f=>Math.max(40,Math.min(255,f(i)))));
  const ink=new Uint8Array(N),lw=new Float32Array(N),up=v=>{v=(v-.07)/.89;return v<=0?0:v>=1?1:v};
  for(let y=0;y<h;y++){const fy=Math.max(0,Math.min(n-1.001,y/bh-.5)),y0=fy|0,ty=fy-y0;for(let x=0;x<w;x++){const i=y*w+x,j=i*4;if(rim[i]){d[j]=d[j+1]=d[j+2]=255;continue}const fx=Math.max(0,Math.min(n-1.001,x/bw-.5)),x0=fx|0,tx=fx-x0,a=M[y0*n+x0],b=M[y0*n+x0+1],c=M[(y0+1)*n+x0],e=M[(y0+1)*n+x0+1],v=[0,0,0];let lo=1;
      for(let k=0;k<3;k++){const p=(a[k]*(1-tx)+b[k]*tx)*(1-ty)+(c[k]*(1-tx)+e[k]*tx)*ty;v[k]=d[j+k]/(p||1);if(v[k]<lo)lo=v[k]}if(lo<.82)ink[i]=Math.max(...v)-Math.min(...v)>.22||lo<.4?1:2;lw[i]=lo;
      // paper goes to pure white, pencil gets deeper and brighter
      const l=v[0]*.3+v[1]*.59+v[2]*.11;const u=up(l)**1.3,q=Math.max(...v)-Math.min(...v),s=(1.6+1.4*clamp01(1-q*4))*clamp01((q-.012)/.025);for(let k=0;k<3;k++)d[j+k]=255*clamp01(u+(v[k]-l)*s)}}
  // finished art: start at the plain white edge and walk in. A soft shadow on the floor is walked over too, the creature's edge is a step
  if(clean){const v=new Float32Array(N);for(let i=0;i<N;i++)v[i]=own[i*4]*.3+own[i*4+1]*.59+own[i*4+2]*.11;const B=cmBlur(v,w,h,1,1),r=Math.max(2,Math.round(Math.max(w,h)/400)),wall=new Uint8Array(N);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4,a=x<w-3?i+3:i,b=y<h-3?i+3*w:i;if(Math.max(own[j],own[j+1],own[j+2])-Math.min(own[j],own[j+1],own[j+2])>18||B[i]<130||Math.abs(B[a]-B[i])>5||Math.abs(B[b]-B[i])>5)wall[i]=1}
    // the walls are thickened first, so it can't slip through a faint spot in an edge, and it steps back up to them afterwards
    const fat=cmGrow(wall,w,h,r),Z=cmAreas(w,h,i=>!fat[i]),E=new Uint8Array(Z.A.length),R=new Uint8Array(N);Z.A.forEach((a,k)=>{if(a&&a.edge)E[k]=1});for(let i=0;i<N;i++)R[i]=E[Z.id[i]];const G2=cmGrow(R,w,h,r);for(let i=0;i<N;i++)ink[i]=G2[i]&&!wall[i]?0:1}
  // a soft grey shadow, where the paper curls, isn't pencil: pencil is darker than what's next to it
  if(!clean){const r=Math.round(Math.max(w,h)/45),I2=new Float64Array((w+1)*(h+1)),I3=new Float64Array((w+1)*(h+1)),sum=(A,a,b,c,e)=>A[e*(w+1)+b]-A[c*(w+1)+b]-A[e*(w+1)+a]+A[c*(w+1)+a];for(let y=0;y<h;y++){let a=0,n=0;for(let x=0;x<w;x++){if(!rim[y*w+x]){a+=lw[y*w+x];n++}I3[(y+1)*(w+1)+x+1]=I3[y*(w+1)+x+1]+n;I2[(y+1)*(w+1)+x+1]=I2[y*(w+1)+x+1]+a}}
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(ink[i]!==2)continue;const a=Math.max(0,x-r),b=Math.min(w,x+r+1),c=Math.max(0,y-r),e=Math.min(h,y+r+1),q=sum(I2,a,b,c,e)/sum(I3,a,b,c,e);ink[i]=lw[i]<q*.9?1:0}}
  // thin pale pencil: a line is darker than the paper on both sides of it. The edge of a shadow is only darker than one
  const line=clean?new Uint8Array(N):cmLines(lw,rim,w,h);for(let i=0;i<N;i++)if(line[i])ink[i]=1;
  // a grey patch with hardly a line in it is the shadow of a hand or the phone
  if(!clean){const Z=cmAreas(w,h,i=>ink[i]),n=new Uint32Array(Z.A.length),c=new Uint32Array(Z.A.length);for(let i=0;i<N;i++){const k=Z.id[i];if(!k)continue;if(line[i])n[k]++;const j=i*4;if(Math.max(d[j],d[j+1],d[j+2])-Math.min(d[j],d[j+1],d[j+2])>70)c[k]++}
    for(let i=0;i<N;i++){const k=Z.id[i],a=Z.A[k];if(k&&a.n>N*.0004&&n[k]<a.n*.12&&c[k]<a.n*.12){ink[i]=0;d[i*4]=d[i*4+1]=d[i*4+2]=255}}}
  // other doodles that the photo or the scissors cut in half, and their neighbours, are rubbed out. Little things beside him stay
  {const fat=cmGrow(ink,w,h,1),Z=cmAreas(w,h,i=>fat[i]),A=Z.A,cut=new Uint8Array(A.length);let b=1;A.forEach((a,k)=>{if(a&&a.n>A[b].n)b=k});if(A.length>1){const m=A[b],tx=w*.03,ty=h*.03;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=Z.id[i];if(k&&(!x||!y||x===w-1||y===h-1||rim[i-1]||rim[i+1]||rim[i-w]||rim[i+w]))cut[k]=1}
    const out=a=>a.x1<m.x0+tx||a.x0>m.x1-tx||a.y1<m.y0+ty||a.y0>m.y1-ty,big=a=>(a.x1-a.x0)*(a.y1-a.y0)>N*.002,gone=A.map((a,k)=>!!a&&k!==b&&!!cut[k]&&out(a)),
      rub=A.map((a,k)=>!!a&&(gone[k]||k!==b&&out(a)&&A.some((g,q)=>gone[q]&&big(g)&&((a.y0>=g.y0-ty&&a.y1<=g.y1+ty)||(a.x0>=g.x0-tx&&a.x1<=g.x1+tx)))));
    const E=cmGrow(Uint8Array.from(Z.id,k=>k&&rub[k]?1:0),w,h,3);for(let i=0;i<N;i++)if(E[i]&&!(Z.id[i]&&!rub[Z.id[i]])){ink[i]=0;d[i*4]=d[i*4+1]=d[i*4+2]=255}}}
  // his drawing: everything that open paper at the sheet's edge can't reach. A wider join is used when a line has gaps
  const solid=R=>{const fat=cmGrow(ink,w,h,R),P=cmAreas(w,h,i=>!fat[i]),E=new Uint8Array(P.A.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(P.id[i]&&(rim[i]||!x||!y||x===w-1||y===h-1))E[P.id[i]]=1}let o=new Uint8Array(N),t=0;for(let i=0;i<N;i++)if(P.id[i]&&E[P.id[i]])o[i]=1;o=cmGrow(o,w,h,R);for(let i=0;i<N;i++)if(!o[i])t++;return {o,t}};
  const U=Math.max(w,h);let A=solid(Math.max(2,Math.round(U/260)));const B=solid(Math.round(U/95));if(B.t>A.t*1.18)A=B;
  const O=cmAreas(w,h,i=>!A.o[i]);if(O.A.length<2)return null;let big=1;O.A.forEach((a,k)=>{if(a&&a.n>O.A[big].n)big=k});const a0=O.A[big],mk=new Uint32Array(O.A.length);for(let i=0;i<N;i++)if(O.id[i]){const j=i*4;if(clean||line[i]||Math.max(d[j],d[j+1],d[j+2])-Math.min(d[j],d[j+1],d[j+2])>70)mk[O.id[i]]++}const keep=O.A.map((a,k)=>!!a&&(k===big||a.n>N*.0004&&mk[k]>a.n*.12));
  let x0=w,y0=h,x1=0,y1=0;O.A.forEach((a,k)=>{if(keep[k]){x0=Math.min(x0,a.x0);y0=Math.min(y0,a.y0);x1=Math.max(x1,a.x1);y1=Math.max(y1,a.y1)}});if(a0.n<N*.004)return null;
  // a smooth white edge all round, like a sticker cut with scissors
  const e=Math.round(Math.max(x1-x0,y1-y0)/42),pd=e*4,cw=x1-x0+1+2*pd,ch=y1-y0+1+2*pd,t=cmCanvas(cw,ch),q=t.getContext('2d'),T=q.createImageData(cw,ch);
  const near=cmGrow(ink,w,h,2),K=new Uint8Array(cw*ch);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(keep[O.id[y*w+x]])K[(y-y0+pd)*cw+x-x0+pd]=1;
  // K is grown in a circle, small bays are closed, then the edge is rounded off
  const pic=new Float32Array(cw*ch);{const F=1e6,dist=on=>{const f=new Float32Array(cw*ch);for(let i=0;i<f.length;i++)f[i]=on(i)?0:F;const a=1,b=Math.SQRT2;for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=y*cw+x;let v=f[i];if(x)v=Math.min(v,f[i-1]+a);if(y){v=Math.min(v,f[i-cw]+a);if(x)v=Math.min(v,f[i-cw-1]+b);if(x<cw-1)v=Math.min(v,f[i-cw+1]+b)}f[i]=v}
      for(let y=ch-1;y>=0;y--)for(let x=cw-1;x>=0;x--){const i=y*cw+x;let v=f[i];if(x<cw-1)v=Math.min(v,f[i+1]+a);if(y<ch-1){v=Math.min(v,f[i+cw]+a);if(x<cw-1)v=Math.min(v,f[i+cw+1]+b);if(x)v=Math.min(v,f[i+cw-1]+b)}f[i]=v}return f};
    const o=dist(i=>K[i]),far=e*3.2,z=dist(i=>o[i]>far);for(let i=0;i<pic.length;i++)pic[i]=clamp01(z[i]-(far-e)+.5)}
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=(y*cw+x)*4,X=x-pd+x0,Y=y-pd+y0,s=X>=0&&Y>=0&&X<w&&Y<h?Y*w+X:-1,on=s>=0&&(keep[O.id[s]]||near[s]&&!O.id[s]);for(let k=0;k<3;k++)T.data[i+k]=on?Math.min(254,own[s*4+k]):255;T.data[i+3]=pic[y*cw+x]*255}
  q.putImageData(T,0,0);const cr=pd-e-2,f=cmCanvas(cw-2*cr,ch-2*cr);f.getContext('2d').drawImage(t,-cr,-cr);return f}

/* ---------- a paper drawing, redrawn on his own device ----------
   His lines are found, smoothed and made bold; his colouring-in is spread until the white gaps close; then each shape is lit.
   In a cut-out, pure white (255) is the sticker's edge and everything inside his drawing is 254 or less, see cmCut */
const CM_ARTS=[['toon','Cartoon'],['','My drawing'],['bold','Bold'],['paint','Painted'],['neon','Neon']];
// a soft blur of plain numbers: a running average, twice each way
function cmBlur(A,w,h,r,n=2){const m=1/(2*r+1),cl=(v,t)=>v<0?0:v>t?t:v;let S=A;for(let z=0;z<n;z++){const X=new Float32Array(w*h),T=new Float32Array(w*h);
  for(let y=0;y<h;y++){const o=y*w;let c=0;for(let k=-r;k<=r;k++)c+=S[o+cl(k,w-1)];for(let x=0;x<w;x++){X[o+x]=c*m;c+=S[o+cl(x+r+1,w-1)]-S[o+cl(x-r,w-1)]}}
  for(let x=0;x<w;x++){let c=0;for(let k=-r;k<=r;k++)c+=X[cl(k,h-1)*w+x];for(let y=0;y<h;y++){T[y*w+x]=c*m;c+=X[cl(y+r+1,h-1)*w+x]-X[cl(y-r,h-1)*w+x]}}S=T}return S}
function cmInk(src,style,pow){if(!style||!src)return src;const w=src.width,h=src.height,N=w*h,cv=cmCanvas(w,h),g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0);const D=g.getImageData(0,0,w,h),d=D.data,U=Math.max(w,h);
  const L=new Float32Array(N),C=new Float32Array(N),In=new Uint8Array(N);for(let i=0,j=0;i<N;i++,j+=4){const a=d[j],b=d[j+1],c=d[j+2];L[i]=(a*.3+b*.59+c*.11)/255;C[i]=(Math.max(a,b,c)-Math.min(a,b,c))/255;In[i]=d[j+3]>250&&(a<255||b<255||c<255)?1:0}
  // his lines: darker than what is beside them, and greyer than colouring-in
  const near=cmBlur(L,w,h,Math.max(3,Math.round(U/110))),raw=new Float32Array(N);for(let i=0;i<N;i++)if(In[i]){const v=(near[i]-L[i])/(near[i]+.05)-C[i]*.46,dark=L[i]<.3&&C[i]<.3?1:0;raw[i]=Math.max(clamp01((v-.03)*8),dark)}
  // a faint stretch counts when it carries on from a clear line
  {const Z=cmAreas(w,h,i=>raw[i]>.22),st=new Uint32Array(Z.A.length);for(let i=0;i<N;i++)if(raw[i]>.7)st[Z.id[i]]++;for(let i=0;i<N;i++){const k=Z.id[i];if(!k){raw[i]*=.5;continue}const a=Z.A[k];if(Math.max(a.x1-a.x0,a.y1-a.y0)<U/60||st[k]<a.n*.12)raw[i]=0;else raw[i]=Math.max(raw[i],.62)}}
  const fat=style==='bold'?1.5:style==='neon'?.85:1.1,r=Math.max(1,Math.round(U/520*fat)),E=cmBlur(cmBlur(raw,w,h,r),w,h,Math.max(1,r>>1),1),ln=new Float32Array(N);for(let i=0;i<N;i++)ln[i]=clamp01((E[i]-(.29-.08*fat))*7);
  {const f=cmBlur(raw,w,h,1,1);for(let i=0;i<N;i++)ln[i]=Math.max(ln[i],clamp01((f[i]-.42)*3.2)*.9)}
  // his colours, spread between the lines on a smaller copy. Strong colour counts for more, so it runs into the white gaps
  const q=Math.max(1,Math.round(U/420)),W=Math.ceil(w/q),H=Math.ceil(h/q),M=W*H;let F=[0,1,2,3].map(()=>new Float32Array(M));const wall=new Uint8Array(M),lk=new Float32Array(M),nn=new Float32Array(M);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,s=((y/q)|0)*W+((x/q)|0),j=i*4;nn[s]++;if(!In[i]){wall[s]|=2;continue}if(ln[i]>.4){lk[s]++;continue}const t=.012+C[i]**1.35;F[3][s]+=t;for(let k=0;k<3;k++)F[k][s]+=t*d[j+k]}
  for(let s=0;s<M;s++)if(lk[s]>nn[s]*.2)wall[s]|=1;else if(wall[s]&2&&F[3][s]<=0)wall[s]|=1;
  // two strong colours side by side stay apart (a red smile on a blue tummy): bit 1 = not to the right, bit 2 = not down
  const A0=[0,1,2,3].map(()=>new Float32Array(M)),no=new Uint8Array(M);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,s=((y/q)|0)*W+((x/q)|0);if(In[i]){A0[3][s]++;for(let k=0;k<3;k++)A0[k][s]+=d[i*4+k]}}
  {const v=(k,s)=>A0[k][s]/(A0[3][s]||1),str=s=>Math.max(v(0,s),v(1,s),v(2,s))-Math.min(v(0,s),v(1,s),v(2,s))>85,far=(a,b)=>str(a)&&str(b)&&Math.hypot(v(0,a)-v(0,b),v(1,a)-v(1,b),v(2,a)-v(2,b))>105;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const s=y*W+x;if(x<W-1&&(far(s,s+1)||x&&far(s-1,s+1)))no[s]|=1;if(y<H-1&&(far(s,s+W)||y&&far(s-W,s+W)))no[s]|=2}}
  for(let z=0;z<(style==='paint'?90:170);z++){const G=F.map(a=>new Float32Array(a.length));for(let y=0;y<H;y++)for(let x=0;x<W;x++){const s=y*W+x;if(wall[s]&1)continue;let n=2,a=F[0][s]*2,b=F[1][s]*2,c=F[2][s]*2,e=F[3][s]*2;for(let t=0;t<4;t++){const o=t===0?(x&&!(no[s-1]&1)?s-1:-1):t===1?(x<W-1&&!(no[s]&1)?s+1:-1):t===2?(y&&!(no[s-W]&2)?s-W:-1):(y<H-1&&!(no[s]&2)?s+W:-1);if(o<0||wall[o]&1)continue;n++;a+=F[0][o];b+=F[1][o];c+=F[2][o];e+=F[3][o]}G[0][s]=a/n;G[1][s]=b/n;G[2][s]=c/n;G[3][s]=e/n}F=G}
  // flatter still for the bold and cartoon looks: each shape leans towards its own average
  if(style==='bold'||style==='toon'){const Z=cmAreas(W,H,i=>!(wall[i]&1)&&F[3][i]>1e-6),T=Z.A.map(()=>[0,0,0,0]);for(let s2=0;s2<M;s2++){const k=Z.id[s2];if(k){const t=T[k],e=F[3][s2];for(let c=0;c<3;c++)t[c]+=F[c][s2]/e;t[3]++}}
    for(let s2=0;s2<M;s2++){const k=Z.id[s2];if(k){const t=T[k],e=F[3][s2],m=t[3]>M*.05?0:.7;for(let c=0;c<3;c++)F[c][s2]=(F[c][s2]/e*(1-m)+t[c]/t[3]*m)*e}}}
  // under the lines the colour of whatever is beside them
  for(let z=0;z<8;z++){const fill=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const s=y*W+x;if(F[3][s]>1e-6)continue;for(const o of [x?s-1:-1,x<W-1?s+1:-1,y?s-W:-1,y<H-1?s+W:-1])if(o>=0&&F[3][o]>1e-6){fill.push([s,o]);break}}for(const [s,o] of fill)for(let k=0;k<4;k++)F[k][s]=F[k][o]}
  const col=[0,1,2].map(k=>{const A=new Float32Array(M);for(let s=0;s<M;s++)A[s]=F[3][s]>1e-6?F[k][s]/F[3][s]:255;return A});
  // each shape swells towards its middle: that is what the light falls on
  const op=new Float32Array(N);for(let i=0;i<N;i++)op[i]=In[i]&&ln[i]<.5?1:0;const B=cmBlur(op,w,h,Math.round(U/(style==='paint'?34:46))),fig=cmBlur(Float32Array.from(In),w,h,Math.round(U/22));
  const [, ,c1,c2,c3]=cmPow(pow),hx=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)),n1=hx(c1),n3=hx(cmMix(c3,'#05060f',.72)),halo=style==='neon'?cmBlur(ln,w,h,Math.round(U/70)):null,st=Math.max(2,Math.round(U/200));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4;if(!In[i]&&!ln[i]){if(style==='neon'&&d[j+3])for(let k=0;k<3;k++)d[j+k]=n3[k]*.8+(n1[k]-n3[k])*Math.min(1,halo[i]*1.9);continue}
    const fx=Math.max(0,Math.min(W-1.001,(x+.5)/q-.5)),fy=Math.max(0,Math.min(H-1.001,(y+.5)/q-.5)),X=fx|0,Y=fy|0,tx=fx-X,ty=fy-Y,s=Y*W+X,o=[0,0,0];for(let k=0;k<3;k++){const A=col[k];o[k]=(A[s]*(1-tx)+A[s+1]*tx)*(1-ty)+(A[s+W]*(1-tx)+A[s+W+1]*tx)*ty}
    let l=o[0]*.3+o[1]*.59+o[2]*.11,ch=Math.max(...o)-Math.min(...o),sat=ch<3?1:1.2+3.4*clamp01(1-ch/62)**1.4;l=Math.min(l,255-ch*sat*.28);for(let k=0;k<3;k++)o[k]=Math.max(0,Math.min(255,l+(o[k]-l)*sat));
    const x0=Math.max(0,x-st),x1=Math.min(w-1,x+st),y0=Math.max(0,y-st),y1=Math.min(h-1,y+st),lit=((B[y*w+x1]-B[y*w+x0])*.55+(B[y1*w+x]-B[y0*w+x])*.85)*U/200/st*2+(fig[y1*w+x]-fig[y0*w+x])*2.2;
    if(style==='toon'){const a=clamp01((-lit-.2)*14),b=clamp01((lit-.3)*14);for(let k=0;k<3;k++){o[k]*=1-a*[.26,.24,.13][k];o[k]+=(255-o[k])*b*.5}}
    if(style==='paint'){const a=clamp01(-lit*1.5),b=clamp01(lit*1.35);for(let k=0;k<3;k++){o[k]*=1-a*[.46,.44,.28][k];o[k]+=(255-o[k])*b*.62}}
    if(style==='neon'){const e=Math.min(1,halo[i]*1.9);for(let k=0;k<3;k++)o[k]=n3[k]+o[k]*(.12+.36*clamp01((ch-4)/26))+(n1[k]-n3[k])*e*.75}
    const m=ln[i],t=style==='neon'?[255,255,255].map((v,k)=>v*.72+n1[k]*.28):style==='paint'?o.map((v,k)=>v*.22+[28,20,40][k]):[20,20,32];for(let k=0;k<3;k++)d[j+k]=o[k]+(t[k]-o[k])*m}
  g.putImageData(D,0,0);return cv}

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
