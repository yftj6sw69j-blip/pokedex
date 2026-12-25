/* fx.js: the big moments. A foil pack he tears open with his finger, and struck-metal medals for
   level-ups and trophies.
   JOURNEYS (MeFit motion rules: one object, one journey, no fades)
   Pack:  tapped set → spins into a foil pack → tears along the zigzag under his finger → the cards rise
          out of the opening → the wrapper drops away → each card turns over → all of them deal into the grid.
   Medal: the level chip or trophy tab → spins up as a medal on an arc → lands with a ring of light →
          words slide up → the medal flies home and the chip bumps.
   BATTERY: everything is drawn on ONE canvas whose loop only runs while something is moving. When the last
   spark lands the loop stops; CSS/WAAPI moves here all have an end. Nothing in this file loops forever. */

const FXS={loops:0};                                   // how many canvas loops are running now (0 at rest; used by the checks)
const fxRnd=(a,b)=>a+Math.random()*(b-a), TAU=Math.PI*2;
const EXIT=bez(.3,0,.8,.15);

/* ---------- one canvas, one loop, sleeps when idle ---------- */
const fxGlowC={};
function fxGlow(col){if(fxGlowC[col])return fxGlowC[col];const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'#fff');r.addColorStop(.18,col);r.addColorStop(1,col+'00');g.fillStyle=r;g.fillRect(0,0,64,64);return fxGlowC[col]=c}
const fxSoftC={};
function fxSoft(col){if(fxSoftC[col])return fxSoftC[col];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,col+'d9');r.addColorStop(.35,col+'70');r.addColorStop(.7,col+'1c');r.addColorStop(1,col+'00');g.fillStyle=r;g.fillRect(0,0,128,128);return fxSoftC[col]=c}
function fxStage(host){const cv=document.createElement('canvas');cv.className='fx-cv';cv.setAttribute('aria-hidden','true');host.appendChild(cv);
  const W=innerWidth,H=innerHeight,d=Math.min(2,devicePixelRatio||1),g=cv.getContext('2d');cv.width=W*d;cv.height=H*d;
  const S={cv,g,W,H,parts:[],draw:null,dead:false};let raf=0,last=0;
  const frame=now=>{raf=0;const dt=Math.min(.034,Math.max(.001,(now-last)/1000));last=now;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
    const more=S.draw?S.draw(g,now):false;fxParts(g,S,dt);
    if(!S.dead&&(more||S.parts.length))raf=requestAnimationFrame(frame);else FXS.loops--};
  S.kick=()=>{if(raf||S.dead)return;FXS.loops++;last=performance.now();raf=requestAnimationFrame(frame)};
  S.end=()=>{if(S.dead)return;S.dead=true;if(raf){cancelAnimationFrame(raf);raf=0;FXS.loops--}cv.remove();cv.width=cv.height=0};
  return S}
function fxParts(g,S,dt){const P=S.parts;for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t<0)continue;
    if(p.t>=p.life||p.y>S.H+60){P[i]=P[P.length-1];P.pop();continue}
    const dr=Math.exp(-p.drag*dt);p.vx*=dr;p.vy=p.vy*dr+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;
    const u=p.t/p.life,sh=u>.7?1-(u-.7)/.3:1;                      // things shrink to a point at the end, they never fade
    if(p.k==='spark'){const s=p.s*sh,L=Math.min(26,Math.hypot(p.vx,p.vy)*.03);g.globalCompositeOperation='lighter';g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(p.vy,p.vx));g.drawImage(fxGlow(p.c),-s-L,-s,2*s+L,2*s);g.restore();g.globalCompositeOperation='source-over'}
    else if(p.k==='star'){const s=p.s*Math.sin(Math.PI*u);g.save();g.translate(p.x,p.y);g.rotate(p.r);g.globalCompositeOperation='lighter';g.drawImage(fxGlow(p.c),-s*1.3,-s*1.3,s*2.6,s*2.6);g.globalCompositeOperation='source-over';
      g.fillStyle='#fff';g.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4,q=k%2?s*.16:s;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.fill();g.restore()}
    else if(p.k==='coin'){const f=Math.abs(Math.cos(p.t*p.w+p.ph)),s=p.s*sh;g.save();g.translate(p.x,p.y);g.rotate(p.r*.15);g.scale(Math.max(.14,f),1);g.fillStyle=p.c2;g.beginPath();g.arc(0,s*.1,s,0,TAU);g.fill();g.fillStyle=p.c;g.beginPath();g.arc(0,0,s,0,TAU);g.fill();g.fillStyle='#ffffff9c';rlStar(g,0,0,s*.6,s*.27);g.fill();g.restore()}
    else{const f=Math.cos(p.t*p.w+p.ph);g.save();g.translate(p.x+(p.k==='rib'?Math.sin(p.t*5+p.ph)*7:0),p.y);g.rotate(p.r);g.scale(sh,sh*f);g.fillStyle=f>0?p.c:p.c2;
      if(p.k==='rib'){g.beginPath();g.moveTo(-p.s*1.7,-p.s*.3);g.quadraticCurveTo(0,-p.s*1.3,p.s*1.7,-p.s*.3);g.lineTo(p.s*1.7,p.s*.4);g.quadraticCurveTo(0,-p.s*.6,-p.s*1.7,p.s*.4);g.fill()}
      else g.fillRect(-p.s*.6,-p.s*.45,p.s*1.2,p.s*.9);g.restore()}}}
const fxShade=(h,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(h.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
const fxTint=(h,k)=>'#'+[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16);return Math.round(v+(255-v)*k).toString(16).padStart(2,'0')}).join('');
function fxAdd(S,k,x,y,vx,vy,s,c,life,o={}){S.parts.push({k,x,y,vx,vy,s,c,c2:fxShade(c,.55),life,t:-(o.delay||0),g:o.g??0,drag:o.drag??1.6,r:fxRnd(0,TAU),vr:fxRnd(-5,5),w:fxRnd(6,12),ph:fxRnd(0,TAU)});S.kick()}
// a burst: fast sparks, a fountain of foil and ribbons, and a few slow twinkles
function fxBurst(S,x,y,cols,n=60,pow=1){if(RM)return;const pick=()=>cols[Math.floor(Math.random()*cols.length)];
  for(let i=0;i<n*.5;i++){const a=fxRnd(0,TAU),v=fxRnd(140,760)*pow;fxAdd(S,'spark',x,y,Math.cos(a)*v,Math.sin(a)*v,fxRnd(3,8),pick(),fxRnd(.5,1.1),{drag:3})}
  for(let i=0;i<n;i++){const a=-Math.PI/2+fxRnd(-1.25,1.25),v=fxRnd(420,1150)*pow;fxAdd(S,i%3?'foil':'rib',x,y,Math.cos(a)*v,Math.sin(a)*v,fxRnd(5,9),pick(),fxRnd(1.9,3),{g:780,drag:1.5})}
  for(let i=0;i<n*.16;i++){const a=fxRnd(0,TAU),q=fxRnd(90,200);fxAdd(S,'star',x+Math.cos(a)*q,y+Math.sin(a)*q,0,-12,fxRnd(9,20),pick(),fxRnd(.7,1.2),{delay:fxRnd(.1,1.5),drag:0})}}
