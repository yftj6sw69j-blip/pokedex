/* trainer.js: the Trainer page as his own arena.
   One journey: a Pokéball waits on the podium → it wobbles and opens → his partner springs out of it →
   the ring of light from the ball grows into his XP ring → the ring fills to where he is now.
   Then: his favourites, the next stops on the reward road, and five rooms (TP_ROOMS). A room opens as a page
   with the rest of the tiles, each looked after by its own Pokémon.
   This file only rearranges what the other files already put on the page, so a tile added elsewhere
   still shows up (in Explore) without changing anything here. Loads after every file that adds tiles.
   Battery: loops here are transform only and stop when off screen; everything else runs once. */

// tile class (or door function) → [group, Pokémon, light colour, deep colour, wide?]
// 'fav' stays on the page itself; every other group is a room, one tap away
const TP_TILES={
  'pc-recap':['award',0,'#2f7de0','#0a1c3f',1],'pc-dream':['fav',488,'#a55bff','#281052',1],'pc-nine':['fav',201,'#d9a51f','#1d3569',1],
  'pc-binder':['fav',199,'#ff8a3d','#54210a'],'pc-nums':['fav',376,'#3fa0c8','#0b2f47'],openProfile:['fav',151,'#ff6fae','#521238'],'pc-mart':['fav',52,'#3f86ff','#0f2566'],
  'pc-cardgame':['play',150,'#2fae8c','#0a3a35',1],'pc-clash':['play',68,'#e0384a','#3d0a1a',1],'pc-maker':['play',235,'#ff6fa8','#4a1036',1],'pc-battle':['play',448,'#ff4d5e','#4a0b26'],'pc-quiz':['play',25,'#4a5bff','#12175a'],'pc-guess':['play',178,'#35b58a','#083a30'],'pc-week':['play',66,'#ffa02e','#5e2c00'],
  'pc-deck':['play',65,'#d9982b','#4a2608'],'pc-tv':['play',137,'#4aa8ff','#12305c'],
  openMyCards:['mine',143,'#2f9fd0','#0a2f47',1],'pc-finish':['mine',78,'#1fa36b','#0c3a30',1],'pc-treasure':['mine',1000,'#e8b020','#523000'],'pc-worth':['mine',53,'#24a86a','#08372a'],'pc-fam':['mine',133,'#d98a4a','#43200c'],'pc-ver':['mine',132,'#a066f0','#2a1458'],
  'pc-map':['mine',18,'#3d8fe8','#0c2752'],openPacks:['mine',446,'#23a3a0','#07383d'],
  'pc-book':['award',480,'#3f6bff','#101f5c',1],'pc-hof':['award',149,'#ffb02e','#5a2600',1],openTrophies:['award',257,'#f0563c','#4d1010'],openLevels:['award',130,'#3f8fe0','#0b2550'],'pc-cert':['award',765,'#9a7be8','#2b1b57'],'pc-wrapped':['award',479,'#ff6a3d','#4f0f1e'],
  'pc-friends':['swap',572,'#2fa7a0','#0a3b42',1],'pc-trade':['swap',311,'#f2604f','#4b1220',1],'pc-sale':['swap',352,'#35b06a','#0b3a22'],openSpares:['swap',84,'#c98f4e','#40220c'],'pc-match':['swap',370,'#ff6fae','#521238'],'pc-team':['swap',133,'#c98f4e','#40220c'],'pc-connect':['swap',18,'#3f86ff','#0f2566'],'pc-pocket':['swap',115,'#8a63e6','#22124d'],openWish:['swap',385,'#e8b83a','#4d3205'],
  'pc-shop':['swap',424,'#a56be0','#2f1452'],'pc-packpick':['swap',225,'#f0505a','#4b0d1c'],
  'du-swap':['',370,'#ff6fae','#521238'],'du-face':['',149,'#ffb02e','#5a2600'],'du-battle':['',448,'#ff4d5e','#4a0b26'],'du-set':['',78,'#1fa36b','#0c3a30'],'du-guess':['',202,'#4aa8ff','#12305c'],'du-week':['',66,'#ffa02e','#5e2c00'],'du-team':['',133,'#c98f4e','#40220c'],'du-send':['',225,'#a55bff','#281052'], // a friend's page (duo.js)
  'pc-vault':['more',302,'#8a63e6','#22124d',1],'pc-wheel':['more',351,'#5aa9d8','#123349'],'pc-newsets':['more',251,'#4fb862','#0e3a22']};
