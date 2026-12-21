/* rewards.js: the Reward Road. Every level from 2 to 99 has a prize in a chest: league badges,
   legendary partner Pokémon, trainer-card auras, titles and bonus Dream packs. Levels are harder now
   (see XP_AT in app.js); his XP is kept and everything he unlocked before stays unlocked.
   Motion (MeFit): the chest drops in on a spring, the lid flies off on HAND, the prize rises on LIFT,
   words rise behind masks, confetti leaves by falling off screen. Nothing fades. */

const RW_BADGES=[[4,'spark','Spark Badge',['#fff3a0','#ffb300','#8a5200'],'M13 2L4 14h6l-1 8 9-12h-6z','hex'],
  [8,'tide','Tide Badge',['#c8f3ff','#2f8bff','#0b2d6b'],'M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13z','drop'],
  [12,'leaf','Leaf Badge',['#d8ffc0','#29b35a','#0d4a24'],'M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19l8-8','shield'],
  [16,'stone','Stone Badge',['#f3e2c4','#b07a43','#4a2a10'],'M2 20L9 7l4 6 3-4 6 11z','hex'],
  [20,'frost','Frost Badge',['#ffffff','#7fd8ff','#1f5f8a'],'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.5l3 2 3-2M9 20.5l3-2 3 2','diamond'],
  [25,'shadow','Shadow Badge',['#e6d2ff','#7b4bd1','#231040'],'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z','shield'],
  [30,'dragon','Dragon Badge',['#ffd0c4','#e8323f','#5a0a14'],'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 1 3 3 4 0-4-1-6 0-9z','hex'],
  [35,'legend','Legend Badge',['#fffbe0','#ffd23f','#8a6200'],'M12 2l3 7 7 .6-5.4 4.7 1.7 7.1L12 17.6 5.7 21.4l1.7-7.1L2 9.6 9 9z','star']];
const RW_PARTNERS=[[10,151,'Mew'],[18,249,'Lugia'],[26,384,'Rayquaza'],[34,493,'Arceus'],[40,890,'Eternatus'],[48,1007,'Koraidon'],
  [52,251,'Celebi'],[56,385,'Jirachi'],[60,494,'Victini'],[64,490,'Manaphy'],[68,492,'Shaymin'],[72,386,'Deoxys'],[76,647,'Keldeo'],[80,649,'Genesect'],[84,719,'Diancie'],[88,720,'Hoopa'],[92,801,'Magearna'],[96,802,'Marshadow']];
const RW_AURAS=[[5,'sparkle','Sparkle aura','Stars twinkle all over your trainer card'],[14,'flame','Flame aura','Your trainer card burns with fire'],
  [22,'storm','Lightning aura','Electric sparks race round your card'],[32,'galaxy','Galaxy aura','Your card turns into outer space'],[45,'rainbow','Rainbow aura','The rarest look of all']];
const RW_TITLES=[[2,'Card Hunter'],[9,'Holo Seeker'],[13,'Shiny Spotter'],[19,'Rare Card Ranger'],[23,'Binder Boss'],[27,'Vault Keeper'],
  [31,'Master Collector'],[38,'Living Legend'],[44,'Pokédex Hero'],[50,'Grand Master'],
  [55,'Mythic Seeker'],[62,'Gym Leader'],[70,'Elite Four'],[78,'Champion'],[86,'World Champion'],[94,'Pokémon Professor'],[99,'Pokémon Master']];
const RW_MAX=99;
// one main prize per level, in this order of importance; any gaps get bonus Dream packs
function rwBuild(){const R={};
  RW_BADGES.forEach(b=>R[b[0]]={kind:'badge',key:b[1],name:b[2],tier:'epic',b});
  RW_PARTNERS.forEach(([l,no,name])=>R[l]={kind:'partner',no,name:name+' partner',tier:'legend'});
  RW_AURAS.forEach(([l,key,name,d])=>R[l]={kind:'aura',key,name,d,tier:'rare'});
  RW_TITLES.forEach(([l,t])=>{if(!R[l])R[l]={kind:'title',key:t,name:`“${t}” title`,tier:'rare'}});
  for(let l=2;l<=RW_MAX;l++)if(!R[l]){const n=1+Math.floor(l/12);R[l]={kind:'packs',n,name:`${n} bonus Dream pack${n>1?'s':''}`,tier:'common'}}
  return R}