// a burst over any screen: makes its own canvas and takes it away again when the last piece lands
function fxPop(host,x,y,cols,n,pow){if(RM)return;const S=fxStage(host);fxBurst(S,x,y,cols,n,pow);const t=setInterval(()=>{if(!S.parts.length||!host.isConnected){clearInterval(t);S.end()}},400)}

/* ---------- sound of foil tearing: short filtered noise ticks, one per tooth ---------- */
function fxRip(v=1){if(!soundOn||RM)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  const n=Math.floor(AC.sampleRate*.045),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2;
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=2600+Math.random()*2600;f.Q.value=.8;g.gain.value=.11*v;s.connect(f).connect(g).connect(AC.destination);s.start()}catch(e){}}

/* ================= the foil pack ================= */
const fxImg=(src,ms=1400)=>new Promise(r=>{if(!src)return r(null);const i=new Image();let k=0;const z=v=>{if(!k){k=1;r(v)}};i.onload=()=>z(i);i.onerror=()=>z(null);setTimeout(()=>z(null),ms);i.src=src});
const PK_TY=.135;                                       // the tear line sits 13.5% down the pack, just under the crimp
const pkTeeth=w=>Math.round(w/13), pkAmp=w=>w*.017;
function pkZig(g,w,y,from=0,to=w){const n=pkTeeth(w),s=w/n,a=pkAmp(w);for(let i=0;i<=n*2;i++){const x=i*s/2;if(x<from-.01||x>to+.01)continue;g.lineTo(x,y+(i%2?a:-a))}}
function pkOutline(g,w,h){const n=Math.round(w/7),s=w/n,a=2.2;g.beginPath();for(let i=0;i<=n*2;i++)g.lineTo(i*s/2,i%2?0:a);for(let i=n*2;i>=0;i--)g.lineTo(i*s/2,h-(i%2?0:a));g.closePath()}
async function pkTexture(w,h,o){const d=Math.min(2,devicePixelRatio||1),mk=()=>{const c=document.createElement('canvas');c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);return [c,g]};
  const [art,logo]=await Promise.all([fxImg(o.art),o.logoSet?setPicImg(o.logoSet):fxImg(o.logo)]);
  const foil=(g,plain)=>{pkOutline(g,w,h);g.save();g.clip();
    const b=g.createLinearGradient(0,0,w*.55,h);b.addColorStop(0,fxTint(o.c,.35));b.addColorStop(.35,o.c);b.addColorStop(.7,fxShade(o.c,.62));b.addColorStop(1,o.d);g.fillStyle=b;g.fillRect(0,0,w,h);
    // light bursting from behind the picture
    g.save();g.translate(w/2,h*.55);for(let i=0;i<18;i++){g.rotate(TAU/18);g.fillStyle=i%2?'#ffffff17':'#ffffff08';g.beginPath();g.moveTo(0,0);g.lineTo(-w*.17,-h);g.lineTo(w*.17,-h);g.fill()}g.restore();
    const r=g.createRadialGradient(w/2,h*.55,0,w/2,h*.55,w*.72);r.addColorStop(0,'#ffffffa8');r.addColorStop(.4,'#ffffff2e');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,w,h);
    if(o.foil)o.foil(g,w,h); // extra printing on the foil, such as the Christmas pack's
    // Poké Ball watermark
    g.save();g.translate(w/2,h*.55);g.strokeStyle='#ffffff38';g.lineWidth=w*.03;g.beginPath();g.arc(0,0,w*.4,0,TAU);g.moveTo(-w*.4,0);g.lineTo(-w*.12,0);g.moveTo(w*.12,0);g.lineTo(w*.4,0);g.stroke();g.beginPath();g.arc(0,0,w*.12,0,TAU);g.stroke();g.restore();
    if(!plain){if(art){const s=w*.92;g.save();g.shadowColor='#0008';g.shadowBlur=14*d;g.shadowOffsetY=8*d;g.drawImage(art,(w-s)/2,h*.6-s/2,s,s);g.restore()}
      if(logo){const s=Math.min(w*.84/logo.width,h*.19/logo.height),lw=logo.width*s,lh=logo.height*s;g.save();g.shadowColor='#000a';g.shadowBlur=8*d;g.shadowOffsetY=3*d;g.drawImage(logo,(w-lw)/2,h*.27-lh/2,lw,lh);g.restore()}
      g.textAlign='center';g.textBaseline='middle';const fit=(t,z,max)=>{g.font=`800 ${z}px "Inter Tight",system-ui,sans-serif`;const m=g.measureText(t).width;if(m>max)g.font=`800 ${z*max/m}px "Inter Tight",system-ui,sans-serif`};
      if(!logo){fit(o.name,w*.13,w*.86);g.fillStyle='#fff';g.fillText(o.name,w/2,h*.27)}
      const lb=o.label,bw=w*.46,by=h*.885;g.fillStyle='#000a';g.beginPath();g.roundRect?g.roundRect(w/2-bw/2,by-w*.05,bw,w*.1,w*.05):g.rect(w/2-bw/2,by-w*.05,bw,w*.1);g.fill();fit(lb,w*.052,bw*.86);g.fillStyle='#fff';g.fillText(lb,w/2,by+.5);
      if(o.seal){const x=w*.84,y=h*.42,q=w*.1;g.fillStyle='#0b0b12';g.beginPath();g.arc(x,y,q,0,TAU);g.fill();g.strokeStyle='#ffe27a';g.lineWidth=q*.1;g.beginPath();g.arc(x,y,q*.86,0,TAU);g.stroke();g.fillStyle='#ffe27a';g.font=`800 ${q*1.15}px "Inter Tight",system-ui,sans-serif`;g.fillText('1',x,y-q*.14);g.font=`800 ${q*.27}px "Inter Tight",system-ui,sans-serif`;g.fillText('EDITION',x,y+q*.52)} // the 1st Edition stamp
      g.textAlign='left';g.font=`800 ${w*.036}px "Inter Tight",system-ui,sans-serif`;g.fillStyle='#ffffffd9';g.fillText('TEAR HERE  ›››',w*.05,h*PK_TY-w*.042)}
    // puffed foil: dark edges, a bright ridge a third across
    const v=g.createLinearGradient(0,0,w,0);[[0,'#0000006e'],[.06,'#00000014'],[.13,'#ffffff4a'],[.2,'#ffffff0a'],[.8,'#00000000'],[.93,'#00000026'],[.97,'#ffffff30'],[1,'#00000070']].forEach(x=>v.addColorStop(...x));g.fillStyle=v;g.fillRect(0,0,w,h);
    [[0,.062],[.938,1]].forEach(([a,b])=>{g.fillStyle='#ffffff2e';g.fillRect(0,h*a,w,h*(b-a));for(let x=0;x<w;x+=4){g.fillStyle='#00000030';g.fillRect(x,h*a,1.6,h*(b-a))}g.fillStyle='#0004';g.fillRect(0,a?h*a:h*b,w,1.2)});
    if(!plain){g.setLineDash([4,4]);g.strokeStyle='#ffffff8c';g.lineWidth=1.2;g.beginPath();g.moveTo(0,h*PK_TY);g.lineTo(w,h*PK_TY);g.stroke()}
    g.restore()};
  const [full,g1]=mk(),[back,g2]=mk(),[body,g3]=mk(),[strip,g4]=mk();foil(g1,false);foil(g2,true);
  const cut=(g,top)=>{g.save();g.beginPath();pkZig(g,w,h*PK_TY);if(top){g.lineTo(w,-5);g.lineTo(0,-5)}else{g.lineTo(w,h+5);g.lineTo(0,h+5)}g.closePath();g.clip();g.drawImage(full,0,0,w,h);g.restore();
    g.beginPath();pkZig(g,w,h*PK_TY);g.strokeStyle='#ffffffd0';g.lineWidth=1.6;g.stroke()};      // the white torn edge
  cut(g3,false);cut(g4,true);return {full,back,body,strip,d}}

