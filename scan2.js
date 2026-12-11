/* scan2.js: whole-card scanning. Hold the card anywhere in the box: the camera reads the big name at the
   top (much easier than the tiny corner number) and, if it can, the number too. Then it picks his exact print
   by comparing the camera picture with every print of that Pokémon. Also a torch button where the phone allows.
   Modes share one loop: 'add' (normal), pile mode, 'check' (worth checker) and 'shop' (Shop mode).
   Motion (MeFit): the name strip glows on the --L clock while reading, the box border snaps green on a hit.
   Nothing fades. */

let ocrName=null,nameVotes=[],numVotes=[];
const NAME_STOP=/^(stage|basic|ex|gx|vmax|vstar|hp|mega|evolves|from|put|this|on|the|and|tera|ace|spec|trainer|pokemon|pokémon|lv|level|break|prime|legend|radiant|shiny|dark|light|team|rocket|s)$/i;
async function nameWorker(){if(ocrName)return ocrName;if(!window.Tesseract)await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
  ocrName=await Tesseract.createWorker('eng');await ocrName.setParameters({tessedit_char_whitelist:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzé'.- ",tessedit_pageseg_mode:'7'});return ocrName}
// map a part of the on-screen guide box (fractions of its width and height) onto the video frame
function boxCrop(v,fx0,fy0,fx1,fy1,outW,filter){const vw=v.videoWidth,vh=v.videoHeight;if(!vw)return null;const box=$('.sc-card').getBoundingClientRect(),vr=v.getBoundingClientRect();
  const s=Math.max(vr.width/vw,vr.height/vh),ox=(vr.width-vw*s)/2,oy=(vr.height-vh*s)/2,toV=(x,y)=>[(x-vr.left-ox)/s,(y-vr.top-oy)/s];
  const [sx,sy]=toV(box.left+box.width*fx0,box.top+box.height*fy0),[ex,ey]=toV(box.left+box.width*fx1,box.top+box.height*fy1);
  const w=Math.max(8,ex-sx),h=Math.max(8,ey-sy),cv=document.createElement('canvas');cv.width=outW;cv.height=Math.max(4,Math.round(outW*h/w));const g=cv.getContext('2d',{willReadFrequently:true});
  if(filter)g.filter=filter;g.drawImage(v,sx,sy,w,h,0,0,cv.width,cv.height);return cv}
// best Pokémon for the words the reader saw ("STAGE 1 Charmeleon" → Charmeleon)
function matchName(text){const W=(text||'').split(/[^A-Za-zé'.-]+/).map(w=>w.replace(/^[.'-]+|[.'-]+$/g,'')).filter(w=>w.length>=2&&!NAME_STOP.test(w));
  const tries=[];W.forEach((w,i)=>{if(w.length>=3)tries.push(w);if(W[i+1])tries.push(w+' '+W[i+1])});let best=null;
  for(const t of tries){const q=normName(t);if(q.length<3)continue;for(const p of DEX){const n=p._n||(p._n=normName(p.name));if(Math.abs(n.length-q.length)>2)continue;
      const d=editDist(q,n),ok=n.length<5?d===0:d<=Math.floor(n.length/4);if(ok&&(!best||d<best.d||d===best.d&&n.length>best.len))best={no:p.no,d,len:n.length}}}
  return best}
async function readName(v){const cv=boxCrop(v,.05,.025,.74,.11,720,'grayscale(1) contrast(1.6)');if(!cv)return null;const w=await nameWorker();
  const {data}=await w.recognize(cv);return matchName(data.text)}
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
const _osW=openScanner;openScanner=async function(){nameVotes=[];numVotes=[];const r=_osW();await wait(30);const ov=$('#scanner');
  if(ov&&!ov.querySelector('.sc-name')){ov.querySelector('.sc-card').insertAdjacentHTML('afterbegin','<span class="sc-name"></span>');
    const tip=ov.querySelector('.sc-tip');if(tip)tip.textContent='Hold the whole card in the box, in good light. I\'ll read its name.';
    ov.insertAdjacentHTML('beforeend','<button class="sc-torch" hidden aria-label="Torch">🔦</button>');
    ov.querySelector('.sc-torch').addEventListener('click',async e=>{const t=scanStream?.getVideoTracks()[0];if(!t)return;const on=!e.currentTarget.classList.contains('on');
      try{await t.applyConstraints({advanced:[{torch:on}]});e.currentTarget.classList.toggle('on',on)}catch(err){toast('The torch isn\'t available')}})}
  await r;setTimeout(()=>{const t=scanStream?.getVideoTracks()[0],c=t?.getCapabilities?.();const b=$('#scanner .sc-torch');if(b)b.hidden=!(c&&c.torch)},400);
  nameWorker().catch(()=>{});return r};
scanLoop=async function(){const ov=$('#scanner');if(!ov||ov.hidden||!scanStream)return;if(pileWait){scanTimer=setTimeout(scanLoop,350);return}const v=ov.querySelector('video');
  try{const sig=sigFromVideo(v);const [hit,nm]=await Promise.all([readCorner(v).catch(()=>null),readName(v).catch(()=>null)]);
    if(!ov.isConnected||ov.hidden)return;
    if(hit){numVotes.push(hit);numVotes=numVotes.slice(-3)}
    // the tiny number is easy to misread, so trust it when it's read twice or the name agrees
    const numSure=hit&&(numVotes.filter(x=>x===hit).length>=2||nm);
    if(numSure&&!(hit===pileLast.hit&&Date.now()-pileLast.t<4000)){pileLast={hit,t:Date.now()};nameVotes=[];numVotes=[];navigator.vibrate?.(30);scanHitFx();await onScanHit({hit,no:nm?.no,sig});return}
    if(nm){nameVotes.push(nm.no);nameVotes=nameVotes.slice(-3);const p=byNo(nm.no);$('#scMsg').textContent=`Is that ${p.name}? Hold still…`;
      const sure=nameVotes.filter(n=>n===nm.no).length>=2||(nm.d===0&&nm.len>=6);
      if(sure&&!(pileLast.no===nm.no&&Date.now()-pileLast.t<4000)){pileLast={hit:'',no:nm.no,t:Date.now()};nameVotes=[];navigator.vibrate?.(30);scanHitFx();await onScanHit({no:nm.no,sig});return}}
    else if(!nameVotes.length)$('#scMsg').textContent='Looking for the card…'}catch(e){}
  scanTimer=setTimeout(scanLoop,300)};
function scanHitFx(){const b=$('#scanner .sc-card');if(!b)return;b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');sfx?.('tap')}
async function cardsFor(no,sig,msg){if(msg)msg.textContent=`It's ${byNo(no).name}! Finding your exact card…`;let L=[];try{L=await tcg(`nationalPokedexNumbers:${no}`)}catch(e){}
  const R=await rankBySig(L,sig);return {L:R||L,ranked:!!R}}
async function onScanHit({hit,no,sig}){const msg=$('#scMsg'),go2=()=>setTimeout(scanLoop,300);
  if(hit&&no){const q=parseQuery(hit);let L=[];try{L=await tcg(`number:"${q.num}" set.printedTotal:${q.tot}`)}catch(e){}if(!L.some(c=>c.nationalPokedexNumbers.includes(no)))hit=null}
  if(scanMode==='check'){const cb=scanCheckCb;msg.textContent=hit?`Found ${hit}!`:`It's ${byNo(no).name}!`;await wait(300);scanMode='add';scanCheckCb=null;closeScanner();cb&&cb(hit||byNo(no).name);return}
  if(scanMode==='shop'){await shopFound(hit,no,sig);go2();return}
  if(pileOn&&scanMode==='add'){if(hit)pileFound(hit);else{pileWait=true;const {L}=await cardsFor(no,sig,msg);pileFound(byNo(no).name,L)}go2();return}
  if(hit){msg.textContent=`Found ${hit}!`;await wait(300);closeScanner();$('#search').value=hit;find(hit);return}
  msg.textContent=`It's ${byNo(no).name}!`;await wait(250);closeScanner();$('#search').value=byNo(no).name;findScanned(no,sig)}
// show every print of that Pokémon with the closest match to the camera picture first
async function findScanned(no,sig){const out=$('#results'),title=$('#resTitle');title.hidden=false;title.textContent='Matching your card…';out.innerHTML='<div class="loading"><span class="ball"></span></div>';
  try{let L=await tcg(`nationalPokedexNumbers:${no}`);const R=await rankBySig(L,sig);found=R||L;
    if(!found.length){title.textContent='No cards found';out.innerHTML=manualHTML(no);return}
    title.textContent=R?'Is this your card?':`${byNo(no).name} cards · tap yours`;
    out.innerHTML=`<div class="picks">${found.map(cardTile).join('')}</div>${manualHTML(no)}`;
    if(R){const f=out.querySelector('.pick');f?.classList.add('best-match');f?.insertAdjacentHTML('afterbegin','<span class="bm-tag">Best match</span>')}}
  catch(e){title.textContent='The card library isn\'t answering';out.innerHTML=`<p class="hint">Check the internet and try again.</p>${manualHTML(no)}`}}
