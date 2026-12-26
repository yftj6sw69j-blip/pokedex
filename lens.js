/* lens.js: Card Lens. Point the camera at a card and a label sticks to it: its name, how rare it is, what it is
   worth and whether he needs it. Nothing is added until he taps Catch it.
   JOURNEY (MeFit motion rules: one object, no fades)
   the reading line runs down the box → the four corners leave the box and close round the card → the label
   grows out of the card's top edge on its stem and rides with it → the value panel rises. When the card goes, the
   label folds back into the point it came from. The panel stays, so he can put the card down and tap.
   HOW IT FOLLOWS THE CARD: once the words are read, the library's own picture of that print is looked for in a tiny
   copy of the camera view (128 px wide). From then on only a small patch round the last place is searched, about
   14 times a second, and the slow word reader rests until the card has gone. All on the phone: no picture is sent. */

const LN={on:false,run:0,card:null,list:null,pose:null,tpl:null,off:null,lost:0,raf:0,view:null,seen:new Map(),no:0,miss:0,votes:[],nums:[]};
const LN_R=88/63; // a real card is 63 × 88 mm

/* ---------- finding a picture inside the camera view ---------- */
// running totals of a picture, so the average colour of any box in it takes four look-ups
function lnSums(src,sx,sy,sw,sh,W,H){const cv=LN.cv=LN.cv||document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(src,sx,sy,sw,sh,0,0,W,H);
  const d=g.getImageData(0,0,W,H).data,N=(W+1)*(H+1),S=[0,1,2].map(()=>new Float64Array(N));
  for(let y=0,i=0;y<H;y++){let a=0,b=0,c=0,p=(y+1)*(W+1)+1;for(let x=0;x<W;x++,i+=4,p++){a+=d[i];b+=d[i+1];c+=d[i+2];S[0][p]=S[0][p-W-1]+a;S[1][p]=S[1][p-W-1]+b;S[2][p]=S[2][p-W-1]+c}}
  return {W,H,S}}
// the part of the camera picture he can see (object-fit: cover), W pixels wide
function lnFrame(v,W){const vw=v.videoWidth,vh=v.videoHeight,r=v.getBoundingClientRect();if(!vw||!r.width)return null;const s=Math.max(r.width/vw,r.height/vh),w=r.width/s,h=r.height/s;
  return lnSums(v,(vw-w)/2,(vh-h)/2,w,h,W,Math.round(W*r.height/r.width))}
// a card's place: x, y = its middle, w = its width, all in view widths; a = its turn in radians.
// → its colours on an n × m grid with brightness and contrast taken out, or null when too much is out of view
function lnLook(I,p,n,m){const W=I.W,H=I.H,w=p.w*W,h=w*LN_R,c=Math.cos(p.a),s=Math.sin(p.a),hx=Math.max(.5,w/n/2),out=new Float32Array(n*m*3);let k=0,off=0;
  for(let j=0;j<m;j++)for(let i=0;i<n;i++,k++){const u=((i+.5)/n-.5)*w,v=((j+.5)/m-.5)*h,x=p.x*W+u*c-v*s,y=p.y*W+u*s+v*c;if(x<0||y<0||x>W||y>H)off++;
    const x0=Math.max(0,Math.min(W-1,Math.round(x-hx))),x1=Math.max(x0+1,Math.min(W,Math.round(x+hx))),y0=Math.max(0,Math.min(H-1,Math.round(y-hx))),y1=Math.max(y0+1,Math.min(H,Math.round(y+hx))),q=1/((x1-x0)*(y1-y0)),R=W+1;
    for(let z=0;z<3;z++){const S=I.S[z];out[k*3+z]=(S[y1*R+x1]-S[y0*R+x1]-S[y1*R+x0]+S[y0*R+x0])*q}}
  if(off>n*m*.25)return null;
  for(let z=0;z<3;z++){let a=0,b=0;for(let i=z;i<out.length;i+=3)a+=out[i];a/=k;for(let i=z;i<out.length;i+=3){out[i]-=a;b+=out[i]*out[i]}b=1/Math.sqrt(Math.max(b,k*9)*3);for(let i=z;i<out.length;i+=3)out[i]*=b} // under 3 levels of contrast counts as blank
  return out}
