'use strict';
/* tcgplay.js: the practice table for the real card game (rules in tcgrules.js), with a coach who explains every step.
   WHY: Matt and Arthur have the cards but don't know the game. So the first thing here is a real game with somebody next to
   you saying what you can do and why, using Arthur's own cards wherever the rules can be played properly.
   THREE WAYS: against the app, two people passing one phone (hands stay hidden), and tcgtable.js for real cards on a real table.
   JOURNEY (MeFit: one object, no fades): a card is one element from the deck to the hand to the table to the discard pile. It
     is never swapped for another picture: kgWhere() says where every card belongs, kgDraw() flies it there on an arc.
   STEPS: kgDo() returns events with a copy of the game at each moment. kgShow() plays them one by one.
   COACH: kgThink() picks a sensible move, KG_WHY says why, and what to tap glows. The first time something new happens (a coin,
     Weakness, a Knock Out…) the coach stops and explains it once (KG_NEW). Off = tap the coach for a hint.
   No XP, coins or packs: it is for learning. BATTERY: nothing loops. Names start kg or KG. Loads after nums.js. */

const KG_KEY='pokedex.table.v1';
let KS={opp:'',len:3,mode:'app',type:'',coach:1,level:'gentle',seen:{},save:null,rec:[0,0]};try{Object.assign(KS,JSON.parse(localStorage.getItem(KG_KEY)||'{}'))}catch(e){}
const kgKeep=()=>{try{localStorage.setItem(KG_KEY,JSON.stringify(KS))}catch(e){}};
if(typeof startFresh==='function'){const _sfKg=startFresh;startFresh=function(){localStorage.removeItem(KG_KEY);localStorage.removeItem('pokedex.realtable.v1');return _sfKg()}}
let KG_ALL=null;
async function kgLoad(){if(KG_ALL)return KG_ALL;const r=await fetch('playcards.txt?v=1');if(!r.ok)throw 0;return KG_ALL=kgParse(await r.text())}

