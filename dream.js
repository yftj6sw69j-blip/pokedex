/* dream.js: pretend packs he opens for fun, his favourite part of the app.
   Dream cards never touch his real collection. There is no money here and no way to buy a pack.

   HOW HE WINS PACKS (dreamEarn): every day 1 (2 on Saturday and Sunday, missed days wait up to DR_WAIT days),
   every 5 real cards 1, every level 3, every weekly challenge 1, a dream that comes true 2, a set milestone
   1 to 10, a Master Star 10, plus the Reward road chests (rewards.js).
   THINGS TO DO WITH THEM: every 10th pack is golden; each set has an album to fill; a repeat turns into dream dust,
   which makes any card he picks; old sets open up the more packs he has opened; and a dream card he later
   scans for real is a dream come true.
   THE PACKS: every pack ever is listed in dreamsets.js and shown by openAllPacks. A 1st Edition pack has the same cards as
   the normal one, with the stamp: its set id and card ids carry ~1 (base1~1, base1~1-4) and dBase() takes that off again.
   Tearing the pack and turning the cards (dreamOpen) is in fx.js. Nothing in this file loops. */
const DREAM_KEY='pokedex.dream.v1',DSET_KEY='pokedex.dreamset.v1';let DREAM={cards:{},lvUsed:0,day:'',opened:0};try{DREAM={...DREAM,...JSON.parse(localStorage.getItem(DREAM_KEY)||'{}')}}catch(e){}
const saveDream=()=>{try{localStorage.setItem(DREAM_KEY,JSON.stringify(DREAM))}catch(e){}if(typeof queueSync==='function')queueSync()};
const DR_CARDS=5,DR_WAIT=7,DR_GOLD=10,DR_GIFT=10,DR_PER={lv:2,wk:1,star:10,tru:2}; // a level already gives 1 through lvUsed, so 2 more makes 3
const dreamPacks=()=>Math.max(0,lvNow()-1-DREAM.lvUsed)+(DREAM.bank||0);
const dreamSpend=()=>{if(DREAM.bank>0)DREAM.bank--;else DREAM.lvUsed++};
const dreamGolden=()=>DREAM.opened%DR_GOLD===DR_GOLD-1;
const dCount=(n,w)=>`${n.toLocaleString('en-GB')} ${w}${n===1?'':'s'}`;

/* ---------- winning packs ----------
   Each thing that wins packs is a number that only counts when it passes its highest so far (DREAM.seen), so taking
   a card out and putting it back never pays twice. */
function dreamReal(){const ids=new Set(),each=new Set();for(const n in own)own[n].forEach(c=>{ids.add(c.id);if((typeof spOf==='function'?spOf(c):c.sp||[]).includes('first'))ids.add(dFirstId(c.id));each.add(c.id+'~'+(c.copy||0))});return {ids,n:each.size}}
function dreamNow(R){return {cards:R.n+(typeof SB!=='undefined'?SB.sold.length:0),lv:lvNow(),wk:Object.values(PLAY.claimed||{}).reduce((s,w)=>s+w.length,0),star:typeof starsNow==='function'?starsNow():0}}
const dDays=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
function dreamDaily(){const t=today();let n=0;for(let i=Math.min(DR_WAIT,dDays(DREAM.dayAcc,t))-1;i>=0;i--){const d=new Date(Date.parse(t)-i*864e5).getUTCDay();n+=d===0||d===6?2:1}
  if(n>0)DREAM.dayAcc=t;return Math.max(0,n)}
function dreamEarn(){if(document.readyState==='loading'||!DEX.length)return;const R=dreamReal(),now=dreamNow(R),was=JSON.stringify(DREAM);
  if(!DREAM.seen){ // first time on this version: count from today, turn old repeats into dust, and a welcome gift
    const old=DREAM.opened>0||R.n>0;DREAM.seen=now;DREAM.bank=old?DR_GIFT:0;DREAM.cp=0;DREAM.gift=old?1:0;DREAM.tru={};
    DREAM.dayAcc=DREAM.day===today()?DREAM.day:new Date(Date.parse(today())-864e5).toISOString().slice(0,10);
    DREAM.dust=Object.values(DREAM.cards).reduce((s,n)=>s+(n-1)*DR_DUST[0],0);for(const id in DREAM.cards)if(R.ids.has(id))DREAM.tru[id]=1}
  const S=DREAM.seen,got=[],up=k=>{const d=Math.max(0,now[k]-(S[k]||0));S[k]=Math.max(S[k]||0,now[k]);return d},c=up('cards'),lv=up('lv'),wk=up('wk'),st=up('star');
  const day=dreamDaily();if(day)got.push([day,day>1?'Your free packs are here':'Your free pack for today']);
  const bulk=c>25; // a backup or another phone's cards arriving all at once: count from there, no prizes
  const tru=Object.keys(DREAM.cards).filter(id=>R.ids.has(id)&&!DREAM.tru[id]);tru.forEach(id=>{DREAM.tru[id]=1});
  if(!bulk){DREAM.cp=(DREAM.cp||0)+c;const k=Math.floor(DREAM.cp/DR_CARDS);DREAM.cp-=k*DR_CARDS;if(k)got.push([k,`${k*DR_CARDS} real cards added`]);
    if(lv)got.push([lv*DR_PER.lv,'You levelled up',lv]);if(wk)got.push([wk*DR_PER.wk,'Challenge done']);if(st)got.push([st*DR_PER.star,'Master Star']);
    tru.forEach(id=>{got.push([DR_PER.tru,'']);if(typeof celebLater==='function')celebLater({kind:'dream',id,name:dName(id),img:dImg(id)})})}
  DREAM.bank+=got.reduce((s,g)=>s+g[0],0);if(JSON.stringify(DREAM)!==was)saveDream();
  const say=got.filter(g=>g[1]);if(say.length)dreamTell(say.reduce((s,g)=>s+g[0]+(g[2]||0),0),say.length>1?'':say[0][1])}
