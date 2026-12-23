/* recap.js: "My Christmas Day", a page of every card he pulled on 25 December, and one picture of it to share.
   JOURNEY (MeFit: one object, no fades): the present on the snow squashes → its lid springs off onto the snow → the day's
     best card rises out of the box to the middle → the numbers count up → the rest of the day's cards are below.
   WHERE THE CARDS COME FROM: nothing new is recorded. Every card already keeps the moment it was added (c.date), so a pull
     belongs to Christmas Day if that moment was 25 December on his own clock. Two real-life slips can be put right on the
     "Fix the list" page: a card scanned a day or two late, and an old card that happened to be added that day.
     Only those corrections are saved, in prof.xmas[year].day = {card key: 1 in / 0 out}.
   PRIVACY: the picture is made on the phone and goes nowhere until he shares it. It never shows prices.
   BATTERY: the opening runs once and ends; there are no loops. Loads after xmas.js. Names start xr, classes xr-. */
const XR_FROM=2026,XR_LATE=7; // first Christmas in the app; days after the 25th that a late card can still be ticked in
const xrStart=y=>new Date(y,11,25);
const xrKey=c=>`${c.id}~${c.copy||0}~${c.date||''}`;
const xrOnDay=(c,y)=>{const d=new Date(c.date||NaN);return d.getFullYear()===y&&d.getMonth()===11&&d.getDate()===25};
// a card that counts for two Pokémon is saved under both: only its first number is used. Swapped cards weren't pulled
function xrAll(){const L=[];for(const n in own)own[n].forEach(c=>{if(c.no===undefined||c.no==+n)L.push({...c,no:+n})});return L}
const xrIn=(c,y,fix)=>{const f=fix[xrKey(c)];return f===undefined?xrOnDay(c,y)&&!c.traded:!!f};
const xrPulls=y=>{const fix=XM(y).day||{};return xrAll().filter(c=>xrIn(c,y,fix)).sort((a,b)=>(a.date||'').localeCompare(b.date||''))};
const xrGBP=c=>gOf(c.id,c)??estOf(c.rarity,c.setId)??0;
// best pull: the rarest, then the most valuable (Christmas TV mode uses the same rule)
const xrBest=L=>L.slice().sort((a,b)=>rlOf(b).n-rlOf(a).n||xrGBP(b)-xrGBP(a))[0];
function xrData(y){const L=xrPulls(y),keys=new Set(L.map(xrKey)),first={};L.forEach(c=>{first[c.no]=first[c.no]||c.date||''});
  // new = he had no other card of that Pokémon before the first one from today
  const fresh=Object.keys(first).filter(n=>!own[n].some(c=>!keys.has(xrKey({...c,no:+n}))&&(c.date||'')<first[n])).map(Number);
  const G=new Map();L.forEach(c=>{const g=G.get(c.id);if(g)g.n++;else G.set(c.id,{c,n:1})}); // the same card twice is shown once, with ×2
  const pk=[...packs,...(pack&&pack.cards.length?[pack]:[])].filter(p=>xrOnDay(p,y)).length;
  return {y,L,best:xrBest(L),fresh,groups:[...G.values()],packs:pk,sum:L.reduce((s,c)=>s+xrGBP(c),0)}}
const xrYears=()=>{const Y=[];for(let y=new Date().getFullYear();y>=XR_FROM;y--)if(new Date()>=xrStart(y)&&xrPulls(y).length)Y.push(y);return Y};
const xrWho=()=>{const n=(prof.name||'').trim();return n&&n!=='Trainer'?n+(/s$/i.test(n)?"'":"'s"):'My'};
const xrToday=y=>{const d=new Date();return d>=xrStart(y)&&d<new Date(y,11,26)};

