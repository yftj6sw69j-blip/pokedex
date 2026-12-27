'use strict';
/* splash.js: the opening screen, drawn before the rest of the app loads.
   ONE OBJECT, ONE JOURNEY (MeFit): the ball waits and rocks while the app loads → it opens → five of his own cards spring
     out on an arc, fanned around it → his name slides up → the cards go home, the ball shuts, and it is tossed into the
     Add button at the bottom of the screen. The whole splash is a circle that closes onto the ball on the way, so the
     app is revealed around it. It lands exactly on the real button (or on the ball of the welcome page).
   WHEN: in full on the first opening for 30 minutes (SP_AGAIN). Sooner than that only the toss, about 1 second.
     A tap skips to the toss. Tapping the word Pokédex at the top of the app plays it again.
   RULES: this file runs on its own (nothing else is loaded yet) and uses no other file. It only reads his saved cards,
     sends nothing, and never holds the app up: no pictures after SP_PICS ms means drawn card backs instead, and splash.css
     takes the whole thing off the screen after 9 seconds whatever happens here.
   MOTION: draw(u,v,w) is the whole picture. u = seconds since the ball opened, v = since the cards were called home,
     w = since the toss. Only transform, and one clip-path during the toss. Nothing is left running afterwards. */
(()=>{
const SP_KEY='pokedex.splash.v1',SP_AGAIN=18e5,SP_PICS=900,SP_MIN=450; // ms
const HOLD=1.75,HOME=.38,TOSS=.62;                                     // s: cards out, cards home, the toss
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const box=document.getElementById('splash');if(!box)return;
const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')||{}}catch(e){return {}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const cl=x=>Math.min(1,Math.max(0,x)),mix=(a,b,q)=>a+(b-a)*q;
// a house spring from 0 to 1: T seconds, b bounce (k = (2π/T)², c = 4π(1-b)/T)
function spring(t,T,b){if(t<=0)return 0;const w=2*Math.PI/T,z=1-b;if(z>=1)return 1-Math.exp(-w*t)*(1+w*t);const d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t))}
function bez(x1,y1,x2,y2){const f=(a,b,t)=>3*a*t*(1-t)**2+3*b*t*t*(1-t)+t**3;return x=>{if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1,t=x;for(let i=0;i<22;i++){f(x1,x2,t)<x?lo=t:hi=t;t=(lo+hi)/2}return f(y1,y2,t)}}
const GLIDE=bez(.05,.7,.1,1),HAND=bez(.2,0,0,1),EXIT=bez(.3,0,.8,.15);

/* ---------- what is on it ---------- */
// his rarest cards, a different five each time. The number is only for picking, the app's own stars are elsewhere
const grand=c=>/special illustration|hyper|secret|rainbow|gold/i.test(c.rarity)?5:c.tier==='u'?4:/double|ultra| (v|ex|gx)\b/i.test(c.rarity)?3:c.tier==='r'?2:1;
function pics(own,turn){const seen=new Set(),L=[];for(const n in own)for(const c of Array.isArray(own[n])?own[n]:[]){const u=c&&(c.photo||c.img);if(!u||seen.has(c.id))continue;seen.add(c.id);L.push([grand(c),u])}
  L.sort((a,b)=>b[0]-a[0]);const top=L.slice(0,20);if(top.length<5)return top.map(x=>x[1]);
  const out=[];for(let i=0;i<5;i++)out.push(top[(turn*5+i)%top.length]);return out.sort((a,b)=>b[0]-a[0]).map(x=>x[1])}