const lnDot=(a,b)=>{if(!a)return -1;let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s}; // 1 = the same picture, 0 = nothing alike
const LN_C=[10,14],LN_F=[24,33];
const lnTpl=(I,p)=>({c:lnLook(I,p,...LN_C),f:lnLook(I,p,...LN_F)});
function lnTplOf(im){const W=126,H=176,I=lnSums(im,0,0,im.naturalWidth,im.naturalHeight,W,H);return lnTpl(I,{x:.5,y:H/W/2,w:1,a:0})}
// walk uphill from p to the best nearby fit; st = first step as a share of the card's width
function lnClimb(I,t,p,st,halves){let b=p,bs=lnDot(lnLook(I,p,...LN_F),t.f);for(let h=0;h<=halves;h++,st/=2)for(let g=0,go=true;go&&g<5;g++){go=false;const o=b;
    for(const q of [{...o,x:o.x+st*o.w},{...o,x:o.x-st*o.w},{...o,y:o.y+st*o.w},{...o,y:o.y-st*o.w},{...o,w:o.w*(1+st)},{...o,w:o.w*(1-st)},{...o,a:o.a+st},{...o,a:o.a-st}]){if(q.w<.18||q.w>1.1||Math.abs(q.a)>.6)continue;const s=lnDot(lnLook(I,q,...LN_F),t.f);if(s>bs){bs=s;b=q;go=true}}}
  return {p:b,s:bs}}
// look everywhere: 11 sizes, 3 tilts, one step = an eighth of the card
function lnFind(I,t){const top=[],Hv=I.H/I.W;for(let w=.3;w<=.98;w*=1.125)for(const a of [-.17,0,.17])for(let y=w*.55;y<=Hv-w*.55;y+=w/8)for(let x=w*.42;x<=1-w*.42;x+=w/8){
    const s=lnDot(lnLook(I,{x,y,w,a},...LN_C),t.c);if(top.length<5||s>top[4].s){top.push({s,p:{x,y,w,a}});top.sort((q,r)=>r.s-q.s);top.length=Math.min(5,top.length)}}
  let best={s:-1,p:null};for(const c of top){const r=lnClimb(I,t,c.p,.06,3);if(r.s>best.s)best=r}return best}
// follow it: a wide, coarse look round the last place, then a fine one
function lnNear(I,t,p){let b=p,bs=-1;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const q={...p,x:p.x+i*p.w*.09,y:p.y+j*p.w*.09},s=lnDot(lnLook(I,q,...LN_C),t.c);if(s>bs){bs=s;b=q}}return lnClimb(I,t,b,.05,3)}
// the box on screen, as a place: used when the picture can't be found
function lnBox(){const v=$('#scanner video').getBoundingClientRect(),b=$('#scanner .sc-card').getBoundingClientRect();return {x:(b.left+b.width/2-v.left)/v.width,y:(b.top+b.height/2-v.top)/v.width,w:b.width/v.width,a:0}}

/* ---------- which print is it? words first, then the picture ---------- */
async function lnWhich(no,num,run,given){let L=given||await scanPrints(no);if(!L.length)return null;
  if(num){const q=parseQuery(num),N=L.filter(c=>String(c.number).replace(/^0+(?=\d)/,'').toLowerCase()===q.num.toLowerCase()&&(String(c.set?.printedTotal)===q.tot||String(c.set?.total)===q.tot));if(N.length)L=N}
  const S=L.map((c,i)=>({c,i,t:printScore(c,scanBag),n:null})).sort((a,b)=>b.t-a.t||a.i-b.i),pool=given?S.slice(0,110):S.filter(x=>x.t>=S[0].t-20).slice(0,24);
  await Promise.all(pool.map(async x=>{const im=await loadCors(x.c.images?.small);if(im)try{x.tpl=lnTplOf(im)}catch(e){}}));
  const v=$('#scanner video');if(run!==LN.run||!v)return null;const P=pool.filter(x=>x.tpl);let at=null;
  // find the card with the likeliest few pictures, then hold every picture against that same place
  const I=lnFrame(v,128);if(I)for(const x of P.slice(0,4)){const r=lnFind(I,x.tpl);if(!at||r.s>at.s)at=r;if(r.s>.75)break;await new Promise(r=>setTimeout(r));if(run!==LN.run)return null}
  if(I){const from=at&&at.s>.4?at.p:lnBox(),G=given?[from,lnBox()]:[from]; // a list of trainer cards has no likeliest picture, so the box itself is tried too
    if(given)P.forEach(x=>{x.c0=Math.max(...G.map(p=>lnDot(lnLook(I,p,...LN_C),x.tpl.c)))});const T=given?P.sort((a,b)=>b.c0-a.c0).slice(0,16):P;if(given)P.forEach(x=>{x.n=Math.min(.4,Math.max(0,x.c0))});
    for(const x of T)for(const p of G){const r=lnClimb(I,x.tpl,p,.04,2);if(!x.p||r.s>x.n){x.n=r.s;x.p=r.p}}}
  const f=x=>x.t+(x.n==null?.2:x.n)*60;S.sort((a,b)=>f(b)-f(a)||a.i-b.i);const a=S[0],b=S[1];
  // sure: the only one left, or clearly ahead of the next print. Reprints with the same picture stay a question
  const sure=!b||a.t>=100&&b.t<100||f(a)-f(b)>=8&&((a.n||0)>=.5||a.t>=30);
  return {L:S.map(x=>x.c),sure,close:Math.min(6,Math.max(2,S.filter(x=>f(x)>=f(a)-10).length)),a,I,fit:a.n||0,t:a.t}}