// rooms: name, what is inside in plain words, light colour, deep colour, the two Pokémon at the door (front, back)
const TP_ROOMS={play:['Play and make','Quizzes, battles, decks and your own cards','#ff5d74','#4a0b2a',25,448],mine:['My collection','All my cards, treasures, families and maps','#2f9fd0','#0a2f47',143,133],
  award:['My awards','Trophies, badges, certificates and levels','#f0a52a','#552800',149,257],swap:['Friends and shop','Friends’ cards, trades, spares and wish list','#35b06a','#0b3a22',311,352],
  more:['Explore','Rarest cards, type wheel and new sets','#8a63e6','#22124d',302,251]};
const TP={met:false,io:null,run:0};
const TP_R=104,TP_BALL=46; // ring radius and ball diameter in px: the light starts at the ball's size (46 ÷ 208)

function tpTile(el,key){const d=TP_TILES[key]||['more',0,'#5a6a9a','#1a2140'];el.classList.add('tp-tile');if(d[4])el.classList.add('wide');
  el.style.setProperty('--c',d[2]);el.style.setProperty('--d',d[3]);
  if(d[1]){const im=new Image();im.alt='';im.className='tp-mon';im.decoding='async';im.loading='lazy';
    im.onerror=()=>{el.classList.add('noart');im.remove()};im.src=ART(d[1]);el.prepend(im);el.classList.add('has-mon')}
  el.dataset.tp=key;return d[0]}

function tpBadges(lv){const S=rwState(),got=RW_BADGES.filter(b=>S.claimed[b[0]]).length,next=RW_BADGES.find(b=>!S.claimed[b[0]]);
  return `<button class="tp-case" data-fn="openRoad" aria-label="League badges: ${got} of 8"><span class="tp-ch"><b>League badges</b><span>${got} of 8</span></span>
   <span class="tp-vel">${RW_BADGES.map(b=>{const has=S.claimed[b[0]],rdy=!has&&lv>=b[0];
     return `<span class="tp-sock ${has?'got':rdy?'rdy':''}">${has?badgeSVG(b,false):`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${RW_SHAPES[b[5]]}" fill="#05060c" stroke="${b[3][1]}" stroke-opacity=".5" stroke-width="3"/><path d="${RW_SHAPES[b[5]]}" fill="${b[3][1]}" fill-opacity=".14"/></svg><em>${rdy?'Open':b[0]}</em>`}</span>`}).join('')}</span>
   <span class="tp-cf">${next?(lv>=next[0]?`Your ${next[2]} is waiting in a chest!`:`${next[2]} at level ${next[0]}`):'You have every league badge!'}</span></button>`}

// five stops: the ones he can open first, otherwise the last level he passed and the next four
function tpRoad(lv,p){const S=rwState(),n=rwReady(lv);let from=Math.max(2,lv);
  if(n)for(let l=2;l<=lv;l++)if(!S.claimed[l]){from=l;break}
  from=Math.max(2,Math.min(from,RW_MAX-4));const L=[0,1,2,3,4].map(i=>from+i),fill=clamp01((lv+p-from)/4); // stops sit at 0, ¼, ½, ¾ and 1 of the line
  return `<button class="tp-road" data-fn="openRoad"><span class="tp-ch"><b>Reward road</b><span>${n?`${n} chest${n>1?'s':''} to open`:'A prize at every level'}</span></span>
   <span class="tp-line" style="--f:${fill}">${L.map(l=>{const got=S.claimed[l],rdy=!got&&l<=lv;
     return `<span class="tp-stop ${got?'got':rdy?'rdy':''}"><span class="tp-ic">${rdy?`<span class="rw-chest rw-mini rw-t-${RW[l].tier}"><i class="rw-base"></i><i class="rw-lid"></i><i class="rw-gem"></i></span>`:rwIcon(RW[l],l)}</span><i class="tp-pt">${got?'✓':''}</i><em>Level ${l}</em></span>`}).join('')}</span>
   ${n?`<span class="tp-go">Open ${n>1?'my chests':'my chest'}</span>`:''}</button>`}