/* fxPack: runs the pack from arriving to the wrapper dropping away. `inner` (the cards) is a DOM element cw × ch. */
async function fxPack(ov,inner,o){const W=innerWidth,H=innerHeight,cw=o.cw,ch=o.ch,w=Math.round(cw*1.16),h=Math.round(ch*1.3),cx=W/2,cy=H*(o.at||.45),ty=h*PK_TY,off=h*.055; // pack = card + 8% each side; body centre sits 5.5% low
  const rig=document.createElement('div');rig.className='fx-rig';rig.style.transformOrigin=`${cx}px ${cy}px`;ov.appendChild(rig);
  inner.classList.add('fx-inner');inner.style.cssText+=`;width:${cw}px;height:${ch}px;left:${cx-cw/2}px;top:${cy-ch/2}px`;const place=(y,s)=>{inner.style.transform=`translateY(${y}px) scale(${s})`};
  inner.style.visibility='hidden';rig.appendChild(inner);place(off,1);
  const hint=document.createElement('p');hint.className='fx-hint';hint.style.top=(cy+h/2+18)+'px';ov.appendChild(hint);
  if(RM){hint.textContent=o.hint||'Tap to open';inner.style.visibility='';await new Promise(r=>ov.addEventListener('click',r,{once:true}));hint.textContent='';place(0,1);const S=fxStage(rig);return {S,rig,hint,cx,cy,place}}
  const tx=await pkTexture(w,h,o),S=fxStage(rig);
  let p=0,face=1,sheen=-1,free=0,drop=null,front=0,ripv=0;const gl=o.glow;
  S.draw=(g,now)=>{let more=false;g.save();g.translate(cx,cy);if(drop){g.translate(drop.x,drop.y);g.rotate(drop.r)}g.translate(-w/2,-h/2);
    if(!face)g.drawImage(tx.back,0,0,w,h);
    else if(!p)g.drawImage(tx.full,0,0,w,h);
    else{const xf=p*w;
      // light spilling out of the opening: a soft oval above the torn part, sinking back once the cards are up
      const k=Math.min(1,p*1.3)*(free?1-HAND(clamp01((now-free)/900)):1);if(k>.04){g.save();g.globalCompositeOperation='lighter';const gw=(xf*1.5+w*.2)*Math.sqrt(k),gh=h*.95*k;g.drawImage(fxSoft(gl),xf/2-gw/2,ty-gh/2,gw,gh);g.drawImage(fxSoft('#ffffff'),xf/2-gw*.36,ty-gh*.16,gw*.72,gh*.32);g.restore();if(free)more=true}
      if(p<1){g.save();g.beginPath();g.rect(xf,-4,w,h+8);g.clip();g.drawImage(tx.full,0,0,w,h);g.restore();g.save();g.beginPath();g.rect(-4,-4,xf+4,h+8);g.clip();g.drawImage(tx.body,0,0,w,h);g.restore()}else g.drawImage(tx.body,0,0,w,h);
      // the strip: still flat ahead of the tear, curling up behind it. Drawn in thin slices whose angle grows with distance from the tear
      const f=free?(now-free)/1000:0;if(!free||f<1.1){more=more||!!free;const d=tx.d,sh=Math.ceil(ty+pkAmp(w)+2),n=44,sw=w/n;g.save();
        if(free){g.translate(w*.75+f*330,ty*.5-f*620+f*f*180);g.rotate(f*1.9);g.translate(-w*.75,-ty*.5)}
        let X=xf,Y=ty;const mx=.95*Math.min(1,p*1.7);for(let x=xf;x>0;x-=sw){const q=Math.min(sw,x),dist=xf-x,a=mx*(1-Math.exp(-dist/(w*.32)));
          g.save();g.translate(X,Y);g.rotate(a);g.drawImage(tx.strip,(x-q)*d,0,(q+.8)*d,sh*d,-q,-ty,q+.8,sh);g.fillStyle=`rgba(255,255,255,${(.34*Math.sin(Math.min(1,dist/(w*.4))*Math.PI)).toFixed(3)})`;g.fillRect(-q,-ty+2,q+.3,ty-pkAmp(w)-3);g.restore();X-=Math.cos(a)*q;Y-=Math.sin(a)*q}
        g.restore()}
      if(p<1){const s=w*.13+6*Math.sin(now/30);g.globalCompositeOperation='lighter';g.drawImage(fxGlow(gl),xf-s,ty-s,2*s,2*s);g.globalCompositeOperation='source-over'}}
    if(sheen>=0&&face){const t=(now-sheen)/900;if(t<1){more=true;g.save();pkOutline(g,w,h);g.clip();const x=lerp(-w*.6,w*1.6,HAND(t));g.translate(x,h/2);g.rotate(.35);const b=g.createLinearGradient(-w*.2,0,w*.2,0);b.addColorStop(0,'#fff0');b.addColorStop(.42,'#ffffff30');b.addColorStop(.5,'#ffffffa0');b.addColorStop(.58,'#ffffff30');b.addColorStop(1,'#fff0');g.fillStyle=b;g.fillRect(-w*.2,-h,w*.4,2*h);g.restore()}else sheen=-1}
    g.restore();return more};
  // arrive: born from the thing he tapped, one and a half turns on an arc, growing as it goes
  const r=o.from&&o.from.isConnected?o.from.getBoundingClientRect():null,A=r&&r.width?{x:r.left+r.width/2,y:r.top+r.height/2}:{x:cx,y:H*.95};sfx?.('ball');
  S.kick();await play(1050,t=>{const q=springX(t/1000,.8,.1),e=clamp01(q),pt=arcPoint(A,{x:cx,y:cy},e,.2),deg=-540*(1-q)+(0);const c=Math.cos(deg*Math.PI/180),f=c>=0?1:0;if(f!==face){face=f;S.kick()}
    rig.style.transform=`translate(${pt.x-cx}px,${pt.y-cy}px) scale(${lerp(.16,1,q)}) perspective(900px) rotateY(${deg}deg)`});
  rig.style.transform='';face=1;S.kick();inner.style.visibility='';
  hint.innerHTML=`<span>${o.hint||'Swipe across the top to tear it open'}</span>`;hint.classList.add('in');
  // three sheens to invite him, then rest completely
  const sh=[150,2600,5200].map(ms=>setTimeout(()=>{if(!p&&!S.dead){sheen=performance.now();S.kick()}},ms));
  const n=pkTeeth(w);const tearTo=v=>{v=Math.min(1,v);if(v<=p)return;p=v;const k=Math.floor(p*n);while(front<k){front++;const x=cx-w/2+front*w/n,y=cy-h/2+ty;fxRip(.7+ripv);if(front%3===0)buzz(6);
      for(let i=0;i<2;i++)fxAdd(S,'foil',x,y,fxRnd(-60,160),fxRnd(-300,-60),fxRnd(2,4),i?o.c:'#ffffff',fxRnd(.6,1.1),{g:800});fxAdd(S,'spark',x,y,fxRnd(-140,220),fxRnd(-260,40),fxRnd(3,6),gl,fxRnd(.3,.6),{drag:3})}S.kick()};
  await new Promise(done=>{let s=null,fin=false;const go=v0=>{if(fin)return;fin=true;sh.forEach(clearTimeout);const p0=p;ripv=.3;const t0=performance.now();   // finishes at the finger's speed, then speeds up: p = p0 + v·t + a·t²
      (function f(){const t=(performance.now()-t0)/1000;tearTo(p0+v0*t+2.6*t*t);if(p<1)requestAnimationFrame(f);else{['pointerdown','pointermove','pointerup','pointercancel'].forEach(k=>ov.removeEventListener(k,on[k]));done()}})()};
    const on={pointerdown:e=>{if(fin)return;s={x:e.clientX,p,v:0,lx:e.clientX,lt:performance.now(),m:0};try{ov.setPointerCapture(e.pointerId)}catch(_){}},
      pointermove:e=>{if(!s||fin)return;const dx=Math.abs(e.clientX-s.x),t=performance.now();if(dx>6)s.m=1;if(!s.m)return;s.v=lerp(s.v,Math.abs(e.clientX-s.lx)/w/Math.max(.004,(t-s.lt)/1000),.5);s.lx=e.clientX;s.lt=t;tearTo(s.p+dx/(w*.92));if(p>=.999)go(Math.min(4,s.v))},
      pointerup:()=>{if(!s||fin)return;const q=s;s=null;if(!q.m)go(.7);else if(p>.45)go(Math.max(.5,Math.min(4,q.v)))},pointercancel:()=>{s=null}};
    for(const k in on)ov.addEventListener(k,on[k])});
  // open: strip flies off, light bursts out of the top, the cards rise, then the wrapper falls away
  hint.classList.remove('in');hint.innerHTML='';free=performance.now();S.kick();sfx?.('catch');buzz([20,30,40]);const mx=cx,my=cy-h/2+ty;
  for(let i=0;i<34;i++){const a=-Math.PI/2+fxRnd(-.7,.7),v=fxRnd(200,820);fxAdd(S,'spark',mx+fxRnd(-w*.4,w*.4),my,Math.cos(a)*v,Math.sin(a)*v,fxRnd(3,8),i%3?gl:'#ffffff',fxRnd(.5,1.1),{drag:2.4})}
  const up=-ch*.5;await play(760,t=>place(lerp(off,up,springX(Math.max(0,t-60)/1000,.62,.08)),1));
  const S1=o.view||1.1,DT=620;await play(DT,t=>{const u=t/DT,e=EXIT(u);drop={x:0,y:-h*.03*Math.sin(Math.PI*clamp01(u/.25))**2+e*(H-cy+h*.7),r:e*.22};S.kick();place(lerp(up,0,HAND(clamp01(u*1.15))),lerp(1,S1,HAND(u)))});
  S.draw=null;S.kick();place(0,S1);return {S,rig,hint,cx,cy,place}}