/* ---------- small pictures and words ---------- */
const KG_COL={G:['#5fcf5a','#1c6b2c'],R:['#ff8a45','#b3260f'],W:['#52b4ff','#1554b8'],L:['#ffd93b','#c48a00'],P:['#d58bff','#6d2bb0'],F:['#e08a52','#8a3a16'],D:['#6d7c9c','#1c2438'],M:['#c2cedd','#66768c'],C:['#f4f4ee','#a9adb8'],Y:['#ff9ad0','#b83c84'],N:['#d8bf57','#6f5a12']};
const KG_GL={G:'M5 19C4 9 10 4 20 4c0 10-5 16-13 15l5-7-7 7z',R:'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z',W:'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z',L:'M14 2L5 13h5l-2 9 10-12h-6z',P:'M12 5c5 0 9 4 10 7-1 3-5 7-10 7S3 15 2 12c1-3 5-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  F:'M6 9V6h3v3h1V4h3v5h1V5h3v5h1V7h2v8a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6V9z',D:'M16 3a9.500 9.500 0 1 0 5 13A8 8 0 0 1 16 3z',M:'M12 2l9 5v10l-9 5-9-5V7zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',C:'M12 2l3 7 7 .500-5.500 4.500 2 7.500L12 17l-6.500 4.500 2-7.500L2 9.500 9 9z',Y:'M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z',N:'M12 2l4 5-1 4 5 1-3 4 1 6-6-4-6 4 1-6-3-4 5-1-1-4z'};
const kgPip=(t,x='')=>`<i class="kg-pip t${t} ${x}" role="img" aria-label="${KG_EN[t]} Energy"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${KG_GL[t]}"/></svg></i>`;
const kgCost=(a,m)=>{if(!a.c)return '<span class="kg-cost"><small>Free</small></span>';const have=m?m.en.map(e=>e.c):null;const hit=[...a.c].map(()=>false);
  if(have){const h=[...have];[...a.c].forEach((c,i)=>{if(c!=='C'){const j=h.indexOf(c);if(j>=0){h.splice(j,1);hit[i]=true}}});[...a.c].forEach((c,i)=>{if(c==='C'&&h.length){h.pop();hit[i]=true}})}
  return `<span class="kg-cost">${[...a.c].map((c,i)=>kgPip(c,have&&!hit[i]?'miss':'')).join('')}</span>`};
const kgBadWord={z:'falls Asleep',p:'is Paralyzed',c:'is Confused',k:'is Poisoned',b:'is Burned'},kgBadIs={z:'Asleep',p:'Paralyzed',c:'Confused',k:'Poisoned',b:'Burned'};
const kgBadTip={z:'Asleep: it can’t attack or retreat. Flip a coin after every turn. Heads wakes it up.',p:'Paralyzed: it can’t attack or retreat on its next turn. Then it wears off.',c:'Confused: flip a coin before it attacks. Tails, and it does nothing but hurt itself for 30.',k:'Poisoned: it takes 10 damage after every turn.',b:'Burned: it takes 20 damage after every turn, then a coin flip. Heads puts the fire out.'};
// what an attack does, in plain words
function kgSays(a){const W=o=>{const v=parseInt(o.slice(1))||0,k=o[0],nm=kgBadIs[o[1]];
  if(k==='f'||k==='j'){const w=o[1]==='o'?'the other Pokémon loses an Energy':`the other Pokémon is ${nm}`;return k==='f'?`Flip a coin. Heads: ${w}.`:w[0].toUpperCase()+w.slice(1)+'.'}
  if(k==='n'){const [x,y]=o.slice(1).split('.');return `Flip ${x} coins. ${y} more damage for each heads.`}
  return {s:`It also hurts itself for ${v}.`,m:v?`Flip ${v===1?'a coin':v+' coins'}. ${a.d} damage for each heads.`:`Keep flipping until tails. ${a.d} damage for each heads.`,h:`Heals ${v} damage from itself.`,u:`Flip a coin. Heads: ${v} more damage.`,t:'Flip a coin. Tails: nothing happens.',w:`It takes ${v} less damage next turn.`,
    e:v===9?'Then it loses all its Energy.':`Then it loses ${v===1?'an':v} Energy.`,r:'The other Pokémon can’t retreat next turn.',d:`Draw ${v===1?'a card':v+' cards'}.`,x:'It can’t attack on your next turn.',a:`${v} damage to any one of their Pokémon.`,B:`${v} damage to one of their Benched Pokémon.`,G:'Shields don’t stop it.',R:'Resistance doesn’t count.',
    S:v?'You may swap it with one on your Bench.':'Then swap it with one on your Bench.',g:'Flip a coin. Heads: nothing can hurt it next turn.',C:`${v} more damage for every 10 damage on itself.`,D:`${v} more damage for every 10 damage on the other Pokémon.`,E:`${v} more damage for each Energy on the other Pokémon.`,T:`${v} more damage for each ${KG_EN[o.slice(-1)]} Energy it has.`,O:`${v} more damage for each Pokémon on their Bench.`,
    H:`${v} more damage if the other Pokémon is already hurt.`,I:`${v} more damage if it is hurt itself.`,V:`${v} more damage if the other Pokémon has evolved.`}[k]||''};return a.o.map(W).join(' ')}

/* ---------- what the coach says ---------- */
const kgN=(G,u)=>{for(const P of G.P){const m=kgAll(P).find(x=>x.u===u);if(m)return kgMon(G,m).n;const c=[...P.hand,...P.disc].find(x=>x.u===u);if(c&&c.k==='m')return G.D[c.c].n;for(const q of kgAll(P)){const o=q.under.find(x=>x.u===u);if(o)return G.D[o.c].n}}return 'it'};
const KG_WHY={
  start:(G,m)=>`Choose who fights first. I’d pick ${kgN(G,m.act)}. The others wait on your Bench.`,
  evolve:(G,m)=>`Evolve ${kgN(G,m.on)} into ${kgN(G,m.u)}! More HP and better attacks. Tap ${kgN(G,m.u)} in your hand.`,
  bench:(G,m)=>`Put ${kgN(G,m.u)} on your Bench. If your Active Pokémon is Knocked Out, you need somebody to take over.`,
  nest:()=>'Play Nest Ball. It fetches a Basic Pokémon from your deck.',
  enAct:(G,m)=>`Give ${kgN(G,m.on)} an Energy. Attacks cost Energy, and you can add one every turn.`,
  enBench:(G,m)=>`Give your Energy to ${kgN(G,m.on)} on the Bench, so it’s ready when you need it.`,
  retr:()=>'No Energy in your hand. Energy Retrieval gets some back for you.',
  boss:(G,m)=>`Play Boss’s Orders to drag out ${kgN(G,m.on)}. You can Knock it Out right now!`,
  nemona:()=>'Play Nemona and draw 3 cards. More cards, more choices.',prof:()=>'Your hand is nearly empty. Professor’s Research gives you 7 new cards.',
  potion:(G,m)=>`${kgN(G,m.on)} is hurt. A Potion takes 30 damage off.`,
  switch:(G,m)=>`Play Switch to bring in ${kgN(G,m.on)}. It’s ready to attack.`,
  run:(G,m)=>`Tap Attack or swap, then swap to ${kgN(G,m.on)}. That is called retreating.`,
  ko:(G,m)=>`Attack with ${kgMon(G,G.P[G.me].act).a[m.i].n}. That could be a Knock Out!`,
  attack:(G,m)=>`Nothing else to do first, so attack with ${kgMon(G,G.P[G.me].act).a[m.i].n}! Attacking ends your turn.`,
  endFirst:()=>'Whoever goes first can’t attack on the very first turn. Tap End turn.',
  end:G=>{const m=G.P[G.me].act;return m.zz==='z'||m.zz==='p'?`${kgMon(G,m).n} is ${kgBadIs[m.zz]} and can’t attack. End your turn.`:`${kgMon(G,m).n} hasn’t got enough Energy to attack yet. End your turn.`},
  promote:(G,m)=>`Your Active Pokémon is out. I’d send ${kgN(G,m.on)} next.`,swap:(G,m)=>`Who comes in? I’d pick ${kgN(G,m.on)}.`,stay:()=>'You can swap, or stay where you are. I’d stay.',
  snipe:(G,m)=>`Pick who gets hit. I’d go for ${kgN(G,m.on)}.`,prize:()=>'Take a Prize card. Pick any one, they’re face down.',first:()=>'You won the coin flip! Going second lets you attack straight away. Going first means you set up sooner.'};
// said once, the first time it happens. {title, words}
const KG_NEW={
  start:['Your first hand','You draw 7 cards. Start with a Basic Pokémon in the Active Spot: that one does the fighting. Up to 5 more Basics wait on the Bench.'],
  prizes:['Prize cards','These are yours, face down. Knock Out a Pokémon and you take one. Take them all and you win!'],
  turn:['Your turn','You always start by drawing a card. Then do as much as you like: bench, evolve, one Energy, Trainer cards. Attack last, because it ends your turn.'],
  weak:['Weakness: double damage!','Every Pokémon has a type it is weak to. It is printed at the bottom of the card. Hit it with that type and the damage doubles.'],
  res:['Resistance: less damage','This Pokémon is good at standing up to that type. The number at the bottom of the card, usually 30, comes off the damage.'],
  ko:['Knocked Out!','When the damage reaches a Pokémon’s HP, it goes to the discard pile with everything attached to it. The other player takes a Prize card.'],
  ex:['A big one!','Pokémon ex and V are strong, but there’s a catch. When one is Knocked Out the other player takes 2 Prize cards. For a Mega Evolution ex it’s 3!'],
  again:['No Basic Pokémon','A hand without a Basic Pokémon can’t start. So you show it, shuffle it back and draw 7 more. The other player gets an extra card. It’s called a mulligan.'],
  coin:['Coin flip','Some attacks need a coin. In a real game you can use any coin, or a dice: even is heads, odd is tails.'],
  evolve:['Evolved!','The new card goes on top. It keeps its Energy and its damage, and anything like Poison is cured. You can’t evolve a Pokémon on the turn it arrives.'],
  sup:['Supporter card','Supporters are strong, so you can only play one each turn. Item cards have no limit.'],
  run:['Retreating','You can swap your Active Pokémon once a turn by paying Energy. The price is at the bottom right of the card. Its damage stays.'],
  z:['Asleep',kgBadTip.z.slice(8)],p:['Paralyzed',kgBadTip.p.slice(11)],c:['Confused',kgBadTip.c.slice(10)],k:['Poisoned',kgBadTip.k.slice(10)],b:['Burned',kgBadTip.b.slice(8)]};
for(const k of 'zpckb')KG_NEW[k][1]=KG_NEW[k][1][0].toUpperCase()+KG_NEW[k][1].slice(1)+' Moving to the Bench or evolving cures it.';

/* ---------- the table ---------- */
let KT=null; // the table on screen: {ov,G,view,el:Map,at:Map,sel,busy,two}
const kgMe=()=>(prof.name||'').trim()||'Player 1',kgOpp=()=>KS.mode==='two'?(KS.opp.trim()||'Player 2'):'Rival';
const kgIds=()=>new Set(allCards().map(c=>c.id));
async function kgStart(from,save){if(KT||busy||catching)return;let all;try{all=await kgLoad()}catch(e){toast('Can’t get the cards just now. Is the internet on?');return}if(KT)return;
  let G=save;if(!G){const mine=kgIds(),n=kgMine(all,mine),T='GRWLPFDM',t=KS.type||Object.keys(n).sort((a,b)=>n[b]-n[a])[0]||'R',size=KS.len>=6?60:40;
    // the other deck is never the type that yours is weak to, or weak to yours, so nobody starts with a head start
    const strong={G:'WF',R:'GM',W:'RF',L:'W',P:'F',F:'LDM',D:'P',M:'PY'},o=[...T].filter(x=>x!==t&&!strong[t].includes(x)&&!strong[x].includes(t)),t2=o[Math.floor(Math.random()*o.length)];
    const A=kgDeck(all,t,size,mine),big=Math.max(...A.map(x=>x.k==='m'?x.card.px:1)),B=kgDeck(all,t2,size,KS.mode==='two'?mine:new Set(),Math.random,big);
    G=kgNew([A,B],KS.len,[kgMe(),kgOpp()]);G.two=KS.mode==='two';G.lv=KS.level;G.own=A.filter(x=>x.k==='m'&&mine.has(x.pic.replace('!',''))).length}
  const ov=document.createElement('div');ov.className='kg';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Practice game');ov.setAttribute('data-noswipe','');
  const side=s=>`<div class="kg-zone kg-prz ${s}"><span class="g"></span><b></b></div><button class="kg-zone kg-deck ${s}" data-pile="deck" aria-label="Deck"><span class="kg-bk"></span><b></b></button><button class="kg-zone kg-disc ${s}" data-pile="disc" aria-label="Discard pile"><span></span><b></b></button>`;
  ov.innerHTML=`<div class="kg-top"><button class="kg-x" aria-label="Stop playing"><span>×</span></button><span class="kg-who"></span><button class="kg-q" aria-label="Help">?</button></div><div class="kg-half o"></div><div class="kg-half m"></div>${side('o')}${side('m')}<div class="kg-slots"></div><div class="kg-cards"></div>
   <div class="kg-talk"><button class="kg-coach" aria-label="Ask the coach for a hint"></button><div class="kg-say" role="status" aria-live="polite"></div></div><div class="kg-acts"></div>`;
  document.body.appendChild(ov);KT={ov,G,view:0,el:new Map(),at:new Map(),sel:0,busy:true,on:true,shown:G};const no=prof.partner||25;ov.querySelector('.kg-coach').innerHTML=`<img src="${ART(no)}" alt="">`;
  const x=ov.querySelector('.kg-x');let sure=0;x.onclick=()=>{if(sure){kgClose();return}sure=setTimeout(()=>{sure=0;x.classList.remove('sure');x.firstChild.textContent='×'},3000);x.classList.add('sure');x.firstChild.textContent='Stop?'};
  ov.querySelector('.kg-q').onclick=()=>kgPanel(kgHelp());ov.querySelector('.kg-coach').onclick=()=>{const T=KT;if(!T||T.next)return;if(!T.busy){T.hint=1;kgPrompt()}};
  ov.addEventListener('click',kgTap);kgAwakeOn();kgSize();
  const b=from?.getBoundingClientRect?.(),X=b?.width?b.left+b.width/2:innerWidth/2,Y=b?.width?b.top+b.height/2:innerHeight/2;
  if(!RM)ov.animate([{clipPath:`circle(0px at ${X}px ${Y}px)`},{clipPath:`circle(${Math.hypot(innerWidth,innerHeight)}px at ${X}px ${Y}px)`}],{duration:620,easing:'cubic-bezier(.2,0,0,1)'});
  sfx?.('ball');if(save){KT.view=G.two?(G.wait?G.wait.p:G.me):0;if(G.two&&!G.over)await kgCover();await kgDraw(G,1);kgNext()}else{kgDraw(G,1);await kgSaid(`${esc(G.names[0])} against ${esc(G.names[1])}. ${G.own?`${G.own} of the Pokémon in ${G.two?'the first':'your'} deck are cards you own!`:'Let’s play!'}`,1700);
    if(!kgLive())return;const w=G.wait.p;await kgCoinShow(w===0,`Flipping a coin to see who picks. ${w===0?`Heads! ${esc(G.names[0])} picks.`:`Tails! ${esc(G.names[1])} picks.`}`);kgNext()}}
const kgLive=T=>KT&&KT.on&&(!T||T===KT);
let kgLock=null;function kgAwakeOn(){if(!KT||kgLock||!navigator.wakeLock||document.hidden)return;navigator.wakeLock.request('screen').then(l=>{if(!KT){l.release();return}kgLock=l;l.addEventListener('release',()=>{kgLock=null})}).catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(KT&&!document.hidden)kgAwakeOn()});
async function kgClose(){const T=KT;if(!T||!T.on)return;T.on=false;kgLock?.release?.().catch?.(()=>{});T.skip?.();
  if(!RM)await T.ov.animate([{clipPath:`circle(${Math.hypot(innerWidth,innerHeight)}px at 50% 50%)`},{clipPath:'circle(0px at 50% 50%)'}],{duration:300,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'}).finished.catch(()=>{});
  T.ov.remove();KT=null;if($('#sheet .kg-hub'))refreshSheet()}

/* SIZES. Going down the screen: bar 44, their Bench b, their Active a, the coach t, your Active a, your Bench b, your hand h,
   buttons 58. b = .62a and h = .84a, and there are 6 gaps of 7, so a = (space left − 42) ÷ (2 + 1.24 + .84). Cards are 63 × 88. */
function kgSize(){const T=KT;if(!T)return;const cs=getComputedStyle(T.ov),st=parseFloat(cs.paddingTop)||0,sb=parseFloat(cs.paddingBottom)||0,W=innerWidth,H=innerHeight,tk=H<700?74:88,w=Math.min(W,620),a=Math.max(60,Math.min((H-st-sb-44-58-tk-42)/4.08,w*.42)),b=a*.62,h=a*.84,x=W/2,g=7;
  const used=44+58+tk+2*a+2*b+h+6*g,p=Math.max(0,(H-st-sb-used)/6);let y=st+44+g+p/2;const L={a,b,h,x,w,x0:x-w/2,tk};L.ob=y+b/2;y+=b+g+p;L.oa=y+a/2;y+=a+g+p/2;L.t=y;y+=tk+g+p/2;L.ma=y+a/2;y+=a+g+p;L.mb=y+b/2;y+=b+g+p;L.hy=y+h/2;L.hTop=st+22;
  L.sx=Math.min(w*.36,a*1.35,w/2-6-a*.42);T.L=L;const s=T.ov.style;s.setProperty('--a',a+'px');s.setProperty('--b',b+'px');s.setProperty('--ty',L.t+'px');s.setProperty('--tk',tk+'px');s.setProperty('--tw',w+'px');
  for(const [c,yy] of [['o',L.oa],['m',L.ma]]){const z=(q,X)=>{const e=T.ov.querySelector(`${q}.${c}`);e.style.left=X+'px';e.style.top=yy+'px'};z('.kg-prz',x-L.sx);z('.kg-deck',x+L.sx-a*.2);z('.kg-disc',x+L.sx+a*.24)}
  T.ov.querySelector('.kg-half.m').style.top=L.t+tk/2+'px';T.ov.querySelector('.kg-half.o').style.height=L.t+tk/2+'px';
  T.ov.querySelector('.kg-slots').innerHTML=[['o',L.oa,L.ob],['m',L.ma,L.mb]].map(([c,A,B])=>`<i class="a ${c}" style="left:${x}px;top:${A}px"></i>`+[0,1,2,3,4].map(i=>`<i class="b ${c}" data-i="${i}" style="left:${kgBx(L,i)}px;top:${B}px"></i>`).join('')).join('');if(T.shown)kgDraw(T.shown,1)}
const kgBx=(L,i)=>L.x+(i-2)*Math.min(L.b*63/88+8,(L.w-24)/5);
addEventListener('resize',()=>{if(KT)kgSize()});

// where every card is: u → {x,y,h, r tilt, z, up face up?, show?, p, zone}. Cards that aren't shown sit in their pile, ready to fly out of it
function kgWhere(G){const L=KT.L,M=new Map(),v=KT.view;G.P.forEach((P,p)=>{const me=p===v,ay=me?L.ma:L.oa,by=me?L.mb:L.ob,put=(c,o)=>M.set(c.u,{p,r:0,z:1,up:true,show:false,...o,c});
  const dk={x:L.x+L.sx-L.a*.2,y:ay,h:L.a*.5,up:false,zone:'deck'},ds={x:L.x+L.sx+L.a*.24,y:ay,h:L.a*.5,zone:'disc'},pz={x:L.x-L.sx,y:ay,h:L.a*.3,up:false,zone:'prz'};
  P.deck.forEach(c=>put(c,dk));P.disc.forEach(c=>put(c,ds));P.prz.forEach(c=>put(c,pz));
  const n=P.hand.length,cw=L.h*63/88,stp=n>1?Math.min(cw+5,(L.w-20-cw)/(n-1)):0;
  P.hand.forEach((c,i)=>{const k=i-(n-1)/2;put(c,me?{x:L.x+k*stp,y:L.hy+Math.abs(k)*Math.abs(k)*.5,h:L.h,r:k*Math.min(1.6,14/n),z:20+i,show:!KT.hide,up:!KT.hide,zone:'hand'}:{x:L.x,y:L.hTop,h:L.b*.4,up:false,zone:'ohand'})});
  const mon=(m,x,y,h,z)=>{put(m,{x,y,h,z,show:true,zone:h===L.a?'act':'bench',mon:m});m.under.forEach(c=>put(c,{x,y,h,z:z-1,zone:'in'}));m.en.forEach(c=>put(c,{x,y:y+h*.3,h:h*.2,z:z+1,zone:'in'}))};
  if(P.act)mon(P.act,L.x,ay,L.a,8);P.bench.forEach((m,i)=>mon(m,kgBx(L,i),by,L.b,6))});return M}
function kgFace(G,c){if(c.k==='e')return `<span class="kg-en t${c.c}"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${KG_GL[c.c]}"/></svg><b>${KG_EN[c.c]}</b><small>Energy</small></span>`;
  const n=c.k==='t'?KG_TR[c.c][0]:G.D[c.c].n;return `<b class="nm">${esc(n)}</b><img src="${esc(kgImg(c.pic||(c.k==='t'?KG_TR[c.c][2]:'')))}" alt="${esc(n)}" draggable="false" onerror="this.remove()">`}
function kgMakeEl(G,u,w){const e=document.createElement('button');e.className='kg-c';e.dataset.u=u;e.innerHTML=`<span class="kg-fl fx-ov"><span class="kg-f ${w.c.k}">${kgFace(G,w.c)}</span><span class="kg-k"><span class="dr-back"></span></span></span><span class="kg-hp"></span><span class="kg-ens"></span><span class="kg-bad"></span>`;KT.ov.querySelector('.kg-cards').append(e);return e}
function kgPose(e,q){e.style.transform=`translate(${q.x}px,${q.y}px) translate(-50%,-50%) rotate(${q.r}deg) scale(${q.h/KT.L.a})`;e.firstChild.style.transform=q.f?`rotateY(${q.f}deg)`:''}
// HP, Energy and conditions on a Pokémon in play. Their size on screen stays the same on the Bench and in the Active Spot
function kgMarks(G,e,w){const m=w.mon,hp=e.children[1],en=e.children[2],bd=e.children[3];e.classList.toggle('play',!!m);e.style.setProperty('--k',KT.L.a/w.h);
  if(!m){if(hp.innerHTML)hp.innerHTML=en.innerHTML=bd.innerHTML='';const c=w.c;e.setAttribute('aria-label',c.k==='e'?KG_EN[c.c]+' Energy':c.k==='t'?KG_TR[c.c][0]:G.D[c.c].n);return}
  const c=kgMon(G,m),l=kgLeft(G,m),p=l/c.hp;hp.innerHTML=`<i style="--p:${p}" class="${p>.5?'':p>.25?'mid':'low'}"></i><b>${l}</b>`;const n=m.en.length;en.innerHTML=n>4?kgPip(m.en[0].c)+`<b>×${n}</b>`:m.en.map(x=>kgPip(x.c)).join('');
  bd.innerHTML=[m.zz,m.k&&'k',m.b&&'b'].filter(Boolean).map(k=>`<em class="${k}">${kgBadIs[k]}</em>`).join('');e.setAttribute('aria-label',`${c.n}, ${l} of ${c.hp} HP left, ${n} Energy${[m.zz,m.k&&'k',m.b&&'b'].filter(Boolean).map(k=>', '+kgBadIs[k]).join('')}`)}
async function kgDraw(G,quick){const T=KT;if(!T||!T.L)return;T.shown=G;const at=kgWhere(G),old=T.at,mv=[];T.at=at;
  for(const [u,w] of at){let e=T.el.get(u);if(!e&&!w.show)continue;const tg={x:w.x,y:w.y,h:w.h,r:w.r,f:w.up?0:180};
    if(w.show&&T.sel===u){tg.y-=w.h*.22;tg.r=0;tg.h*=1.06}
    if(!e){const o=old.get(u)||w;e=kgMakeEl(G,u,w);e.q={x:o.x,y:o.y,h:o.h,r:o.r,f:o.up?0:180};T.el.set(u,e);kgPose(e,e.q)}
    e.style.zIndex=T.sel===u?60:w.z;if(w.show)kgMarks(G,e,w);else e.classList.remove('play');const a=e.q,far=Math.hypot(tg.x-a.x,tg.y-a.y);if(far>.5||Math.abs(tg.h-a.h)>.5||a.f!==tg.f||Math.abs(a.r-tg.r)>.1||!w.show)mv.push({e,u,a:{...a},b:tg,far,gone:!w.show})}
  for(const [u,e] of T.el)if(!at.has(u)){e.remove();T.el.delete(u)}
  kgCounts(G);const end=()=>mv.forEach(m=>{m.e.q=m.b;kgPose(m.e,m.b);if(m.gone&&T.el.get(m.u)===m.e&&!T.at.get(m.u)?.show){m.e.remove();T.el.delete(m.u)}});
  if(!mv.length)return;if(quick||RM){end();return}
  mv.filter(m=>m.far>60).forEach(m=>{m.e.style.zIndex=70});const id=T.run=(T.run||0)+1,D=620+Math.min(6,mv.length-1)*50; // 3 frames apart
  await play(D,t=>{if(T.run!==id)return;mv.forEach((m,i)=>{const q=springX((t-Math.min(6,i)*50)/1000,SP.settle.T*.8,.06),p=m.far>innerHeight*.2?arcPoint(m.a,m.b,q,.16):{x:lerp(m.a.x,m.b.x,q),y:lerp(m.a.y,m.b.y,q)};m.e.q={x:p.x,y:p.y,h:lerp(m.a.h,m.b.h,q),r:lerp(m.a.r,m.b.r,q),f:lerp(m.a.f,m.b.f,q)};kgPose(m.e,m.e.q)})});
  if(T.run===id&&KT===T){end();mv.forEach(m=>{const w=T.at.get(m.u);if(w)m.e.style.zIndex=T.sel===m.u?60:w.z})}}
function kgCounts(G){const T=KT,q=s=>T.ov.querySelector(s);G.P.forEach((P,p)=>{const c=p===T.view?'m':'o',z=q('.kg-prz.'+c);if(z.dataset.n!==''+P.prz.length){z.dataset.n=P.prz.length;z.querySelector('.g').innerHTML='<i></i>'.repeat(P.prz.length);z.querySelector('b').textContent=P.prz.length?`${P.prz.length} Prize${P.prz.length>1?'s':''}`:'Prizes'}
    q(`.kg-deck.${c} b`).textContent=P.deck.length;q(`.kg-deck.${c}`).classList.toggle('no',!P.deck.length);q(`.kg-disc.${c} b`).textContent=P.disc.length||'';q(`.kg-disc.${c}`).classList.toggle('no',!P.disc.length)});
  const o=1-T.view;q('.kg-who').innerHTML=`<b>${esc(G.names[o])}</b> ${nmS(G.P[o].hand.length,'card')} in hand`}

/* ---------- talking ---------- */
const kgSpeak=(h,cls='')=>{const e=KT?.ov.querySelector('.kg-say');if(!e||e.dataset.h===h)return;e.dataset.h=h;e.className='kg-say '+cls;e.innerHTML=`<span class="mask"><span>${h}</span></span>`;riseIn(e)};
// words that stay long enough to read: 900 ms and 45 ms a letter, or until somebody taps
function kgSaid(h,ms){const T=KT;kgSpeak(h);const n=ms||Math.min(3600,900+h.replace(/<[^>]*>/g,'').length*(T.G.two||KS.coach?34:22));return new Promise(r=>{const t=setTimeout(()=>{T.skip=null;r()},n);T.skip=()=>{clearTimeout(t);T.skip=null;r()}})};
function kgActs(L){const e=KT.ov.querySelector('.kg-acts');e.innerHTML=L.map(([t,k,c,dis])=>`<button data-act="${k}" class="${c||''}" ${dis?'disabled':''}>${t}</button>`).join('')}
const kgPress=(L)=>new Promise(r=>{const T=KT;kgActs(L);T.next=k=>{T.next=null;kgActs([]);r(k)}});
async function kgTeach(k){if(!KS.coach||KS.seen[k]||!KG_NEW[k]||!kgLive())return;KS.seen[k]=1;kgKeep();const T=KT;kgSpeak(`<b>${KG_NEW[k][0]}</b> ${KG_NEW[k][1]}`,'new');T.ov.classList.add('teach');await kgPress([['Got it','ok','main']]);if(!kgLive(T))return;T.ov.classList.remove('teach');sfx?.('tap')}
async function kgCoinShow(h,words){const T=KT,c=document.createElement('div');c.className='kg-coin';c.innerHTML='<span><i class="h"></i><i class="t"></i></span>';c.style.top=T.L.t-52+'px'; /* 92 px coin, so it rests 6 px above the message instead of on it */T.ov.append(c);const s=c.firstChild,turn=(h?0:180)+1440;sfx?.('ball');
  await play(1050,t=>{const u=t/1050,q=GLIDE(u)*.35+u*.65;c.style.transform=`translate(-50%,-50%) translateY(${-Math.sin(Math.PI*u)*T.L.a*.9}px) scale(${lerp(.3,1,clamp01(u*5))})`;s.style.transform=`rotateX(${turn*q}deg)`});s.style.transform=`rotateX(${turn}deg)`;if(!kgLive(T))return;
  sfx?.(h?'bingo':'tap');buzz(15);if(!KS.seen.coin)await kgTeach('coin');if(kgLive(T))await kgSaid(words||`<b>${h?'Heads!':'Tails!'}</b>`,words?2000:900);if(!RM)await play(200,t=>{c.style.transform=`translate(-50%,-50%) scale(${1-EXIT(t/200)})`});c.remove()}

/* ---------- showing what happened ---------- */
const KG_COIN={confused:'It’s Confused. Heads: it attacks. Tails: it hurts itself.',tails:'Tails means the attack does nothing.',times:'Heads adds damage.',until:'Keep going until tails.',more:'Heads means more damage.',bad:'Heads and something nasty happens.',zap:'Heads takes away an Energy.',safe:'Heads and nothing can hurt it next turn.',burn:'Heads puts the fire out.',wake:'Heads and it wakes up.'};
async function kgShow(E){const T=KT;for(const ev of E){if(!kgLive(T))return;await kgOne(ev,T)}}
async function kgOne(v,T){const G=v.G,me=v.p===T.view,who=esc(G.names[v.p]??''),You=me&&!G.two?'You':who,s=me&&!G.two?'':'s',N=u=>esc(kgN(G,u)),e=()=>T.el.get(v.u),k=v.e;
  if(k==='first'){await kgSaid(`<b>${You} go${s==='s'?'es':''} first.</b> 7 cards each.`);return}
  if(k==='again'){await kgTeach('again');await kgSaid(`${You} had no Basic Pokémon, so ${me&&!G.two?'you draw':'they draw'} 7 new cards.`);return}
  if(k==='dealt'){T.hide=G.two;await kgDraw(G);return}
  if(k==='ready'){T.hide=G.two;await kgDraw(G);sfx?.('pop');return}
  if(k==='prizes'){T.hide=G.two;await kgDraw(G);sfx?.('flip');await kgTeach('prizes');return}
  if(k==='turn'){if(G.two&&T.view!==v.p){await kgDraw(G);await kgCover(v.p)}else if(!me||G.turn>1)await kgSaid(me&&!G.two?'<b>Your turn!</b>':`<b>${who}’s turn</b>`,800);if(!kgLive(T))return;T.hide=false;await kgDraw(G);return}
  if(k==='draw'){if(v.why!=='turn'&&!me)kgSpeak(v.why==='back'?`${who} takes back ${nmS(v.u.length,'Energy card')}.`:`${who} draws ${nmS(v.u.length,'card')}.`);if(v.why==='bonus')kgSpeak(`${You} draw${s} ${nmS(v.u.length,'extra card')} for that.`);sfx?.('flip');await kgDraw(G);if(v.why!=='turn'&&!me)await kgSaid(T.ov.querySelector('.kg-say').dataset.h,700);if(me&&v.why==='turn')await kgTeach('turn');return}
  if(k==='bench'){kgSpeak(me?(v.nest?`Nest Ball found <b>${N(v.u)}</b>.`:`<b>${N(v.u)}</b> joins your Bench.`):`${who} puts <b>${N(v.u)}</b> on the Bench.`);sfx?.('pop');await kgDraw(G);if(!me||v.nest)await kgSaid(T.ov.querySelector('.kg-say').dataset.h,900);return}
  if(k==='none'){await kgSaid('No Basic Pokémon left in the deck.');return}
  if(k==='energy'){if(!me)kgSpeak(`${who} gives <b>${N(v.on)}</b> an Energy.`);await kgDraw(G);sfx?.('tap');const o=T.el.get(v.on);kgPulse(o);if(!me)await kgSaid(T.ov.querySelector('.kg-say').dataset.h,900);return}
  if(k==='evolve'){kgSpeak(`<b>${N(v.was)} evolves into ${N(v.u)}!</b>`);await kgDraw(G);sfx?.('bingo');buzz(20);const c=kgMon(G,kgFind(G.P[v.p],v.u)),w=T.at.get(v.u);fxPop(T.ov,w.x,w.y,[KG_COL[c.t][0],'#ffffff','#ffe27a'],40,.9);kgPulse(e(),1.12);await kgSaid(`<b>${N(v.u)}</b> has ${c.hp} HP.`,1200);if(me)await kgTeach('evolve');return}
  if(k==='play'){const c=KG_TR[v.c];await kgReveal(G,v.u,v.c,!me);kgSpeak(`${You} play${s} <b>${esc(c[0])}</b>. ${me?'':c[3]}`);if(!me)await kgSaid(`${who} plays <b>${esc(c[0])}</b>. ${c[3]}`);await kgDraw(G);if(c[1]==='Supporter')await kgTeach('sup');return}
  if(k==='toss'){await kgDraw(G);return}
  if(k==='heal'){const w=T.at.get(v.u);sfx?.('bingo');await kgDraw(G);kgNum(w,'+'+v.n,'heal');await kgSaid(`<b>${N(v.u)}</b> heals ${v.n}.`,1000);return}
  if(k==='swap'){if(v.run)kgSpeak(`${You} retreat${s}${v.paid?` and pay${s} ${v.paid} Energy`:' for free'}. <b>${N(v.u)}</b> comes in.`);else kgSpeak(`<b>${N(v.u)}</b> is now the Active Pokémon.`);sfx?.('flip');await kgDraw(G);await kgSaid(T.ov.querySelector('.kg-say').dataset.h,1000);if(v.run)await kgTeach('run');return}
  if(k==='promote'){sfx?.('ball');kgSpeak(`${You} send${s} out <b>${N(v.u)}</b>.`);await kgDraw(G);await kgSaid(T.ov.querySelector('.kg-say').dataset.h,900);return}
  if(k==='attack'){T.atk={u:v.u,p:v.p};kgSpeak(`<b>${N(v.u)}</b> uses <b>${esc(v.n)}</b>!`);await kgSaid(T.ov.querySelector('.kg-say').dataset.h,900);return}
  if(k==='miss'){await kgSaid('The attack does no damage.');return}
  if(k==='coin'){kgSpeak(KG_COIN[v.why]||'');await kgSaid(KG_COIN[v.why]||'',900);if(kgLive(T))await kgCoinShow(v.h);return}
  if(k==='hit'){await kgSmack(G,v);return}
  if(k==='lose'){sfx?.('tap');await kgDraw(G);await kgSaid(`<b>${N(v.u)}</b> loses ${v.n===1?'an':v.n} Energy.`,900);return}
  if(k==='bad'){await kgDraw(G);sfx?.('tap');kgPulse(e(),.94);await kgSaid(`<b>${N(v.u)}</b> ${kgBadWord[v.k]}!`);await kgTeach(v.k);return}
  if(k==='cure'){await kgDraw(G);await kgSaid(`<b>${N(v.u)}</b> is no longer ${kgBadIs[v.k]}.`,1000);return}
  if(k==='note'){await kgSaid({stay:`<b>${N(v.u)}</b> can’t retreat next turn.`,rest:`<b>${N(v.u)}</b> needs a rest and can’t attack next turn.`,less:`<b>${N(v.u)}</b> takes ${v.n} less damage next turn.`,safe:`Nothing can hurt <b>${N(v.u)}</b> next turn!`}[v.w]);return}
  if(k==='ko'){const w=T.at.get(v.u);sfx?.('catch');buzz([40,40,60]);if(w)fxPop(T.ov,w.x,w.y,['#ffffff','#ffe27a','#ff6470'],60,1.1);const c=e();if(c&&!RM)play(500,t=>{c.firstChild.style.transform=`rotate(${springX(t/1000,.5,.15)*-9}deg)`});await kgSaid(`<b>${N(v.u)} is Knocked Out!</b> ${esc(G.names[1-v.p])} take${!G.two&&!me?'':''}${G.two||me?'s':'s'} ${nmS(v.n,'Prize card')}.`);await kgTeach('ko');if(v.n>1)await kgTeach('ex');return}
  if(k==='gone'){await kgDraw(G);return}
  if(k==='prize'){sfx?.('bingo');await kgDraw(G);if(!me)await kgSaid(`${who} takes a Prize card. ${G.P[v.p].prz.length?`${G.P[v.p].prz.length} to go.`:'That was the last one!'}`);return}
  if(k==='end'){if(!me)await kgSaid(`${who} ends the turn.`,800);return}
  if(k==='over'){await kgDraw(G);return}}
const kgPulse=(e,s=1.08)=>{if(e&&!RM)e.firstChild.animate([{transform:'scale(1)'},{transform:`scale(${s})`,offset:.35},{transform:'scale(1)'}],{duration:380,easing:'cubic-bezier(.2,0,0,1)'})};
function kgNum(w,t,c){if(!w)return;const e=document.createElement('span');e.className='kg-num '+(c||'');e.textContent=t;e.style.left=w.x+'px';e.style.top=w.y+'px';KT.ov.append(e);const up=KT.L.a*.3;if(RM){setTimeout(()=>e.remove(),900);return}
  play(1100,t=>{const q=springX(t/1000,SP.lift.T,SP.lift.b),o=t>900?1-EXIT((t-900)/200):1;e.style.transform=`translate(-50%,-50%) translateY(${-up*q}px) scale(${q*o})`}).then(()=>e.remove())}
// the attacker leans back 6%, hits at 260 ms, the number springs out and the HP drops
async function kgSmack(G,v){const T=KT,w=T.at.get(v.u),d=T.el.get(v.u),by=v.by&&T.el.get(v.by),bw=v.by&&T.at.get(v.by),t0=by?kgMon(G,[...G.P.flatMap(kgAll)].find(m=>m.u===v.by)||G.P[0].act||{c:0}).t:'';const col=v.s.includes('poison')?'#c063ff':v.s.includes('burn')?'#ff7a3d':t0?KG_COL[t0][0]:'#ff6470';
  if(by&&bw&&w&&!RM){const dx=(w.x-bw.x)*.3,dy=(w.y-bw.y)*.3,q0={...by.q};by.style.zIndex=75;let hit=false;const back=()=>{by.q=q0;kgPose(by,q0);by.style.zIndex=bw.z};const go=play(700,t=>{const u=clamp01(t/260),q=t<260?EXIT(u)+antic(u)*1.6:1-springX((t-260)/1000,.42,.05);kgPose(by,{...q0,x:q0.x+dx*q,y:q0.y+dy*q});if(!hit&&t>=260){hit=true;land()}}).then(back);await go}else land();
  function land(){sfx?.(v.n?'pop':'tap');buzz(v.n?[25]:8);kgDraw(G,1);if(v.n){fxPop(T.ov,w.x,w.y,[col,'#ffffff'],Math.min(60,14+v.n/4),.8);if(d&&!RM)d.firstChild.animate([0,-7,6,-4,2,0].map(x=>({transform:`translateX(${x}px)`})),{duration:380})}kgNum(w,v.n?'−'+v.n:'0',v.s.includes('weak')?'weak':'')}
  const n=esc(kgN(G,v.u)),x=v.s.includes('weak')&&v.s.includes('res')?` Weakness doubles it, then Resistance takes some off.`:v.s.includes('weak')?` <b>Double damage</b>, it’s weak to that type!`:v.s.includes('res')?` Resistance takes some off.`:v.s.includes('less')?' It was braced for that.':v.s.includes('safe')?' Nothing can hurt it this turn.':v.s.includes('tera')?' It’s safe on the Bench.':'';
  await kgSaid(v.s.includes('poison')?`Poison: <b>${n}</b> takes 10.`:v.s.includes('burn')?`Burn: <b>${n}</b> takes 20.`:v.s.includes('self')?`<b>${n}</b> hurts itself for ${v.n}.`:v.s.includes('muddle')?`<b>${n}</b> is so Confused it hurts itself for 30.`:v.n?`<b>${v.n} damage</b> to ${n}.${x}`:`No damage to ${n}.${x}`);
  if(v.s.includes('weak'))await kgTeach('weak');if(v.s.includes('res'))await kgTeach('res')}
// a Trainer card comes to the middle to be read, then goes to the discard pile
async function kgReveal(G,u,c,slow){const T=KT,L=T.L;let e=T.el.get(u);const o=T.at.get(u);if(!e){e=kgMakeEl(G,u,{c:{u,k:'t',c,pic:KG_TR[c][2]}});e.q={x:o?.x??L.x,y:o?.y??L.hTop,h:o?.h??L.b*.4,r:0,f:180};T.el.set(u,e)}e.style.zIndex=80;const a={...e.q},b={x:L.x,y:T.view===G.me?L.ma:L.oa,h:L.a*1.25,r:0,f:0};sfx?.('flip');
  await play(560,t=>{const q=springX(t/1000,SP.lift.T,SP.lift.b),p=arcPoint(a,b,q,.16);e.q={x:p.x,y:p.y,h:lerp(a.h,b.h,q),r:lerp(a.r,0,q),f:lerp(a.f,0,q)};kgPose(e,e.q)});if(!slow)await wait(350)}

/* ---------- whose move is it ---------- */
async function kgNext(){const T=KT;if(!kgLive(T))return;const G=T.G;KS.save=G.over||(G.wait&&G.wait.t==='first')?null:G;kgKeep();if(G.over){kgEnd();return}
  const p=G.wait?G.wait.p:G.me;
  if(!G.two&&p===1){T.busy=true;kgActs([]);await wait(420);if(!kgLive(T))return;kgRun(kgThink(G,G.lv==='gentle'));return}
  if(G.two&&G.wait&&G.wait.t==='start'){if(T.view!==p||T.hide){await kgCover(p);if(!kgLive(T))return;await kgDraw(G)}}
  if(G.wait&&G.wait.t==='start')await kgTeach('start');if(!kgLive(T))return;T.busy=false;T.pick=null;kgPrompt()}
async function kgRun(mv){const T=KT,G=T.G,was=G.wait;T.sel=0;T.busy=true;T.hint=0;kgActs([]);kgGlow();const E=kgDo(G,mv);if(!E){T.busy=false;await kgDraw(G);kgPrompt();return}await kgShow(E);if(kgLive(T)){await kgDraw(G);kgNext()}}
// two players: nobody sees the other hand
async function kgCover(p=KT.G.wait?KT.G.wait.p:KT.G.me){const T=KT,G=T.G,c=document.createElement('div');c.className='kg-cover';c.innerHTML=`<span class="kg-cball"></span><h3>Pass the phone to ${esc(G.names[p])}</h3><p>${esc(G.names[1-p])}, no peeking!</p><button class="cta">I’m ${esc(G.names[p])}. Show my cards</button>`;T.ov.append(c);
  const h=innerHeight;if(!RM)await c.animate([{clipPath:`inset(0 0 100% 0)`},{clipPath:'inset(0 0 0 0)'}],{duration:420,easing:'cubic-bezier(.2,0,0,1)'}).finished.catch(()=>{});T.hide=true;T.view=p;T.sel=0;kgSpeak('');await kgDraw(T.shown,1);
  await new Promise(r=>c.querySelector('button').onclick=r);sfx?.('ball');T.hide=false;if(!RM)await c.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(100% 0 0 0)'}],{duration:300,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'}).finished.catch(()=>{});c.remove()}

