'use strict';
/* clash.js: Number Clash, a game for two people sharing one phone. It lies flat on the table and turns into a Poké Ball:
   the red half belongs to him, the white half to whoever sits opposite, and the button in the middle belongs to both.
   THE GAME: cards from his own collection are dealt, one each per round. The player whose turn it is sees their card, picks
   one of its six numbers, and says whether the highest or the lowest one wins. The other card is face down until its player
   taps it. The winner takes both cards. The same number twice: the cards stay in the middle for the next winner.
     Turns alternate, so winning doesn't snowball.
     Each number can be picked once per player per game, so it pays to save Weight for something enormous.
     Highest OR lowest means a tiny Pokémon is as good as a giant. There are no bad cards.
     Level at the end: one golden clash, where the ball picks the number.
   FAIR DEAL: ncDeal() shuffles 30 times and keeps the split where both players' picking cards are the closest in strength.
   HIS NEWEST CARDS: the last three he added are always dealt, so a card scanned today plays today.
   With fewer cards than a game needs, the rest are loan cards (normal Pokémon, marked Loan).
   No XP, coins or packs: it is for fun, and battles and packs keep their own balance.
   PRIVACY: the names and the running score stay in this phone's storage (NC_KEY). They are not synced or sent.
   JOURNEY (MeFit: one object, no fades): the ball's button → both cards spring out of it → the number leaves the card's list
     → the ball opens → the two numbers hit the button → the winner grows → both cards fly into the winner's pile → the ball
     shuts and deals again.
   BATTERY: nothing here loops. Loads after nums.js (HP, attack and card dates) and before trainer.js draws. Names start nc or NC. */

const NC_KEY='pokedex.clash.v1';
let NC={opp:'',seat:'face',rounds:6,start:0,rec:{},last:[]};try{NC={...NC,...JSON.parse(localStorage.getItem(NC_KEY)||'{}')}}catch(e){}
const ncSave=()=>{try{localStorage.setItem(NC_KEY,JSON.stringify(NC))}catch(e){}};
if(typeof startFresh==='function'){const _sfNc=startFresh;startFresh=function(){localStorage.removeItem(NC_KEY);return _sfNc()}}

/* ---------- the six numbers ----------
   [key, name, short text, words in a sentence, what wins with ▲, what wins with ▼]. They are compared exactly as they are shown. */
const ncAge=(m,l)=>{const y=Math.floor(m/12),q=m%12;return l?[y&&nmS(y,'year'),(q||!y)&&nmS(q,'month')].filter(Boolean).join(' '):[y&&y+'y',(q||!y)&&q+'m'].filter(Boolean).join(' ')};
const NC_ST=[
  ['hp','HP',v=>''+v,v=>v+' HP','Highest','Lowest'],
  ['hit','Attack',v=>''+v,v=>v+' damage','Strongest','Weakest'],
  ['no','Pokédex no.',v=>''+v,v=>'No. '+v,'Highest','Lowest'],
  ['ht','Height',v=>nmN(v,1)+' m',v=>nmN(v,1)+' m','Tallest','Shortest'],
  ['wt','Weight',v=>nmN(v,1)+' kg',v=>nmN(v,1)+' kg','Heaviest','Lightest'],
  ['age','Card age',v=>ncAge(v),v=>ncAge(v,1),'Oldest','Newest']];
const ncSt=k=>NC_ST.find(s=>s[0]===k),ncWins=(k,d)=>ncSt(k)[d>0?4:5]+' wins';

function ncMonths(c){const d=nmDate(c),n=new Date();if(!d||d>n)return null;let m=(n.getFullYear()-d.getFullYear())*12+n.getMonth()-d.getMonth();if(n.getDate()<d.getDate())m--;return Math.max(0,m)}
// null = nobody knows this number for this card, so it can't be picked in that round
function ncCard(c){const p=byNo(c.no),lk=nmLook(c),inFile=NMS.has(cardSet(c.setId))&&lk.hp;return {no:c.no,name:c.name||p.name,id:c.id+'~'+(c.copy||0),at:+new Date(c.date||0)||0,pics:[c.photo,c.imgL,c.img].filter(Boolean),types:p.types,
  v:{hp:lk.hp||null,hit:inFile?lk.dm:null,no:c.no,ht:p.ht||null,wt:p.wt||null,age:ncMonths(c)}}}