/* ---------- the present: a box and a lid that comes off (drawn here, not a Pokémon design) ---------- */
const xrBox='<svg viewBox="0 0 160 110" aria-hidden="true"><path d="M10 4H150V98Q150 108 140 108H20Q10 108 10 98Z" fill="#e0263c"/><path d="M96 4H150V98Q150 108 140 108H96Z" fill="#0002"/><g fill="#fff" opacity=".2"><circle cx="34" cy="38" r="6"/><circle cx="48" cy="76" r="6"/><circle cx="126" cy="38" r="6"/><circle cx="112" cy="76" r="6"/></g><path d="M66 4H94V108H66Z" fill="#ffe27a"/><path d="M84 4H94V108H84Z" fill="#e9a800"/><path d="M10 4H150V14H10Z" fill="#0003"/></svg>';
const xrLid='<svg viewBox="0 0 176 84" aria-hidden="true"><path d="M88 44C58 44 34 30 44 14S84 16 88 44C92 16 122 0 132 14S118 44 88 44Z" fill="none" stroke="#ffe27a" stroke-width="11" stroke-linejoin="round"/><path d="M88 44C92 16 122 0 132 14S118 44 88 44Z" fill="none" stroke="#e9a800" stroke-width="11" stroke-linejoin="round"/><rect x="2" y="44" width="172" height="36" rx="8" fill="#f04457"/><path d="M2 68H174V72Q174 80 166 80H10Q2 80 2 72Z" fill="#a9142a"/><path d="M73 44H103V80H73Z" fill="#ffe27a"/><path d="M92 44H103V80H92Z" fill="#e9a800"/></svg>';
const xrImg=(c,big)=>{const s=c.photo||(big&&c.imgL)||c.img;return s?`<img src="${c.photo||esc(s)}" ${big&&c.imgL&&c.img&&!c.photo?`onerror="this.onerror=null;this.src='${esc(c.img)}'"`:''} alt="${esc(c.name)}">`:`<img class="partart" src="${ART(c.no)}" alt="${esc(c.name)}">`};

/* ---------- the page ---------- */
let xrSeen='',xrShown=0;
async function openRecap(y){y=+y||xrYears()[0];if(!y){toast('Cards you add on Christmas Day will show up here!');return}
  await Promise.race([waitPrices(xrPulls(y).map(c=>c.id)),wait(1500)]);xrShown=y;xrSeen='';openSheet('My Christmas Day',b=>xrPage(b,y))}
function xrPage(body,y){const D=xrData(y),B=D.best,live=xrToday(y),others=xrYears().filter(v=>v!==y);
  if(!B){body.innerHTML='<p class="hint">No cards in this Christmas Day yet.</p><button class="ghost xr-fix">Pick the cards</button>';body.querySelector('.xr-fix').onclick=()=>xrFix(y);return}
  const p=byNo(B.no),l=rlOf(B),st=[[D.L.length,D.L.length===1?'card':'cards'],[D.fresh.length,'new Pokémon'],...(D.packs?[[D.packs,D.packs===1?'pack':'packs']]:[])];
  body.innerHTML=`<div class="xr-hero" style="--rc:${l.c}"><div class="xr-sky" aria-hidden="true"></div>
    <div class="xr-head"><div class="mask"><span>${esc(xrWho())} Christmas Day</span></div><small>25 December ${y}${live?', so far':''}</small></div>
    <span class="xr-hill" aria-hidden="true"></span><span class="xr-lid">${xrLid}</span>
    <button class="xr-best opencard" data-no="${B.no}" aria-label="Best pull: ${esc(B.name)}">${xrImg(B,1)}${rlFoil(B)}</button><span class="xr-box">${xrBox}</span></div>
   <div class="xr-cap"><small>Best pull of the day</small><b>${esc(B.name||p.name)}</b>${B.rarity?rlChip(B.rarity):''}</div>
   <div class="xr-stats">${st.map(([v,t])=>`<span><b data-n="${v}">${v}</b>${t}</span>`).join('')}</div>
   <button class="cta xr-share"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg><span>Share my Christmas Day</span></button>
   <p class="hint xr-c">Makes one picture with every card on it.</p>
   <h3 class="tp-h">Every card${showGBP()&&D.sum>=.01?`<small>worth about ${fmtGBP(D.sum)}</small>`:''}</h3>
   <div class="cgrid">${D.groups.map(({c,n})=>`<button class="cthumb opencard" data-no="${c.no}">${xrImg(c)}${n>1?`<em class="xr-n">×${n}</em>`:''}${D.fresh.includes(c.no)?'<em class="xr-new">New</em>':''}<span>${esc(c.name)}</span></button>`).join('')}</div>
   <button class="ghost xr-fix">Fix the list</button>
   ${others.map(v=>`<button class="ghost xr-yr" data-y="${v}">See Christmas Day ${v}</button>`).join('')}`;
  body.querySelector('.xr-fix').onclick=()=>xrFix(y);body.querySelector('.xr-share').onclick=e=>xrShare(y,e.currentTarget);
  body.querySelectorAll('.xr-yr').forEach(b=>b.onclick=()=>openRecap(b.dataset.y));
  const once=xrSeen!==y+B.id;xrSeen=y+B.id;xrOpen(body,once);
  xrReady(D)} // start on the picture now, so sharing is instant when he taps