/* ---------- reading ---------- */
async function lensLoop(){const ov=$('#scanner');if(!ov||ov.hidden||!scanStream||scanMode!=='lens')return;const run=LN.run,again=(ms=250)=>{if(run===LN.run)scanTimer=setTimeout(lensLoop,ms)},v=ov.querySelector('video'),msg=$('#scMsg');
  if(LN.on||LN.busy){again(400);return}
  if(/number/.test(msg.textContent)&&!LN.votes.length)msg.textContent='Point at a card';
  lnReading(true);let r={};try{r=await readCard(v)}catch(e){}
  if(run!==LN.run||!ov.isConnected||ov.hidden)return;const {nm,hit}=r;
  if(typeof ocLens==='function'&&await ocLens(r,run)){again();return}if(run!==LN.run)return; // a trainer or energy card (other.js)
  if(hit){LN.nums.push(hit);LN.nums=LN.nums.slice(-3)}if(nm){LN.votes.push(nm.no);LN.votes=LN.votes.slice(-3);scanPrints(nm.no).catch(()=>{})}
  // no name, but the same corner number twice: ask the library which card has it. The picture has to agree
  const numb=!nm&&LN.nums.find(h=>LN.nums.filter(x=>x===h).length>=2);
  if(numb&&numb!==LN.dud){LN.busy=true;msg.textContent=`I can see ${numb}. Looking it up…`;let R=null;try{const q=parseQuery(numb),L=await tcg(`number:"${q.num}" set.printedTotal:${q.tot}`,3);if(L.length&&run===LN.run)R=await lnWhich(0,null,run,L)}catch(e){}
    if(run!==LN.run)return;LN.busy=false;LN.nums=[];if(R&&R.fit>=.45){R.L=[R.L[0]];R.sure=true;const no=R.L[0].nationalPokedexNumbers[0];if(LN.no&&LN.no!==no)lnAway();LN.votes=[];scanBag=null;lnLock(no,R)}else LN.dud=numb;again();return}
  if(!nm){if(!LN.card)msg.textContent='Point at a card';if(++LN.miss>6){scanBag=null;LN.votes=[];LN.nums=[];LN.miss=0}again();return}
  LN.miss=0;const sure=LN.votes.filter(n=>n===nm.no).length>=2||nm.d===0&&nm.len>=4;if(!sure){msg.textContent=`Is that ${byNo(nm.no).name}? Hold still…`;again(100);return}
  msg.textContent=`It's ${byNo(nm.no).name}! Finding the exact card…`;LN.busy=true;let R=null;if(LN.no&&LN.no!==nm.no)lnAway();
  try{R=await lnWhich(nm.no,LN.nums.find(h=>LN.nums.filter(x=>x===h).length>=2)||(nm.d===0?hit:null),run)}catch(e){if(run===LN.run){LN.busy=false;msg.textContent='The card library isn\'t answering. Trying again…';again(1500)}return}
  if(run!==LN.run)return;LN.busy=false;
  // the words said one Pokémon but no picture of it fits: read again before believing it
  if(!R||R.fit<.3&&R.t<30&&(LN.doubt=(LN.doubt||0)+1)<3){msg.textContent='Hold it a little stiller…';LN.votes=[];again(150);return}
  LN.doubt=0;LN.votes=[];LN.nums=[];scanBag=null;lnLock(nm.no,R);again(400)}