const ncLoan=p=>({no:p.no,name:p.name,id:'loan'+p.no,at:0,pics:[],types:p.types,loan:1,v:{hp:Math.max(30,Math.round(p.hp/10)*10),hit:null,no:p.no,ht:p.ht||null,wt:p.wt||null,age:null}});

/* ---------- dealing ---------- */
// share of the other cards in this game that c beats with number k in direction d; and how many can be compared
function ncBeats(c,k,d,deck){let n=0,of=0;for(const x of deck){if(x===c||x.v[k]==null)continue;of++;if((c.v[k]-x.v[k])*d>0)n++}return {n,of}}
// how good a card is to pick with: the average of its three best numbers
function ncPower(c,deck){const a=NC_ST.filter(s=>c.v[s[0]]!=null).map(([k])=>Math.max(...[1,-1].map(d=>{const b=ncBeats(c,k,d,deck);return b.of?b.n/b.of:0}))).sort((x,y)=>y-x).slice(0,3);return a.reduce((s,x)=>s+x,0)/(a.length||1)}
// two cards a round and two more in case of a golden clash
function ncDeal(rounds,mine=nmMine().filter(c=>byNo(c.no)).map(ncCard)){const need=rounds*2+2,D=[],nos=new Set(),add=c=>{if(D.length<need&&!nos.has(c.no)){nos.add(c.no);D.push(c)}};
  mine.sort((a,b)=>b.at-a.at);for(const c of mine){if(D.length>=3)break;add(c)}
  const rest=shuffle(mine.filter(c=>!D.includes(c)));rest.filter(c=>!NC.last.includes(c.id)).forEach(add);rest.forEach(add); // cards from the last game only if there aren't enough others
  if(D.length<need)shuffle(DEX.filter(p=>!p.leg&&!p.myth&&!nos.has(p.no)&&p.ht&&p.wt)).slice(0,need-D.length).forEach(p=>add(ncLoan(p)));
  const pw=new Map(D.map(c=>[c,ncPower(c,D)]));let best=null;
  // card 2r belongs to the player picking in round r, so even rounds and odd rounds are the two players' picking cards
  for(let i=0;i<30;i++){const A=shuffle([...D]);let g=0;for(let r=0;r<rounds;r++)g+=(r%2?-1:1)*pw.get(A[2*r]);if(!best||Math.abs(g)<best.g)best={g:Math.abs(g),A}}
  return best.A}

/* ---------- the page before the game ---------- */
const ncMe=()=>(prof.name||'').trim()||'Player 1',ncOpp=()=>NC.opp.trim()||'Player 2';
const ncRec=()=>{const k=ncOpp().toLowerCase();return Object.prototype.hasOwnProperty.call(NC.rec,k)?NC.rec[k]:[0,0]};
const ncTally=()=>{const [a,b]=ncRec();return a+b?`${esc(ncMe())} ${a}, ${esc(ncOpp())} ${b}`:''};
function openClash(){openSheet('Number Clash',body=>{const seg=(k,o)=>`<div class="nc-seg" role="group">${o.map(([v,t])=>`<button data-${k}="${v}" aria-pressed="${String(NC[k])===String(v)}">${t}</button>`).join('')}</div>`;
  body.innerHTML=`<p class="sub">A game for two, with cards from your collection. Lay the phone flat between you.</p>
   <div class="nc-prev ${NC.seat}" aria-hidden="true"><span class="b"><b>${esc(ncOpp())}</b></span><i></i><span class="a"><b>${esc(ncMe())}</b></span></div>
   <label class="fl nc-in">Who are you playing?<input id="ncOpp" maxlength="12" autocomplete="off" placeholder="Type their name" value="${esc(NC.opp)}"></label>
   <h3 class="tp-h">Where are you sitting?</h3>${seg('seat',[['face','Opposite each other'],['side','Side by side']])}
   <h3 class="tp-h">How long a game?</h3>${seg('rounds',[[6,'Quick: 6 rounds'],[10,'Long: 10 rounds']])}
   <button class="cta" id="ncGo">Deal the cards</button><p class="nc-tally">${ncTally()}</p>
   <h3 class="tp-h">How to play</h3><ol class="nc-how"><li><b>Pick a number</b> from your card, and choose if the highest or the lowest wins.</li><li><b>The other player flips their card.</b> The better number wins both cards.</li><li><b>Swap turns.</b> You can only pick each number once, so save your best ones. Most cards at the end wins.</li></ol>`;
  const q=s=>body.querySelector(s),inp=q('#ncOpp');
  inp.addEventListener('input',()=>{NC.opp=inp.value.slice(0,12);ncSave();q('.nc-prev .b b').textContent=ncOpp();q('.nc-tally').innerHTML=ncTally()});inp.addEventListener('keydown',e=>{if(e.key==='Enter')inp.blur()});
  body.addEventListener('click',e=>{const s=e.target.closest('[data-seat]'),r=e.target.closest('[data-rounds]');if(!s&&!r)return;sfx?.('tap');if(s){NC.seat=s.dataset.seat;q('.nc-prev').className='nc-prev '+NC.seat}else NC.rounds=+r.dataset.rounds;ncSave();
    (s||r).parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===(s||r)))});
  q('#ncGo').onclick=async()=>{const b=q('#ncGo');b.disabled=true;inp.blur();await Promise.race([nmLoad(),nmReal(4000)]);if(!body.isConnected)return;b.disabled=false;ncStart(q('.nc-prev i'))}})}

