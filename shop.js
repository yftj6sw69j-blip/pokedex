/* shop.js: help spending pocket money well, and sharing what he wants.
   1 Which pack should I buy? Recent sets ranked by how many Pokémon he doesn't have yet.
   2 New sets: countdown to the next set, plus the best cards in the newest ones.
   3 Share my wish list: a link and QR code for relatives (opens wish.html).
   Motion (MeFit): set rows rise in behind masks, the score bars grow on GLIDE, the countdown digits
   roll on SNAP. Nothing fades. */

const SETDEX_KEY='pokedex.setdex.v1',SETS_KEY='pokedex.sets.v1';
// English sets announced but not out yet (the card database only lists sets once they're out).
// Source: Pokémon's announcement of 19 Nov 2026, via pikawiz.com and billsarchive.com. Add new ones here.
const UPCOMING=[{name:'Mega Evolution: Flowing Fists',date:'2027-02-06',pre:'2027-01-23',stars:[['Mega Lucario',448],['Mega Garchomp',445],['Mega Absol',359]]}];
async function recentSets(){try{const c=JSON.parse(localStorage.getItem(SETS_KEY)||'null');if(c&&Date.now()-c.t<864e5)return c.L}catch(e){}
  const j=await tcgTry(`https://api.pokemontcg.io/v2/sets?orderBy=-releaseDate&pageSize=30`,4);if(!j)return null;
  const L=(j.data||[]).filter(s=>s.printedTotal>=60&&!/promo|trainer kit|energies|mcdonald|trick or trade/i.test(s.name)).map(s=>({id:s.id,name:s.name,series:s.series,date:(s.releaseDate||'').replace(/\//g,'-'),logo:s.images?.logo||'',sym:s.images?.symbol||'',total:s.printedTotal}));
  try{localStorage.setItem(SETS_KEY,JSON.stringify({t:Date.now(),L}))}catch(e){}return L}
async function setDex(id){let C={};try{C=JSON.parse(localStorage.getItem(SETDEX_KEY)||'{}')}catch(e){}if(C[id]&&Date.now()-C[id].t<6048e5)return C[id].L;
  const L=[];for(let page=1;page<=3;page++){const j=await tcgTry(`${TCG}?q=${encodeURIComponent(`set.id:${id} supertype:pokemon`)}&pageSize=250&page=${page}&select=id,nationalPokedexNumbers,rarity`,4);if(!j)return null;
    (j.data||[]).forEach(c=>{const no=(c.nationalPokedexNumbers||[])[0];if(no)L.push([no,/^(common|uncommon)$/i.test(c.rarity||'')?1:0,c.id])});if((j.data||[]).length<250)break}
  C[id]={t:Date.now(),L};try{localStorage.setItem(SETDEX_KEY,JSON.stringify(C))}catch(e){}return L}
function packScore(s,L){const nos=[...new Set(L.map(x=>x[0]))],miss=nos.filter(n=>!has(n)),pool=L.filter(x=>x[1]),f=pool.length?pool.filter(x=>!has(x[0])).length/pool.length:0;
  const mine=L.filter(x=>ownsId(x[2])).length;return {s,nos:nos.length,miss,chance:Math.round((1-Math.pow(1-f,5))*100),mine}}

/* ================= 1 · Which pack should I buy? ================= */
function openPackPick(){openSheet('Which pack should I buy?',async body=>{
  body.innerHTML=`<p class="sub">The sets in the shops now, ranked by how many Pokémon you don't have yet. The higher the score, the more likely a pack gives you someone new.</p><div id="ppOut"><p class="hint vt-load">Looking through the newest sets…</p></div>`;
  const out=body.querySelector('#ppOut'),S=await recentSets();if(!out.isConnected)return;if(!S){out.innerHTML='<p class="hint">Couldn\'t reach the card library. Check you\'re online and try again.</p>';return}
  const R=[];for(const s of S.slice(0,10)){const L=await setDex(s.id);if(!out.isConnected)return;if(L&&L.length){R.push(packScore(s,L));R.sort((a,b)=>b.chance-a.chance||b.miss.length-a.miss.length);draw()}}
  if(!R.length)out.innerHTML='<p class="hint">Couldn\'t load the sets right now. Try again in a moment.</p>';
  function draw(){out.innerHTML=`${R.map((r,i)=>`<div class="pp-row ${i===0?'best':''}">${i===0?'<span class="pp-best">⭐ Best pick</span>':''}<div class="pp-h">${r.s.logo?`<img src="${esc(r.s.logo)}" alt="" onerror="this.remove()">`:''}<span><b>${esc(r.s.name)}</b><small>${esc(r.s.series||'')} · out ${new Date(r.s.date).toLocaleDateString('en-GB',{month:'short',year:'numeric'})}</small></span></div>
      <div class="pp-bar"><i style="--p:${r.chance/100}"></i></div><div class="pp-st"><span><b>${r.chance}%</b> chance of a new Pokémon in a pack</span><span><b>${r.miss.length}</b> of ${r.nos} Pokémon you need${r.mine?` · you have ${r.mine} cards`:''}</span></div>
      ${r.miss.length?`<div class="pp-miss">${r.miss.slice(0,12).map(n=>`<img src="${ART(n)}" alt="${esc(byNo(n)?.name||'')}" title="${esc(byNo(n)?.name||'')}" loading="lazy">`).join('')}${r.miss.length>12?`<span>+${r.miss.length-12}</span>`:''}</div>`:'<p class="hint">You have every Pokémon in this set!</p>'}</div>`).join('')}
    <p class="hint">The chance is a rough guess from the common and uncommon cards, which make up most of a pack.</p>`}})}

/* ================= 2 · New sets ================= */
const daysTo=d=>Math.ceil((new Date(d+'T00:00:00')-new Date(new Date().toDateString()))/864e5);
function openNewSets(){openSheet('New card sets',async body=>{const up=UPCOMING.filter(u=>daysTo(u.date)>0);
  body.innerHTML=`${up.length?`<div class="sec">Coming soon</div>${up.map(u=>{const d=daysTo(u.date);return `<div class="ns-up"><div class="ns-count"><b>${d}</b><small>day${d===1?'':'s'} to go</small></div><div class="ns-tx"><b>${esc(u.name)}</b><small>Out ${new Date(u.date).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}${u.pre&&daysTo(u.pre)>0?` · try it early at a shop's Prerelease from ${new Date(u.pre).toLocaleDateString('en-GB',{day:'numeric',month:'long'})}`:''}</small>
      <div class="ns-stars">${u.stars.map(([n,no])=>`<span><img src="${ART(no)}" alt="">${esc(n)}</span>`).join('')}</div></div></div>`}).join('')}`:''}
    <div class="sec">Just out</div><div id="nsOut"><p class="hint vt-load">Finding the newest sets…</p></div>`;
  const out=body.querySelector('#nsOut'),S=await recentSets();if(!out.isConnected)return;if(!S){out.innerHTML='<p class="hint">Couldn\'t reach the card library. Try again in a moment.</p>';return}
  const now=S.filter(s=>daysTo(s.date)<=0).slice(0,3);
  out.innerHTML=now.map(s=>`<div class="ns-set" data-set="${esc(s.id)}"><div class="pp-h">${s.logo?`<img src="${esc(s.logo)}" alt="" onerror="this.remove()">`:''}<span><b>${esc(s.name)}</b><small>Out ${new Date(s.date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</small></span></div><div class="ns-chase"><p class="hint vt-load">Finding the best cards…</p></div></div>`).join('');
  for(const s of now){const j=await tcgTry(`${TCG}?q=${encodeURIComponent(`set.id:${s.id}`)}&orderBy=-cardmarket.prices.trendPrice&pageSize=4&select=id,name,rarity,images,cardmarket,tcgplayer`,3);const box=out.querySelector(`[data-set="${s.id}"] .ns-chase`);if(!box)return;
    box.innerHTML=j&&j.data?.length?`<small class="ns-lbl">Cards everyone wants</small><div class="ns-cards">${j.data.map(c=>`<button data-vbig="${esc(c.images?.large||c.images?.small||'')}"><img src="${esc(c.images?.small||'')}" alt="${esc(c.name)}" loading="lazy"><small>${esc(c.name)}</small>${gbpOf(c)!=null?`<em>${gbpOrCoins(gbpOf(c))}</em>`:''}</button>`).join('')}</div>`:''}
  body.addEventListener('click',e=>{const b=e.target.closest('[data-vbig]');if(b)vaultZoom(b.dataset.vbig)})})}

/* ================= 3 · Share my wish list ================= */
function wishLink(){const W=Object.keys(wish).map(Number).filter(n=>!has(n)).sort((a,b)=>a-b);const u=new URL('wish.html',document.baseURI);
  u.hash=`n=${encodeURIComponent((prof.name||'').trim())}&w=${W.join('.')}`;return {url:u.href,W}}
async function openWishShare(){const {url,W}=wishLink();if(!W.length){toast('Add some Pokémon to your wish list first');return}
  try{await loadLib('vendor/qrcode.js?v=1','qrcode')}catch(e){}
  openSheet('Share my wish list',body=>{let qr='';try{const q=qrcode(0,'L');q.addData(url);q.make();qr=q.createSvgTag({cellSize:5,margin:2,scalable:true})}catch(e){}
    body.innerHTML=`<p class="sub">Send this to family before birthdays and Christmas. They'll see each Pokémon, the real cards to look for, and roughly what they cost.</p>
      <div class="ws-prev">${W.slice(0,12).map(n=>`<img src="${ART(n)}" alt="${esc(byNo(n)?.name||'')}">`).join('')}${W.length>12?`<span>+${W.length-12}</span>`:''}</div>
      ${qr?`<div class="qr-card ws-qr"><div class="qr">${qr}</div><small>Scan with a phone camera</small></div>`:''}
      <div class="ws-btns"><button class="cta" id="wsShare">📤 Send the link</button><button class="ghost" id="wsOpen">👀 See what they'll see</button></div><p class="hint">Only your first name and wish list are in the link. Nothing else from your Pokédex is shared.</p>`;
    body.querySelector('#wsShare').onclick=async()=>{const t=`${prof.name?prof.name+"'s":'My'} Pokémon wish list`;
      if(navigator.share){try{await navigator.share({title:t,text:t,url});return}catch(e){if(e.name==='AbortError')return}}
      try{await navigator.clipboard.writeText(url);toast('Link copied! Paste it in a message')}catch(e){prompt('Copy this link',url)}};
    body.querySelector('#wsOpen').onclick=()=>window.open(url,'_blank')})}
const _owS=openWish;openWish=function(){_owS();setTimeout(()=>{const b=$('#sheet .sh-body');if(!b||b.querySelector('.ws-door')||!Object.keys(wish).some(n=>!has(+n)))return;
  b.insertAdjacentHTML('afterbegin','<button class="vr-door ws-door" data-fn="openWishShare"><span class="vr-di">🎁</span><span><b>Share my wish list</b><small>A link for birthdays and Christmas</small></span><span class="chev">›</span></button>')},80)};