function tpHero(card,x){const nm=(prof.name||'').trim()||'Trainer',no=prof.partner,c=avColour(),rb=c==='rainbow',col=rb?'#b07cff':c,S=rwState(),nr=nextRank(x.lv);
  const keep=[...card.children].filter(e=>/\b(cf-fx|cf-badge|rw-aura|tc-sts|tc-shine|tc-fix)\b/.test(e.className)),nt=nextTier(Math.max(x.lv,keepLv()));
  const fix=keep.find(e=>e.classList.contains('tc-fix'));card.textContent='';card.classList.add('tp-hero');card.classList.toggle('tp-rb',rb);card.style.setProperty('--tc',col);
  card.insertAdjacentHTML('beforeend',`<span class="tp-frame" aria-hidden="true"></span>
   <button class="tp-arena ${rb?'rb':''}" aria-label="${no?`Say hello to ${esc(byNo(no)?.name||'my partner')}`:'Pick my partner Pokémon'}">
     <span class="tp-beam b1"></span><span class="tp-beam b2"></span>
     <svg class="tp-ring" viewBox="0 0 240 240" aria-hidden="true"><path class="tr" pathLength="100" d="M46.5 193.5A104 104 0 1 1 193.5 193.5"/><path class="fl" pathLength="100" d="M46.5 193.5A104 104 0 1 1 193.5 193.5"/></svg>
     <span class="tp-motes">${[8,22,37,63,78,92].map((l,i)=>`<i style="left:${l}%;--i:${i}"></i>`).join('')}</span>
     <span class="tp-pod"><i class="disc"></i><i class="rim"></i><b>Level ${x.lv}${x.stars?` ★${x.stars}`:''}</b></span>
     <span class="tp-shadow"></span>${no?`<span class="tp-pal"><img src="${ART(no)}" alt=""></span>`:''}
     <span class="tp-ball" ${no?'hidden':''}><i class="t"></i><i class="b"></i><i class="k"></i></span>
   </button>
   <button class="tp-name" data-fn="openProfile" aria-label="Change my trainer card"><span class="pf-name">${esc(nm)}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg></button>
   <div class="tp-rank">${S.title?`<span class="rw-ttl">${esc(S.title)}</span>`:''}<span>${rankOf(x.lv)}</span></div>
   <button class="tp-xp" data-fn="openLevels"><b>${x.left.toLocaleString('en-GB')} XP</b> to ${x.next}${nr&&nr[0]===x.lv+1?` and ${esc(nr[1])}`:''}</button>
   <div class="tp-stats">${x.stats.map(([v,l,fn])=>`<button data-fn="${fn}"><b data-n="${v}">${v.toLocaleString('en-GB')}</b><span>${l}</span></button>`).join('')}</div>
   ${nt?`<div class="tp-next">New card design at level ${nt[0]}</div>`:''}`);
  keep.filter(e=>e!==fix).reverse().forEach(e=>card.prepend(e));if(fix)card.querySelector('.tp-rank').after(fix);
  card.querySelector('.tp-arena').addEventListener('click',()=>{if(no){tpHop(card);cry(no)}else openProfile()});card._p=x.p}

