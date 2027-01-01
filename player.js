'use strict';
/* player.js: one player, several devices. Family sync (sync.js) has always matched the cards. This matches the rest for a
   player who uses more than one device: XP, coins, things bought, rewards, badges, dream packs and dream cards, games and looks.

   HOW: every player in the family data has an entry, P[id] = {d, R, G}.
     d  numbers that go up AND down (coins spent, packs waiting, copies of a dream card…). Each device only ever writes its
        own share, d[device].N, and the total is the sum of the shares. So two devices can both earn, or both spend,
        before they meet, and nothing is counted twice or lost.
     R  things he picks (partner, card design, favourite nine…): [time, value], the newest wins. null = taken off.
     G  things that are only ever won (badges, chests opened, things bought): both sides are kept.
   base = what this device held after its last sync. Anything different from base was done here since then, so no other file
   has to say what it changed.
   SAME PRIZE ON TWO DEVICES (today's free pack, a chest) before they meet: each writes a slip in d[device].g, and the
   device with the later id takes its copy back.
   JOINING: a device that already has things of its own joins at the larger of the two numbers, never the sum, because it may
   be an old copy of the same player. Who is who: picked on the welcome page or in Grown-ups corner, or the same name.
   STAYS ON EACH DEVICE: photos, recordings, memories, his own designed cards, the sorting pile, connected friends.
   RULES: never replace prof, prof.mart, DREAM or anything inside them: open pages hold on to them, so change them in place.
     Never call save(), save2() or saveDream() here: they start another sync. A new saved number goes in smRead and smWrite.
   Names start sm, classes sm-. Loads after every file that keeps something. Does nothing in a friend's copy. */
const SM_KEY='pokedex.player.v1',SM_SLIP=45*864e5;
let SM={code:'',dev:'',pid:'',base:null,P:{}};try{SM={...SM,...JSON.parse(localStorage.getItem(SM_KEY)||'{}')}}catch(e){}
const smSave=()=>{try{localStorage.setItem(SM_KEY,JSON.stringify(SM))}catch(e){}};
const smId=()=>[...crypto.getRandomValues(new Uint8Array(5))].map(b=>b.toString(16).padStart(2,'0')).join('');
const smCopy=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x)),smNum=x=>typeof x==='number'&&isFinite(x)?x:0;
const smNorm=s=>{s=String(s||'').trim().toLowerCase();return s==='trainer'?'':s};
const smOn=()=>syncOn()&&!!sync.code;