// one function of time (ms). The card starts inside the box (SCALE0 of its size) and ends in the middle of the sky
const XR_T0=360,XR_END=1500,XR_S0=.36; // 246 px × .36 = 89 px: just hidden by the 93 px box
function xrFrame(h,t){const lid=h.querySelector('.xr-lid'),box=h.querySelector('.xr-box'),cd=h.querySelector('.xr-best'),s=Math.max(0,t-XR_T0)/1000,u=clamp01(t/XR_T0);
  const sq=.08*Math.sin(Math.PI*u)**2;box.style.transform=`scale(${1+sq},${1-sq})`; // anticipation: 8% squash, no speed at either end
  const q=springX(s,.6,.12),e=clamp01(q),W=h.clientWidth,a={x:0,y:0},b={x:W*.3,y:66},pt=arcPoint(a,b,q,-.9); // the lid goes up and over, and lands beside the box
  lid.style.transform=`translate(${pt.x}px,${pt.y+(q<=0?sq*92:0)}px) rotate(${24*q}deg) scale(${lerp(1,.72,e)})`;
  const r=springX(Math.max(0,s-.066),.7,.1);cd.style.transform=`translateY(${lerp(+h.dataset.dy,0,r)}px) scale(${lerp(XR_S0,1,r)})`}
async function xrOpen(body,once){const h=body.querySelector('.xr-hero'),cd=h.querySelector('.xr-best'),bx=h.querySelector('.xr-box');
  await new Promise(requestAnimationFrame);if(!h.isConnected)return; // the page is built while still hidden: measure it once it is on screen, before it is painted
  h.dataset.dy=bx.offsetTop+bx.offsetHeight*.5-(cd.offsetTop+cd.offsetHeight/2); // from the middle of the card to the middle of the box
  if(RM||!once){xrFrame(h,1e5);return}
  const im=cd.querySelector('img');xrFrame(h,0);await Promise.race([im.decode?.().catch(()=>{}),wait(2500)]);await wait(420);if(!h.isConnected)return;
  let hit=false;body.querySelectorAll('[data-n]').forEach(b=>{b.textContent='0'});
  await play(XR_END,t=>{xrFrame(h,t);if(!hit&&t>=XR_T0){hit=true;sfx?.('level');buzz([20,30,40]);const L=rlOf(xrBest(xrPulls(xrShown)));fxPop(h,h.clientWidth/2,bx.offsetTop,[L.c,'#ffffff','#ffe27a','#e0263c'],44,.8);
    body.querySelectorAll('[data-n]').forEach(b=>countUp(b,+b.dataset.n,v=>String(Math.round(v))))}});
  xrFrame(h,1e5);rlSweep(cd)}

/* ---------- fix the list: cards from Christmas Day and the week after, each one in or out ---------- */
function xrFix(y){openSheet('Fix the list',body=>{const end=new Date(y,11,26+XR_LATE),fix=XM(y).day||{};
  const L=xrAll().filter(c=>{const d=new Date(c.date||NaN);return d>=xrStart(y)&&d<end||xrKey(c) in fix}).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  body.innerHTML=`<p class="sub">Tick every card you got on Christmas Day. Cards you scanned a few days later can go in too.</p>${L.length?`<div class="cgrid">${L.map((c,i)=>{const on=xrIn(c,y,fix);
    return `<button class="cthumb pickme ${on?'on':''}" data-i="${i}" aria-pressed="${on}">${xrImg(c)}<i class="xr-tick" aria-hidden="true">✓</i><span>${esc(c.name)}</span><small>${new Date(c.date).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</small></button>`}).join('')}</div>`:'<p class="hint">No cards added since Christmas Day.</p>'}`;
  body.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const c=L[+b.dataset.i],on=!b.classList.contains('on'),k=xrKey(c);
    xmSet(s=>{s.day={...s.day};if(on===(xrOnDay(c,y)&&!c.traded))delete s.day[k];else s.day[k]=on?1:0},y); // only a change from the date is worth saving
    b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);sfx?.('tap');buzz(8);xrDoor()}})}