const RW=rwBuild();
// extras that already came with levels (card designs, binder covers, ranks) are shown on the road too
function rwExtras(l){const x=[];if(typeof CARD_TIERS!=='undefined')CARD_TIERS.forEach(t=>{if(t[0]===l&&l>1)x.push('🪪 '+t[2]+' design')});
  if(typeof COVERS!=='undefined')COVERS.forEach(c=>{if(c[1]===l&&l>1)x.push('📒 '+c[2]+' binder cover')});
  RANKS.forEach(r=>{if(r[0]===l&&l>1)x.push('🎖️ Rank: '+r[1])});return x}

const rwState=()=>{if(!prof.rw)prof.rw={claimed:{},title:'',aura:''};return prof.rw};
const rwLv=()=>lvOf(xpOf(albums()));
const rwReady=lv=>{const S=rwState();let n=0;for(let l=2;l<=Math.min(lv,RW_MAX);l++)if(!S.claimed[l])n++;return n};
const rwHas=(kind,key)=>{const S=rwState();return Object.keys(S.claimed).some(l=>RW[l]&&RW[l].kind===kind&&(RW[l].key===key||RW[l].no===key))};

/* ---------- pictures for each kind of prize ---------- */
const RW_SHAPES={hex:'M50 3L91 26V74L50 97L9 74V26Z',shield:'M50 3L91 15V50C91 75 72 89 50 97C28 89 9 75 9 50V15Z',
  diamond:'M50 2L96 50L50 98L4 50Z',drop:'M50 3C70 30 88 46 88 64A38 38 0 0 1 12 64C12 46 30 30 50 3Z',star:'M50 2L62 36H97L69 57L80 92L50 71L20 92L31 57L3 36H38Z'};
let rwUid=0;
function badgeSVG(b,locked){const [,k,,c,icon,shape]=b,id='bg'+k+(++rwUid),d=RW_SHAPES[shape];
  if(locked)return `<svg viewBox="0 0 100 100" class="rw-bsvg lk" aria-hidden="true"><path d="${d}" fill="#ffffff10" stroke="#ffffff30" stroke-width="3" stroke-dasharray="6 5"/><text x="50" y="60" text-anchor="middle" font-size="26" fill="#ffffff55">?</text></svg>`;
  return `<svg viewBox="0 0 100 100" class="rw-bsvg" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
   <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
   <path d="${d}" fill="${c[2]}" transform="translate(0 3)"/><path d="${d}" fill="url(#${id})" stroke="${c[0]}" stroke-width="2.5"/>
   <path d="${d}" fill="none" stroke="${c[2]}" stroke-opacity=".55" stroke-width="2" transform="translate(50 50) scale(.78) translate(-50 -50)"/>
   <g transform="translate(26 25) scale(2)" fill="${/M12 2v20/.test(icon)?'none':'#fff'}" stroke="#fff" stroke-width="${/M12 2v20/.test(icon)?2:.6}" stroke-linejoin="round" stroke-linecap="round"><path d="${icon}"/></g>
   <clipPath id="${id}c"><path d="${d}"/></clipPath><path d="M0 0H100V44Q50 56 0 44Z" fill="url(#${id}s)" clip-path="url(#${id}c)"/></svg>`}
function rwIcon(r,lvl){if(r.kind==='badge')return badgeSVG(r.b,false);
  if(r.kind==='partner')return `<span class="rw-pic rw-legend"><img src="${ART(r.no)}" alt=""></span>`;
  if(r.kind==='aura')return `<span class="rw-pic rw-swatch a-${r.key}"><span class="rw-aura a-${r.key}">${rwSparks(6)}</span></span>`;
  if(r.kind==='title')return `<span class="rw-pic rw-ribbon"><b>${esc(r.key)}</b></span>`;
  return `<span class="rw-pic rw-packs">${'<i></i>'.repeat(Math.min(3,r.n))}<em>×${r.n}</em></span>`}