/* ---------- what he has, as three flat lists ---------- */
const SM_PROF=new Set(['onboarded','mv','giftXP','giftDay','giftLast','giftRot','giftFact','giftLog','ach','tre','certs','verSeen','worth','safe','vchk','card','rw','mart','xmas']); // the rest of prof goes in R as it is. mv has its own merge (masters.js)
const SM_MAPS=['safe','vchk','card'],SM_WON=['ach','tre','certs','verSeen','worth'];
function smRead(){const N={},R={},G={},n=(k,v)=>{if(typeof v==='number'&&isFinite(v))N[k]=v},r=(k,v)=>{if(v!==undefined&&v!==null)R[k]=smCopy(v)},g=(k,v)=>{if(v!==undefined&&v!==null&&v!=='')G[k]=smCopy(v)};
  for(const k in prof)if(!SM_PROF.has(k))r('p/'+k,prof[k]);
  if(!smNorm(prof.name))delete R['p/name'];if(!prof.partner)delete R['p/partner'];if(!prof.fav)delete R['p/fav']; // not picked yet
  SM_MAPS.forEach(m=>{for(const k in prof[m]||{})r(`q/${m}/${k}`,prof[m][k])});SM_WON.forEach(m=>{for(const k in prof[m]||{})g(`w/${m}/${k}`,prof[m][k])});
  n('gift',prof.giftXP);if(prof.giftDay)g('gift',{day:prof.giftDay,n:prof.giftLast||0,rot:prof.giftRot||0,fact:prof.giftFact||''});if(prof.giftLog?.length)g('giftLog',prof.giftLog);
  const rw=prof.rw||{};for(const k in rw.claimed||{})g('rw/'+k,rw.claimed[k]);['title','aura'].forEach(k=>{if(rw[k]!==undefined)r('rw/'+k,rw[k])});
  const m=prof.mart||{};n('spent',m.spent);for(const k in m.stickers||{})n('st/'+k,m.stickers[k]);for(const k in m.owned||{})g('own/'+k,m.owned[k]);(m.eggs||[]).forEach(e=>r('egg/'+e.t,e));
  for(const k in m)if(!['spent','stickers','owned','eggs'].includes(k))r('m/'+k,m[k]);
  for(const y in prof.xmas||{}){const x=prof.xmas[y];for(const k in x)if(k==='got')for(const i in x.got)n(`xg/${y}/${i}`,x.got[i]);else if(k==='open')for(const i in x.open)g(`xo/${y}/${i}`,x.open[i]);else r(`x/${y}/${k}`,x[k])}
  g('celeb',celebrated.lv);
  const q=PLAY.game;n('qz',q.xp);for(const w in q.week||{})n('qw/'+w,q.week[w]);g('qbest',q.best);if(q.day)g('qday',{day:q.day,n:q.xpToday||0});for(const w in PLAY.claimed)g('wk/'+w,PLAY.claimed[w]);if(PLAY.fams?.length)g('fams',PLAY.fams);
  n('bt',BT.xp);n('bw',BT.wins);if(BT.beaten.length)g('beat',BT.beaten);if(BT.champ)g('champ',true);if(BT.day)g('bday',{day:BT.day,n:BT.xpToday||0});
  const D=DREAM;n('d/opened',D.opened);n('d/lvUsed',D.lvUsed);['bank','dust','cp'].forEach(k=>n('d/'+k,D[k]));for(const k in D.seen||{})n('ds/'+k,D.seen[k]);for(const k in D.cards)n('dc/'+k,D.cards[k]);
  ['dayAcc','hello'].forEach(k=>g('d/'+k,D[k]));['tru','ms','sets'].forEach(a=>{for(const k in D[a]||{})g(`D/${a}/${k}`,D[a][k])});['nine','gift'].forEach(k=>r('d/'+k,D[k]));
  if(D.hall){n('hg',D.hall.g);g('hbest',D.hall.best);r('h/gs',D.hall.gs);r('h/since',D.hall.since)}
  n('nw',NP.wins);n('np',NP.pages);['wonDay','top','pct','seen'].forEach(k=>{if(NP[k])g('n/'+k,NP[k])});
  ['pockets','ppb','gb','p1r'].forEach(k=>r('b/'+k,BD[k]));if(DECKS.length)r('decks',DECKS);
  SB.items.forEach(x=>r('si/'+x.k,x));SB.sold.forEach(x=>g('sd/'+x.date,x));
  return {N,R,G}}