/* ================= Dream packs: tear, turn, deal ================= */
const DR_RAR=c=>{const L=rlOf(c[2]);return [L.c,L.n>=2?c[2]+'!':c[2],L.n>=6?3:L.n>=4?2:dBig(c)||L.n>=3?1:0]};
function dreamOpen(s,P,from,L,o){
  const {neu,mine,gold}=o; // his cards were saved before this began (dreamKeep in dream.js), so closing the app half way through never loses one
  let ty;const best=P.reduce((a,c)=>DR_RAR(c)[2]>=DR_RAR(a)[2]?c:a,P[0]),mons=(L||[]).filter(c=>c[3]&&c[3]<=1025),fine=mons.filter(dBig),stars=fine.length?fine:mons,first=dIsFirst(s.id),hero=stars.length?stars[Math.floor(Math.random()*stars.length)][3]:0;ty=T[hero?byNo(hero).types[0]:(typeof setKey==='function'&&setKey(dBase(s.id)))]||T.psychic;if(gold)ty=['#e9a800','#6b4300'];   // a star of the set on the front, wrapper in its type colour
  const ov=document.createElement('div');ov.className='dr-ov fx-ov';ov.style.setProperty('--c',ty[0]);ov.style.setProperty('--d',ty[1]);document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('on');
  P.forEach(c=>{new Image().src=dImg(c[0])});
  const cw=Math.round(Math.min(innerWidth*.56,240,innerHeight*.46*63/88)),ch=Math.round(cw*88/63),stack=document.createElement('div');stack.className='dr-stack';
  stack.innerHTML=P.map((c,i)=>({c,i})).reverse().map(({c,i})=>`<div class="dr-c ${dBig(c)?'big':''}" data-k="${i}" style="--i:${Math.min(i,4)};--rc:${DR_RAR(c)[0]}"><div class="dr-in"><span class="dr-back"></span><span class="dr-f"><img src="${dImg(c[0])}" alt="${esc(c[1])}">${rlFoil(c[2])}<i class="fx-holo"></i>${dStamp(c[0])}</span></div></div>`).join('');
  fxPack(ov,stack,{cw,ch,c:ty[0],d:ty[1],glow:DR_RAR(best)[2]?DR_RAR(best)[0]:fxTint(ty[0],.5),name:s.name,logoSet:dBase(s.id),art:hero?ART(hero):'',foil:gold?goldFoil:null,seal:first,label:gold?'GOLDEN PACK':first?'1ST EDITION':P.length+' DREAM CARDS',from}).then(({S,rig,hint,cx,cy})=>{
    const rays=document.createElement('div');rays.className='fx-rays';rays.style.left=cx+'px';rays.style.top=cy+'px';ov.insertBefore(rays,rig);
    const cap=document.createElement('div');cap.className='dr-cap';cap.style.top=(cy+ch*.55+20)+'px';ov.appendChild(cap);
    const tell=t=>{cap.innerHTML=t;riseIn(cap)};tell(`<div class="mask"><span class="dr-tip">Tap to turn it over</span></div>`);
    let k=0,busyK=false,drag=null;const el=()=>stack.querySelector(`.dr-c[data-k="${k}"]`);
    const show=async()=>{const c=P[k],e=el(),R=DR_RAR(c),inn=e.querySelector('.dr-in');busyK=true;e.classList.add('shown');
      if(R[2]&&!RM){ // a special one: light gathers and the card trembles before it turns
        rays.style.setProperty('--rc',R[0]);rays.classList.add('on');rays.getAnimations().forEach(a=>a.cancel());rays.animate([{transform:'rotate(0) scale(.05)'},{transform:'rotate(26deg) scale(1)',offset:.12,easing:'cubic-bezier(.05,.7,.1,1)'},{transform:'rotate(80deg) scale(1)'}],{duration:7000,easing:'cubic-bezier(.05,.7,.1,1)',fill:'forwards'});
        for(let i=0;i<26;i++){const a=fxRnd(0,TAU),q=fxRnd(190,300),tt=fxRnd(.35,.55);fxAdd(S,'spark',cx+Math.cos(a)*q,cy+Math.sin(a)*q,-Math.cos(a)*q/tt,-Math.sin(a)*q/tt,fxRnd(3,6),R[0],tt,{drag:0,delay:fxRnd(0,.25)})}
        buzz([10,30,10,30,10]);await play(620,t=>{const u=t/620;inn.style.transform=`rotate(${Math.sin(u*Math.PI*8)*u*3.2}deg) scale(${1+.06*u})`})}
      if(!R[2])sfx?.('flip');const turns=R[2]?540:180,D=R[2]?1000:560;let hit=false;
      const s0=R[2]&&!RM?1.06:1;
      await play(D,t=>{const q=springX(t/1000,R[2]?.72:.42,.1);if(!hit&&q>.86){hit=true;if(R[2]){sfx?.('level');buzz([30,40,60]);rlBurst(S,rlOf(c[2]),cx,cy,cw,ch);fxBurst(S,cx,cy,[R[0],'#ffffff',fxTint(R[0],.5),T[(byNo(c[3])?.types||['electric'])[0]]?.[0]||'#ffd23f'],14+R[2]*8)}else if(neu[k])for(let i=0;i<6;i++)fxAdd(S,'star',cx+fxRnd(-cw*.6,cw*.6),cy+fxRnd(-ch*.55,ch*.5),0,-10,fxRnd(8,14),'#ffe27a',.8,{delay:fxRnd(0,.4),drag:0})}
        inn.style.transform=`scale(${lerp(s0,1,clamp01(q))}) rotateY(${turns*q}deg)`});
      inn.style.transform='rotateY(180deg)';if(R[2]&&!RM)e.querySelector('.fx-holo').animate([{backgroundPosition:'130% 0'},{backgroundPosition:'-60% 0'}],{duration:1500,easing:'cubic-bezier(.2,0,0,1)',iterations:2});
      tell(`<div class="mask"><span class="dr-nm">${esc(c[1])}</span></div><div class="mask"><span class="dr-rr" style="--rc:${R[0]}">${esc(R[1])}${neu[k]?'<em>NEW</em>':''}${mine[k]?'<em class="dw-mine">YOURS FOR REAL</em>':''}</span></div><div class="mask"><span class="dr-tip">${k+1} of ${P.length}</span></div><button class="dl-spin">Spin for its score</button>`);
      const sb=cap.querySelector('.dl-spin');['pointerdown','pointerup'].forEach(t=>sb.addEventListener(t,x=>x.stopPropagation()));sb.onclick=async()=>{if(busyK)return;busyK=true;await dlSpin(inn,c,{S,cx,cy,w:cw,h:ch});sb.textContent=inn._dl?'Back to the picture':'Spin it again';busyK=false};busyK=false};
    const toss=async(dx=0,vx=0)=>{busyK=true;const e=el(),dir=dx?Math.sign(dx):(k%2?1:-1),to=dir*(innerWidth*.9);rays.classList.contains('on')&&(rays.classList.remove('on'));
      cap.innerHTML='';const last=k===P.length-1;
      const D=Math.max(180,320-Math.min(140,Math.abs(vx)*.08));await play(D,t=>{const u=t/D,q=dx?u:EXIT(u);e.style.transform=`translate(${lerp(dx,to,q)}px,${-30*q}px) rotate(${lerp(dx*.05,dir*18,q)}deg)`});
      e.remove();k++;busyK=false;if(last)deal();else{stack.querySelectorAll('.dr-c').forEach(x=>x.style.setProperty('--i',Math.min(+x.dataset.k-k,4)));tell(`<div class="mask"><span class="dr-tip">${k===P.length-1?rlOf(P[k][2]).n?'Last one. This is the rare!':'Last one!':'Tap to turn it over'}</span></div>`)}};
    // the pack's cards deal out from the middle into the grid, 2 frames apart
    const deal=()=>{busyK=true;k=99;rig.style.pointerEvents='none';cap.remove();hint.remove();rays.remove();stack.style.visibility='hidden';const left=dreamPacks(),sm=document.createElement('div');sm.className='dr-sum';
      sm.innerHTML=`<b class="mask"><span>${gold?'Your golden pack!':best&&DR_RAR(best)[2]?'What a pack!':'Your dream pack'}</span></b><div class="dr-grid">${P.map((c,i)=>`<span class="${dBig(c)?'big':''}" style="--rc:${DR_RAR(c)[0]}"><img src="${dImg(c[0])}" alt="${esc(c[1])}">${dStamp(c[0])}${neu[i]?'<em>NEW</em>':''}</span>`).join('')}</div>${o.dust?`<p class="dw-got">${P.length-neu.filter(Boolean).length} you already had: <b>+${o.dust} dream dust</b></p>`:''}${dlSum(P,o)}${o.ms?`<p class="dw-got"><b>${Math.round(o.ms.p*100)}% of ${esc(s.name)}!</b> +${dCount(o.ms.won,'dream pack')}</p>`:''}${left?`<button class="cta" id="drMore">${dreamGolden()?'Open your golden pack':'Open another'} (${left} left)</button>`:''}<button class="${left?'ghost':'cta'}" id="drDone">Done</button>`;ov.appendChild(sm);riseIn(sm);
      if(!RM)sm.querySelectorAll('.dr-grid>span').forEach((x,i)=>{const r=x.getBoundingClientRect(),dx=cx-(r.left+r.width/2),dy=cy-(r.top+r.height/2);x.animate([{transform:`translate(${dx}px,${dy}px) rotate(${fxRnd(-20,20)}deg) scale(.4)`},{transform:'none'}],{duration:620,delay:i*33,easing:'cubic-bezier(.05,.7,.1,1)',fill:'backwards'})});
      const shut=then=>ev=>{ev.stopPropagation();if(ov.classList.contains('off'))return;ov.classList.add('off');S.end();setTimeout(()=>{ov.remove();refreshSheet();then?.()},RM?0:260)};sm.querySelector('#drDone').onclick=shut();if(left)sm.querySelector('#drMore').onclick=shut(()=>dreamGo(s))};
    ov.addEventListener('pointerdown',e=>{if(busyK||k===99)return;drag={x:e.clientX,dx:0,v:0,lx:e.clientX,lt:performance.now(),up:el().classList.contains('shown')}});
    ov.addEventListener('pointermove',e=>{if(!drag||!drag.up||busyK)return;const t=performance.now();drag.dx=e.clientX-drag.x;drag.v=(e.clientX-drag.lx)/Math.max(.004,(t-drag.lt)/1000);drag.lx=e.clientX;drag.lt=t;el().style.transform=`translate(${drag.dx}px,${-Math.abs(drag.dx)*.05}px) rotate(${drag.dx*.05}deg)`});
    const up=()=>{if(!drag||busyK){drag=null;return}const d=drag;drag=null;if(!d.up)return show();if(Math.abs(d.dx)<8)return toss();if(Math.abs(d.dx)>56)return toss(d.dx,d.v);
      const e=el();play(420,t=>{const q=1-springX(t/1000,SP.settle.T,0);e.style.transform=`translate(${d.dx*q}px,0) rotate(${d.dx*.05*q}deg)`}).then(()=>{if(e.isConnected&&!drag)e.style.transform=''})};
    ov.addEventListener('pointerup',up);ov.addEventListener('pointercancel',up)})}

