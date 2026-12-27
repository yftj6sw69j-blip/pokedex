'use strict';
/* tcgrules.js: the rules of the real card game, for the practice game (tcgplay.js draws it). No screen code in here, so it
   can be tested on its own: node test-tcgrules.js in the project files (play-the-game/).
   THE STATE G is plain data (it is saved as JSON, so a game can be carried on later). Nothing outside kgDo() changes it.
     G.D   the different cards used (kgCard)            G.P[0|1] {deck,hand,disc,prz,act,bench,did}
     G.me  whose turn, G.turn 1, 2, 3…                  G.wait   someone has to choose: {t:'first'|'start'|'prize'|'promote'|'swap'|'snipe',p}
     G.todo what still has to happen after that choice  G.over   {w:0|1|-1, why}
   A card in a hand or deck: {u:number, k:'m'|'t'|'e', c:index in D | trainer key | energy letter, pic}. A Pokémon in play:
     {u, c, pic, under:[cards it evolved from], en:[energy], dmg, since:turn it was played, evo:turn it evolved, zz:'z'|'p'|'c'|'', k, b, …}
   EVENTS: kgDo returns a list. Each has a copy of the state at that moment, so the screen can show the steps one by one.
   CARDS come from playcards.txt: 2,683 real prints whose attacks can ALL be played properly here (no Abilities, GX, VMAX, VSTAR).
   RULES checked 2026-12-27 against the official rulebook PDF and 2026 guides:
     the first player can't attack or play a Supporter on turn 1; nobody evolves on their own first turn; one Energy, one
     Supporter and one retreat a turn; Weakness, then Resistance, then effects on the defender; checkup order Poisoned,
     Burned, Asleep, Paralyzed; ex and V give 2 Prize cards, Mega Evolution ex 3 (as printed on the cards). */

