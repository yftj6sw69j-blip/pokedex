'use strict';
/* nine.js: Nine Pocket, our own number puzzle played on one binder page.
   THE GAME: 12 of his own cards are dealt each day. He puts nine of them in the pockets and every row and column
   (6 lines) scores by three rules:
     Trio      all three share a type                                          30
     Climb     Pokédex numbers go up, left to right or top to bottom           20   (three in a row, like 4 5 6: 60)
     Hundred   the three HPs add up to an exact hundred                        50
   Two rules on one line double its points, all three triple them.
   STARS: npSolve() finds the best page for the cards he was dealt, and the stars sit at 30%, 50% and 80% of it, so the
   puzzle is as fair with 12 cards as with 500. Tested on 750 simulated deals (2026-12-24): a page thrown together gets
   about 20% and one worked on for a while 50 to 75%.
   PRIZE: the first page of the day at two stars wins 1 dream pack: one a day at most, so 7 a week at the very most on top
   of the 15 or so in dream.js. No XP or coins. Practice pages win nothing.
   A friend with fewer than 12 different Pokémon is lent the rest (loan cards), so one card is enough to play.
   JOURNEY (MeFit: one object, no fades): each card is one element from start to finish: off the deck → into the tray →
     into a pocket → hops when its line is counted → glides to the best page.
   BATTERY: nothing here loops. Loads after nums.js (card HP) and before slidein.js. Names start np or NP, classes np-. */

const NP_KEY='pokedex.nine.v1',NP_N=12,NP_STAR=[.3,.5,.8],NP_PTS={trio:30,climb:20,run:60,hund:50};
let NP={day:null,top:0,pct:0,pages:0,wins:0,seen:0};try{NP={...NP,...JSON.parse(localStorage.getItem(NP_KEY)||'{}')}}catch(e){}
const npSave=()=>{try{localStorage.setItem(NP_KEY,JSON.stringify(NP))}catch(e){}};
if(typeof startFresh==='function'){const _sfNp=startFresh;startFresh=function(){localStorage.removeItem(NP_KEY);return _sfNp()}}

/* ---------- scoring ---------- */
const NP_LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8]],npName=i=>i<3?`Row ${i+1}`:`Column ${i-2}`;
// L = the cards in one line (nulls for empty pockets)
function npLine(L){const C=L.filter(Boolean),sum=C.reduce((s,c)=>s+c.hp,0),full=C.length===3,o={n:C.length,sum,trio:'',climb:false,run:false,hund:false,rules:0,base:0,pts:0};if(!full)return o;
  const [a,b,c]=C;o.trio=a.types.find(t=>b.types.includes(t)&&c.types.includes(t))||'';o.climb=a.no<b.no&&b.no<c.no;o.run=o.climb&&c.no-a.no===2;o.hund=sum%100===0;
  o.rules=!!o.trio+o.climb+o.hund;o.base=(o.trio?NP_PTS.trio:0)+(o.run?NP_PTS.run:o.climb?NP_PTS.climb:0)+(o.hund?NP_PTS.hund:0);o.pts=o.base*o.rules;return o}
const npLines=P=>NP_LINES.map(l=>npLine(l.map(i=>P[i])));
const npScore=P=>npLines(P).reduce((s,l)=>s+l.pts,0);

/* ---------- dealing ---------- */
const npRng=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; // mulberry32: the same seed always gives the same deal
const npSeed=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const npMix=(A,R)=>{A=[...A];for(let i=A.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[A[i],A[j]]=[A[j],A[i]]}return A};
const npDexHp=p=>Math.max(30,Math.round(p.hp/10)*10);
// one card for each Pokémon he has: the one shown on the front of its Pokédex tile. HP is the number printed on the card
function npMine(){const L=[],ids=new Set();for(const n in own){const c=topCard(+n),p=byNo(+n);if(!c||!p||ids.has(c.id+'~'+(c.copy||0)))continue;ids.add(c.id+'~'+(c.copy||0));const hp=nmLook(c).hp;
    L.push({no:p.no,name:p.name,types:p.types,hp:hp||npDexHp(p),est:hp?0:1,img:c.img||'',cid:c.photo?c.id:''})}return L}
// 3 numbers in a row now and then, up to 4 cards each of two types he has plenty of, then anything
function npDeal(R){const P=npMine().sort((a,b)=>a.no-b.no),H=[];if(!P.length)return null;
  const add=(L,n)=>{for(const c of npMix(L,R)){if(n<=0||H.length>=NP_N)return;if(!H.some(h=>h.no===c.no)){H.push(c);n--}}};
  if(P.length<NP_N){add(P,NP_N); // lend him Pokémon that go with his own
    const ty=new Set(P.flatMap(c=>c.types)),nos=new Set(P.map(c=>c.no)),loan=p=>({no:p.no,name:p.name,types:p.types,hp:npDexHp(p),img:'',loan:1});
    add(DEX.filter(p=>!nos.has(p.no)&&!p.leg&&!p.myth&&p.types.some(t=>ty.has(t))).map(loan),Math.ceil((NP_N-H.length)*.7));add(DEX.filter(p=>!p.leg&&!p.myth&&!nos.has(p.no)).map(loan),NP_N)}
  else{const at=new Map(P.map(c=>[c.no,c])),runs=P.filter(c=>at.has(c.no+1)&&at.has(c.no+2)),by={};if(runs.length&&R()<.5){const c=runs[Math.floor(R()*runs.length)];add([c,at.get(c.no+1),at.get(c.no+2)],3)}
    P.forEach(c=>c.types.forEach(t=>(by[t]=by[t]||[]).push(c)));npMix(Object.keys(by).filter(t=>by[t].length>=3),R).slice(0,2).forEach(t=>add(by[t],4));add(P,NP_N)}
  return npMix(H,R)}