// writes the lists back, touching only what is different. v===undefined = not there any more
function smWrite(N,R,G){const now=smRead(),put=(o,k,v)=>{if(v===undefined||v===null)delete o[k];else o[k]=smCopy(v)},sub=(o,k,d={})=>o[k]=o[k]||d,m=MT();
  const cut=k=>{const i=k.indexOf('/');return i<0?[k,'']:[k.slice(0,i),k.slice(i+1)]};
  for(const k in N){const v=N[k];if(now.N[k]===v)continue;const [a,b]=cut(k);
    if(a==='gift')prof.giftXP=v;else if(a==='spent')m.spent=v;else if(a==='st')m.stickers[b]=v;else if(a==='xg'){const [y,i]=cut(b);sub(sub(sub(prof,'xmas'),y),'got')[i]=v}
    else if(a==='qz')PLAY.game.xp=v;else if(a==='qw')sub(PLAY.game,'week')[b]=v;else if(a==='bt')BT.xp=v;else if(a==='bw')BT.wins=v;
    else if(a==='d')DREAM[b]=v;else if(a==='ds')sub(DREAM,'seen')[b]=v;else if(a==='dc'){if(v>0)DREAM.cards[b]=v;else delete DREAM.cards[b]}else if(a==='hg')sub(DREAM,'hall',{since:'',g:0,gs:[],best:null}).g=v;
    else if(a==='nw')NP.wins=v;else if(a==='np')NP.pages=v}
  for(const k in R){const v=R[k];if(flat(now.R[k])===flat(v===null?undefined:v))continue;const [a,b]=cut(k);
    if(a==='p')put(prof,b,v);else if(a==='q'){const [x,i]=cut(b);put(sub(prof,x),i,v)}else if(a==='rw')put(rwState(),b,v??'');else if(a==='m')put(m,b,v);
    else if(a==='egg'){const i=m.eggs.findIndex(e=>String(e.t)===b);if(v===null){if(i>=0)m.eggs.splice(i,1)}else if(i<0){m.eggs.push(smCopy(v));m.eggs.sort((x,y)=>x.t-y.t)}}
    else if(a==='x'){const [y,i]=cut(b);put(sub(sub(prof,'xmas'),y),i,v)}else if(a==='d')put(DREAM,b,v);else if(a==='h')put(sub(DREAM,'hall',{since:'',g:0,gs:[],best:null}),b,v??(b==='gs'?[]:''));
    else if(a==='b'){if(v!==null)BD[b]=v}else if(a==='decks')DECKS.splice(0,DECKS.length,...smCopy(v||[]));
    else if(a==='si'){const i=SB.items.findIndex(x=>x.k===b);if(v===null){if(i>=0)SB.items.splice(i,1)}else if(i<0){SB.items.push(smCopy(v));SB.slot=Math.max(SB.slot,v.slot||0)}else SB.items[i]=smCopy(v)}}
  for(const k in G){const v=G[k];if(flat(now.G[k])===flat(v))continue;const [a,b]=cut(k);
    if(a==='w'){const [x,i]=cut(b);put(sub(prof,x),i,v)}else if(a==='gift'){prof.giftDay=v.day;prof.giftLast=v.n;prof.giftRot=v.rot;prof.giftFact=v.fact}else if(a==='giftLog')prof.giftLog=smCopy(v);
    else if(a==='rw')rwState().claimed[b]=v;else if(a==='own')m.owned[b]=v;else if(a==='xo'){const [y,i]=cut(b);sub(sub(sub(prof,'xmas'),y),'open')[i]=v}else if(a==='celeb')celebrated.lv=v;
    else if(a==='qbest')PLAY.game.best=v;else if(a==='qday'){PLAY.game.day=v.day;PLAY.game.xpToday=v.n}else if(a==='wk')PLAY.claimed[b]=smCopy(v);else if(a==='fams')PLAY.fams=smCopy(v);
    else if(a==='beat')BT.beaten=smCopy(v);else if(a==='champ')BT.champ=true;else if(a==='bday'){BT.day=v.day;BT.xpToday=v.n}
    else if(a==='d')DREAM[b]=smCopy(v);else if(a==='D'){const [x,i]=cut(b);sub(DREAM,x)[i]=smCopy(v)}else if(a==='hbest')sub(DREAM,'hall',{since:'',g:0,gs:[],best:null}).best=smCopy(v);
    else if(a==='n')NP[b]=v;else if(a==='sd'&&!SB.sold.some(x=>x.date===b)){SB.sold.push(smCopy(v));SB.sold.sort((x,y)=>x.date<y.date?-1:1)}}
  if(prof.giftDay){prof.giftRot??=0;prof.giftFact??='';prof.giftLast??=0}
  save20();try{localStorage.setItem(PKEY,JSON.stringify(PLAY));localStorage.setItem(BKEY,JSON.stringify(BT));localStorage.setItem(DREAM_KEY,JSON.stringify(DREAM))}catch(e){}npSave();bSave();saveDecks();sbSave();
  bLayout();rwPartners();mtApply()}