/* ---------- the table ---------- */
let NG=null; // the game being played
const ncTri=d=>`<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d>0?'M10 4l7 11H3z':'M10 16L3 5h14z'}" fill="currentColor"/></svg>`;
const ncNext='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
function ncStart(from){if(NG||busy||catching)return;const ov=document.createElement('div'),half=(s,nm)=>`<section class="nc-half ${s}" aria-label="${esc(nm)}"><div class="nc-say" role="status"></div><div class="nc-mid"><span class="nc-slot"></span><div class="nc-pan"></div></div><div class="nc-foot"><b>${esc(nm)}</b><span class="nc-pile"><i></i><em>0</em></span></div></section>`;
  ov.className='nc '+NC.seat;ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Number Clash');ov.setAttribute('data-noswipe','');
  ov.innerHTML=half('b',ncOpp())+half('a',ncMe())+`<div class="nc-cards"></div><div class="nc-seam"><span class="nc-hole"></span><button class="nc-x" aria-label="Stop the game"><span>×</span></button><span class="nc-rd"></span></div><div class="nc-nums"></div><button class="nc-ball" disabled aria-label="Next"><span></span></button>`;
  document.body.appendChild(ov);const h=s=>{const e=ov.querySelector('.nc-half.'+s),q=c=>e.querySelector(c);return {el:e,say:q('.nc-say'),pan:q('.nc-pan'),slot:q('.nc-slot'),pile:q('.nc-pile'),cnt:q('.nc-pile em')}};
  NG={ov,H:[h('a'),h('b')],hole:ov.querySelector('.nc-hole'),ball:ov.querySelector('.nc-ball'),nums:ov.querySelector('.nc-nums'),layer:ov.querySelector('.nc-cards'),rd:ov.querySelector('.nc-rd'),name:[ncMe(),ncOpp()],lock:null,on:true};
  const x=ov.querySelector('.nc-x');let sure=0;x.onclick=()=>{if(sure){ncClose();return}sure=setTimeout(()=>{sure=0;x.classList.remove('sure');x.firstChild.textContent='×'},3000);x.classList.add('sure');x.firstChild.textContent='Stop?'};
  ncAwake();ncSize();const b=from?.getBoundingClientRect?.(),X=b?.width?b.left+b.width/2:innerWidth/2,Y=b?.width?b.top+b.height/2:innerHeight/2;
  // the little ball on the page before grows into the table
  if(!RM)ov.animate([{clipPath:`circle(0px at ${X}px ${Y}px)`},{clipPath:`circle(${Math.hypot(innerWidth,innerHeight)}px at ${X}px ${Y}px)`}],{duration:620,easing:'cubic-bezier(.2,0,0,1)'});
  sfx?.('ball');ncGame(420)}
