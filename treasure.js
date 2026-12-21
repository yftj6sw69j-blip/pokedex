/* treasure.js: finding and showing his most valuable cards.
   My treasures (top 10 podium), sort by value (Pokédex, albums, all my cards), Treasure found! moment,
   Is it worth anything? checker, Keep it safe list, Price risers and the Fair trade meter.
   Motion (MeFit): podium cards rise in behind masks, the treasure card bursts out of its centre on SNAP
   with rays turning on the --L clock, the trade meter needle swings on a spring. Nothing fades. */

const priceOf=id=>gOf(id);
function myValued(){const seen=new Set(),L=[];for(const n in own)own[n].forEach(c=>{if(seen.has(c.id))return;seen.add(c.id);const g=priceOf(c.id);if(g!=null)L.push({...c,no:+n,g})});return L.sort((a,b)=>b.g-a.g)}
const cardImg=(c,no)=>c.photo||c.img?`<img src="${c.photo||esc(c.img)}" alt="" loading="lazy">`:`<img class="partart" src="${ART(no||c.no)}" alt="">`;
const gbpOrCoins=g=>showGBP()?fmtGBP(g):'🪙'.repeat(coinsOf(g));

/* ================= My treasures ================= */
function openTreasures(){openSheet('My treasures',async body=>{
  body.innerHTML=`<div class="tz"><div class="tz-hero"><span class="tz-chest" aria-hidden="true"></span><div><b>My most valuable cards</b><small>Ranked by what collectors pay today</small></div></div><div id="tzBody"><p class="hint vt-load">Checking your cards' values…</p></div>
    <div class="sec">Treasure tools</div>
    <button class="vr-door" data-fn="openWorthCheck"><span class="vr-di">🔍</span><span><b>Is it worth anything?</b><small>Check any card, even one that isn't yours</small></span><span class="chev">›</span></button>
    <button class="vr-door" data-fn="openKeepSafe"><span class="vr-di">🛡️</span><span><b>Keep it safe</b><small>Which cards need a sleeve or a top-loader</small></span><span class="chev">›</span></button>
    <button class="vr-door" data-fn="openRisers"><span class="vr-di">📈</span><span><b>Price risers</b><small>Your cards going up or down in value</small></span><span class="chev">›</span></button>
    <button class="vr-door" data-fn="openFairTrade"><span class="vr-di">⚖️</span><span><b>Fair trade meter</b><small>Is a swap fair? Weigh both sides</small></span><span class="chev">›</span></button></div>`;
  const out=body.querySelector('#tzBody');await waitPrices(ownedIds());if(!out.isConnected)return;const L=myValued().slice(0,10);
  if(!L.length){out.innerHTML='<p class="hint">No values yet. Add some cards with pictures, and check you\'re online.</p>';return}
  const P=[L[1],L[0],L[2]].filter(Boolean),cls=L.length>1?['p2','p1','p3']:['p1'];
  out.innerHTML=`<div class="vt-pod tz-pod">${P.map((c,k)=>`<button class="vt-pc ${cls[k]} opencard" data-no="${c.no}"><span class="vt-crown">${cls[k]==='p1'?'👑':cls[k]==='p2'?'🥈':'🥉'}</span><span class="vt-img">${cardImg(c)}</span><b>${esc(c.name)}</b><small>${gbpOrCoins(c.g)}</small><i class="vt-step">${cls[k].slice(1)}</i></button>`).join('')}</div>
    ${L.length>3?`<div class="vt-list">${L.slice(3).map((c,i)=>`<button class="vt-row opencard" data-no="${c.no}"><span class="vt-rank">${i+4}</span><span class="vt-th">${cardImg(c)}</span><span class="vt-tx"><b>${esc(c.name)}</b><small>${esc(c.set||'')}${c.number?' · '+esc(c.number):''}</small>${valueHTML(c.rarity,c.id,c.g)}</span></button>`).join('')}</div>`:''}
    <p class="hint">Values are rough guides for perfect copies. Bent or scratched cards are worth less, so keep your treasures safe!</p>`;
  riseIn(out)})}

/* ================= sort by value ================= */
(function(){const sel=$('#sort');if(sel&&!sel.querySelector('[value=val]'))sel.insertAdjacentHTML('beforeend','<option value="val">£ Most valuable</option>');
  sel?.addEventListener('change',()=>{if(sortBy==='val')waitPrices(ownedIds()).then(()=>{if(sortBy==='val')regrid()})})})();