const rwSparks=n=>Array.from({length:n},(_,i)=>`<i style="--x:${(i*37+11)%92+4}%;--y:${(i*53+17)%84+8}%;--i:${i}"></i>`).join('');
const RW_KIND={badge:'League badge',partner:'Legendary partner',aura:'Trainer card aura',title:'Trainer title',packs:'Dream packs'};

/* ---------- equip: titles, auras, partners ---------- */
function rwApplyAura(){const k=rwState().aura;document.querySelectorAll('.trainer,#trainerBody .tcard').forEach(el=>{let a=el.querySelector(':scope>.rw-aura');
  if(!k){if(a)a.remove();el.classList.remove('has-aura');return}
  if(!a||!a.classList.contains('a-'+k)){if(a)a.remove();el.insertAdjacentHTML('afterbegin',`<span class="rw-aura a-${k}" aria-hidden="true">${rwSparks(10)}</span>`)}el.classList.add('has-aura')})}
function rwBadgeCase(){const S=rwState(),got=RW_BADGES.filter(b=>S.claimed[b[0]]).length;
  return `<button class="rw-case" data-fn="openRoad" aria-label="My league badges: ${got} of 8"><span class="rw-case-l">Badges <b>${got}/8</b></span><span class="rw-case-b">${RW_BADGES.map(b=>`<span class="rw-slot ${S.claimed[b[0]]?'got':''}">${S.claimed[b[0]]?badgeSVG(b,false):''}</span>`).join('')}</span></button>`}
function rwPaintHome(lv){const tr=$('.trainer');if(!tr)return;let bc=tr.querySelector('.rw-case');const h=rwBadgeCase();
  if(bc)bc.outerHTML=h;else tr.querySelector('.stats')?.insertAdjacentHTML('afterend',h);
  const n=rwReady(lv),chip=$('#lvlChip');if(chip){let d=chip.querySelector('.rw-dot');if(n&&!d)chip.insertAdjacentHTML('beforeend',`<em class="rw-dot">${n}</em>`);else if(d){if(n)d.textContent=n;else d.remove()}}
  rwApplyAura()}
const _rhRw=renderHomeExtra;renderHomeExtra=function(A,xp,lv){_rhRw(A,xp,lv);rwMigrate(xp,lv);
  const S=rwState();if(S.title&&Object.keys(own).length)$('#ttitle').textContent=`${rankOf(lv)} · ${S.title}`;rwPaintHome(lv)};
if(typeof renderTrainer==='function'){const _rtRw=renderTrainer;renderTrainer=function(){_rtRw();const tcd=$('#trainerBody .tcard');if(!tcd)return;
  if(!tcd.querySelector('.rw-case'))tcd.insertAdjacentHTML('beforeend',rwBadgeCase());const S=rwState();
  if(S.title){const m=tcd.querySelector('.muted');if(m&&!tcd.querySelector('.rw-ttl'))m.parentElement.insertAdjacentHTML('afterend',`<div class="mask"><span class="rw-ttl">${esc(S.title)}</span></div>`)}
  const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-road')){const n=rwReady(rwLv());g.insertAdjacentHTML('afterbegin',`<button class="pcard pc-road" data-fn="openRoad"><b>Reward road</b><span>${n?n+' chest'+(n>1?'s':'')+' to open!':'Prizes at every level'}</span>${n?`<em class="pc-badge">${n}</em>`:''}</button>`)}
  rwApplyAura()}}
// unlocked legendary partners join the partner picker
function rwPartners(){RW_PARTNERS.forEach(([l,no])=>{if(rwState().claimed[l]&&!PARTNERS.includes(no))PARTNERS.push(no)})}