const _slLN=scanLoop;scanLoop=function(){return scanMode==='lens'?lensLoop():_slLN()};
function lnReading(on){$('#scanner .sc-card')?.classList.toggle('ln-read',on)}

/* ---------- holding on to the card ---------- */
function lnLock(no,R){const ov=$('#scanner'),v=ov.querySelector('video');lnReading(false);LN.off=R.a.tpl||null;
  let I=lnFrame(v,128),p=R.fit>=.4&&R.a.p?R.a.p:lnBox();
  if(I&&LN.off&&R.fit>=.4){let r=lnNear(I,LN.off,p);if(r.s<.4)r=lnFind(I,LN.off);if(r.s>=.4)p=r.p} // it may have moved while the pictures loaded
  LN.pose=p;LN.view={...lnBox()};LN.tpl=I?lnTpl(I,p):null;LN.on=!!LN.tpl?.f&&!!LN.tpl.c;LN.lost=0;LN.no=no;
  const same=LN.card&&LN.card.id===R.L[0].id;LN.list=R.sure?null:R.L.slice(0,R.close);ov.classList.toggle('ln-held',LN.on);ov.classList.add('ln-had');
  navigator.vibrate?.(30);scanHitFx();if(R.sure||same)lnShow(R.L[0],same);else lnAsk();lnTag();
  if(LN.on){cancelAnimationFrame(LN.raf);LN.t=performance.now();LN.raf=requestAnimationFrame(lnRide);lnFollow()}}
function lnFollow(){clearTimeout(LN.ft);if(!LN.on)return;const v=$('#scanner video');if(!v){lnDrop();return}const I=document.hidden?null:lnFrame(v,128);
  if(I){let r=lnNear(I,LN.tpl,LN.pose);
    // moved too far in one go: look everywhere, but not more than three times a second
    if(r.s<.62&&performance.now()-(LN.wide||0)>330){LN.wide=performance.now();const w=lnFind(I,LN.tpl);if(w.s>r.s)r=w}
    if(r.s>=.62){LN.pose=r.p;LN.lost=0}else if(!LN.lost)LN.lost=performance.now();else if(performance.now()-LN.lost>650){lnDrop();return}}
  LN.ft=setTimeout(lnFollow,70)}
function lnDrop(){LN.on=false;clearTimeout(LN.ft);cancelAnimationFrame(LN.raf);LN.miss=0;const ov=$('#scanner');if(!ov)return;ov.classList.remove('ln-held');ov.querySelector('.ln-tag')?.classList.remove('up');
  const m=$('#scMsg');if(m)m.textContent='Point at the next card'}
// the label and corners glide after the card: a critically damped chase, 60 ms behind it
function lnRide(now){if(!LN.on)return;const k=RM?1:1-Math.exp(-Math.min(100,now-LN.t)/60);LN.t=now;const o=LN.view,p=LN.pose;for(const z of ['x','y','w','a'])o[z]+=(p[z]-o[z])*k;lnPlace();LN.raf=requestAnimationFrame(lnRide)}
function lnPlace(){const ov=$('#scanner'),r=ov?.querySelector('.ln-ring'),t=ov?.querySelector('.ln-tag');if(!r)return;const V=LN.vw||(LN.vw=ov.clientWidth),o=LN.view,w=o.w*V,h=w*LN_R,x=o.x*V,y=o.y*V;
  r.style.width=w+'px';r.style.height=h+'px';r.style.transform=`translate(${x-w/2}px,${y-h/2}px) rotate(${o.a}rad)`;
  // the stem starts at the middle of the card's top edge. The label stays on screen and clear of the words at the top
  const ax=x+Math.sin(o.a)*h/2,ay=y-Math.cos(o.a)*h/2,tw=LN.tw||200,th=LN.th||76,lx=Math.max(12,Math.min(V-tw-12,ax-tw/2)),ly=Math.max(LN.min||104,ay-26-th);
  t.style.transform=`translate(${lx}px,${ly}px)`;t.style.setProperty('--sx',Math.max(14,Math.min(tw-14,ax-lx))+'px');t.style.setProperty('--sh',Math.max(0,ay+8-ly-th)+'px')}