// one function of time (ms) for the whole entrance
const TP_OPEN=420,TP_END=1800;
function tpFrame(card,t){const pal=card.querySelector('.tp-pal'),ball=card.querySelector('.tp-ball'),ring=card.querySelector('.tp-ring'),fl=card.querySelector('.fl'),sh=card.querySelector('.tp-shadow'),q=t-TP_OPEN,s=Math.max(0,q)/1000;
  const p=springX(s,SP.lift.T,SP.lift.b),r=springX(s,SP.settle.T,SP.settle.b);
  if(pal){ball.hidden=t>=TP_END;const u=clamp01(t/TP_OPEN);
    ball.style.transform=q<0?`rotate(${16*Math.sin(4*Math.PI*u)*Math.sin(Math.PI*u)}deg)`:''; // two wobbles, zero speed at both ends
    const e=clamp01(q/520),x=e*e;ball.children[0].style.transform=`translateY(${-300*x}px) rotate(${-50*x}deg)`; // lid leaves upwards, accelerating, past the card's edge
    const o=1-clamp01(q/200);ball.children[1].style.transform=ball.children[2].style.transform=`scale(${o})`; // base shrinks into the disc under his feet
    pal.style.transform=`scale(${p})`;sh.style.transform=`scale(${p})`}
  ring.style.transform=`scale(${lerp(TP_BALL/(2*TP_R),1,r)})`;
  fl.style.strokeDashoffset=100-100*card._p*HAND(clamp01((q-200)/1000));
  const k=GLIDE(clamp01(q/900));card.querySelectorAll('[data-n]').forEach(b=>b.textContent=Math.round(b.dataset.n*k).toLocaleString('en-GB'))}
async function tpEnter(card){const id=++TP.run,img=card.querySelector('.tp-pal img');TP.met=true;
  if(img)await Promise.race([img.decode().catch(()=>{}),wait(1500)]);await wait(240); // let the page finish wiping in
  if(id!==TP.run||!card.isConnected){if(card.isConnected)tpFrame(card,TP_END);return}
  if(typeof sfx==='function'&&img&&!RM)setTimeout(()=>sfx('pop'),TP_OPEN);await play(TP_END,t=>tpFrame(card,t))}
// hop: crouch (sx·sy = 1, 7%), jump, land. Height 12% of the 200 px partner
function tpHop(card){const pal=card.querySelector('.tp-pal'),sh=card.querySelector('.tp-shadow');if(!pal||RM||pal._hop)return;pal._hop=1;
  play(620,t=>{const u=t/620,c=u<.25?Math.sin(Math.PI*u/.25)**2:u>.75?Math.sin(Math.PI*(u-.75)/.25)**2:0,a=clamp01((u-.25)/.5),y=-24*4*a*(1-a),sy=1-.07*c;
    pal.style.transform=`translateY(${y}px) scale(${1/sy},${sy})`;sh.style.transform=`scale(${1+y/80})`}).then(()=>{pal._hop=0})}

const tpMon=(no,c)=>`<img class="tp-mon ${c}" src="${ART(no)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`;
function tpDoor(k,n){const [t,sub,c,d,a,b]=TP_ROOMS[k],el=document.createElement('button');el.className='pcard tp-tile tp-room';el.dataset.room=k;el.style.cssText=`--c:${c};--d:${d}`;
  el.innerHTML=`${tpMon(b,'back')}${tpMon(a,'')}<b>${t}</b><span>${sub}</span>${n?`<em class="tp-n">${n} ready</em>`:''}`;return el}
// a room: the first look uses what the page already has; coming back to it from a page inside counts everything again
function tpOpen(k){let seen=false;openSheet(TP_ROOMS[k][0],body=>{if(seen&&cur===4)renderTrainer();seen=true;
  const src=$(`#trainerBody .tp-in[data-in="${k}"]`),box=document.createElement('div');box.className='tp tp-page';if(!src)return;
  box.append(...[...src.children].map(e=>e.cloneNode(true)));box.querySelectorAll('.si').forEach(e=>e.classList.remove('si','si-on'));
  box.querySelectorAll('.tp-mon').forEach(im=>{im.onerror=()=>{im.parentElement?.classList.add('noart');im.remove()}});
  body.replaceChildren(box);if(typeof siWatch==='function')siWatch(box,'.tp-tile')})}
document.addEventListener('click',e=>{const r=e.target.closest('.tp-room');if(r)tpOpen(r.dataset.room)});

