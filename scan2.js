/* scan2.js: whole-card scanning. Hold the card anywhere in the box: the camera reads the big name at the
   top (much easier than the tiny corner number) and, if it can, the number too. Then it picks his exact print
   by comparing the camera picture with every print of that Pokémon. Also a torch button where the phone allows.
   Modes share one loop: 'add' (normal), pile mode, 'check' (worth checker) and 'shop' (Shop mode).
   Motion (MeFit): the name strip glows on the --L clock while reading, the box border snaps green on a hit.
   Nothing fades. */

let ocrName=null,nameVotes=[],numVotes=[];
const NAME_STOP=/^(stage|basic|ex|gx|vmax|vstar|hp|mega|evolves|from|put|this|on|the|and|tera|ace|spec|trainer|pokemon|pokémon|lv|level|break|prime|legend|radiant|shiny|dark|light|team|rocket|s)$/i;
const nameWorker=()=>ocrWorker();
// map a part of the on-screen guide box (fractions of its width and height) onto the video frame
function boxCrop(v,fx0,fy0,fx1,fy1,outW,filter){const vw=v.videoWidth,vh=v.videoHeight;if(!vw)return null;const box=$('.sc-card').getBoundingClientRect(),vr=v.getBoundingClientRect();
  const s=Math.max(vr.width/vw,vr.height/vh),ox=(vr.width-vw*s)/2,oy=(vr.height-vh*s)/2,toV=(x,y)=>[(x-vr.left-ox)/s,(y-vr.top-oy)/s];
  let [sx,sy]=toV(box.left+box.width*fx0,box.top+box.height*fy0),[ex,ey]=toV(box.left+box.width*fx1,box.top+box.height*fy1);
  // keep the crop inside the camera picture: Safari draws nothing at all when asked for pixels past the edge
  sx=Math.max(0,sx);sy=Math.max(0,sy);ex=Math.min(vw,ex);ey=Math.min(vh,ey);
  const w=Math.max(8,ex-sx),h=Math.max(8,ey-sy),cv=document.createElement('canvas');cv.width=outW;cv.height=Math.max(4,Math.round(outW*h/w));const g=cv.getContext('2d',{willReadFrequently:true});
  g.drawImage(v,sx,sy,w,h,0,0,cv.width,cv.height);if(filter)inkUp(cv,filter);return cv}