// says so once nothing else is happening on screen
function dreamTell(n,why){let k=0;(function f(){if((busy||open||(typeof catching!=='undefined'&&catching)||document.hidden||$('.dr-ov,.lvreveal,.rw-ov,.tz-found,.fx-cel')||$('#scanner')&&!$('#scanner').hidden)&&k++<200){setTimeout(f,900);return}
  toast(`${why?why+'! ':''}+${dCount(n,'dream pack')}`)})()}
let _dEarnT=0;const dreamSoon=()=>{clearTimeout(_dEarnT);_dEarnT=setTimeout(()=>{const n=dreamPacks();dreamEarn();if(dreamPacks()!==n)dreamHome()},350)};
{const _rhDr=renderHome;renderHome=function(){_rhDr();dreamHome();dreamSoon()}}
{const _svDr=save;save=function(){_svDr();dreamSoon()}}
addEventListener('DOMContentLoaded',dreamSoon);document.addEventListener('visibilitychange',()=>{if(!document.hidden)dreamSoon()});

/* ---------- the sets ---------- */
// old sets, each opening once he has opened this many packs: [id, name, cards, packs]
const DR_OLD=[['base1','Base',102,10],['base2','Jungle',64,25],['base3','Fossil',62,40],['base5','Team Rocket',83,60],['gym1','Gym Heroes',132,80],['neo1','Neo Genesis',111,100],['ecard3','Skyridge',182,130],['ex1','Ruby & Sapphire',109,160],['dp1','Diamond & Pearl',130,200],
  ['hgss1','HeartGold & SoulSilver',124,250],['bw1','Black & White',115,300],['xy12','Evolutions',113,400],['sm115','Hidden Fates',163,500],['swsh7','Evolving Skies',237,650],['sv3pt5','151',207,800],['sv8pt5','Prismatic Evolutions',180,1000]];
const DR_AT=Object.fromEntries(DR_OLD.map(s=>[s[0],s[3]]));
const dBase=id=>String(id).replace('~1',''),dIsFirst=id=>String(id).includes('~1'),dFirstId=id=>id.replace(/-(?=[^-]+$)/,'~1-');
// dRaw: the set printed in a card's id. dSid: the album it goes in (a Trainer Gallery card goes in its parent set's album)
const dLogo=id=>`https://images.pokemontcg.io/${dBase(id)}/logo.png`,dRaw=id=>id.split(/-(?=[^-]+$)/)[0],dSid=id=>{const s=dRaw(id);return DR_SUB[s]||s};
const dOld=()=>DR_OLD.map(([id,name,total,at])=>({id,name,total,at,logo:dLogo(id)}));
const DR_ALL=DR_ERAS.flatMap(e=>e.sets).map(s=>({...s,at:DR_AT[s.id],logo:dLogo(s.id)}));
// a 1st Edition pack opens at the same time as the normal pack of its set
const DR_FIRSTS=DR_1ST.map(id=>{const s=DR_ALL.find(x=>x.id===id);return {...s,id:id+'~1',name:s.name+' 1st Edition',era:'first'}});
const dStamp=id=>dIsFirst(id)?'<svg class="dw-1st" viewBox="0 0 100 100" role="img" aria-label="1st Edition"><circle cx="50" cy="50" r="49" fill="#0b0b12"/><path fill="#ffe27a" fill-rule="evenodd" d="M22 40A28 28 0 1 1 78 40A28 28 0 1 1 22 40ZM43 58H59V20H49L38 28V37L48 32V58Z"/><text x="50" y="86" font-size="17" font-weight="800" text-anchor="middle" fill="#ffe27a">EDITION</text></svg>':'';
// what we know about a set, kept so its album still shows after it is no longer one of the newest
function dNote(id,L){DREAM.sets=DREAM.sets||{};DREAM.sets[id]={...(DREAM.sets[id]||{}),n:L.length};saveDream()}
async function dreamSets(){const R=await recentSets()||[],have=new Set(DR_ALL.map(s=>s.id)),out=[...R.filter(s=>!DR_SUB[s.id]&&!have.has(s.id)),...DR_ALL,...DR_FIRSTS];
  for(const id in DREAM.sets||{}){const s=DREAM.sets[id];if(s.name&&!out.some(x=>x.id===id))out.push({id,name:s.name,logo:dLogo(id),total:s.n})}return out}
