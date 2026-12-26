/* other.js: trainer and energy cards, in a binder of their own.
   They never count towards the Pokédex, XP, albums or the £ total of his Pokémon cards. Three parts:
   1 THE BOOK    others.txt: every English trainer and energy print with a guide price, so a pile can be sorted without waiting
                 for the internet. Cards released after it was made are added from the card library once a week.
   2 THE SORTER  the camera stays open while he shows card after card. Each one is judged: keep (special art, or worth his line,
                 £1 to start with) or leave out. Nothing goes in the binder until he says so on the page at the end.
   3 THE BINDER  9 pockets a page, filled in the order he adds them, so real cards never have to be moved along.
   JOURNEY (MeFit motion rules: one object, no fades): the card's picture lifts off the camera box → flies on an arc into the
   Keep or Leave tray → the tray jumps as it lands → the Keep tray's cards become the page at the end → the pockets.
   All reading happens on the phone: no picture is sent anywhere. */

const OC_KEY='pokedex.other.v1',OCX_KEY='pokedex.otherx.v1';
let OC={cards:[],gone:[],min:1,pend:null};
const ocClean=j=>({cards:(Array.isArray(j?.cards)?j.cards:[]).filter(c=>c&&c.id&&c.tag),gone:Array.isArray(j?.gone)?j.gone:[],min:[.5,1,2,5].includes(j?.min)?j.min:1,pend:j?.pend||null});
try{OC=ocClean(JSON.parse(localStorage.getItem(OC_KEY)||'{}'))}catch(e){}
function ocStore(){try{localStorage.setItem(OC_KEY,JSON.stringify(OC))}catch(e){toast('Storage is full. Save a backup, then use fewer photos.')}}
const ocSave=()=>{ocStore();if(typeof queueSync==='function')queueSync()};

/* ---------- family sync and backups (called from sync.js and features.js) ---------- */
// the shared part: the cards and the tags of the ones taken out, always in the same order so two devices agree
const ocSnap=()=>OC.cards.length||OC.gone.length?{cards:[...OC.cards].sort((a,b)=>a.tag<b.tag?-1:1),gone:[...OC.gone].sort()}:undefined;
function ocMerge(o){if(!o)return;o=ocClean(o);const gone=[...new Set([...OC.gone,...o.gone])].sort(),by=new Map();
  for(const c of [...OC.cards,...o.cards]){const m=by.get(c.tag);if(!gone.includes(c.tag))by.set(c.tag,m?{...m,s:Math.max(m.s,c.s)}:c)}
  // two devices filled the same pocket: the card added first keeps it, the other takes the next free one
  const used=new Set(),L=[...by.values()].sort((a,b)=>a.tag<b.tag?-1:1),late=L.filter(c=>used.has(c.s)||!used.add(c.s));late.forEach(c=>{let i=0;while(used.has(i))i++;c.s=i;used.add(i)});
  OC.cards=L;OC.gone=gone;ocStore()}
const ocRestore=o=>{if(!o)return;const n=ocClean(o);n.cards.forEach((c,i)=>{c.tag=ocTag(i)});n.pend=null;OC=n;ocSave()}; // new tags: another device may have removed these since

/* ---------- 1 · the book ---------- */
const ocTag=(i=0)=>`${Date.now().toString(36)}.${i}.${Math.random().toString(36).slice(2,6)}`;
const ocFold=n=>n.replace(/[il1]/g,'l').replace(/0/g,'o'); // the reader mixes these up: "lono"
const ocBase=n=>normName(n.replace(/\s*\(.*\)$/,'')); // "Professor's Research (Professor Oak)" prints the bracket on its own line
let _ocB=null;
const ocBook=()=>_ocB||(_ocB=fetch('others.txt?v=1').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{
  const B={L:[],by:new Map(),name:new Map(),num:new Map(),fold:new Map()};let R=[],set=null;
  for(const l of t.split('\n')){if(!l)continue;if(l[0]==='!'){R=l.slice(1).split('|');continue}const f=l.split('|');
    if(l[0]==='#'){set={id:f[0].slice(1),name:f[1],printedTotal:+f[2]||0,releaseDate:f[3]};continue}
    const [n,name,r,p,k,im,id]=f,u=im==='$'?`https://images.scrydex.com/pokemon/${set.id}-${n}/small`:im&&im!=='-'?im:`https://images.pokemontcg.io/${set.id}/${n}.png`;
    ocPut(B,{id:id||`${set.id}-${n}`,name,number:n,rarity:R[r]||'',set,k,p:+p||0,nationalPokedexNumbers:[],images:{small:u,large:u.replace(/\/small$/,'/large').replace(/(pokemontcg\.io\/.*)\.png$/,'$1_hires.png')}})}
  try{(JSON.parse(localStorage.getItem(OCX_KEY)||'{}').L||[]).forEach(c=>ocPut(B,c))}catch(e){}
  fetch('otherwords.txt?v=1').then(r=>r.ok?r.text():'').then(t=>{const M=new Map(),C=new Map();t.split('\n').forEach(l=>{const i=l.indexOf(':');if(i<0)return;const w=l.slice(i+1).split(' ');M.set(l.slice(0,i),w);w.forEach(x=>C.set(x,(C.get(x)||0)+1))});B.idf=new Map([...C].map(([w,n])=>[w,Math.log(M.size/n)]));B.txt=M}).catch(()=>{});
  setTimeout(()=>ocNewer(B).catch(()=>{}),4000);return B}).catch(e=>{_ocB=null;throw e}));
function ocPut(B,c){if(B.by.has(c.id))return false;B.L.push(c);B.by.set(c.id,c);const n=ocBase(c.name),k=ocNum(c.number,c.set.printedTotal);
  B.fold.set(ocFold(n),n);(B.name.get(n)||B.name.set(n,[]).get(n)).push(c);(B.num.get(k)||B.num.set(k,[]).get(k)).push(c);return true}