function tpBuild(){const B=$('#trainerBody'),card=B.querySelector('.tcard');if(!card||!DEX.length)return;const A=albums(),xp=xpOf(A),I=xpInto(xp),lv=I.lv;
  const all=[...A.gen,...A.type,...A.mini,...A.set],cards=Object.values(own).reduce((s,a)=>s+a.length,0),coins=typeof mtCoins==='function'?mtCoins():null;
  tpHero(card,{lv,next:I.next,stars:I.stars,p:clamp01(I.p),left:Math.max(0,I.left),stats:[[Object.keys(own).length,'Pokémon','openMyCards'],[cards,'Cards','openMyCards'],[all.filter(a=>tier(a.p)!=='none').length,'Trophies','openTrophies'],...(coins===null?[]:[[coins,'Coins','openMart']])]});
  const G={fav:[],play:[],mine:[],award:[],swap:[],more:[]},sets=[],grid0=B.querySelector('.play-grid');
  const put=(el,k)=>(G[tpTile(el,k)]||G.more).push(el);
  if(typeof openBinder==='function'&&grid0)grid0.insertAdjacentHTML('beforeend','<button class="pcard pc-binder" data-fn="openBinder"><b>My binder</b><span>Find where cards go</span></button>');
  B.querySelectorAll('.play-grid>.pcard').forEach(el=>{if(el.classList.contains('pc-road')){el.remove();return}put(el,[...el.classList].find(c=>c.startsWith('pc-'))||'')});
  B.querySelectorAll('.doors>.door').forEach(d=>{const fn=d.dataset.fn;if(!TP_TILES[fn]){sets.push(d);return}
    const el=document.createElement('button'),me=fn==='openProfile';el.className='pcard';el.dataset.fn=fn;
    el.innerHTML=`<b>${me?'My trainer card':d.querySelector('.t1').innerHTML}</b><span>${me?'Change how it looks':d.querySelector('.t2').innerHTML}</span>`;put(el,fn)});
  // the Christmas Day page is a favourite while Christmas is on, and an award for the rest of the year
  if([0,11].includes(new Date().getMonth()))G.award=G.award.filter(e=>e.dataset.tp!=='pc-recap'||!G.fav.push(e));
  const order=Object.keys(TP_TILES),pos=e=>{const i=order.indexOf(e.dataset.tp);return i<0?99:i},tm=B.querySelector(':scope>.tm'),nt=B.querySelector('.nearT'),near=nt&&nt.nextElementSibling;
  const page=document.createDocumentFragment(),html=h=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild},head=t=>html(`<h3 class="tp-h">${t}</h3>`);
  const grid=L=>{const g=html('<div class="play-grid tp-grid"></div>');g.append(...L.sort((a,b)=>pos(a)-pos(b)));if(L.filter(e=>!e.classList.contains('wide')).length%2)L[L.length-1].classList.add('last');return g};
  page.append(card);if(G.fav.length)page.append(head('Favourites'),grid(G.fav));
  page.append(html(tpRoad(lv,clamp01(I.p))),head('More to do'));
  const doors=html('<div class="tp-rooms"></div>');page.append(doors);
  for(const k in TP_ROOMS){if(!G[k].length)continue;const n=G[k].reduce((s,e)=>s+(+e.querySelector('.pc-badge')?.textContent||0),0)+(k==='play'&&typeof challengeState==='function'?challengeState().filter(c=>c.ready).length:0);
    doors.append(tpDoor(k,n));
    // what is in the room waits here unseen: files that touch their own tile after this still find it, and tpOpen copies it
    const r=html(`<div class="tp-in" data-in="${k}" hidden></div>`);
    if(k==='mine'&&tm)r.append(tm);if(k==='award')r.append(html(tpBadges(lv)));r.append(grid(G[k]));
    if(k==='award'&&near){nt.className='tp-h nearT';r.append(nt,near)}page.append(r)}
  if(typeof nwRow==='function')sets.push(html(nwRow()));
  if(typeof updRow==='function')sets.push(html(updRow()));
  if(sets.length){const g=html('<div class="near doors tp-set"></div>');g.append(...sets);page.append(head('Settings'),g)}
  B.replaceChildren(page);B.classList.add('tp');
  tpFrame(card,TP.met||RM?TP_END:0);tpWatch(B)}
