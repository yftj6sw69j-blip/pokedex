'use strict';
/* binder4.js: the pages of My binder and how they turn.
   Each page is one picture, painted once on a canvas and kept. The same canvas lies flat, lifts, turns and lands, so
   nothing is swapped or loaded again when a page comes down. The pockets on top are see-through buttons.
   Leaves: any number of pages can be in the air at once. PT.T is the spread he wants; a new leaf lifts every GAP ms until
   the book gets there. Turning back while leaves are in the air sends the last ones back down first.
   Each leaf is a critically damped spring (house rule: hand-offs keep their speed, paper doesn't bounce). Nothing fades.
   Battery: frames are only drawn while a leaf moves; page pictures are thrown away when the binder closes. */

/* ---------- page pictures ---------- */
const PG={g:null,pages:new Map(),th:new Map(),q:[],busy:0,done:[],raf:0,MAXP:18,MAXT:170};
function pgGeo(){const sp=$('#bdSpread'),W=sp?(sp.clientWidth-10)/2:0;if(W<20)return null;const cols=bCols(),rows=BD.pockets/cols,w=(W-10-(cols-1)*4)/cols,h=w*88/63,H=Math.ceil(27+rows*(h+4)+3);
  return {W,H,w,h,cols,k:Math.min(3,devicePixelRatio||1),pos:Array.from({length:BD.pockets},(_,i)=>[5+(i%cols)*(w+4),27+Math.floor(i/cols)*(h+4)])}}