/* ---------- the picture to share: 1080 px wide, as tall as the day needs ---------- */
const xrSrc=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/viewBox="0 0 (\S+) (\S+)"/,(m,w,h)=>`${m} width="${w*4}" height="${h*4}"`));
const xrLoad=src=>new Promise(res=>{const im=new Image(),to=setTimeout(()=>res(null),9000),end=v=>{clearTimeout(to);res(v)};im.onload=()=>end(im);im.onerror=()=>end(null);im.src=src});
// the card library answers "not found" with a picture of a card back, so the answer is checked before it is drawn.
// ?sig=1 (as in scan2.js): the copy already saved for showing on a page can't be drawn into a picture, so this asks for one that can
async function xrPic(...L){for(const u of L.filter(Boolean)){try{const c=new AbortController(),to=setTimeout(()=>c.abort(),9000),r=await fetch(/^http/.test(u)?u+'?sig=1':u,{signal:c.signal});if(!r.ok){clearTimeout(to);continue}const b=await r.blob();clearTimeout(to);
  const o=URL.createObjectURL(b),im=await xrLoad(o);URL.revokeObjectURL(o);if(im)return im}catch(e){}}return null}
async function xrPoster(D){const W=1080,M=60,GAP=16,N=D.groups.length,B=D.best,F='"Inter Tight",system-ui,sans-serif';
  try{await Promise.all(['700 90px "Inter Tight"','600 40px "Inter Tight"'].map(f=>document.fonts.load(f)))}catch(e){}
  const cols=N<=4?Math.max(N,3):N<=10?5:N<=24?6:N<=42?7:9,cw=Math.min(250,(W-2*M-GAP*(cols-1))/cols),ch=cw*88/63,rows=Math.ceil(N/cols),BW=430,BH=BW*88/63,by=300,capY=by+BH,sy=capY+196,gy=sy+220,GR=330;
  const H=Math.max(1350,Math.round(gy+rows*(ch+GAP)+GR)),cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const [best,tree,box,lid,...pics]=await Promise.all([xrPic(B.photo||B.imgL,B.img),xrLoad(xrSrc(xmTree().split('</svg>')[0]+'</svg>')),xrLoad(xrSrc(xrBox)),xrLoad(xrSrc(xrLid)),...D.groups.map(({c})=>xrPic(c.photo||c.img,c.imgL))]);
  const art=n=>xrPic(ART(n)),fit=(s,size,w,max)=>{do{g.font=`${w} ${size}px ${F}`;size-=2}while(g.measureText(s).width>max&&size>24)};
  // sky, snow and a string of lights
  const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#0a1c3f');sky.addColorStop(.6,'#16407a');sky.addColorStop(1,'#3b74ad');g.fillStyle=sky;g.fillRect(0,0,W,H);
  let s=D.y;const rnd=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<20;i++)rnd();g.fillStyle='#ffffff';for(let i=0;i<H/9;i++){g.globalAlpha=.25+rnd()*.5;g.beginPath();g.arc(rnd()*W,rnd()*H,1.5+rnd()*4,0,TAU);g.fill()}g.globalAlpha=1;
  const lx=i=>i*W/3,sag=70;g.strokeStyle='#06122b';g.lineWidth=5;g.beginPath();g.moveTo(0,8);for(let i=0;i<3;i++)g.quadraticCurveTo(lx(i)+W/6,8+2*sag,lx(i+1),8);g.stroke();
  for(let i=0;i<3;i++)for(let k=0;k<6;k++){const u=(k+.5)/6,x=lx(i)+u*W/3,y=8+4*sag*u*(1-u),c=xmCol[(i*6+k)%4],r=g.createRadialGradient(x,y+14,2,x,y+14,40);r.addColorStop(0,c+'99');r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(x-40,y-26,80,80);g.fillStyle='#06122b';g.fillRect(x-6,y-2,12,10);g.fillStyle=c;g.beginPath();g.ellipse(x,y+18,10,14,0,0,TAU);g.fill()}
  const L=rlOf(B),gl=g.createRadialGradient(W/2,by+BH/2,BW*.3,W/2,by+BH/2,BH*.86);gl.addColorStop(0,L.c+'b0');gl.addColorStop(1,L.c+'00');g.fillStyle=gl;g.fillRect(0,by-200,W,BH+400);
  g.textAlign='center';g.fillStyle='#ffffff';const T1=`${xrWho()} Christmas Day`;fit(T1,96,700,W-2*M);g.fillText(T1,W/2,196);g.fillStyle='#ffe27a';g.font=`600 40px ${F}`;g.fillText(`25 December ${D.y}`,W/2,254);
  const card=(im,no,x,y,w,h)=>{const R=w*.045;g.save();g.shadowColor='#0009';g.shadowBlur=w*.08;g.shadowOffsetY=w*.03;g.fillStyle='#16294a';g.beginPath();g.roundRect(x,y,w,h,R);g.fill();g.restore();g.save();g.beginPath();g.roundRect(x,y,w,h,R);g.clip();
    if(im){const k=Math.max(w/im.width,h/im.height);g.drawImage(im,x+(w-im.width*k)/2,y+(h-im.height*k)/2,im.width*k,im.height*k)}g.restore()};
  // a card with no picture shows the Pokémon and its name instead
  const plain=async(c,x,y,w,h)=>{const a=await art(c.no);card(null,c.no,x,y,w,h);if(a)g.drawImage(a,x+w*.09,y+h*.16,w*.82,w*.82);g.fillStyle='#fff';fit(c.name,Math.round(w*.13),600,w*.88);g.fillText(c.name,x+w/2,y+h*.9)};
  if(best)card(best,B.no,(W-BW)/2,by,BW,BH);else await plain(B,(W-BW)/2,by,BW,BH);
  g.fillStyle='#ffe27a';g.font=`600 36px ${F}`;g.fillText('Best pull of the day',W/2,capY+66);g.fillStyle='#fff';fit(B.name,66,700,W-2*M);g.fillText(B.name,W/2,capY+134);
  const st=[[D.L.length,D.L.length===1?'card':'cards'],[D.fresh.length,'new Pokémon'],...(D.packs?[[D.packs,D.packs===1?'pack':'packs']]:[])],pw=290,pg=24,x0=(W-st.length*pw-(st.length-1)*pg)/2;
  st.forEach(([v,t],i)=>{const x=x0+i*(pw+pg);g.fillStyle='#ffffff24';g.beginPath();g.roundRect(x,sy,pw,156,34);g.fill();g.fillStyle='#fff';g.font=`700 80px ${F}`;g.fillText(v,x+pw/2,sy+86);g.font=`600 32px ${F}`;g.fillText(t,x+pw/2,sy+130)});
  for(let i=0;i<N;i++){const {c,n}=D.groups[i],r=Math.floor(i/cols),inRow=Math.min(cols,N-r*cols),x=(W-inRow*cw-(inRow-1)*GAP)/2+(i%cols)*(cw+GAP),y=gy+r*(ch+GAP);
    if(pics[i])card(pics[i],c.no,x,y,cw,ch);else await plain(c,x,y,cw,ch);
    if(n>1){const q=Math.max(17,cw*.15);g.fillStyle='#e0263c';g.beginPath();g.arc(x+cw-q*.7,y+q*.7,q,0,TAU);g.fill();g.fillStyle='#fff';g.font=`700 ${Math.round(q*.95)}px ${F}`;g.fillText('×'+n,x+cw-q*.7,y+q*1.03)}}
  // snowy ground with his tree and the opened present
  const hy=H-150;g.fillStyle='#c4dbf2';g.beginPath();g.moveTo(0,hy+10);g.quadraticCurveTo(W*.3,hy-60,W*.62,hy+14);g.quadraticCurveTo(W*.84,hy+50,W,hy-14);g.lineTo(W,H);g.lineTo(0,H);g.fill();
  if(tree)g.drawImage(tree,70,H-346,212,300);if(lid){g.save();g.translate(W-116,H-84);g.rotate(.42);g.drawImage(lid,-76,-36,152,73);g.restore()}if(box)g.drawImage(box,W-350,H-186,176,121);
  g.fillStyle='#f2f7ff';g.beginPath();g.moveTo(0,H-62);g.quadraticCurveTo(W*.36,H-104,W*.7,H-60);g.quadraticCurveTo(W*.88,H-40,W,H-70);g.lineTo(W,H);g.lineTo(0,H);g.fill();
  g.fillStyle='#16407a';g.font=`600 32px ${F}`;g.fillText('Merry Christmas!',W/2,H-24);
  return new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(Error('no picture')),'image/jpeg',.92))}
