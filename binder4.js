/* Tactile binder: pages turn like real paper.
   The page follows the finger around the spine (rotateY), lit and shadowed by its angle, and on release it keeps the
   finger's speed into a house spring (MeFit: hand-offs keep their speed). The ‹ › buttons turn the same page from rest.
   Journey: right page lifts at the outer edge → swings over the rings → lands as the next left page. Nothing fades. */
const PT={busy:false,leaf:null};
// house spring by duration T and bounce b, mass 1: k=(2π/T)², c=4π(1−b)/T. Paper doesn't bounce past the spine, so b=0.
const PT_T=.5;
// where one turn goes (same maths as bStep), without drawing anything
function ptNext(dir){if(!bView)return null;const np=bPagesIn(bView.b),i=bSpread(bView.p)+dir,lastI=bSpread(np);
  if(i<0){if(bView.b>1){const pb=bView.b-1;return {b:pb,p:bPagesIn(pb)}}return null}
  if(i>lastI){if(bView.b<bBinders())return {b:bView.b+1,p:1};return null}
  return {b:bView.b,p:Math.max(1,bSpreadPages(i)[BD.p1r?1:0])}}
function ptPaper(){try{if(typeof soundOn!=='undefined'&&!soundOn)return;AC=AC||new (window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*.22,buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++){const u=i/n;d[i]=(Math.random()*2-1)*Math.sin(Math.PI*u)**2*(1-u*.4)} // sin² envelope: soft start and end
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=buf;f.type='bandpass';f.frequency.value=2200;f.Q.value=.7;g.gain.value=.05;s.connect(f).connect(g).connect(AC.destination);s.start()}catch(e){}}
// start a turn: build the leaf over the page that moves, and put the next pages underneath
function ptBegin(dir,to){const sp=$('#bdSpread');if(!sp||PT.busy)return null;const tgt=to||ptNext(dir);if(!tgt)return null;
  const pgs=sp.querySelectorAll(':scope>.bd-pg');if(pgs.length<2)return null;const ti=bSpread(tgt.p),[tl,tr]=bSpreadPages(ti);
  const moving=dir>0?pgs[1]:pgs[0],sr=sp.getBoundingClientRect(),r=moving.getBoundingClientRect();
  const leaf=document.createElement('div');leaf.className='pt-leaf '+(dir>0?'fwd':'back');
  Object.assign(leaf.style,{left:(r.left-sr.left)+'px',top:(r.top-sr.top)+'px',width:r.width+'px',height:r.height+'px'});
  leaf.innerHTML=`<div class="pt-face pt-front">${moving.outerHTML}<i class="pt-sh"></i></div><div class="pt-face pt-back">${bPageHTML(tgt.b,dir>0?tl:tr)}<i class="pt-sh"></i></div>`;
  // the page that will be revealed under the leaf
  const under=document.createElement('div');under.innerHTML=bPageHTML(tgt.b,dir>0?tr:tl);const u=under.firstChild;u.classList.add('pt-under');u.insertAdjacentHTML('beforeend','<i class="pt-cast"></i>');
  moving.replaceWith(u);sp.appendChild(leaf);sp.classList.add('turning');PT.busy=true;
  return PT.leaf={leaf,dir,tgt,sp,u,T:PT_T,x:0,v:0,w:sr.width}}
function ptPaint(L){const x=Math.max(0,Math.min(1,L.x)),a=180*x*(L.dir>0?-1:1),lift=Math.sin(Math.PI*x);
  L.leaf.style.transform=`translateZ(${(lift*24).toFixed(1)}px) rotateY(${a.toFixed(2)}deg)`;
  // light: the face turning away darkens, the face coming round brightens, both by the cosine of the angle
  const fr=L.leaf.querySelector('.pt-front .pt-sh'),bk=L.leaf.querySelector('.pt-back .pt-sh'),cast=L.sp.querySelector('.pt-cast');
  if(fr)fr.style.opacity=(Math.min(1,x*2)*.55).toFixed(3);if(bk)bk.style.opacity=(Math.max(0,1-(x-.5)*2)*.55).toFixed(3);
  if(cast)cast.style.opacity=((1-x)*.45).toFixed(3)}