// what he can do now: words, glowing cards and buttons
function kgPrompt(){const T=KT,G=T.G;if(!T||T.busy)return;const W=G.wait,P=G.P[W?W.p:G.me],nm=G.two?esc(G.names[W?W.p:G.me])+': ':'',tip=KS.coach||T.hint;
  if(W){const s=tip?kgThink(G):null;
    if(W.t==='first'){kgSpeak(nm+KG_WHY.first());kgActs([['Go first','f1'],['Go second','f0','main']]);kgGlow();return}
    if(W.t==='start'){T.pick=T.pick||{act:0,bench:[]};const k=T.pick;if(!k.act)kgSpeak(nm+(tip?KG_WHY.start(G,s):'Tap a Basic Pokémon to be your Active Pokémon.'));else kgSpeak(`${esc(kgN(G,k.act))} is ready to fight. ${P.hand.some(x=>kgIsB(G,x)&&x.u!==k.act&&!k.bench.includes(x.u))&&k.bench.length<5?'Tap more Basic Pokémon for your Bench, then tap Ready.':'Tap Ready.'}`);
      kgActs(k.act?[['Start again','undo'],['Ready','ready','main']]:[]);kgGlow(P.hand.filter(x=>kgIsB(G,x)&&x.u!==k.act&&!k.bench.includes(x.u)).map(x=>x.u),tip&&!k.act?s.act:0);return}
    if(W.t==='prize'){kgSpeak(nm+(tip?KG_WHY.prize():'Take a Prize card.'));kgActs([]);kgGlow();kgPrizes(P,W);return}
    const L=W.t==='snipe'?(W.any?kgAll(G.P[1-W.p]):G.P[1-W.p].bench):P.bench;kgSpeak(nm+(tip?KG_WHY[s.why](G,s):W.t==='snipe'?'Tap who gets hit.':W.t==='promote'?'Tap the Pokémon you want to send out.':'Tap who comes in.'));kgActs(W.t==='swap'&&W.opt?[['Stay here','stay']]:[]);kgGlow(L.map(m=>m.u),tip&&s.on);return}
  const x=T.sel&&P.hand.find(c=>c.u===T.sel);
  if(x){const S=kgSpots(G,x),why=kgStuck(G,x),b=[['Put it back','back'],['Look closer','look']];const name=x.k==='e'?KG_EN[x.c]+' Energy':x.k==='t'?KG_TR[x.c][0]:G.D[x.c].n;
    if(why){kgSpeak(`<b>${esc(name)}.</b> ${why}`);kgActs(b);kgGlow();return}
    if(S[0]==='bench'){kgSpeak(`Put <b>${esc(name)}</b> on your Bench?`);kgActs([b[1],['Put on Bench','bench','main']]);kgGlow(['slot']);return}
    if(S[0]==='go'){kgSpeak(`<b>${esc(name)}.</b> ${KG_TR[x.c][3]}`);kgActs([b[1],['Play it','go','main']]);kgGlow();return}
    const only=S.length===1;kgSpeak(`<b>${esc(name)}.</b> ${x.k==='e'?'Tap the Pokémon that gets it.':x.k==='m'?`Tap ${esc(G.D[x.c].from)} to evolve it.`:KG_TR[x.c][3]+(x.c==='boss'?'':' Tap who.')}`);kgActs(b);const s=tip?kgThink(G):null;kgGlow(S,s&&s.u===x.u?s.on:only?S[0]:0);return}
  const s=tip?kgThink(G):null,can=kgCanAtk(G,P.act)&&kgMon(G,P.act).a.some(a=>!kgNeed(P.act,a)),atk=s&&(s.a==='attack'||s.a==='run');kgSpeak(s?KG_WHY[s.why](G,s):can?'Your move. Attacking ends your turn.':'Your move.');
  kgActs([['End turn','end',s&&s.a==='end'?'main':''],[can?'Attack or swap':'Active Pokémon','attack',atk||(!s&&can)?'main':'']]);kgGlow([],s&&!atk&&s.a!=='end'?s.u:0)}