// the best page for these cards: 8 goes at swapping, each accepting worse pages less and less often (simulated annealing)
function npSolve(H,R){const N=H.length,Q=new Int16Array(N*N*N);for(let a=0;a<N;a++)for(let b=0;b<N;b++)for(let c=0;c<N;c++)if(a!==b&&b!==c&&a!==c)Q[(a*N+b)*N+c]=npLine([H[a],H[b],H[c]]).pts;
  const sc=O=>{let s=0;for(const l of NP_LINES)s+=Q[(O[l[0]]*N+O[l[1]])*N+O[l[2]]];return s};let best=-1,sol=null;
  for(let r=0;r<8;r++){const O=npMix(H.map((_,i)=>i),R);let s=sc(O);for(let i=0;i<6000;i++){const T=60*(1-i/6000)+1,a=Math.floor(R()*9),b=Math.floor(R()*N);if(a===b)continue;[O[a],O[b]]=[O[b],O[a]];const n=sc(O);
      if(n>=s||R()<Math.exp((n-s)/T)){s=n;if(s>best){best=s;sol=O.slice(0,9)}}else [O[a],O[b]]=[O[b],O[a]]}}
  return {best,sol}}
function npGame(seed){const R=npRng(npSeed(seed)),hand=npDeal(R);if(!hand)return null;const {best,sol}=npSolve(hand,R);
  return {hand,best,sol,at:NP_STAR.map(k=>Math.max(10,Math.round(best*k/10)*10)),pos:hand.map(()=>-1),top:0,stars:0,won:0,ended:0}}
// today's puzzle is kept, so a card added at lunchtime doesn't change it
function npToday(){const d=today();if(NP.day?.d!==d){const G=npGame('day '+d);if(!G)return null;NP.day={d,...G};npSave()}return NP.day}
const npStars=(G,s)=>G.at.filter(a=>s>=a).length;

/* ---------- the prize ---------- */
function npPrize(G){if(G!==NP.day||G.won||G.stars<2||NP.wonDay===G.d)return false;G.won=1;NP.wonDay=G.d;NP.wins++;dreamEarn();DREAM.bank=(DREAM.bank||0)+1;saveDream();npSave();dreamHome();return true}
// the row on the Dream packs page (dWays in dream.js)
const npWay=()=>{const D=NP.day?.d===today()?NP.day:null;return ['Play Nine Pocket',D?.won?'Won today. A new puzzle tomorrow':'A two star page wins one every day',1,,'openNine']};