const dHave=()=>{const o={};for(const id in DREAM.cards){const s=dSid(id);o[s]=(o[s]||0)+1}return o};
const dTotal=s=>DREAM.sets?.[s.id]?.n||DR_ALL.find(x=>x.id===s.id)?.total||s.total||0;
let _dNames=null;function dName(id){try{const C=JSON.parse(localStorage.getItem(DSET_KEY)||'{}')[dBase(dSid(id))];const c=C&&C.L.find(x=>x[0]===dBase(id));if(c)return c[1]}catch(e){}for(const n in own){const c=own[n].find(c=>c.id===dBase(id));if(c)return c.name||byNo(+n)?.name||''}return 'Your card'}
async function dreamSet(id){if(dIsFirst(id)){const L=await dreamSet(dBase(id));if(!L)return null;const F=L.map(c=>[dFirstId(c[0]),...c.slice(1)]);dNote(id,F);return F}
  const subs=Object.keys(DR_SUB).filter(k=>DR_SUB[k]===id);let C={};try{C=JSON.parse(localStorage.getItem(DSET_KEY)||'{}')}catch(e){}if(C[id]&&Date.now()-C[id].t<6048e5&&(!subs.length||C[id].sub))return C[id].L;
  const L=[],q=[id,...subs].map(k=>`set.id:${k}`).join(' OR ');for(let page=1;page<=2;page++){const j=await tcgTry(`${TCG}?q=${encodeURIComponent(q)}&pageSize=250&page=${page}&select=id,name,rarity,number,supertype,nationalPokedexNumbers`,4);if(!j)return null;
    (j.data||[]).forEach(c=>L.push([c.id,c.name,dRar(c.rarity),(c.nationalPokedexNumbers||[])[0]||0]));if((j.data||[]).length<250)break}
  const keep=Object.fromEntries(Object.entries(C).sort((a,b)=>b[1].t-a[1].t).slice(0,11));keep[id]={t:Date.now(),L,...(subs.length?{sub:1}:{})};dNote(id,L);try{localStorage.setItem(DSET_KEY,JSON.stringify(keep))}catch(e){}return L}
// the library writes a few rarities in code, like MEGA_ATTACK_RARE
const dRar=r=>!r?'Common':/_/.test(r)?r.toLowerCase().split('_').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '):r;
const RARE_W=[[/special illustration/i,3],[/hyper|mega hyper|secret|rainbow|gold/i,1.2],[/illustration rare/i,6],[/ultra|full art/i,6],[/double rare|rare holo (v|ex|gx)|\bex\b/i,15],[/^rare( holo)?$/i,68.8]],RARE_X=8; // RARE_X: every other special kind in the set (Shiny, LEGEND, BREAK, Prime, Radiant…), shared
const DR_SMALL=60; // sets with fewer cards than this have small packs and small prizes
function buildPack(L){const pick=A=>A[Math.floor(Math.random()*A.length)];
  if(L.length<DR_SMALL){const A=[...L],out=[];while(out.length<5&&A.length)out.push(A.splice(Math.floor(Math.random()*A.length),1)[0]);return out.sort((a,b)=>rlOf(a[2]).n-rlOf(b[2]).n)} // 5 different cards, best one last
  const C=L.filter(c=>/^common$/i.test(c[2])),U=L.filter(c=>/^uncommon$/i.test(c[2])),R=L.filter(c=>!/^(common|uncommon)$/i.test(c[2]));
  const out=[];for(let i=0;i<4;i++)out.push(pick(C.length?C:L));for(let i=0;i<3;i++)out.push(pick(U.length?U:L));for(let i=0;i<2;i++)out.push(pick(Math.random()<.85&&C.length+U.length?[...C,...U]:R.length?R:L));
  const pools=RARE_W.map(([re,w])=>[R.filter(c=>re.test(c[2])),w]).filter(p=>p[0].length),rest=R.filter(c=>!RARE_W.some(([re])=>re.test(c[2])));if(rest.length)pools.push([rest,RARE_X]);const tot=pools.reduce((s,p)=>s+p[1],0);let r=Math.random()*tot,rare=null;
  for(const [p,w] of pools){if((r-=w)<=0){rare=pick(p);break}}out.push(rare||pick(R.length?R:L));return out}
const dImgPT=id=>{const [s,n]=dBase(id).split(/-(?=[^-]+$)/);return `https://images.pokemontcg.io/${s}/${n}.png`};
// the card library shows a plain card back for cards it has no picture of yet (newest sets), so each
// dream card's picture is checked, and TCGdex (another free card library) fills any gaps.
const dImg=id=>DREAM.img?.[dBase(id)]||dImgPT(id);
const dImgBig=id=>{const u=dImg(id);return /tcgdex/.test(u)?u.replace(/\/low\.webp$/,'/high.webp'):/scrydex/.test(u)?u.replace(/\/small$/,'/large'):u.replace(/\.png$/,'_hires.png')};
// a missing picture comes back as 404 with a card back in it, so ask for the status (HEAD skips the picture cache)
async function dPicOK(u){try{const r=await fetch(u,{method:'HEAD',mode:'cors',cache:'no-store'});return r.status!==404}catch(e){return true}}
const DTDX_KEY='pokedex.dreamtdx.v1';
async function dTdxSet(name){let C={};try{C=JSON.parse(localStorage.getItem(DTDX_KEY)||'{}')}catch(e){}if(C[name]&&Date.now()-C[name].t<6048e5)return C[name].M;
  const get=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}};
  const L=await get(`https://api.tcgdex.net/v2/en/sets?name=eq:${encodeURIComponent(name)}`);if(!Array.isArray(L)||!L.length)return null;
  const d=await get(`https://api.tcgdex.net/v2/en/sets/${encodeURIComponent(L[L.length-1].id)}`);if(!d||!Array.isArray(d.cards))return null;
  const M={};d.cards.forEach(c=>{if(c.image)M[String(parseInt(c.localId,10)||c.localId)]=c.image+'/low.webp'});
  C[name]={t:Date.now(),M};try{localStorage.setItem(DTDX_KEY,JSON.stringify(C))}catch(e){}return M}
