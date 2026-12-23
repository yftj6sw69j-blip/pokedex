/* xmas.js: the Christmas event. 22 December to 5 January, every year, with nothing to switch on or off by hand.
   - A present a day under the tree on his home screen. Each one is a foil pack of 3 Christmas stickers (24, plus a golden
     Delibird that is only in the Christmas Day present). Two in every pack are new until he has them all, so he can
     always finish. A missed present waits for him, and unopened ones stay until the end of January.
   - The Christmas badge with the year on it: bronze at 5 stickers, silver at 15, gold at all 25. His to keep.
   - Snow on whichever home he has, a snowy look for the app, and a switch to turn the snow off.
   It gives no XP and no Pokécoins, so it doesn't speed up levelling.
   JOURNEY (MeFit: one object, no fades): present → foil pack → he tears it → three cards rise out, spread and turn over →
     the stickers fly into their places in the album → the badge.
   BATTERY: three snow layers and two sets of tree lights, moved by the graphics chip only. calm.js rests them when they are
     off screen or he stops touching the phone, and the drifting clouds are swapped out for them. Everything else ends.
   Saved in prof.xmas[year] = {open:{day:1}, got:{number:count}, gold, seen, noSnow}. The stickers also go in his
   sticker book as "number:xmas" and "225:xgold". Loads after home.js. Class names start xm-. */
const XM_DAYS=15,XM_GOLD=225,XM_ALL=25,XM_TIERS=[[5,'bronze'],[15,'silver'],[25,'gold']];
// [Pokémon, then where the brim of its Santa hat sits on the artwork: middle x %, y %, width %, turn°]
const XM_ST=[[225,46,25,27,0],[25,31,31,27,-10],[133,36,32,26,-4],[143,52,20,30,4],[7,42,10,34,4],[4,33,10,32,-5],[1,35,28,32,-7],[393,50,10,38,-5],
  [54,48,22,36,-4],[39,47,23,34,-4],[446,46,25,24,2],[216,43,22,28,3],[94,48,25,34,6],[778,44,37,28,-6],[471,67,37,18,6],[459,48,27,32,0],
  [582,55,22,32,4],[613,47,12,36,-4],[872,64,45,28,8],[875,49,25,46,0],[361,46,21,32,0],[363,35,18,28,-8],[234,33,29,17,0],[478,46,16,26,4]];
const XM_MIN=864e5;
const xmStart=y=>new Date(y,11,22);
const xmDate=(y,i)=>new Date(y,11,22+i);
const xmYear=(d=new Date())=>d.getMonth()<6?d.getFullYear()-1:d.getFullYear(); // January belongs to the Christmas before it
// how many presents have arrived so far: one each midnight on his own clock
const xmDue=(d=new Date())=>{const s=xmStart(xmYear(d));return d<s?0:Math.min(XM_DAYS,Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-s)/XM_MIN)+1)};
const xmOn=(d=new Date())=>d>=xmStart(xmYear(d))&&d<xmDate(xmYear(d),XM_DAYS);
const xmLate=(d=new Date())=>!xmOn(d)&&d.getMonth()===0; // the rest of January: no snow, but his unopened presents still wait
const XM=(y=xmYear())=>{const s=(prof.xmas||{})[y]||{};return {open:{},got:{},...s}};
function xmSet(fn,y=xmYear()){const s=XM(y);fn(s);prof.xmas={...prof.xmas,[y]:s};save2()}
const xmHave=s=>Object.keys(s.got).length+(s.gold?1:0);
const xmReady=()=>{if(!xmOn()&&!xmLate())return [];const s=XM();return Array.from({length:xmDue()},(_,i)=>i).filter(i=>!s.open[i])};
const xmTier=n=>XM_TIERS.filter(t=>n>=t[0]).map(t=>t[1]).pop()||'';
const xmSnow=()=>xmOn()&&!XM().noSnow;
const xmPl=(n,w)=>`${n} ${w}${n===1?'':'s'}`;

