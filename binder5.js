'use strict';
/* binder5.js: the binder as a real object. Journey: the closed cover swings open on its spine → pages riffle to the right one →
   his card flies off the slip along an arc into its pocket. Then everything stops.
   Motion (MeFit): house springs, arcs, no fades. BATTERY: no loops; frames are only drawn while something is moving. */
const B5_BALL='<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#ffe9a8" stroke-width="4"><circle cx="32" cy="32" r="27"/><path d="M5 32h18M41 32h18"/><circle cx="32" cy="32" r="9"/></g><circle cx="32" cy="32" r="3.500" fill="#ffe9a8"/></svg>';
const b5Color=b=>typeof bnCol==='function'?bnCol(b):'#ff5a5f';

/* ---------- colour, tabs, page edges, page finder ---------- */
// runs when the book is at rest; counts are only redone when his cards or the layout changed
function b5Dress(){const st=$('#b5Stage'),bk=$('#b5Bk'),map=$('#b5Map'),tabs=$('#b5Tabs');if(!bk||!bView)return;const {b,p}=bView,B=bBinders(),np=bPagesIn(b),k=bSpread(np)?bSpread(p)/bSpread(np):0,own_=Object.keys(own).length+'.'+bStamp;
  st.style.setProperty('--bc',b5Color(b));bk.style.setProperty('--el',.25+k*.75);bk.style.setProperty('--er',1-k*.75);
  st.classList.toggle('solo',B<2);tabs.hidden=B<2;const tk=[B,BD.pockets,BD.ppb,BD.gb,own_].join();
  if(B>1&&tabs.dataset.key!==tk){tabs.dataset.key=tk;tabs.innerHTML=Array.from({length:B},(_,j)=>{let h=0,t=0;for(let q=1;q<=bPagesIn(j+1);q++){const N=bNos(j+1,q);t+=N.length;h+=N.filter(n=>bIn(n)).length}
    return `<button role="tab" data-b5="${j+1}" style="--bc:${b5Color(j+1)}">Binder ${j+1}<small>${h} of ${t}</small></button>`}).join('')}
  tabs.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-selected',j+1===b));
  const key=[b,np,BD.pockets,BD.gb,own_].join();
  if(map.dataset.key!==key){map.dataset.key=key;map.style.setProperty('--bc',b5Color(b));map.innerHTML='<span>'+Array.from({length:np},(_,q)=>{const N=bNos(b,q+1),f=N.length?N.filter(n=>bIn(n)).length/N.length:0;return `<i class="${f===1?'full':''}" style="--f:${f}"></i>`}).join('')+'</span><u></u>';b5Mark(bSpread(p))}}
// the frame on the strip. While he drags, the drag code moves it with his finger instead.
let b5W=0;
function b5Mark(i){const m=$('#b5Map'),u=m?.querySelector('u');if(!u)return;const np=bPagesIn(bView.b),P=bSpreadPages(i).filter(p=>p>=1&&p<=np);if(!P.length)return;
  const txt=P.length>1?`Pages ${P[0]}–${P[1]}`:`Page ${P[0]}`;m.setAttribute('aria-valuemin',1);m.setAttribute('aria-valuemax',np);m.setAttribute('aria-valuenow',P[0]);m.setAttribute('aria-valuetext',txt);
  if(m.classList.contains('drag'))return;const W=b5W=m.clientWidth,w=W/np;u.style.width=Math.max(12,P.length*w)+'px';u.style.transform=`translateX(${Math.max(0,Math.min((P[0]-1)*w,W-12))}px)`}

/* ---------- going to a page ---------- */
let b5Tok=0,b5Trip=0;
async function b5Go(w,fly){const t=++b5Trip;
  if(!bView||w.b!==PT.b){bView={b:w.b,p:w.p};bSpreadDraw();await b5Open();if(!PT.busy)ptAhead()}
  else{const i=bSpread(w.p);ptTo(i,Math.min(5,Math.abs(i-ptEnd())));await ptStill()} // up to 5 leaves share a long way
  if(t!==b5Trip||!$('#bdSpread'))return;bMark();if(fly)await b5Fly()}