async function dreamPics(s,P){DREAM.img=DREAM.img||{};const ids=[...new Set(P.map(c=>dBase(c[0])))].filter(id=>!DREAM.img[id]),gone=[];let Mp;
  await Promise.all(ids.map(async id=>{if(await dPicOK(dImgPT(id)))return;
    // extra cards filed under another set have numbers of their own, so the parent set's pictures would be the wrong cards
    if(!DR_SUB[dRaw(id)]){Mp=Mp||dTdxSet(DR_ALL.find(x=>x.id===dBase(s.id))?.name||s.name);const M=await Mp,n=id.split(/-(?=[^-]+$)/)[1],u=M&&(M[String(parseInt(n,10)||n)]);if(u){DREAM.img[id]=u;return}}
    gone.push(id)}));
  // last try: ask the card library itself where it keeps these pictures
  if(gone.length){const j=await tcgTry(`${TCG}?q=${encodeURIComponent(gone.map(id=>`id:"${id}"`).join(' OR '))}&pageSize=60&select=id,images`,2);(j?.data||[]).forEach(c=>{const u=c.images?.small;if(u&&u!==dImgPT(c.id))DREAM.img[c.id]=u})}
  saveDream()}
const dBig=c=>!/^(common|uncommon|rare|promo)$/i.test(c[2]);
// a golden pack always ends on one of the set's fanciest cards
function goldPack(L){const P=buildPack(L),top=Math.min(4,Math.max(...L.map(c=>rlOf(c[2]).n))),R=L.filter(c=>rlOf(c[2]).n>=top);P[P.length-1]=R[Math.floor(Math.random()*R.length)];return P}

// printed on a golden pack so it never looks like an ordinary yellow one: a dark band with stars, and rainbow light in the corners
function goldFoil(g,w,h){[['#ff7ad0',0,0],['#6fd8ff',w,0],['#b07cff',0,h],['#7fffd4',w,h]].forEach(([c,x,y])=>{const r=g.createRadialGradient(x,y,0,x,y,w*.75);r.addColorStop(0,c+'c0');r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(0,0,w,h)});
  g.fillStyle='#3a2300';g.fillRect(0,h*.78,w,h*.13);g.fillStyle='#ffe27a';g.fillRect(0,h*.78,w,2);g.fillRect(0,h*.91-2,w,2);
  for(let i=0;i<22;i++){const x=(i*.618%1)*w,y=h*(.33+(i*.7549%1)*.42),r=w*(.012+(i%4)*.008);g.fillStyle=i%3?'#fffbe0':'#ffffff';rlStar(g,x,y,r,r*.36,4);g.fill()}}

/* ---------- dust, albums and milestones ---------- */
// by how grand the rarity is (RL n, 0 to 6): what a repeat turns into, and what making that card costs
const DR_DUST=[2,4,10,20,40,60,100],DR_COST=[20,40,100,200,350,500,800],DR_MS=[[.25,1],[.5,2],[.75,3],[1,10]];
// small sets fill up in a few packs, so they give fewer packs back
const dMs=n=>n>=DR_SMALL?DR_MS:n>=30?[[.5,1],[1,2]]:[[1,1]];
const dCost=c=>DR_COST[rlOf(c[2]).n];
function dreamMs(s,L){const p=L.filter(c=>DREAM.cards[c[0]]).length/L.length,M=DREAM.ms=DREAM.ms||{},Z=dMs(L.length);let i=M[s.id]||0,won=0,hit=0;
  while(i<Z.length&&p>=Z[i][0]){won+=Z[i][1];hit=Z[i][0];i++}
  if(won){M[s.id]=i;DREAM.bank+=won;if(hit===1&&typeof celebLater==='function')celebLater({kind:'dreamset',name:s.name,n:L.length,won,img:setPicUrls(dBase(s.id),'logo')[0]||''})}
  return won?{won,p:hit}:null}
// puts a pack's cards in the binder. A card he already owns for real is only marked: a dream comes true when the dream came first
function dreamKeep(s,P,L){const real=dreamReal().ids,neu=[],mine=[];let dust=0;DREAM.sets=DREAM.sets||{};DREAM.sets[s.id]={name:s.name,n:L.length};
  P.forEach(c=>{const id=c[0],n=!DREAM.cards[id];neu.push(n);mine.push(real.has(id));if(!n)dust+=DR_DUST[rlOf(c[2]).n];else if(real.has(id))DREAM.tru[id]=1;DREAM.cards[id]=(DREAM.cards[id]||0)+1});
  DREAM.dust=(DREAM.dust||0)+dust;const ms=dreamMs(s,L);saveDream();return {neu,mine,dust,ms}}