/* ================= medals ================= */
const MD_METAL={gold:['#fff6c9','#ffd447','#b87400','#7a4a00'],silver:['#ffffff','#cfd8e8','#7d889e','#4b5468'],bronze:['#ffe2c2','#e0955a','#8f4a1c','#5a2a0c'],holo:['#ffffff','#c9b4ff','#6a7dff','#3a2a8a']};
let mdN=0;
function fxMedal(metal,enamel,inner){const m=MD_METAL[metal]||MD_METAL.gold,id='md'+(++mdN),B=28,pt=[];
  for(let i=0;i<B*2;i++){const a=i*Math.PI/B,r=i%2?90:97;pt.push([100+Math.cos(a)*r,100+Math.sin(a)*r])}const d='M'+pt.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')+'Z';
  let leaf='';for(const s of [-1,1])for(let i=0;i<8;i++){const a=(90+s*(18+i*17))*Math.PI/180,x=100+Math.cos(a)*61,y=100+Math.sin(a)*61,rot=a*180/Math.PI+s*62;leaf+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="9" ry="3.9" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}
  let ray='';for(let i=0;i<14;i++){const a=i*TAU/14,b=a+TAU/28;ray+=`M100 100L${(100+Math.cos(a)*72).toFixed(1)} ${(100+Math.sin(a)*72).toFixed(1)}L${(100+Math.cos(b)*72).toFixed(1)} ${(100+Math.sin(b)*72).toFixed(1)}Z`}
  const defs=`<defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m[0]}"/><stop offset=".32" stop-color="${m[1]}"/><stop offset=".55" stop-color="${m[2]}"/><stop offset=".72" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[3]}"/></linearGradient>
    <linearGradient id="${id}b" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${m[0]}"/><stop offset=".45" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[3]}"/></linearGradient>
    <radialGradient id="${id}c" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="${fxTint(enamel,.25)}"/><stop offset=".55" stop-color="${fxShade(enamel,.7)}"/><stop offset="1" stop-color="${fxShade(enamel,.25)}"/></radialGradient></defs>`;
  const front=`<svg viewBox="0 0 200 200">${defs}<path d="${d}" fill="url(#${id}a)"/><circle cx="100" cy="100" r="83" fill="url(#${id}b)"/><circle cx="100" cy="100" r="77" fill="url(#${id}a)"/><circle cx="100" cy="100" r="72" fill="url(#${id}c)"/><path d="${ray}" fill="#ffffff14"/><g fill="url(#${id}a)" stroke="${m[3]}" stroke-width=".7">${leaf}</g><path d="M36 82A66 66 0 0 1 164 82A90 60 0 0 0 36 82Z" fill="#ffffff2b"/></svg>`;
  const back=`<svg viewBox="0 0 200 200"><path d="${d}" fill="url(#${id}b)"/><circle cx="100" cy="100" r="78" fill="${m[2]}"/><g fill="none" stroke="${m[0]}" stroke-width="7"><circle cx="100" cy="100" r="52"/><path d="M48 100H82M118 100H152"/><circle cx="100" cy="100" r="18"/></g></svg>`;
  return `<div class="fx-md" style="--m0:${m[0]};--m1:${m[1]};--m2:${m[2]};--m3:${m[3]}">${[1,2,3,4,5,6].map(i=>`<i class="md-e" style="transform:translateZ(${-i*1.8}px)"></i>`).join('')}<div class="md-b">${back}</div><div class="md-f">${front}<div class="md-in">${inner}</div><i class="md-sh"></i></div></div>`}
