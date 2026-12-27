/* artists.js: artist trails. Every Pokémon card is somebody's drawing, so every artist gets an album: the cards of theirs he
   has, the ones still to find, and a trail with a bronze, silver and gold badge along the way.
   WHERE THE NAMES COME FROM: artists.txt holds who drew every English Pokémon card (Pokémon TCG API, gaps filled from TCGdex).
     Line 1 is the names. Then one line per set: id|name|date|picture address|number prefix~first number~4 letters per card
     (2 for the artist, 2 for the Pokémon, base 62, 0000 = no such card). artist-trails/build-artists.py in the project files rebuilds it.
     Japanese and Chinese cards, and cards newer than the file, are looked up one at a time and remembered in AT_KEY.
   Trainer and Energy cards are not counted: this is about Pokémon.
   TRAIL: stops at 1, 3, 5, 10, 25, 50, 100, 200… and every card they drew. Badges at 5, 10 and 25, or all of them if they drew fewer.
   Badges give no XP by themselves, so nobody's level jumps the day this arrives. The two trophies and one Legend trophy do.
   MOTION (MeFit, no fades): paintings drop onto the wall from their nail, the ball rolls along the trail to where he is.
   BATTERY: nothing here loops, and only the pictures on screen are loaded.
   Loads after symbols.js. Names start at, classes at-. */

const AT_KEY='pokedex.artists.v1',AT_WEEK=6048e5,AT_AL='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ATD={ok:false,p:null,by:new Map(),card:new Map(),sets:new Map(),look:{}}; // by: artist → his cards, card: 'set-number' → card
try{ATD.look=JSON.parse(localStorage.getItem(AT_KEY)||'{}')||{}}catch(e){}
const atNum=s=>AT_AL.indexOf(s[0])*62+AT_AL.indexOf(s[1]);
function atLoad(){return ATD.p=ATD.p||fetch('artists.txt?v=1').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{const L=t.trim().split('\n'),N=L[0].split('|');
    N.forEach(n=>ATD.by.set(n,[]));
    L.slice(1).forEach((l,si)=>{const [id,name,date,pic,runs]=l.split('|'),S={id,name,date,pic,i:si};ATD.sets.set(id,S);
      runs.split(';').forEach(g=>{const [pre,lo,q]=g.split('~');for(let i=0;i*4<q.length;i++){const c=q.slice(i*4,i*4+4);if(c==='0000')continue;
        const x={k:id+'-'+pre.toLowerCase()+(+lo+i),num:pre+(+lo+i),s:S,a:N[atNum(c)],no:atNum(c.slice(2))};ATD.card.set(x.k,x);ATD.by.get(x.a).push(x)}})});
    ATD.ok=true}).catch(()=>{ATD.p=null})}
const atKeyOf=c=>cardSet(c.setId)+'-'+cardNum(c.number).toLowerCase();
const atWho=c=>ATD.card.get(atKeyOf(c))?.a||ATD.look[c.id]?.a||'';
// the picture of a card he doesn't have: p = Pokémon TCG API, s = Scrydex, nothing = no picture, anything else is a TCGdex folder (numbers padded to 3)
const atPic=(x,big)=>x.s.pic==='p'?`https://images.pokemontcg.io/${x.s.id}/${x.num}${big?'_hires':''}.png`:x.s.pic==='s'?`https://images.scrydex.com/pokemon/${x.s.id}-${x.num}/${big?'large':'small'}`:x.s.pic?`https://assets.tcgdex.net/en/${x.s.pic}/${/^\d+$/.test(x.num)?x.num.padStart(3,'0'):x.num}/${big?'high':'low'}.webp`:'';
const atPlain=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