/* ---------- opening one ---------- */
let _dBusy=false;
async function dreamGo(s,el){if(_dBusy||!dreamPacks())return;_dBusy=true;el?.classList.add('busy');
  try{const L=await dreamSet(s.id);if(!L||!L.length){toast('Couldn\'t open that set. Try another');return}
    const gold=dreamGolden();if(gold&&!L.some(c=>rlOf(c[2]).n>=2)){toast('This pack has no super rare cards. Save your golden pack for a bigger set!');return}
    const P=gold?goldPack(L):buildPack(L);await dreamPics(s,P);if(!dreamPacks())return;
    dreamSpend();DREAM.opened++;const K=dreamKeep(s,P,L);dreamOpen(s,P,el,L,{gold,...K})}
  finally{el?.classList.remove('busy');_dBusy=false}}

/* ---------- Dream packs page ---------- */
const dBar=(h,t)=>`<span class="dw-bar"><i style="--p:${t?Math.min(1,h/t):0}"></i></span>`;
const dFan=n=>`<span class="dw-fan" aria-hidden="true">${[0,1,2].slice(0,Math.max(1,Math.min(3,n))).map(i=>`<i style="--k:${i}"></i>`).join('')}</span>`;
function dMeter(){const k=DREAM.opened%DR_GOLD,left=DR_GOLD-k;return `<div class="dw-gold ${left===1?'on':''}"><span><b>${left===1?'Your next pack is golden!':`Golden pack in ${left} packs`}</b><small>A golden pack always has a super rare card inside.</small></span><span class="dw-pips" aria-hidden="true">${Array.from({length:DR_GOLD},(_,i)=>`<i class="${i<k?'on':''} ${i===DR_GOLD-1?'g':''}"></i>`).join('')}</span></div>`}
function dWays(){const wk=typeof challengeState==='function'?challengeState().filter(c=>!c.claimed).length:0,wkd=[0,6].includes(new Date().getUTCDay());
  const W=[['Add real cards',`${DREAM.cp||0} of ${DR_CARDS} to your next pack`,1,(DREAM.cp||0)/DR_CARDS],['Level up',`You're level ${lvNow()}`,1+DR_PER.lv],['Finish a weekly challenge',wk?`${wk} left this week`:'All done this week',DR_PER.wk,,'openChallenges'],
    ['Come back tomorrow',wkd?'2 on Saturdays and Sundays. They wait for you':'1 a day, 2 at weekends. They wait for you',1],['Make a dream come true','Get a real card you already dreamed',DR_PER.tru],['Fill a set album','Prizes on the way, and a big one for all of it','1–10']];
  return `<div class="dw-ways">${W.map(([a,b,n,p,fn])=>`<${fn?`button data-fn="${fn}"`:'div'} class="dw-way"><span><b>${a}</b><small>${b}</small>${p!==undefined?dBar(p,1):''}</span><em>+${n}</em></${fn?'button':'div'}>`).join('')}</div>`}
const dTile=(s,H)=>{const h=H[s.id]||0,t=dTotal(s),lock=s.at&&DREAM.opened<s.at;return `<button class="dr-set ${lock?'dw-lock':''}" data-s="${esc(s.id)}" ${lock?'disabled':''}>${setPic(dBase(s.id),'logo','')}${dStamp(s.id)}<small>${esc(s.name)}</small>${lock?`<em>${s.at-DREAM.opened} more pack${s.at-DREAM.opened===1?'':'s'}</em>`:`${dBar(h,t)}<em>${DREAM.sets?.[s.id]?.n?`${h} of ${t}`:h?dCount(h,'card'):s.year||'Not started'}</em>`}</button>`};
/* ---------- All packs: every pack there has ever been, newest first ---------- */
function openAllPacks(){openSheet('All packs',body=>{const n=dreamPacks(),H=dHave();let R=[];try{R=JSON.parse(localStorage.getItem(SETS_KEY)||'null')?.L||[]}catch(e){}
  const neu=R.filter(s=>!DR_SUB[s.id]&&!DR_ALL.some(x=>x.id===s.id)).map(s=>({...s,year:(s.date||'').slice(0,4)})); // out since this list was written
  const G=[{k:'first',name:'1st Editions',sets:DR_FIRSTS,say:'When these sets were new, the first cards printed got this stamp. They are much rarer than normal ones!'},...(neu.length?[{k:'new',name:'Brand new',sets:neu}]:[]),...DR_ERAS.map(e=>({...e,sets:DR_ALL.filter(s=>s.era===e.k),
    say:e.k==='mini'?'Little packs from McDonald\'s, films and clubs. 5 cards in each.':e.k==='promo'?'Special cards you could never pull from a real pack.':''}))],all=G.flatMap(g=>g.sets);
  body.innerHTML=`<p class="hint">${n?`You have <b>${dCount(n,'dream pack')}</b>. Tap a set to open one.`:'No packs right now, but you can tap a set to see its album.'}</p>
    <div class="dw-jump">${G.map(g=>`<button data-j="${g.k}">${esc(g.name)}</button>`).join('')}</div>
    ${G.map(g=>`<section class="dw-era" id="dwE-${g.k}"><div class="sec">${esc(g.name)}</div>${g.say?`<p class="hint">${g.say}</p>`:''}<div class="dr-sets">${g.sets.map(s=>dTile(s,H)).join('')}</div></section>`).join('')}`;
  body.onclick=e=>{const j=e.target.closest('[data-j]');if(j){body.querySelector('#dwE-'+j.dataset.j)?.scrollIntoView({block:'start',behavior:RM?'auto':'smooth'});return}
    const b=e.target.closest('.dr-set');if(!b||b.disabled)return;const s=all.find(x=>x.id===b.dataset.s);if(s)dreamPacks()?dreamGo(s,b):openDreamSet(s)}})}