// let go: continue at v (progress per second) into the spring towards 0 or 1
function ptSettle(L,goal){return new Promise(res=>{let last=performance.now();const K=(2*Math.PI/L.T)**2,C=4*Math.PI/L.T;
  const step=now=>{const dt=Math.min(.032,(now-last)/1000);last=now;const a=-K*(L.x-goal)-C*L.v;L.v+=a*dt;L.x+=L.v*dt;
    if(L.x>1){L.x=1;L.v=0}if(L.x<0){L.x=0;L.v=0}ptPaint(L);
    if(Math.abs(L.x-goal)<.002&&Math.abs(L.v)<.02){L.x=goal;ptPaint(L);res();return}requestAnimationFrame(step)};requestAnimationFrame(step)})}
async function ptFinish(L,goal){if(goal===1)ptPaper();await ptSettle(L,goal);
  // the same pages stay on the table: the leaf's landed face takes its place, so no picture loads twice
  const pg=L.leaf.querySelector(goal===1?'.pt-back>.bd-pg':'.pt-front>.bd-pg'),flat=L.sp.querySelectorAll(':scope>.bd-pg');
  if(goal===1){flat[L.dir>0?0:1].replaceWith(pg);L.u.classList.remove('pt-under');L.u.querySelector('.pt-cast')?.remove()}else L.u.replaceWith(pg);
  L.leaf.remove();L.sp.classList.remove('turning');PT.busy=false;PT.leaf=null;if(goal===1)bView={b:L.tgt.b,p:L.tgt.p};bLabels();bMark()}
// the arrows turn a page from rest
const _bStepPT=bStep;bStep=function(dir){if(RM||PT.busy){if(!PT.busy)_bStepPT(dir);return}const L=ptBegin(dir);if(!L){_bStepPT(dir);return}ptPaint(L);L.v=.6;ptFinish(L,1)};
// finger turning: rest-then-drag, horizontal only, so a vertical scroll still scrolls the sheet
(function(){let s=null;
  const down=e=>{const sp=e.target.closest('#bdSpread');if(!sp||PT.busy||RM||e.button>0)return;s={x:e.clientX,y:e.clientY,id:e.pointerId,L:null,hist:[],sp}};
  const move=e=>{if(!s||e.pointerId!==s.id)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;
    if(!s.L){if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.3){if(Math.abs(dy)>14)s=null;return}
      s.L=ptBegin(dx<0?1:-1);if(!s.L){s=null;return}try{s.sp.setPointerCapture(e.pointerId)}catch(err){}s.x=e.clientX}
    // one full turn = the finger crossing 85% of the spread
    const L=s.L,x=(s.x-e.clientX)*L.dir/(L.w*.85);L.x=Math.max(0,Math.min(1,x));const t=performance.now();s.hist.push([t,L.x]);if(s.hist.length>4)s.hist.shift();ptPaint(L);e.preventDefault()};
  const up=e=>{if(!s||e.pointerId!==s.id)return;const L=s.L,H=s.hist;if(L){
      // release speed over the last 2 frames
      const a=H[Math.max(0,H.length-3)],b=H[H.length-1];L.v=a&&b&&b[0]>a[0]?(b[1]-a[1])/((b[0]-a[0])/1000):0;
      const goal=L.v>1.2?1:L.v<-1.2?0:L.x>.45?1:0;s.sp.dataset.ptdrag='1';{const sp=s.sp;setTimeout(()=>delete sp.dataset.ptdrag,350)} /* phones often send no click after a drag: don't eat his next tap */ ptFinish(L,goal)}s=null};
  document.addEventListener('pointerdown',down,{passive:true});document.addEventListener('pointermove',move,{passive:false});
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  // a drag isn't a tap on a pocket
  document.addEventListener('click',e=>{const sp=e.target.closest('#bdSpread');if(sp&&sp.dataset.ptdrag){delete sp.dataset.ptdrag;e.stopPropagation();e.preventDefault()}},true);
  // keep the app's own tab and sheet swipes off the binder pages
  ['touchstart','touchmove'].forEach(k=>document.addEventListener(k,e=>{if(e.target.closest&&e.target.closest('#bdSpread'))e.stopPropagation()},{capture:false,passive:true}))})();