/* ---------- joining two copies: the answer is the same whichever side asks ---------- */
const SM_FIRST=/^w\/(ach|certs)\//; // dates: the day it was first won
function smTop(k,a,b){if(a===undefined)return b;if(b===undefined)return a;
  if(k==='giftLog')return [...new Set([...a,...b])].sort().slice(-30);if(Array.isArray(a)&&Array.isArray(b))return [...new Set([...a,...b])].sort((x,y)=>x<y?-1:x>y?1:0);
  if(a&&b&&typeof a==='object'&&typeof b==='object'){if(a.day&&b.day&&a.day!==b.day)return a.day>b.day?a:b;const p=a.n??a.v??0,q=b.n??b.v??0;return p!==q?(p>q?a:b):flat(a)>=flat(b)?a:b}
  if(typeof a!==typeof b)return typeof a==='object'?a:typeof b==='object'?b:String(a)>=String(b)?a:b;return (SM_FIRST.test(k)?a<b:a>b)?a:b}
const smNewer=(a,b)=>!a?b:!b?a:a[0]!==b[0]?(a[0]>b[0]?a:b):flat(a)>=flat(b)?a:b;
function smMergeP(a,b){if(!a)return b;if(!b)return a;if(a.to||b.to)return {to:a.to&&b.to?(a.to<b.to?a.to:b.to):a.to||b.to};const o={d:{...a.d},R:{...a.R},G:{...a.G}};
  for(const k in b.d)if(!o.d[k]||b.d[k].s>o.d[k].s)o.d[k]=b.d[k];for(const k in b.R)o.R[k]=smNewer(o.R[k],b.R[k]);for(const k in b.G)o.G[k]=smTop(k,o.G[k],b.G[k]);
  const W=Object.keys(o.G).filter(k=>k.startsWith('w/worth/')).sort();W.slice(0,-120).forEach(k=>delete o.G[k]);return o} // his value chart keeps 120 days, like mix.js
const smSum=P=>{const T={};for(const d in P.d)for(const k in P.d[d].N)T[k]=(T[k]||0)+P.d[d].N[k];return T};
const smMe=()=>SM.P[SM.pid],smMine=()=>{const P=smMe();return P.d[SM.dev]=P.d[SM.dev]||{s:0,N:{},g:{}}};
const smAdd=(k,n)=>{if(!n)return;const d=smMine();d.N[k]=(d.N[k]||0)+n;d.s++};
const smSet=(k,v)=>{const P=smMe();P.R[k]=[Math.max(Date.now(),(P.R[k]?.[0]||0)+1),v]};

/* ---------- what was done here since the last sync ---------- */
const SM_UP=['d/opened','gift','spent','qz','bt']; // these never go down by themselves
const smLost=L=>SM_UP.some(k=>smNum(L.N[k])<smNum(SM.base.N[k]))||!!SM.base.R['p/name']&&!L.R['p/name'];
function smCollect(){if(!smMe())return;if(!SM.base)return smJoin(SM.pid);const L=smRead(),B=SM.base,P=smMe();
  if(smLost(L)){smJoin(SM.pid);return} // a backup was loaded, or the browser lost something: never pass that on as if he had undone it
  for(const k in L.N)smAdd(k,L.N[k]-smNum(B.N[k]));
  for(const k in L.R)if(flat(L.R[k])!==flat(B.R[k]))smSet(k,L.R[k]);for(const k in B.R)if(!(k in L.R))smSet(k,null);
  for(const k in L.G)if(flat(L.G[k])!==flat(B.G[k])){smSlip(k,L.G[k],B.G[k]);P.G[k]=smTop(k,P.G[k],L.G[k])}
  SM.base=L;smSave()}