const MD_CUP='<svg viewBox="0 0 64 64" width="100%" height="100%"><path d="M16 8h32v5h9c0 13-5 20-14 21-2 4-5 6-8 7v7h8c2 0 3 2 3 4v4H18v-4c0-2 1-4 3-4h8v-7c-3-1-6-3-8-7C12 33 7 26 7 13h9zm0 10h-4c1 6 3 9 6 10-1-3-2-6-2-10zm32 0c0 4-1 7-2 10 3-1 5-4 6-10z" fill="#fff"/><path d="M22 12h5v10c0 6 1 9 3 12-6-3-8-9-8-16z" fill="#0002"/></svg>';

/* what each kind of win looks like */
function celebLook(it){
  if(it.kind==='level'){const l=String(it.lv),o=String(Math.max(1,it.lv-1)),z=l.length>2?.72:1;return {metal:it.lv>=30?'holo':'gold',enamel:'#e0263c',cols:['#ffe27a','#ff4656','#ffffff','#ffb300'],k:'LEVEL UP!',big:'Level '+it.lv,small:rankOf(it.lv),src:$('#lvlChip'),n:78,
    inner:`<span class="md-lv" style="font-size:${z}em"><em>LEVEL</em><span class="md-roll"><b>${o}</b><b>${l}</b></span></span>`}}
  if(it.kind==='dream')return {metal:'holo',enamel:'#4a1d8a',cols:['#d9b8ff','#ffe27a','#ffffff','#8fd8ff'],k:'A DREAM CAME TRUE!',big:it.name,small:`You dreamed it, now it's yours for real! +${DR_PER.tru} dream packs`,src:$('.tab[data-tab="4"]'),n:90,inner:`<img class="dw-mdc" src="${esc(it.img)}" alt="">`};
  if(it.kind==='dreamset')return {metal:'gold',enamel:'#4a1d8a',cols:['#ffe27a','#d9b8ff','#ffffff','#8fd8ff'],k:'DREAM SET FINISHED!',big:it.name,small:`All ${it.n} dream cards! +${dCount(it.won||10,'dream pack')}`,src:$('.tab[data-tab="4"]'),n:90,inner:`<img class="dw-mdl" src="${esc(it.img)}" alt="">`};
  if(it.kind==='star')return {metal:'holo',enamel:'#1a1440',cols:['#ffe27a','#b07cff','#ffffff','#3fa8ff'],k:'MASTER STAR!',big:'Star '+it.n,small:`+${STAR_COINS} Pokécoins to spend in the Mart`,src:$('#lvlChip'),n:96,inner:`<span class="md-lv"><em>STAR</em><span class="md-star">★</span></span>`};
  if(it.kind==='ach'){const n=it.list.length,a=it.list[0];return {metal:'gold',enamel:'#6b3df5',cols:['#ffe27a','#b07cff','#ffffff','#ff8ad8'],k:n>1?'SPECIAL TROPHIES':'SPECIAL TROPHY',big:n>1?n+' new trophies!':a[2],small:(n>1?'':a[3]+' · ')+'+'+it.list.reduce((s,x)=>s+achXp(x),0).toLocaleString()+' XP',src:$('.tab[data-tab="3"]'),n:56,inner:`<span class="md-em">${a[1]}</span>`,
    more:n>1?it.list.slice(0,6).map(x=>`<span><i>${x[1]}</i>${esc(x[2])}</span>`).join(''):''}}
  if(it.kind==='ver'){const p=byNo(it.no),t=it.vt;return {metal:t[0]>=25?'gold':t[0]>=10?'silver':'bronze',enamel:tc(p.types[0])[0],cols:[tc(p.types[0])[0],'#ffffff','#ffe27a'],k:t[1].toUpperCase()+' BADGE',big:p.name,small:`${t[0]} different cards · +${t[3]} XP`,src:$('.tab[data-tab="3"]'),n:t[0]>=25?70:50,inner:`<img src="${ART(it.no)}" alt="">`}}
  const c=it.a.key&&T[it.a.key]?T[it.a.key][0]:'#e0263c',M=MD_METAL[it.t];return {metal:it.t,enamel:c,cols:[M[1],c,'#ffffff',M[0]],k:it.a.id?'ALBUM TROPHY':'YOU DID IT!',big:tierLabel[it.t]+' trophy!',small:esc(it.a.name)+(it.a.tot?` · ${it.a.have} of ${it.a.tot}`:''),raw:1,src:$('.tab[data-tab="3"]'),n:{gold:84,silver:56,bronze:40}[it.t],inner:`<span class="md-cup">${MD_CUP}</span>`}}