/* ---------- what it says ---------- */
function lnTag(){const t=$('#scanner .ln-tag');if(!t)return;const c=LN.list?null:LN.card,p=byNo(LN.no),L=c&&rlOf(c);t.style.setProperty('--rc',L?L.c:'#7fe9ff');
  t.querySelector('.ln-in').innerHTML=`${c?`<img src="${esc(c.images.small)}" alt="">`:''}<span><b>${esc(c?c.name:p?.name||LN.nm)}</b><small>${c?`<i>${L.s}</i> ${esc(c.rarity||'Promo')}`:'Which one is it?'}</small></span>`;
  LN.tw=t.offsetWidth;LN.th=t.offsetHeight;t.classList.remove('up');if(LN.on){lnPlace();void t.offsetWidth;t.classList.add('up')}}
const lnXP=(c,isNew)=>{const t=tierOf(c.rarity);return (isNew?100:20)+(t==='r'?150:t==='u'?400:0)};
// what this card means for his own collection
function lnSay(c){if(ocIs(c))return ocSay(c);const no=c.nationalPokedexNumbers[0],p=byNo(no),n=(own[no]||[]).filter(x=>x.id===c.id).length;
  if(n)return {k:'got',t:'Got it',s:n>1?`You have ${n} of this exact card`:'You have this exact card already'};
  if(!has(no))return wish[no]?{k:'wish',t:'Wish list!',s:`You've been looking for ${p.name}`}:{k:'new',t:'New!',s:`${p.name} isn't in your Pokédex yet`};
  return {k:'more',t:'New card',s:`You have ${p.name}, but not this card`}}
// where it lives in his real binder, using the binder's own page maths and settings. One pocket per Pokémon, so another
// print shares the pocket. Any other kind of card: say what goes here and nothing else has to change
function lnBinder(c){const no=c.nationalPokedexNumbers?.[0];if(!no&&typeof ocBind==='function')return ocBind(c);if(!no||typeof bWhere!=='function')return '';bLayout();const w=bWhere(no),many=bBinders()>1;
  return `<button class="ln-bind" data-ln="binder" style="--bc:${bnCol(w.b)}"><span class="ln-pg" style="--n:${w.cols}" aria-hidden="true">${Array.from({length:BD.pockets},(_,i)=>`<i${i===w.slot-1?' class="on"':''}></i>`).join('')}</span><span><b>${many?`Binder ${w.b}`:'My binder'} · Page ${w.p} · Pocket ${w.slot}</b><small>${has(no)?`Same pocket as your other ${esc(byNo(no).name)}`:`${bSide(w.p)==='left'?'Left':'Right'}-hand page, ${bSpot(w)}`}</small></span><span class="chev" aria-hidden="true">›</span></button>`}
// how the last week compares with the last month: real Cardmarket figures, never a guess
function lnMove(id){const P=PRICES[id];if(!priceReal(id)||typeof P.ch!=='number')return '';const n=Math.round(Math.abs(P.ch)*100);
  return n<3?'<span class="ln-mv">→ Steady this month</span>':`<span class="ln-mv ${P.ch>0?'hi':'lo'}">${P.ch>0?'↗':'↘'} ${n}% ${P.ch>0?'above':'below'} its monthly average</span>`}