const SEAT=[2,1,3,0,4];                                     // the rarest sits in the middle, then outwards
const BACK=['#ff5d3c','#2f8bff','#ffd23f','#35b06a','#a55bff']; // fire, water, electric, grass, psychic
const whose=n=>{n=(n||'').trim().split(/\s+/)[0].slice(0,14);return !n||n==='Trainer'?'My':n+(/s$/i.test(n)?'’':'’s')};
let E={},run=0;
function build(){const own=get('pokedex.v1').own||{},me=get('pokedex.extra.v1').prof||{},was=get(SP_KEY),turn=(+was.n||0);
  const mons=Object.keys(own).filter(n=>own[n]&&own[n].length).length,cards=Object.values(own).reduce((s,a)=>s+(a&&a.length||0),0),name=me.name||(()=>{try{return localStorage.getItem('pokedex.name')}catch(e){return ''}})();
  const ball=`<span class="ballbtn"><span class="bb-btn"></span></span>`,say=(n,o)=>`${n.toLocaleString('en-GB')} ${o}`;
  box.innerHTML=`<div class="sp-bg"></div><div class="sp-rays"></div>${'<i class="sp-dot"></i>'.repeat(14)}<div class="sp-half t">${ball}</div>
    ${BACK.map(c=>`<div class="sp-card" style="--c:${c}"><b></b><i></i></div>`).join('')}<div class="sp-half b">${ball}</div>
    <div class="sp-txt"><div class="sp-m"><span>${esc(whose(name))}</span></div><div class="sp-m big"><span>Pokédex</span></div><div class="sp-m sm"><span>${mons?`${say(mons,'Pokémon')} · ${say(cards,cards===1?'card':'cards')}`:'Every card tells a story'}</span></div></div>`;
  if(was.ball)box.querySelectorAll('.ballbtn').forEach(b=>{b.style.background=was.ball}); // his ball from the Poké Mart, before mart.js is loaded
  const q=s=>[...box.querySelectorAll(s)];
  E={bg:q('.sp-bg')[0],rays:q('.sp-rays')[0],dots:q('.sp-dot'),halves:q('.sp-half'),cards:q('.sp-card'),lines:q('.sp-m span'),plus:q('.bb-btn'),left:0};
  const L=pics(own,turn);E.wait=Promise.all(L.map((u,i)=>new Promise(ok=>{const im=new Image();im.alt='';im.onload=()=>{E.cards[SEAT[i]].append(im);im.decode?im.decode().then(ok,ok):ok()};im.onerror=()=>ok();im.src=u})));
  size()}
let G={};
// everything is measured from the screen: W (never wider than the app, 460) and H
function size(){const vw=innerWidth,H=innerHeight,W=Math.min(460,vw,H*.62),D=W*.34,cw=W*.31;
  G={vw,H,W,D,cx:vw/2,y0:H/2,y1:H*.6,cw,ch:cw*88/63,R:W*.6,far:Math.hypot(vw,H)};
  box.style.setProperty('--d',D+'px');box.style.setProperty('--z',D/62);box.style.setProperty('--cw',cw+'px');box.style.setProperty('--ty',(G.y1+D*.86)+'px');box.style.setProperty('--w',W+'px')}