/* ---------- little drawings ---------- */
const NP_IC={trio:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6.500" r="4.500"/><circle cx="6" cy="16.500" r="4.500"/><circle cx="18" cy="16.500" r="4.500"/></svg>',
  climb:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 21v-6h6.500V9H15V3h7v18z"/></svg>',
  hund:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.500 7.500L4.500 5H6.500v14H4V8.600L1.500 10.200zM12 5c2.700 0 4 2.300 4 7s-1.300 7-4 7-4-2.300-4-7 1.300-7 4-7zm0 2.600c-1 0-1.400 1.400-1.400 4.400s.4 4.400 1.400 4.400 1.400-1.400 1.400-4.400S13 7.600 12 7.600zM20 5c2.500 0 3.700 2.300 3.700 7s-1.200 7-3.700 7-3.300-2.300-3.300-7S17.500 5 20 5zm.1 2.600c-.8 0-1.200 1.400-1.200 4.400s.4 4.400 1.200 4.400 1.200-1.400 1.200-4.400-.4-4.400-1.200-4.400z"/></svg>'};
const NP_STARP='M12 1.800l3 6.500 7.100.8-5.300 4.800 1.500 7L12 17.300 5.700 20.900l1.500-7L1.900 9.100 9 8.300z';
const npStar=on=>`<svg class="np-star ${on?'on':''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${NP_STARP}"/></svg>`;
const npTy=t=>`<i style="--c:${T[t]?.[0]||'#ccc'}">${TYPE_IC[t]||''}</i>`;
const npNum=v=>v.toLocaleString('en-GB');

/* ---------- one card ---------- */
const npSrc=c=>{if(c.cid)for(const n in own){const x=own[n].find(x=>x.id===c.cid&&x.photo);if(x)return x.photo}return c.img};
function npCard(c,i){const src=npSrc(c),art=`<span class="np-art"><img src="${ART(c.no)}" alt=""><b>${esc(c.name)}</b>${c.loan?'<em>Loan</em>':''}</span>`;
  return `<button class="np-card" data-i="${i}" style="--c:${tc(c.types[0])[0]};--d:${tc(c.types[0])[1]}" aria-label="${esc(c.name)}, number ${c.no}, ${c.hp} HP, ${c.types.map(t=>T[t]?.[3]||t).join(' and ')}"><span class="np-in">${src?`<img class="np-pic" src="${esc(src)}" alt="" draggable="false">`:art}<span class="np-ty">${c.types.map(npTy).join('')}</span><span class="np-band"><b>#${c.no}</b><em>${c.hp}<small>HP</small></em></span></span></button>`}
// a picture that can't be loaded: show the Pokémon instead
document.addEventListener('error',e=>{const im=e.target;if(!im.classList?.contains('np-pic')||!NPG)return;const c=NPG.G.hand[+im.closest('.np-card').dataset.i];im.outerHTML=`<span class="np-art"><img src="${ART(c.no)}" alt=""><b>${esc(c.name)}</b></span>`},true);

/* ---------- the page ---------- */
let NPG=null; // the game on screen: {G, B body, mode 'day'|'prac', view 'play'|'count'|'end'|'best', sel, geo, els, at, run}
const npPage=()=>{const P=Array(9).fill(null);NPG.G.pos.forEach((p,i)=>{if(p>=0)P[p]=NPG.G.hand[i]});return P};
function openNine(){openSheet('Nine Pocket',npOpen)}
async function npOpen(body){NPG=null;
  if(!Object.keys(own).length){body.innerHTML='<div class="np-none"><b>You need a card to play</b><p>Add your first card, then come back. One is enough: we will lend you the rest.</p></div>';return}
  if(!NP.seen){npHow(body,true);return}
  body.innerHTML='<p class="hint vt-load">Dealing your cards…</p>';await nmLoad();if(!body.isConnected)return;
  if(!NMS.size){body.innerHTML='<div class="np-none"><b>We couldn\'t load the card numbers</b><p>Check the internet, then open Nine Pocket again.</p></div>';return}
  npStart(body,npToday(),'day')}
function npStart(body,G,mode){const fresh=G.pos.every(p=>p<0)&&!G.ended;
  body.innerHTML=`<div class="np" data-noswipe>
    <div class="np-head"><div class="np-sc"><b>0</b><span>points</span></div><div class="np-meter" aria-hidden="true"><span class="np-bar"><i></i></span>${G.at.map((a,k)=>`<span class="np-goal" style="left:${a/G.best*100}%">${npStar(false)}${k===1&&mode==='day'?'<u></u>':''}<em>${a}</em></span>`).join('')}</div><button class="np-q" aria-label="How to play">?</button></div>
    <div class="np-stage"><div class="np-paper"><s></s><s></s><s></s></div>${Array.from({length:9},(_,p)=>`<button class="np-pk" data-p="${p}" aria-label="Pocket ${p+1}"></button>`).join('')}
      ${NP_LINES.map((_,i)=>`<button class="np-ln ${i<3?'row':'col'}" data-l="${i}"></button>`).join('')}
      ${G.hand.map((_,i)=>`<span class="np-sl" data-s="${i}"></span>`).join('')}${G.hand.map(npCard).join('')}
      ${Array.from({length:9},(_,p)=>`<i class="np-vy" data-p="${p}"></i>`).join('')}<div class="np-end" hidden></div></div>
    <div class="np-foot"><div class="np-say" aria-live="polite"></div><button class="cta np-done">Count it up</button></div></div>`;
  const q=s=>[...body.querySelectorAll(s)];NPG={G,B:body,mode,view:'play',sel:-1,run:0,els:q('.np-card'),pk:q('.np-pk'),vy:q('.np-vy'),ln:q('.np-ln'),sl:q('.np-sl'),at:[],mv:[],shown:0};
  npFit();npWire();npDraw();NPG.shown=npScore(npPage());npPut(NPG.shown);
  if(G.ended&&mode==='day'){npBest(true);return}
  if(fresh)npDealOut();npSay()}

/* sizes: nine cards, the sums down the side and along the bottom, and a tray of 6 × 2, all worked out from the space there is.
   A card is 88/63 as tall as it is wide. */
const NP_AR=88/63;
function npFit(){if(!NPG)return;const B=NPG.B,st=B.querySelector('.np-stage'),W=st.clientWidth,L=18,GR=64,GB=62,g=6,tg=5;
  const avail=innerHeight-$('#sheet .sh-top').offsetHeight-B.querySelector('.np-head').offsetHeight-B.querySelector('.np-foot').offsetHeight-22-Math.max(0,parseFloat(getComputedStyle($('#sheet')).paddingBottom)-110); // 110 = the sheet's own padding, the rest is the iPhone's home bar
  const wide=(W-L-GR-4*g)/3,tw=Math.min((W-5*tg)/6,58,avail*.1),tall=(avail-4*g-GB-12-tg-2*tw*NP_AR)/(3*NP_AR),cw=Math.max(58,Math.min(wide,tall)),ch=cw*NP_AR,th=tw*NP_AR;
  const pw=L+3*cw+4*g+GR,x0=(W-pw)/2,ph=3*ch+4*g+GB,tx=(W-6*tw-5*tg)/2,ty=ph+12;
  NPG.geo={cw,ch,tw,k:tw/cw,g};st.style.cssText=`height:${ty+2*th+tg}px;--tk:${.89*cw/tw}`;NPG.B.querySelector('.np').classList.toggle('sm',cw<78);
  const box=(e,x,y,w,h)=>{e.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`},px=c=>x0+L+g+c*(cw+g),py=r=>g+r*(ch+g);
  box(B.querySelector('.np-paper'),x0,0,pw,ph);
  NPG.P=NPG.pk.map((e,p)=>{const x=px(p%3),y=py(Math.floor(p/3));box(e,x,y,cw,ch);box(NPG.vy[p],x,y,cw,ch);return {x,y}});
  NPG.ln.forEach((e,i)=>i<3?box(e,px(3)-g+2,py(i),GR-2,ch):box(e,px(i-3),py(3)-g+2,cw,GB-2));
  NPG.S=NPG.sl.map((e,i)=>{const x=tx+i%6*(tw+tg),y=ty+Math.floor(i/6)*(th+tg);box(e,x,y,tw,th);return {x,y}});
  const en=B.querySelector('.np-end');en.style.cssText=`top:${ty}px;min-height:${2*th+tg}px`;
  NPG.els.forEach((e,i)=>{e.style.width=cw+'px';e.style.height=ch+'px';npSet(i,npHome(i))})}
const npHome=i=>{const p=NPG.G.pos[i];return p>=0?{...NPG.P[p],k:1}:{...NPG.S[i],k:NPG.geo.k}};
function npSet(i,a){NPG.at[i]=a;const e=NPG.els[i];e.style.transform=`translate(${a.x}px,${a.y}px) scale(${a.k})`;e.classList.toggle('tray',NPG.G.pos[i]<0&&!e.classList.contains('drag'))}
// travel: LIFT spring along an arc (control point 18% of the distance to the side)
function npMove(i,delay=0,D=620){const N=NPG,id=N.mv[i]=(N.mv[i]||0)+1,a=N.at[i],b=npHome(i),e=N.els[i];if(Math.hypot(a.x-b.x,a.y-b.y)<1&&Math.abs(a.k-b.k)<.01){npSet(i,b);return Promise.resolve()}
  e.classList.add('fly');return wait(delay).then(()=>play(D,t=>{if(NPG!==N||N.mv[i]!==id)return;const q=t>=D?1:springX(t/1000,SP.lift.T,SP.lift.b),p=arcPoint(a,b,q,.18);npSet(i,{x:p.x,y:p.y,k:lerp(a.k,b.k,q)})})).then(()=>{if(NPG===N&&N.mv[i]===id)e.classList.remove('fly')})}
function npDealOut(){const st=NPG.B.querySelector('.np-stage');NPG.els.forEach((e,i)=>{npSet(i,{x:st.clientWidth/2-NPG.geo.cw/2,y:-NPG.geo.ch*1.6,k:NPG.geo.k});setTimeout(()=>NPG&&npSnd('slip'),RM?0:260+i*50);npMove(i,260+i*50)})} // one card every 3 frames at 60 fps

/* ---------- sounds: our own, made with tone() from polish.js ---------- */
function npSnd(k,n=0){if(!soundOn||RM)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  if(k==='slip')tone(210,0,.07,'triangle',.05,1.5);
  if(k==='pick')tone(420,0,.05,'sine',.05,1.25);
  if(k==='line')[0,4,7].slice(0,n).forEach((s,j)=>tone(440*2**(s/12),j*.06,.2,'triangle',.06)); // one note for each rule: A, C sharp, E
  if(k==='count'){const s=[0,2,4,7,9,12][n]||0;tone(330*2**(s/12),0,.24,'triangle',.07);tone(660*2**(s/12),.05,.2,'sine',.03)} // each line a step higher
  if(k==='star')[0,7,12].forEach((s,j)=>tone(587*2**(s/12),j*.05,.34,'sine',.05))}catch(e){}}

/* ---------- drawing the sums ---------- */
const npNext=s=>{const r=s%100;return r?`${100-r} to ${s+100-r}`:''};
function npDraw(){const P=npPage(),L=npLines(P);NPG.L=L;
  NPG.ln.forEach((e,i)=>{const l=L[i],on=k=>k==='climb'?l.climb:!!l[k];e.className=`np-ln ${i<3?'row':'col'} r${l.rules} ${l.n===3?'full':''} ${e.classList.contains('hot')?'hot':''}`;
    e.innerHTML=l.n?`<b>${l.sum}</b><span class="np-ics">${['trio','climb','hund'].map(k=>`<i class="${k} ${on(k)?'on':''}">${NP_IC[k]}</i>`).join('')}</span>${l.pts?`<em>+${l.pts}</em>`:`<small>${npNext(l.sum)||(l.n<3?'100 more':'')}</small>`}`:`<span class="np-ics">${['trio','climb','hund'].map(k=>`<i class="${k}">${NP_IC[k]}</i>`).join('')}</span>`;
    e.setAttribute('aria-label',`${npName(i)}: ${l.n?`${l.sum} HP, ${l.pts} points`:'empty'}. How it scores`)});
  NPG.vy.forEach((e,p)=>e.classList.toggle('in',!!P[p]));NPG.sl.forEach((e,i)=>e.classList.toggle('out',NPG.G.pos[i]>=0));
  NPG.B.querySelector('.np').classList.toggle('full',P.every(Boolean))}
function npPut(v){const G=NPG.G,h=NPG.B.querySelector('.np-head');h.querySelector('.np-sc b').textContent=npNum(Math.round(v));h.querySelector('.np-bar i').style.transform=`scaleX(${Math.min(1,v/G.best)})`;
  h.querySelectorAll('.np-goal').forEach((e,k)=>{const on=v>=G.at[k];if(on!==e.classList.contains('on')){e.classList.toggle('on',on);e.querySelector('.np-star').classList.toggle('on',on);if(on&&NPG.view!=='best')npSnd('star')}})}
function npRoll(to,D=420){const N=NPG,id=++N.run,a=N.shown;return play(D,t=>{if(NPG!==N||N.run!==id)return;N.shown=lerp(a,to,HAND(t/D));npPut(t>=D?to:N.shown)}).then(()=>{if(NPG===N&&N.run===id)N.shown=to})}
// the sum for one line, in full
function npSum(i){const l=NPG.L[i],C=NP_LINES[i].map(p=>npPage()[p]).filter(Boolean),plus=C.map(c=>c.hp).join(' + ');if(!l.n)return `<b>${npName(i)}</b> Put three cards here to score.`;
  if(l.n<3)return `<b>${npName(i)}</b> ${plus}${l.n>1?` = ${l.sum}`:''} HP so far. A card with ${100-l.sum%100} HP makes ${l.sum+100-l.sum%100}.`;
  const w=[];if(l.trio)w.push(`${T[l.trio][3]} trio ${NP_PTS.trio}`);if(l.climb)w.push(l.run?`three in a row ${NP_PTS.run}`:`climb ${NP_PTS.climb}`);if(l.hund)w.push(`hundred ${NP_PTS.hund}`);
  return `<b>${npName(i)}: ${plus} = ${l.sum}</b>${w.length?`${w.join(' + ').replace(/^./,m=>m.toUpperCase())}${l.rules>1?`, × ${l.rules} = <strong>${l.pts}</strong>`:` = <strong>${l.pts}</strong>`}`:`${100-l.sum%100} HP short of ${l.sum+100-l.sum%100}. No points yet.`}`}
function npSay(html){const s=NPG.B.querySelector('.np-say'),n=NPG.G.pos.filter(p=>p>=0).length;
  if(!html){const c=NPG.sel>=0&&NPG.G.hand[NPG.sel];html=c?`<b>${esc(c.name)}</b>#${c.no} · ${c.hp} HP${c.est?' (from the Pokédex)':''} · ${c.types.map(t=>T[t]?.[3]||t).join(' and ')}`:n<9?`<b>${n?`${9-n} pocket${n===8?'':'s'} to fill`:'Fill the nine pockets'}</b>${n?'Tap a sum to see how it scores.':'Drag a card in, or tap it and then a pocket.'}`:'<b>Page full!</b>Swap cards to score more, or count it up.'}
  s.innerHTML=`<span>${html}</span>`}

/* ---------- moving cards ---------- */
function npSel(i){NPG.sel=i;NPG.els.forEach((e,j)=>e.classList.toggle('sel',j===i));NPG.B.querySelector('.np').classList.toggle('picking',i>=0);npSay()}
// puts card i in pocket p (-1 = back in the tray). Whoever was there swaps with it
function npTo(i,p){const G=NPG.G,was=G.pos[i],j=p>=0?G.pos.indexOf(p):-1,old=NPG.L;if(was===p){npSel(-1);npMove(i);return}
  G.pos[i]=p;const go=[i];if(j>=0&&j!==i){G.pos[j]=was;go.push(j)}npSel(-1);npDraw();go.forEach(k=>npMove(k));if(NPG.mode==='day')npSave();
  npSnd('slip');buzz(8);let hit=-1;NPG.L.forEach((l,k)=>{if(l.pts>old[k].pts){NPG.ln[k].animate?.([{scale:1},{scale:1.12},{scale:1}],{duration:360,easing:'cubic-bezier(0.2,0,0,1)'});if(hit<0||l.pts>NPG.L[hit].pts)hit=k}});
  if(hit>=0){setTimeout(()=>npSnd('line',NPG?.L[hit]?.rules||1),160);npSay(npSum(hit))}
  npRoll(NPG.L.reduce((s,l)=>s+l.pts,0))}
function npWire(){const N=NPG,B=N.B,st=B.querySelector('.np-stage');let D=null,eat=0;
  const pocketAt=(x,y)=>{const g=N.geo;let b=-1,bd=g.cw*.75;N.P.forEach((p,i)=>{const d=Math.hypot(x-p.x-g.cw/2,y-p.y-g.ch/2);if(d<bd){bd=d;b=i}});return b};
  const over=p=>N.pk.forEach((e,i)=>e.classList.toggle('over',i===p));
  st.addEventListener('pointerdown',e=>{const c=e.target.closest('.np-card');if(!c||N.view!=='play'||D||e.pointerType==='mouse'&&e.button)return;D={i:+c.dataset.i,id:e.pointerId,x:e.clientX,y:e.clientY,on:false}});
  st.addEventListener('pointermove',e=>{if(!D||e.pointerId!==D.id)return;const dx=e.clientX-D.x,dy=e.clientY-D.y;
    if(!D.on){if(Math.hypot(dx,dy)<7)return;D.on=true;try{st.setPointerCapture(e.pointerId)}catch(_){}N.mv[D.i]=(N.mv[D.i]||0)+1;D.a={...N.at[D.i]};D.t=performance.now();npSel(D.i);N.els[D.i].classList.add('drag');npSnd('pick');
      const r=st.getBoundingClientRect();D.ox=r.left;D.oy=r.top}
    // it grows to pocket size and sits a little above his finger, so he can see it
    const g=N.geo,q=springX((performance.now()-D.t)/1000,.25,0),bx=e.clientX-D.ox-g.cw/2,by=e.clientY-D.oy-g.ch*(e.pointerType==='touch'?.78:.5);
    npSet(D.i,{x:lerp(D.a.x+dx,bx,q),y:lerp(D.a.y+dy,by,q),k:lerp(D.a.k,1.06,q)});D.p=pocketAt(bx+g.cw/2,by+g.ch/2);over(D.p)});
  const up=(e,no)=>{if(!D||e.pointerId!==D.id)return;const d=D;D=null;if(!d.on)return;eat=performance.now();over(-1);N.els[d.i].classList.remove('drag');if(NPG!==N)return;if(no||N.view!=='play'){npSel(-1);npMove(d.i);return}npTo(d.i,d.p)};
  st.addEventListener('pointerup',e=>up(e));st.addEventListener('pointercancel',e=>up(e,true));
  B.querySelector('.np').addEventListener('click',e=>{if(performance.now()-eat<80||NPG!==N)return;const t=e.target;
    if(t.closest('.np-q')){npSnd('pick');openSheet('How to play',b=>npHow(b));return}
    if(N.view==='count'){N.skip=true;return}
    const l=t.closest('.np-ln');if(l){npSel(-1);const i=+l.dataset.l;N.ln.forEach((x,k)=>x.classList.toggle('hot',k===i));NP_LINES[i].forEach((p,k)=>npHop(p,k*66));npSay(npSum(i));npSnd('pick');setTimeout(()=>l.classList.remove('hot'),1400);return}
    const b=t.closest('[data-np]');if(b){npAct(b);return}
    if(N.view!=='play')return;
    if(t.closest('.np-done')){npCount();return}
    const c=t.closest('.np-card'),k=t.closest('.np-pk');
    if(c){const i=+c.dataset.i,s=N.sel;if(s===i){if(N.G.pos[i]>=0)npTo(i,-1);else npSel(-1);return}if(s>=0&&N.G.pos[i]>=0){npTo(s,N.G.pos[i]);return}npSel(i);npSnd('pick');return}
    if(k){if(N.sel>=0)npTo(N.sel,+k.dataset.p);return}
    if(N.sel>=0)npSel(-1)})}
addEventListener('resize',()=>{if(NPG?.B.isConnected)npFit()});
// a hop: up 8% of its height and back, sin² so it starts and lands at rest
function npHop(p,delay=0){const i=NPG.G.pos.indexOf(p);if(i<0||RM)return;const e=NPG.els[i].firstElementChild,h=NPG.geo.ch*.08;wait(delay).then(()=>play(420,t=>{e.style.transform=t>=420?'':`translateY(${-h*Math.sin(Math.PI*t/420)**2}px)`}))}

/* ---------- counting up ---------- */
async function npCount(){const N=NPG,G=N.G,L=N.L,total=L.reduce((s,l)=>s+l.pts,0);if(N.view!=='play'||G.pos.filter(p=>p>=0).length<9)return;npSel(-1);N.view='count';N.skip=false;const box=N.B.querySelector('.np');box.classList.add('counting');
  const pause=async ms=>{for(let t=0;t<ms&&!N.skip&&NPG===N;t+=50)await wait(50)};N.run++;N.shown=0;npPut(0);let s=0,k=0;await pause(260);
  for(let i=0;i<6&&NPG===N&&!N.skip;i++){const l=L[i];N.ln[i].classList.add('hot');npSay(npSum(i)+(i?'':' <i>Tap to skip</i>'));
    if(l.pts){NP_LINES[i].forEach((p,j)=>npHop(p,j*66));npSnd('count',k++);buzz(10);s+=l.pts;npRoll(s,500);await pause(l.rules>1?1700:1300)}else await pause(500);N.ln[i].classList.remove('hot')} // long enough to read the sum
  N.ln.forEach(e=>e.classList.remove('hot'));if(NPG!==N||!N.B.isConnected)return;N.run++;N.shown=total;npPut(total);box.classList.remove('counting');npEnd(total)}
function npEnd(total){const N=NPG,G=N.G,st=npStars(G,total),day=N.mode==='day',better=total>G.top,rec=day&&total>NP.top&&NP.pages>0;N.view='end';
  if(day&&!G.top)NP.pages++;if(better)G.top=total;G.stars=Math.max(G.stars,st);if(day){NP.top=Math.max(NP.top,total);NP.pct=Math.max(NP.pct,Math.round(total/G.best*100));npSave()}
  const won=npPrize(G),next=G.at.find(a=>a>total),pct=Math.round(total/G.best*100);
  const say=won?'You won a dream pack!':rec?'Your best score ever!':['Good start!','One star!','Two stars!','Three stars!'][st];
  const more=total>G.best?`You beat the app! Its best page scored ${npNum(G.best)}.`:total===G.best?'That is the best page the app could find!':next&&day&&!G.won&&next<=G.at[1]&&st===1?`${next-total} more points wins a dream pack.`:next&&(st||!day||G.won)?`${next-total} more points for ${['one star','two stars','three stars'][G.at.indexOf(next)]}.`:next?`Reach ${G.at[1]} points to win a dream pack.`:`That is ${pct}% of the best page.`;
  const en=N.B.querySelector('.np-end');en.innerHTML=`<div class="np-res"><span class="np-3">${[1,2,3].map(k=>npStar(k<=st)).join('')}</span><b>${say}</b><p>${more}</p></div>
    <div class="np-btns">${won?`<button class="np-b gold" data-np="pack">Open my pack</button>${total>=G.best?'<button class="np-b" data-np="prac">Practice page</button>':'<button class="np-b" data-np="on">Keep improving</button>'}`:total>=G.best?'<button class="np-b gold" data-np="prac">Play a practice page</button><button class="np-b" data-np="on">Back to my page</button>':`<button class="np-b gold" data-np="on">Improve my page</button><button class="np-b" data-np="best">Show the best page</button>`}</div>`;
  npPanel(true);npSay(`<b>${npNum(total)} points</b>${pct>100?'':`${pct}% of the best page, ${npNum(G.best)}`}`);
  en.querySelectorAll('.np-star.on').forEach((e,k)=>e.animate?.([{transform:'scale(0)'},{transform:'scale(1)'}],{duration:RM?0:560,delay:RM?0:120+k*130,fill:'backwards',easing:getComputedStyle(document.documentElement).getPropertyValue('--sp-lift')||'ease-out'}));
  if(st)for(let k=0;k<st;k++)setTimeout(()=>npSnd('star'),160+k*130);
  if(won||total>=G.best){const r=en.getBoundingClientRect();setTimeout(()=>{if(NPG!==N||document.hidden)return;sfx('level');buzz([20,40,30]);fxPop(document.body,innerWidth/2,Math.min(innerHeight-120,r.top+50),['#ffd23f','#ffffff','#a55bff','#5bd8ff'],50,.8)},RM?0:420)}}
// the result slides up over the tray like a slip of paper, and back down
function npPanel(on){const en=NPG.B.querySelector('.np-end'),box=NPG.B.querySelector('.np');if(on){en.hidden=false;en.style.transition='none';en.style.clipPath='inset(0 0 100% 0)';en.style.transform='translateY(40px)';void en.offsetWidth;en.style.transition='';en.style.clipPath='inset(0 0 0 0)';en.style.transform='none'}else en.hidden=true;box.classList.toggle('ended',on);const st=NPG.B.querySelector('.np-stage');st.style.minHeight=on?en.offsetTop+en.offsetHeight+'px':''}
function npAct(b){const N=NPG,k=b.dataset.np;npSnd('pick');
  if(k==='on'){npPanel(false);N.view='play';npSay()}
  else if(k==='pack')openDream();
  else if(k==='prac'){const G=npGame('practice '+Date.now()+Math.random());if(G)npStart(N.B,G,'prac')}
  else if(k==='best'){ // seeing the answer ends today's puzzle, so ask once
    if(N.mode==='day'&&!N.G.ended&&!b.classList.contains('sure')){b.classList.add('sure');b.textContent=N.G.won?'Tap again to see it':'Tap again to finish today';npSay(`<b>This ends today's puzzle</b>${N.G.won?'Your pack and score are safe.':'You can still win a pack if you keep trying.'}`);return}npBest()}}
function npBest(quiet){const N=NPG,G=N.G,mine=G.top;N.view='best';N.sel=-1;if(N.mode==='day'&&!G.ended){G.ended=1;npSave()}
  N.G={...G,pos:G.hand.map((_,i)=>G.sol.indexOf(i))};npDraw(); // a copy, so his own page stays as he left it
  if(quiet){N.els.forEach((_,i)=>npSet(i,npHome(i)));N.shown=G.best;npPut(G.best)}else{N.els.forEach((_,i)=>npMove(i,i*33));npRoll(G.best,900);npSnd('line',3)}
  const en=N.B.querySelector('.np-end');en.innerHTML=`<div class="np-res"><b>The best page: ${npNum(G.best)}</b><p>${mine?`Your best was ${npNum(mine)}. `:''}Tap a sum to see how it scores.${N.mode==='day'?' A new puzzle comes tomorrow.':''}</p></div><div class="np-btns"><button class="np-b gold" data-np="prac">Play a practice page</button></div>`;npPanel(true);
  npSay(`<b>The best page we found</b>${mine>=G.best?'You matched it!':'Can you see why it works?'}`)}
/* ---------- how to play ---------- */
function npHow(body,first){const n=(a,b)=>`<span class="np-mini"><b>${a}</b>${b?`<em>${b}</em>`:''}</span>`,ty=t=>`<span class="np-mini t" style="--c:${T[t][0]}">${TYPE_IC[t]}</span>`,rule=(k,t,p,ex,pts)=>`<div class="np-rule"><i class="${k}">${NP_IC[k]}</i><div><b>${t}</b><p>${p}</p><span class="np-ex">${ex}</span></div><strong>+${pts}</strong></div>`;
  body.innerHTML=`<div class="np-how"><p class="np-lead">Fill a binder page with nine of your cards. Every row and every column can score.</p>
    ${rule('trio','Trio','Three cards that share a type.',ty('fire')+ty('fire')+ty('fire'),NP_PTS.trio)}
    ${rule('climb','Climb','Pokédex numbers that go up, left to right or top to bottom.',n('#7')+'<u>›</u>'+n('#25')+'<u>›</u>'+n('#94'),NP_PTS.climb)}
    ${rule('hund','Hundred','HP that adds up to exactly 100, 200, 300 and so on.',n('60','HP')+'<u>+</u>'+n('110','HP')+'<u>+</u>'+n('130','HP')+'<u>= 300</u>',NP_PTS.hund)}
    <div class="np-x"><b>Two at once? Double points.<br>All three? Triple!</b><p>Trio 30 + climb 20 + hundred 50 = 100, and 100 × 3 = <strong>300</strong></p></div>
    <p class="np-lead s">Bonus: three numbers in a row, like 4, 5, 6, is worth ${NP_PTS.run} instead of ${NP_PTS.climb}.</p>
    <p class="np-lead s">Two stars wins a dream pack, once a day. You can change your page as often as you like.</p>
    ${first?'<button class="cta np-go">Deal my cards</button>':NP.pages?`<div class="np-recs"><span><b>${npNum(NP.top)}</b>best score</span><span><b>${Math.min(100,NP.pct)}%</b>closest to best</span><span><b>${NP.pages}</b>page${NP.pages===1?'':'s'}</span><span><b>${NP.wins}</b>pack${NP.wins===1?'':'s'} won</span></div>`:''}</div>`;
  const go=body.querySelector('.np-go');if(go)go.onclick=()=>{NP.seen=1;npSave();npOpen(body);$('#sheet').scrollTop=0}}

/* ---------- a tile on the Trainer page (its group, colours and Pokémon are set in trainer.js as pc-nine) ---------- */
if(typeof tpBuild==='function'){const _tbNp=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-nine'))g.insertAdjacentHTML('beforeend',`<button class="pcard pc-nine" data-fn="openNine"><b>Nine Pocket</b><span>${NP.wonDay===today()?'Won today':'Today\'s puzzle is ready'}</span></button>`);_tbNp()}}

/* ---------- on the home screen: a card in the Today deck, on top until he has won today's pack ---------- */
(function(){const tr=$('#tdTrack');if(!tr)return;const s=document.createElement('div');s.className='td-slide';s.dataset.for='npBox';s.setAttribute('aria-label','Nine Pocket');s.innerHTML='<div id="npBox"></div>';tr.prepend(s)})();
function npHomeCard(){const b=$('#npBox');if(!b)return;const D=NP.day?.d===today()?NP.day:null,on=DEX.length&&Object.keys(own).length;
  const h=!on?'':`<button class="np-home" data-fn="openNine"><span class="np-hp" aria-hidden="true">${['fire','fire','fire','water','grass','electric','psychic','water','dragon'].map(t=>`<i style="--c:${T[t][0]}"></i>`).join('')}</span><span class="np-ht"><b>Nine Pocket</b><small>${D?.won?'You won today\'s dream pack!':D?.ended?'Today\'s puzzle is finished.':'Fill a page with nine cards. A good score wins a dream pack.'}</small>${D?.top?`<span class="np-hs">${npNum(D.top)} points ${[1,2,3].map(k=>npStar(k<=D.stars)).join('')}</span>`:''}<em>${D?.ended?'A new one tomorrow':D?.top?'Improve my page':'Play today\'s puzzle'}</em></span></button>`;
  if(b._h===h)return;b._h=h;b.innerHTML=h;if(typeof tdSync==='function')tdSync();
  if(on&&!D?.won&&!npHomeCard.up&&typeof tdDeckFront==='function'){npHomeCard.up=1;tdDeckFront(b.parentElement);const g=$('.td-slide[data-for="giftBox"]');if(prof.giftDay!==today()&&g&&!g.classList.contains('empty'))tdDeckFront(g)}} // the daily gift still goes first
{const _rhNp=renderHome;renderHome=function(){_rhNp();npHomeCard()}}
if(DEX.length)npHomeCard();