/* ---------- his cards, by artist ---------- */
// artist → {all: how many they drew, L: one entry per different card he has, newest first}. A tag-team card is one card.
function atMine(){const M=new Map(),seen=new Set(),G=new Map();if(!ATD.ok)return M;
  for(const n in own)own[n].forEach((c,i)=>{const u=c.id+'~'+(c.copy||0);if(seen.has(u))return;seen.add(u);const a=atWho(c);if(!a)return;
    const k=ATD.card.has(atKeyOf(c))?atKeyOf(c):c.id,g=G.get(k);if(g){g.n++;return}
    const e={c,no:+n,i,n:1,k};G.set(k,e);if(!M.has(a))M.set(a,{a,all:(ATD.by.get(a)||[]).length,L:[]});const m=M.get(a);m.L.push(e);if(!ATD.card.has(k))m.all++});
  M.forEach(m=>m.L.sort((x,y)=>(y.c.date||'').localeCompare(x.c.date||'')));return M}
const atTop=M=>[...M.values()].sort((a,b)=>b.L.length-a.L.length||a.all-b.all||a.a.localeCompare(b.a));
const atOne=(a,M=atMine())=>M.get(a)||{a,all:(ATD.by.get(a)||[]).length,L:[]};
// cards the file doesn't know: Japanese, Chinese and brand-new ones. Up to 24 each time, asked again after a week if nobody knew
let atLooking=false;
async function atLookup(){if(atLooking||!ATD.ok||navigator.onLine===false)return false;const T=[...new Map(Object.values(own).flat().map(c=>[c.id,c])).values()].filter(c=>!ATD.card.has(atKeyOf(c))&&!ATD.look[c.id]?.a&&!(Date.now()-(ATD.look[c.id]?.t||0)<AT_WEEK)).slice(0,24);
  if(!T.length)return false;atLooking=true;let hit=false;
  const one=async c=>{const m=/^tdx-(en|ja|zh-tw)-(.+)$/.exec(c.id),url=m?`${TDX}${m[1]}/cards/${encodeURIComponent(m[2])}`:`${TCG}/${encodeURIComponent(c.id)}?select=id,artist`;
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),9000);try{const r=await fetch(url,{signal:ctl.signal});if(!r.ok&&r.status!==404)return;const j=r.ok?await r.json():{},a=(m?j.illustrator:j.data?.artist)||'';
      ATD.look[c.id]={t:Date.now(),a:atSame(a)};if(a)hit=true}catch(e){}finally{clearTimeout(to)}};
  const run=async()=>{while(T.length)await one(T.shift())};await Promise.all([run(),run(),run()]);atLooking=false;
  try{localStorage.setItem(AT_KEY,JSON.stringify(ATD.look))}catch(e){}return hit}
// the same person spelt with other capitals or spaces is still the same person
let atNames=null;function atSame(a){const q=s=>s.toLowerCase().replace(/[\s.]/g,'');atNames=atNames||new Map([...ATD.by.keys()].map(n=>[q(n),n]));return atNames.get(q(a))||a.trim()}

/* ---------- the trail ---------- */
const AT_MED=[[5,'bronze'],[10,'silver'],[25,'gold']];
// badge → how many cards it takes. Somebody who only drew 7 cards has bronze at 5 and gold at 7
function atMeds(all){const o={};AT_MED.forEach(([n,m])=>{if(n<all)o[m]=n});if(!o.gold)o.gold=all;return o}
const atTier=(have,all)=>{const m=atMeds(all);return !have?'none':have>=m.gold?'gold':m.silver&&have>=m.silver?'silver':m.bronze&&have>=m.bronze?'bronze':'none'};
function atStops(all){const L=[1,3,5,10,25,50];for(let n=100;n<all;n+=100)L.push(n);return [...L.filter(n=>n<all),all]}
function atNext(have,all){if(have>=all)return all===1?'You have their only card!':`You have all ${all} of their cards!`;const m=atMeds(all),k=['bronze','silver','gold'].find(k=>m[k]>have),n=k?m[k]:atStops(all).find(s=>s>have);
  return `${n-have} more for ${k?'the '+k+' badge':n===all?'every card they drew':n+' cards'}`}