// the arena's loops stop when it is off screen; the tiles' Pokémon slide in each time they are scrolled to (slidein.js)
function tpWatch(B){if(typeof siWatch==='function')siWatch(B,'.tp-tile');TP.io?.disconnect();if(!('IntersectionObserver' in window))return;
  TP.io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('off',!e.isIntersecting)));TP.io.observe(B.querySelector('.tp-hero'))}

const _rtTp=renderTrainer;renderTrainer=function(){_rtTp();tpBuild();if(typeof rwApplyAura==='function')rwApplyAura()};
const _onTp=onTab;onTab=function(i,prev){_onTp(i,prev);if(i!==4)return;const card=$('#trainerBody .tp-hero');if(!card)return;
  if(!TP.met)tpEnter(card);else setTimeout(()=>tpHop(card),420)};
// a new name, partner or colour shows straight away
const _apTp=applyProfile;applyProfile=function(){_apTp();const s=$('#sheet');if(cur===4&&(!s||s.hidden))renderTrainer()};
// closing a page (Reward road, Poké Mart, his card…) brings the numbers, colours and chests here up to date
const _csTp=closeSheet;closeSheet=async function(a){const r=await _csTp(a);if(cur===4&&SAVES!==shSaves&&$('#sheet')?.hidden!==false)renderTrainer();return r};

/* ---------- the trainer card editor: a small copy of his card stays at the top and changes with every tap ----------
   Colour: the new colour spreads from the podium across the card. Partner: the podium spins it edge-on, and the new
   one comes round on the same spin. Name: letter by letter as he types. */
const tpCol=()=>{const c=avColour();return c==='rainbow'?['#b07cff',true]:[c,false]};
function tpMini(){const A=albums(),lv=lvOf(xpOf(A)),t=cardTier(Math.max(lv,keepLv())),[c,rb]=tpCol(),S=rwState(),nm=(prof.name||'').trim()||'Trainer';
  return `<div class="tp-ed"><div class="tcard tp-hero tp-mini cf-${t[1]} ${rb?'tp-rb':''}" style="--tc:${c}"><span class="cf-fx" aria-hidden="true"></span><span class="tp-frame" aria-hidden="true"></span><span class="cf-badge">${t[2]}</span>
   <span class="tp-arena"><span class="tp-beam b1"></span><span class="tp-pod"><i class="disc"></i><i class="rim"></i></span><span class="tp-shadow"></span>
     <span class="tp-pal">${prof.partner?`<img src="${ART(prof.partner)}" alt="">`:''}</span><span class="tp-ball" ${prof.partner?'hidden':''}><i class="t"></i><i class="b"></i><i class="k"></i></span></span>
   <span class="tp-mt"><span class="tp-name"><span class="pf-name">${esc(nm)}</span></span><span class="tp-mr">${rankOf(lv)}</span>${S.title?`<span class="rw-ttl">${esc(S.title)}</span>`:''}<span class="tp-ml">Level ${lv}</span></span></div></div>`}
let tpColRun=0,tpPalRun=0;
async function tpEdColour(card){const [c,rb]=tpCol(),id=++tpColRun;card.querySelectorAll('.tp-splash').forEach(e=>e.remove());
  if(!RM){const cs=getComputedStyle(card),s=document.createElement('span');s.className='tp-splash'+(rb?' tp-rb':'');s.style.setProperty('--tc',c);card.prepend(s);
    const w=card.clientWidth,h=card.clientHeight,x=88,y=h*.72,R=Math.hypot(w-x,y)+4; // from the podium to the far corner
    await play(520,t=>{if(id===tpColRun)s.style.clipPath=`circle(${R*HAND(t/520)}px at ${x}px ${y}px)`});if(id!==tpColRun)return;s.remove()}
  card.classList.toggle('tp-rb',rb);card.style.setProperty('--tc',c)}