// a slip for every prize another device could hand out too: [which number, how much, when]
function smSlip(k,v,was){const t=Date.now(),s=(id,key,n)=>{const d=smMine();d.g[id]=[key,n,t];d.s++};
  if(k==='d/dayAcc'){if(was)for(let i=Math.min(DR_WAIT,dDays(was,v))-1;i>=0;i--){const d=new Date(Date.parse(v)-i*864e5),w=d.getUTCDay();s('day:'+d.toISOString().slice(0,10),'d/bank',w===0||w===6?2:1)}}
  else if(k.startsWith('rw/')&&!was){const r=RW[k.slice(3)];if(r?.kind==='packs')s(k,'d/lvUsed',-r.n)}
  else if(k.startsWith('D/tru/')&&!was&&v===2)s(k,'d/bank',DR_PER.tru);
  else if(k==='n/wonDay')s('nine:'+v,'d/bank',1);else if(k==='d/hello'&&!was)s(k,'d/bank',1)}
function smSettle(){const P=smMe(),d=smMine(),ids=Object.keys(P.d),old=Date.now()-SM_SLIP;
  for(const id in d.g){const [k,n,t]=d.g[id];if(ids.some(x=>x<SM.dev&&P.d[x].g?.[id])){const have=smSum(P)[k]||0;smAdd(k,-(k==='d/bank'?Math.min(n,Math.max(0,have)):n));delete d.g[id];d.s++}else if(t<old){delete d.g[id];d.s++}}
  // both devices spent the same last pack or coin dust: let him off. Only one device does it, so it is done once
  if(ids.sort()[0]===SM.dev){const T=smSum(P);for(const k in T)if(T[k]<0&&k!=='d/lvUsed')smAdd(k,-T[k])}}

/* ---------- joining a player ---------- */
function smJoin(pid){const P=SM.P[pid];SM.pid=pid;const L=smRead(),T=smSum(P),had=Object.keys(P.d).length>0;
  const far=(N,G)=>[N['d/opened'],Object.keys(G).filter(k=>k.startsWith('rw/')).length,smNum(N.qz)+smNum(N.gift)+smNum(N.bt),N['ds/cards']].map(smNum),a=far(L.N,L.G),b=far(T,P.G),i=a.findIndex((x,j)=>x!==b[j]);
  const lead=!had||i>=0&&a[i]>b[i]; // the one that has been played more says how he looks
  for(const k in L.N){const t=T[k],l=L.N[k];smAdd(k,(t===undefined||lead&&(k==='d/lvUsed'||k==='d/cp')?l:k==='d/lvUsed'||k==='d/cp'?t:Math.max(t,l))-(t||0))}
  for(const k in L.R)if(!P.R[k]||lead&&flat(P.R[k][1])!==flat(L.R[k]))smSet(k,L.R[k]);
  for(const k in L.G)P.G[k]=smTop(k,P.G[k],L.G[k]);smMine();SM.base=L;smSave()}
const smIds=()=>Object.keys(SM.P).filter(k=>!SM.P[k].to).sort(),smName=k=>SM.P[k]?.R?.['p/name']?.[1]||'';
function smPick(){let p=SM.pid;for(let i=0;i<9&&SM.P[p]?.to;i++)p=SM.P[p].to;if(p!==SM.pid&&SM.P[p])return p;const L=smIds(),me=smNorm(prof.name);
  if(SM.want&&SM.P[SM.want]&&!SM.P[SM.want].to){p=SM.want;delete SM.want;return p}
  if(SM.P[SM.pid]){const q=me&&L.find(k=>k<SM.pid&&smNorm(smName(k))===me);if(q){SM.P[SM.pid]={to:q};return q}return SM.pid} // two devices made the same player at the same moment
  if(me)return L.find(k=>smNorm(smName(k))===me)||'';return L.length===1?L[0]:''}
function smApply(){const P=smMe(),T=smSum(P),N={},R={},G=P.G;for(const k in T)N[k]=k==='d/lvUsed'?T[k]:Math.max(0,T[k]);for(const k in P.R)R[k]=P.R[k][1];
  smWrite(N,R,G);SM.base=smRead();smSave()}
// another family's code, or unlinked: start again with a new device id, so its old share is never added a second time
function smFresh(){if(SM.code===sync.code)return;SM={code:sync.code,dev:smId(),pid:'',base:null,P:{},...(SM.next?{want:SM.next}:{})};smSave()}