/* ---------- pictures ---------- */
const XM_HAT='<svg viewBox="0 0 100 80" aria-hidden="true"><path d="M12 62C14 30 38 6 62 8C78 9 90 22 92 40L82 44C78 34 74 32 70 32C80 42 86 52 88 62Z" fill="#e0263c"/><path d="M62 8C78 9 90 22 92 40L82 44C78 34 74 32 70 32C62 22 56 16 62 8Z" fill="#a9142a"/><rect x="4" y="56" width="92" height="20" rx="10" fill="#fff"/><path d="M8 70Q50 80 92 70Q88 76 82 76H18Q11 76 8 70Z" fill="#d5e2f0"/><circle cx="87" cy="45" r="11" fill="#fff"/></svg>';
// called by stHTML (mart.js): the hat on a Christmas sticker. The artwork fills the middle 86% of the sticker
function xmHat(no){const h=XM_ST.find(s=>s[0]===no);if(!h)return '';const q=v=>(7+.86*v).toFixed(1);
  return `<i class="xm-hat" style="left:${q(h[1])}%;top:${q(h[2])}%;width:${(h[3]*1.02).toFixed(1)}%;transform:translate(-50%,-82%) rotate(${h[4]}deg)">${XM_HAT}</i>${no===234?`<i class="xm-nose" style="left:${q(31.5)}%;top:${q(43.5)}%"></i>`:''}`}
const xmGift=(c,r)=>`<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 26H52V56H8Z" fill="${c}"/><path d="M34 26H52V56H34Z" fill="#0002"/><path d="M5 17H55V28H5Z" fill="${c}"/><path d="M5 25H55V28H5Z" fill="#0003"/><path d="M25 17H35V56H25Z" fill="${r}"/><path d="M30 17C20 17 12 12 16 6S30 8 30 17C30 8 40 0 44 6S40 17 30 17Z" fill="none" stroke="${r}" stroke-width="5" stroke-linejoin="round"/></svg>`;
const XM_WRAP=[['#e0263c','#ffe27a'],['#1f9d55','#ffffff'],['#2f7de0','#ffe27a'],['#f4f7ff','#e0263c'],['#8a4be0','#ffe27a']];
const xmLights=[[60,34],[48,52],[74,58],[38,78],[62,82],[84,88],[30,108],[54,112],[80,114],[96,120]],xmCol=['#ffd23f','#ff5a68','#5bc8ff','#7dffa0'];
const xmDots=(k)=>`radial-gradient(circle at 50% 50%,#fff 1.5px,${xmCol[k%4]} 2.5px 4px,${xmCol[k%4]}55 5px,transparent 9px)`;
function xmTree(){const tier=(y,w,h,c,d)=>`<path d="M60 ${y}L${60+w} ${y+h}Q${60+w*.55} ${y+h+7} ${60+w*.3} ${y+h}Q60 ${y+h+9} ${60-w*.3} ${y+h}Q${60-w*.55} ${y+h+7} ${60-w} ${y+h}Z" fill="${c}"/><path d="M60 ${y}L${60+w} ${y+h}Q${60+w*.55} ${y+h+7} ${60+w*.3} ${y+h}L60 ${y+4}Z" fill="${d}"/><path d="M60 ${y}L${60+w*.42} ${y+h*.42}Q${60+w*.2} ${y+h*.36} ${60+w*.08} ${y+h*.5}Q${60-w*.12} ${y+h*.34} ${60-w*.4} ${y+h*.4}Z" fill="#fff"/>`;
  const star='M60 2l4.700 9.500 10.500 1.500-7.600 7.400 1.800 10.400-9.400-4.900-9.400 4.900 1.800-10.400-7.600-7.400 10.500-1.500z';
  return `<svg viewBox="0 0 120 170" aria-hidden="true"><path d="M52 132h16v26H52z" fill="#6b3d22"/><ellipse cx="60" cy="160" rx="44" ry="8" fill="#fff"/>${tier(86,52,52,'#1f8a4c','#15683a')}${tier(54,42,46,'#269c57','#1a7a43')}${tier(24,30,40,'#2fae63','#1f8a4c')}<path d="${star}" fill="#ffe27a"/><path d="M60 2l4.700 9.500 10.500 1.500-7.600 7.400 1.800 10.400-9.400-4.900z" fill="#ffc21a"/></svg>
    ${[0,1].map(g=>`<span class="xm-li ${g?'b':'a'}">${xmLights.map(([x,y],i)=>i%2===g?`<i style="left:${(x/1.2).toFixed(1)}%;top:${(y/1.7).toFixed(1)}%;background:${xmDots(i)}"></i>`:'').join('')}</span>`).join('')}`}