// card height = what is left of a half after its prompt (50) and foot (40), never wider than 40% of the screen. 63 × 88 mm cards
function ncSize(){if(!NG)return;const m=NG.H.map(h=>h.el.querySelector('.nc-mid').clientHeight),ch=Math.min(Math.min(...m)-8,innerWidth*.4*88/63);NG.ov.style.setProperty('--ch',ch+'px');NG.ch=ch;NG.hy=innerHeight/2;(NG.C||[]).forEach(c=>c&&c.home&&c.home())}
addEventListener('resize',()=>{if(NG)ncSize()});
// thinking time shouldn't make the phone lock itself
function ncAwake(){const G=NG;if(!G||G.lock||!navigator.wakeLock||document.hidden)return;navigator.wakeLock.request('screen').then(l=>{if(NG!==G){l.release();return}G.lock=l;l.addEventListener('release',()=>{if(G.lock===l)G.lock=null})}).catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(NG&&!document.hidden)ncAwake()});
async function ncClose(){const G=NG;if(!G||!G.on)return;G.on=false;G.lock?.release?.().catch?.(()=>{});
  if(!RM)await G.ov.animate([{clipPath:`circle(${Math.hypot(innerWidth,innerHeight)}px at 50% 50%)`},{clipPath:'circle(0px at 50% 50%)'}],{duration:300,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'}).finished.catch(()=>{});
  G.ov.remove();NG=null;const t=$('#sheet .nc-tally');if(t)t.innerHTML=ncTally()}

/* ---------- moving parts ---------- */
const ncRot=s=>s&&NC.seat==='face'?180:0;                    // which way up things are for player s
const ncOut=s=>s?-1:1;                                         // away from the middle: down for the red half, up for the white one
const ncMid=e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}};
const ncPut=(e,x,y,r,s)=>{e.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%) rotate(${r}deg) scale(${s})`};
// one element per card, from the ball's button to the winner's pile
function ncMake(card,s){const e=document.createElement('button');e.className='nc-card';e.disabled=true;e.setAttribute('aria-label','Flip my card');
  e.innerHTML=`<span class="nc-flip"><span class="nc-f">${card.loan?'<em>Loan</em>':''}</span><span class="nc-k fx-ov"><span class="dr-back"></span></span></span>`;const f=e.querySelector('.nc-f'),pics=[...card.pics],im=new Image();im.alt=card.name;
  im.onerror=()=>{if(pics.length)im.src=pics.shift();else if(!f.classList.contains('art')){f.classList.add('art');f.insertAdjacentHTML('beforeend',`<b>${esc(card.name)}</b>`);im.src=ART(card.no)}else im.remove()};
  f.prepend(im);if(pics.length)im.src=pics.shift();else im.onerror();
  NG.layer.append(e);const G=NG,C={card,s,e,flip:e.querySelector('.nc-flip'),up:false};
  C.home=()=>{const m=ncMid(G.H[s].slot);C.x=m.x;C.y=m.y+(C.k||0)*ncOut(s)*18;C.sc=1-(C.k||0)*.16;ncPut(e,C.x,C.y,ncRot(s),C.sc)};C.flip.style.transform='rotateY(180deg)';return C}
const ncTurn=(C,ms=560)=>{C.up=true;sfx?.('flip');return play(ms,t=>{C.flip.style.transform=`rotateY(${180*(1-springX(t/1000,SP.lift.T,.08))}deg)`}).then(()=>{C.flip.style.transform=''})};
// out of the button on an arc, 3 frames apart
async function ncOutOfBall(L){const o={x:innerWidth/2,y:NG.hy};sfx?.('pop');NG.ball.animate(RM?[]:[{transform:'translate(-50%,-50%) scale(1)'},{transform:'translate(-50%,-50%) scale(1.14)',offset:.3},{transform:'translate(-50%,-50%) scale(1)'}],{duration:360,easing:'cubic-bezier(.2,0,0,1)'});
  const T0=L.map(C=>ncMid(NG.H[C.s].slot));L.forEach(C=>ncPut(C.e,o.x,o.y,ncRot(C.s),0));
  await play(720,t=>L.forEach((C,i)=>{const q=springX((t-i*100)/1000,SP.lift.T,SP.lift.b),p=arcPoint(o,T0[i],q,.2);ncPut(C.e,p.x,p.y,ncRot(C.s)-24*(1-q),Math.max(0,q))}));L.forEach(C=>C.home())}
// the ball opens: 60 px of seam becomes 248 px of night (less on a small phone), and both cards step back to make room.
// Each number sits a third of that from the middle
const NC_SEAM=60,ncOpen=()=>Math.min(248,NG.hy*.66);
function ncGape(open,L){const G=NG,O=ncOpen();return play(open?460:300,t=>{const q=open?springX(t/1000,SP.drop.T,SP.drop.b):1-HAND(t/300);G.hole.style.height=lerp(NC_SEAM,O,q)+'px';L.forEach(C=>{if(!C.gone){C.k=q;C.home()}})})}
const ncSay=(s,h)=>{const e=NG.H[s].say;if(e.dataset.h===h)return;e.dataset.h=h;e.innerHTML=h?`<span class="mask"><span>${h}</span></span>`:'';riseIn(e)};
const ncPan=(s,h,rise=true)=>{const e=NG.H[s].pan;e.innerHTML=h;if(rise)riseIn(e);return e};
const ncM=(c,t)=>`<div class="mask ${c}"><span>${t}</span></div>`;
const ncTap=e=>new Promise(r=>{e.disabled=false;e.addEventListener('click',()=>{e.disabled=true;r()},{once:true})});
function ncBall(html,label){const b=NG.ball;b.firstChild.innerHTML=html;b.setAttribute('aria-label',label);b.classList.add('go');return ncTap(b).then(()=>{b.classList.remove('go');b.firstChild.innerHTML='';sfx?.('tap')})}

/* ---------- a game ---------- */
async function ncGame(delay=0){const G=NG,ok=()=>NG===G&&G.on;await wait(delay);if(!ok())return;const R=NC.rounds,deck=ncDeal(R),st=NC.start%2;NC.start=1-st;NC.last=deck.map(c=>c.id);ncSave();
  Object.assign(G,{deck,score:[0,0],used:[new Set(),new Set()],pot:[],won:[[],[]],C:[]});G.layer.replaceChildren();G.H.forEach(h=>{h.cnt.textContent='0';h.el.classList.remove('end')});G.nums.replaceChildren();
  // the next cards' pictures arrive while this round is being played
  const warm=i=>{for(const c of deck.slice(2*i,2*i+2)){const im=new Image();im.src=c.pics[0]||ART(c.no)}};
  for(let r=0;r<R;r++){warm(r+1);G.rd.textContent=`${r+1} of ${R}`;G.rd.setAttribute('aria-label',`Round ${r+1} of ${R}`);await ncRound((st+r)%2,deck[2*r],deck[2*r+1]);if(!ok())return}
  if(G.score[0]===G.score[1]){G.rd.textContent='Golden';await ncGolden(deck[2*R],deck[2*R+1]);if(!ok())return}
  else if(G.pot.length){G.pot.forEach(C=>{G.score[C.s]++;G.won[C.s].push(C.card)});await ncHome(G.pot.map(C=>[C,C.s]));G.pot=[]} // nobody won the last ones: everyone takes their own back
  if(ok())ncEnd()}

function ncRows(s,mine,other){const U=NG.used[s],can=NC_ST.filter(([k])=>mine.v[k]!=null&&other.v[k]!=null);if(can.every(([k])=>U.has(k)))U.clear(); // nothing left to pick: start the list again
  return `<div class="nc-rows">${NC_ST.map(([k,l,f,g,hi,lo],i)=>{const no=mine.v[k]==null||other.v[k]==null,u=U.has(k),w=mine.v[k]==null?'?':f(mine.v[k]);
    return `<div class="nc-row ${u||no?'off':''}" data-k="${k}" style="--i:${i}"><span><small>${l}</small><b>${w}</b></span>${u?'<em>Used</em>':no?'<em>Not known</em>':`<button data-d="1" aria-label="${l}, ${g(mine.v[k])}: ${hi.toLowerCase()} wins">${ncTri(1)}</button><button data-d="-1" aria-label="${l}, ${g(mine.v[k])}: ${lo.toLowerCase()} wins">${ncTri(-1)}</button>`}</div>`}).join('')}</div>`}

async function ncRound(A,ca,cb){const G=NG,B=1-A,ok=()=>NG===G&&G.on,name=G.name,X=ncMake(ca,A),Y=ncMake(cb,B);G.C=[X,Y];
  G.H[A].el.classList.remove('rest');G.H[B].el.classList.add('rest');ncSay(A,'');ncSay(B,'');ncPan(A,'');ncPan(B,'');
  await ncOutOfBall([X,Y]);if(!ok())return;ncTurn(X);let k,d;
  while(true){G.H[A].el.classList.remove('rest');G.H[B].el.classList.add('rest');ncSay(A,`Pick one: ${ncTri(1)} highest or ${ncTri(-1)} lowest wins`);ncSay(B,`${esc(name[A])} is picking a number`);
    const left=NC_ST.filter(s=>!G.used[B].has(s[0])).map(s=>s[1]);ncPan(B,ncM('nc-s','Numbers you still have:')+ncM('nc-l',left.join(', ')));
    const pan=ncPan(A,ncRows(A,ca,cb));
    [k,d]=await new Promise(r=>{pan.onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;pan.onclick=null;r([b.closest('.nc-row').dataset.k,+b.dataset.d])}});if(!ok())return;sfx?.('pop');buzz(15);
    // the row he picked stays, the others leave
    const row=pan.querySelector(`[data-k="${k}"]`),others=[...pan.querySelectorAll('.nc-row')].filter(x=>x!==row);await play(220,t=>others.forEach(x=>{const q=EXIT(t/220);x.style.transform=`translateX(${q*110}%)`;x.style.clipPath=`inset(0 ${q*100}% 0 0)`}));if(!ok())return;
    ncPan(A,ncM('nc-s',ncSt(k)[1])+ncM('nc-big',ncSt(k)[2](ca.v[k]))+'<button class="nc-back">Change</button>');ncSay(A,ncWins(k,d));
    G.H[A].el.classList.add('rest');G.H[B].el.classList.remove('rest');ncSay(B,`${ncSt(k)[1]}: ${ncWins(k,d).toLowerCase()}`);ncPan(B,ncM('nc-s',`${esc(name[A])} has`)+ncM('nc-big',ncSt(k)[2](ca.v[k]))+ncM('nc-do','Tap your card to flip it'));
    Y.e.classList.add('go');const back=G.H[A].pan.querySelector('.nc-back'),what=await Promise.race([ncTap(Y.e).then(()=>'flip'),new Promise(r=>{back.onclick=()=>r('back')})]);Y.e.classList.remove('go');Y.e.disabled=true;if(!ok())return;if(what==='flip')break;sfx?.('tap')}
  G.used[A].add(k);const src=ncMid(G.H[A].pan.querySelector('.nc-big span'));
  const win=await ncClash([X,Y],k,d,[{x:src.x,y:src.y,s:.55},null]);if(!ok())return;
  // what happened, in numbers
  const W=win<0?-1:[A,B][win],S=ncSt(k),va=S[3](ca.v[k]),vb=S[3](cb.v[k]),b=ncBeats(ca,k,d,G.deck),got=2+G.pot.length,line=win<0?`You both have ${va}.`:`${win?vb:va} beats ${win?va:vb}.`;
  const odds=`${S[2](ca.v[k])} beats ${b.n} of the other ${b.of} cards in this game.`;
  for(const s of [A,B])ncPan(s,ncM('nc-t',W<0?'It\'s a tie!':s===W?(s===A?'You win!':'Great block!'):s===A?'Blocked!':'Beaten!')+ncM('nc-p',line)+ncM('nc-s',W<0?`The next winner takes ${got+2} cards.`:s===W?`You take ${got} cards. ${s===A?odds:''}`:s===A?odds:`Your turn to pick next.`));
  await ncBall(ncNext,'Next round');if(!ok())return;await ncAfter([X,Y],W)}

// both numbers fly into the open ball, meet at the button, and the better one grows
async function ncClash(L,k,d,from){const G=NG,[X,Y]=L,S=ncSt(k),v=L.map(C=>C.card.v[k]),df=(v[0]-v[1])*d,win=df>0?0:df<0?1:-1,cx=innerWidth/2,cy=G.hy;G.H.forEach(h=>h.el.classList.remove('rest'));L.forEach(C=>ncSay(C.s,''));L.forEach(C=>ncPan(C.s,''));
  const N=L.map(C=>{const e=document.createElement('div');e.className='nc-num '+(C.s?'w':'r');e.innerHTML=`<b>${S[2](C.card.v[k])}</b><small>${ncWins(k,d)}</small>`;e.style.setProperty('--fs',Math.min(NG.hy<360?46:54,(innerWidth-40)/(S[2](C.card.v[k]).length*.56))+'px');ncPut(e,-999,-999,0,0);G.nums.append(e);return e});
  const turns=L.filter(C=>!C.up).map(C=>ncTurn(C)),off=ncOpen()*.325,at=C=>cy+ncOut(C.s)*off,st=L.map((C,i)=>from[i]||{x:C.x,y:C.y,s:0});
  const fly=play(760,t=>L.forEach((C,i)=>{const q=springX((t-(from[i]?0:200))/1000,SP.lift.T,SP.lift.b),p=arcPoint(st[i],{x:cx,y:at(C)},q,.2*ncOut(C.s));ncPut(N[i],p.x,p.y,ncRot(C.s),lerp(st[i].s,1,q))}));
  await Promise.all([ncGape(true,L),fly,...turns]);if(NG!==G||!G.on)return win;await wait(260);
  // back 6%, then in: 22 px towards the button. It lands at 300 ms
  let hit=false;await play(760,t=>{const u=clamp01(t/300),a=t<300?antic(u)*160+22*EXIT(u):22*(1-springX((t-300)/1000,SP.settle.T,SP.settle.b)),g=t<300?0:springX((t-300)/1000,SP.lift.T,SP.lift.b);
    if(!hit&&t>=300){hit=true;sfx?.(win<0?'tap':'bingo');buzz(win<0?30:[30,40,50]);if(win>=0){const C=L[win];fxPop(G.ov,cx,at(C),C.s?['#ffffff','#ffe27a','#9fb6ff']:['#ff6470','#ffe27a','#ffffff'],34,.8)}}
    const sq=t<300?0:Math.exp(-(t-300)/90)*Math.cos((t-300)/60)*.1;G.ball.style.transform=`translate(-50%,-50%) scale(${1+sq},${1/(1+sq)})`;
    L.forEach((C,i)=>ncPut(N[i],cx,at(C)-ncOut(C.s)*a,ncRot(C.s),win<0?1:lerp(1,i===win?1.14:.62,g)))});G.ball.style.transform='';
  if(win>=0){N[win].classList.add('win');N[1-win].classList.add('lose')}return win}

// cards fly to a pile. L = [[card, player], …]
async function ncHome(L){if(!L.length)return;const G=NG,T1=L.map(([,s])=>ncMid(G.H[s].pile.querySelector('i'))),P=L.map(([C])=>({x:C.x,y:C.y,s:C.sc,r:ncRot(C.s)}));L.forEach(([C])=>{C.gone=true;C.e.style.zIndex=3});sfx?.('catch');
  await play(560+60*L.length,t=>L.forEach(([C,s],i)=>{const u=clamp01((t-i*60)/540),q=HAND(u)+antic(u),p=arcPoint(P[i],T1[i],q,.2);let r=ncRot(s)-P[i].r;ncPut(C.e,p.x,p.y,P[i].r+r*HAND(u),lerp(P[i].s,18/(G.ch*63/88),q))}));
  L.forEach(([C])=>C.e.remove());G.H.forEach((h,s)=>{if(h.cnt.textContent!==String(G.score[s])){h.cnt.textContent=G.score[s];if(!RM)h.pile.animate([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:360,easing:'cubic-bezier(.05,.7,.1,1)'})}})}
// W = who won, or -1: then the cards wait behind the button
async function ncAfter(L,W){const G=NG;G.H.forEach((h,s)=>{ncPan(s,'')});const N=[...G.nums.children];
  const shut=play(240,t=>N.forEach(e=>{e.style.opacity=t>=240?0:1;e.firstChild.style.transform=e.lastChild.style.transform=`scale(${1-EXIT(t/240)})`})).then(()=>G.nums.replaceChildren());
  if(W<0){L.forEach(C=>C.gone=true);const o={x:innerWidth/2,y:G.hy},P=L.map(C=>({x:C.x,y:C.y,s:C.sc}));G.pot.push(...L);await Promise.all([shut,ncGape(false,L),play(420,t=>L.forEach((C,i)=>{const u=t/420,q=HAND(u),p=arcPoint(P[i],o,q,.2);ncPut(C.e,p.x,p.y,ncRot(C.s),lerp(P[i].s,.1,q))}))]);L.forEach(C=>{C.x=o.x;C.y=o.y;C.sc=.1})}
  else{const all=[...L,...G.pot];G.pot=[];G.score[W]+=all.length;G.won[W].push(...all.map(C=>C.card));await Promise.all([shut,ncGape(false,L.map(C=>(C.gone=true,C))),ncHome(all.map(C=>[C,W]))])}G.C=[]}

// level after the last round: the ball picks a number that tells the two cards apart
async function ncGolden(ca,cb){const G=NG,ok=()=>NG===G&&G.on,L=[ncMake(ca,0),ncMake(cb,1)];G.C=L;G.H.forEach(h=>h.el.classList.remove('rest'));[0,1].forEach(s=>{ncSay(s,'All square! One golden clash');ncPan(s,ncM('nc-s','The ball picks the number.')+ncM('nc-do','Press the ball'))});G.ov.classList.add('gold');
  await ncOutOfBall(L);if(!ok())return;await ncBall(ncNext,'Pick a number');if(!ok())return;const can=NC_ST.map(s=>s[0]).filter(k=>ca.v[k]!=null&&cb.v[k]!=null),t=can.filter(k=>ca.v[k]!==cb.v[k]),k=t[rnd(t.length)]||can[0],d=rnd(2)?1:-1;
  [0,1].forEach(s=>ncPan(s,ncM('nc-big sm','')+ncM('nc-do','')));let was=-1;const n=can.length*2+can.indexOf(k); // the names tick past and slow down, ending on k
  await play(1700,t=>{const i=Math.round(n*GLIDE(t/1700));if(i===was)return;was=i;sfx?.('flip');G.H.forEach(h=>{const e=h.pan.querySelector('.nc-big span');if(e)e.textContent=ncSt(can[i%can.length])[1]})});if(!ok())return;
  [0,1].forEach(s=>{const e=G.H[s].pan.querySelector('.nc-do span');e.textContent=ncWins(k,d)});riseIn(G.H[0].pan);riseIn(G.H[1].pan);await nmReal(1100);if(!ok())return;
  const w=await ncClash(L,k,d,[null,null]);if(!ok())return;const S=ncSt(k),v=[ca,cb].map(c=>S[3](c.v[k]));[0,1].forEach(s=>ncPan(s,ncM('nc-t',w<0?'Still a tie!':w===s?'Golden win!':'So close!')+ncM('nc-p',w<0?`You both have ${v[0]}.`:`${v[w]} beats ${v[1-w]}.`)));
  await ncBall(ncNext,'See who won');if(!ok())return;if(w<0&&!G.pot.length){L.forEach((C,s)=>{G.score[s]++;G.won[s].push(C.card);C.gone=true});G.H.forEach((h,s)=>ncPan(s,''));G.nums.replaceChildren();await Promise.all([ncGape(false,L),ncHome(L.map((C,s)=>[C,s]))])}else await ncAfter(L,w);G.ov.classList.remove('gold')}

function ncEnd(){const G=NG,[a,b]=G.score,W=a>b?0:b>a?1:-1;if(W>=0){const r=[...ncRec()];r[W]++;NC.rec[ncOpp().toLowerCase()]=r;ncSave()}
  // the running score, each player's own number first
  const rec=ncRec();G.rd.textContent='';
  [0,1].forEach(s=>{const h=G.H[s],best=G.won[s].slice(-5);h.el.classList.remove('rest');h.el.classList.add('end');ncSay(s,'');
    ncPan(s,`${best.length?`<div class="nc-fan">${best.map((c,i)=>`<img src="${esc(c.pics.length?c.pics[c.pics.length-1]:ART(c.no))}" class="${c.pics.length?'':'art'}" alt="" style="--r:${(i-(best.length-1)/2).toFixed(1)}">`).join('')}</div>`:''}`+ncM('nc-t',W<0?'It\'s a draw!':W===s?'You win!':`${esc(G.name[1-s])} wins!`)+ncM('nc-p',`${nmS(G.score[s],'card')} to ${G.score[1-s]}`)+(rec[0]+rec[1]>1?ncM('nc-s',`Games won: you ${rec[s]}, ${esc(G.name[1-s])} ${rec[1-s]}`):'')+'<div class="nc-btns"><button data-nc="again">Play again</button><button data-nc="done">Finish</button></div>').onclick=e=>{const q=e.target.closest('[data-nc]');if(!q||NG!==G)return;G.H.forEach(x=>{x.pan.onclick=null});if(q.dataset.nc==='done'){ncClose();return}sfx?.('tap');[0,1].forEach(x=>ncPan(x,''));ncGame()}});
  if(W>=0){sfx?.('level');buzz([30,40,60]);const m=ncMid(G.H[W].el);fxPop(G.ov,m.x,m.y,['#ffe27a','#ffffff','#ff6470','#7fa8ff'],90,1.2)}}

/* ---------- Trainer page tile (TP_TILES in trainer.js gives it its room and Pokémon) ---------- */
const _tbNc=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-clash'))g.insertAdjacentHTML('beforeend','<button class="pcard pc-clash" data-fn="openClash"><b>Number Clash</b><span>A two-player game with your own cards</span></button>');_tbNc()};