/* ---------- the cover swings open ---------- */
// he wants a page while the cover is still moving: the binder is simply open
function b5Shut(){const st=$('#b5Stage'),l=st?.querySelector('.b5-lid');if(!l)return;b5Tok++;l.remove();st.style.transform='';$('#b5Bk').style.clipPath=''}
// a copied canvas is empty: draw the page on the back of the cover, and again whenever one of its pictures arrives
function b5Copy(){const z=document.querySelector('.b5-lid .pt-l canvas'),a=z&&$('#b5Bk .pt-l canvas');if(a&&a.width&&z.width)z.getContext('2d').drawImage(a,0,0)}
async function b5Open(){const st=$('#b5Stage'),bk=$('#b5Bk');if(!st||!bk||RM)return;st.querySelector('.b5-lid')?.remove();const tok=++b5Tok,{b}=bView,N=bNos(b,1)[0],Z=bNos(b,bPagesIn(b)).slice(-1)[0];
  // the back of the cover is a copy of the left half of the open binder, so nothing changes when it lands
  const cp=bk.cloneNode(true);cp.removeAttribute('id');cp.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  cp.querySelector('.pt-r')?.replaceChildren();
  const lid=document.createElement('div');lid.className='b5-lid';lid.setAttribute('aria-hidden','true');lid.innerHTML=`<div class="b5-fr">${B5_BALL}<b>${esc(prof.name?prof.name+"'s binder":'My binder')}</b><small>${bBinders()>1?'Binder '+b+'<br>':''}${N} to ${Z}</small></div><div class="b5-bc"></div>`;
  lid.lastChild.appendChild(cp);st.appendChild(lid);b5Copy();bk.style.clipPath='inset(-30px -30px -30px 50%)';
  const put=e=>{st.style.transform=`translateX(${-25*(1-e)}%)`;lid.style.transform=`rotateY(${-180*e}deg)`};put(0);
  await wait(260);if(tok!==b5Tok)return;if(typeof ptPaper==='function')ptPaper();
  // a spring (T .3, b 0) chasing a Hand-off eased target: no jolt at the start, no bounce past the table
  let x=0,v=0,last=0;const T=.3,K=(2*Math.PI/T)**2,C=4*Math.PI/T;
  await play(850,t=>{if(tok!==b5Tok)return;const dt=Math.min(.032,(t-last)/1000);last=t;const goal=HAND(clamp01(t/520));for(let i=0;i<4;i++){v+=(-K*(x-goal)-C*v)*dt/4;x+=v*dt/4}put(t>=850?1:clamp01(x))});
  if(tok!==b5Tok)return;lid.remove();st.style.transform='';bk.style.clipPath=''}

