'use strict';
/* calm.js: keeps the app easy on the battery without changing how it looks while he uses it.
   - Looping decoration only runs when he can see it: not scrolled away, not under an open page or card.
   - After 20 s without a touch the loops hold still; the first touch wakes them where they stopped.
   - The loading shimmer stops once its picture has arrived.
   - The sound engine sleeps when nothing is playing, and a forgotten camera closes itself.
   One-off moves (card flips, pack tears, page turns) are never touched: only animations that repeat forever.
   Loads last. New features need nothing special; to keep a loop going while idle, add its name to KEEP. */
const CALM={idleMs:20000,camMs:180000,idle:false,last:Date.now(),t:0,due:0};
const KEEP=/^(spk|micPulse|scan|scanLn|shake|tvFall|tvBlink|tvTurn)$/; // talking, listening, scanning, loading, and TV mode (it rests itself after 5 minutes)
const calmHeld=new WeakSet();
const calmRoot=el=>{while(el&&el.parentElement&&el.parentElement!==document.body)el=el.parentElement;return el};
const calmZ=el=>parseInt(getComputedStyle(el).zIndex,10)||0;
// the full-screen layer on top (open page, card, camera…), if there is one
function calmTop(){const r=calmRoot(document.elementFromPoint(innerWidth/2,innerHeight/2));if(!r||r===document.body||r===document.documentElement||getComputedStyle(r).position!=='fixed')return null;
  const b=r.getBoundingClientRect();return b.width>=innerWidth-1&&b.height>=innerHeight-1?r:null}
function calmSweep(){clearTimeout(CALM.t);CALM.t=0;CALM.due=0;if(document.hidden||!document.getAnimations)return;
  const top=calmTop(),tz=top?calmZ(top):0,under=new Map(),boxes=new Map();
  const covered=el=>{if(!top)return false;const r=calmRoot(el);if(!under.has(r))under.set(r,r!==top&&calmZ(r)<tz);return under.get(r)};
  // the box of the element itself: its ::before and ::after stay near it
  const seen=el=>{if(!boxes.has(el)){const b=el.getBoundingClientRect();boxes.set(el,b.width>0&&b.bottom>-60&&b.top<innerHeight+60&&b.right>-20&&b.left<innerWidth+20)}return boxes.get(el)};
  const go=[],stop=[];
  for(const a of document.getAnimations()){const el=a.effect&&a.effect.target;if(!a.animationName||!el||a.effect.getTiming().iterations!==Infinity)continue;
    if(a.animationName==='shim'&&el.tagName==='IMG'){if(el.complete){stop.push([a,1]);continue}}
    const run=KEEP.test(a.animationName)||(!CALM.idle&&!covered(el)&&seen(el));
    if(calmHeavy(a)){const on=a.playState==='running';if(on)stop.push([a,0]);if(run&&(on||calmHeld.has(a)))calmTick.add(a);else calmTick.delete(a);continue}
    if(!run){if(a.playState==='running')stop.push([a,0])}else if(calmHeld.has(a))go.push(a)}
  stop.forEach(([a,done])=>{if(done)a.cancel();else{a.pause();calmHeld.add(a)}});go.forEach(a=>{calmHeld.delete(a);a.play()});calmBeat()}
/* Loops that move or fade are cheap: the graphics chip does them. Loops that change a background, colour or shadow
   make the phone redraw the picture for every frame, and that is what makes scrolling stutter. Those are stepped here
   together, 20 times a second, and wait while he scrolls or drags. */
const CHEAP=/^(offset|computedOffset|easing|composite|transform|translate|scale|rotate|opacity|filter)$/,calmKind=new Map(),calmTick=new Set();let calmBT=0,calmLast=0,calmMove=0;
function calmHeavy(a){const n=a.animationName;if(KEEP.test(n))return false;if(!calmKind.has(n)){let h=false;try{h=a.effect.getKeyframes().some(k=>Object.keys(k).some(p=>!CHEAP.test(p)))}catch(e){}calmKind.set(n,h)}return calmKind.get(n)}
function calmBeat(){if(calmBT||!calmTick.size)return;calmLast=performance.now();calmBT=setTimeout(calmStep,50)}
function calmStep(){calmBT=0;const now=performance.now(),dt=Math.min(120,now-calmLast);calmLast=now;if(document.hidden||CALM.idle){calmTick.clear();return}
  const still=now-calmMove>160;for(const a of calmTick){if(a.playState!=='paused'||!a.effect?.target?.isConnected){calmTick.delete(a);continue}if(still)a.currentTime=(+a.currentTime||0)+dt}
  if(calmTick.size)calmBT=setTimeout(calmStep,50)}
['scroll','touchmove'].forEach(t=>addEventListener(t,()=>{calmMove=performance.now()},{passive:true,capture:true}));
function calmSoon(ms=150){const at=Date.now()+ms;if(CALM.t&&CALM.due<=at)return;clearTimeout(CALM.t);CALM.due=at;CALM.t=setTimeout(calmSweep,ms)}
function calmWake(){const now=Date.now(),away=now-CALM.last;CALM.last=now;if(!CALM.idle)return;CALM.idle=false;calmSweep();
  if(away>60000&&typeof syncNow==='function')syncNow(true)} // back after a while: look for cards added on another device
['pointerdown','keydown','wheel','touchmove'].forEach(t=>addEventListener(t,calmWake,{passive:true,capture:true}));
addEventListener('scroll',()=>calmSoon(200),{passive:true,capture:true});
['animationstart','transitionend'].forEach(t=>document.addEventListener(t,()=>calmSoon(),true));
// pages open and close with short timed moves after a tap: look again once they have landed
['click','popstate'].forEach(t=>addEventListener(t,()=>{calmSoon();setTimeout(calmSweep,1000)},true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden){CALM.last=Date.now();CALM.idle=false;calmSoon(50)}});
['load','error'].forEach(t=>document.addEventListener(t,e=>{if(e.target.tagName==='IMG')calmSoon(300)},true));
setInterval(()=>{if(document.hidden||CALM.idle)return;const quiet=Date.now()-CALM.last;
  if(quiet>CALM.camMs){const cam=[...document.querySelectorAll('video')].find(v=>v.srcObject);
    if(cam){const x=calmRoot(cam)?.querySelector('[aria-label="Close camera"]');if(x){CALM.last=Date.now();x.click();toast('Camera closed to save your battery');return}}}
  if(quiet>CALM.idleMs)CALM.idle=true;calmSweep()},4000);

/* the sound engine: an open one keeps the phone's speaker hardware awake, so let it sleep 6 s after the last sound */
(function(){const P=(window.AudioContext||window.webkitAudioContext)?.prototype;if(!P)return;const timers=new WeakMap();
  const wake=c=>{if(!(c instanceof (window.AudioContext||window.webkitAudioContext)))return;if(c.state==='suspended')c.resume().catch(()=>{});clearTimeout(timers.get(c));timers.set(c,setTimeout(()=>{if(c.state==='running')c.suspend().catch(()=>{})},6000))};
  for(const k of ['createOscillator','createBufferSource']){const f=P[k];if(f)P[k]=function(){wake(this);return f.call(this)}}})();
// finding cards with the camera counts as using the app
if(typeof scanHitFx==='function'){const _shC=scanHitFx;scanHitFx=function(...a){CALM.last=Date.now();return _shC(...a)}}