function openDream(){dreamEarn();openSheet('Dream packs',async body=>{const n=dreamPacks(),got=Object.keys(DREAM.cards).length,gift=DREAM.gift;if(gift){DREAM.gift=0;saveDream()}
  body.innerHTML=`<div class="dw-hero">${dFan(n)}<div><b class="dw-n">${n}</b><b>dream pack${n===1?'':'s'} to open</b><small>Pretend packs, just for fun. The cards go in your Dream binder.</small></div></div>
    ${gift?`<p class="dw-gift"><b>${DR_GIFT} packs are a present for you!</b> There are new ways to win packs now, and lots more to do with your cards.</p>`:''}
    ${dMeter()}
    <button class="vr-door" data-fn="openDreamBinder"><span class="vr-di">📘</span><span><b>My Dream binder</b><small>${dCount(got,'card')} · ${dCount(DREAM.opened,'pack')} opened · ${(DREAM.dust||0).toLocaleString('en-GB')} dream dust</small></span><span class="chev">›</span></button>
    <div class="sec">${n?'Pick a set to open':'Newest sets'}</div><div id="drSets"><p class="hint vt-load">Finding sets…</p></div>
    <button class="vr-door dw-all" data-fn="openAllPacks"><span class="vr-di">🗂️</span><span><b>All packs</b><small>${DR_ALL.length+DR_FIRSTS.length} different packs, back to 1999. 1st Editions too!</small></span><span class="chev">›</span></button>
    <div class="sec">Time machine</div><p class="hint">Old sets from years ago. Each one opens when you've opened enough packs.</p><div class="dw-time" id="drOld"></div>
    <div class="sec">Win more packs</div>${dWays()}`;
  const H=dHave(),tile=s=>dTile(s,H);
  const old=dOld(),ob=body.querySelector('#drOld');ob.innerHTML=old.map(tile).join('');
  let S=null;const tap=e=>{const b=e.target.closest('.dr-set');if(!b||b.disabled)return;const s=(S||[]).find(x=>x.id===b.dataset.s)||old.find(x=>x.id===b.dataset.s);if(s)dreamPacks()?dreamGo(s,b):openDreamSet(s)};ob.onclick=tap;
  S=await recentSets();const box=body.querySelector('#drSets');if(!box?.isConnected)return;if(!S){box.innerHTML='<p class="hint">Couldn\'t reach the card library. Try again in a moment.</p>';return}
  box.innerHTML=`<div class="dr-sets">${S.slice(0,8).map(tile).join('')}</div>${n?'':'<p class="hint">No packs right now, but you can tap a set to see its album.</p>'}`;box.onclick=tap})}

/* ---------- Dream binder: an album for every set ---------- */
const dThumb=(id,real)=>`<button class="cthumb dw-c" data-vbig="${dImgBig(id)}" data-id="${esc(id)}"><img src="${dImg(id)}" alt="" loading="lazy">${dStamp(id)}${DREAM.cards[id]>1?`<span>×${DREAM.cards[id]}</span>`:''}${real?'<em class="dw-real">REAL</em>':''}</button>`;
const dZoomer=body=>body.addEventListener('click',e=>{const b=e.target.closest('[data-vbig]');if(!b)return;vaultZoom(b.dataset.vbig);const im=$('.vt-zoom:last-of-type img');if(im&&dIsFirst(b.dataset.id)){const w=document.createElement('div');w.className='dw-zw';im.replaceWith(w);w.append(im);w.insertAdjacentHTML('beforeend',dStamp(b.dataset.id))}});
function openDreamBinder(){openSheet('My Dream binder',async body=>{const ids=Object.keys(DREAM.cards),real=dreamReal().ids,tru=ids.filter(id=>real.has(id)),H=dHave();
  body.innerHTML=`<div class="dw-stats"><span><b>${ids.length.toLocaleString('en-GB')}</b>cards</span><span><b>${DREAM.opened.toLocaleString('en-GB')}</b>packs</span><span><b>${tru.length}</b>yours for real</span><span><b>${(DREAM.dust||0).toLocaleString('en-GB')}</b>dream dust</span></div>
    <p class="hint">These are pretend cards, separate from your real Pokédex. A card you already have turns into dream dust, and dust makes any card you choose.</p>
    ${ids.length?`<div class="sec">Set albums</div><div class="dw-list" id="dwList"><p class="hint vt-load">Finding sets…</p></div>${tru.length?`<div class="sec">Yours for real</div><div class="cgrid">${tru.slice(-6).reverse().map(id=>dThumb(id,1)).join('')}</div>`:''}
    <div class="sec">Newest dream cards</div><div class="cgrid">${ids.slice(-12).reverse().map(id=>dThumb(id,real.has(id))).join('')}</div>`:'<p class="hint">Open a dream pack to start your binder!</p>'}`;
  dZoomer(body);dreamMend(ids);if(!ids.length)return;const S=await dreamSets(),box=body.querySelector('#dwList');if(!box?.isConnected)return;if(!S){box.innerHTML='<p class="hint">Couldn\'t reach the card library. Try again in a moment.</p>';return}
  const L=S.filter(s=>H[s.id]).sort((a,b)=>H[b.id]/dTotal(b)-H[a.id]/dTotal(a));
  box.innerHTML=L.map(s=>`<button class="dw-row" data-s="${esc(s.id)}">${setPic(dBase(s.id),'logo','keep')||'<img alt="">'}<span><b>${esc(s.name)}</b>${dBar(H[s.id],dTotal(s))}</span><em>${H[s.id]} of ${dTotal(s)}</em></button>`).join('');
  box.onclick=e=>{const b=e.target.closest('.dw-row');if(b)openDreamSet(L.find(s=>s.id===b.dataset.s))}})}
