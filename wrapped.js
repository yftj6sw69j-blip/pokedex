/* wrapped.js: "My year in Pokémon", a tap-through story of his collection (first card, busiest month,
   favourite type, best pull, most valuable card, regions, battles and level).
   Motion (MeFit): each slide opens as a circle out of the point he tapped (a mask, not a fade), its words rise
   3 frames apart, numbers count up on HAND, bars grow on GLIDE, the background rays turn on the --L clock. */

function wrapData(){const now=new Date();let y=now.getFullYear();const all=allCards();let L=all.filter(c=>(c.date||'').startsWith(String(y)));
  if(!L.length&&now.getMonth()<2){y--;L=all.filter(c=>(c.date||'').startsWith(String(y)))}const allTime=!L.length;if(allTime)L=all;
  const byDate=L.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')),newMon=new Set(L.map(c=>c.no)).size;
  const M=Array(12).fill(0);L.forEach(c=>{const m=+(c.date||'').slice(5,7);if(m)M[m-1]++});
  const TC={};L.forEach(c=>{const p=byNo(c.no);if(p)TC[p.types[0]]=(TC[p.types[0]]||0)+1});const favT=Object.entries(TC).sort((a,b)=>b[1]-a[1])[0];
  const rk=c=>({u:3,r:2,c:1}[c.tier]||0)*1e4+(PRICES[c.id]?.g||0);const best=L.slice().sort((a,b)=>rk(b)-rk(a))[0];
  const val=L.filter(c=>PRICES[c.id]?.g!=null).sort((a,b)=>PRICES[b.id].g-PRICES[a.id].g)[0];
  const R=GENS.map(([g,n])=>({n,h:DEX.filter(p=>p.gen===g&&has(p.no)).length,t:DEX.filter(p=>p.gen===g).length})).sort((a,b)=>b.h/b.t-a.h/a.t);
  const lv=Math.floor(xpOf(albums())/LV)+1;
  return {y,allTime,L,first:byDate[0],newMon,M,favT,best,val,R,lv,wins:typeof BT!=='undefined'?BT.wins||0:0,ach:Object.keys(prof.ach||{}).length}}
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
const wImg=c=>c.imgL||c.img||c.photo?`<img class="wr-card" src="${c.photo||esc(c.imgL||c.img)}" alt="">`:`<img class="wr-art" src="${ART(c.no)}" alt="">`;
async function openWrapped(){if(!Object.keys(own).length){toast('Add some cards first, then come back for your story!');return}
  await Promise.race([waitPrices(ownedIds()),wait(2500)]);const D=wrapData(),nm=(prof.name||'').trim(),yr=D.allTime?'so far':D.y;
  const S=[];const sl=(bg,h)=>S.push({bg,h});
  sl('#ff4656',`<div class="mask"><span class="wr-k">${nm?esc(nm)+"'s":'My'}</span></div><div class="mask"><span class="wr-xl">${D.allTime?'Pokémon story':D.y}</span></div><div class="mask"><span class="wr-l">${D.allTime?'so far':'in Pokémon'}</span></div><div class="mask"><span class="wr-s">Tap to start ›</span></div>`);
  sl('#3f6bff',`<div class="mask"><span class="wr-k">${D.allTime?'You have added':'This year you added'}</span></div><div class="mask"><span class="wr-xl" data-count="${D.L.length}">0</span></div><div class="mask"><span class="wr-l">cards</span></div><div class="mask"><span class="wr-s">That's <b>${D.newMon}</b> different Pokémon!</span></div>`);
  if(D.first)sl('#1fbf7a',`<div class="mask"><span class="wr-k">Your first card ${D.allTime?'ever':'of '+D.y}</span></div>${wImg(D.first)}<div class="mask"><span class="wr-l">${esc(D.first.name)}</span></div><div class="mask"><span class="wr-s">${D.first.date?new Date(D.first.date).toLocaleDateString('en-GB',{day:'numeric',month:'long'}):''}</span></div>`);
  const mx=Math.max(...D.M),top=D.M.indexOf(mx);
  if(mx>0)sl('#ff9f1c',`<div class="mask"><span class="wr-k">Your busiest month</span></div><div class="mask"><span class="wr-xl sm">${MONL[top]}</span></div><div class="wr-bars">${D.M.map((v,i)=>`<i class="${i===top?'top':''}" style="--h:${v/mx};--i:${i}"><em>${MON[i][0]}</em></i>`).join('')}</div><div class="mask"><span class="wr-s"><b>${mx}</b> card${mx===1?'':'s'} in ${MONL[top]}</span></div>`);
  if(D.favT){const t=D.favT[0];sl(T[t][0],`<div class="mask"><span class="wr-k">Your favourite type</span></div><span class="wr-orb" style="--c:${T[t][0]};--d:${T[t][1]}">${TYPE_IC[t]||''}</span><div class="mask"><span class="wr-xl sm">${T[t][3]}</span></div><div class="mask"><span class="wr-s">${Math.round(D.favT[1]/D.L.length*100)}% of your cards. You're a ${T[t][3]} trainer!</span></div>`)}
  if(D.best&&D.best.tier!=='c')sl('#9b4dff',`<div class="mask"><span class="wr-k">Your best pull</span></div>${wImg(D.best)}<div class="mask"><span class="wr-l">${esc(D.best.name)}</span></div><div class="mask"><span class="wr-s">${esc(D.best.rarity||tierName[D.best.tier])}</span></div>`);
  if(D.val&&D.val.id!==D.best?.id||D.val&&D.best?.tier==='c')sl('#e9a800',`<div class="mask"><span class="wr-k">Your most valuable card</span></div>${wImg(D.val)}<div class="mask"><span class="wr-l">${esc(D.val.name)}</span></div><div class="mask"><span class="wr-s">${showGBP()?'Worth about '+fmtGBP(PRICES[D.val.id].g):'🪙'.repeat(coinsOf(PRICES[D.val.id].g))}</span></div>`);
  sl('#00a3a3',`<div class="mask"><span class="wr-k">Your top regions</span></div><div class="wr-reg">${D.R.slice(0,4).map((r,i)=>`<div style="--p:${r.h/r.t};--i:${i}"><b>${r.n}</b><span><i></i></span><small>${r.h} of ${r.t}</small></div>`).join('')}</div>`);
  if(D.wins||D.ach)sl('#ff5fa8',`<div class="mask"><span class="wr-k">Trainer stats</span></div><div class="wr-st">${D.wins?`<div><b data-count="${D.wins}">0</b><small>battles won</small></div>`:''}${D.ach?`<div><b data-count="${D.ach}">0</b><small>special trophies</small></div>`:''}</div>`);
  sl('#ff4656',`<div class="mask"><span class="wr-k">You reached</span></div><div class="mask"><span class="wr-xl">Level ${D.lv}</span></div><div class="mask"><span class="wr-l">${esc(rankOf(D.lv))}</span></div><div class="mask"><span class="wr-s">${D.allTime?'Keep collecting!':`Here's to ${D.y+1}! 🎉`}</span></div><button class="wr-again">Watch again</button>`);
  const ov=document.createElement('div');ov.className='wr';ov.innerHTML=`<div class="wr-prog">${S.map(()=>'<i></i>').join('')}</div><button class="wr-x" aria-label="Close">×</button><div class="wr-stage"></div>`;document.body.appendChild(ov);
  const st=ov.querySelector('.wr-stage');let i=-1;
  const show=async(k,x,y)=>{if(k<0||k>=S.length)return;i=k;const s=document.createElement('div');s.className='wr-slide';s.style.setProperty('--bg',S[k].bg);s.innerHTML=`<div class="wr-rays"></div><div class="wr-in">${S[k].h}</div>`;
    s.style.clipPath=RM?'none':`circle(0% at ${x}px ${y}px)`;st.appendChild(s);void s.offsetWidth;s.style.transition=RM?'none':'clip-path 700ms var(--sp-lift)';s.style.clipPath=`circle(150% at ${x}px ${y}px)`;
    ov.querySelectorAll('.wr-prog i').forEach((p,j)=>p.classList.toggle('on',j<=k));riseIn(s.querySelector('.wr-in'));sfx?.(k===S.length-1?'level':'pop');
    s.querySelectorAll('[data-count]').forEach(el=>countUp(el,+el.dataset.count,v=>String(Math.round(v))));
    await wait(RM?0:720);[...st.children].slice(0,-1).forEach(c=>c.remove())};
  ov.addEventListener('click',e=>{if(e.target.closest('.wr-x')){ov.classList.add('off');setTimeout(()=>ov.remove(),RM?0:260);return}
    if(e.target.closest('.wr-again')){show(0,e.clientX,e.clientY);return}
    const back=e.clientX<innerWidth*.28;show(back?i-1:i+1,e.clientX,e.clientY)});
  show(0,innerWidth/2,innerHeight/2)}

/* doors on the Trainer page for the new pages */
if(typeof renderTrainer==='function'){const _rtW=renderTrainer;renderTrainer=function(){_rtW();const g=$('#trainerBody .play-grid');if(!g||g.querySelector('.pc-treasure'))return;
  const y=new Date().getFullYear();
  g.insertAdjacentHTML('afterbegin',`<button class="pcard pc-treasure" data-fn="openTreasures"><b>My treasures</b><span>My most valuable cards</span></button><button class="pcard pc-deck" data-fn="openDecks"><b>Deck builder</b><span>Build a deck and learn to play</span></button>`);
  g.insertAdjacentHTML('beforeend',`<button class="pcard pc-packpick" data-fn="openPackPick"><b>Which pack?</b><span>The best set to buy next</span></button><button class="pcard pc-newsets" data-fn="openNewSets"><b>New sets</b><span>What's coming out</span></button><button class="pcard pc-wrapped" data-fn="openWrapped"><b>My ${y} story</b><span>My year in Pokémon</span></button>`)}}
if(typeof cur!=='undefined'&&cur===4&&typeof renderTrainer==='function')renderTrainer();