// the finished picture is kept until the list changes
const XRP={key:'',p:null};
function xrReady(D){const key=[D.y,xrWho(),D.packs,D.best.id,D.fresh.length,...D.L.map(xrKey)].join('|');if(XRP.key!==key||!XRP.p){XRP.key=key;const p=XRP.p=xrPoster(D);p.catch(()=>{if(XRP.p===p)XRP.p=null})}return XRP.p}
async function xrShare(y,btn){if(btn.disabled)return;const tx=btn.querySelector('span'),was=tx.textContent;sfx?.('tap');btn.disabled=true;const slow=setTimeout(()=>{tx.textContent='Making your picture…'},150);
  let blob=null;try{blob=await xrReady(xrData(y))}catch(e){console.error(e)}clearTimeout(slow);tx.textContent=was;btn.disabled=false;
  if(!blob){toast('Could not make the picture. Check the internet and try again');return}
  const file=new File([blob],`christmas-day-${y}.jpg`,{type:'image/jpeg'}),can=navigator.canShare&&navigator.canShare({files:[file]});
  const send=async()=>{try{await navigator.share({files:[file]});return true}catch(e){return !!e&&e.name==='AbortError'}}; // closing the share menu is not a failure
  if(can&&await send())return;
  // no share menu here, or the phone wants a fresh tap because the picture took a while
  const url=URL.createObjectURL(blob);openSheet('My picture',b=>{b.innerHTML=`<img class="rw-shot" src="${url}" alt="Every card from Christmas Day ${y}">${can?'<button class="cta">Share picture</button>':''}<a class="${can?'ghost':'cta'}" href="${url}" download="${file.name}">Save picture</a>`;
    b.querySelector('button.cta')?.addEventListener('click',send)})}