/* ---------- moving to the new levels: keep his XP, keep what he had, explain once ---------- */
function rwMigrate(xp,lv){if(prof.oldLv!==undefined||!DEX.length)return;const old=Math.floor(xp/500)+1;prof.oldLv=old;rwState();
  if(typeof DREAM!=='undefined'&&DREAM.lvUsed>lv-1){DREAM.lvUsed=Math.max(0,lv-1);if(typeof saveDream==='function')saveDream()}
  if(old>1&&xp>0)prof.rwIntro=1;celebrated={lv};save2();rwPartners();if(prof.rwIntro)setTimeout(rwIntro,1200)}
async function rwIntro(){for(let i=0;i<30&&(celebBusy||$('.lvreveal')||$('.rw-ov')||!$('#sheet')?.hidden&&$('#sheet'));i++)await wait(500);
  if(!prof.rwIntro||$('.rw-ov'))return;prof.rwIntro=0;save2();const lv=rwLv(),n=rwReady(lv),ov=document.createElement('div');ov.className='rw-ov rw-introv';
  ov.innerHTML=`<div class="rw-dim"></div><div class="rw-rays"></div><div class="rw-intro"><div class="rw-chest rw-t-epic rw-small"><i class="rw-lid"></i><i class="rw-base"></i><i class="rw-gem"></i></div>
   <div class="mask"><span class="rw-k">New!</span></div><div class="mask"><span class="big gold">The Reward Road</span></div>
   <div class="mask"><span class="small">Levels are harder to earn now, so each one really means something. You kept all ${xp0().toLocaleString()} XP and everything you already unlocked.</span></div>
   <div class="mask"><span class="small">Now <b>every level has a prize</b>: league badges, legendary partners, glowing auras and more.</span></div>
   <button class="cta rw-go">${n?`Open my ${n} chest${n>1?'s':''}!`:'See the road'}</button></div>`;
  document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('in');riseIn(ov.querySelector('.rw-intro'));if(typeof sfx==='function')sfx('level');
  await new Promise(r=>ov.querySelector('.rw-go').addEventListener('click',r,{once:true}));ov.classList.add('out');await wait(RM?0:380);ov.remove();openRoad()}
const xp0=()=>xpOf(albums());

/* ---------- the Reward Road sheet ---------- */
function openRoad(){openSheet('Reward road',body=>{const A=albums(),xp=xpOf(A),lv=lvOf(xp),X=xpInto(xp),S=rwState(),n=rwReady(lv);
  const node=l=>{const r=RW[l],got=!!S.claimed[l],ready=!got&&lv>=l,ex=rwExtras(l);
    return `<div class="rw-node ${got?'got':ready?'ready':'lock'} ${l===lv?'cur':''} rw-t-${r.tier}" data-l="${l}">
     <div class="rw-dotl"><b>${l}</b></div>
     <div class="rw-card">${got||ready||r.kind==='badge'?'':''}<div class="rw-ic">${got?rwIcon(r,l):r.kind==='badge'&&!ready?badgeSVG(r.b,true):ready?`<span class="rw-chest rw-t-${r.tier} rw-mini"><i class="rw-lid"></i><i class="rw-base"></i><i class="rw-gem"></i></span>`:rwIcon(r,l)}</div>
      <div class="rw-tx"><div class="rw-kd">${RW_KIND[r.kind]}</div><div class="rw-nm">${esc(r.name)}</div>${ex.length?`<div class="rw-ex">${ex.map(esc).join(' · ')}</div>`:''}</div>
      ${ready?`<button class="rw-open" data-open="${l}">Open!</button>`:got?rwUseBtn(r,l):`<span class="rw-lk">🔒</span>`}</div></div>`};
  const nodes=[];for(let l=2;l<=RW_MAX;l++)nodes.push(node(l));
  body.innerHTML=`<div class="rw-head"><div class="lv-badge"><span>LEVEL</span><b>${lv}</b></div><div class="rw-hx">
     <div class="mask"><span class="lv-rank">${rankOf(lv)}</span></div><div class="mask"><span class="muted">${X.left.toLocaleString()} XP to level ${lv+1}</span></div>
     <div class="xp rw-xp"><i style="--p:${X.p}"></i></div></div></div>
   <div class="rw-sum">${rwBadgeCase()}<button class="rw-show" data-fn="rwShowOff">📸 Show off my trainer card</button></div>
   ${n?`<p class="rw-hint"><b>${n} chest${n>1?'s':''}</b> waiting to be opened!</p>`:`<p class="rw-hint">Your next prize is at level ${lv+1}.</p>`}
   <div class="rw-road" style="--done:${Math.min(1,Math.max(0,(lv-2+X.p)/(RW_MAX-2)))}">${nodes.join('')}</div>`;
  riseIn(body.querySelector('.rw-head'));
  setTimeout(()=>{const t=body.querySelector('.rw-node.ready')||body.querySelector('.rw-node.cur')||body.querySelector('.rw-node.lock');if(t)t.scrollIntoView({block:'center'})},60);
  body.onclick=async e=>{const o=e.target.closest('[data-open]');if(o){const l=+o.dataset.open;await rwChest(l,o.closest('.rw-node').querySelector('.rw-ic'));refreshSheet();return}
    const u=e.target.closest('[data-use]');if(u){rwUse(+u.dataset.use);refreshSheet()}}})}