async function celebShow(it){const L=celebLook(it),W=innerWidth,H=innerHeight,cx=W/2,cy=H*.38,ov=document.createElement('div');ov.className='fx-cel';ov.style.setProperty('--rc',L.cols[0]);ov.style.setProperty('--cy',cy+'px');
  const words=t=>t.split(' ').map(w=>`<span class="mask"><span>${esc(w)}</span></span>`).join(' ');
  ov.innerHTML=`<div class="fx-dim"></div><div class="fx-cam"><div class="fx-rays" style="left:${cx}px;top:${cy}px"></div><div class="fx-pos">${fxMedal(L.metal,L.enamel,L.inner)}</div></div>
    <div class="fx-words" role="status"></div>`;document.body.appendChild(ov);
  const cam=ov.querySelector('.fx-cam'),pos=ov.querySelector('.fx-pos'),md=ov.querySelector('.fx-md'),rays=ov.querySelector('.fx-rays'),w=ov.querySelector('.fx-words'),S=fxStage(cam);
  const rect=L.src?.getBoundingClientRect(),from=rect&&rect.width?{x:rect.left+rect.width/2,y:rect.top+rect.height/2}:{x:cx,y:H+40},rings=[];
  S.draw=(g,now)=>{let m=false;rings.forEach(r=>{const u=(now-r.t)/r.d;if(u<0){m=true;return}if(u>=1)return;m=true;g.strokeStyle=r.c;g.lineWidth=Math.max(.1,r.w*(1-GLIDE(u)));g.beginPath();g.arc(cx,cy,lerp(60,r.R,GLIDE(u)),0,TAU);g.stroke()});return m};
  void ov.offsetWidth;ov.classList.add('on');
  const land=()=>{sfx?.('bingo');buzz([30,40,50]);const t=performance.now();rings.push({t,d:900,c:L.cols[0],w:16,R:W*.62},{t:t+110,d:1000,c:'#ffffff',w:7,R:W*.8});S.kick();fxBurst(S,cx,cy,L.cols,L.n);
    w.innerHTML=`<span class="fx-k"><span class="mask"><span>${esc(L.k)}</span></span></span><span class="fx-big">${words(L.big)}</span><span class="fx-sm"><span class="mask"><span>${L.raw?L.small:esc(L.small)}</span></span></span>${L.more?`<span class="fx-more">${L.more}</span>`:''}<span class="fx-tip"><span class="mask"><span>Tap to carry on</span></span></span>`;riseIn(w);
    if(RM){rays.style.transform='none';return}
    cam.animate([{transform:'scale(1.07)'},{transform:'none'}],{duration:SP.settle.T*1250,easing:'cubic-bezier(.05,.7,.1,1)'});
    rays.animate([{transform:'rotate(-10deg) scale(.05)'},{transform:'rotate(16deg) scale(1)',offset:.1,easing:'cubic-bezier(.05,.7,.1,1)'},{transform:'rotate(74deg) scale(1)'}],{duration:7200,easing:'cubic-bezier(.05,.7,.1,1)',fill:'forwards'});
    md.querySelector('.md-sh').animate([{transform:'translateX(-130%) rotate(20deg)'},{transform:'translateX(130%) rotate(20deg)'}],{duration:1200,delay:350,easing:'cubic-bezier(.2,0,0,1)',iterations:2})};
  let dead=false;const flight=(async()=>{let hit=false;if(RM){pos.style.transform=`translate(${cx}px,${cy}px)`;land();return}
    await play(1150,t=>{const q=springX(t/1000,.74,.1),e=clamp01(q),p=arcPoint(from,{x:cx,y:cy},e,.2);pos.style.transform=`translate(${p.x}px,${p.y}px) scale(${lerp(.12,1,q)})`;md.style.transform=`rotateY(${720*q}deg)`;
      if(q<.9)for(let i=0;i<2;i++)fxAdd(S,'spark',p.x+fxRnd(-14,14),p.y+fxRnd(-14,14),fxRnd(-50,50),fxRnd(-20,90),fxRnd(3,8),L.cols[i],fxRnd(.35,.7));
      if(!hit&&q>.97){hit=true;land()}});if(!hit)land();
    md.style.transform='';const rl=md.querySelector('.md-roll');if(rl)rl.classList.add('md-up');
    // sways like a hung medal, a little less each time, and comes to rest after 5.4 s
    if(!dead)md.animate([0,1,-.72,.5,-.32,.18,0].map(k=>({transform:`rotateY(${k*24}deg) rotateX(${k*-5}deg)`,easing:'cubic-bezier(.37,0,.63,1)'})),{duration:5400})})();
  if(RM)md.querySelector('.md-roll')?.classList.add('md-up');
  await flight;await new Promise(r=>ov.addEventListener('click',r,{once:true}));dead=true;
  // home again: small dip away, then an arc back into the chip, which bumps as it arrives
  w.innerHTML='';ov.classList.add('out');rays.getAnimations().forEach(a=>a.cancel());rays.remove();const r2=L.src?.getBoundingClientRect(),to=r2&&r2.width?{x:r2.left+r2.width/2,y:r2.top+r2.height/2}:from;
  if(!RM){sfx?.('pop');md.getAnimations().forEach(a=>a.cancel());await play(560,t=>{const u=t/560,e=HAND(u)+antic(u),p=arcPoint({x:cx,y:cy},to,e,-.2);pos.style.transform=`translate(${p.x}px,${p.y}px) scale(${lerp(1,.06,clamp01(e))})`;md.style.transform=`rotateY(${360*e}deg)`});
    if(L.src?.isConnected)L.src.animate([{scale:'1'},{scale:'1.22',easing:'cubic-bezier(.05,.7,.1,1)'},{scale:'1'}],{duration:420})}
  S.end();ov.remove()}