async function tpEdPartner(card){const id=++tpPalRun,no=prof.partner,pal=card.querySelector('.tp-pal'),im=new Image();im.alt='';im.src=ART(no);
  await Promise.race([im.decode().catch(()=>{}),wait(1500)]);if(id!==tpPalRun)return;const had=pal.firstElementChild;let done=0;
  const swap=()=>{if(done)return;done=1;pal.replaceChildren(im);card.querySelector('.tp-ball').hidden=true};
  // half a turn: cos goes 1 → 0 (edge-on, swap) → 1
  await play(420,t=>{if(id!==tpPalRun)return;const a=Math.PI*HAND(t/420);if(!had||a>=Math.PI/2)swap();pal.style.transform=`scaleX(${Math.abs(Math.cos(a))})`});if(id===tpPalRun){swap();pal.style.transform='';tpHop(card)}}

openProfile=function(){openSheet('My trainer card',body=>{const lv=Math.max(levelNow(),keepLv()),k0=prof.bg||'auto',own1=()=>prof.fav?tc(prof.fav)[0]:'#ff4656';
  const swatch=k=>k==='auto'?own1():k==='gold'?'#ffcf3a':k==='night'?'#3a3f7a':k==='rainbow'?'':T[k][0],list=PARTNERS.includes(prof.partner)||!prof.partner?PARTNERS:[prof.partner,...PARTNERS];
  body.innerHTML=`${tpMini()}<label class="fl">My name<input id="pfName" maxlength="20" autocomplete="off" value="${esc(prof.name||'')}" placeholder="Type your name"></label>
   <h3 class="tp-h">Colour behind my partner</h3><div class="avcols">${AV_COLOURS.map(([k,l])=>`<button class="avcol ${k==='rainbow'?'rb':''}" data-bg="${k}" aria-pressed="${k0===k}" style="--c:${swatch(k)}"><i></i><span>${l}</span></button>`).join('')}</div>
   <h3 class="tp-h">My partner Pokémon</h3><div class="partners">${list.map(n=>`<button class="partner ${prof.partner===n?'on':''}" data-pn="${n}" aria-pressed="${prof.partner===n}"><img src="${ART(n)}" alt="" loading="lazy">${esc(byNo(n).name)}</button>`).join('')}</div>
   <h3 class="tp-h">My favourite type</h3><div class="filters wrap">${Object.keys(T).map(k=>`<button class="chip" data-ft="${k}" aria-pressed="${prof.fav===k}" style="--c:${T[k][0]}"><span class="dot"></span>${T[k][3]}</button>`).join('')}</div>
   <h3 class="tp-h">Card designs</h3><div class="cf-list">${CARD_TIERS.map(t=>`<div class="cf-mini cf-${t[1]} ${lv>=t[0]?'got':''}"><span class="cf-fx"></span><b>${t[2]}</b><span>${lv>=t[0]?'Unlocked':'Level '+t[0]}</span></div>`).join('')}</div>`;
  const card=body.querySelector('.tp-mini'),inp=body.querySelector('#pfName'),press=(sel,on)=>body.querySelectorAll(sel).forEach(b=>b.setAttribute('aria-pressed',b===on));
  inp.addEventListener('input',()=>{const v=inp.value.trim().slice(0,20);card.querySelector('.pf-name').textContent=v||'Trainer';prof.name=v||'Trainer';save2()});
  inp.addEventListener('change',()=>applyProfile());inp.addEventListener('keydown',e=>{if(e.key==='Enter')inp.blur()});
  body.addEventListener('click',e=>{const bg=e.target.closest('[data-bg]'),pn=e.target.closest('[data-pn]'),ft=e.target.closest('[data-ft]');if(!bg&&!pn&&!ft)return;sfx?.('tap');
    if(bg){prof.bg=bg.dataset.bg;save2();press('[data-bg]',bg);paintAvatars();tpEdColour(card)}
    if(pn&&+pn.dataset.pn!==prof.partner){prof.partner=+pn.dataset.pn;save2();applyProfile();press('[data-pn]',pn);body.querySelectorAll('.partner').forEach(b=>b.classList.toggle('on',b===pn));tpEdPartner(card)}
    if(ft){prof.fav=ft.dataset.ft;save2();applyProfile();press('[data-ft]',ft);body.querySelector('[data-bg=auto]').style.setProperty('--c',own1());if((prof.bg||'auto')==='auto')tpEdColour(card)}})})};