const bestVal=no=>(own[no]||[]).reduce((m,c)=>{const g=priceOf(c.id);return g!=null&&g>m?g:m},-1);
const _lfV=listFor;listFor=function(){const L=_lfV();if(sortBy!=='val')return L;return L.sort((a,b)=>bestVal(b.no)-bestVal(a.no)||a.no-b.no)};
const _thV=tileHTML;tileHTML=function(p){const h=_thV(p);if(sortBy!=='val')return h;const g=bestVal(p.no);if(g<0)return h;
  return h.replace(/<\/button>$/,`<span class="tz-tag">${gbpOrCoins(g)}</span></button>`)};
// albums: a "£ first" switch on the grid view
let albumByVal=false;
const _agV=albumGrid;albumGrid=function(a){if(!albumByVal)return _agV(a);
  if(a.isSet){const S=setSlots(a).filter(s=>s.hit).sort((x,y)=>(priceOf(y.hit.c.id)??-1)-(priceOf(x.hit.c.id)??-1));
    return `<div class="grid">${S.map(s=>`<button class="tile set-own opencard ${s.hit.c.tier==='u'?'foil':''}" data-no="${s.hit.no}"><img class="cardfill" src="${esc(s.hit.c.img)}" alt="${esc(s.hit.c.name)}" loading="lazy">${priceOf(s.hit.c.id)!=null?`<span class="tz-tag">${gbpOrCoins(priceOf(s.hit.c.id))}</span>`:''}</button>`).join('')}</div>${S.length?'':'<p class="hint">No cards from this set yet.</p>'}`}
  const L=a.all.filter(p=>has(p.no)).sort((x,y)=>bestVal(y.no)-bestVal(x.no)),old=sortBy;sortBy='val';const h=`<div class="grid">${L.map(tileHTML).join('')}</div>`;sortBy=old;return h+(L.length?'':'<p class="hint">No cards in this album yet.</p>')};
const _oaV=openAlbum;openAlbum=function(id){albumByVal=false;_oaV(id);setTimeout(()=>{const b=$('#sheet .sh-body'),sg=b&&b.querySelector('.seg');if(!sg||b.querySelector('.tz-sortal'))return;
  sg.insertAdjacentHTML('afterend','<button class="tz-sortal" aria-pressed="false">£ Most valuable first</button>');const t=b.querySelector('.tz-sortal'),ab=b.querySelector('.al-body');
  t.addEventListener('click',async()=>{albumByVal=!albumByVal;t.setAttribute('aria-pressed',albumByVal);if(albumByVal){t.textContent='Checking values…';await waitPrices(ownedIds());t.textContent='£ Most valuable first'}
    if(albumView!=='grid'){b.querySelector('.seg button[data-v=grid]')?.click();return}ab.innerHTML=albumGrid(findAlbum(id))})},60)};
// all my cards: newest or most valuable
const _omcV=openMyCards;openMyCards=function(){openSheet('All my cards',body=>{const draw=async byVal=>{let L=allCards();if(byVal){await waitPrices(ownedIds());L=L.sort((a,b)=>(priceOf(b.id)??-1)-(priceOf(a.id)??-1))}
    body.innerHTML=L.length?`<div class="tz-sw"><button data-s="new" aria-pressed="${!byVal}">Newest</button><button data-s="val" aria-pressed="${byVal}">£ Most valuable</button></div><p class="sub">${L.length} cards. Tap one to see it.</p>${cardThumbs(L)}`:'<p class="hint">No cards yet. Tap Add to put in your first one.</p>';
    if(byVal)body.querySelectorAll('.cthumb').forEach((el,i)=>{const g=priceOf(L[i].id);if(g!=null)el.insertAdjacentHTML('beforeend',`<em class="tz-tag">${gbpOrCoins(g)}</em>`)});
    body.querySelectorAll('.tz-sw button').forEach(b=>b.onclick=()=>draw(b.dataset.s==='val'))};draw(false)})};