// five stops: the last two he passed and the next three. The path winds, so the ball's place is measured along it (atRoll)
function atTrail(have,all){const S=atStops(all),m=atMeds(all);let from=Math.max(0,S.filter(s=>s<=have).length-2);from=Math.max(0,Math.min(from,S.length-5));const L=S.slice(from,from+5),n=L.length;
  const X=i=>n===1?170:34+i*272/(n-1),Y=i=>i%2?34:70,med=s=>['gold','silver','bronze'].find(k=>m[k]===s)||'';
  let d=`M${X(0)} ${Y(0)}`;for(let i=1;i<n;i++){const h=(X(i)-X(i-1))/2;d+=` C${X(i-1)+h} ${Y(i-1)} ${X(i)-h} ${Y(i)} ${X(i)} ${Y(i)}`}
  // how far along: whole stops, plus the share of the way to the next
  let q=0;if(have>=L[n-1])q=n-1;else if(have>=L[0]){const i=L.filter(s=>s<=have).length-1;q=i+(have-L[i])/(L[i+1]-L[i])}else q=-1;
  return `<div class="at-trail" data-q="${q}" role="img" aria-label="Trail: ${have} of ${all} cards. ${esc(atNext(have,all))}"><svg viewBox="0 0 340 112" aria-hidden="true"><path class="at-road" d="${d}"/><path class="at-done" d="${d}" pathLength="100"/>
    ${L.map((s,i)=>`<g class="at-stop ${s<=have?'on':''} ${med(s)}" transform="translate(${X(i)} ${Y(i)})"><circle r="${med(s)?15:10}"/>${med(s)?'<path d="M0-8.500 2.500-2.700 8.700-2.100 4 2 5.400 8.200 0 4.900-5.400 8.200-4 2-8.700-2.100-2.500-2.700z"/>':''}<text y="${i%2?-21:30}">${s===all&&all>1?'All '+s:s}</text></g>`).join('')}
    <g class="at-ball" ${q<0?'visibility="hidden"':''}><g><circle r="11" fill="#fff" stroke="#10131d" stroke-width="2.500"/><path d="M-11 0a11 11 0 0 1 22 0z" fill="#ff4656" stroke="#10131d" stroke-width="2.500"/><circle r="3.600" fill="#fff" stroke="#10131d" stroke-width="2.500"/></g></g></svg></div>`}
// one roll (none when the page is only drawn again): the ball turns exactly as far as the ground it covers (distance ÷ radius), and the road behind it lights up
async function atRoll(root,still){const t=root.querySelector('.at-trail');if(!t)return;const q=+t.dataset.q,road=t.querySelector('.at-road'),done=t.querySelector('.at-done'),ball=t.querySelector('.at-ball'),n=t.querySelectorAll('.at-stop').length;done.style.strokeDashoffset=100;if(q<0)return;
  const T=road.getTotalLength(),seg=n>1?T/(n-1):0,end=n>1?q*seg:0; // every bend is the same shape, so the stops are evenly spaced along the road
  const at=l=>{const p=n>1?road.getPointAtLength(l):{x:170,y:70};ball.setAttribute('transform',`translate(${p.x} ${p.y})`);ball.firstElementChild.setAttribute('transform',`rotate(${l/11*180/Math.PI})`);done.style.strokeDashoffset=100-(T?100*l/T:0)};
  if(still){at(end);return}at(0);if(!end)return;if(!RM)await wait(260);const ms=Math.min(1400,500+end*4);await play(ms,x=>{if(t.isConnected)at(end*HAND(x/ms))})}