function kgGlow(L=[],best){const T=KT,S=new Set(L);T.el.forEach((e,u)=>{e.classList.toggle('can',S.has(u));e.classList.toggle('tip',best===u)});const n=T.G.P[T.view].bench.length;T.ov.querySelectorAll('.kg-slots .b.m').forEach(i=>i.classList.toggle('can',S.has('slot')&&+i.dataset.i===n))}

function kgTap(e){const T=KT;if(!T||!T.on)return;const b=e.target.closest('[data-act]'),G=T.G;
  if(b&&T.next){T.next(b.dataset.act);return}
  if(e.target.closest('.kg-pan,.kg-cover,.kg-top,.kg-coach'))return;if(T.skip){T.skip();return}if(T.busy)return;
  const W=G.wait,P=G.P[W?W.p:G.me];
  if(b){sfx?.('tap');const k=b.dataset.act;if(k==='f1'||k==='f0'){kgRun({a:'first',me:k==='f1'});return}
    if(k==='undo'){T.pick=null;kgPreview();return}if(k==='ready'){const s=T.pick;T.pick=null;kgRun({a:'start',...s});return}
    if(k==='stay'){kgRun({a:'swap',on:0});return}if(k==='back'){T.sel=0;kgDraw(G);kgPrompt();return}
    if(k==='look'){kgLook(P.hand.find(x=>x.u===T.sel));return}if(k==='bench'){kgRun({a:'bench',u:T.sel});return}if(k==='go'){kgRun({a:'play',u:T.sel});return}
    if(k==='end'){const s=kgThink(G);if(KS.coach&&s.a==='attack'&&!T.sureEnd){T.sureEnd=1;kgSpeak('You can still attack this turn! Tap End turn again if you’re sure.');return}T.sureEnd=0;kgRun({a:'end'});return}
    if(k==='attack'){kgPanel(kgMonPanel(P.act,true));return}}
  T.sureEnd=0;const pile=e.target.closest('[data-pile]');if(pile&&!b){const mine=pile.classList.contains('m');if(pile.dataset.pile==='disc')kgPile(G.P[mine?T.view:1-T.view],mine);else kgSpeak(`${mine?'Your deck has':'Their deck has'} ${nmS(G.P[mine?T.view:1-T.view].deck.length,'card')} left. Run out and you lose!`);return}
  if(e.target.closest('.kg-slots .can')){kgRun({a:'bench',u:T.sel});return}
  const c=e.target.closest('.kg-c');if(!c){if(T.sel){T.sel=0;kgDraw(G);kgPrompt()}return}const u=+c.dataset.u,h=P.hand.find(x=>x.u===u);sfx?.('tap');
  if(W){if(W.t==='start'){const k=T.pick;if(!h||!k)return;if(!kgIsB(G,h)){kgSpeak(h.k==='m'?`${esc(kgN(G,u))} is an evolution. You can only start with Basic Pokémon.`:'Start with a Basic Pokémon. This card is for later.');return}
      if(!k.act)k.act=u;else if(k.act!==u&&!k.bench.includes(u)&&k.bench.length<5)k.bench.push(u);kgPreview();return}
    if(['promote','swap','snipe'].includes(W.t)&&c.classList.contains('can')){kgRun({a:W.t,on:u});return}
    kgInspect(u);return}
  if(h&&T.view===G.me){if(T.sel===u){const S=kgSpots(G,h);if(S[0]==='bench')kgRun({a:'bench',u});else if(S[0]==='go')kgRun({a:'play',u});else{T.sel=0;kgDraw(G);kgPrompt()}return}T.sel=u;kgDraw(G);kgPrompt();return}
  const x=T.sel&&P.hand.find(y=>y.u===T.sel);if(x&&kgSpots(G,x).includes(u)){kgRun({a:x.k==='e'?'energy':x.k==='m'?'evolve':'play',u:x.u,on:u});return}
  kgInspect(u)}