/* ---------- into family sync ---------- */
let smHold=false;{const _tk=takeKeeps;takeKeeps=function(K){if(!smHold)return _tk(K)}}
{const _mi=mergeIn;mergeIn=function(d){if(!smOn())return _mi(d);smFresh();smCollect();
  for(const k in d?.people||{}){const x=d.people[k];if(x&&(x.to||x.d&&x.R&&x.G))SM.P[k]=smMergeP(SM.P[k],x)}
  const all=smIds(),to=smPick();
  if(!to&&!all.length){_mi(d);return} // nobody yet: the old way (an unnamed device takes his name), then syncNow makes the player
  // the cards as always, but his name, looks and dream cards come from the player, not from whoever saved last
  const ex=d.extra||{};smHold=true;try{_mi({...d,extra:{...ex,prof:{mv:ex.prof?.mv}}})}finally{smHold=false}
  if(to){if(to!==SM.pid||!SM.base)smJoin(to);smSettle();smApply();prof.onboarded=true;save20()}
  for(const k in d.dreams||{}){const x=d.dreams[k];if(k!==DKEEP.id&&x?.d&&typeof x.d.cards==='object'&&(!DKEEP.by[k]||x.at>DKEEP.by[k].at))DKEEP.by[k]=x}saveKeep(); // safe copies are kept, never used by themselves: one may be another player's
  if(to)smCollect();smSave()}}
{const _sn=snapshot;snapshot=function(){if(!smOn())return _sn();if(SM.code===sync.code)smCollect();const s=_sn();if(SM.code===sync.code&&Object.keys(SM.P).length)s.people=smCopy(SM.P);return s}}
let smAt=0,smQ=false;
{const _sy=syncNow;syncNow=async function(quiet){if(!smOn()||syncBusy)return _sy(quiet);smAt=Date.now();smQ=false;const t0=sync.at;await _sy(quiet);smAt=0;
  if(sync.at!==t0&&!smMe()&&(smNorm(prof.name)||!smIds().length)){smFresh();SM.P[SM.pid=smId()]={d:{},R:{},G:{}};smJoin(SM.pid);await _sy(true)}
  snapTiers();dreamSoon()}}
{const _q=queueSync;queueSync=function(){smQ=true;_q()}}
{const _a=savePlay,_b=saveBT;savePlay=function(){_a();queueSync()};saveBT=function(){_b();queueSync()}}
// the free pack for today waits a moment for the sync that is running: the other device may have given it already
{const _de=dreamEarn;dreamEarn=function(){if(smAt&&smMe()&&DREAM.seen&&Date.now()-smAt<8000){dreamSoon();return}return _de()}}
// putting one device down and picking up the other: send the last bits now, not in a few seconds
document.addEventListener('visibilitychange',()=>{if(!document.hidden||!smOn()||!smMe()||!SM.base)return;dreamEarn();const L=smRead();if(smQ||flat(L)!==flat(SM.base)){clearTimeout(syncTimer);syncNow(true)}});

/* ---------- Grown-ups corner: whose device is this? ---------- */
{const _ss=syncSection;syncSection=function(){const h=_ss();if(!smOn()||SM.code!==sync.code)return h;const me=smMe(),L=smIds().filter(k=>k!==SM.pid&&smName(k));if(!me&&!L.length)return h;
  return h+`<p class="hint">${me?`This device is <b>${esc(smName(SM.pid)||'Trainer')}</b>’s. Levels, coins, packs and dream cards match on every device that is theirs.`:'Whose device is this? Their levels, coins, packs and dream cards come across too.'}</p>${L.length?`<div class="backup">${L.map(k=>`<button class="ghost" data-sm="${k}">This is ${esc(smName(k))}’s too</button>`).join('')}</div>`:''}`}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-sm]');if(!b||b.closest('#welcome'))return;
  if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent=`Tap again to join ${smName(b.dataset.sm)}`;return}
  SM.want=b.dataset.sm;if(smMe()){const P=smMe();delete P.d[SM.dev];SM.dev=smId();SM.pid='';SM.base=null}await syncNow();refreshSheet()});