async function lnShow(c,same){LN.card=c;LN.list=null;const pn=$('#scanner .ln-panel'),no=c.nationalPokedexNumbers[0],y=lnSay(c),L=rlOf(c),xp=lnXP(c,!has(no));if(!pn)return;const oc=ocIs(c);$('#scMsg').textContent=oc?'Trainer and energy cards have their own binder':'Tap Catch it if this card is yours';
  if(same&&pn.dataset.id===c.id&&!pn.hidden)return;pn.dataset.id=c.id;pn.style.setProperty('--rc',L.c);
  pn.innerHTML=`<div class="ln-top"><img src="${esc(c.images.small)}" alt=""><div class="ln-tx"><small>${esc(c.set?.name||'')} · ${esc(c.number)}/${esc(c.set?.printedTotal||'')}</small><div class="ln-val" aria-live="polite">Checking the value…</div><div class="ln-mvs"></div></div><button class="ln-not" data-ln="not">Not this<br>card?</button></div>
    <div class="ln-say ${y.k}"><b>${y.t}</b><span>${esc(y.s)}${oc?'':`<small>+${xp} XP if you catch it</small>`}</span></div>
    ${lnBinder(c)}
    <div class="ln-btns"><button class="ghost" data-ln="wish"${oc||has(no)?' hidden':''}>${wish[no]?'★ On wish list':'☆ Wish list'}</button><button class="ghost" data-ln="grade" hidden>Condition</button><button class="cta" data-ln="catch">${oc?'Put in my binder':'Catch it'}</button></div>`;
  lnRise(pn);await priceCards([c.id]).catch(()=>{});if(LN.card!==c||!pn.isConnected||pn.dataset.id!==c.id)return;
  let {g,est}=cardGBP(c.id);if(g==null){g=estOf(c.rarity,c.set?.id);est=true}
  const val=pn.querySelector('.ln-val');if(!val)return;if(g==null){val.textContent='No price yet';return}
  const n=coinsOf(g),money=showGBP();val.innerHTML=`${money?'<em>about</em> <b></b>':''}<i aria-label="Value ${n} of 5">${'🪙'.repeat(n)}</i>${est?'<em>estimate</em>':''}`;
  if(money){pn.querySelector('.ln-mvs').innerHTML=lnMove(c.id);const b=val.querySelector('b'),d=700;play(d,t=>{b.textContent=fmtGBP(Math.max(.01,Math.round(g*GLIDE(Math.min(1,t/d))*100)/100))}).then(()=>{b.textContent=fmtGBP(g)})}
  if(g>=20&&!oc)pn.querySelector('[data-ln=grade]').hidden=false;if(g>=10){pn.classList.add('ln-rich');sfx?.('bingo')}else pn.classList.remove('ln-rich');
  LN.seen.set(c.id,g);lnTally()}
function lnAsk(){const pn=$('#scanner .ln-panel');if(!pn)return;LN.card=null;pn.dataset.id='';pn.classList.remove('ln-rich');pn.style.removeProperty('--rc');$('#scMsg').textContent='So close! Tap the one that matches';
  pn.innerHTML=`<div class="ln-q">Which ${esc(byNo(LN.no)?.name||LN.nm)} is it?</div><div class="ln-pick">${LN.list.map((c,i)=>`<button data-lk="${i}" aria-label="${esc(c.name)}, ${esc(c.set?.name)} ${esc(c.number)}"><img src="${esc(c.images.small)}" alt=""><small>${esc(c.set?.name)}</small></button>`).join('')}</div>`;lnRise(pn)}