const pgCss=v=>getComputedStyle($('#sheet')).getPropertyValue(v).trim();
function pgRR(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function pgLin(x,a,b,c,d,S){const g=x.createLinearGradient(a,b,c,d);S.forEach(([o,k])=>g.addColorStop(o,k));return g}
// what belongs in pocket n: his photo or card picture, the Pokémon when there is no picture, a pale shape when it's missing
function pgFace(n){const o=topCard(n),im=o&&(o.photo||o.img);return im&&!PG.bad?.has(im)?{src:im,k:'c'}:{src:ART(n),k:has(n)?'a':'m'}}
const pgKey=f=>f.k+f.src;
function pgPocket(pg,i){const n=pg.N[i],G=PG.g,x=pg.x,[a,b]=G.pos[i],{w,h}=G;if(!n)return;const f=pgFace(n),t=PG.th.get(pgKey(f)),c=tc(byNo(n).types[0]);
  x.save();pgRR(x,a-1,b-1,w+2,h+2,5);x.fillStyle=f.k==='m'?'#3a4052':'#5d657e';x.fill();pgRR(x,a,b,w,h,4);x.clip();
  if(f.k==='m')x.fillStyle=pgLin(x,0,b,0,b+h,[[0,'#0d111d'],[1,'#171c2c']]);
  else{const g=x.createRadialGradient(a+w/2,b+h*.38,0,a+w/2,b+h*.38,h*.72);g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);x.fillStyle=g}
  x.fillRect(a,b,w,h);
  if(t){PG.th.delete(pgKey(f));PG.th.set(pgKey(f),t);x.globalAlpha=f.k==='m'?.13:1;x.drawImage(t,a,b,w,h);x.globalAlpha=1}
  // the clear plastic: a lit top edge and two bars of glare
  x.globalAlpha=f.k==='m'?.4:1;x.fillStyle=pgLin(x,0,b,0,b+h*.07,[[0,'#ffffff59'],[1,'#ffffff00']]);x.fillRect(a,b,w,h*.07);
  const bar=(p,q,k)=>{x.fillStyle=k;x.beginPath();x.moveTo(a+p*w*1.5,b);x.lineTo(a+q*w*1.5,b);x.lineTo(a+q*w*1.5-h*.53,b+h);x.lineTo(a+p*w*1.5-h*.53,b+h);x.fill()};bar(-.3,.27,'#ffffff2e');bar(.45,.57,'#ffffff1c');x.globalAlpha=1;
  if(f.k!=='m'&&!bIn(n)){x.fillStyle='#070a14a8';x.fillRect(a,b,w,h);x.font=`800 11px ${PG.font}`;const q=x.measureText('Pile').width+12;pgRR(x,a+w/2-q/2,b+h/2-10,q,18,9);x.fillStyle='#ffd23f';x.fill();x.fillStyle='#3a2800';x.textAlign='center';x.textBaseline='middle';x.fillText('Pile',a+w/2,b+h/2)}
  const s=String(n),fs=12;x.font=`700 ${fs}px ${PG.font}`;const tw=x.measureText(s).width+10;
  if(f.k!=='m'){pgRR(x,a+w/2-tw/2,b+h-19,tw,17,5);x.fillStyle='#05060bd0';x.fill()}
  x.fillStyle=f.k==='m'?'#98a2bd':'#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(s,a+w/2,b+h-10);x.restore()}
function pgPaint(pg){const G=PG.g,x=pg.x,{W,H}=G,left=bSide(pg.p)==='left';x.setTransform(G.k,0,0,G.k,0,0);x.clearRect(0,0,W+1,H+1);x.imageSmoothingQuality='high';
  pgRR(x,0,0,W,H,7);x.fillStyle=pgLin(x,0,0,W,H,pg.full?[[0,'#8a6510'],[.45,'#3e2c08'],[1,'#9a7318']]:[[0,'#2c3350'],[.6,'#1a1f34'],[1,'#232943']]);x.fill();
  x.fillStyle=left?pgLin(x,W-16,0,W,0,[[0,'#0000'],[1,'#0009']]):pgLin(x,16,0,0,0,[[0,'#0000'],[1,'#0009']]);x.fill();
  x.textAlign='center';x.textBaseline='middle';x.fillStyle=pg.full?'#ffe9a4':'#c8cfe4';x.font=`${pg.blank?500:700} ${pg.blank?13:12}px ${PG.font}`;
  if(pg.blank){x.fillText(pg.p<1?'Inside cover':'End of binder',W/2,H/2);return}
  x.fillText(pg.full?`★ Page ${pg.p} full!`:`Page ${pg.p}`,W/2,14);pg.N.forEach((n,i)=>pgPocket(pg,i))}
// the page as a thing he can touch: one canvas, one see-through button per pocket
function pgGet(p){const b=PT.b,key=b+':'+p;let pg=PG.pages.get(key);
  if(pg){PG.pages.delete(key);PG.pages.set(key,pg)}
  else{const np=bPagesIn(b),blank=p<1||p>np,N=blank?[]:(BPAGES[bOff(b)+p-1]||[]),G=PG.g,el=document.createElement('div'),cv=document.createElement('canvas');
    const real=N.filter(Boolean);pg={key,p,N,blank,full:!blank&&real.length>0&&real.every(n=>bIn(n)),el,cv,i:bSpread(p)};
    cv.width=Math.round(G.W*G.k);cv.height=Math.round(G.H*G.k);pg.x=cv.getContext('2d');el.className='bd-pg'+(pg.full?' full':'')+(blank?' blank':'');el.style.height=G.H+'px';
    el.innerHTML=N.map((n,i)=>n?`<button class="bd-pk ${has(n)?'opencard':'missing'}" data-bn="${n}" ${has(n)?`data-no="${n}"`:''} style="left:${G.pos[i][0]}px;top:${G.pos[i][1]}px;width:${G.w}px;height:${G.h}px" aria-label="${has(n)?esc(byNo(n).name):'Not caught yet'}, number ${n}"></button>`:'').join('');
    el.prepend(cv);pgPaint(pg);PG.pages.set(key,pg);
    if(PG.pages.size>PG.MAXP)for(const [k,o] of PG.pages){if(PG.pages.size<=PG.MAXP)break;if(!o.el.isConnected&&k!==key){o.cv.width=0;PG.pages.delete(k)}}}
  el_hit(pg);pgLoad(pg);return pg}
function el_hit(pg){for(const x of pg.el.querySelectorAll('.bd-pk'))x.classList.toggle('hit',+x.dataset.bn===BD.cur)}
// pictures: newest page first, six at a time; pages he has already flicked past are skipped
function pgLoad(pg){pg.N.forEach((n,i)=>{if(!n)return;const f=pgFace(n),key=pgKey(f);if(PG.th.has(key)||PG.q.some(j=>j.key===key))return;PG.q.push({key,f,n,i,pg,on:false})});pgPump()}
function pgPump(){while(PG.busy<6){let j;for(let k=PG.q.length-1;k>=0;k--){if(PG.q[k].on)continue;if(Math.abs(PG.q[k].pg.i-PT.T)>2){PG.q.splice(k,1);continue}if(!j||Math.abs(PG.q[k].pg.i-PT.T)<Math.abs(j.pg.i-PT.T))j=PG.q[k]}
    if(!j)return;j.on=true;PG.busy++;const G=PG.g,W=Math.round(G.w*G.k),H=Math.round(G.h*G.k);
    if(pgWorker()){const id=++PG.id;PG.jobs.set(id,j);PG.wk.postMessage({id,src:new URL(j.f.src,document.baseURI).href,k:j.f.k,W,H})}else pgSelf(j)}}
const pgGot=(j,t)=>{j.t=t;PG.done.push(j);if(!PG.raf)PG.raf=requestAnimationFrame(pgDraw)};
// the helper beside the app (bookwork.js) opens and shrinks the pictures
function pgWorker(){if(PG.wk!==undefined)return PG.wk;PG.wk=null;PG.id=0;PG.jobs=new Map();
  try{if(window.Worker&&window.OffscreenCanvas&&window.createImageBitmap){const w=PG.wk=new Worker(new URL('bookwork.js?v=1',document.baseURI));
    w.onmessage=e=>{const j=PG.jobs.get(e.data.id);PG.jobs.delete(e.data.id);if(!j)return;if(e.data.b)pgGot(j,e.data.b);else pgSelf(j)};
    w.onerror=()=>{PG.wk=null;const J=[...PG.jobs.values()];PG.jobs.clear();J.forEach(j=>pgSelf(j))}}}catch(e){PG.wk=null}
  return PG.wk}
// without the helper, or when it can't have the picture (offline, or an older saved copy)
function pgSelf(j){const G=PG.g;if(!G){pgEnd(j);return}const im=new Image();im.src=j.f.src;im.decode().then(()=>{const t=document.createElement('canvas'),W=t.width=Math.round(G.w*G.k),H=t.height=Math.round(G.h*G.k),x=t.getContext('2d');x.imageSmoothingQuality='high';
    const iw=im.naturalWidth,ih=im.naturalHeight;if(j.f.k==='c'){const s=Math.max(W/iw,H/ih);x.drawImage(im,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s)}
    else{const w=W*.92,h=w*ih/iw;x.drawImage(im,(W-w)/2,H*.42-h/2,w,h);if(j.f.k==='m'){x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,W,H)}}
    pgGot(j,t)}).catch(()=>{if(j.f.k==='c'){(PG.bad=PG.bad||new Set()).add(j.f.src);j.again=true}pgEnd(j)})}