// one square of snow; each layer repeats it and slides by exactly one square, so the loop has no join
(function(){const r=n=>{let s=n;return ()=>(s=s*16807%2147483647)/2147483647},tile=(n,seed,R)=>{const q=r(seed);let c='';for(let i=0;i<n;i++)c+=`<circle cx="${(8+q()*184).toFixed(0)}" cy="${(8+q()*184).toFixed(0)}" r="${(R*(.6+q()*.7)).toFixed(1)}"/>`;return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" fill="#fff">${c}</svg>`)}")`};
  const s=document.documentElement.style;s.setProperty('--xs1',tile(5,71,3.6));s.setProperty('--xs2',tile(9,29,2.3));s.setProperty('--xs3',tile(14,53,1.4))})();

/* ---------- the medal ---------- */
const xmMedal=(t,y)=>fxMedal(t||'silver','#0f6b3d',`<img src="${ART(XM_GOLD)}" alt=""><b class="xm-yr">${y}</b>`);
const _clXm=celebLook;celebLook=function(it){if(it.kind!=='xmas')return _clXm(it);const M=MD_METAL[it.t],s=XM(it.y);
  return {metal:it.t,enamel:'#0f6b3d',cols:[M[1],'#ffffff','#e0263c','#3ddc84'],k:'LIMITED BADGE',big:`Christmas ${it.y}`,small:it.t==='gold'?'Gold! You found every Christmas sticker':`${it.t==='silver'?'Silver':'Bronze'}! ${xmHave(s)} of ${XM_ALL} stickers found`,src:$('.tab[data-tab="4"]'),n:{gold:90,silver:62,bronze:46}[it.t],
    inner:`<img src="${ART(XM_GOLD)}" alt=""><b class="xm-yr">${it.y}</b>`}};
function xmBadge(y){const s=XM(y),t=xmTier(xmHave(s));if(!t||t===s.seen)return;xmSet(v=>{v.seen=t},y);celebLater({kind:'xmas',t,y})}

/* ---------- opening a present ---------- */
// two new ones and a surprise. The golden Delibird takes the surprise's place on Christmas Day
function xmDeal(day,s){const need=XM_ST.map(x=>x[0]).filter(n=>!s.got[n]),out=[];
  while(out.length<2&&need.length)out.push(need.splice(Math.floor(Math.random()*need.length),1)[0]);
  if(day===3)out.push('gold');while(out.length<3){const L=XM_ST.map(x=>x[0]).filter(n=>!out.includes(n));out.push(L[Math.floor(Math.random()*L.length)])}
  return out}
const xmKey=n=>n==='gold'?XM_GOLD+':xgold':n+':xmas';
// ribbon, stripes and snowflakes on the foil (fx.js draws the pack itself)
function xmFoil(g,w,h){g.save();g.fillStyle='#ffffff24';for(let i=-8;i<14;i+=2){g.beginPath();g.moveTo(i*w*.12,h);g.lineTo((i+1)*w*.12,h);g.lineTo((i+1)*w*.12+h*.5,0);g.lineTo(i*w*.12+h*.5,0);g.fill()}
  g.strokeStyle='#ffffffb0';g.lineCap='round';[[.17,.4,.07],[.84,.36,.055],[.12,.74,.05],[.88,.72,.075],[.5,.42,.04]].forEach(([x,y,r])=>{g.lineWidth=w*r*.16;for(let k=0;k<6;k++){g.save();g.translate(w*x,h*y);g.rotate(k*Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-w*r);g.moveTo(-w*r*.32,-w*r*.95);g.lineTo(0,-w*r*.6);g.lineTo(w*r*.32,-w*r*.95);g.stroke();g.restore()}});g.restore()}
let xmBusy=false;
async function xmOpenGift(day,from){if(xmBusy||!xmReady().includes(day))return;xmBusy=true;const y=xmYear(),s0=XM(y),P=xmDeal(day,s0),isNew=P.map(n=>n==='gold'?!s0.gold:!s0.got[n]);
  // saved before the show starts, so closing the app half way never loses a sticker
  xmSet(s=>{s.open={...s.open,[day]:1};s.got={...s.got};P.forEach(n=>{if(n==='gold')s.gold=1;else s.got[n]=(s.got[n]||0)+1;const m=MT(),k=xmKey(n);m.stickers[k]=(m.stickers[k]||0)+1})},y);
  try{await xmShow(day,P,isNew,from)}catch(e){console.error(e);document.querySelectorAll('.xm-ov,.xm-fly').forEach(x=>x.remove())}
  xmBusy=false;refreshSheet();xmDoor();xmBadge(y)}
async function xmShow(day,P,isNew,from){const gold=P.includes('gold'),ov=document.createElement('div');ov.className='dr-ov fx-ov xm-ov'+(gold?' gold':'');document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('on');
  P.forEach(n=>{new Image().src=ART(n==='gold'?XM_GOLD:n)});
  const W=Math.min(innerWidth,460),cw=Math.round(Math.min(W*.5,200,innerHeight*.27)),ch=Math.round(cw*1.24),st=document.createElement('div');st.className='xm-stack';
  st.innerHTML=P.map((n,i)=>({n,i})).reverse().map(({n,i})=>`<div class="xm-c" data-k="${i}"><span class="xm-bk"><svg viewBox="0 0 60 40" aria-hidden="true"><path d="M30 22C16 24 4 16 8 8S27 10 30 22C33 10 48 0 52 8S44 24 30 22ZM29 22L18 38M31 22L42 38" fill="#e0263c" stroke="#a9142a" stroke-width="1.500" stroke-linejoin="round"/><path d="M29 22L18 38M31 22L42 38" stroke="#e0263c" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="22" r="5.500" fill="#ff5a68"/></svg></span><span class="xm-fr ${n==='gold'?'gold':''}">${isNew[i]?'<em>NEW</em>':''}${stHTML(xmKey(n))}<b>${n==='gold'?'Golden Delibird':esc(byNo(n).name)}</b></span></div>`).join('');
  const {S,rig,hint,cx,cy}=await fxPack(ov,st,{cw,ch,view:1,at:.43,c:gold?'#e9a800':'#d8203a',d:gold?'#7a4a00':'#5a0a1c',glow:gold?'#ffe27a':'#bfe6ff',name:gold?'CHRISTMAS DAY':'CHRISTMAS',art:ART(XM_GOLD),label:'3 STICKERS',from,foil:xmFoil,hint:'Swipe across the top to tear it open'});
  hint.remove();rig.style.pointerEvents='none';const C=P.map((_,i)=>st.querySelector(`[data-k="${i}"]`)),k=.8,gx=cw*k/2+7,gy=ch*k/2+7; // two on top and one below, 14 px apart
  const to=[[-gx,-gy],[gx,-gy],[0,gy]],D=620,GAP=100; // spread out 3 frames apart
  await play(D+2*GAP,t=>C.forEach((c,i)=>{const q=springX(Math.max(0,t-i*GAP)/1000,SP.lift.T,SP.lift.b);c.style.transform=`translate(${to[i][0]*q}px,${to[i][1]*q}px) scale(${lerp(1,k,q)})`}));
  // each turns over in its own time, so he can look at one before the next
  for(let i=0;i<3;i++){const c=C[i],g=P[i]==='gold',x=cx+to[i][0],yy=cy+to[i][1],T0=g?900:520,turn=g?540:180;let hit=false;sfx?.('flip');
    if(g&&!RM){for(let j=0;j<24;j++){const a=fxRnd(0,TAU),q=fxRnd(150,240),tt=fxRnd(.35,.55);fxAdd(S,'spark',x+Math.cos(a)*q,yy+Math.sin(a)*q,-Math.cos(a)*q/tt,-Math.sin(a)*q/tt,fxRnd(3,6),'#ffe27a',tt,{drag:0,delay:fxRnd(0,.25)})}buzz([10,30,10,30,10]);await wait(560)}
    await play(T0,t=>{const q=springX(t/1000,g?.72:.42,.1);if(!hit&&q>.86){hit=true;if(g){sfx?.('level');buzz([30,40,60]);fxBurst(S,x,yy,['#ffe27a','#ffffff','#e0263c','#3ddc84'],64)}else if(isNew[i]&&!RM)for(let j=0;j<6;j++)fxAdd(S,'star',x+fxRnd(-cw*.45,cw*.45),yy+fxRnd(-ch*.42,ch*.42),0,-10,fxRnd(8,14),'#bfe6ff',.8,{delay:fxRnd(0,.35),drag:0})}
      c.style.transform=`translate(${to[i][0]}px,${to[i][1]}px) scale(${k}) perspective(900px) rotateY(${turn*q}deg)`});
    c.style.transform=`translate(${to[i][0]}px,${to[i][1]}px) scale(${k}) rotateY(180deg)`;await wait(260)}
  const n=isNew.filter(Boolean).length,w=document.createElement('div');w.className='xm-words';w.style.top=(cy+2*gy+14)+'px';
  w.innerHTML=`<div class="mask"><span>${gold?'The golden Delibird!':n?xmPl(n,'new sticker')+'!':'Three more for your card!'}</span></div><button class="cta">Stick ${n===1?'it':'them'} in</button>`;ov.appendChild(w);riseIn(w);
  await new Promise(r=>w.querySelector('.cta').addEventListener('click',r,{once:true}));
  // the stickers leave their cards and fly to their own places in the album
  const A=C.map(c=>c.querySelector('.mt-st').getBoundingClientRect());xmHide=P.map(String);refreshSheet();const box=$('#sheet .xm-album');box?.scrollIntoView({block:'center'});
  const fly=P.map((p,i)=>{const e=document.createElement('div');e.className='xm-fly';e.innerHTML=stHTML(xmKey(p));e.style.cssText=`left:${A[i].left}px;top:${A[i].top}px;width:${A[i].width}px;height:${A[i].height}px`;document.body.appendChild(e);return e});
  S.end();ov.classList.remove('on');ov.classList.add('off');sfx?.('pop');
  await Promise.all(P.map(async(p,i)=>{const slot=$(`#sheet .xm-slot[data-x="${p}"]`),r=slot?.querySelector('.mt-st')?.getBoundingClientRect(),e=fly[i];if(!r||RM){e.remove();return}
    await wait(i*66);const a={x:A[i].left+A[i].width/2,y:A[i].top+A[i].height/2},b={x:r.left+r.width/2,y:r.top+r.height/2};
    await play(620,t=>{const u=HAND(t/620)+antic(t/620),q=arcPoint(a,b,u,i%2?-.18:.18);e.style.transform=`translate(${q.x-a.x}px,${q.y-a.y}px) scale(${lerp(1,r.width/A[i].width,clamp01(u))})`});
    slot.classList.remove('wait');e.remove();buzz(8);slot.animate([{scale:'1.18'},{scale:'1'}],{duration:SP.lift.T*1250,easing:getComputedStyle(document.documentElement).getPropertyValue('--sp-lift').trim()||'ease-out'})}));
  xmHide=[];ov.remove()}
let xmHide=[]; // stickers still in the air: their places stay empty until they land

/* ---------- the Christmas page ---------- */
function openXmas(){openSheet('Christmas presents',body=>{const y=xmYear(),s=XM(y),n=xmHave(s),R=xmReady(),due=xmDue(),t=xmTier(n),nx=XM_TIERS.find(x=>n<x[0]),live=xmOn();
  const day=i=>xmDate(y,i).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  body.innerHTML=`<div class="xm-hero"><span class="xm-md ${t?'':'no'}">${xmMedal(t,y)}</span><span class="xm-ht"><b>Christmas ${y} badge</b>
     <small>${t==='gold'?'Gold! You found every sticker.':`${t?t[0].toUpperCase()+t.slice(1)+' won. ':''}${xmPl(nx[0]-n,'more sticker')} for ${nx[1]}.`}</small>
     <span class="xm-bar"><i style="transform:scaleX(${n/XM_ALL})"></i>${XM_TIERS.slice(0,2).map(x=>`<u style="left:${x[0]/XM_ALL*100}%"></u>`).join('')}</span><small>${n} of ${XM_ALL} stickers</small></span></div>
   <div class="xm-days">${Array.from({length:XM_DAYS},(_,i)=>{const o=s.open[i],r=R.includes(i),w=i===3?['#e9a800','#e0263c']:XM_WRAP[i%5];
     return `<button class="xm-day ${o?'open':r?'rdy':'lock'} ${r&&i===R[0]?'next':''}" ${r?`data-xday="${i}"`:'disabled'} aria-label="Present for ${day(i)}, ${o?'opened':r?'ready to open':'not here yet'}"><span>${xmGift(...w)}</span><small>${o?'Opened':day(i)}</small></button>`}).join('')}</div>
   ${R.length?`<button class="cta xm-go" data-xday="${R[0]}">Open ${R.length>1?'a':'your'} present</button><p class="hint xm-c1">${R.length>1?`${R.length} are waiting. `:''}${live&&due<XM_DAYS?'A new one comes every day until 5 January.':'These wait for you until the end of January.'}</p>`
     :`<p class="hint xm-c1">${due<XM_DAYS&&live?`All opened! The next one comes tomorrow${due===3?', and it has a golden sticker in it':''}.`:'You opened every present. Merry Christmas!'}</p>`}
   ${typeof xrRow==='function'?xrRow(y):''}
   <h3 class="tp-h">Christmas stickers</h3><div class="xm-album">${[...XM_ST.map(x=>x[0]),'gold'].map(k=>{const c=k==='gold'?s.gold:s.got[k];
     return `<span class="xm-slot ${c?'got':''} ${xmHide.includes(String(k))?'wait':''} ${k==='gold'?'gold':''}" data-x="${k}">${c?stHTML(xmKey(k)):`<span class="mt-st xm-no"><img src="${ART(k==='gold'?XM_GOLD:k)}" alt="" loading="lazy"></span>`}${c>1?`<em>×${c}</em>`:''}<small>${c?(k==='gold'?'Golden!':esc(byNo(k).name)):k==='gold'?'25 Dec':'???'}</small></span>`}).join('')}</div>
   <button class="vr-door" data-fn="openStickers"><span class="vr-di">📒</span><span><b>Use them on my trainer card</b><small>They are in your sticker book too</small></span><span class="chev">›</span></button>
   ${live?`<button class="vr-door xm-sw" role="switch" aria-checked="${!s.noSnow}"><span class="vr-di">❄️</span><span><b>Snow in the app</b><small>Snow at home and wintry colours</small></span><span class="xm-tg"><i></i></span></button>`:''}`;
  body.onclick=e=>{const d=e.target.closest('[data-xday]');if(d){const i=+d.dataset.xday;xmOpenGift(i,body.querySelector(`.xm-day[data-xday="${i}"] span`));return}
    const w=e.target.closest('.xm-sw');if(w){xmSet(v=>{v.noSnow=!v.noSnow});w.setAttribute('aria-checked',!XM().noSnow);sfx?.('tap');xmDress()}}})}

/* ---------- home: snow on his land, the tree, and the door to his presents ---------- */
const _hlXm=hmLand;hmLand=function(home,ph){if(!xmSnow())return _hlXm(home,ph);const L=HM_LAND[home]||HM_LAND[''],{c,near}=L;
  L.c=[hmMix(c[0],'#dfeaf8',.5),hmMix(c[1],'#e8f1fc',home==='forest'?.42:.78),'#f2f7ff'];
  L.near=(k,l)=>[232,234,238].reduce((h,y)=>h.replace(hmTent(196,y,l),''),near(k,l)); // the tree goes where the tent was
  try{return _hlXm(home,ph)}finally{L.c=c;L.near=near}};
const xmHello=(d=new Date())=>({'11-24':"It's Christmas Eve!",'11-25':'Merry Christmas!','11-26':'Merry Christmas!','11-31':"It's New Year's Eve!",'0-1':'Happy New Year!'})[d.getMonth()+'-'+d.getDate()];
const _hdXm=hmDraw;hmDraw=function(){const on=xmSnow();if(HM.xm!==on){HM.xm=on;HM.key='';document.documentElement.classList.toggle('xmas',on)}_hdXm();const s=$('#hmScene');if(!s)return;
  let x=s.querySelector('.xm-tree');if(on&&!x){s.querySelector('.hm-land').insertAdjacentHTML('afterend',`<span class="xm-sn s3" aria-hidden="true"></span><span class="xm-sn s2" aria-hidden="true"></span><button class="xm-tree" data-fn="openXmas" aria-label="Christmas presents">${xmTree()}<span class="xm-pile">${[0,1,2].map(i=>`<i>${xmGift(...XM_WRAP[i])}</i>`).join('')}</span></button>`);
    s.insertAdjacentHTML('beforeend','<span class="xm-sn s1" aria-hidden="true"></span>')}
  else if(!on&&x)s.querySelectorAll('.xm-tree,.xm-sn').forEach(e=>e.remove());
  const h=xmOn()&&xmHello();if(h)s.querySelector('.hm-hi').textContent=h;xmDoor()};
function xmDress(){HM.key='';hmDraw()}
function xmDoor(){let d=$('#xmDoor');const show=DEX.length&&(xmOn()||(xmLate()&&xmReady().length));if(!show){d?.remove();return}
  if(!d){d=document.createElement('button');d.id='xmDoor';d.className='xm-door';d.dataset.fn='openXmas';$('#v-home .trainer').after(d);if(typeof siWatch==='function')setTimeout(()=>siWatch($('#v-home'),'#xmDoor'));}
  const n=xmReady().length,h=xmHave(XM()),k=n+'/'+h;if(d._k===k)return;d._k=k;d.classList.toggle('rdy',!!n);
  d.innerHTML=`<span class="xm-dp" aria-hidden="true">${xmGift('#e0263c','#ffe27a')}${n>1?xmGift('#f4f7ff','#e0263c'):''}</span><span class="xm-dt"><b>${n?`${xmPl(n,'present')} to open!`:'Christmas stickers'}</b><small>${n?'Three Christmas stickers in each one':xmDue()<XM_DAYS?'Your next present comes tomorrow':'You opened every present'}</small></span><span class="xm-dn"><b>${h}</b>of ${XM_ALL}</span>`}

/* ---------- Trainer page tile, and the badge shelf in the Trophy room ---------- */
TP_TILES['pc-xmas']=['play',XM_GOLD,'#ff5a68','#0d4a2c',1];
const _tbXm=tpBuild;tpBuild=function(){const y=xmYear(),n=xmHave(XM(y)),r=xmReady().length,g=$('#trainerBody .play-grid');
  if(g&&!g.querySelector('.pc-xmas')&&(xmOn()||xmLate()&&(r||n)))g.insertAdjacentHTML('beforeend',`<button class="pcard pc-xmas" data-fn="openXmas"><b>Christmas</b><span>${r?xmPl(r,'present')+' to open!':`${n} of ${XM_ALL} stickers`}</span></button>`);
  _tbXm();const t=$('#trainerBody .pc-xmas');if(t)t.parentElement.prepend(t)};
const _acXm=achCabinet;achCabinet=function(){const Y=Object.keys(prof.xmas||{}).filter(y=>xmTier(xmHave(XM(y))));
  return (Y.length?`<div class="xm-shelf"><div class="sec">Limited badges</div><div class="xm-row">${Y.map(y=>{const t=xmTier(xmHave(XM(y)));return `<span><span class="xm-md">${xmMedal(t,y)}</span><b>Christmas ${y}</b><small>${t[0].toUpperCase()+t.slice(1)}, ${xmHave(XM(y))} of ${XM_ALL} stickers</small></span>`}).join('')}</div></div>`:'')+_acXm()};
if(DEX.length)hmDraw();