/* ---------- paintings: the picture window of a real card, in a frame ---------- */
const atArt=(e,big)=>{const c=e.c;return c?(big&&c.imgL)||c.img||c.photo||ART(e.no):atPic(e,big)};
const atPaint=(e,big)=>`<span class="at-cv"><img src="${esc(atArt(e,big))}" data-no="${e.no}" alt="" loading="lazy" decoding="async"></span>`;
document.addEventListener('error',e=>{const im=e.target;if(im.tagName==='IMG'&&im.dataset.no&&im.closest?.('.at-cv,.at-k')&&!im.classList.contains('art')){im.classList.add('art');im.src=ART(+im.dataset.no)}},true);
const atSay=m=>`${m.L.length} of ${nmN(m.all)}`;
const atBest=m=>[...m.L].sort((a,b)=>'cru'.indexOf(b.c.tier)-'cru'.indexOf(a.c.tier))[0]||(ATD.by.get(m.a)||[]).at(-1);
function atFrame(m,i){const t=atTier(m.L.length,m.all),e=atBest(m);
  return `<button class="at-fr t-${t}" data-artist="${esc(m.a)}" style="--i:${Math.min(i,8)};--r:${[-.8,.7,.5,-.6][i%4]}deg" aria-label="${esc(m.a)}, you have ${atSay(m)} cards"><span class="at-pic">${atPaint(e)}</span><span class="at-pl"><b>${esc(m.a)}</b><small><b>${m.L.length}</b> of ${nmN(m.all)}</small></span>${t==='none'?'':`<span class="ab-md ${t}" aria-hidden="true"></span>`}</button>`}

/* ---------- Albums → Artists ---------- */
AB_CATS.push(['art','Artists','<path d="M4 20c3 0 5-1 5-3.500a2.500 2.500 0 0 0-5 0C4 18 3.500 19 2.500 19.500 3 20 3.500 20 4 20z"/><path d="M8.500 14.500 19 4a1.800 1.800 0 0 1 2.500 2.500L11 17"/>']);
try{if(localStorage.getItem(AB_KEY)==='art')abCat='art'}catch(e){}
AB_DRAW.art=()=>{if(!ATD.ok){atLoad().then(()=>{if(abCat==='art'&&ATD.ok)renderAlbums();else if(abCat==='art'&&$('#atWait'))$('#atWait').innerHTML='<p class="hint">I couldn’t open the artists just now. Check the internet and try again.</p><button class="ghost" data-atry>Try again</button>'});return '<div id="atWait"><div class="loading"><span class="ball"></span></div></div>'}
  const L=atTop(atMine());atLookup().then(h=>{if(h&&abCat==='art')renderAlbums()});
  if(!L.length)return `<button class="ab-empty" data-abadd><span class="ab-ghost"></span><b>Your first painting goes here</b><small>Add a card and the person who drew it gets an album.</small><span class="ab-go">Add a card</span></button>${atAllBtn()}`;
  const m=L[0],W=L.slice(1,13);
  return `<button class="at-hero" data-artist="${esc(m.a)}" aria-label="Your top artist: ${esc(m.a)}, you have ${atSay(m)} cards"><span class="at-spot" aria-hidden="true"></span><span class="at-pic">${atPaint(atBest(m),1)}</span><span class="at-ht"><small>Your top artist</small><b>${esc(m.a)}</b><span>You have <b>${m.L.length}</b> of ${nmN(m.all)} cards</span><em>${esc(atNext(m.L.length,m.all))}</em></span></button>
   <p class="at-sum">You have cards by <b>${L.length}</b> ${L.length===1?'artist':'different artists'}</p>
   ${W.length?`<div class="at-wall">${W.map((m,i)=>atFrame(m,i+1)).join('')}</div>`:''}${atAllBtn(L.length)}`};
const atAllBtn=()=>`<button class="album at-all" data-fn="openArtists"><div class="ic at-ic" aria-hidden="true">🎨</div><div class="tx"><div class="t1">Find an artist</div><div class="t2">All ${ATD.by.size} people and teams who draw the cards</div></div><span class="chev">›</span></button>`;
document.addEventListener('click',e=>{if(e.target.closest('[data-atry]'))renderAlbums()});