function pgEnd(j){PG.busy--;PG.q=PG.q.filter(x=>x!==j);if(j.again&&PG.pages.get(j.pg.key)===j.pg)pgLoad(j.pg);pgPump()}
// put arrived pictures on their pages, a few a frame so a turning page never waits
function pgDraw(){PG.raf=0;const G=PG.g;for(const j of PG.done.splice(0,PT.busy?4:9)){if(G&&j.t.width===PG.sz){PG.th.set(j.key,j.t);for(const k of PG.th.keys()){if(PG.th.size<=PG.MAXT)break;PG.th.delete(k)}
      if(PG.pages.get(j.pg.key)===j.pg){j.pg.x.setTransform(G.k,0,0,G.k,0,0);pgPocket(j.pg,j.i)}}pgEnd(j)}
  if(typeof b5Copy==='function')b5Copy();if(PG.done.length&&!PG.raf)PG.raf=requestAnimationFrame(pgDraw)}
function pgClear(){PG.pages.forEach(p=>{p.cv.width=0});PG.pages.clear();PG.q=PG.q.filter(j=>j.on)}

/* ---------- the book ---------- */
const PT={busy:false,b:1,S:0,T:0,R:1,dir:1,L:[],held:null,raf:0,last:0,lift:0,wait:[]};
const PT_T=.44,PT_GAP=68,PT_MAX=6;
const ptLast=()=>bSpread(bPagesIn(PT.b)),ptEnd=()=>PT.L.length?PT.L[PT.L.length-1].B:PT.S;
// spread i, seen from the direction of travel: dir 1 lifts right-hand pages, -1 lifts left-hand ones
const ptPg=(i,right)=>pgGet(bSpreadPages(i)[right?1:0]);
let ptAt=0,ptBuf=null;
function ptPaper(){try{if(typeof soundOn!=='undefined'&&!soundOn)return;const now=performance.now();if(now-ptAt<120)return;ptAt=now;AC=AC||new (window.AudioContext||window.webkitAudioContext)();
  if(!ptBuf){const n=Math.floor(AC.sampleRate*.22);ptBuf=AC.createBuffer(1,n,AC.sampleRate);const d=ptBuf.getChannelData(0);for(let i=0;i<n;i++){const u=i/n;d[i]=(Math.random()*2-1)*Math.sin(Math.PI*u)**2*(1-u*.4)}} // sin² envelope: soft start and end
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=ptBuf;f.type='bandpass';f.frequency.value=2000+Math.random()*500;f.Q.value=.7;g.gain.value=.05;s.connect(f).connect(g).connect(AC.destination);s.start()}catch(e){}}
const ptSlot=right=>$('#bdSpread')?.querySelector(right?'.pt-r':'.pt-l');
function ptLay(right,pg){const s=ptSlot(right);if(s&&s.firstChild!==pg.el)s.replaceChildren(pg.el)}
// lift one leaf from spread A to spread B, and put B's page underneath
function ptLift(B,p=0,v=2.2){const sp=$('#bdSpread'),A=ptEnd(),dir=Math.sign(B-A),R=dir>0,G=PG.g;if(!sp||!dir)return null;PT.dir=dir;
  const el=document.createElement('div');el.className='pt-leaf '+(R?'fwd':'back');el.style.width=G.W+'px';el.style.height=G.H+'px';el.innerHTML='<div class="pt-f"></div><div class="pt-k"></div><i class="pt-sh"></i>';
  const f=ptPg(A,R),k=ptPg(B,!R),u=ptPg(B,R);el.children[0].appendChild(f.el);el.children[1].appendChild(k.el);ptLay(R,u);sp.appendChild(el);
  const L={A,B,dir,el,sh:el.lastChild,f,k,p,v,side:-1};PT.L.push(L);PT.busy=true;PT.lift=performance.now();sp.classList.add('turning');ptPaper();return L}