function rwUseBtn(r,l){const S=rwState();if(r.kind==='title')return `<button class="rw-use ${S.title===r.key?'on':''}" data-use="${l}">${S.title===r.key?'Wearing':'Wear'}</button>`;
  if(r.kind==='aura')return `<button class="rw-use ${S.aura===r.key?'on':''}" data-use="${l}">${S.aura===r.key?'On':'Use'}</button>`;
  if(r.kind==='partner')return `<button class="rw-use ${prof.partner===r.no?'on':''}" data-use="${l}">${prof.partner===r.no?'Partner':'Choose'}</button>`;
  return `<span class="rw-ok">✓</span>`}
function rwUse(l){const r=RW[l],S=rwState();
  if(r.kind==='title')S.title=S.title===r.key?'':r.key;
  else if(r.kind==='aura')S.aura=S.aura===r.key?'':r.key;
  else if(r.kind==='partner'){prof.partner=r.no;rwPartners();applyProfile()}
  save2();renderHome();if(typeof sfx==='function')sfx('pop');if(typeof buzz==='function')buzz(8)}
function rwClaim(l){const r=RW[l],S=rwState();if(S.claimed[l])return;S.claimed[l]=Date.now();
  if(r.kind==='packs'&&typeof DREAM!=='undefined'){DREAM.lvUsed-=r.n;if(typeof saveDream==='function')saveDream()}
  if(r.kind==='partner')rwPartners();
  // a brand-new aura or title goes straight on; he can switch back on the road
  if(r.kind==='aura')S.aura=r.key;if(r.kind==='title'&&!S.title)S.title=r.key;save2()}