/* ---------- every artist ---------- */
let atQ='',atF='';
function openArtists(){atQ='';atF='';openSheet('Artists',async body=>{body.innerHTML='<div class="loading"><span class="ball"></span></div>';await atLoad();if(!body.isConnected)return;
  if(!ATD.ok){body.innerHTML='<p class="hint">I couldn’t open the artists just now. Check the internet and try again.</p>';return}
  const M=atMine();if(!atF)atF=M.size?'mine':'all';
  body.innerHTML=`<input class="search at-q" placeholder="Type an artist’s name" aria-label="Find an artist" autocomplete="off" value="${esc(atQ)}"><div class="ks-seg at-seg"><button data-atf="mine">I have (${M.size})</button><button data-atf="all">Everyone (${ATD.by.size})</button></div><div class="at-list"></div>`;
  const box=body.querySelector('.at-list');let shown=60;
  const draw=()=>{body.querySelectorAll('[data-atf]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.atf===atF));const q=atPlain(atQ);
    let L=atF==='mine'?atTop(M):[...ATD.by.keys()].map(a=>atOne(a,M)).concat([...M.values()].filter(m=>!ATD.by.has(m.a))).sort((a,b)=>b.all-a.all);if(q)L=L.filter(m=>atPlain(m.a).includes(q));
    box.innerHTML=L.length?L.slice(0,shown).map(m=>{const t=atTier(m.L.length,m.all);return `<button class="at-row" data-artist="${esc(m.a)}"><span class="at-pic sm">${atPaint(atBest(m))}</span><span class="at-rt"><b>${esc(m.a)}</b><small>${m.L.length?`You have ${atSay(m)}`:`Drew ${nmN(m.all)} card${m.all===1?'':'s'}`}</small></span>${t==='none'?'':`<span class="ab-md ${t}" role="img" aria-label="${t} badge"></span>`}<span class="chev" aria-hidden="true">›</span></button>`}).join('')+(L.length>shown?'<button class="ghost" data-atm>Show more</button>':''):`<p class="hint">${atF==='mine'&&q?'None of your cards are by them yet. Try “Everyone”.':'Nobody by that name. Check the bottom corner of the card, where it says “Illus.”'}</p>`};
  draw();let qt=0;body.querySelector('.at-q').oninput=e=>{atQ=e.target.value;shown=60;clearTimeout(qt);qt=setTimeout(draw,160)};
  body.onclick=e=>{const f=e.target.closest('[data-atf]');if(f){atF=f.dataset.atf;shown=60;sfx?.('tap');draw()}else if(e.target.closest('[data-atm]')){shown+=60;draw()}}})}

/* ---------- one artist ---------- */
let atTab='mine',atPick='sets',atShown=60;
document.addEventListener('click',e=>{const b=e.target.closest('[data-artist]');if(!b)return;e.stopPropagation();const a=b.dataset.artist;sfx?.('tap');
  if(typeof open!=='undefined'&&open){closeTile();setTimeout(()=>openArtist(a),380)}else openArtist(a)},true); // put the card down first
// three things worth knowing, all counted from the file
function atFacts(a){const L=ATD.by.get(a)||[];if(L.length<2)return '';const N={},D=L.filter(x=>!/promo/i.test(x.s.name)&&x.s.date).map(x=>x.s.date).sort();L.forEach(x=>{if(x.no)N[x.no]=(N[x.no]||0)+1});
  const [no,n]=Object.entries(N).sort((x,y)=>y[1]-x[1])[0]||[],y0=D[0]?.slice(0,4),sets=new Set(L.map(x=>x.s.id)).size;
  return `<div class="at-facts">${y0?`<span><b>${y0}</b><small>first card</small></span>`:''}<span><b>${sets}</b><small>different set${sets===1?'':'s'}</small></span>${n>1&&byNo(+no)?`<span class="mon"><img src="${ART(no)}" alt="" loading="lazy"><b>${n}</b><small>${esc(byNo(+no).name)} cards, their most drawn</small></span>`:''}</div>`}
const atTile=x=>`<button class="ks-k no at-k" data-atz="${esc(x.k)}" aria-label="${esc(byNo(x.no)?.name||'Card')}, ${esc(x.s.name)}, number ${esc(x.num)}, still to find"><span class="mv-im">${atPic(x)?`<img src="${esc(atPic(x))}" data-no="${x.no}" alt="" loading="lazy" decoding="async">`:`<img class="art" src="${ART(x.no)}" alt="" loading="lazy">`}</span><b>${esc(byNo(x.no)?.name||'')}</b><small>${esc(x.s.name)}</small></button>`;
function openArtist(a){atTab='mine';atPick='sets';atShown=60;let met=false;openSheet(a,async body=>{if(!ATD.ok){body.innerHTML='<div class="loading"><span class="ball"></span></div>';await atLoad();if(!body.isConnected)return;if(!ATD.ok){body.innerHTML='<p class="hint">I couldn’t open the artists just now. Check the internet and try again.</p>';return}}
  const m=atOne(a),have=m.L.length,t=atTier(have,m.all),got=new Set(m.L.map(e=>e.k)),need=(ATD.by.get(a)||[]).filter(x=>!got.has(x.k)),mySets=new Set(albums().set.map(s=>s.setId));
  if(!have)atTab='need';const inSets=need.filter(x=>mySets.has(x.s.id));if(!inSets.length&&atPick==='sets')atPick='new';
  body.innerHTML=`<div class="at-hd t-${t}"><span class="at-spot" aria-hidden="true"></span><span class="at-pic">${atPaint(atBest(m),1)}</span><div class="at-ct"><div class="mask"><span><b>${have}</b> of ${nmN(m.all)}</span></div>${t==='none'?'':`<span class="ab-md big ${t}" role="img" aria-label="${t} badge"></span>`}</div><p>${esc(atNext(have,m.all))}</p>${atTrail(have,m.all)}</div>${atFacts(a)}
   <div class="ks-seg at-seg"><button data-att="mine">I have (${have})</button><button data-att="need">To find (${nmN(need.length)})</button></div><div id="ksList" class="at-box"></div>`; // id ksList: symbols.js redraws this page when a card opened from it was changed
  const box=body.querySelector('.at-box'),draw=()=>{body.querySelectorAll('[data-att]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.att===atTab));
    if(atTab==='mine'){box.innerHTML=have?ksGrid(m.L,x=>ksCard(x)):'<p class="hint">None yet. Look for their name in the bottom corner of a card, next to “Illus.”</p>';return}
    if(!need.length){box.innerHTML='<p class="hint">Nothing left to find. You have every one!</p>';return}
    const L=atPick==='sets'?[...inSets]:[...need];L.sort((x,y)=>atPick==='old'?x.s.i-y.s.i:y.s.i-x.s.i); // the file lists sets oldest first
    box.innerHTML=`${need.length>9?`<div class="filters">${[...(inSets.length?[['sets',`In my sets (${nmN(inSets.length)})`]]:[]),['new','Newest'],['old','Oldest']].map(([k,l])=>`<button class="chip" data-atp="${k}" aria-pressed="${atPick===k}">${l}</button>`).join('')}</div>`:''}${ksGrid(L.slice(0,atShown),atTile)}${L.length>atShown?`<button class="ghost" data-atn>Show more</button>`:''}`};
  const wipe=()=>{if(!RM)box.animate([{clipPath:'inset(0 100% 0 0)',transform:'translateX(24px)'},{clipPath:'inset(0 0 0 0)',transform:'none'}],{duration:420,easing:'cubic-bezier(.2,0,0,1)'})};
  draw();atRoll(body,met);met=true;
  body.onclick=e=>{const q=s=>e.target.closest(s);let b;
    if(b=q('[data-att]')){if(atTab===b.dataset.att)return;atTab=b.dataset.att;sfx?.('tap');draw();wipe()}else if(b=q('[data-atp]')){atPick=b.dataset.atp;atShown=60;sfx?.('tap');draw();wipe()}else if(q('[data-atn]')){atShown+=60;draw()}
    else if(b=q('[data-ksi]'))ksPin(+b.dataset.no,+b.dataset.ksi);else if(b=q('[data-atz]')){const x=ATD.card.get(b.dataset.atz);if(x&&atPic(x))vaultZoom(atPic(x,1))}}})}

/* ---------- ways in: the back of any card he has, and the Trophy room ---------- */
const _bhAt=backHTML;backHTML=function(p){const h=_bhAt(p),o=(own[p.no]||[]).length&&topCard(p.no),a=o&&atWho(o);if(!a)return h;const m=atOne(a);
  const btn=`<button class="vr-door at-door" data-artist="${esc(a)}"><span class="vr-di" aria-hidden="true">🎨</span><span><b>Drawn by ${esc(a)}</b><small>You have ${m.L.length} of their ${nmN(m.all)} card${m.all===1?"":"s"}</small></span><span class="chev" aria-hidden="true">›</span></button>`;
  return h.includes('<div class="sp-row">')?h.replace('<div class="sp-row">',btn+'<div class="sp-row">'):h.includes('<label class="ghost act-photo">')?h.replace('<label class="ghost act-photo">',btn+'<label class="ghost act-photo">'):h+btn};
const atSum=()=>{if(achMemo.at)return achMemo.at;const M=atMine();let g=0;M.forEach(m=>{if(m.L.length>=10&&atTier(m.L.length,m.all)==='gold')g++});return achMemo.at={n:M.size,g}};
ACH.push(['art10','🎨','Art fan','Have cards by 10 different artists',()=>atSum().n>=10],['artg','🖼️','Super fan','Win a gold artist badge with 10 or more of their cards',()=>atSum().g>=1],
  ['art150','🏛️','Gallery owner','Have cards by 150 different artists',()=>atSum().n>=150,1000,()=>atSum().n,150]);

/* ---------- a new badge gets a medal, once ---------- */
const _clAt=celebLook;celebLook=function(it){if(it.kind!=='art')return _clAt(it);
  return {metal:it.t,enamel:'#1f6f8f',cols:[MD_METAL[it.t][1],'#5fd6ff','#ffffff','#ff8ad8'],k:'ARTIST BADGE',big:it.a,small:`${it.have} different cards they drew`,src:$('.tab[data-tab="3"]'),n:{gold:78,silver:56,bronze:40}[it.t],inner:`<span class="at-md"><img src="${esc(it.img)}" alt=""></span>`}};
// prof.artSeen remembers the best badge shown for each artist. The first look, and big changes like a backup, are quiet
function atBadges(){if(!ATD.ok)return;const first=prof.artSeen===undefined,seen={...(prof.artSeen||{})},R=['none','bronze','silver','gold'],neu=[];
  atMine().forEach(m=>{const r=R.indexOf(atTier(m.L.length,m.all));if(r>(seen[m.a]||0)){seen[m.a]=r;if(m.L.length>=3)neu.push({kind:'art',a:m.a,t:R[r],have:m.L.length,img:atArt(m.L[0])})}});
  if(!first&&JSON.stringify(seen)===JSON.stringify(prof.artSeen))return;prof.artSeen=seen;save2();if(!first&&neu.length<=2)neu.forEach(n=>celebLater(n))}
let atT=0;const _rhAt=renderHomeExtra;renderHomeExtra=function(A,xp,lv){_rhAt(A,xp,lv);clearTimeout(atT);atT=setTimeout(atBadges,1500)};
// the file is read once the app has settled, so opening it is never slower
setTimeout(()=>atLoad().then(()=>{if(!ATD.ok)return;atBadges();achCheck()}),3500);