function ptPose(L,n){const p=L.p,s=p<.5?0:1;L.el.style.transform=`rotateY(${(-180*p*L.dir).toFixed(2)}deg)`;L.sh.style.opacity=(s?(1-p):p).toFixed(3);
  if(L.side!==s){L.side=s;L.el.classList.toggle('over',!!s)}const z=s?20+n:20-n;if(L.z!==z)L.el.style.zIndex=L.z=z}
function ptTo(i,R){PT.T=Math.max(0,Math.min(ptLast(),i));PT.R=R||1;bView={b:PT.b,p:Math.max(1,bSpreadPages(PT.T)[BD.p1r?1:0])};
  if(RM){if(PT.T!==PT.S)bSpreadDraw();else bNames();return}
  b5Shut();bNames();ptRun()}
function ptRun(){if(PT.raf||!$('#bdSpread'))return;PT.last=0;PT.raf=requestAnimationFrame(ptStep)}
function ptStep(now){PT.raf=0;const sp=$('#bdSpread');if(!sp||!PG.g){ptReset();return}const dt=PT.last?Math.min(.034,(now-PT.last)/1000):.016;PT.last=now;const {L,T}=PT,H=PT.held;
  let back=false;for(const l of L){l.goal=T*l.dir>=l.B*l.dir?1:0;if(l!==H&&!l.goal)back=true}
  const E=ptEnd();
  if(!H&&!back&&E!==T&&(!L.length||Math.sign(T-E)===PT.dir)&&L.length<PT_MAX&&now-PT.lift>=PT_GAP-4){const d=T-E,n=Math.ceil(Math.abs(d)/PT.R);PT.R=Math.max(1,PT.R-1);const l=ptLift(E+Math.sign(d)*n);if(l)l.goal=1}
  const K=(2*Math.PI/PT_T)**2,C=4*Math.PI/PT_T;
  L.forEach((l,n)=>{if(l!==H){for(let q=0;q<2;q++){l.v+=(-K*(l.p-l.goal)-C*l.v)*dt/2;l.p+=l.v*dt/2}if(l.p<=0&&!l.goal||l.p>=1&&l.goal){l.p=l.goal;l.v=0}l.p=clamp01(l.p)}
    if(n&&l.p>L[n-1].p)l.p=L[n-1].p;ptPose(l,n)});
  // landed: the same picture goes from the leaf to the table
  while(L.length&&L[0]!==H&&L[0].goal&&L[0].p>.997){const l=L.shift();ptLay(l.dir<0,l.k);l.el.remove();PT.S=l.B}
  while(L.length&&L[L.length-1]!==H&&!L[L.length-1].goal&&L[L.length-1].p<.003){const l=L.pop();ptLay(l.dir>0,l.f);l.el.remove()}
  if(H&&!L.some(l=>l!==H))return; // only the finger moves now: it asks for frames itself
  if(L.length||PT.S!==PT.T)ptRunOn();else ptRest()}