/* ---------- the chest: drop in, tap, lid off, prize rises ---------- */
const RW_TIERL={common:'Bonus prize',rare:'Rare prize',epic:'Epic prize',legend:'Legendary prize'};
async function rwChest(l,fromEl){const r=RW[l];if(!r||rwState().claimed[l])return;
  const ov=document.createElement('div');ov.className='rw-ov rw-t-'+r.tier;
  ov.innerHTML=`<div class="rw-dim"></div><div class="rw-rays"></div><div class="rw-glow"></div>
   <div class="rw-stage"><div class="rw-chest rw-t-${r.tier}"><i class="rw-base"></i><i class="rw-lid"></i><i class="rw-gem"></i></div><div class="rw-prize">${rwIcon(r,l)}</div></div>
   <div class="rw-words"><div class="mask"><span class="rw-k">Level ${l} · ${RW_TIERL[r.tier]}</span></div><div class="mask"><span class="small">Tap the chest to open it!</span></div></div><div class="rw-conf"></div>`;
  document.body.appendChild(ov);const st=ov.querySelector('.rw-stage'),ch=ov.querySelector('.rw-chest'),lid=ov.querySelector('.rw-lid'),pz=ov.querySelector('.rw-prize'),w=ov.querySelector('.rw-words');
  void ov.offsetWidth;ov.classList.add('in');if(typeof sfx==='function')sfx('ball');
  // drop in from where it was tapped (or the top), landing with a little squash
  const f=fromEl?fromEl.getBoundingClientRect():{left:innerWidth/2-20,top:-80,width:40,height:40},sr=st.getBoundingClientRect(),
    dx=f.left+f.width/2-(sr.left+sr.width/2),dy=f.top+f.height/2-(sr.top+sr.height/2);
  await play(640,t=>{const p=springX(t/1000,SP.drop.T,SP.drop.b),q=clamp01(t/640);st.style.transform=`translate(${dx*(1-p)}px,${dy*(1-p)}px) scale(${lerp(.25,1,Math.min(1.08,p))})`;
    ch.style.transform=q>.55?`scale(${1+.08*Math.sin((q-.55)/.45*Math.PI)},${1-.08*Math.sin((q-.55)/.45*Math.PI)})`:''});
  st.style.transform='';ch.style.transform='';riseIn(w);ch.classList.add('idle');
  await new Promise(res=>st.addEventListener('click',res,{once:true}));ch.classList.remove('idle');
  // shake harder and harder, then pop
  if(typeof buzz==='function')buzz([15,30,15,30,40]);
  await play(520,t=>{const q=t/520,a=Math.sin(q*Math.PI*7)*q*9;ch.style.transform=`rotate(${a}deg) scale(${1+q*.08})`});
  ch.style.transform='';rwClaim(l);if(typeof sfx==='function')sfx('level');ov.classList.add('open');
  const lidGo=play(560,t=>{const e=HAND(t/560);lid.style.transform=`translate(${e*70}px,${-e*220}px) rotate(${e*38}deg)`});
  rwConfetti(ov.querySelector('.rw-conf'),r.tier);
  await play(760,t=>{const p=springX(t/1000,SP.lift.T,SP.lift.b);pz.style.transform=`translate(-50%,${lerp(40,-130,p)}px) scale(${lerp(.2,1,p)})`});
  await lidGo;
  w.innerHTML=`<div class="mask"><span class="rw-k">${RW_KIND[r.kind]} unlocked!</span></div><div class="mask"><span class="big gold">${esc(r.kind==='title'?r.key:r.name)}</span></div>
   <div class="mask"><span class="small">${esc(rwBlurb(r))}</span></div><div class="rw-btns">${rwRevealBtn(r,l)}<button class="cta rw-done">${r.kind==='packs'||r.kind==='badge'?'Brilliant!':'Carry on'}</button></div>`;
  riseIn(w);
  const act=await new Promise(res=>w.addEventListener('click',e=>{const b=e.target.closest('button');if(b)res(b.classList.contains('rw-eq')?'eq':'done')}));
  if(act==='eq'&&r.kind==='partner'){prof.partner=r.no;save2();applyProfile()}
  // the prize travels home to his trainer card or level chip on an arc, then the chest leaves
  w.innerHTML='';const dest=($('#sheet')&&!$('#sheet').hidden?(fromEl||$('#lvlChip')):($('.trainer')&&!$('#v-home').hidden?$('.trainer'):$('#lvlChip'))).getBoundingClientRect(),p0=pz.getBoundingClientRect();
  ov.classList.add('out');
  if(!RM)await play(560,t=>{const e=HAND(t/560),a={x:p0.left+p0.width/2,y:p0.top+p0.height/2},pt=arcPoint(a,{x:dest.left+dest.width/2,y:dest.top+dest.height/2},e,-.2);
    pz.style.transform=`translate(calc(-50% + ${pt.x-a.x}px),${-130+pt.y-a.y}px) scale(${lerp(1,.15,e)})`;ch.style.transform=`translateY(${e*innerHeight*.8}px)`});
  ov.remove();renderHome();rwApplyAura();const tr=$('.trainer');if(tr&&!RM){tr.classList.remove('cf-land');void tr.offsetWidth;tr.classList.add('cf-land')}}