const dNum=id=>id.slice(dRaw(id).length+1),dSub=id=>DR_SUB[dRaw(id)]?1:0; // extra cards come after the set's own
function openDreamSet(s){openSheet(s.name,async body=>{body.innerHTML='<p class="hint vt-load">Opening the album…</p>';const L=await dreamSet(s.id);if(!body.isConnected)return;if(!L||!L.length){body.innerHTML='<p class="hint">Couldn\'t open this album. Try again in a moment.</p>';return}
  const real=dreamReal().ids,h=L.filter(c=>DREAM.cards[c[0]]).length,n=dreamPacks(),Z=dMs(L.length),nx=Z.find(m=>h/L.length<m[0]),need=nx?Math.ceil(nx[0]*L.length)-h:0,C=[...L].sort((a,b)=>dSub(a[0])-dSub(b[0])||dNum(a[0]).localeCompare(dNum(b[0]),'en',{numeric:true}));
  body.innerHTML=`<div class="dw-sh">${setPic(dBase(s.id),'logo','')}${dStamp(s.id)}<b>${h} of ${L.length} cards</b><span class="dw-ms">${dBar(h,L.length)}${Z.map(([p,w])=>`<i class="${h/L.length>=p?'on':''}" style="left:${p*100}%">+${w}</i>`).join('')}</span>
      <small>${nx?`${dCount(need,'more card')} to win ${dCount(nx[1],'dream pack')}`:'You finished this whole set!'}</small></div>
    ${n?`<button class="cta" id="dwOpen">Open a ${esc(s.name)} pack</button>`:''}
    <p class="hint">You have <b>${(DREAM.dust||0).toLocaleString('en-GB')} dream dust</b>. Tap an empty space to make that card.</p>
    <div class="dw-grid">${C.map(c=>DREAM.cards[c[0]]?dThumb(c[0],real.has(c[0])):`<button class="dw-gap" data-w="${esc(c[0])}" style="--rc:${rlOf(c[2]).c}" aria-label="${esc(c[1])}, not found yet"><b>${esc(dNum(c[0]))}</b><i>${rlOf(c[2]).s}</i></button>`).join('')}</div>`;
  dZoomer(body);const o=body.querySelector('#dwOpen');if(o)o.onclick=()=>dreamGo(s,o);
  body.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(b)dreamWish(s,L,L.find(c=>c[0]===b.dataset.w),b)})})}

/* ---------- making a card from dust ----------
   One object: the empty space he taps grows into a face-down card, dust streams in, it spins over, and it shrinks back into its space. */