/* ================= Treasure found! ================= */
const _xpT=xpOf;xpOf=function(A){return _xpT(A)+Object.values(prof.tre||{}).reduce((s,v)=>s+v,0)};
async function treasureCheck(card){if(!card||!card.id||/^manual-/.test(card.id)||(prof.tre||{})[card.id]!==undefined)return;
  await wait(2600);await waitPrices([card.id]);const g=priceOf(card.id);if(g==null||g<5)return;
  for(let i=0;i<40&&(busy||catching||(typeof celebBusy!=='undefined'&&celebBusy));i++)await wait(400);
  const xp=g>=20?250:100,lb=lvOf(xpOf(albums()));prof.tre={...(prof.tre||{}),[card.id]:xp};save2();
  const ov=document.createElement('div');ov.className='tz-found'+(g>=20?' mega':'');
  ov.innerHTML=`<div class="tz-rays"></div><div class="tz-card">${card.imgL||card.img?`<img src="${esc(card.imgL||card.img)}" alt="">`:`<img class="partart" src="${ART(card.no)}" alt="">`}</div>
    <div class="tz-words"><div class="mask"><span class="tz-tagl">${g>=20?'MEGA TREASURE!':'TREASURE FOUND!'}</span></div><div class="mask"><span class="tz-big">${esc(card.name)}</span></div>
    <div class="mask"><span class="tz-small">${showGBP()?'Worth about '+fmtGBP(g):'Worth '+'🪙'.repeat(coinsOf(g))} · +${xp} XP</span></div><div class="mask"><span class="tz-tip">Put it in a sleeve to keep it safe!</span></div></div><span class="tz-close">Tap to close</span>`;
  document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('on');riseIn(ov.querySelector('.tz-words'));if(typeof sfx==='function')sfx('bingo');navigator.vibrate?.([30,60,30]);fxPop(ov,innerWidth/2,innerHeight*.42,g>=20?['#ffe27a','#ff4656','#ffffff','#b07cff']:['#ffe27a','#ffffff','#ffb300'],g>=20?90:54);
  ov.addEventListener('click',async()=>{ov.classList.add('off');await wait(RM?0:260);ov.remove();renderHome();if(typeof celebrateAfter==='function')celebrateAfter(lb,lvOf(xpOf(albums())))},{once:true})}
const _acTz=afterCatch;afterCatch=async function(p,card,lb,la){const r=await _acTz(p,card,lb,la);treasureCheck(card);return r};