function rwBlurb(r){if(r.kind==='badge'){const i=RW_BADGES.findIndex(b=>b[1]===r.key)+1;return `League badge ${i} of 8. It now shines on your trainer card for everyone to see.`}
  if(r.kind==='partner')return `${r.name.replace(' partner','')} can now be your partner Pokémon. Only top trainers get this one!`;
  if(r.kind==='aura')return r.d+'. It is switched on now.';
  if(r.kind==='title')return 'A new title to show under your name. Wear it on the Reward road.';
  return `Find them in Dream packs on the Trainer page.`}
function rwRevealBtn(r){if(r.kind==='partner')return `<button class="cta ghost rw-eq">Make ${esc(r.name.replace(' partner',''))} my partner</button>`;return ''}
function rwConfetti(box,tier){if(RM||!box)return;const cols={common:['#7fd8ff','#ffffff','#2f8bff'],rare:['#b07cff','#ff8ad8','#ffffff'],epic:['#ffd23f','#ff9d00','#ffffff'],legend:['#ffd23f','#ff4656','#4fd16b','#3fa8ff','#b07cff']}[tier];
  const N=tier==='legend'?70:tier==='epic'?54:36,P=[];
  for(let i=0;i<N;i++){const s=document.createElement('i');s.style.background=cols[i%cols.length];if(i%3===0)s.style.borderRadius='50%';box.appendChild(s);
    const a=-Math.PI/2+(Math.random()-.5)*2.2,v=520+Math.random()*560;P.push({s,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:Math.random()*720-360,w:.6+Math.random()*.8})}
  const cx=innerWidth/2,cy=innerHeight*.46;play(2400,t=>{const s=t/1000;P.forEach(p=>{const x=cx+p.vx*s*.6,y=cy+p.vy*s+900*s*s;p.s.style.transform=`translate(${x}px,${y}px) rotate(${p.r*s}deg) scale(${p.w},${p.w*(.6+.4*Math.cos(s*9+p.r))})`})}).then(()=>box.innerHTML='')}

/* ---------- after a level up: the level badge first, then a chest for each new level ---------- */
const _caRw=celebrateAfter;celebrateAfter=function(lb,la){if(la>lb){for(let l=Math.max(2,lb+1);l<=Math.min(la,RW_MAX);l++)if(!rwState().claimed[l]&&!celebQ.some(x=>x.kind==='chest'&&x.l===l))celebQ.push({kind:'chest',l})}_caRw(lb,la)};
const _runRw=runCeleb;runCeleb=async function(){if(celebBusy||!celebQ.length)return;
  if($('.rw-introv')){clearTimeout(runCeleb.h);runCeleb.h=setTimeout(()=>runCeleb(),700);return}
  const rank=x=>x.kind==='chest'?2:x.kind==='card'?1:0;celebQ.sort((a,b)=>rank(a)-rank(b));
  if(celebQ[0].kind!=='chest')return _runRw();
  celebBusy=true;const it=celebQ.shift();if(!rwState().claimed[it.l])await rwChest(it.l,$('#lvlChip'));celebBusy=false;runCeleb()};