const ocNum=(n,t)=>`${cardNum(n).toLowerCase()}/${+t||0}`;
const ocFrom=c=>({id:c.id,name:c.name,number:c.number,rarity:c.rarity||'',set:{id:c.set.id,name:c.set.name,printedTotal:c.set.printedTotal,releaseDate:(c.set.releaseDate||'').replace(/\//g,'-')},k:c.supertype==='Energy'?'E':'I',p:0,nationalPokedexNumbers:[],images:c.images});
// cards that came out after others.txt was made: asked for once a week, kept on the phone
async function ocNewer(B){let x={};try{x=JSON.parse(localStorage.getItem(OCX_KEY)||'{}')}catch(e){}if(Date.now()-(x.t||0)<6048e5||navigator.onLine===false)return;
  const j=await tcgTry(`${TCG}?q=${encodeURIComponent('(supertype:trainer OR supertype:energy)')}&orderBy=-set.releaseDate&pageSize=100&select=id,name,number,rarity,images,set,supertype`,3);if(!j?.data)return;
  const N=j.data.map(ocFrom).filter(c=>ocPut(B,c));try{localStorage.setItem(OCX_KEY,JSON.stringify({t:Date.now(),L:[...(x.L||[]),...N]}))}catch(e){}}

/* ---------- what is it worth, and is it a keeper? ---------- */
// the shops' own figure if we have one, else the guide price in the book, else a guess from the rarity
function ocVal(c){if(priceReal(c.id))return {g:PRICES[c.id].g};if(c.p)return {g:c.p/100};const g=estOf(c.rarity,c.set?.id||c.setId);return g==null?{g:null}:{g,est:true}}
// full pictures, rainbow and gold cards are kept whatever they cost. ACE SPEC cards are shiny but often under £1, so the price decides
const ocSpecial=c=>['sir','art','gold','ultra'].includes(rlOf(c.rarity).k);
function ocJudge(c){const v=ocVal(c),sp=ocSpecial(c);return {...v,sp,keep:sp||v.g!=null&&v.g>=OC.min}}
const ocCare=g=>g>=20?['🛡️','Sleeve it, then a hard case']:g>=3?['🧤','Sleeve it before the binder']:['📒','Straight into the binder']; // the same lines as Keep it safe in treasure.js
const ocMoney=v=>v.g==null?'No price yet':(showGBP()?`about ${fmtGBP(v.g)}`:'🪙'.repeat(coinsOf(v.g)))+(v.est?' (estimate)':'');
const ocWhy=(c,j)=>j.keep?(j.sp?`${c.rarity||'Special'} card`:`Worth ${showGBP()?fmtGBP(OC.min)+' or more':'keeping'}`):'An everyday card';

/* ---------- reading: which trainer or energy card do these words belong to? ---------- */
const OC_HEAD=/^(trainer|supporter|item|stadium|pokemontool|tool|acespec|energy)$/;
// → {n:name key, d:letters wrong, head, basic} or null. A Pokémon card that only mentions a trainer is turned away
function ocGuess(B,r){const {W,H,nm,hit}=r;if(!W?.length)return null;const all=W.filter(w=>w.text&&/[A-Za-z]/.test(w.text)&&w.bbox.y1<H*.36).map(w=>({t:normName(w.text),ok:w.confidence>12,y:(w.bbox.y0+w.bbox.y1)/2,x:w.bbox.x0,h:w.bbox.y1-w.bbox.y0})).filter(w=>w.t);
  const head=W.some(w=>w.confidence>20&&OC_HEAD.test(normName(w.text)))||all.some(w=>w.t.length>5&&['trainer','supporter','stadium'].some(k=>editDist(w.t,k)<2)),lines=[];
  all.sort((a,b)=>a.y-b.y).forEach(w=>{const l=lines[lines.length-1];l&&Math.abs(l.y-w.y)<Math.max(l.h,w.h)*.6?l.w.push(w):lines.push({y:w.y,h:w.h,w:[w]})});
  let best=null;const take=(n,d,L)=>{const s=L-d*3;if(!best||s>best.s)best={n,d,s,L}};
  for(const l of lines){l.w.sort((a,b)=>a.x-b.x);for(let i=0;i<l.w.length;i++){let s='';for(let j=i;j<Math.min(l.w.length,i+7);j++){s+=l.w[j].t;if(s.length<3)continue;
        const ex=B.name.has(s)?s:B.fold.get(ocFold(s));if(ex){take(ex,0,s.length);continue}if(s.length<6||s==='energy'||!l.w.slice(i,j+1).every(w=>w.ok))continue; // a right name is often marked as a guess on shiny cards; a nearly right one has to be read well
        const lim=Math.min(3,Math.floor(s.length/5));for(const n of B.name.keys())if(n.length>5&&Math.abs(n.length-s.length)<=lim&&(!best||n.length>best.s)){const d=editDist(s,n);if(d<=lim)take(n,d,n.length)}}}}
  const byNum=hit&&B.num.get(ocNum(...hit.split('/'))),agree=byNum&&(best?byNum.find(c=>ocBase(c.name)===best.n):byNum[0]);
  // basic energy cards print a symbol where the type should be: "Basic (R) Energy"
  const basic=(!best||/^.?energy$/.test(best.n))&&(!nm||nm.mv||nm.d>0)&&all.some(w=>/^energ/.test(w.t))&&!all.some(w=>w.t.includes('pecial'))&&(all.some(w=>w.t==='basic')||all.length<7);
  if(basic){const c=byNum?.find(c=>c.k==='E');return c?{n:ocBase(c.name),d:0,head,num:hit}:{basic:1,n:'energy',d:0,L:6,head:true}}
  // short names (Hop, Bea, N) turn up inside other words, so they need the number or the word Trainer as well
  if(best&&best.L<6&&!agree&&!head)best=null;
  if(!best&&!agree&&(!nm||nm.mv)){const t=ocRules(B,W,H);if(t)return {...t,d:1,L:6,head,num:null}}
  if(!best)return agree&&(head||!nm||nm.mv)?{n:ocBase(agree.name),d:1,head,num:hit}:null;
  if(nm&&!nm.mv){const p=normName(byNo(nm.no).name);if(!best.n.includes(p)&&!agree&&!(head&&best.d===0&&nm.d>0))return null} // "Iono's Bellibolt ex" is a Pokémon, "Clefairy Doll" is not
  return {n:best.n,d:best.d,L:best.L,head,num:agree?hit:null}}
// a fancy name nobody could read: the rules printed on the card often give it away. Words few cards use count for most
function ocRules(B,W,H){if(!B.txt)return null;const S=new Set(W.filter(w=>w.confidence>35&&w.bbox.y0>H*.4).map(w=>normName(w.text)).filter(w=>w.length>3));if(S.size<4)return null;
  const T=[];for(const [n,w] of B.txt){if(!B.name.has(n))continue;let a=0,b=0,k=0;for(const x of w){const i=B.idf.get(x);b+=i;if(S.has(x)){a+=i;k++}}if(k>=4&&a/b>.5)T.push({n,s:a*a/b,k})}
  T.sort((a,b)=>b.s-a.s);if(!T.length)return null;const same=T.filter(x=>x.s>T[0].s*.97),next=T[same.length];if(same.length>6||next&&next.s>T[0].s*.8)return null;return {n:T[0].n,alt:same.slice(1).map(x=>x.n)}}
// the print: everything cheap needs no more looking; otherwise the number, then the pictures decide
async function ocPick(B,g,run){let P=g.basic?B.L.filter(c=>c.k==='E'&&/^(Basic )?(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal|Fairy) Energy$/.test(c.name)):B.name.get(g.n)||[];
  // "Giovanni" may be all it could read of "Team Rocket's Giovanni", so longer names stay in until the number or picture decides
  if(g.alt)g.alt.forEach(n=>{P=P.concat(B.name.get(n))});
  else if(!g.num&&!g.basic)for(const [n,L] of B.name)if(n!==g.n&&n.length>g.n.length&&n.includes(g.n))P=P.concat(L);
  if(g.num){const N=(B.num.get(ocNum(...g.num.split('/')))||[]).filter(c=>P.includes(c));if(N.length)P=N}
  if(!P.length)return null;const J=P.map(ocJudge);
  if(P.length===1&&g.num)return {L:P,sure:true,close:1,a:{},fit:0,t:0};
  // no number on show: hold it against the pictures of the ones worth keeping and the plain ones people have most of (2010 on)
  if(g.basic){const K=P.filter((c,i)=>J[i].keep||c.set.releaseDate>'2010').sort((a,b)=>a.set.releaseDate<b.set.releaseDate?1:-1),R=K.length?await lnWhich(0,null,LN.run,K):null;if(R&&R.fit>=.75&&ocJudge(R.L[0]).keep)return {...R,sure:true};
    if(K.length&&!R)return null;const c=R&&!ocJudge(R.L[0]).keep?R.L[0]:P.find((c,i)=>!J[i].keep&&/^Basic/.test(c.name))||P[0];return {L:[c],sure:true,plain:1,close:1,a:{},fit:0,t:0,upTo:.05}}
  if(J.every(j=>!j.keep)&&run!=='full'){const L=P.map((c,i)=>({c,g:J[i].g||0,t:printScore(c,scanBag)})).sort((a,b)=>b.t-a.t||b.g-a.g);return {L:L.map(x=>x.c),sure:true,close:1,a:{},fit:0,t:0,upTo:Math.max(...L.map(x=>x.g))}}
  const R=await lnWhich(0,g.num,LN.run,P);if(!R||R.fit<.3&&!g.num&&(g.d>0||g.L<7))return null; // a shaky name and a picture that doesn't fit: look again
  // several prints fit, but they all get the same answer: no need to ask him
  if(!R.sure){const top=R.L.slice(0,R.close).map(ocJudge);if(run!=='full'&&top.every(j=>j.keep===top[0].keep)&&!top[0].keep){R.sure=true;R.upTo=Math.max(...top.map(j=>j.g||0))}}
  return R}

/* ---------- 2 · the sorter ---------- */
const OS={run:0,keep:[],leave:[],aside:[],last:null,votes:[],nums:[],miss:0,ask:null,poke:0};
const osAll=()=>[...OS.keep,...OS.leave];
async function openSorter(){scanMode='sort';pileOn=false;Object.assign(OS,{run:OS.run+1,last:null,votes:[],nums:[],miss:0,ask:null,poke:0,book:null});if(!OC.pend)OS.keep=[],OS.leave=[],OS.aside=[];
  ocBook().then(B=>{OS.book=B}).catch(()=>{const m=$('#scMsg');if(m)m.textContent='Couldn\'t load the card list. Check the internet and try again'});
  const p=openScanner();await wait(60);const ov=$('#scanner');if(!ov)return p;ov.classList.add('ocsort');
  ov.querySelector('.sc-tip').textContent='Show me one card after another. I\'ll say which ones to keep.';
  if(!ov.querySelector('.oc-dock')){ov.insertAdjacentHTML('beforeend',`<div class="oc-dock"><div class="oc-say" hidden></div><div class="oc-trays"><div class="oc-tray k"><b>0</b><span>Keep</span></div><div class="oc-tray l"><b>0</b><span>Leave out</span></div><button class="cta oc-done" data-os="done">Finish</button></div></div>`);
    ov.querySelector('.oc-dock').addEventListener('click',osTap)}
  osTrays();return p}
function osTrays(hit){const ov=$('#scanner');if(!ov)return;const n=L=>L.reduce((s,x)=>s+x.n,0),k=ov.querySelector('.oc-tray.k'),l=ov.querySelector('.oc-tray.l');if(!k)return;
  k.querySelector('b').textContent=n(OS.keep);l.querySelector('b').textContent=n(OS.leave);if(hit){const t=hit==='k'?k:l;t.classList.remove('bump');void t.offsetWidth;t.classList.add('bump')}
  OC.pend=osAll().length?{keep:OS.keep.map(x=>[x.c.id,x.n]),leave:OS.leave.map(x=>[x.c.id,x.n])}:null;ocStore()} // kept as he goes, in case the phone closes the app
async function ocLoop(){const ov=$('#scanner');if(!ov||ov.hidden||!scanStream||scanMode!=='sort')return;const run=OS.run,msg=$('#scMsg'),again=(ms=200)=>{if(run===OS.run)scanTimer=setTimeout(ocLoop,ms)};
  if(OS.ask||!OS.book){again(350);return}if(!OS.last&&!OS.votes.length&&!OS.miss)msg.textContent='Show me the first card';
  if(OS.still)scanBag=null; // still the card we just did: don't let its words help the next one
  let r={};try{r=await readCard(ov.querySelector('video'))}catch(e){}if(run!==OS.run||!ov.isConnected||ov.hidden||OS.ask)return;
  const g=ocGuess(OS.book,r);
  if(!g){OS.votes=[];const n=r.nm;if(n&&!n.mv&&n.d===0){OS.miss=0;OS.still=false;if(OS.poke!==n.no){OS.poke=n.no;osSay(`<div class="oc-txt"><b>${esc(byNo(n.no).name)} is a Pokémon card</b><small>Pop it in your Pokémon pile. This is for trainers and energy.</small></div>`);msg.textContent='Next card'}}
    else if(OS.miss<6&&(OS.miss+=(r.W?.length||0)>=5?1:.25)>=6){ // an empty table hardly counts
      msg.textContent='I can\'t read this one';osSay('<div class="oc-txt"><b>Can\'t read it?</b><small>Tilt it away from the light, or put it aside and look it up after.</small></div><button class="ghost" data-os="aside">Put aside</button>')}again();return}
  OS.miss=0;OS.poke=0;if(g.num){OS.nums.push(g.num);OS.nums=OS.nums.slice(-3)}
  if(OS.last&&(OS.last.n.includes(g.n)||g.n.includes(OS.last.n))&&(!g.num||g.num===OS.last.num||OS.last.c&&ocNum(...g.num.split('/'))===ocNum(OS.last.c.number,OS.last.c.set.printedTotal))){OS.still=true;OS.votes=[];OS.nums=[];
    // another print of the same name (a full-picture Iono after an ordinary one) has the same words but looks different
    const s=osLook(),off=s&&OS.last.sig&&lnDot(s,OS.last.sig)<.92;OS.off=off?(OS.off||0)+1:0;if(OS.off<2||!g.basic&&!(OS.book.name.get(g.n)||[]).some(c=>ocJudge(c).keep)){again(150);return}
    OS.off=0;OS.last.sig=s;let R=null;try{R=await ocPick(OS.book,g)}catch(e){}if(run!==OS.run)return;if(!R||!R.sure||R.L[0].id===OS.last.c?.id){again();return}OS.last={n:g.basic?g.n:ocBase(R.L[0].name),num:g.num,sig:s};osJudge(R.L[0],{upTo:R.upTo,L:R.L,plain:R.plain});again(250);return} // the very same card: "+1" is for a second copy
  OS.still=false;OS.votes.push(g.n);OS.votes=OS.votes.slice(-3);const sure=g.num||g.d===0&&g.L>=6&&g.head||OS.votes.filter(n=>n===g.n).length>=2;
  if(!sure){msg.textContent='Hold it still…';again(60);return}
  msg.textContent='Got it!';let R=null;try{R=await ocPick(OS.book,g)}catch(e){}if(run!==OS.run)return;OS.votes=[];OS.nums=[];scanBag=null;if(!R){again();return}OS.still=true;OS.off=0;OS.last={n:g.basic?g.n:ocBase(R.L[0].name),num:g.num,sig:osLook()};
  scanHitFx();navigator.vibrate?.(25);
  if(R.sure)osJudge(R.L[0],{upTo:R.upTo,L:R.L,plain:R.plain});else osAsk(R.L.slice(0,Math.max(R.close,Math.min(4,R.L.length))));again(250)}
const osLook=()=>{const v=$('#scanner video'),I=v&&lnFrame(v,96);return I&&lnLook(I,lnBox(),...LN_C)};
const _slOc=scanLoop;scanLoop=function(){return scanMode==='sort'?ocLoop():_slOc()};
const osAdd=(L,c,x)=>{const h=L.find(y=>y.c.id===c.id);if(h)h.n++;else L.push({c,n:1,...x});return h||L[L.length-1]};
function osJudge(c,x={},forced){const j=ocJudge(c);if(forced!=null)j.keep=forced;osAdd(j.keep?OS.keep:OS.leave,c,x);OS.last.c=c;OS.last.L=x.L||OS.last.L||[c];OS.last.keep=j.keep;$('#scMsg').textContent='Next card';osShow(c,j,x.upTo);osFly(c,j.keep);if(x.plain)osSay('<div class="oc-txt"><i class="oc-v l">LEAVE OUT</i><b>Plain energy</b><small>You can skip the rest of the plain ones. Only gold or shiny energy is worth showing me.</small></div><button class="ghost" data-os="gold">This one shines</button>');else osLive(c)}
function osShow(c,j,upTo){const [ic,care]=ocCare(j.g||0),val=upTo!=null&&!j.keep?(showGBP()?`${upTo<OC.min/2?`under ${fmtGBP(OC.min/2)}`:`under ${fmtGBP(OC.min)}`}`:'🪙'):ocMoney(j);
  osSay(`<img src="${esc(c.images.small)}" alt=""><div class="oc-txt"><i class="oc-v ${j.keep?'k':'l'}">${j.keep?'KEEP':'LEAVE OUT'}</i><b>${esc(c.name)}</b><small class="oc-val">${val}${j.keep?` · ${ic} ${care}`:''}</small></div>
    <div class="oc-mini"><button class="ghost" data-os="flip">${j.keep?'Leave out':'Keep it'}</button><button class="ghost" data-os="more">+1 copy</button><button class="ghost" data-os="wrong">Wrong card?</button></div>`,j.keep)}
function osSay(h,rich){const e=$('#scanner .oc-say');if(!e)return;e.hidden=false;e.innerHTML=h;e.classList.toggle('rich',!!rich);e.classList.remove('rise');void e.offsetWidth;e.classList.add('rise')}
// two prints share a name but not a price, and the camera can't tell them apart: he taps his
function osAsk(L,basic){OS.ask=L;OS.last.L=L;$('#scMsg').textContent='Tap the one that matches';osSay(`<div class="oc-q">${basic?'Energy card! Is it one of these gold or shiny ones?':`Which ${esc(L[0].name)} is it?`}</div><div class="ln-pick">${L.map((c,i)=>`<button data-ok="${i}" aria-label="${esc(c.set.name)} ${esc(c.number)}"><img src="${esc(c.images.small)}" alt=""><small>${esc(c.set.name)} · ${esc(c.number)}</small></button>`).join('')}</div>${basic?'<button class="ghost" data-os="plain">No, a plain one</button>':'<button class="ghost" data-os="skip">None of these</button>'}`)}
// the card itself flies from the camera box to its tray: an arc (18% off the line), 6% counter-move first, on the LIFT spring
function osFly(c,keep){const ov=$('#scanner'),box=ov?.querySelector('.sc-card'),tr=ov?.querySelector(keep?'.oc-tray.k':'.oc-tray.l');const land=()=>{osTrays(keep?'k':'l');if(typeof sfx==='function')sfx(keep?(ocVal(c).g>=5?'bingo':'catch'):'tap')};
  if(!box||RM){land();return}const b=box.getBoundingClientRect(),t=tr.getBoundingClientRect(),im=document.createElement('img');im.className='oc-fly';im.alt='';im.src=c.images.small;im.style.width=b.width+'px';im.style.height=b.height+'px';ov.append(im);
  const A={x:b.left+b.width/2,y:b.top+b.height/2},Z={x:t.left+t.width/2,y:t.top+t.height/2},s1=t.height*.8/b.height,D=560;
  play(D,ms=>{const u=ms/D,p=clamp01(HAND(u))+antic(u)*(1-u),q=arcPoint(A,Z,p,keep?-.18:.18),s=lerp(1,s1,p);im.style.transform=`translate(${q.x-b.width/2}px,${q.y-b.height/2}px) scale(${s}) rotate(${(keep?-8:8)*Math.sin(Math.PI*clamp01(p))}deg)`}).then(()=>{im.remove();land()})}
// today's price, asked for behind the scenes. If it changes the answer, the card changes tray and he is told
async function osLive(c){if(priceFresh(c.id))return;const was=ocJudge(c).keep;await priceCards([c.id]).catch(()=>{});const j=ocJudge(c);if(j.keep===was){const e=$('#scanner .oc-say .oc-val'),o=OS.last?.c?.id===c.id&&!OS.ask&&osAll().find(x=>x.c.id===c.id);if(e&&o&&o.upTo==null){const [ic,care]=ocCare(j.g||0);e.textContent=ocMoney(j)+(OS.last.keep?` · ${ic} ${care}`:'')}return} // today's figure, so it's the same one everywhere
  const from=j.keep?OS.leave:OS.keep,to=j.keep?OS.keep:OS.leave,i=from.findIndex(x=>x.c.id===c.id&&!x.his);if(i<0)return;const x=from.splice(i,1)[0];delete x.upTo;to.push(x);osTrays(j.keep?'k':'l');if(OS.last?.c?.id===c.id){OS.last.keep=j.keep;osShow(c,j)}toast(`Today's price for ${c.name} is ${ocMoney(j)}. Moved to ${j.keep?'Keep':'Leave out'}`)}
function osTake(c,keep){const L=keep?OS.keep:OS.leave,i=L.findIndex(x=>x.c.id===c.id);if(i>=0&&--L[i].n<1)L.splice(i,1)}
async function osTap(e){const k=e.target.closest('[data-ok]');if(k&&OS.ask){const c=OS.ask[+k.dataset.ok],L=OS.ask;OS.ask=null;osJudge(c,{L});return}
  const b=e.target.closest('[data-os]')?.dataset.os,l=OS.last,c=l?.c;if(!b)return;
  if(b==='done'){closeScanner();return}
  if(b==='aside'){let t='';try{t=boxCrop($('#scanner video'),0,0,1,1,220)?.toDataURL('image/jpeg',.6)||''}catch(e){}OS.aside.push(t);OS.miss=0;osSay(`<div class="oc-txt"><b>Put aside</b><small>${OS.aside.length} to look up at the end</small></div>`);$('#scMsg').textContent='Next card';return}
  if(b==='skip'){OS.ask=null;OS.last=null;OS.still=false;osSay('<div class="oc-txt"><b>Show it to me again</b><small>Or tap Finish and type its name.</small></div>');return}
  if(b==='plain'){OS.ask=null;osSay('<div class="oc-txt"><b>Plain energy</b><small>That one can be left out.</small></div>');return}
  if(b==='gold'){if(c){osTake(c,false);osTrays()}osAsk(OS.book.L.filter(x=>x.k==='E'&&ocSpecial(x)).sort((a,b)=>a.set.releaseDate<b.set.releaseDate?1:-1),true);return}
  if(!c)return;
  if(b==='more'){osAdd(l.keep?OS.keep:OS.leave,c,{});osFly(c,l.keep);return}
  if(b==='flip'){osTake(c,l.keep);l.keep=!l.keep;osAdd(l.keep?OS.keep:OS.leave,c,{his:1});osShow(c,{...ocJudge(c),keep:l.keep});osFly(c,l.keep);return}
  if(b==='wrong'){osTake(c,l.keep);osTrays();const L=[...new Set([...(l.L||[]),...(OS.book.name.get(ocBase(c.name))||[])])].filter(x=>x.id!==c.id);
    if(!L.length){OS.last=null;OS.still=false;osSay('<div class="oc-txt"><b>Taken out</b><small>Show it to me again, or tap Finish and type its name.</small></div>');return}osAsk(L.slice(0,30))}}
const _csOc=closeScanner;closeScanner=async function(){const was=scanMode==='sort';if(was){OS.run++;OS.ask=null}const r=await _csOc();if(was){scanMode='add';if(osAll().length||OS.aside.length)openPile();else if($('#sheet .oc-bind'))refreshSheet()}return r};

/* ---------- the page at the end of a pile ---------- */
async function osWake(){if(osAll().length||!OC.pend)return;const B=await ocBook(),f=L=>(L||[]).map(([id,n])=>({c:B.by.get(id),n})).filter(x=>x.c);OS.keep=f(OC.pend.keep);OS.leave=f(OC.pend.leave)} // a pile he hadn't finished
const ocRow=(x,i,on)=>{const j=ocJudge(x.c),[ic,care]=ocCare(j.g||0);return `<label class="oc-row"><input type="checkbox" data-oi="${i}" ${on?'checked':''}><img src="${esc(x.c.images.small)}" alt="" loading="lazy"><span><b>${esc(x.c.name)}${x.n>1?` ×${x.n}`:''}</b><small>${esc(x.c.set.name)} · ${esc(x.c.number)}</small><small class="oc-pr">${x.upTo!=null&&!j.keep&&showGBP()?`under ${fmtGBP(OC.min)}`:ocMoney(j)}${j.keep?` · ${ic} ${care}`:''}</small></span><i class="oc-tick" aria-hidden="true">✓</i></label>`};
function openPile(){openSheet('Your pile',async body=>{body.innerHTML='<p class="hint vt-load">Checking today\'s prices…</p>';try{await osWake()}catch(e){}
  const line=osAll().filter(x=>{const g=ocVal(x.c).g;return g!=null&&g>=OC.min/4||ocSpecial(x.c)});await Promise.race([priceCards(line.map(x=>x.c.id)).catch(()=>{}),new Promise(r=>setTimeout(r,9000))]);if(!body.isConnected)return;
  const L=osAll().map(x=>({...x,on:x.his?OS.keep.includes(x):ocJudge(x.c).keep})).sort((a,b)=>(ocVal(b.c).g||0)-(ocVal(a.c).g||0)),K=L.filter(x=>x.on),N=L.filter(x=>!x.on),cnt=A=>A.reduce((s,x)=>s+x.n,0);
  const go=()=>{const S=L.filter(x=>x.on),n=cnt(S),v=S.reduce((s,x)=>s+(ocVal(x.c).g||0)*x.n,0);body.querySelector('.oc-sum').innerHTML=`<b>${n} of ${cnt(L)}</b><span>worth keeping</span>${showGBP()&&v?`<em>about ${fmtGBP(Math.round(v*100)/100)}</em>`:''}`;const c=body.querySelector('[data-op=put]');c.disabled=!n;c.textContent=n?`Put ${n} card${n===1?'':'s'} in the binder`:'Nothing ticked'};
  body.innerHTML=`<div class="oc-end"><div class="oc-sum"></div><button class="cta" data-op="put"></button>
    ${K.length?`<div class="sec">Keep these</div>${K.map(x=>ocRow(x,L.indexOf(x),true)).join('')}`:'<p class="hint">Nothing in this pile is worth a pocket. That\'s normal: hardly any everyday trainer cards are worth even 50p.</p>'}
    ${OS.aside.length?`<div class="sec">You put these aside</div><div class="oc-as">${OS.aside.map(t=>t?`<img src="${t}" alt="A card to look up">`:'').join('')}</div><button class="ghost" data-fn="openOtherAdd">Type their names</button>`:''}
    ${N.length?`<div class="sec">Leave these out</div><p class="hint">Tick any he loves. A favourite belongs in the binder, whatever it costs.</p>${N.map(x=>ocRow(x,L.indexOf(x),false)).join('')}`:''}
    <p class="hint">Prices are guides for cards in great condition.</p><button class="ghost" data-op="more">Scan more cards</button><button class="ghost" data-op="bin">Forget this pile</button></div>`;go();riseIn(body);
  body.addEventListener('change',e=>{const i=e.target.dataset?.oi;if(i==null)return;L[i].on=e.target.checked;if(typeof sfx==='function')sfx('tap');go()});
  body.addEventListener('click',e=>{const b=e.target.closest('[data-op]');if(!b)return;if(b.dataset.op==='more'){closeSheet(true).then(openSorter);return}
    if(b.dataset.op==='bin'){if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Tap again to forget it';return}ocForget();openOther();return}
    const S=L.filter(x=>x.on),new1=[];S.forEach(x=>{for(let i=0;i<x.n;i++)new1.push(ocAdd(x.c))});ocForget();ocSave();if(typeof sfx==='function')sfx('level');OC.fresh=new Set(new1.map(c=>c.tag));openSheet('Trainers and energy',ocBinder,{replace:true})})})}
function ocForget(){OS.keep=[];OS.leave=[];OS.aside=[];OC.pend=null;ocStore()}

/* ---------- 3 · the binder ---------- */
const ocFree=()=>{const u=new Set(OC.cards.map(c=>c.s));let i=0;while(u.has(i))i++;return i},ocAt=s=>({p:Math.floor(s/9)+1,k:s%9+1});
function ocAdd(c){const e={id:c.id,name:c.name,number:c.number,set:c.set.name,setId:c.set.id,total:c.set.printedTotal,rarity:c.rarity||'',img:c.images.small,imgL:c.images.large||c.images.small,k:c.k||'I',p:c.p||0,date:new Date().toISOString(),tag:ocTag(OC.cards.length),s:ocFree()};OC.cards.push(e);return e}
const ocPic=(c,big)=>`<span class="oc-nm">${esc(c.name)}</span><img src="${esc(big?c.imgL:c.img)}" alt="${esc(c.name)}" ${big?'':'loading="lazy"'} onerror="this.remove()">`;
function openOther(){return openSheet('Trainers and energy',ocBinder)} // a declaration, because data-fn looks it up on window
function ocBinder(body){const L=OC.cards,by=new Map(L.map(c=>[c.s,c])),pages=Math.max(1,Math.floor(Math.max(-1,...L.map(c=>c.s))/9)+1),v=L.reduce((s,c)=>s+(ocVal(c).g||0),0),top=[...L].sort((a,b)=>(ocVal(b).g||0)-(ocVal(a).g||0)).slice(0,3),cam=navigator.mediaDevices?.getUserMedia,fr=OC.fresh;delete OC.fresh;
  body.innerHTML=`<div class="oc-bind"><div class="oc-hero"><div class="oc-fan" aria-hidden="true">${(top.length?top:[0,0,0]).map((c,i)=>`<span style="--i:${i-(Math.max(top.length,1)>1||!top.length?((top.length||3)-1)/2:0)}">${c?`<img src="${esc(c.img)}" alt="">`:''}</span>`).join('')}</div><div><b>${L.length} card${L.length===1?'':'s'}</b><small>${L.length?(showGBP()?`Worth about ${fmtGBP(Math.round(v*100)/100)}`:'Your best trainer and energy cards'):'For the trainer and energy cards worth keeping'}</small></div></div>
    ${OC.pend?'<button class="vr-door" data-fn="openPile"><span class="vr-di">🃏</span><span><b>You have a pile to finish</b><small>See which cards to keep</small></span><span class="chev">›</span></button>':''}
    ${cam?'<button class="cta" data-fn="openSorter">Scan a pile</button>':''}<button class="ghost" data-fn="openOtherAdd">Type a card's name or number</button>
    <div class="sec">Keep cards worth</div><div class="oc-line" role="group" aria-label="Keep cards worth at least">${[.5,1,2,5].map(m=>`<button data-om="${m}" aria-pressed="${OC.min===m}">${m<1?'50p':'£'+m}</button>`).join('')}</div><p class="hint">or more. Full-picture, rainbow and gold cards are always kept.</p>
    ${Array.from({length:pages},(_,p)=>`<div class="sec">Page ${p+1}</div><div class="oc-page">${Array.from({length:9},(_,k)=>{const c=by.get(p*9+k);return c?`<button class="oc-pk${fr?.has(c.tag)?' new':''}" style="--k:${k}" data-ot="${esc(c.tag)}" aria-label="${esc(c.name)}, pocket ${k+1}">${ocPic(c)}${ocVal(c).g!=null?`<em>${showGBP()?fmtGBP(ocVal(c).g):'🪙'.repeat(coinsOf(ocVal(c).g))}</em>`:''}</button>`:`<span class="oc-pk e"><i>${k+1}</i></span>`}).join('')}</div>`).join('')}
    <p class="hint">These cards don't change the Pokédex count, XP or the value of the Pokémon collection.</p></div>`;
  body.addEventListener('click',e=>{const m=e.target.closest('[data-om]');if(m){OC.min=+m.dataset.om;ocStore();tap();body.querySelectorAll('[data-om]').forEach(b=>b.setAttribute('aria-pressed',b===m));return}const t=e.target.closest('[data-ot]');if(t){tap();ocCard(t.dataset.ot)}});
  if(fr){const f=body.querySelector('.oc-pk.new');if(f)setTimeout(()=>f.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'}),650)}
  const old=L.filter(c=>!priceFresh(c.id)).map(c=>c.id);if(old.length)priceCards(old).then(()=>{if(body.isConnected&&body.querySelector('.oc-bind'))refreshSheet()}).catch(()=>{})}
function ocCard(tag){const c=OC.cards.find(x=>x.tag===tag);if(!c)return;openSheet(c.name,body=>{const w=ocAt(c.s),v=ocVal(c),[ic,care]=ocCare(v.g||0);
  body.innerHTML=`<div class="oc-one"><div class="oc-big">${ocPic(c,true)}</div>${rlChip(c.rarity||'Promo')}<div class="oc-facts"><div><small>Value</small><b>${ocMoney(v)}</b></div><div><small>Its pocket</small><b>Page ${w.p} · Pocket ${w.k}</b></div></div><p class="hint">${esc(c.set)} · ${esc(c.number)}${c.total?'/'+esc(c.total):''}<br>${ic} ${care}</p><button class="ghost danger" data-rm1>Take it out of the binder</button></div>`;
  body.querySelector('[data-rm1]').addEventListener('click',e=>{const b=e.currentTarget;if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Tap again to take it out';return}OC.cards=OC.cards.filter(x=>x.tag!==tag);OC.gone=[...new Set([...OC.gone,tag])].sort();ocSave();toast(`${c.name} is out. Its pocket is free`);backSheet()})})}

/* ---------- typing a card ---------- */
function ocSearch(B,q){q=q.trim();const m=q.match(/^#?\s*([A-Za-z]*\d+[a-z]?)\s*\/\s*(\d+)$/);if(m)return B.num.get(ocNum(m[1],m[2]))||[];const n=normName(q);if(n.length<2)return [];
  const near=n.length>4?[...B.name.keys()].filter(k=>editDist(k.slice(0,n.length+1),n)<=1):[];return B.L.filter(c=>{const k=ocBase(c.name);return k.includes(n)||near.includes(k)}).sort((a,b)=>(ocBase(a.name).startsWith(n)?0:1)-(ocBase(b.name).startsWith(n)?0:1))}
const ocLine=c=>{const j=ocJudge(c),n=OC.cards.filter(x=>x.id===c.id).length;return `${ocMoney(j)} · ${j.keep?'keep':'everyday card'}${n?` · you have ${n}`:''}`};
// the list's figures are a snapshot, so today's price replaces them where they stand
const ocFresh=(el,B)=>{const ids=[...el.querySelectorAll('[data-ov]')].map(e=>e.dataset.ov).filter(id=>!priceFresh(id)).slice(0,12);if(ids.length)priceCards(ids).then(()=>el.querySelectorAll('[data-ov]').forEach(e=>{const c=B.by.get(e.dataset.ov);if(c)e.textContent=ocLine(c)})).catch(()=>{})};
const ocHit=c=>{const j=ocJudge(c);return `<div class="oc-row"><img src="${esc(c.images.small)}" alt="" loading="lazy"><span><b>${esc(c.name)}</b><small>${esc(c.set.name)} · ${esc(c.number)}${c.set.printedTotal?'/'+esc(c.set.printedTotal):''}</small><small class="oc-pr" data-ov="${esc(c.id)}">${ocLine(c)}</small></span><button class="${j.keep?'photo-btn':'ghost'} oc-add" data-oa="${esc(c.id)}">Add</button></div>`};
function openOtherAdd(q){openSheet('Find a card',async body=>{body.innerHTML=`<p class="sub">Trainer and energy cards only. Type a name, or the number in the bottom corner.</p><form class="vt-q"><input class="search" placeholder="Iono or 185/193" autocomplete="off" enterkeyhint="search" value="${esc(typeof q==='string'?q:'')}" aria-label="Card name or number"><button class="go" type="submit">Find</button></form><div class="oc-out"></div>`;
  const inp=body.querySelector('input'),out=body.querySelector('.oc-out');let B;try{B=await ocBook()}catch(e){out.innerHTML='<p class="hint">Couldn\'t load the card list. Check the internet and try again.</p>';return}
  const run=()=>{const L=ocSearch(B,inp.value).slice(0,40);out.innerHTML=!inp.value.trim()?'':L.length?L.map(ocHit).join(''):'<p class="hint">No trainer or energy card matches that. Check the spelling, or try the number.</p>';clearTimeout(run.t);run.t=setTimeout(()=>ocFresh(out,B),700)};
  inp.addEventListener('input',run);body.querySelector('form').addEventListener('submit',e=>{e.preventDefault();inp.blur();run()});ocWire(out,B);run()})}
function ocWire(el,B){el.addEventListener('click',e=>{const b=e.target.closest('[data-oa]');if(!b)return;e.stopPropagation();const c=B.by.get(b.dataset.oa);if(c)ocPocket(c,b)})}
function ocPocket(c,b){const x=ocAdd(c),w=ocAt(x.s);ocSave();if(typeof sfx==='function')sfx('catch');toast(`${c.name} goes on page ${w.p}, pocket ${w.k}`);if(b){b.textContent='Added ✓';b.disabled=true}return x}

/* ---------- the rest of the app knows about them too ---------- */
// Add page: typing "Iono" or a trainer card's number used to say it couldn't be found
const _fdOc=find;find=async function(qs){const r=await _fdOc(qs),out=$('#results');let B;try{B=await ocBook()}catch(e){return r}const q=String(qs||''),L=/\//.test(q)||!DEX.some(p=>normName(p.name)===normName(q))?ocSearch(B,q).slice(0,/\//.test(q)?3:6):[];
  if(!L.length||$('#search').value!==qs)return r;out.querySelector('.oc-find')?.remove();const d=document.createElement('div');d.className='oc-find';d.innerHTML=`<div class="sec">Trainer or energy card?</div>${L.map(ocHit).join('')}`;ocWire(d,B);out.prepend(d);ocFresh(d,B);if(!found.length||!out.querySelector('.pick')){const t=$('#resTitle');t.hidden=true;out.querySelectorAll(':scope>.hint').forEach(h=>h.remove())}return r};
// ordinary scanning: a trainer card seen twice stops the camera and shows it, instead of looking for a Pokémon for ever
let _ocSc={n:'',k:0};
async function ocScan(r){if(scanMode!=='add')return false;let B;try{B=await Promise.race([ocBook(),new Promise(r=>setTimeout(r,1500,null))])}catch(e){}const g=B&&ocGuess(B,r);if(!g||g.basic||!g.head&&!g.num){_ocSc.k=0;return false}
  if(_ocSc.n===g.n)_ocSc.k++;else _ocSc={n:g.n,k:1};if(_ocSc.k<2)return false;_ocSc.k=0;const nm=B.name.get(g.n)[0].name;
  if(pileOn){$('#scMsg').textContent=`${nm} isn't a Pokémon. Put it with your trainer cards`;return false}
  scanHitFx();const R=await ocPick(B,g,'full').catch(()=>null);const L=R?.L||B.name.get(g.n);await closeScanner();$('#search').value=nm;$('#resTitle').hidden=true;const out=$('#results');out.innerHTML=`<div class="oc-find"><div class="sec">A trainer or energy card</div>${L.slice(0,R?.sure?1:6).map(ocHit).join('')}</div>`;ocWire(out.firstElementChild,B);return true}
// Card Lens: the same label and value, with this binder's page and pocket
let _ocLn=[];
async function ocLens(r,run){let B;try{B=await ocBook()}catch(e){return false}const g=ocGuess(B,r);if(!g||g.basic||!g.head&&!g.num){_ocLn=[];return false}_ocLn.push(g.n);_ocLn=_ocLn.slice(-3);
  if(!g.num&&_ocLn.filter(n=>n===g.n).length<2){$('#scMsg').textContent='Hold still…';return true}_ocLn=[];const nm=B.name.get(g.n)[0].name;$('#scMsg').textContent=`It's ${nm}! Finding the exact card…`;LN.busy=true;if(LN.card&&LN.card.name!==nm)lnAway();
  let R=null;try{R=await ocPick(B,g,'full')}catch(e){}if(run!==LN.run)return true;LN.busy=false;if(!R)return true;if(!R.a?.tpl){const im=await loadCors(R.L[0].images.small);if(run!==LN.run)return true;if(im)try{R.a={...R.a,tpl:lnTplOf(im)};const v=$('#scanner video'),I=lnFrame(v,128),f=I&&lnFind(I,R.a.tpl);if(f){R.a.p=f.p;R.fit=f.s}}catch(e){}}
  LN.nm=nm;LN.votes=[];LN.nums=[];scanBag=null;lnLock(0,R);return true}
const ocIs=c=>!!c&&!c.nationalPokedexNumbers?.length;
function ocBind(c){const m=OC.cards.find(x=>x.id===c.id),j=ocJudge(c),w=ocAt(m?m.s:ocFree());if(!m&&!j.keep)return '';
  return `<button class="ln-bind" data-ln="binder" style="--bc:#8d6bff"><span class="ln-pg" style="--n:3" aria-hidden="true">${Array.from({length:9},(_,i)=>`<i${i===w.k-1?' class="on"':''}></i>`).join('')}</span><span><b>Trainer binder · Page ${w.p} · Pocket ${w.k}</b><small>${m?'It lives here':'The next free pocket'}</small></span><span class="chev" aria-hidden="true">›</span></button>`}
function ocSay(c){const n=OC.cards.filter(x=>x.id===c.id).length,j=ocJudge(c);return n?{k:'got',t:'Got it',s:`You have ${n} in your trainer binder`}:j.keep?{k:'new',t:'Keep it',s:`${ocWhy(c,j)}. ${ocCare(j.g||0)[1]}`}:{k:'more',t:'Everyday',s:'Not worth a pocket, unless you love it'}}
async function ocLnTap(k,c){if(k==='not'){const B=await ocBook(),L=(B.name.get(ocBase(c.name))||[]).filter(x=>x.id!==c.id);if(!L.length){toast('That is the only one I know');return}LN.nm=c.name;LN.no=0;LN.list=L.slice(0,24);lnAsk();lnTag();return}
  if(k==='binder'){await closeScanner();await wait(60);openOther();return}if(k==='catch'){await closeScanner();const x=ocPocket(c);OC.fresh=new Set([x.tag]);openOther()}}

/* ---------- doors: Trainer page, My binder and the Add page ---------- */
TP_TILES['pc-other']=['mine',876,'#8d6bff','#20124f',1];
const _tbOc=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-other'))g.insertAdjacentHTML('beforeend',`<button class="pcard pc-other" data-fn="openOther"><b>Trainers and energy</b><span>${OC.cards.length?`${OC.cards.length} card${OC.cards.length===1?'':'s'} in their own binder`:'Scan a pile and keep the best'}</span></button>`);_tbOc()};
const _obOc=openBinder;openBinder=function(n){const r=_obOc(n);setTimeout(()=>{const b=$('#sheet .sh-body');if($('#sheet .sh-title')?.textContent!==sheetStack[sheetStack.length-1]?.title||!$('#bdSpread')||b.querySelector('.oc-door'))return;b.insertAdjacentHTML('beforeend','<button class="vr-door oc-door" data-fn="openOther"><span class="vr-di">🃏</span><span><b>Trainers and energy</b><small>They have a binder of their own</small></span><span class="chev">›</span></button>')},90);return r};
(function(){const a=$('#lensBtn');if(!a||!navigator.mediaDevices?.getUserMedia)return;const b=document.createElement('button');b.id='sortBtn';b.className='ln-door oc-ad';b.innerHTML='<i aria-hidden="true"><em></em></i><span><b>Trainer and energy pile</b><small>Scan them all and keep only the good ones</small></span><span class="chev" aria-hidden="true">›</span>';b.addEventListener('click',openSorter);a.insertAdjacentElement('afterend',b)})();