/* ---------- ways in: Home while Christmas is on, the Christmas page, and a tile on the Trainer page that stays ---------- */
const xrLine=(y,D=xrData(y))=>`${xmPl(D.L.length,'card')}${xrToday(y)?' so far':''}${D.fresh.length?`, ${D.fresh.length} new Pokémon`:''}`;
function xrDoor(){let d=$('#xrDoor');const y=xmYear(),D=DEX.length&&xmOn()&&new Date()>=xrStart(y)?xrData(y):null;if(!D||!D.best){d?.remove();return}
  if(!d){d=document.createElement('button');d.id='xrDoor';d.className='xm-door xr-door';d.dataset.fn='openRecap';$('#v-home .trainer').after(d)}
  const k=D.best.id+xrLine(y,D);if(d._k===k)return;d._k=k;
  d.innerHTML=`<span class="xr-dp" aria-hidden="true">${xrImg(D.best)}</span><span class="xm-dt"><b>My Christmas Day</b><small>${xrLine(y,D)}</small></span><span class="chev" aria-hidden="true">›</span>`}
// used by openXmas (xmas.js)
const xrRow=y=>new Date()>=xrStart(y)&&xrPulls(y).length?`<button class="vr-door" data-fn="openRecap"><span class="vr-di">🎁</span><span><b>My Christmas Day</b><small>${xrLine(y)}</small></span><span class="chev">›</span></button>`:'';
const _rhXr=renderHomeExtra;renderHomeExtra=function(A,xp,lv){_rhXr(A,xp,lv);xrDoor()};
TP_TILES['pc-recap']=['mine',0,'#2f7de0','#0a1c3f',1];
const _tbXr=tpBuild;tpBuild=function(){const y=xrYears()[0],g=$('#trainerBody .play-grid');
  if(y&&g&&!g.querySelector('.pc-recap'))g.insertAdjacentHTML('beforeend',`<button class="pcard pc-recap" data-fn="openRecap"><b>Christmas Day ${y}</b><span>${xrLine(y)}</span></button>`);
  _tbXr();const t=$('#trainerBody .pc-recap');if(t)t.insertAdjacentHTML('afterbegin',`<span class="xr-tp" aria-hidden="true">${xrBox}${xrLid}</span>`)};
if(DEX.length)xrDoor();