function ptRunOn(){if(!PT.raf)PT.raf=requestAnimationFrame(ptStep)}
function ptRest(){PT.busy=false;$('#bdSpread')?.classList.remove('turning');b5Dress();
  ptAhead();
  PT.wait.splice(0).forEach(f=>f())}
// two turns either way are painted and waiting before he gets there, one page at a time while nothing moves
function ptAhead(){clearTimeout(PT.pre);const Q=[0,1,-1,2,-2].map(d=>PT.T+d).filter(i=>i>=0&&i<=ptLast()).flatMap(bSpreadPages);
  const next=()=>{if(PT.busy||PT.raf||!PG.g||!$('#bdSpread')||!Q.length)return;pgGet(Q.shift());PT.pre=setTimeout(next,24)};next()}
function ptReset(){clearTimeout(PT.pre);cancelAnimationFrame(PT.raf);PT.raf=0;PT.L.forEach(l=>l.el.remove());PT.L=[];PT.held=null;PT.busy=false;PT.wait.splice(0).forEach(f=>f())}
const ptStill=()=>PT.busy||PT.raf?new Promise(r=>PT.wait.push(r)):Promise.resolve();

// put the open binder down at bView, everything flat
bSpreadDraw=function(){const sp=$('#bdSpread');if(!sp)return;ptReset();if(!bView)bView=bWhere(BD.cur||1);const b=Math.min(Math.max(bView.b,1),bBinders());
  PT.b=b;PT.S=PT.T=Math.max(0,Math.min(bSpread(bView.p),ptLast()));bView={b,p:Math.max(1,bSpreadPages(PT.S)[BD.p1r?1:0])};
  pgClear();PG.g=pgGeo();const sz=PG.g?Math.round(PG.g.w*PG.g.k):0;if(sz&&sz!==PG.sz){PG.sz=sz;PG.th.clear()} // pocket pictures are kept for the next time he opens it
  sp.className='bd-spread';sp.innerHTML='<div class="pt-slot pt-l"></div><div class="bd-rings" aria-hidden="true"><i></i><i></i><i></i></div><div class="pt-slot pt-r"></div>';
  if(!PG.ro&&window.ResizeObserver)PG.ro=new ResizeObserver(()=>{const g=$('#bdSpread')&&pgGeo();if(g&&(!PG.g||Math.abs(g.W-PG.g.W)>.5))bSpreadDraw()});
  if(PG.ro&&PG.on!==sp){PG.ro.disconnect();PG.ro.observe(sp);PG.on=sp}
  if(!PG.g)return; // not laid out yet: the observer calls again
  PG.font=pgCss('--display')||'sans-serif';ptLay(false,ptPg(PT.S,false));ptLay(true,ptPg(PT.S,true));bNames();b5Dress()};