// a different card is in view: the last one's panel leaves, so he can't catch the wrong one
function lnAway(){const pn=$('#scanner .ln-panel');LN.card=null;if(!pn||pn.hidden)return;pn.dataset.id='';const a=pn.animate([{transform:'none'},{transform:'translateY(110%)'}],{duration:RM?1:220,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'});a.onfinish=()=>{if(!pn.dataset.id&&!LN.list)pn.hidden=true;a.cancel()}}
function lnRise(pn){pn.hidden=false;pn.classList.remove('rise');void pn.offsetWidth;pn.classList.add('rise')}
function lnTally(){const e=$('#scanner .ln-tally');if(!e||LN.seen.size<2)return;const s=[...LN.seen.values()].reduce((a,b)=>a+b,0);e.hidden=false;e.innerHTML=`<b>${LN.seen.size}</b> cards seen${showGBP()?` · about <b>${fmtGBP(Math.round(s*100)/100)}</b>`:''}`;e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}

/* ---------- his taps ---------- */
async function lnTap(e){const k=e.target.closest('[data-lk]');if(k){const c=LN.list?.[+k.dataset.lk];if(c){sfx?.('tap');lnShow(c);lnTag()}return}
  const b=e.target.closest('[data-ln]'),c=LN.card;if(!b||!c)return;if(ocIs(c)){ocLnTap(b.dataset.ln,c);return}const no=c.nationalPokedexNumbers[0];
  if(b.dataset.ln==='wish'){if(wish[no])delete wish[no];else wish[no]=1;save();b.textContent=wish[no]?'★ On wish list':'☆ Wish list';return}
  if(b.dataset.ln==='not'){const L=(await scanPrints(no).catch(()=>[])).filter(x=>x.id!==c.id);if(!L.length){toast('That is the only one I know');return}LN.seen.delete(c.id);LN.no=no;LN.list=L.slice(0,24);lnAsk();lnTag();return}
  if(b.dataset.ln==='binder'){closeScanner();await wait(260);openBinder(no);return}
  if(b.dataset.ln==='grade'){closeScanner();await wait(260);openGrade(toEntry(c));return}
  if(b.dataset.ln==='catch'){const snap=LN.on?lnShoot():null;closeScanner();for(let i=0;i<25&&($('#scanner')&&!$('#scanner').hidden||busy);i++)await wait(60);
    // his other prints wait on the page underneath, for "No, show me others"
    const L=await scanPrints(no).catch(()=>[]);found=[c,...L.filter(x=>x.id!==c.id)];$('#search').value=byNo(no).name;$('#resTitle').hidden=false;$('#resTitle').textContent=`${byNo(no).name} cards · tap yours`;$('#results').innerHTML=`<div class="picks">${found.map(cardTile).join('')}</div>${manualHTML(no)}`;
    catchCard($('#results .pick'),toEntry(c),snap||undefined)}}
// the real card, cut out of the camera picture where it is now: it is what flies up when he catches it
function lnShoot(){const v=$('#scanner video'),r=v.getBoundingClientRect(),s=Math.max(r.width/v.videoWidth,r.height/v.videoHeight),o=LN.view,w=o.w*r.width,h=w*LN_R,x=o.x*r.width,y=o.y*r.width,cv=document.createElement('canvas');cv.width=Math.round(w*2);cv.height=Math.round(h*2);
  const g=cv.getContext('2d');g.scale(2,2);g.translate(w/2,h/2);g.rotate(-o.a);g.translate(-x,-y);g.drawImage(v,(r.width-v.videoWidth*s)/2,(r.height-v.videoHeight*s)/2,v.videoWidth*s,v.videoHeight*s);
  return {cv,r:{left:x-w/2,top:y-h/2,width:w,height:h},t:Date.now()}}

/* ---------- opening and closing ---------- */
async function openLens(){scanMode='lens';pileOn=false;Object.assign(LN,{run:LN.run+1,on:false,busy:false,card:null,list:null,votes:[],nums:[],miss:0,doubt:0,dud:'',vw:0,wide:0});LN.seen.clear();
  const p=openScanner();await wait(60);const ov=$('#scanner');if(!ov)return p;ov.classList.add('cardlens');
  ov.querySelector('.sc-tip').textContent='Point at any card in good light. It isn\'t added until you say so.';
  if(!ov.querySelector('.ln-tag')){ov.insertAdjacentHTML('beforeend','<div class="ln-ring" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="ln-tag"><div class="ln-in"></div></div><div class="ln-tally" hidden></div><div class="ln-panel" hidden></div>');
    ov.querySelector('.sc-card').insertAdjacentHTML('beforeend','<i class="ln-line"></i>');ov.querySelector('.ln-panel').addEventListener('click',lnTap)}
  LN.min=$('#scMsg').getBoundingClientRect().top+92;return p} // below the message and the count
// the camera stops the moment he leaves: keep its last picture up while the page closes, instead of a black screen
function lnFreeze(){const ov=$('#scanner'),v=ov?.querySelector('video');if(!v?.videoWidth)return;ov.classList.remove('ln-held');ov.querySelector('.ln-tag')?.classList.remove('up');
  const r=v.getBoundingClientRect(),s=Math.max(r.width/v.videoWidth,r.height/v.videoHeight),cv=document.createElement('canvas');cv.className='ln-still';cv.width=r.width;cv.height=r.height;cv.getContext('2d').drawImage(v,(r.width-v.videoWidth*s)/2,(r.height-v.videoHeight*s)/2,v.videoWidth*s,v.videoHeight*s);v.after(cv)}
const _csLN=closeScanner;closeScanner=async function(){const was=scanMode==='lens';if(was){LN.run++;LN.on=false;LN.busy=false;clearTimeout(LN.ft);cancelAnimationFrame(LN.raf);LN.pose=LN.tpl=LN.off=null;lnFreeze()}const r=await _csLN();if(was)scanMode='add';return r};
(function(){const sb=$('#scanBtn');if(!sb||!navigator.mediaDevices?.getUserMedia)return;const b=document.createElement('button');b.id='lensBtn';b.className='ln-door';
  b.innerHTML='<i aria-hidden="true"><em></em></i><span><b>Card Lens</b><small>See what a card is and what it’s worth before you add it</small></span><span class="chev" aria-hidden="true">›</span>';
  b.addEventListener('click',openLens);sb.insertAdjacentElement('afterend',b)})();