const kgInspect=u=>{const G=KT.G,m=G.P.flatMap(kgAll).find(x=>x.u===u);if(m)kgPanel(kgMonPanel(m,!G.wait&&m===G.P[G.me].act))};
// setting up: his choices are shown on the table before they are final
function kgPreview(){const T=KT,G=JSON.parse(JSON.stringify(T.G)),P=G.P[G.wait.p],k=T.pick;if(k){const f=u=>P.hand.find(x=>x.u===u);if(k.act)P.act=kgPut(f(k.act),0);P.bench=k.bench.map(u=>kgPut(f(u),0));P.hand=P.hand.filter(x=>x.u!==k.act&&!k.bench.includes(x.u))}kgDraw(G);kgPrompt()}

/* ---------- panels: they rise from the bottom ---------- */
function kgPanel(html,on){const T=KT;T.ov.querySelector('.kg-pan')?.remove();const p=document.createElement('div');p.className='kg-pan';p.innerHTML=`<div class="kg-shade"></div><div class="kg-box">${html}</div>`;T.ov.append(p);const box=p.querySelector('.kg-box');
  if(!RM)box.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:SP_MS.lift,easing:SP_CSS.lift});
  p.close=async()=>{if(p.gone)return;p.gone=1;if(!RM)await box.animate([{transform:'none'},{transform:'translateY(100%)'}],{duration:220,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'}).finished.catch(()=>{});p.remove()};
  p.addEventListener('click',async e=>{const b=e.target.closest('[data-pa]');if(b){sfx?.('tap');const [k,v]=b.dataset.pa.split(' ');if(on){on(k,v,p);return}if(k==='x')p.close();if(k==='atk'){await p.close();kgRun({a:'attack',i:+v})}if(k==='run'){p.close();T.sel=0;kgRunPick()}if(k==='coach'){KS.coach=KS.coach?0:1;kgKeep();b.textContent=KS.coach?'Coach tips: on':'Coach tips: off';if(!T.busy)kgPrompt()}if(k==='again'){KS.seen={};kgKeep();b.textContent='Done! The coach will explain everything again'}}
    else if(e.target.classList.contains('kg-shade')&&!on)p.close()});return p}
const kgBig=(pic,t)=>pic?`<span class="kg-big"><img src="${esc(kgImg(pic))}" alt=""></span>`:`<span class="kg-big">${t}</span>`;
function kgMonPanel(m,mine){const G=KT.G,c=kgMon(G,m),me=kgAll(G.P[KT.view]).includes(m),P=G.P[G.me],d=G.P[1-G.me].act,act=mine&&P.act===m&&!KT.busy,bad=[m.zz,m.k&&'k',m.b&&'b'].filter(Boolean),can=kgCanAtk(G,m);
  const stop=!act?'':kgFirstEver(G)?'Whoever goes first can’t attack on the very first turn.':m.zz==='z'||m.zz==='p'?'':m.no>=G.turn?`${c.n} is resting this turn and can’t attack.`:'';
  const rows=c.a.map((a,i)=>{const need=kgNeed(m,a),coin=a.o.some(o=>/^[mnuta]/.test(o)),b=a.d+(act&&d?kgPlus(G,a,m,d):0),h=act&&d&&!coin&&b?kgHit(G,a,m,d,b,a.o):null,sum=h?(h.n!==a.d?`${b}${h.s.includes('weak')?' × 2':''}${h.s.includes('res')?` − ${kgMon(G,d).rn}`:''}${h.s.includes('less')?` − ${d.less}`:''}${h.s.includes('safe')?' blocked':''} = <b>${h.n}</b>`:`<b>${h.n}</b>`)+` damage to ${esc(kgMon(G,d).n)}${h.n>=kgLeft(G,d)?'. Knock Out!':''}`:'';
    const t=kgSays(a),in_=`<span class="r1">${kgCost(a,m)}<b>${esc(a.n)}</b><em>${a.d||''}${a.o.some(o=>o[0]==='m')?'×':a.o.some(o=>/^[unCDETOHIV]\d/.test(o))?'+':''}</em></span>${t?`<span class="r2">${t}</span>`:''}${act&&can?`<span class="r3 ${need?'no':''}">${need?`Needs ${need} more Energy`:sum}</span>`:''}`;
    return act?`<button class="kg-atk" data-pa="atk ${i}" ${can&&!need?'':'disabled'}>${in_}</button>`:`<div class="kg-atk">${in_}</div>`}).join('');
  const run=act?`<button class="kg-run" data-pa="run" ${kgCanRun(G,P)?'':'disabled'}><b>Swap it out</b><span>${P.did.run?'You have already done this once this turn.':!P.bench.length?'Nobody on your Bench to swap with.':m.zz==='z'||m.zz==='p'?`It can’t retreat while it’s ${kgBadIs[m.zz]}.`:m.stay>=G.turn?'It can’t retreat this turn.':c.rc?`Retreating costs ${c.rc} Energy. ${m.en.length<c.rc?`It has ${m.en.length}.`:''}`:'Retreating is free.'}</span></button>`:'';
  return `<div class="kg-mp">${kgBig(m.pic)}<div class="kg-mi"><h3>${esc(c.n)}</h3><p class="kg-left"><b>${kgLeft(G,m)}</b> of ${c.hp} HP left</p><p>${['Basic Pokémon',`Evolves from ${esc(c.from)}`,`Evolves from ${esc(c.from)}`][c.st]}</p><p>${c.w?`Weak to ${kgPip(c.w)}`:'No Weakness'}${c.rt?` Resists ${kgPip(c.rt)} −${c.rn}`:''}</p>${c.px>1?`<p>Worth <b>${c.px} Prize cards</b></p>`:''}</div></div>${bad.map(k=>`<p class="kg-tip">${kgBadTip[k]}</p>`).join('')}${stop?`<p class="kg-tip">${stop}</p>`:''}<div class="kg-atks">${rows}${run}</div><button class="kg-done" data-pa="x">${act?'Not yet':'Close'}</button>`}
function kgLook(x){const G=KT.G;if(x.k==='m'){kgPanel(kgMonPanel(kgPut(x,0),false));return}const e=x.k==='e',t=e?null:KG_TR[x.c];
  kgPanel(`<div class="kg-mp">${kgBig(e?'':t[2],e?`<span class="kg-f e">${kgFace(G,x)}</span>`:'')}<div class="kg-mi"><h3>${e?KG_EN[x.c]+' Energy':esc(t[0])}</h3><p>${e?'Pokémon need Energy to attack and to retreat. You can add one each turn, and it stays on that Pokémon.':t[3]}</p>${e?'':`<p>${t[1]==='Supporter'?'<b>Supporter card.</b> Only one each turn.':'<b>Item card.</b> Play as many as you like.'}</p>`}</div></div><button class="kg-done" data-pa="x">Close</button>`)}
function kgPile(P,mine){const G=KT.G,L=[...P.disc].reverse();kgPanel(`<h3>${mine?'Your':'Their'} discard pile</h3><p>Used cards and Knocked Out Pokémon go here. Anyone can look.</p><div class="kg-dl">${L.map(c=>`<span class="kg-f ${c.k}">${kgFace(G,c)}</span>`).join('')||'<p>Nothing here yet.</p>'}</div><button class="kg-done" data-pa="x">Close</button>`)}
function kgPrizes(P,W){const T=KT;kgPanel(`<h3>${T.G.two?esc(T.G.names[W.p])+', take':'Take'} ${W.n>1?`${W.n} Prize cards`:'a Prize card'}</h3><p>${P.prz.length<=W.n?'This is your last one. You win!':'Nobody knows what they are. Pick one!'}</p><div class="kg-pz fx-ov">${P.prz.map((_,i)=>`<button data-pa="prize ${i}" aria-label="Prize card ${i+1}"><span class="dr-back"></span></button>`).join('')}</div>`,async(k,v,p)=>{if(p.gone)return;await p.close();kgRun({a:'prize',i:+v})})}
const kgRunPick=()=>{const T=KT,P=T.G.P[T.G.me];kgSpeak('Tap who comes in.');kgActs([['Never mind','no']]);T.busy=true;kgGlow(P.bench.map(m=>m.u));const f=e=>{const c=e.target.closest('.kg-c.can'),n=e.target.closest('[data-act=no]');if(!c&&!n)return;e.stopPropagation();T.ov.removeEventListener('click',f,true);T.busy=false;if(c)kgRun({a:'run',on:+c.dataset.u});else kgPrompt()};T.ov.addEventListener('click',f,true)};
const kgHelp=()=>`<h3>Quick help</h3><ul class="kg-help"><li><b>To win:</b> take all your Prize cards. You take one for each Knock Out.</li><li><b>Each turn:</b> draw, then bench, evolve, play Trainers and add <b>one</b> Energy. Attack last.</li><li><b>Tap any card</b> on the table to see it big.</li><li><b>Tap your coach</b> for a hint at any time.</li></ul><div class="kg-two"><button data-pa="coach">Coach tips: ${KS.coach?'on':'off'}</button><button data-pa="again">Explain everything again</button></div><p>If you stop now, you can carry on with this game later.</p><button class="kg-done" data-pa="x">Back to the game</button>`;

function kgEnd(){const T=KT,G=T.G,w=G.over.w,me=!G.two&&w===0,nm=w<0?'':esc(G.names[w]);kgActs([]);kgGlow();KS.save=null;if(!G.two&&w>=0)KS.rec[w]++;kgKeep();if(w>=0&&(G.two||me)){sfx?.('level');buzz([30,40,60]);fxPop(T.ov,innerWidth/2,innerHeight*.35,['#ffe27a','#ffffff','#ff6470','#7fa8ff'],110,1.3)}
  const why={prizes:`${nm} took the last Prize card.`,empty:`${esc(G.names[1-w]||'')} had no Pokémon left to send out.`,deck:`${esc(G.names[1-w]||'')} had no cards left to draw.`,tie:'You both finished at the same moment. In a real match you would play one more short game to settle it.'}[G.over.why];
  kgSpeak(w<0?'<b>It’s a draw!</b>':me?'<b>You win!</b>':G.two?`<b>${nm} wins!</b>`:'<b>Rival wins this one.</b>');
  kgPanel(`<h3 class="end">${w<0?'It’s a draw!':me?'You win!':G.two?`${nm} wins!`:'So close! Rival wins'}</h3><p>${why}</p>${!G.two?`<p>Games won: you ${KS.rec[0]}, Rival ${KS.rec[1]}</p>`:''}<p class="kg-tip">You just played by the real rules. The same steps work with real cards on a real table.</p><div class="kg-two"><button data-pa="more" class="main">Play again</button><button data-pa="fin">Finish</button></div>`,async(k,v,p)=>{if(k==='fin'){kgClose();return}if(k==='more'){T.on=false;T.ov.remove();KT=null;kgStart()}})}

/* ---------- the page: Play the card game ---------- */
function openCardGame(){openSheet('Play the card game',async body=>{body.classList.add('kg-hub');const hub=()=>{const mine=KG_ALL?kgMine(KG_ALL,kgIds()):{},T='GRWLPFDM',best=Object.keys(mine).sort((a,b)=>mine[b]-mine[a])[0]||'R',t=KS.type||best;
    const seg=(k,o)=>`<div class="kg-seg" role="group">${o.map(([v,l,s])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${String(KS[k])===String(v)}"><b>${l}</b><small>${s}</small></button>`).join('')}</div>`;
    body.innerHTML=`<p class="sub">Learn the real game by playing it. Your coach explains every step.</p>
     ${KS.save?`<button class="kg-res" id="kgRes"><b>Carry on with your game</b><span>${esc(KS.save.names[0])} against ${esc(KS.save.names[1])}, turn ${KS.save.turn||1}</span></button>`:''}
     <button class="cta" id="kgGo">${KS.rec[0]+KS.rec[1]||KS.save?'Start a new game':'Play my first game'}</button>
     <h3 class="tp-h">Who is playing?</h3>${seg('mode',[['app','Me and the app','One player'],['two','Two of us','Pass the phone']])}
     ${KS.mode==='two'?`<label class="fl">Who are you playing?<input id="kgOpp" maxlength="12" autocomplete="off" placeholder="Type their name" value="${esc(KS.opp)}"></label>`:seg('level',[['gentle','Gentle','It makes mistakes'],['full','Clever','It plays to win']])}
     <h3 class="tp-h">How long a game?</h3>${seg('len',[[3,'Short','3 Prize cards, 40 cards'],[6,'Real rules','6 Prize cards, 60 cards']])}
     <h3 class="tp-h">Pick your deck</h3><div class="kg-types" role="group">${[...T].map(x=>`<button data-k="type" data-v="${x}" aria-pressed="${x===t}">${kgPip(x)}<b>${KG_EN[x]}</b><small>${mine[x]?`${mine[x]} yours`:'Borrowed'}</small></button>`).join('')}</div>
     <p class="hint">Your own cards go in first, and borrowed ones fill the gaps. Cards with special Abilities aren’t in the practice game.</p>
     <h3 class="tp-h">Play with real cards</h3>
     <button class="vr-door" data-fn="openTable"><span class="kg-di">${kgPip('C')}</span><span><b>Table helper</b><small>Counts damage, flips the coin and tells you what to do next</small></span><span class="chev">›</span></button>
     <button class="vr-door" data-fn="openNeed"><span class="kg-di">${kgPip('W')}</span><span><b>What you need</b><small>Decks, a coin and something to count with</small></span><span class="chev">›</span></button>
     <button class="vr-door" data-fn="openLearn"><span class="kg-di">${kgPip('G')}</span><span><b>Read the rules</b><small>8 short steps and a quiz</small></span><span class="chev">›</span></button>`;
    const q=s=>body.querySelector(s);q('#kgGo').onclick=e=>{q('#kgOpp')?.blur();kgStart(e.currentTarget)};if(q('#kgRes'))q('#kgRes').onclick=e=>kgStart(e.currentTarget,KS.save);q('#kgOpp')?.addEventListener('input',e=>{KS.opp=e.target.value.slice(0,12);kgKeep()})};
  body.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;sfx?.('tap');const v=b.dataset.v;KS[b.dataset.k]=b.dataset.k==='len'?+v:v;kgKeep();const y=$('#sheet').scrollTop;hub();$('#sheet').scrollTop=y});
  hub();if(!KG_ALL)try{await kgLoad();if(body.isConnected)hub()}catch(e){}})}
function openNeed(){openSheet('What you need',body=>{body.innerHTML=`<p class="sub">To play the real game at a table, get these together.</p>
  <ol class="kg-need"><li><b>Two decks of 60 cards.</b> One each. A pile of cards from packs usually won’t work, because a deck needs the right mix of Basic Pokémon, evolutions, Trainers and Energy.</li><li><b>A coin.</b> Any coin, or a dice: even is heads, odd is tails.</li><li><b>Something to count damage.</b> Dice, counters or coins. Or use the Table helper.</li><li><b>A flat space</b> with room for five Benched Pokémon each.</li></ol>
  <h3 class="tp-h">The easy way to get two decks</h3><p>Buy one box made for learning, so nobody has to build a deck first.</p><ul class="kg-need"><li><b>Battle Academy</b> has three ready 60-card decks, a two-player board and step-by-step guides.</li><li><b>My First Battle</b> has mini decks and simpler, shorter games, for ages 6 and up.</li></ul>
  <h3 class="tp-h">Or make one from your cards</h3><p>The Deck builder checks a deck against the rules for you.</p><button class="cta" data-fn="openDecks">Open the Deck builder</button>`})}

/* ---------- Trainer page tile (TP_TILES in trainer.js gives it its room and Pokémon) ---------- */
const _tbKg=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-cardgame'))g.insertAdjacentHTML('beforeend','<button class="pcard pc-cardgame" data-fn="openCardGame"><b>Play the card game</b><span>Learn the real game with a coach</span></button>');_tbKg()};