/* ---------- show off: a picture of his trainer card to share ---------- */
async function rwShowOff(){const A=albums(),xp=xpOf(A),lv=lvOf(xp),S=rwState(),W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const load=src=>new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src});
  const AUR={sparkle:['#2a1f5a','#5a3fb0'],flame:['#3a0a0a','#c2361a'],storm:['#0a1a3a','#2f6bff'],galaxy:['#05061a','#3a1a6a'],rainbow:['#1a0a2a','#0a2a3a']}[S.aura]||['#1b1036','#0e2a3a'];
  let bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,AUR[0]);bg.addColorStop(1,AUR[1]);g.fillStyle=bg;g.fillRect(0,0,W,H);
  if(S.aura==='rainbow'||S.aura==='galaxy'){for(let i=0;i<160;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.8})`;g.beginPath();g.arc(Math.random()*W,Math.random()*H,Math.random()*2.6,0,7);g.fill()}}
  const rim=g.createLinearGradient(0,0,W,0);['#ff4656','#ffd23f','#4fd16b','#3fa8ff','#b07cff'].forEach((c,i)=>rim.addColorStop(i/4,c));
  g.lineWidth=18;g.strokeStyle=S.aura==='rainbow'||lv>=22?rim:'#ffd23f';g.beginPath();g.roundRect(30,30,W-60,H-60,60);g.stroke();
  const sh=g.createLinearGradient(0,0,W,H);sh.addColorStop(.35,'rgba(255,255,255,0)');sh.addColorStop(.5,'rgba(255,255,255,.12)');sh.addColorStop(.65,'rgba(255,255,255,0)');g.fillStyle=sh;g.fillRect(0,0,W,H);
  g.textAlign='center';g.fillStyle='#ffd23f';g.font='800 44px system-ui,sans-serif';g.fillText('TRAINER CARD',W/2,120);
  const pa=prof.partner?await load(ART(prof.partner)):null;g.save();g.beginPath();g.arc(W/2,420,230,0,7);const rg=g.createRadialGradient(W/2,380,20,W/2,420,240);rg.addColorStop(0,'#ffffff40');rg.addColorStop(1,'#ffffff08');g.fillStyle=rg;g.fill();g.restore();
  if(pa)g.drawImage(pa,W/2-220,200,440,440);
  g.fillStyle='#fff';g.font='800 96px system-ui,sans-serif';g.fillText(prof.name||'Trainer',W/2,760);
  g.fillStyle='#ffe27a';g.font='700 46px system-ui,sans-serif';g.fillText(`Level ${lv} · ${rankOf(lv)}`,W/2,830);
  if(S.title){g.fillStyle='#ffffffcc';g.font='600 40px system-ui,sans-serif';g.fillText(S.title,W/2,890)}
  const st=[[Object.keys(own).filter(has).length,'Pokémon'],[Object.values(own).reduce((s,a)=>s+a.length,0),'Cards'],[[...A.gen,...A.type,...A.mini,...A.set].filter(a=>a.p>=.1).length,'Trophies']];
  st.forEach(([v,l],i)=>{const x=W/2+(i-1)*300;g.fillStyle='#ffffff14';g.beginPath();g.roundRect(x-130,930,260,150,30);g.fill();g.fillStyle='#fff';g.font='800 64px system-ui,sans-serif';g.fillText(v,x,1010);g.fillStyle='#ffffffaa';g.font='600 30px system-ui,sans-serif';g.fillText(l,x,1055)});
  for(let i=0;i<8;i++){const b=RW_BADGES[i],x=W/2+(i-3.5)*118,y=1180;const got=S.claimed[b[0]];
    const im=await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(badgeSVG(b,!got).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" ')));if(im)g.drawImage(im,x-50,y-50,100,100)}
  let blob=null;try{blob=await new Promise(r=>cv.toBlob(r,'image/png'))}catch(e){}
  if(!blob){toast('Could not make the picture on this device');return}
  const file=new File([blob],`${(prof.name||'trainer').replace(/\W+/g,'-')}-trainer-card.png`,{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'My trainer card'});return}catch(e){if(e&&e.name==='AbortError')return}}
  const url=URL.createObjectURL(blob);openSheet('My trainer card',body=>{body.innerHTML=`<img class="rw-shot" src="${url}" alt="Trainer card picture"><a class="cta" href="${url}" download="${file.name}">Save picture</a>`})}

rwPartners();
if(typeof cur!=='undefined'&&cur===0&&typeof renderHome==='function'&&DEX.length)renderHome();