// grey and stretch the contrast by hand: Safari ignores canvas filters, so the reader got a dull colour picture there
// mode 2 = take the brightest of red, green and blue: black ink stays dark while a colourful shiny picture behind it turns pale
function inkUp(cv,mode){const g=cv.getContext('2d',{willReadFrequently:true}),im=g.getImageData(0,0,cv.width,cv.height),d=im.data,n=d.length/4,Y=new Uint8ClampedArray(n),H=new Uint32Array(256);
  for(let i=0,j=0;j<n;i+=4,j++){const y=mode===2?Math.max(d[i],d[i+1],d[i+2]):(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;Y[j]=y;H[y]++}
  let lo=0,hi=255,c=0;while(lo<255&&(c+=H[lo])<n*.02)lo++;c=0;while(hi>0&&(c+=H[hi])<n*.02)hi--;const k=255/Math.max(24,hi-lo);
  for(let i=0,j=0;j<n;i+=4,j++){const y=Math.max(0,Math.min(255,(Y[j]-lo)*k));d[i]=d[i+1]=d[i+2]=y}g.putImageData(im,0,0);return cv}
// best Pokémon for the words the reader saw ("STAGE 1 Charmeleon" → Charmeleon)
function matchName(text){const W=(text||'').split(/[^A-Za-zé'.-]+/).map(w=>w.replace(/^[.'-]+|[.'-]+$/g,'')).filter(w=>w.length>=2&&!NAME_STOP.test(w));
  const tries=[];W.forEach((w,i)=>{if(w.length>=3)tries.push(w);if(W[i+1])tries.push(w+' '+W[i+1])});let best=null;
  for(const t of tries){const q=normName(t);if(q.length<3)continue;for(const p of DEX){const n=p._n||(p._n=normName(p.name));if(Math.abs(n.length-q.length)>2)continue;
      const d=editDist(q,n),ok=n.length<5?d===0:d<=Math.floor(n.length/4);if(ok&&(!best||d<best.d||d===best.d&&n.length>best.len))best={no:p.no,d,len:n.length}}}
  return best}
// read the whole card in one go, wherever it sits in the box (and a little past its edges): a hand-held card is
// never lined up exactly, and the old fixed strips missed the name and number unless the card filled the box perfectly
let rcN=0; // every other look uses the second kind of picture: one reads plain cards better, the other shiny ones
async function readCard(v,mode=++rcN%2?1:2){const cv=boxCrop(v,-.1,-.06,1.1,1.06,1000,mode);if(!cv)return {};const w=await ocrWorker();const {data}=await w.recognize(cv);
  const H=cv.height,W=(data.words||[]).filter(x=>x.confidence>20),txt=f=>W.filter(f).sort((a,b)=>a.bbox.y0-b.bbox.y0||a.bbox.x0-b.bbox.x0).map(x=>x.text).join(' ');
  // "Evolves from Charmeleon" is printed on every Charizard, so names on that small line are not this card's name
  const mid=x=>(x.bbox.y0+x.bbox.y1)/2,fr=(data.words||[]).filter(x=>/^from\W?$/i.test(x.text)&&x.bbox.y1<H*.45),small=x=>fr.some(f=>x.bbox.x0>=f.bbox.x0&&Math.abs(mid(x)-mid(f))<H*.016);
  const top=W.length?txt(x=>x.bbox.y1<H*.45&&!small(x)):(data.text||'').split('\n').slice(0,4).join(' '),bot=W.length?txt(x=>x.bbox.y0>H*.55):(data.text||'');
  let nm=matchName(top)||null,hit=numFrom(bot);
  // shiny ex cards: the reader often gets the name right but marks it as a guess, so accept a guess only if it is spelt perfectly
  if(!nm||!hit){const A=(data.words||[]).slice().sort((a,b)=>a.bbox.y0-b.bbox.y0||a.bbox.x0-b.bbox.x0),all=f=>A.filter(f).map(x=>x.text).join(' ');
    if(!nm){const g=matchName(all(x=>x.bbox.y1<H*.45&&!small(x)));if(g&&g.d===0&&g.len>=5)nm=g}
    if(!hit)hit=numFrom(all(x=>x.bbox.y0>H*.55))}
  // the shiny name itself was unreadable: if the Pokémon on the small line has only one evolution, it must be that one.
  // d:1 marks it as a guess, so it has to be seen twice. A VMAX or VSTAR evolves from its own name.
  if(!nm&&fr.length){const f=matchName((data.words||[]).filter(small).sort((a,b)=>a.bbox.x0-b.bbox.x0).map(x=>x.text).join(' ')),k=f&&kids[f.no]||[];
    if(f&&k.length===1)nm={no:k[0],d:1,len:byNo(k[0]).name.length};else if(f&&!k.length)nm={...f,d:1}}
  // no name at all (shiny full-art cards): its attack or ability often gives it away
  bagAdd(data.words||[],H);if(!nm)nm=await moveName(data.words||[],H);return {nm,hit,W:data.words||[],H}} // W: every word, for trainer and energy cards (other.js)
/* moves.txt: every attack and ability name printed on an English card, and which Pokémon have it ("resoluteheart:25").
   Names shared by more than 12 Pokémon are left out: they say nothing. Clues add up from frame to frame. */
let mvP=null;const moveBook=()=>mvP||(mvP=fetch('moves.txt?v=1').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>new Map(t.trim().split('\n').map(l=>{const [k,n]=l.split(':');return [k,n.split(',').map(Number)]}))).catch(()=>{mvP=null;return new Map()}));
// one letter wrong in a long name ("metalidefender") still counts
function moveNear(M,k){for(const m of M.keys())if(Math.abs(m.length-k.length)<3&&(m[0]===k[0]&&m[1]===k[1]||m.slice(-2)===k.slice(-2))&&editDist(m,k)<=(k.length>13?2:1))return m;return null}
async function moveName(words,H){const M=await moveBook(),W=words.filter(w=>w.confidence>30&&w.bbox.y0>H*.3).map(w=>({t:w.text.trim(),y:(w.bbox.y0+w.bbox.y1)/2,h:w.bbox.y1-w.bbox.y0})),B=scanBag&&(scanBag.mv=scanBag.mv||new Map())||new Map();
  for(let i=0;i<W.length;i++){if(!/^[A-ZÉ]/.test(W[i].t))continue;let k='';for(let j=i;j<Math.min(W.length,i+4);j++){if(Math.abs(W[j].y-W[i].y)>W[i].h)break;k+=normName(W[j].t);
      if(j>i&&/^[a-z]/.test(W[j].t)&&W[j].t.length>3)break;if(k.length<(j>i?6:7))continue;const f=M.has(k)?k:k.length>9&&moveNear(M,k);if(f)B.set(f,M.get(f))}} // one word on its own has to be a long one
  const S=new Map();for(const L of B.values())for(const n of L)S.set(n,(S.get(n)||0)+1/L.length);const T=[...S].sort((a,b)=>b[1]-a[1]);
  if(!T.length||T[0][1]<.5||T[1]&&T[0][1]<T[1][1]*1.8)return null;const p=byNo(T[0][0]);return p?{no:p.no,d:1,len:p.name.length,mv:1}:null} // d:1 = a guess, so it has to be seen twice
// "O25/165", "025 / 165", "l2/102" → "025/165". Card numbers sit at the bottom, never past 999
function numFrom(t){const z=(t||'').replace(/\s*\/\s*/g,'/').replace(/[^\sA-Za-z0-9/]/g,'');
  for(const tok of z.split(/\s+/)){if(!tok.includes('/'))continue;const f=tok.replace(/[Oo]/g,'0').replace(/[Il|]/g,'1').replace(/S/g,'5').replace(/B/g,'8');
    const m=f.match(/(\d{1,3})\/(\d{2,3})$/)||f.match(/(\d{1,3})\/(\d{2,3})/);if(m&&+m[1]>0&&+m[2]>=20)return `${m[1].padStart(3,'0')}/${m[2]}`}
  return null}
// a tiny colour fingerprint of the whole card, so prints of the same Pokémon can be told apart
function sigOf(src,sx,sy,sw,sh){const cv=document.createElement('canvas');cv.width=16;cv.height=22;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(src,sx,sy,sw,sh,0,0,16,22);
  const d=g.getImageData(0,0,16,22).data,ch=[[],[],[]];for(let i=0;i<d.length;i+=4){ch[0].push(d[i]);ch[1].push(d[i+1]);ch[2].push(d[i+2])}
  return ch.flatMap(a=>{const m=a.reduce((s,x)=>s+x,0)/a.length,sd=Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/a.length)||1;return a.map(x=>(x-m)/sd)})}
function sigFromVideo(v){const cv=boxCrop(v,0,0,1,1,160);return cv?sigOf(cv,0,0,cv.width,cv.height):null}
const sigDist=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-b[i])**2;return s/a.length};
function loadCors(src){return new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';const to=setTimeout(()=>res(null),6000);im.onload=()=>{clearTimeout(to);res(im)};im.onerror=()=>{clearTimeout(to);res(null)};im.src=src+(src.includes('?')?'&':'?')+'sig=1'})}
async function rankBySig(cards,sig){if(!sig||cards.length<2)return null;const L=cards.slice(0,36);let ok=0;
  const D=await Promise.all(L.map(async c=>{const im=await loadCors(c.images?.small);if(!im)return null;try{const s=sigOf(im,0,0,im.naturalWidth,im.naturalHeight);ok++;return sigDist(sig,s)}catch(e){return null}}));
  if(!ok)return null;const R=L.map((c,i)=>({c,d:D[i]??9})).sort((a,b)=>a.d-b.d).map(x=>x.c);return R.concat(cards.slice(36))}

/* ---------- the scanner, upgraded ---------- */
const _osW=openScanner;openScanner=async function(){nameVotes=[];numVotes=[];scanBag=null;const r=_osW();await wait(30);const ov=$('#scanner');
  if(ov&&!ov.querySelector('.sc-name')){ov.querySelector('.sc-card').insertAdjacentHTML('afterbegin','<span class="sc-name"></span>');
    const tip=ov.querySelector('.sc-tip');if(tip)tip.textContent='Hold the whole card in the box, in good light. I\'ll read its name.';
    ov.insertAdjacentHTML('beforeend','<button class="sc-torch" hidden aria-label="Torch">🔦</button>');
    ov.querySelector('.sc-torch').addEventListener('click',async e=>{const t=scanStream?.getVideoTracks()[0];if(!t)return;const on=!e.currentTarget.classList.contains('on');
      try{await t.applyConstraints({advanced:[{torch:on}]});e.currentTarget.classList.toggle('on',on)}catch(err){toast('The torch isn\'t available')}})}
  await r;setTimeout(()=>{const t=scanStream?.getVideoTracks()[0],c=t?.getCapabilities?.();const b=$('#scanner .sc-torch');if(b)b.hidden=!(c&&c.torch)},400);
  nameWorker().catch(()=>{});return r};
scanLoop=async function(){const ov=$('#scanner');if(!ov||ov.hidden||!scanStream)return;if(pileWait){scanTimer=setTimeout(scanLoop,350);return}const v=ov.querySelector('video');
  try{const sig=sigFromVideo(v);const rd=await readCard(v).catch(()=>({})),{hit,nm}=rd;
    if(!ov.isConnected||ov.hidden)return;if(typeof ocScan==='function'&&await ocScan(rd)||!ov.isConnected||ov.hidden)return;
    if(hit){numVotes.push(hit);numVotes=numVotes.slice(-3)}
    // the tiny number is easy to misread, so trust it when it's read twice or the name agrees
    const numSure=hit&&(numVotes.filter(x=>x===hit).length>=2||nm);
    if(numSure&&!(hit===pileLast.hit&&Date.now()-pileLast.t<4000)){pileLast={hit,t:Date.now()};nameVotes=[];numVotes=[];navigator.vibrate?.(30);scanHitFx();await onScanHit({hit,no:nm?.no,sig});return}
    if(nm){nameVotes.push(nm.no);nameVotes=nameVotes.slice(-3);const p=byNo(nm.no);$('#scMsg').textContent=`Is that ${p.name}? Hold still…`;
      scanPrints(nm.no).catch(()=>{}); // start fetching his prints now, so the list is ready the moment the name is sure
      const sure=nameVotes.filter(n=>n===nm.no).length>=2||(nm.d===0&&nm.len>=4);
      if(sure&&!(pileLast.no===nm.no&&Date.now()-pileLast.t<4000)){pileLast={hit:'',no:nm.no,t:Date.now()};nameVotes=[];navigator.vibrate?.(30);scanHitFx();await onScanHit({no:nm.no,sig});return}}
    else if(!nameVotes.length)$('#scMsg').textContent='Looking for the card…'}catch(e){}
  scanTimer=setTimeout(scanLoop,300)};
function scanHitFx(){const b=$('#scanner .sc-card');if(!b)return;b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');sfx?.('tap')}
async function cardsFor(no,sig,msg){if(msg)msg.textContent=`It's ${byNo(no).name}! Finding your exact card…`;let L=[];try{L=await scanPrints(no)}catch(e){try{L=await tcg(`nationalPokedexNumbers:${no}`)}catch(_){}}
  const R=await rankScanned(L,sig);return {L:R?R.L:L,ranked:!!R,sure:!!R?.sure}}
async function onScanHit({hit,no,sig}){const msg=$('#scMsg'),go2=()=>setTimeout(scanLoop,300);lastBag=scanBag?{...scanBag,at:Date.now()}:null;scanBag=null;
  if(hit&&no){const q=parseQuery(hit);let L=[];try{L=await tcg(`number:"${q.num}" set.printedTotal:${q.tot}`)}catch(e){}if(!L.some(c=>c.nationalPokedexNumbers.includes(no)))hit=null}
  if(scanMode==='check'){const cb=scanCheckCb;msg.textContent=hit?`Found ${hit}!`:`It's ${byNo(no).name}!`;await wait(300);scanMode='add';scanCheckCb=null;closeScanner();cb&&cb(hit||byNo(no).name);return}
  if(scanMode==='shop'){await shopFound(hit,no,sig);go2();return}
  if(pileOn&&scanMode==='add'){if(hit)pileFound(hit);else{pileWait=true;const {L}=await cardsFor(no,sig,msg);pileFound(byNo(no).name,L)}go2();return}
  if(hit){msg.textContent=`Found ${hit}!`;await wait(300);closeScanner();$('#search').value=hit;find(hit);return}
  msg.textContent=`It's ${byNo(no).name}!`;await wait(250);closeScanner();$('#search').value=byNo(no).name;findScanned(no,sig)}
// show every print of that Pokémon, the most likely first. "Best match" (which the catch animation adds straight away)
// only when the evidence clearly points at one card; otherwise the closest few are marked and he taps his.
async function findScanned(no,sig){const out=$('#results'),title=$('#resTitle');title.hidden=false;title.textContent='Matching your card…';out.innerHTML='<div class="loading"><span class="ball"></span></div>';
  try{let L;try{L=await scanPrints(no)}catch(e){L=await tcg(`nationalPokedexNumbers:${no}`)}const R=await rankScanned(L,sig);found=R?R.L:L;
    if(!found.length){title.textContent='No cards found';out.innerHTML=manualHTML(no);return}
    title.textContent=R?.sure?'Is this your card?':R?'Is it one of these?':`${byNo(no).name} cards · tap yours`;
    out.innerHTML=`<div class="picks">${found.map(cardTile).join('')}</div>${manualHTML(no)}`;
    const P=[...out.querySelectorAll('.pick')];
    if(R?.sure){P[0]?.classList.add('best-match');P[0]?.insertAdjacentHTML('afterbegin','<span class="bm-tag">Best match</span>')}
    else if(R)P.slice(0,R.close).forEach(f=>{f.classList.add('close-match');f.insertAdjacentHTML('afterbegin','<span class="bm-tag">Close match</span>')})}
  catch(e){title.textContent='The card library isn\'t answering';out.innerHTML=`<p class="hint">Check the internet and try again.</p>${manualHTML(no)}`}}

/* ---------- finding his exact print ----------
   Every frame the camera reads adds its words to a bag: the attack and ability names, HP, the illustrator, the
   set total in the bottom corner, ex / V / VMAX. Each print of that Pokémon scores by how many of its own details
   are in the bag, and the colour fingerprint only breaks near-ties. Before, a 16×22 colour guess over the newest
   36 prints chose, and older prints were never even in the list. */
let scanBag=null,lastBag=null;
const SUF=/(?:^|\s)(ex|EX|GX|V|VMAX|VSTAR|BREAK|LV\.X|Prime|δ)(?:\s|$)/;
function bagAdd(words,H){const B=scanBag||(scanBag={t:new Map(),hp:new Set(),tot:new Set(),num:new Set(),n:0});B.n++;
  for(const w of words){const raw=(w.text||'').trim();if(!raw)continue;const k=normName(raw);if(k.length>=2&&w.confidence>10)B.t.set(k,(B.t.get(k)||0)+1);
    const y=w.bbox?w.bbox.y0/H:.5;
    // HP sits top right: "HP60", "60" (a multiple of 10 between 30 and 400)
    if(y<.2){const m=raw.replace(/[Oo]/g,'0').match(/^(?:HP)?(\d{2,3})$/i);if(m&&+m[1]%10===0&&+m[1]>=30&&+m[1]<=400)B.hp.add(m[1])}
    if(y>.6&&raw.includes('/')){const f=raw.replace(/[Oo]/g,'0').replace(/[Il|]/g,'1').match(/(\d{1,3})?\/(\d{2,3})/);if(f){B.tot.add(String(+f[2]));if(f[1]&&+f[1]>0)B.num.add(`${+f[1]}/${+f[2]}`)}}}
  return B}
const _fz=new Map();
function bagHas(B,w){const key=B.n+'|'+B.t.size+'|'+w;if(_fz.has(key))return _fz.get(key);let ok=B.t.has(w);
  if(!ok&&w.length>=5)for(const k of B.t.keys()){if(Math.abs(k.length-w.length)<=1&&editDist(k,w)<=(w.length>=8?2:1)){ok=true;break}}
  if(_fz.size>5000)_fz.clear();_fz.set(key,ok);return ok}
function printScore(c,B){if(!B)return 0;let s=0;const tot=String(c.set?.printedTotal||''),num=String(c.number||'').replace(/^0+(?=\d)/,'');
  if(B.num.has(`${num}/${tot}`))s+=100;else if(tot&&B.tot.has(tot))s+=22;
  if(c.hp&&B.hp.has(String(c.hp)))s+=18;
  for(const ph of [...(c.attacks||[]),...(c.abilities||[])].map(a=>a.name||'')){const W=ph.split(/\s+/).map(normName).filter(w=>w.length>=3);if(W.length)s+=16*(W.filter(w=>bagHas(B,w)).length/W.length)**2} // a whole attack name counts far more than one shared word ("Thunder")
  if(c.artist){const W=c.artist.split(/[\s.]+/).map(normName).filter(w=>w.length>=3);if(W.length)s+=12*W.filter(w=>bagHas(B,w)).length/W.length}
  const suf=((c.name||'').match(SUF)||[])[1],seen=['vmax','vstar','gx','break'].filter(k=>B.t.has(k));
  if(suf&&(B.t.has(normName(suf))||seen.includes(normName(suf))))s+=10;else if(!suf&&seen.length)s-=12;else if(suf&&/^(VMAX|VSTAR|GX)$/.test(suf)&&!seen.length)s-=6;
  return s}
// every print of a Pokémon with the details the scorer needs, kept a week in the browser's cache storage
// (not localStorage: a few Pikachu lists would fill the space his collection is saved in)
const SP_URL='https://pokedex.local/scanprints2/',spMem=new Map();
async function spCache(){try{return await caches.open('pokedex-scan-v1')}catch(e){return null}}
function scanPrints(no){if(spMem.has(no))return spMem.get(no);const p=(async()=>{const C=await spCache();try{const r=C&&await C.match(SP_URL+no);if(r){const c=await r.json();if(Date.now()-c.t<6048e5&&c.L?.length)return c.L}}catch(e){}
    // the library forgot the Pokédex number on some cards (Teal Mask Ogerpon ex 211/167), so ask by name as well
    const nm=byNo(no).name,q=/^[A-Za-z ]{4,}$/.test(nm)?`(nationalPokedexNumbers:${no} OR name:"*${nm}*")`:`nationalPokedexNumbers:${no}`,ours=c=>c.nationalPokedexNumbers?.length?c.nationalPokedexNumbers.includes(no):matchName(c.name)?.no===no;
    const L=[];for(let page=1;page<=3;page++){const j=await tcgTry(`${TCG}?q=${encodeURIComponent(q)}&orderBy=-set.releaseDate&page=${page}&pageSize=250&select=id,name,number,rarity,images,set,nationalPokedexNumbers,supertype,hp,attacks,abilities,artist`,4);
      if(!j)throw new Error('library');(j.data||[]).forEach(c=>{if(c.supertype==='Pokémon'&&ours(c))L.push({...c,nationalPokedexNumbers:c.nationalPokedexNumbers?.length?c.nationalPokedexNumbers:[no],attacks:(c.attacks||[]).map(a=>({name:a.name})),abilities:(c.abilities||[]).map(a=>({name:a.name})),set:{id:c.set?.id,name:c.set?.name,printedTotal:c.set?.printedTotal,total:c.set?.total,series:c.set?.series,releaseDate:c.set?.releaseDate,images:c.set?.images}})});
      if(page*250>=(j.totalCount||0)||!(j.data||[]).length)break}
    try{C&&await C.put(SP_URL+no,new Response(JSON.stringify({t:Date.now(),L}),{headers:{'content-type':'application/json'}}))}catch(e){}return L})();
  spMem.set(no,p);p.catch(()=>spMem.delete(no));return p}
// order the prints: what the camera read first, the colour fingerprint for near-ties. sure = one clear winner
async function rankScanned(cards,sig){if(!cards.length)return null;const B=lastBag&&Date.now()-lastBag.at<60000?lastBag:null;
  const S=cards.map((c,i)=>({c,i,t:printScore(c,B),d:null}));S.sort((a,b)=>b.t-a.t||a.i-b.i);
  if(sig){const top=S[0].t,pool=S.filter(x=>x.t>=top-20).slice(0,30);
    await Promise.all(pool.map(async x=>{const im=await loadCors(x.c.images?.small);if(!im)return;try{x.d=sigDist(sig,sigOf(im,0,0,im.naturalWidth,im.naturalHeight))}catch(e){}}))}
  const f=x=>x.t-(x.d==null?6:x.d*8);if(S.some(x=>x.d!=null)||B){S.sort((a,b)=>f(b)-f(a)||a.i-b.i)}else return null;
  const a=S[0],b=S[1],gap=b?f(a)-f(b):99;
  // sure: a read number that fits, or strong text evidence well ahead of the next print
  const sure=!b||a.t>=100&&(b.t<100)||a.t>=30&&gap>=10;
  return {L:S.map(x=>x.c),sure,close:Math.min(3,S.filter(x=>f(x)>=f(a)-10).length)||1}}
// get the text reader warm while he's on the Add page, so the first scan starts reading straight away (once a visit)
let ocrWarm=false;const _goSc=go;go=async function(i,...x){if(i===2&&!ocrWarm&&navigator.mediaDevices?.getUserMedia){ocrWarm=true;setTimeout(()=>ocrWorker().catch(()=>{ocrWarm=false}),1200)}return _goSc(i,...x)};