/* ---------- the picture ---------- */
// rocking while it waits: two swings and a rest every 1.2 s, like a ball that has just been thrown
const rock=t=>{const p=(t/1.2)%1;return p<.6?16*Math.sin(p/.6*4*Math.PI)*Math.sin(p/.6*Math.PI)**2:0};
function draw(t,u,v,w){const g=G,out=spring(u-.12,.6,0),shut=v<0?0:HAND(cl(v/HOME)),open=spring(u-.1,.5,.15)*(1-spring(v-HOME*.62,.34,0));
  // the toss: from where it is to the button on an arc (control point 18% of the way off the line), one full turn
  let x=g.cx,y=mix(g.y0,g.y1,out),k=1,a=u<0?rock(t):rock(E.t0)*(1-GLIDE(cl(u/.2))),f=0;
  if(w>=0&&E.to){f=HAND(cl(w/TOSS));const P=E.to,dx=P.x-x,dy=P.y-y,mx=x+dx/2+dy*.18,my=y+dy/2-dx*.18,n=1-f,X=n*n*x+2*n*f*mx+f*f*P.x,Y=n*n*y+2*n*f*my+f*f*P.y;x=X;y=Y;k=mix(1,P.d/g.D,f);a=-360*f}
  // a breath in before it opens (7% smaller, sin²) and a squash as it shuts (8%, width x height stays the same)
  const inn=1-.07*(u>0&&u<.2?Math.sin(Math.PI*u/.2)**2:0),s=v>HOME*.7&&v<HOME*.7+.26?.08*Math.sin(Math.PI*(v-HOME*.7)/.26)**2:0;
  const [top,bot]=E.halves,lift=g.D*.3*open;
  top.style.transform=`translate(${x}px,${y}px) rotate(${a}deg) translateY(${-lift}px) rotate(${-9*open}deg) scale(${k*inn*(1+s)},${k*inn/(1+s)})`;
  bot.style.transform=`translate(${x}px,${y}px) rotate(${a}deg) translateY(${lift*.5}px) scale(${k*inn*(1+s)},${k*inn/(1+s)})`;
  E.plus.forEach(p=>p.style.setProperty('--plus',f>.5?spring((f-.5)*.6,.3,0):0));
  // the light behind the cards grows out of the ball
  const ray=spring(u-.12,.6,0)*(1-shut);E.rays.style.transform=`translate(${x}px,${y}px) rotate(${t*6}deg) scale(${Math.max(.001,ray)})`;
  // the fan: every card turns about the ball. 11 degrees apart, three frames after the one before, from the middle out
  const wide=1+.02*Math.sin(2*Math.PI*u/4.8)+(v>0&&v<.12?.05*Math.sin(Math.PI*v/.12)**2:0);
  E.cards.forEach((c,i)=>{const m=i-2,o=Math.abs(m),p=spring(u-.16-o*.1,.5,.12),h=v<0?0:HAND(cl((v-(2-o)*.033)/(HOME*.82))),q=p*(1-h),an=m*11*wide*Math.min(1.06,q)*Math.PI/180,r=g.R*q*(1+.012*Math.max(0,u)*(1-h));
    const X=x+Math.sin(an)*r,Y=y-Math.cos(an)*r-g.D*.06*q;c.style.transform=`translate(${X}px,${Y}px) rotate(${an*180/Math.PI}deg) scale(${Math.max(.001,mix(.16,1,q))})`;c.style.visibility=p>.001&&h<1?'visible':'hidden';
    // one band of light crosses all five, left to right, at 20 degrees
    E.sheen[i].style.transform=`translateX(${mix(-190,190,cl((u-.72-i*.05)/.6))}%) rotate(20deg)`});
  // sparks leave the ball with the cards and run out of light
  E.dots.forEach((d,i)=>{const b=cl((u-.14)/(.7+(i%4)*.14)),q=GLIDE(b),an=(i/E.dots.length*300-150+((i*47)%19))*Math.PI/180,r=g.W*(.42+((i*37)%11)/22)*q;d.style.transform=`translate(${x+Math.sin(an)*r}px,${y-Math.cos(an)*r+g.W*.1*b*b}px) scale(${b<=0||b>=1?0:Math.sin(Math.PI*b)**.6*(.5+(i%3)*.4)})`});
  // words slide up behind a mask, three frames apart, and leave the way they came
  E.lines.forEach((l,i)=>{const q=GLIDE(cl((u-.42-i*.1)/.6)),z=v<0?0:EXIT(cl((v-i*.03)/.24));l.style.transform=`translateY(${(1-q+z)*145}%)`});
  // the splash is a circle that closes onto the ball
  if(w>=0&&E.to){const r=mix(Math.hypot(Math.max(x,g.vw-x),Math.max(y,g.H-y))+4,E.to.d/2+3,f);box.style.clipPath=`circle(${r}px at ${x}px ${y}px)`}else if(box.style.clipPath)box.style.clipPath=''}