// the arrows: every tap counts, even while pages are still in the air
bStep=function(dir){const i=PT.T+dir;if(i>=0&&i<=ptLast()){ptTo(i);return}const b=PT.b+dir;if(b>=1&&b<=bBinders())b5Go({b,p:dir>0?1:bPagesIn(b)})};
// the title font may arrive after the first page was painted
document.fonts?.ready.then(()=>{if($('#bdSpread')&&PG.g)PG.pages.forEach(pgPaint)});
{const _csP=closeSheet;closeSheet=async function(all){const r=await _csP(all);if($('#sheet')?.hidden||!$('#bdSpread')){ptReset();pgClear();PG.g=null}return r}}

/* ---------- a finger on the page ---------- */
(function(){let s=null;
  const down=e=>{const sp=e.target.closest&&e.target.closest('#bdSpread');if(!sp||RM||e.button>0||s||!PG.g)return;s={x:e.clientX,y:e.clientY,id:e.pointerId,L:null,H:[],sp}};
  const move=e=>{if(!s||e.pointerId!==s.id)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;
    if(!s.L){if(s.end)return;if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.3){if(Math.abs(dy)>14)s=null;return}
      const dir=dx<0?1:-1;b5Shut();try{s.sp.setPointerCapture(e.pointerId)}catch(x){}
      const top=PT.L[PT.L.length-1];
      if(top&&dir!==PT.dir){s.L=top;s.p=top.p} // catch the leaf that is still in the air
      else{const B=ptEnd()+dir;if(B<0||B>ptLast()){s.end=dir;return}s.L=ptLift(B,0,0);s.p=0}
      if(!s.L){s=null;return}PT.held=s.L;PT.T=s.L.A;s.x=e.clientX}
    // one full turn = the finger crossing 80% of the binder; the leaf stays right under the finger
    const L=s.L;L.p=clamp01(s.p+(s.x-e.clientX)*L.dir/(PG.g.W*1.6));s.H.push([e.timeStamp,L.p]);if(s.H.length>5)s.H.shift();ptRunOn();if(e.cancelable)e.preventDefault()};
  const up=e=>{if(!s||e.pointerId!==s.id)return;const {L,H,end,sp}=s;s=null;if(!L&&!end)return;
    sp.dataset.ptdrag='1';setTimeout(()=>delete sp.dataset.ptdrag,350); // phones often send no click after a drag: don't eat his next tap
    if(end){if(e.type==='pointerup')bStep(end);return}PT.held=null;if(!L.el.isConnected)return;
    const a=H[0],b=H[H.length-1],v=a&&b&&b[0]>a[0]&&e.timeStamp-b[0]<80?(b[1]-a[1])/((b[0]-a[0])/1000):0;L.v=Math.max(-9,Math.min(9,v));
    ptTo((v>.9?1:v<-.9?0:L.p>.42?1:0)?L.B:L.A)};
  document.addEventListener('pointerdown',down,{passive:true});document.addEventListener('pointermove',move,{passive:false});
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  // a drag isn't a tap on a pocket
  document.addEventListener('click',e=>{const sp=e.target.closest('#bdSpread');if(sp&&sp.dataset.ptdrag){delete sp.dataset.ptdrag;e.stopPropagation();e.preventDefault()}},true);
  // keep the app's own tab and sheet swipes off the binder pages
  ['touchstart','touchmove'].forEach(k=>document.addEventListener(k,e=>{if(e.target.closest&&e.target.closest('#bdSpread'))e.stopPropagation()},{capture:false,passive:true}))})();