async function dreamWish(s,L,c,from){if($('.dw-ov'))return;const R=rlOf(c[2]),cost=dCost(c),short=cost-(DREAM.dust||0),ov=document.createElement('div');ov.className='dr-ov fx-ov dw-ov';ov.style.setProperty('--c',R.c);
  const cw=Math.round(Math.min(innerWidth*.6,260,innerHeight*.46*63/88)),ch=Math.round(cw*88/63),cx=innerWidth/2,cy=innerHeight*(innerHeight<640?.34:.4);
  ov.innerHTML=`<div class="dw-card" style="width:${cw}px;height:${ch}px;left:${cx-cw/2}px;top:${cy-ch/2}px"><div class="dr-in"><span class="dr-back"></span><span class="dr-f"><img alt="${esc(c[1])}">${rlFoil(c[2])}${dStamp(c[0])}</span></div></div>
    <div class="dw-say" style="top:${cy+ch/2+18}px"><div class="mask"><span class="dr-nm">${esc(c[1])}</span></div>${rlChip(c[2])}<p>${short>0?`Costs ${cost} dream dust. You need ${short} more. Cards you already have turn into dust.`:`Costs ${cost} dream dust. You have ${DREAM.dust}.`}</p>${short>0?'':'<button class="cta" id="dwMake">Make this card</button>'}<button class="ghost" id="dwNo">${short>0?'OK':'Not now'}</button></div>`;
  document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('on');const card=ov.querySelector('.dw-card'),inn=ov.querySelector('.dr-in'),say=ov.querySelector('.dw-say'),S=fxStage(ov);riseIn(say);
  const spot=()=>{const r=from.isConnected?from.getBoundingClientRect():null;return r&&r.width?{x:r.left+r.width/2,y:r.top+r.height/2,k:r.width/cw}:{x:cx,y:innerHeight+ch,k:.3}},at=(A,q)=>{const p=arcPoint(A,{x:cx,y:cy},clamp01(q),.2);card.style.transform=`translate(${p.x-cx}px,${p.y-cy}px) scale(${lerp(A.k,1,q)})`};
  const A=spot();play(620,t=>at(A,springX(t/1000,SP.lift.T,SP.lift.b)));
  let gone=false;const away=async()=>{if(gone)return;gone=true;say.innerHTML='';const B=spot();await play(380,t=>at(B,1-HAND(t/380)));S.end();ov.classList.add('off');setTimeout(()=>ov.remove(),RM?0:260)};
  ov.querySelector('#dwNo').onclick=away;const mk=ov.querySelector('#dwMake');if(!mk)return;
  mk.onclick=async()=>{if(gone||_dBusy||DREAM.cards[c[0]]||DREAM.dust<cost)return;_dBusy=true;mk.disabled=true;
    try{await dreamPics(s,[c]);DREAM.dust-=cost;DREAM.cards[c[0]]=1;if(dreamReal().ids.has(c[0]))DREAM.tru[c[0]]=1;const ms=dreamMs(s,L);saveDream();
      ov.querySelector('.dr-f img').src=dImg(c[0]);say.innerHTML='';sfx?.('ball');
      if(!RM)for(let i=0;i<46;i++){const a=fxRnd(0,TAU),q=fxRnd(200,340),T1=fxRnd(.45,.7);fxAdd(S,'spark',cx+Math.cos(a)*q,cy+Math.sin(a)*q,-Math.cos(a)*q/T1,-Math.sin(a)*q/T1,fxRnd(3,7),i%2?R.c:'#d9b8ff',T1,{drag:0,delay:fxRnd(0,.35)})}
      await play(800,t=>{const u=t/800;inn.style.transform=`rotate(${Math.sin(u*Math.PI*8)*u*3}deg) scale(${1+.06*u})`});let hit=false;
      await play(1000,t=>{const q=springX(t/1000,.72,.1);if(!hit&&q>.86){hit=true;sfx?.('level');buzz?.([30,40,60]);rlBurst(S,R,cx,cy,cw,ch)}inn.style.transform=`scale(${lerp(1.06,1,clamp01(q))}) rotateY(${540*q}deg)`});inn.style.transform='rotateY(180deg)';
      say.innerHTML=`<div class="mask"><span class="dr-nm">${esc(c[1])} is yours!</span></div>${rlChip(c[2])}${ms?`<p>${Math.round(ms.p*100)}% of ${esc(s.name)}! +${dCount(ms.won,'dream pack')}</p>`:''}<button class="cta" id="dwOk">Put it in my album</button>`;riseIn(say);
      ov.querySelector('#dwOk').onclick=async()=>{await away();refreshSheet()}}
    finally{_dBusy=false}}}

/* ---------- a door on the home screen, only while packs are waiting ---------- */
function dreamHome(){const a=$('#v-home .hm-acts');if(!a||!DREAM.seen)return;const n=dreamPacks();let b=$('#drHome');if(!n){b?.remove();return}
  if(!b){b=document.createElement('button');b.id='drHome';b.className='dw-home';b.dataset.fn='openDream';a.after(b)}
  const h=`${dFan(n)}<span><b>${dCount(n,'dream pack')} to open</b><small>${dreamGolden()?'The next one is golden!':'Tap to tear one open'}</small></span><span class="chev" aria-hidden="true">›</span>`;if(b._h!==h){b._h=h;b.innerHTML=h}}

// cards opened before the picture check: find their real pictures once, then redraw the binder
let _dMend=false;async function dreamMend(ids){if(_dMend)return;const todo=ids.filter(id=>!DREAM.img?.[dBase(id)]&&!DREAM.ok?.[id]);if(!todo.length)return;_dMend=true;
  try{const S=await dreamSets()||[];const by={};todo.forEach(id=>{const sid=dSid(id);(by[sid]=by[sid]||[]).push([id])});let fixed=0;
    for(const sid in by){const s=S.find(x=>x.id===sid);if(!s)continue;const before=Object.keys(DREAM.img||{}).length;await dreamPics(s,by[sid]);
      DREAM.ok=DREAM.ok||{};by[sid].forEach(([id])=>{if(!DREAM.img[dBase(id)])DREAM.ok[id]=1});fixed+=Object.keys(DREAM.img).length-before}
    saveDream();if(fixed&&sheetStack[sheetStack.length-1]?.title==='My Dream binder')refreshSheet()}finally{_dMend=false}}