/* ---------- where it lands ---------- */
const landing=()=>document.querySelector('#welcome .wl-ball .ballbtn')||document.querySelector('.tab.add .ballbtn');
// something already open on top of the button (a prize, say): then the ball drops off the bottom of the screen instead
function clear(el){const r=el.getBoundingClientRect();box.style.pointerEvents='none';const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);box.style.pointerEvents='';return !!hit&&!!hit.closest('.tab.add,.wl-ball')}
function aim(first){if(first){E.el=landing();if(E.el&&!clear(E.el))E.el=null}const el=E.el,r=el&&el.getBoundingClientRect();E.to=r&&r.width?{x:r.left+r.width/2,y:r.top+r.height/2,d:r.width}:{x:G.cx,y:G.H+90,d:62}}
function done(){const el=E.el;box.style.display='none';box.innerHTML='';box.style.clipPath='';document.documentElement.classList.remove('sp-on');E={};
  const w=get(SP_KEY),ok=el&&el.isConnected;if(ok&&!RM)el.animate([{transform:'scale(1.08,.926)'},{transform:'none'}],{duration:450,easing:'cubic-bezier(.05,.7,.1,1)'}); // the drop
  try{localStorage.setItem(SP_KEY,JSON.stringify({t:Date.now(),n:(+w.n||0)+1,ball:ok?getComputedStyle(el).backgroundImage:w.ball||''}))}catch(e){}
  dispatchEvent(new Event('splashdone'))}

/* ---------- the clock ---------- */
function play(full){const id=++run;let skip=!full;build();E.sheen=E.cards.map(c=>c.querySelector('i'));E.t0=0;box.style.display='';box.style.animation='none';document.documentElement.classList.add('sp-on');
  const T0=performance.now();let U=-1,V=-1,Wt=-1,last=T0,calm=0,picsIn=false,readyAt=0;E.wait.then(()=>{picsIn=true});draw(0,-1,-1,-1);
  box.onpointerdown=e=>{e.preventDefault();skip=true};
  // while it waits the phone is busy, so the rocking is handed to the graphics chip and picked up from there
  const N=36,wob=RM?[]:E.halves.map(h=>h.animate(Array.from({length:N+1},(_,i)=>({transform:`translate(${G.cx}px,${G.y0}px) rotate(${rock(i/N*1.2)}deg)`})),{duration:1200,iterations:Infinity}));
  const step=now=>{if(id!==run||!E.cards)return;const t=(now-T0)/1000,dt=now-last;last=now;
    if(U<0){calm=dt<40?calm+1:0;if(window.__audit&&!readyAt)readyAt=now;const ok=readyAt&&now-T0>=SP_MIN&&(calm>2||now-readyAt>700)&&(skip||picsIn||now-readyAt>SP_PICS);
      if(ok){E.t0=wob[0]?(wob[0].currentTime||0)/1000:0;wob.forEach(a=>a.cancel());if(RM){done();return}U=now;if(skip){V=now-HOME*1000}}
      if(U<0){requestAnimationFrame(step);return}}
    const u=skip&&V<U?-1:(now-U)/1000;if(V<0&&(u>=HOLD||skip))V=now;
    const v=V<0?-1:(now-V)/1000;if(Wt<0&&v>=HOME*.86){Wt=now;aim(1)}
    const w=Wt<0?-1:(now-Wt)/1000;if(w>=0&&w<.3)aim();draw(t,V>=0&&V<U?-1:u,v,w);
    if(w>=TOSS){done();return}requestAnimationFrame(step)};
  requestAnimationFrame(step)}
const old=+get(SP_KEY).t||0;
window.SPLASH={play,draw:(t,u,v,w)=>{if(!E.cards){build();E.sheen=E.cards.map(c=>c.querySelector('i'));E.t0=0;box.style.display='';box.style.animation='none'}if(w>=0)aim(1);draw(t,u,v,w)},HOLD,HOME,TOSS,stop(){run++}};
addEventListener('resize',()=>{if(E.cards)size()});
document.addEventListener('click',e=>{if(!E.cards&&e.target.closest('.top .brand')&&!RM)play(true)});
try{play(Date.now()-old>SP_AGAIN)}catch(e){console.error(e);box.style.display='none'}
})();