/* special trophies and version badges get the full medal too, once he is free to enjoy it (not mid-scan, mid-catch or mid-pack) */
function celebLater(it){let n=0;(function f(){const sc=$('#scanner'),scan=sc&&!sc.hidden&&sc.isConnected;if((busy||open||catching||scan||document.hidden||$('.dr-ov,.lvreveal,.rw-ov,.tz-found'))&&n++<400){setTimeout(f,900);return}celebQ.push(it);runCeleb()})()}

/* ================= new trainer card: the same foil pack ================= */
async function revealCard({i,lv}){const t=CARD_TIERS[i],ov=document.createElement('div');ov.className='lvreveal fx-ov fx-lv';const G={rookie:'#9fc3ff',trainer:'#ff8a5c',bronze:'#f0b27a',silver:'#e8eaf0',gold:'#ffe27a',holo:'#b07cff',champion:'#ff4656',master:'#ffd23f',crystal:'#8fe9ff',magma:'#ff7a2f',galaxy:'#b07cff',legendary:'#ffe9a8',eternal:'#ffffff'}[t[1]]||'#ffe27a';ov.style.setProperty('--c','#ff4656');ov.style.setProperty('--d','#5a0a1c');
  document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('in','on');
  const card=document.createElement('div');card.innerHTML=`<div class="rv-card tcard cf-${t[1]}"><span class="cf-fx"></span><span class="cf-badge">${t[2]}</span><div class="avatar big ${prof.partner?'has-art':''}">${partnerArt()}</div><div class="pf-name">${esc(prof.name||'Trainer')}</div><div class="muted">${rankOf(lv)}</div></div>`;
  const cw=Math.round(Math.min(240,innerWidth*.6)),ch=Math.round(Math.min(cw*1.32,innerHeight*.42)),job=fxPack(ov,card,{cw,ch,at:.42,view:1,c:'#ff4656',d:'#5a0a1c',glow:G,name:'NEW CARD',art:prof.partner?ART(prof.partner):'',label:t[2].toUpperCase(),from:$('#lvlChip'),hint:'New trainer card! Swipe to open it'});paintAvatars();
  const {S,cx,cy}=await job;sfx?.('level');buzz([20,40,30]);fxBurst(S,cx,cy,[G,'#ffffff','#ffd23f','#ff4656'],70);
  const w=document.createElement('div');w.className='rv-words';w.style.top=(cy+ch/2+22)+'px';w.innerHTML=`<div class="mask"><span class="big gold">${t[2]}!</span></div><div class="mask"><span class="small">You're a ${rankOf(lv)} now. Your new card is on your home screen.</span></div><button class="cta rv-ok">Show it off</button>`;ov.appendChild(w);riseIn(w);
  await new Promise(r=>w.querySelector('.rv-ok').addEventListener('click',r,{once:true}));
  const dest=($('.trainer')&&!$('#v-home').hidden?$('.trainer'):$('#lvlChip')).getBoundingClientRect(),el=card.querySelector('.rv-card'),r0=el.getBoundingClientRect(),a={x:r0.left+r0.width/2,y:r0.top+r0.height/2};w.innerHTML='';S.end();ov.classList.remove('on');ov.classList.add('off');
  if(!RM)await play(620,tt=>{const e=HAND(tt/620),pt=arcPoint(a,{x:dest.left+dest.width/2,y:dest.top+dest.height/2},e,-.2);el.style.transform=`translate(${pt.x-a.x}px,${pt.y-a.y}px) scale(${lerp(1,.12,e)})`});
  ov.remove();paintCards(lv);const tr=$('.trainer');if(tr&&!RM){tr.classList.remove('cf-land');void tr.offsetWidth;tr.classList.add('cf-land')}}

/* reward chests and treasure use the same canvas confetti */
function rwConfetti(box,tier){if(!box)return;const cols={common:['#7fd8ff','#ffffff','#2f8bff'],rare:['#b07cff','#ff8ad8','#ffffff'],epic:['#ffd23f','#ff9d00','#ffffff'],legend:['#ffd23f','#ff4656','#4fd16b','#3fa8ff','#b07cff']}[tier];
  fxPop(box,innerWidth/2,innerHeight*.46,cols,{common:44,rare:56,epic:72,legend:96}[tier]||44)}