const KG_EN={G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal',C:'Colorless',Y:'Fairy',N:'Dragon'};
const KG_BAD={z:'Asleep',p:'Paralyzed',c:'Confused',k:'Poisoned',b:'Burned'};
// Trainer cards: [name, kind, picture, what it does]
const KG_TR={potion:['Potion','Item','sv1-188','Heal 30 damage from one of your Pokémon.'],
  switch:['Switch','Item','me2-123','Swap your Active Pokémon with one on your Bench. It costs no Energy.'],
  nest:['Nest Ball','Item','sv1-255','Find a Basic Pokémon in your deck and put it on your Bench.'],
  retr:['Energy Retrieval','Item','rsv10pt5-82','Take up to 2 basic Energy cards back from your discard pile.'],
  nemona:['Nemona','Supporter','sv4pt5-229','Draw 3 cards.'],
  prof:["Professor's Research",'Supporter','sv9-155','Discard your whole hand, then draw 7 new cards.'],
  boss:["Boss's Orders",'Supporter','me2pt5-183!','Pick one of the other player’s Benched Pokémon. It has to come out and be the Active one.']};

/* ---------- reading the card list ---------- */
const kgImg=id=>id.endsWith('!')?`https://images.scrydex.com/pokemon/${id.slice(0,-1)}/small`:`https://images.pokemontcg.io/${id.replace(/-(?=[^-]*$)/,'/')}.png`;
function kgCard(l){const f=l.split('|');return {ids:f[0].split(','),n:f[1],no:+f[2],hp:+f[3],t:f[4],st:+f[5],from:f[6],w:f[7],rt:f[8][0]||'',rn:+f[8].slice(1)||0,rc:+f[9],px:parseInt(f[10]),tera:f[10].endsWith('t'),
  a:f[11].split(';').map(x=>{const [n,c,d,o]=x.split('~');return {n,c,d:+d,o:o?o.split(','):[]}})}}
const kgParse=txt=>txt.trim().split('\n').map(kgCard);

/* ---------- making a deck ---------- */
const kgShuf=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// can this deck's Energy pay for it?
const kgPays=(c,t)=>c.a.every(a=>[...a.c].every(x=>x==='C'||x===t));
const kgBest=c=>Math.max(...c.a.map(a=>a.d*(a.o.some(o=>/^m/.test(o))?1.5:1)));
/* 60 cards: 23 Pokémon, 17 Trainers, 20 Energy. 40 cards: 16, 10, 14 (more Energy than a tournament deck, because every
   attack has to be paid for by hand and nobody should sit there stuck). mine = ids of the cards he owns: those go in first.
   maxPx keeps the two decks fair: the app only gets Pokémon ex when he has them too. */
function kgDeck(all,t,size,mine=new Set(),R=Math.random,maxPx=3){const own=c=>c.ids.find(i=>mine.has(i.replace('!',''))),pool=all.filter(c=>c.t===t&&c.px<=maxPx&&kgPays(c,t)&&kgBest(c)>=(c.st?30:10)&&(c.st||c.hp>=50));
  const by={};pool.forEach(c=>(by[c.n]=by[c.n]||[]).push(c));
  // the print he owns, else a random one of the stronger half
  const pick=n=>{const L=by[n]||[];const o=L.filter(own);if(o.length)return o[Math.floor(R()*o.length)];const s=[...L].sort((a,b)=>kgBest(b)+b.hp/4-kgBest(a)-a.hp/4).slice(0,Math.ceil(L.length/2));return s[Math.floor(R()*s.length)]};
  const s1={};pool.filter(c=>c.st===1&&by[c.from]?.some(x=>!x.st)).forEach(c=>(s1[c.from]=s1[c.from]||new Set()).add(c.n));
  const s2={};pool.filter(c=>c.st===2).forEach(c=>(s2[c.from]=s2[c.from]||new Set()).add(c.n));
  const score=n=>(by[n].some(own)?10:0)+R()*4;
  const lines=Object.keys(s1).map(b=>{const o=[...s1[b]].sort((x,y)=>score(y)-score(x)),e=o[0],f=[...(s2[e]||[])].sort((x,y)=>score(y)-score(x))[0];return {b,e,f,s:score(b)+score(e)+(f?score(f)+2:0)}}).sort((a,b)=>b.s-a.s);
  const big=size>=60,nL=big?3:2,L=lines.slice(0,nL),used=new Set(L.flatMap(x=>[x.b,x.e,x.f])),out=[];
  let two=0;const add=(n,k)=>{const c=pick(n);if(!c)return 0;if(c.px>1){if(two)return 0;two=1;k=Math.min(k,2)}const pic=own(c)||c.ids[0];for(let i=0;i<k;i++)out.push({k:'m',card:c,pic});return k};
  L.forEach(x=>{const a=add(x.b,big?4:3);if(a)add(x.e,x.f?2:big?3:2);if(a&&x.f)add(x.f,1)});
  const want=big?23:16,solo=Object.keys(by).filter(n=>!used.has(n)&&by[n].some(c=>!c.st&&kgBest(c)>=30)&&by[n].every(c=>!c.st)).sort((x,y)=>score(y)-score(x));
  for(const n of solo){if(out.length>=want)break;add(n,Math.min(big?3:2,want-out.length))}
  const T=big?{potion:4,switch:2,nest:3,retr:2,nemona:3,prof:2,boss:1}:{potion:2,switch:2,nest:2,retr:1,nemona:2,prof:1};
  for(const k in T)for(let i=0;i<T[k];i++)out.push({k:'t',c:k,pic:KG_TR[k][2]});
  while(out.length<size)out.push({k:'e',c:t});return out}
// how many different cards of his could go in a deck of each type
function kgMine(all,mine){const n={};for(const c of all)if('GRWLPFDM'.includes(c.t)&&kgPays(c,c.t)&&c.ids.some(i=>mine.has(i.replace('!',''))))n[c.t]=(n[c.t]||0)+1;return n}

/* ---------- the game ---------- */
let KGR=Math.random; // tests put their own dice here
const kgFlip=()=>KGR()<.5; // true = heads
function kgNew(decks,prizes,names){const D=[],ix=new Map(),G={v:1,D,P:[],me:0,turn:0,need:prizes,names,wait:null,todo:[],over:null};let u=1;
  decks.forEach(dk=>{const deck=dk.map(x=>{if(x.k!=='m')return {u:u++,k:x.k,c:x.c,pic:x.pic||''};if(!ix.has(x.card)){ix.set(x.card,D.length);const {ids,...c}=x.card;D.push(c)}return {u:u++,k:'m',c:ix.get(x.card),pic:x.pic}});
    G.P.push({deck:kgShuf(deck,KGR),hand:[],disc:[],prz:[],act:null,bench:[],did:{},mull:0})});
  const w=kgFlip()?0:1;G.wait={t:'first',p:w};return G}

const kgMon=(G,m)=>G.D[m.c],kgAll=P=>(P.act?[P.act]:[]).concat(P.bench),kgLeft=(G,m)=>Math.max(0,kgMon(G,m).hp-m.dmg);
const kgFind=(P,u)=>kgAll(P).find(m=>m.u===u),kgIsB=(G,x)=>x.k==='m'&&!G.D[x.c].st;
const kgOwnTurn=G=>Math.ceil(G.turn/2);           // 1 = this player's own first turn
const kgFirstEver=G=>G.turn===1;                  // the player who goes first can't attack or play a Supporter yet
// what an attack still needs. Every deck has one kind of Energy, but this counts any mix properly
function kgNeed(m,a,extra=0){const have={};m.en.forEach(e=>have[e.c]=(have[e.c]||0)+1);let miss=0,tot=m.en.length+extra,typed=0;for(const t of new Set(a.c))if(t!=='C'){const n=[...a.c].filter(x=>x===t).length;typed+=n;miss+=Math.max(0,n-(have[t]||0))}
  return Math.max(Math.max(0,miss-extra),a.c.length-tot,0)}
const kgCanAtk=(G,m)=>!!m&&!kgFirstEver(G)&&m.zz!=='z'&&m.zz!=='p'&&!(m.no>=G.turn);
const kgCanEvo=(G,x,m)=>x.k==='m'&&G.D[x.c].st>0&&G.D[x.c].from===kgMon(G,m).n&&kgOwnTurn(G)>1&&m.since<G.turn&&(m.evo||0)<G.turn;
const kgCanRun=(G,P)=>{const m=P.act;return !!m&&!P.did.run&&P.bench.length>0&&m.zz!=='z'&&m.zz!=='p'&&!(m.stay>=G.turn)&&m.en.length>=kgMon(G,m).rc};

// can this Trainer card be played now? '' = yes, otherwise the reason in plain words
function kgWhyNot(G,x){const P=G.P[G.me],O=G.P[1-G.me];if(x.k!=='t')return '';const [,kind]=KG_TR[x.c];
  if(kind==='Supporter'){if(kgFirstEver(G))return 'The player who goes first can’t play a Supporter on the very first turn.';if(P.did.sup)return 'You can only play one Supporter each turn.'}
  if(x.c==='potion'&&!kgAll(P).some(m=>m.dmg))return 'None of your Pokémon are hurt.';
  if(x.c==='switch'&&!P.bench.length)return 'You need a Pokémon on your Bench to swap with.';
  if(x.c==='nest'&&P.bench.length>=5)return 'Your Bench is full.';if(x.c==='nest'&&!P.deck.length)return 'Your deck is empty.';
  if(x.c==='retr'&&!P.disc.some(c=>c.k==='e'))return 'There is no Energy in your discard pile.';
  if((x.c==='nemona'||x.c==='prof')&&!P.deck.length)return 'Your deck is empty.';
  if(x.c==='boss'&&!O.bench.length)return 'The other player has nobody on the Bench.';return ''}
// where a card from the hand can go: a list of u of Pokémon in play, or 'bench', or 'go' (just play it)
function kgSpots(G,x){const P=G.P[G.me],O=G.P[1-G.me];
  if(x.k==='e')return P.did.en?[]:kgAll(P).map(m=>m.u);
  if(x.k==='m')return kgIsB(G,x)?(P.bench.length<5?['bench']:[]):kgAll(P).filter(m=>kgCanEvo(G,x,m)).map(m=>m.u);
  if(kgWhyNot(G,x))return [];
  if(x.c==='potion')return kgAll(P).filter(m=>m.dmg).map(m=>m.u);if(x.c==='switch')return P.bench.map(m=>m.u);if(x.c==='boss')return O.bench.map(m=>m.u);return ['go']}
// a plain reason why a card in the hand can't be used right now
function kgStuck(G,x){const P=G.P[G.me];if(kgSpots(G,x).length)return '';if(x.k==='e')return 'You have already added an Energy this turn. One each turn is the rule.';if(x.k==='t')return kgWhyNot(G,x);
  const c=G.D[x.c];if(!c.st)return 'Your Bench is full. It holds five Pokémon.';if(kgOwnTurn(G)<2)return 'Nobody can evolve a Pokémon on their first turn.';
  const L=kgAll(P).filter(m=>kgMon(G,m).n===c.from);return L.length?`${c.from} only arrived this turn. It can evolve next turn.`:`${c.n} goes on top of ${c.from}, and you don’t have ${c.from} in play yet.`}

/* ---------- damage ----------
   the number on the card, plus what the attack adds → ×2 for Weakness → minus Resistance → minus what protects the defender */
function kgHit(G,a,m,d,base,ops){const A=kgMon(G,m),B=kgMon(G,d);let n=base;const s=[];if(n<=0)return {n:0,s};
  if(B.w&&B.w===A.t){n*=2;s.push('weak')}if(B.rt&&B.rt===A.t&&!ops.includes('R')){n=Math.max(0,n-B.rn);s.push('res')}
  if(!ops.includes('G')){if(d.safe>=G.turn){n=0;s.push('safe')}else if(d.less&&d.lessT>=G.turn&&n){n=Math.max(0,n-d.less);s.push('less')}}return {n,s}}
// extra damage that needs no coin
function kgPlus(G,a,m,d){let n=0;for(const o of a.o){const v=parseInt(o.slice(1))||0,k=o[0];if(k==='C')n+=v*m.dmg/10;if(k==='D')n+=v*d.dmg/10;if(k==='E')n+=v*d.en.length;if(k==='T')n+=v*m.en.filter(e=>e.c===o.slice(-1)).length;
  if(k==='O')n+=v*G.P[kgSide(G,d)].bench.length;if(k==='H'&&d.dmg)n+=v;if(k==='I'&&m.dmg)n+=v;if(k==='V'&&kgMon(G,d).st)n+=v}return n}
const kgSide=(G,m)=>kgAll(G.P[0]).some(x=>x.u===m.u)?0:1;
// what an attack does on average (for the computer player and the coach). Coins count half
function kgGuess(G,a,m,d){let n=a.d+kgPlus(G,a,m,d),p=1;for(const o of a.o){const [x,y]=o.slice(1).split('.').map(Number);if(o[0]==='m')n=a.d*(x?x/2:1);if(o[0]==='u')n+=x/2;if(o[0]==='n')n+=x*y/2;if(o==='t')p=.5;if(o[0]==='a')n+=x}
  if(m.zz==='c')p*=.5;return kgHit(G,a,m,d,Math.round(n),a.o).n*p}

/* ---------- doing things ---------- */
let KGE=null; // the events of the move being made
const kgSay=(G,e,o={})=>KGE.push({e,...o,G:JSON.parse(JSON.stringify(G))});
const kgCoin=(G,why,p=G.me)=>{const h=kgFlip();kgSay(G,'coin',{h,why,p});return h};
function kgTake(G,p,n,why){const P=G.P[p],u=[];for(let i=0;i<n&&P.deck.length;i++){const c=P.deck.pop();P.hand.push(c);u.push(c.u)}if(u.length)kgSay(G,'draw',{p,u,why});return u.length}
const kgClear=m=>{m.zz='';m.k=m.b=0;m.no=m.stay=m.safe=m.less=0}; // leaving the Active Spot or evolving cures everything
const kgLoose=m=>[{u:m.u,k:'m',c:m.c,pic:m.pic},...m.under,...m.en];
const kgPut=(x,turn)=>({u:x.u,c:x.c,pic:x.pic,under:[],en:[],dmg:0,since:turn,evo:0,zz:'',k:0,b:0,no:0,stay:0,safe:0,less:0,lessT:0});
function kgSwap(P,u){const i=P.bench.findIndex(m=>m.u===u),old=P.act;P.act=P.bench[i];if(old){kgClear(old);P.bench[i]=old}else P.bench.splice(i,1)}
function kgBad(G,p,k){const m=G.P[p].act;if(!m)return;if(k==='k')m.k=1;else if(k==='b')m.b=1;else m.zz=k;kgSay(G,'bad',{p,u:m.u,k})}

/* Every move goes through here. mv.a =
     first {me:true|false}    start {act,bench}          bench/evolve/energy/play {u,on}   run {on}   attack {i}   end
     prize {i}   promote {on}   swap {on|0}   snipe {on}
   Returns the events, or null if the rules don't allow it. */
function kgDo(G,mv){KGE=[];const ok=kgMove(G,mv);if(!ok)return null;kgGo(G);const E=KGE;KGE=null;return E}
function kgMove(G,mv){const W=G.wait;if(G.over)return false;
  if(W){if(mv.a!==W.t)return false;const P=G.P[W.p];
    if(W.t==='first'){G.wait=null;G.me=mv.me?W.p:1-W.p;kgSay(G,'first',{p:G.me});G.todo=['deal'];return true}
    if(W.t==='start'){const A=P.hand.find(x=>x.u===mv.act&&kgIsB(G,x)),B=mv.bench.map(u=>P.hand.find(x=>x.u===u&&kgIsB(G,x)));if(!A||B.includes(undefined)||B.includes(A)||B.length>5||new Set(B).size<B.length)return false;
      G.wait=null;P.act=kgPut(A,0);P.bench=B.map(x=>kgPut(x,0));P.hand=P.hand.filter(x=>x!==A&&!B.includes(x));kgSay(G,'ready',{p:W.p});return true}
    if(W.t==='prize'){const c=P.prz[mv.i];if(!c)return false;P.prz.splice(mv.i,1);P.hand.push(c);kgSay(G,'prize',{p:W.p,u:c.u});if(--W.n<=0||!P.prz.length)G.wait=null;return true}
    if(W.t==='promote'){if(!P.bench.some(m=>m.u===mv.on))return false;G.wait=null;kgSwap(P,mv.on);kgSay(G,'promote',{p:W.p,u:mv.on});return true}
    if(W.t==='swap'){if(!mv.on){if(!W.opt)return false;G.wait=null;return true}if(!P.bench.some(m=>m.u===mv.on))return false;G.wait=null;kgSwap(P,mv.on);kgSay(G,'swap',{p:W.p,u:mv.on});return true}
    if(W.t==='snipe'){const O=G.P[1-W.p],d=(W.any?kgAll(O):O.bench).find(m=>m.u===mv.on);if(!d)return false;G.wait=null;let n=W.n,s=[];if(d===O.act)({n,s}=kgHit(G,{},P.act,d,n,[]));else if(kgMon(G,d).tera){n=0;s=['tera']}d.dmg+=n;kgSay(G,'hit',{p:1-W.p,u:d.u,n,s,by:P.act?.u});return true}
    return false}
  const P=G.P[G.me],O=G.P[1-G.me],x=mv.u&&P.hand.find(c=>c.u===mv.u),out=()=>{P.hand=P.hand.filter(c=>c!==x)};
  if(['bench','evolve','energy','play'].includes(mv.a)){if(!x)return false;const S=kgSpots(G,x);
    if(mv.a==='bench'){if(x.k!=='m'||!S.includes('bench'))return false;out();P.bench.push(kgPut(x,G.turn));kgSay(G,'bench',{p:G.me,u:x.u});return true}
    if(mv.a==='energy'){if(x.k!=='e'||!S.includes(mv.on))return false;out();kgFind(P,mv.on).en.push(x);P.did.en=1;kgSay(G,'energy',{p:G.me,u:x.u,on:mv.on});return true}
    if(mv.a==='evolve'){if(x.k!=='m'||kgIsB(G,x)||!S.includes(mv.on))return false;out();const m=kgFind(P,mv.on),was=m.u;m.under.unshift({u:m.u,k:'m',c:m.c,pic:m.pic});kgClear(m);m.u=x.u;m.c=x.c;m.pic=x.pic;m.evo=G.turn;kgSay(G,'evolve',{p:G.me,u:x.u,was});return true}
    if(x.k!=='t'||!S.length||(S[0]==='go'?false:!S.includes(mv.on)))return false;out();P.disc.push(x);if(KG_TR[x.c][1]==='Supporter')P.did.sup=1;kgSay(G,'play',{p:G.me,u:x.u,c:x.c,on:mv.on});
    if(x.c==='potion'){const m=kgFind(P,mv.on),n=Math.min(30,m.dmg);m.dmg-=n;kgSay(G,'heal',{p:G.me,u:m.u,n})}
    if(x.c==='switch'){kgSwap(P,mv.on);kgSay(G,'swap',{p:G.me,u:mv.on})}
    if(x.c==='boss'){kgSwap(O,mv.on);kgSay(G,'swap',{p:1-G.me,u:mv.on})}
    if(x.c==='nest'){const L=P.deck.filter(c=>kgIsB(G,c)),c=L.find(c=>c.u===mv.pick)||L.sort((a,b)=>kgBest(G.D[b.c])+G.D[b.c].hp/4-kgBest(G.D[a.c])-G.D[a.c].hp/4)[0];if(c){P.deck=P.deck.filter(y=>y!==c);P.bench.push(kgPut(c,G.turn));kgShuf(P.deck,KGR);kgSay(G,'bench',{p:G.me,u:c.u,nest:1})}else{kgShuf(P.deck,KGR);kgSay(G,'none',{p:G.me})}}
    if(x.c==='retr'){const L=P.disc.filter(c=>c.k==='e').slice(0,2);P.disc=P.disc.filter(c=>!L.includes(c));P.hand.push(...L);kgSay(G,'draw',{p:G.me,u:L.map(c=>c.u),why:'back'})}
    if(x.c==='nemona')kgTake(G,G.me,3);if(x.c==='prof'){P.disc.push(...P.hand);P.hand=[];kgSay(G,'toss',{p:G.me});kgTake(G,G.me,7)}
    return true}
  if(mv.a==='run'){if(!kgCanRun(G,P)||!P.bench.some(m=>m.u===mv.on))return false;const m=P.act,n=kgMon(G,m).rc;P.disc.push(...m.en.splice(0,n));P.did.run=1;kgSwap(P,mv.on);kgSay(G,'swap',{p:G.me,u:mv.on,paid:n,run:1});return true}
  if(mv.a==='end'){kgSay(G,'end',{p:G.me});G.todo=['check','ko','next'];return true}
  if(mv.a==='attack'){const m=P.act,a=m&&kgMon(G,m).a[mv.i];if(!a||!kgCanAtk(G,m)||kgNeed(m,a))return false;kgAttack(G,m,a);G.todo.push('ko','check','ko','next');return true}
  return false}

function kgAttack(G,m,a){const p=G.me,P=G.P[p],O=G.P[1-p],d=O.act,ops=a.o,has=k=>ops.find(o=>o[0]===k),num=o=>parseInt(o.slice(1))||0;kgSay(G,'attack',{p,u:m.u,n:a.n});
  if(m.zz==='c'&&!kgCoin(G,'confused')){m.dmg+=30;kgSay(G,'hit',{p,u:m.u,n:30,s:['muddle']});return}
  if(ops.includes('t')&&!kgCoin(G,'tails')){kgSay(G,'miss',{p,u:m.u});return}
  let base=a.d+kgPlus(G,a,m,d);
  if(has('m')){const k=num(has('m'));let h=0;if(k)for(let i=0;i<k;i++)h+=kgCoin(G,'times');else while(h<20&&kgCoin(G,'until'))h++;base=a.d*h}
  if(has('u')&&kgCoin(G,'more'))base+=num(has('u'));
  if(has('n')){const [k,v]=has('n').slice(1).split('.').map(Number);for(let i=0;i<k;i++)if(kgCoin(G,'more'))base+=v}
  const safe=d.safe>=G.turn;
  if(base>0){const {n,s}=kgHit(G,a,m,d,base,ops);d.dmg+=n;kgSay(G,'hit',{p:1-p,u:d.u,n,s,by:m.u})}else if(a.d||has('m'))kgSay(G,'miss',{p,u:m.u});
  for(const o of ops){const k=o[0],v=num(o);
    if(k==='f'||k==='j'){if(safe)continue;if(k==='f'&&!kgCoin(G,o[1]==='o'?'zap':'bad'))continue;if(o[1]==='o'){const e=d.en.pop();if(e){O.disc.push(e);kgSay(G,'lose',{p:1-p,u:d.u,n:1})}}else kgBad(G,1-p,o[1])}
    if(k==='r'&&!safe){d.stay=G.turn+1;kgSay(G,'note',{p:1-p,u:d.u,w:'stay'})}
    if(k==='h'&&m.dmg){const n=Math.min(v,m.dmg);m.dmg-=n;kgSay(G,'heal',{p,u:m.u,n})}
    if(k==='s'){m.dmg+=v;kgSay(G,'hit',{p,u:m.u,n:v,s:['self']})}
    if(k==='e'&&m.en.length){const L=m.en.splice(0,v===9?99:v);P.disc.push(...L);kgSay(G,'lose',{p,u:m.u,n:L.length,self:1})}
    if(k==='d')kgTake(G,p,v);
    if(k==='x'){m.no=G.turn+2;kgSay(G,'note',{p,u:m.u,w:'rest'})}
    if(k==='w'){m.less=v;m.lessT=G.turn+1;kgSay(G,'note',{p,u:m.u,w:'less',n:v})}
    if(k==='g'&&kgCoin(G,'safe')){m.safe=G.turn+1;kgSay(G,'note',{p,u:m.u,w:'safe'})}
    if(k==='a')G.todo.push('snipe any '+v);if(k==='B')G.todo.push('snipe bench '+v);if(k==='S')G.todo.push('swap '+(v?1:0))}}

// carries on with whatever is due until somebody has to choose or it is the next player's move
function kgGo(G){while(!G.wait&&!G.over&&G.todo.length){const [t,x,y]=G.todo.shift().split(' '),p=G.me,P=G.P[p],O=G.P[1-p];
  if(t==='deal'){ // 7 cards each. No Basic Pokémon = show the hand, shuffle, try again. The other player gets a card for each extra try
    const hasB=q=>q.hand.some(c=>kgIsB(G,c)),deal=i=>{const q=G.P[i];q.deck.push(...q.hand);q.hand=[];kgShuf(q.deck,KGR);q.hand=q.deck.splice(-7)};deal(0);deal(1);
    for(let i=0;i<200;i++){const b=G.P.map(hasB);if(b[0]&&b[1])break;if(!b[0]&&!b[1]){deal(0);deal(1);continue}const q=b[0]?1:0;kgSay(G,'again',{p:q});G.P[q].mull++;deal(q)}
    kgSay(G,'dealt');G.todo=['start '+p,'start '+(1-p),'prizes']}
  if(t==='start')G.wait={t:'start',p:+x};
  if(t==='prizes'){G.P.forEach(q=>{q.prz=q.deck.splice(-G.need)});kgSay(G,'prizes');G.P.forEach((q,i)=>{if(q.mull)kgTake(G,1-i,q.mull,'bonus')});G.todo=['turn']}
  if(t==='next'){G.me=1-p;G.todo.push('turn')}
  if(t==='turn'){G.turn++;const q=G.P[G.me];q.did={};kgSay(G,'turn',{p:G.me});if(!q.deck.length){G.over={w:1-G.me,why:'deck'};kgSay(G,'over');return}kgTake(G,G.me,1,'turn')}
  if(t==='swap'&&P.act&&P.bench.length)G.wait={t:'swap',p,opt:+x};
  if(t==='snipe'&&P.act&&(x==='any'||O.bench.length))G.wait={t:'snipe',p,any:x==='any'?1:0,n:+y};
  if(t==='check')kgCheck(G);
  if(t==='ko')kgKO(G);
  if(t==='prize'){const q=G.P[+x],n=Math.min(+y,q.prz.length);if(n)G.wait={t:'prize',p:+x,n}}
  if(t==='won'){const w=G.P.map((q,i)=>(!q.prz.length?1:0)+(kgAll(G.P[1-i]).length?0:1));if(w[0]||w[1]){G.over={w:w[0]===w[1]?-1:w[0]>w[1]?0:1,why:w[0]===w[1]?'tie':!G.P[w[0]>w[1]?0:1].prz.length?'prizes':'empty'};kgSay(G,'over')}}
  if(t==='promote'&&!G.P[+x].act&&G.P[+x].bench.length)G.wait={t:'promote',p:+x}}}

// between turns: Poisoned, Burned, Asleep, Paralyzed, in that order
function kgCheck(G){const both=f=>[G.me,1-G.me].forEach(p=>{const m=G.P[p].act;if(m)f(m,p)});
  both((m,p)=>{if(m.k){m.dmg+=10;kgSay(G,'hit',{p,u:m.u,n:10,s:['poison']})}});
  both((m,p)=>{if(m.b){m.dmg+=20;kgSay(G,'hit',{p,u:m.u,n:20,s:['burn']});if(kgCoin(G,'burn',p)){m.b=0;kgSay(G,'cure',{p,u:m.u,k:'b'})}}});
  both((m,p)=>{if(m.zz==='z'&&kgCoin(G,'wake',p)){m.zz='';kgSay(G,'cure',{p,u:m.u,k:'z'})}});
  both((m,p)=>{if(m.zz==='p'&&p===G.me){m.zz='';kgSay(G,'cure',{p,u:m.u,k:'p'})}})}
function kgKO(G){const px=[0,0];let any=0;[1-G.me,G.me].forEach(p=>{const P=G.P[p];kgAll(P).filter(m=>!kgLeft(G,m)).forEach(m=>{any=1;const n=kgMon(G,m).px;px[1-p]+=n;kgSay(G,'ko',{p,u:m.u,n});if(P.act===m)P.act=null;else P.bench=P.bench.filter(b=>b!==m);P.disc.push(...kgLoose(m));kgSay(G,'gone',{p,u:m.u})})});
  if(any)G.todo.unshift(...[G.me,1-G.me].filter(p=>px[p]).map(p=>`prize ${p} ${px[p]}`),'won',`promote ${1-G.me}`,`promote ${G.me}`)}

/* ---------- a sensible player ----------
   Used by the computer, and by the coach to suggest his next move. Returns a move with why:'…' (tcgplay.js has the words).
   It only looks at things that player is allowed to see. gentle = makes the kind of slips a beginner makes. */
function kgThink(G,gentle=false){const W=G.wait;
  if(W){const P=G.P[W.p],O=G.P[1-W.p];
    if(W.t==='first')return {a:'first',me:false,why:'first'}; // second can attack straight away
    if(W.t==='start'){const B=P.hand.filter(x=>kgIsB(G,x)),v=x=>{const c=G.D[x.c],cheap=Math.min(...c.a.filter(a=>a.d).map(a=>a.c.length),4);return c.hp-cheap*25-(c.px>1?60:0)};B.sort((a,b)=>v(b)-v(a));return {a:'start',act:B[0].u,bench:B.slice(1,6).map(x=>x.u),why:'start'}}
    if(W.t==='prize')return {a:'prize',i:0,why:'prize'};
    if(W.t==='snipe'){const L=(W.any?kgAll(O):O.bench).map(m=>({m,l:kgLeft(G,m)}));L.sort((a,b)=>(b.l<=W.n)*kgMon(G,b.m).px-(a.l<=W.n)*kgMon(G,a.m).px||a.l-b.l);return {a:'snipe',on:L[0].m.u,why:'snipe'}}
    if(W.t==='swap'&&W.opt&&!P.bench.some(m=>kgReady(G,m,O.act)>=30))return {a:'swap',on:0,why:'stay'};
    const L=[...P.bench].sort((a,b)=>kgFit(G,b,O.act)-kgFit(G,a,O.act));return {a:W.t,on:L[0].u,why:W.t}}
  const P=G.P[G.me],O=G.P[1-G.me],H=P.hand,act=P.act,d=O.act,slip=n=>gentle&&KGR()<n;
  const evo=H.filter(x=>x.k==='m'&&G.D[x.c].st).flatMap(x=>kgSpots(G,x).map(on=>({a:'evolve',u:x.u,on,why:'evolve'}))).sort((a,b)=>(b.on===act.u)-(a.on===act.u));if(evo.length&&!slip(.15))return evo[0];
  const bas=H.find(x=>x.k==='m'&&kgIsB(G,x));if(bas&&P.bench.length<5)return {a:'bench',u:bas.u,why:'bench'};
  const tr=k=>H.find(x=>x.k==='t'&&x.c===k&&!kgWhyNot(G,x)&&!(k!=='switch'&&k!=='boss'&&false));
  if(tr('nest')&&P.bench.length<3)return {a:'play',u:tr('nest').u,why:'nest'};
  const best=m=>kgMon(G,m).a.map((a,i)=>({a,i,v:kgGuess(G,a,m,d)+(a.d?0:4)+a.o.length,need:kgNeed(m,a)}));
  const nowV=m=>Math.max(0,...best(m).filter(x=>!x.need).map(x=>x.v));
  const en=H.find(x=>x.k==='e');
  if(en&&!P.did.en){const gain=m=>{const L=best(m),v=nowV(m),up=Math.max(0,...L.filter(x=>x.need===1).map(x=>x.v))-v,later=Math.max(0,...L.filter(x=>x.need>1).map(x=>x.v/(x.need+1)));
      const kg=Math.max(up,later),dying=m===act&&kgThreat(G)>=kgLeft(G,m);return kg<=0?-1:kg*(m===act?(up>0?2:dying?.5:1.3):1)};
    const L=kgAll(P).map(m=>({m,g:gain(m)})).sort((a,b)=>b.g-a.g);const t=slip(.3)?L[Math.floor(KGR()*L.length)]:L[0];if(t.g>0||gentle)return {a:'energy',u:en.u,on:t.m.u,why:t.m===act?'enAct':'enBench'}}
  if(!H.some(x=>x.k==='e')&&tr('retr')&&!P.did.en)return {a:'play',u:tr('retr').u,why:'retr'};
  const canHit=kgCanAtk(G,act),koAct=canHit&&nowV(act)>=kgLeft(G,d);
  if(canHit&&!koAct&&tr('boss')&&!gentle){const t=O.bench.filter(m=>Math.max(0,...kgMon(G,act).a.filter(a=>!kgNeed(act,a)&&!a.o.includes('t')).map(a=>kgGuess(G,a,act,m)))>=kgLeft(G,m)).sort((a,b)=>kgMon(G,b).px-kgMon(G,a).px)[0];if(t)return {a:'play',u:tr('boss').u,on:t.u,why:'boss'}}
  if(tr('nemona')&&H.length<=7&&P.deck.length>8)return {a:'play',u:tr('nemona').u,why:'nemona'};
  if(tr('prof')&&H.length<=4&&P.deck.length>14)return {a:'play',u:tr('prof').u,why:'prof'};
  if(tr('potion')&&!slip(.3)){const L=kgAll(P).filter(m=>m.dmg>=30).sort((a,b)=>(b===act)-(a===act)||b.dmg-a.dmg);if(L[0])return {a:'play',u:tr('potion').u,on:L[0].u,why:'potion'}}
  // is somebody on the Bench better placed to fight?
  if(!kgFirstEver(G)&&P.bench.length){const cur=canHit?nowV(act):0,L=P.bench.map(m=>({m,v:kgReady(G,m,d)})).sort((a,b)=>b.v-a.v)[0];
    if(L.v>=20&&(cur<10||(L.v>=kgLeft(G,d)&&!koAct))){if(tr('switch'))return {a:'play',u:tr('switch').u,on:L.m.u,why:'switch'};if(kgCanRun(G,P)&&!slip(.4))return {a:'run',on:L.m.u,why:'run'}}}
  if(canHit){const L=best(act).filter(x=>!x.need&&!(x.a.o.some(o=>o[0]==='s'&&+o.slice(1)>=kgLeft(G,act))&&x.v<kgLeft(G,d)));const left=kgLeft(G,d);L.sort((a,b)=>(Math.min(b.v,left+1)-b.a.o.filter(o=>/^[sex]/.test(o)).length*3)-(Math.min(a.v,left+1)-a.a.o.filter(o=>/^[sex]/.test(o)).length*3));
    if(L.length)return {a:'attack',i:(slip(.25)?L[L.length-1]:L[0]).i,why:L[0].v>=left?'ko':'attack'}}
  return {a:'end',why:kgFirstEver(G)?'endFirst':'end'}}
// what a Pokémon could do to d if it were Active now, and how good a choice it is to send out
function kgReady(G,m,d){if(!d||m.no>=G.turn)return 0;return Math.max(0,...kgMon(G,m).a.filter(a=>!kgNeed(m,a)).map(a=>kgGuess(G,a,m,d)))}
const kgFit=(G,m,d)=>kgReady(G,m,d)*2+m.en.length*15+kgLeft(G,m)/4;
// the most the other Active Pokémon could do next turn with one more Energy
function kgThreat(G){const P=G.P[G.me],O=G.P[1-G.me];return O.act&&P.act?Math.max(0,...kgMon(G,O.act).a.filter(a=>kgNeed(O.act,a,1)===0).map(a=>kgGuess(G,a,O.act,P.act))):0}

if(typeof module!=='undefined')module.exports={kgParse,kgDeck,kgNew,kgDo,kgThink,kgMine,kgAll,kgLeft,kgMon,kgSpots,kgStuck,kgWhyNot,kgNeed,kgHit,kgIsB,kgPut,KG_TR,dice:f=>{KGR=f}};