/* ---------- the card flies into its pocket ---------- */
async function b5Fly(){const n=BD.cur,pk=$(`#bdSpread .bd-pk[data-bn="${n}"]`),src=$('#sheet .b5-th');if(!pk||!src||RM)return;
  const sh=$('#sheet'),lim=innerHeight-24,q0=pk.getBoundingClientRect(),s0=src.getBoundingClientRect(),over=q0.bottom+70-lim;
  // bring the pocket on screen, but keep the slip he is looking at
  if(over>0||s0.top<70){sh.scrollBy({top:over>0?Math.min(over,Math.max(0,s0.top-70)):s0.top-90,behavior:'smooth'});await wait(420)}
  if(BD.cur!==n||!pk.isConnected||!src.isConnected)return;
  const r=src.getBoundingClientRect(),q=pk.getBoundingClientRect(),lay=document.createElement('div');lay.className='b5-fly';const c=src.cloneNode(true);lay.appendChild(c);document.body.appendChild(lay);
  c.style.width=r.width+'px';c.style.height=r.height+'px';pk.classList.add('wait');
  const a={x:r.left+r.width/2,y:r.top+r.height/2},z={x:q.left+q.width/2,y:q.top+q.height/2},k=q.width/r.width;
  await play(700,t=>{const e=HAND(clamp01(t/700)),lift=Math.sin(Math.PI*e),pt=arcPoint(a,z,e,.2),s=lerp(1,k,e)*(1+.1*lift);
    c.style.transform=`translate(${pt.x-r.width*s/2}px,${pt.y-r.height*s/2}px) scale(${s}) rotate(${-8*lift}deg)`});
  c.remove();pk.classList.remove('wait');if(typeof sfx==='function')try{sfx('tap')}catch(e){}if(typeof buzz==='function')try{buzz(12)}catch(e){}
  const g=document.createElement('i');g.className='b5-ring';Object.assign(g.style,{left:q.left+'px',top:q.top+'px',width:q.width+'px',height:q.height+'px'});lay.appendChild(g);
  g.animate([{transform:'scale(1)',boxShadow:'0 0 0 4px #ffe27a'},{transform:'scale(1.7)',boxShadow:'0 0 0 0 #ffe27a'}],{duration:480,easing:'cubic-bezier(.05,.7,.1,1)',fill:'forwards'});
  if(typeof fxPop==='function')fxPop(lay,z.x,z.y,['#ffe27a','#ffffff',tc(byNo(n).types[0])[0]],22,.45);setTimeout(()=>lay.remove(),1600)}

/* ---------- fingers ---------- */
document.addEventListener('click',e=>{const t=e.target.closest('[data-b5]');if(t&&+t.dataset.b5!==bView.b){if(typeof sfx==='function')sfx('tap');b5Go({b:+t.dataset.b5,p:1})}});
// the page finder: the frame stays under his finger, and the book turns towards it as he slides
(function(){let m=null,r,id,np,u,uw;
  const at=(e,far)=>{const w=uw,x=Math.max(0,Math.min(r.width,e.clientX-r.left)),j=bSpread(1+Math.min(np-1,Math.floor(x/r.width*np)));
    u.style.transform=`translateX(${Math.max(0,Math.min(r.width-w,x-w/2)).toFixed(1)}px)`;
    if(j!==PT.T){const d=Math.abs(j-ptEnd());ptTo(j,far?Math.min(5,d):Math.min(PT.R,d)||1);if(typeof buzz==='function')try{buzz(4)}catch(y){}}};
  document.addEventListener('pointerdown',e=>{const k=e.target.closest&&e.target.closest('#b5Map');if(!k||m||e.button>0||!PG.g)return;m=k;id=e.pointerId;b5Trip++;b5Shut();r=m.getBoundingClientRect();np=bPagesIn(bView.b);u=m.querySelector('u');uw=u.offsetWidth;
    m.classList.add('drag');try{m.setPointerCapture(id)}catch(x){}at(e,true)});
  document.addEventListener('pointermove',e=>{if(m&&e.pointerId===id)at(e)});
  const up=e=>{if(!m||e.pointerId!==id)return;m.classList.remove('drag');m=null;b5Mark(PT.T)};
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  document.addEventListener('keydown',e=>{if(e.target.id==='b5Map'&&/^Arrow(Left|Right)$/.test(e.key)){e.preventDefault();bStep(e.key==='ArrowRight'?1:-1)}})})();
addEventListener('resize',()=>{if($('#b5Map')&&bView)b5Mark(bSpread(bView.p))});

/* open: the sheet rises with the binder closed, the cover swings, then his card goes in */
const _obB5=openBinder;openBinder=function(n){const r=_obB5(n),t=++b5Trip;setTimeout(async()=>{if(!$('#bdSpread')||!bView)return;if(!PG.g)bSpreadDraw();if(!PG.g)return;const w=BD.cur;await b5Open();if(!PT.busy)ptAhead();if(n&&w===BD.cur&&t===b5Trip&&!PT.busy)b5Fly()},30);return r};