/* ---------- the welcome page: "I already have a Pokédex" ---------- */
const smTidy=c=>c.trim().toLowerCase().replace(/[\s_–—-]+/g,'-').replace(/^-|-$/g,'');
if(typeof startWelcome==='function'){const _sw=startWelcome;startWelcome=function(){_sw();if(!syncOn())return;const ov=$('#welcome'),first=ov?.querySelector('.wl-in');if(!first)return;
  const b=document.createElement('button');b.className='ghost sm-have';b.textContent='I already have a Pokédex';first.querySelector('.wl-next').after(b);b.onclick=()=>smWelcome(ov,first)}}
function smWelcome(ov,first){const d=document.createElement('div');d.className='wl-in sm-in';first.style.display='none';ov.append(d);
  const page=(h,f)=>{d.innerHTML=h;f();riseIn(d)},back=()=>{d.remove();first.style.display='';riseIn(first)};
  const ask=()=>page(`<div class="mask"><span class="big">Type your family code</span></div><div class="mask"><span class="small">Ask a grown-up to help. On the other device, open <b>Albums</b>, then <b>Grown-ups corner</b>, then <b>Family sync</b>.</span></div>
    <form><input id="smCode" class="search" placeholder="Family code" aria-label="Family code" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"><p class="hint" role="status"></p><button class="cta" type="submit">Bring my Pokédex here</button></form><button class="ghost sm-back">Back</button>`,()=>{
    d.querySelector('.sm-back').onclick=back;const f=d.querySelector('form'),say=t=>f.querySelector('.hint').textContent=t,go1=f.querySelector('.cta');let busy1=false;
    f.onsubmit=async e=>{e.preventDefault();if(busy1)return;const c=smTidy(f.querySelector('input').value);if(c.length<12){say('That looks too short. Type every word and the number at the end.');return}
      busy1=true;go1.disabled=true;say('Looking for your Pokédex…');let got;try{got=await rpc('pokedex_get',{p_code:c})}catch(x){say('I couldn’t reach it. Check the internet and try again.');return}finally{busy1=false;go1.disabled=false}
      if(!got?.data?.own){say('No Pokédex has that code. Check each word and try again.');return}
      const P=got.data.people||{},L=Object.keys(P).filter(k=>!P[k].to&&P[k].R?.['p/name']);L.length>1?who(c,P,L):join(c,L[0])}});
  const who=(c,P,L)=>page(`<div class="mask"><span class="big">Who are you?</span></div>${L.map(k=>`<button class="cta" data-sm="${esc(k)}">${esc(P[k].R['p/name'][1])}</button>`).join('')}<button class="ghost sm-back">Back</button>`,()=>{
    d.querySelector('.sm-back').onclick=ask;d.querySelectorAll('[data-sm]').forEach(b=>b.onclick=()=>join(c,b.dataset.sm))});
  const join=async(c,pid)=>{d.querySelectorAll('button').forEach(b=>b.disabled=true);forgetKeeps();sync={code:c,at:''};saveSync();SM.next=pid;smFresh();await syncNow(true);
    if(!sync.at){sync={code:'',at:''};saveSync();smFresh();ask();d.querySelector('.hint').textContent='It stopped half way. Check the internet and try again.';return}
    prof.onboarded=true;save2();applyProfile();renderGens();renderGrid();renderHome();page(`<div class="avatar big">${prof.partner?`<img src="${ART(prof.partner)}" alt="">`:''}</div><div class="mask"><span class="big">Welcome back${smNorm(prof.name)?', '+esc(prof.name):''}!</span></div><div class="mask"><span class="small">${Object.values(own).reduce((s,a)=>s+a.length,0).toLocaleString('en-GB')} cards are here. Play on either one and they stay the same.</span></div><button class="cta">Open my Pokédex</button>`,()=>{
      d.querySelector('.cta').onclick=()=>{go(0);ov.style.transition='clip-path 300ms var(--exit)';ov.style.clipPath='circle(0% at 50% 100%)';setTimeout(()=>ov.remove(),300)}})};
  ask()}