/* ================= Is it worth anything? ================= */
const CHK_SEL='id,name,number,rarity,set,images,cardmarket,tcgplayer,nationalPokedexNumbers,supertype';
async function worthSearch(q){q=q.trim();const pq=parseQuery(q);let query;
  if(pq.kind==='num')query=`number:"${pq.num}" set.printedTotal:${pq.tot}`;
  else if(pq.kind==='dex')query=`nationalPokedexNumbers:${pq.no}`;
  else{const t=(typeof vaultTerm==='function'?vaultTerm(q):q).replace(/["*:]/g,'');if(t.length<2)return [];query=`name:"${t}*"`}
  const j=await tcgTry(`${TCG}?q=${encodeURIComponent(query)}&orderBy=-set.releaseDate&pageSize=40&select=${CHK_SEL}`,4);if(!j)return null;
  return (j.data||[]).map(c=>({c,g:gbpOf(c)}))}
function worthRow({c,g}){const no=(c.nationalPokedexNumbers||[])[0],mine=ownsId(c.id),dex=no&&has(no);
  const tag=mine?'<em class="vt-mine">★ You have this exact card</em>':dex?`<em class="vt-dex">You have a ${esc(byNo(no)?.name||c.name)} card</em>`:no?'<em class="tz-need">NEW for your Pokédex!</em>':'';
  return `<div class="vt-row"><button class="vt-th" data-vbig="${esc(c.images?.large||c.images?.small||'')}"><img src="${esc(c.images?.small||'')}" alt="" loading="lazy"></button><span class="vt-tx"><b>${esc(c.name)}</b><small>${esc(c.set?.name||'')} · ${esc(c.number)}/${esc(c.set?.printedTotal||'')}</small>${valueHTML(c.rarity,c.id,g)}${tag}</span></div>`}
function openWorthCheck(prefill){openSheet('Is it worth anything?',body=>{
  body.innerHTML=`<p class="sub">Check any card, even a friend's or one in a shop. Nothing gets added to your Pokédex.</p>
    ${navigator.mediaDevices?.getUserMedia?'<button class="scanbtn" id="wcScan">📷 Scan the card</button><div class="or"><span>or type it</span></div>':''}
    <form class="vt-q" id="wcForm"><input id="wcQ" class="search" placeholder="025/198 or Pikachu" autocomplete="off" enterkeyhint="search" value="${esc(typeof prefill==='string'?prefill:'')}"><button class="go" type="submit">Check</button></form><div id="wcOut"></div>`;
  const out=body.querySelector('#wcOut'),inp=body.querySelector('#wcQ');
  const run=async q=>{if(!q.trim())return;out.innerHTML='<div class="loading"><span class="ball"></span></div>';const R=await worthSearch(q);if(!out.isConnected)return;
    out.innerHTML=R===null?'<p class="hint">Couldn\'t reach the card library. Check you\'re online and try again.</p>':!R.length?'<p class="hint">No cards found. Check the number in the bottom corner, or the spelling.</p>':
      `<div class="sec">${R.length===1?'Here it is':'Which one is it?'}</div><div class="vt-list">${R.map(worthRow).join('')}</div><p class="hint">Prices are rough guides for perfect copies.</p>`;riseIn(out)};
  body.addEventListener('click',e=>{const b=e.target.closest('[data-vbig]');if(b)vaultZoom(b.dataset.vbig)});
  body.querySelector('#wcForm').addEventListener('submit',e=>{e.preventDefault();inp.blur();run(inp.value)});
  body.querySelector('#wcScan')?.addEventListener('click',()=>{scanMode='check';scanCheckCb=hit=>{inp.value=hit;run(hit)};openScanner()});
  if(inp.value)run(inp.value)})}

/* ================= Keep it safe ================= */
function openKeepSafe(){openSheet('Keep it safe',async body=>{body.innerHTML='<p class="hint vt-load">Checking your cards\' values…</p>';await waitPrices(ownedIds());if(!body.isConnected)return;
  const L=myValued().filter(c=>c.g>=3),safe=prof.safe||{};
  const row=c=>`<label class="tz-safe ${safe[c.id]?'done':''}"><input type="checkbox" data-safe="${esc(c.id)}" ${safe[c.id]?'checked':''}><span class="tz-sth">${cardImg(c)}</span><span class="tz-stx"><b>${esc(c.name)}</b><small>${c.g>=20?'🛡️ Sleeve + top-loader, keep in a box':'🧤 Put it in a sleeve'} · ${gbpOrCoins(c.g)}</small></span><span class="tz-tick" aria-hidden="true">✓</span></label>`;
  const big=L.filter(c=>c.g>=20),mid=L.filter(c=>c.g<20),done=L.filter(c=>safe[c.id]).length;
  body.innerHTML=`<div class="tz-shield"><b>${done} of ${L.length}</b><span>treasures kept safe</span><i style="--p:${L.length?done/L.length:0}"></i></div>
    ${L.length?`${big.length?`<div class="sec">Super valuable: top-loader</div>${big.map(row).join('')}`:''}${mid.length?`<div class="sec">Valuable: sleeve it</div>${mid.map(row).join('')}`:''}`:'<p class="hint">None of your cards need special care yet. When you get one worth more than about £3, it will show up here.</p>'}
    <div class="sec">How to keep cards safe</div><ul class="tz-tips"><li><b>Sleeve</b>: a thin clear plastic pocket. Slide the card in top first.</li><li><b>Top-loader</b>: a stiff clear case. Sleeve the card first, then slide it in.</li><li>Hold cards by the edges, with dry hands.</li><li>Keep them out of the sun and away from drinks.</li><li>Tick a card once it's safe.</li></ul>`;
  body.addEventListener('change',e=>{const i=e.target.closest('[data-safe]');if(!i)return;prof.safe={...(prof.safe||{})};if(i.checked)prof.safe[i.dataset.safe]=1;else delete prof.safe[i.dataset.safe];save2();
    i.closest('.tz-safe').classList.toggle('done',i.checked);if(i.checked){sfx?.('pop');navigator.vibrate?.(20)}const d=Object.keys(prof.safe).filter(id=>L.some(c=>c.id===id)).length;
    const sh=body.querySelector('.tz-shield');sh.querySelector('b').textContent=`${d} of ${L.length}`;sh.querySelector('i').style.setProperty('--p',L.length?d/L.length:0);if(d===L.length&&i.checked)toast('All your treasures are safe! 🛡️')})})}

/* ================= Price risers ================= */
const RISE_KEY='pokedex.risers.v1';
async function riserData(){let C={};try{C=JSON.parse(localStorage.getItem(RISE_KEY)||'{}')}catch(e){}
  const ids=[...new Set(ownedIds())].filter(id=>!/^manual-|^t\d|^x\d/.test(id)&&!(C[id]&&Date.now()-C[id].t<864e5));
  for(let i=0;i<ids.length;i+=20){const part=ids.slice(i,i+20),j=await tcgTry(`${TCG}?q=${encodeURIComponent(part.map(id=>`id:"${id}"`).join(' OR '))}&pageSize=50&select=id,cardmarket`,3);if(!j)break;
    part.forEach(id=>C[id]={t:Date.now()});(j.data||[]).forEach(c=>{const p=c.cardmarket?.prices||{};C[c.id]={t:Date.now(),now:p.trendPrice||p.avg7||null,a7:p.avg7||null,a30:p.avg30||null}})}
  try{localStorage.setItem(RISE_KEY,JSON.stringify(C))}catch(e){}return C}
function openRisers(){openSheet('Price risers',async body=>{body.innerHTML='<p class="hint vt-load">Checking this month\'s prices…</p>';const C=await riserData();if(!body.isConnected)return;
  const L=[];const seen=new Set();for(const n in own)own[n].forEach(c=>{if(seen.has(c.id))return;seen.add(c.id);const x=C[c.id];if(!x||!x.now||!x.a30||x.now*EUR_GBP<.5)return;L.push({...c,no:+n,ch:(x.now-x.a30)/x.a30,g:x.now*EUR_GBP})});
  const up=L.filter(c=>c.ch>=.08).sort((a,b)=>b.ch-a.ch),down=L.filter(c=>c.ch<=-.08).sort((a,b)=>a.ch-b.ch);
  const row=c=>`<button class="vt-row opencard" data-no="${c.no}"><span class="vt-th">${cardImg(c)}</span><span class="vt-tx"><b>${esc(c.name)}</b><small>${esc(c.set||'')}</small><span class="tz-ch ${c.ch>0?'up':'down'}">${c.ch>0?'▲':'▼'} ${Math.round(Math.abs(c.ch)*100)}%${showGBP()?' · now about '+fmtGBP(Math.round(c.g*100)/100):''}</span></span></button>`;
  body.innerHTML=`<p class="sub">How your cards' prices changed compared with the last month.</p>
    <div class="sec">Going up 📈</div>${up.length?`<div class="vt-list">${up.slice(0,15).map(row).join('')}</div>`:'<p class="hint">None of your cards jumped up this month.</p>'}
    <div class="sec">Going down 📉</div>${down.length?`<div class="vt-list">${down.slice(0,10).map(row).join('')}</div>`:'<p class="hint">None of your cards dropped this month.</p>'}
    <p class="hint">Card prices go up and down all the time, like the weather. Only cards worth more than 50p are shown.</p>`;riseIn(body)})}

/* ================= Fair trade meter ================= */
let FT={give:[],get:[]};
function openFairTrade(){FT={give:[],get:[]};openSheet('Fair trade meter',body=>{
  body.innerHTML=`<p class="sub">Put the cards you'd give on one side and the cards you'd get on the other.</p>
    <div class="ft-meter"><div class="ft-arc"><i class="ft-needle"></i></div><b class="ft-say">Add some cards</b><small class="ft-sub"></small></div>
    <div class="ft-sides"><div class="ft-side"><div class="sec">I give</div><div class="ft-list" id="ftGive"></div><button class="ghost" id="ftAddGive">+ One of my cards</button></div>
    <div class="ft-side"><div class="sec">I get</div><div class="ft-list" id="ftGet"></div><button class="ghost" id="ftAddGet">+ My friend's card</button></div></div><div id="ftPick"></div>
    <p class="hint">Prices are guides. A fair swap is one you're both happy with, so a favourite card can be worth more to you!</p>`;
  const pick=body.querySelector('#ftPick');
  const draw=()=>{const sum=L=>L.reduce((s,c)=>s+(c.g||0),0),a=sum(FT.give),b=sum(FT.get);
    const li=(L,side)=>L.map((c,i)=>`<div class="ft-c"><span class="ft-th">${c.img?`<img src="${esc(c.img)}" alt="">`:`<img class="partart" src="${ART(c.no)}" alt="">`}</span><span><b>${esc(c.name)}</b><small>${c.g==null?'no price':gbpOrCoins(c.g)}</small></span><button class="ft-x" data-rm="${side}:${i}" aria-label="Remove">×</button></div>`).join('')||'<p class="hint">Nothing yet</p>';
    body.querySelector('#ftGive').innerHTML=li(FT.give,'give');body.querySelector('#ftGet').innerHTML=li(FT.get,'get');
    const say=body.querySelector('.ft-say'),sub=body.querySelector('.ft-sub'),nd=body.querySelector('.ft-needle');let ang=0;
    if(!FT.give.length||!FT.get.length){say.textContent='Add cards to both sides';sub.textContent=''}
    else{const d=(b-a)/Math.max(a,b,.5);ang=Math.max(-70,Math.min(70,d*90));
      if(Math.abs(d)<=.25){say.textContent='Fair swap! 🤝';say.className='ft-say ok'}else if(d>0){say.textContent='Great for you!';say.className='ft-say good';}else{say.textContent='You\'d give a lot more';say.className='ft-say bad'}
      sub.textContent=showGBP()?`You give about ${fmtGBP(Math.round(a*100)/100)} · you get about ${fmtGBP(Math.round(b*100)/100)}`:d<-.25?'Maybe ask for one more card back.':d>.25?'Check your friend is happy too.':''}
    nd.style.setProperty('--a',ang+'deg')};
  body.addEventListener('click',async e=>{const rm=e.target.closest('[data-rm]');if(rm){const [s,i]=rm.dataset.rm.split(':');FT[s].splice(+i,1);draw();return}
    if(e.target.closest('#ftAddGive')){await waitPrices(ownedIds());const L=allCards();
      pick.innerHTML=`<div class="sec">Pick my card</div><div class="cgrid">${L.map((c,i)=>`<button class="cthumb" data-mine="${i}">${cardImg(c)}<span>${esc(c.name)}</span></button>`).join('')}</div>`;
      pick.onclick=ev=>{const b=ev.target.closest('[data-mine]');if(!b)return;const c=L[+b.dataset.mine];FT.give.push({name:c.name,img:c.photo||c.img,no:c.no,g:priceOf(c.id)});pick.innerHTML='';draw()};pick.scrollIntoView({behavior:RM?'auto':'smooth'});return}
    if(e.target.closest('#ftAddGet')){pick.innerHTML=`<div class="sec">Find my friend's card</div><form class="vt-q" id="ftF"><input class="search" id="ftQ" placeholder="025/198 or Pikachu" autocomplete="off" enterkeyhint="search"><button class="go">Find</button></form><div id="ftR"></div>`;
      const f=pick.querySelector('#ftF');pick.querySelector('#ftQ').focus();f.onsubmit=async ev=>{ev.preventDefault();const r=pick.querySelector('#ftR');r.innerHTML='<div class="loading"><span class="ball"></span></div>';const R=await worthSearch(pick.querySelector('#ftQ').value);
        r.innerHTML=!R?'<p class="hint">Couldn\'t search right now.</p>':!R.length?'<p class="hint">No cards found.</p>':`<div class="cgrid">${R.map((x,i)=>`<button class="cthumb" data-fr="${i}"><img src="${esc(x.c.images?.small||'')}" alt="" loading="lazy"><span>${esc(x.c.name)} · ${esc(x.c.set?.name||'')}</span></button>`).join('')}</div>`;
        pick.onclick=ev2=>{const b=ev2.target.closest('[data-fr]');if(!b)return;const x=R[+b.dataset.fr];FT.get.push({name:x.c.name,img:x.c.images?.small,no:(x.c.nationalPokedexNumbers||[])[0],g:x.g});pick.innerHTML='';draw()}};return}});
  draw()})}
// doors into the meter from trading
const _osFT=openSpares;openSpares=function(){_osFT();setTimeout(()=>{const b=$('#sheet .sh-body');if(b&&!b.querySelector('.ft-door'))b.insertAdjacentHTML('afterbegin','<button class="vr-door ft-door" data-fn="openFairTrade"><span class="vr-di">⚖️</span><span><b>Fair trade meter</b><small>Weigh up a swap with a friend</small></span><span class="chev">›</span></button>')},80)};

/* ================= worth page link ================= */
if(typeof openWorth==='function'){const _owT=openWorth;openWorth=function(){_owT();setTimeout(()=>{const b=$('#sheet .sh-body');if(b&&!b.querySelector('.tz-door'))b.insertAdjacentHTML('beforeend','<button class="vr-door tz-door" data-fn="openTreasures"><span class="vr-di">👑</span><span><b>My Treasure Top 10</b><small>See all your most valuable cards</small></span><span class="chev">›</span></button>')},120)}}
