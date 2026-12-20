/* wow.js: the extra-special things.
   1 Is it worth grading? (photo → centring measured from the borders + a condition check)
   2 Rare version spotter (1st Edition, Shadowless and other old-card checks when he adds a vintage card)
   3 Pull memories (a photo, a voice note and a line of text on any card) + "On this day" on Home
   4 Trade matchmaker (swap QR codes, see who needs what)
   5 Dream packs (virtual packs earned with levels, real set odds, kept apart from his real cards)
   6 Collection report for grown-ups (print or save as PDF)
   7 Shop mode (scan cards in a shop: need it? got it? fair price?)
   Motion (MeFit): lines and handles snap on springs, the pack tears open behind a mask, dream cards flip
   only at the edge-on moment and slide off on Exit, memories rise in behind masks. Nothing fades. */

const KIDDB=location.pathname.includes('/kid/')?'kid:':'';
let wowNo=0;const _wowbhW=backHTML;backHTML=function(p){wowNo=p.no;const h=_wowbhW(p);if(!(own[p.no]||[]).length)return h;
  const o=topCard(p.no),m=o&&memOf(o.id);
  return h+`<div class="wow-row"><button class="vr-door" data-fn="openMemoryForCard"><span class="vr-di">${m?'💭':'📸'}</span><span><b>${m?'My memory':'Add a memory'}</b><small>${m?esc(m.text||'Tap to see it'):'A photo or voice note of this pull'}</small></span><span class="chev">›</span></button>
    <button class="vr-door" data-fn="openGradeForCard"><span class="vr-di">🔬</span><span><b>Is it worth grading?</b><small>Check how well centred it is</small></span><span class="chev">›</span></button></div>`};
const wowCard=()=>{const o=topCard(wowNo);return o?{...o,no:wowNo}:null};

/* ================= 1 · Is it worth grading? ================= */
function openGradeForCard(){const c=wowCard();if(c)openGrade(c)}
function openGrade(c){openSheet('Is it worth grading?',body=>{
  body.innerHTML=`<p class="sub">Grading companies give cards a score out of 10. A high score can make a card worth much more. One big part of the score is <b>centring</b>: are the borders the same size on each side?</p>
    <div class="gr-card"><span class="gr-th">${cardImg(c)}</span><span><b>${esc(c.name)}</b><small>${esc(c.set||'')}${c.number?' · '+esc(c.number):''}</small><small id="grVal"></small></span></div>
    <label class="cta gr-snap">📷 Take a photo of the card<input type="file" accept="image/*" capture="environment" hidden></label>
    <p class="hint">Put the card flat on a dark table, take the photo from straight above, and fill the screen with it.</p><div id="grOut"></div>`;
  waitPrices([c.id]).then(()=>{const g=priceOf(c.id),el=body.querySelector('#grVal');if(el&&g!=null)el.textContent=`Worth about ${fmtGBP(g)} ungraded`});
  body.querySelector('input[type=file]').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const im=new Image();im.onload=()=>gradeMeasure(im,c,body.querySelector('#grOut'));im.src=URL.createObjectURL(f)})})}
function edgeGuess(im){const W=360,H=Math.round(W*im.naturalHeight/im.naturalWidth),cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,W,H);
  const d=g.getImageData(0,0,W,H).data,px=(x,y)=>{const i=(y*W+x)*4;return [d[i],d[i+1],d[i+2]]};
  const prof=(n,at)=>{const P=[];for(let k=0;k<n;k++){const s=[0,0,0];let c=0;for(let o=-6;o<=6;o+=2){const v=at(k,o);if(v){s[0]+=v[0];s[1]+=v[1];s[2]+=v[2];c++}}P.push(s.map(x=>x/(c||1)))}return P};
  const row=prof(W,(x,o)=>px(x,Math.min(H-1,Math.max(0,Math.round(H/2)+o*4)))),col=prof(H,(y,o)=>px(Math.min(W-1,Math.max(0,Math.round(W/2)+o*4)),y));
  const grad=P=>P.map((_,i)=>i<2||i>P.length-3?0:Math.abs(P[i+2][0]-P[i-2][0])+Math.abs(P[i+2][1]-P[i-2][1])+Math.abs(P[i+2][2]-P[i-2][2]));
  const arg=(G,a,b)=>{a=Math.max(0,Math.round(a));b=Math.min(G.length-1,Math.round(b));let m=a;for(let i=a;i<=b;i++)if(G[i]>G[m])m=i;return m};
  const gr=grad(row),gc=grad(col),L=arg(gr,0,W*.3),R=arg(gr,W*.7,W-1),T=arg(gc,0,H*.3),B=arg(gc,H*.7,H-1),w=R-L,h=B-T;
  const iL=arg(gr,L+w*.02,L+w*.14),iR=arg(gr,R-w*.14,R-w*.02),iT=arg(gc,T+h*.02,T+h*.12),iB=arg(gc,B-h*.12,B-h*.02);
  return {W,H,x:[L,iL,iR,R].map(v=>v/W),y:[T,iT,iB,B].map(v=>v/H)}}
function gradeMeasure(im,c,out){const E=edgeGuess(im);
  out.innerHTML=`<div class="sec">Check the lines</div><p class="hint">Drag the lines if they're not right. <b class="gr-o">Orange</b> = the card's outside edge. <b class="gr-i">Blue</b> = where the border ends and the picture frame starts.</p>
    <div class="gr-stage"><img src="${im.src}" alt="">${E.x.map((v,i)=>`<i class="gr-l v ${i===0||i===3?'o':'i'}" data-a="x" data-k="${i}" style="--p:${v*100}%"></i>`).join('')}${E.y.map((v,i)=>`<i class="gr-l h ${i===0||i===3?'o':'i'}" data-a="y" data-k="${i}" style="--p:${v*100}%"></i>`).join('')}</div>
    <div class="gr-res"></div>
    <div class="sec">Look closely at the card</div><div class="gr-checks">${[['corners','Are all 4 corners sharp, not bent or round?'],['edges','Are the edges clean, with no white chips?'],['surface','Is the front free of scratches, dents and marks?']].map(([k,q])=>`<div class="gr-q" data-q="${k}"><span>${q}</span><button data-v="1">Yes</button><button data-v="0">No</button></div>`).join('')}</div>
    <div class="gr-verdict"></div>`;
  const st=out.querySelector('.gr-stage'),ans={};
  const calc=()=>{const v=a=>[...st.querySelectorAll(`.gr-l[data-a=${a}]`)].map(l=>parseFloat(l.style.getPropertyValue('--p'))/100),X=v('x'),Y=v('y');
    const lr=[X[1]-X[0],X[3]-X[2]],tb=[Y[1]-Y[0],Y[3]-Y[2]],pc=a=>{const s=a[0]+a[1];if(s<=0)return 100;return Math.round(Math.max(a[0],a[1])/s*100)},LR=pc(lr),TB=pc(tb),worst=Math.max(LR,TB);
    const gradeC=worst<=55?10:worst<=60?9:worst<=65?8:worst<=70?7:worst<=80?6:5;
    out.querySelector('.gr-res').innerHTML=`<div class="gr-m"><span>Left / right</span><b>${LR}/${100-LR}</b></div><div class="gr-m"><span>Top / bottom</span><b>${TB}/${100-TB}</b></div><div class="gr-m big"><span>Centring could get up to</span><b>${gradeC}<small>/10</small></b></div>`;
    const g=priceOf(c.id),done=['corners','edges','surface'].every(k=>k in ans),bad=['corners','edges','surface'].filter(k=>ans[k]===0);
    out.querySelector('.gr-verdict').innerHTML=!done?'<p class="hint">Answer the 3 questions to get a verdict.</p>':
      (gradeC>=9&&!bad.length&&g!=null&&g>=30)?`<div class="gr-v good">🏆 This could be worth grading! It's well centred and looks clean. Ask a grown-up: grading costs money, so it's best for cards worth more than about £30.</div>`:
      (gradeC>=9&&!bad.length)?`<div class="gr-v ok">✨ Great condition! It's well centred, but the card isn't worth enough yet for grading to pay off. Keep it in a sleeve.</div>`:
      `<div class="gr-v">🛡️ Probably not worth grading${bad.length?`: check the ${bad.join(' and ')}`:': the borders are a bit uneven'}. It's still a great card, so keep it safe!</div>`};
  st.addEventListener('pointerdown',e=>{const l=e.target.closest('.gr-l');if(!l)return;e.preventDefault();l.setPointerCapture(e.pointerId);l.classList.add('drag');
    const mv=ev=>{const r=st.getBoundingClientRect(),p=l.dataset.a==='x'?(ev.clientX-r.left)/r.width:(ev.clientY-r.top)/r.height;l.style.setProperty('--p',Math.max(0,Math.min(1,p))*100+'%');calc()};
    const up=()=>{l.classList.remove('drag');l.removeEventListener('pointermove',mv);l.removeEventListener('pointerup',up)};l.addEventListener('pointermove',mv);l.addEventListener('pointerup',up)});
  out.querySelector('.gr-checks').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const q=b.closest('.gr-q');ans[q.dataset.q]=+b.dataset.v;q.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));calc()});
  calc();out.scrollIntoView({behavior:RM?'auto':'smooth'})}

/* ================= 2 · Rare version spotter ================= */
const FIRST_ED=['base1','base2','base3','base5','gym1','gym2','neo1','neo2','neo3','neo4'];
async function versionCheck(card,force){if(!card||!FIRST_ED.includes(card.setId))return;prof.vchk=prof.vchk||{};if(prof.vchk[card.id]&&!force)return;
  if(!force){await wait(3000);for(let i=0;i<40&&(busy||catching||(typeof celebBusy!=='undefined'&&celebBusy)||$('.tz-found'));i++)await wait(400)}
  const j=await tcgTry(`${TCG}?q=${encodeURIComponent(`id:"${card.id}"`)}&select=id,tcgplayer`,2),tp=j?.data?.[0]?.tcgplayer?.prices||{};
  const pf=Object.entries(tp).find(([k])=>/^1stEdition/.test(k))?.[1],pu=Object.entries(tp).find(([k])=>/^unlimited/.test(k))?.[1];
  const v=x=>x&&(x.market||x.mid)?fmtGBP(Math.round((x.market||x.mid)*USD_GBP*100)/100):null,vf=v(pf),vu=v(pu);
  openSheet('Check this card!',body=>{body.innerHTML=`<div class="rv-hero"><span>🔎</span><div><b>${esc(card.name)} is from ${esc(card.set)}</b><small>Some copies of this old set are much rarer. Let's check yours!</small></div></div>
    <div class="rv-step"><div class="rv-pic first"><i></i></div><div><b>1st Edition stamp</b><p>Look just under the bottom-left corner of the picture. Is there a small black circle with a <b>1</b> and the word EDITION?</p>${vf?`<p class="rv-val">1st Edition: about <b>${vf}</b>${vu?` · normal: about ${vu}`:''}</p>`:''}
      <div class="rv-btns"><button class="ghost" data-a="first1">Yes, it has it!</button><button class="ghost" data-a="first0">No stamp</button></div></div></div>
    ${card.setId==='base1'?`<div class="rv-step"><div class="rv-pic shadow"><i></i></div><div><b>Shadowless</b><p>Look at the right side of the picture's frame. Very early Base Set cards have <b>no grey shadow</b> there. Those are called "Shadowless" and are worth a lot more.</p><div class="rv-btns"><button class="ghost" data-a="sh1">No shadow!</button><button class="ghost" data-a="sh0">It has a shadow</button></div></div></div>`:''}
    <p class="hint">Not sure? Ask a grown-up to have a look, or show it at a card shop.</p>`;
    body.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;prof.vchk={...(prof.vchk||{}),[card.id]:prof.vchk?.[card.id]||{}};const r=prof.vchk[card.id];
      if(a==='first1'||a==='first0')r.first=a==='first1';if(a==='sh1'||a==='sh0')r.shadowless=a==='sh1';save2();b.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
      if(a==='first1'){for(const n in own)own[n].forEach(c=>{if(sameCard(c,card)){c.sp=[...new Set([...(c.sp||[]),'first'])]}});save();toast('Wow! A 1st Edition card! ⭐');sfx?.('bingo')}
      if(a==='sh1'){toast('A Shadowless card! Keep it super safe 🛡️');sfx?.('bingo')}})})}
function oldCardsToCheck(){const seen=new Set(),L=[];for(const n in own)own[n].forEach(c=>{if(FIRST_ED.includes(c.setId)&&!seen.has(c.id)){seen.add(c.id);L.push({...c,no:+n})}});return L}
const _wowacW=afterCatch;afterCatch=async function(p,card,lb,la){const r=await _wowacW(p,card,lb,la);versionCheck(card);return r};
if(typeof pileSummary==='function'){const _wowpsW=pileSummary;pileSummary=function(){const L=pileList.slice();_wowpsW();setTimeout(()=>L.forEach(x=>versionCheck(x.card)),4000)}}
if(typeof openTreasures==='function'){const _wowotW=openTreasures;openTreasures=function(){_wowotW();setTimeout(()=>{const b=$('#sheet .sh-body'),L=oldCardsToCheck();if(!b||!L.length||b.querySelector('.rv-door'))return;
  b.querySelector('.tz')?.insertAdjacentHTML('beforeend',`<button class="vr-door rv-door" data-fn="openOldCards"><span class="vr-di">🔎</span><span><b>Check my old cards</b><small>${L.length} vintage card${L.length===1?'':'s'} could be a rare version</small></span><span class="chev">›</span></button>`)},150)}}
function openOldCards(){openSheet('Check my old cards',body=>{const L=oldCardsToCheck();body.innerHTML=`<p class="sub">Cards from the first sets (1999 to 2002) can be rare 1st Edition or Shadowless copies. Tap one to check it.</p><div class="cgrid">${L.map((c,i)=>`<button class="cthumb" data-i="${i}">${cardImg(c)}<span>${prof.vchk?.[c.id]?'✓ ':''}${esc(c.name)}</span></button>`).join('')}</div>`;
  body.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)versionCheck(L[+b.dataset.i],true)})})}

/* ================= 3 · Pull memories + On this day ================= */
const MEM_KEY='pokedex.mem.v1';let MEM={};try{MEM=JSON.parse(localStorage.getItem(MEM_KEY)||'{}')}catch(e){}
const memOf=id=>MEM[id];const saveMem=()=>{try{localStorage.setItem(MEM_KEY,JSON.stringify(MEM))}catch(e){}};
function memDB(){return new Promise((res,rej)=>{const r=indexedDB.open(KIDDB+'pokedex-memories',1);r.onupgradeneeded=()=>r.result.createObjectStore('m');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function memPut(k,v){const db=await memDB();return new Promise((res,rej)=>{const t=db.transaction('m','readwrite');t.objectStore('m').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})}
async function memGet(k){const db=await memDB();return new Promise(res=>{const r=db.transaction('m').objectStore('m').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)})}
async function memDel(k){const db=await memDB();return new Promise(res=>{const t=db.transaction('m','readwrite');t.objectStore('m').delete(k);t.oncomplete=res;t.onerror=res})}
function shrinkPhoto(file){return new Promise(res=>{const im=new Image();im.onload=()=>{const k=Math.min(1,900/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement('canvas');cv.width=im.naturalWidth*k;cv.height=im.naturalHeight*k;
  cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);cv.toBlob(b=>res(b),'image/jpeg',.8)};im.onerror=()=>res(null);im.src=URL.createObjectURL(file)})}
function openMemoryForCard(){const c=wowCard();if(c)openMemory(c)}
function openMemory(c){const m=MEM[c.id]||{text:'',date:c.date||new Date().toISOString()};let rec=null,chunks=[],urls=[];
  openSheet(MEM[c.id]?'My memory':'Add a memory',async body=>{const photo=MEM[c.id]?.photo?await memGet(c.id+':p'):null,voice=MEM[c.id]?.voice?await memGet(c.id+':v'):null;
    const u=b=>{if(!b)return '';const x=URL.createObjectURL(b);urls.push(x);return x};
    body.innerHTML=`<div class="mm-card"><span class="mm-th">${cardImg(c)}</span><span><b>${esc(c.name)}</b><small>Added ${new Date(c.date||Date.now()).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</small></span></div>
      <div class="mm-photo">${photo?`<img src="${u(photo)}" alt="">`:'<span>📸</span>'}<label class="ghost">${photo?'Change photo':'Add a photo of the moment'}<input type="file" accept="image/*" hidden id="mmPh"></label></div>
      <div class="sec">Voice note</div><div class="mm-voice">${voice?`<audio controls src="${u(voice)}"></audio>`:''}${window.MediaRecorder?`<button class="ghost" id="mmRec">🎙️ ${voice?'Record again':'Record 10 seconds'}</button>`:'<p class="hint">Voice notes aren\'t available on this device.</p>'}</div>
      <div class="sec">What happened?</div><textarea id="mmTx" class="search mm-tx" maxlength="200" placeholder="Opened it with Grandad on my birthday!">${esc(m.text||'')}</textarea>
      <button class="cta" id="mmSave">Save my memory</button>${MEM[c.id]?'<button class="ghost mm-del" id="mmDel">Delete this memory</button>':''}<p class="hint">Memories stay on this phone only.</p>`;
    let newPhoto=null,newVoice=null;
    body.querySelector('#mmPh').onchange=async e=>{const f=e.target.files[0];if(!f)return;newPhoto=await shrinkPhoto(f);if(newPhoto)body.querySelector('.mm-photo').firstElementChild.outerHTML=`<img src="${u(newPhoto)}" alt="">`};
    body.querySelector('#mmRec')?.addEventListener('click',async e=>{const b=e.currentTarget;if(rec){rec.stop();return}
      try{const s=await navigator.mediaDevices.getUserMedia({audio:true});chunks=[];rec=new MediaRecorder(s);rec.ondataavailable=ev=>chunks.push(ev.data);
        rec.onstop=()=>{s.getTracks().forEach(t=>t.stop());newVoice=new Blob(chunks,{type:rec.mimeType||'audio/mp4'});rec=null;b.textContent='🎙️ Record again';b.classList.remove('on');
          const v=body.querySelector('.mm-voice');v.querySelector('audio')?.remove();v.insertAdjacentHTML('afterbegin',`<audio controls src="${u(newVoice)}"></audio>`)};
        rec.start();b.textContent='⏹️ Stop (10 s max)';b.classList.add('on');setTimeout(()=>{if(rec&&rec.state==='recording')rec.stop()},10000)}catch(err){toast('Allow the microphone to record a voice note')}});
    body.querySelector('#mmSave').onclick=async()=>{const rec2={...m,text:body.querySelector('#mmTx').value.trim(),photo:!!(newPhoto||MEM[c.id]?.photo),voice:!!(newVoice||MEM[c.id]?.voice),no:c.no,name:c.name};
      try{if(newPhoto)await memPut(c.id+':p',newPhoto);if(newVoice)await memPut(c.id+':v',newVoice)}catch(e){toast('Couldn\'t save the photo or sound on this phone');return}
      MEM[c.id]=rec2;saveMem();sfx?.('pop');toast('Memory saved 💭');closeSheet()};
    body.querySelector('#mmDel')?.addEventListener('click',async()=>{await memDel(c.id+':p');await memDel(c.id+':v');delete MEM[c.id];saveMem();toast('Memory deleted');closeSheet()})})}
// On this day: cards added on today's date in an earlier year
function onThisDay(){const d=new Date(),md=String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),y=d.getFullYear();
  return allCards().filter(c=>c.date&&c.date.slice(5,10)===md&&+c.date.slice(0,4)<y)}
const _wowrhW=renderHome;renderHome=function(){_wowrhW();const L=onThisDay(),hb=$('#v-home .cta');$('#otd')?.remove();if(!L.length||!hb)return;const c=L.find(x=>MEM[x.id])||L[0],yrs=new Date().getFullYear()-+c.date.slice(0,4);
  hb.insertAdjacentHTML('afterend',`<button class="otd" id="otd"><span class="otd-th">${cardImg(c)}</span><span><small>On this day · ${yrs} year${yrs===1?'':'s'} ago</small><b>You got ${esc(c.name)}!</b>${MEM[c.id]?.text?`<em>"${esc(MEM[c.id].text)}"</em>`:''}</span><span class="chev">›</span></button>`);
  $('#otd').onclick=()=>openMemory(c)};

/* ================= 4 · Trade matchmaker ================= */
const bitsOf=S=>{const b=new Uint8Array(129);S.forEach(n=>{if(n>0&&n<=1032)b[(n-1)>>3]|=1<<((n-1)&7)});let s='';b.forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const setOf=b64=>{const s=atob(b64.replace(/-/g,'+').replace(/_/g,'/')),S=new Set();for(let i=0;i<s.length;i++)for(let k=0;k<8;k++)if(s.charCodeAt(i)&(1<<k))S.add(i*8+k+1);return S};
function matchPayload(){const owned=Object.keys(own).filter(n=>has(+n)).map(Number),sp=[...new Set(spares().map(c=>c.no))],w=Object.keys(wish).map(Number).filter(n=>!has(n));
  return `PKDXM1:${(prof.name||'Trainer').replace(/[|:]/g,'').slice(0,20)}|${bitsOf(owned)}|${bitsOf(sp)}|${bitsOf(w)}`}
function openMatch(){openSheet('Trade matchmaker',body=>{body.innerHTML=`<p class="sub">Swap codes with a friend who has this app. It shows which of their spares you need, and which of yours they need.</p>
  <div class="trade-big"><button class="tbig give" id="mmShow"><b>Show my code</b><span>Your friend scans it</span></button><button class="tbig get" id="mmScan"><b>Scan their code</b><span>See your matches</span></button></div>`;
  body.querySelector('#mmShow').onclick=async()=>{try{await loadLib('vendor/qrcode.js?v=1','qrcode')}catch(e){toast('Couldn\'t load the code maker');return}
    openSheet('My matchmaker code',b=>{const q=qrcode(0,'L');q.addData(matchPayload());q.make();b.innerHTML=`<div class="qr-card ws-qr"><div class="qr">${q.createSvgTag({cellSize:4,margin:2,scalable:true})}</div><small>Ask your friend to tap "Scan their code"</small></div><p class="hint">It only shares which Pokémon you have, your spares and your wish list.</p>`})};
  body.querySelector('#mmScan').onclick=()=>qrScan(t=>{if(!t.startsWith('PKDXM1:')){toast('That\'s not a matchmaker code');return false}showMatches(t);return true})})}
let qrStream=null,qrTimer=0;
async function qrScan(onCode){let ov=$('#mmScanOv');if(!ov){ov=document.createElement('div');ov.id='mmScanOv';ov.className='scanner';
    ov.innerHTML=`<video playsinline muted autoplay></video><div class="sc-frame"><div class="qr-box"></div></div><div class="sc-msg">Point at your friend's code</div><button class="sc-close" aria-label="Close camera">×</button>`;document.body.appendChild(ov);ov.querySelector('.sc-close').onclick=qrClose}
  ov.hidden=false;ov.style.clipPath='circle(150% at 50% 50%)';
  try{await loadLib('vendor/jsQR.js?v=1','jsQR');qrStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});const v=ov.querySelector('video');v.srcObject=qrStream;await v.play()}
  catch(e){ov.querySelector('.sc-msg').textContent='The camera isn\'t available. Allow camera access in your settings.';return}
  const v=ov.querySelector('video'),cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true});
  const tick=()=>{if(ov.hidden||!qrStream)return;if(v.videoWidth){cv.width=Math.min(800,v.videoWidth);cv.height=Math.round(cv.width*v.videoHeight/v.videoWidth);g.drawImage(v,0,0,cv.width,cv.height);
      const r=jsQR(g.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height);if(r&&r.data&&onCode(r.data)){navigator.vibrate?.(30);qrClose();return}}qrTimer=setTimeout(tick,250)};tick()}
function qrClose(){clearTimeout(qrTimer);qrStream?.getTracks().forEach(t=>t.stop());qrStream=null;const ov=$('#mmScanOv');if(ov)ov.hidden=true}
function showMatches(t){const [nm,o,s,w]=t.slice(7).split('|');const theirOwn=setOf(o),theirSp=setOf(s),theirWish=setOf(w);
  const mySp=new Set(spares().map(c=>c.no)),iNeed=[...theirSp].filter(n=>!has(n)&&byNo(n)).sort((a,b)=>!!wish[b]-!!wish[a]||a-b),theyNeed=[...mySp].filter(n=>!theirOwn.has(n)&&byNo(n)).sort((a,b)=>theirWish.has(b)-theirWish.has(a)||a-b);
  const mon=(n,star)=>`<span class="mt-m ${star?'star':''}"><img src="${ART(n)}" alt=""><small>${star?'★ ':''}${esc(byNo(n).name)}</small></span>`;
  openSheet('Matches with '+nm,body=>{body.innerHTML=`<div class="dp-sum"><b>${iNeed.length}</b><span>of ${esc(nm)}'s spares you need</span><b>${theyNeed.length}</b><span>of your spares ${esc(nm)} needs</span></div>
    ${iNeed.length&&theyNeed.length?`<div class="mt-perfect">🤝 You could swap ${Math.min(iNeed.length,theyNeed.length)} card${Math.min(iNeed.length,theyNeed.length)===1?'':'s'} and you'd both get new Pokémon!</div>`:''}
    <div class="sec">You need from ${esc(nm)}</div>${iNeed.length?`<div class="mt-grid">${iNeed.map(n=>mon(n,wish[n])).join('')}</div>`:'<p class="hint">None of their spares are new for you.</p>'}
    <div class="sec">${esc(nm)} needs from you</div>${theyNeed.length?`<div class="mt-grid">${theyNeed.map(n=>mon(n,theirWish.has(n))).join('')}</div>`:'<p class="hint">None of your spares are new for them.</p>'}
    <p class="hint">★ = on a wish list. Use the Fair trade meter to check a swap is fair.</p><button class="vr-door" data-fn="openFairTrade"><span class="vr-di">⚖️</span><span><b>Fair trade meter</b><small>Weigh up a swap</small></span><span class="chev">›</span></button>`})}

/* ================= 5 · Dream packs ================= */
const DREAM_KEY='pokedex.dream.v1',DSET_KEY='pokedex.dreamset.v1';let DREAM={cards:{},lvUsed:0,day:'',opened:0};try{DREAM={...DREAM,...JSON.parse(localStorage.getItem(DREAM_KEY)||'{}')}}catch(e){}
const saveDream=()=>{try{localStorage.setItem(DREAM_KEY,JSON.stringify(DREAM))}catch(e){}};
const lvNow=()=>lvOf(xpOf(albums()));
const dreamPacks=()=>Math.max(0,lvNow()-1-DREAM.lvUsed)+(DREAM.day!==today()?1:0);
async function dreamSet(id){let C={};try{C=JSON.parse(localStorage.getItem(DSET_KEY)||'{}')}catch(e){}if(C[id]&&Date.now()-C[id].t<6048e5)return C[id].L;
  const L=[];for(let page=1;page<=2;page++){const j=await tcgTry(`${TCG}?q=${encodeURIComponent(`set.id:${id}`)}&pageSize=250&page=${page}&select=id,name,rarity,number,supertype,nationalPokedexNumbers`,4);if(!j)return null;
    (j.data||[]).forEach(c=>L.push([c.id,c.name,c.rarity||'Common',(c.nationalPokedexNumbers||[])[0]||0]));if((j.data||[]).length<250)break}
  const keep=Object.fromEntries(Object.entries(C).sort((a,b)=>b[1].t-a[1].t).slice(0,3));keep[id]={t:Date.now(),L};try{localStorage.setItem(DSET_KEY,JSON.stringify(keep))}catch(e){}return L}
const RARE_W=[[/special illustration/i,3],[/hyper|mega hyper|secret|rainbow|gold/i,1.2],[/illustration rare/i,6],[/ultra|full art/i,6],[/double rare|rare holo (v|ex|gx)|\bex\b/i,15],[/^rare( holo)?$/i,68.8]];
function buildPack(L){const pick=A=>A[Math.floor(Math.random()*A.length)];const C=L.filter(c=>/^common$/i.test(c[2])),U=L.filter(c=>/^uncommon$/i.test(c[2])),R=L.filter(c=>!/^(common|uncommon)$/i.test(c[2]));
  const out=[];for(let i=0;i<4;i++)out.push(pick(C.length?C:L));for(let i=0;i<3;i++)out.push(pick(U.length?U:L));for(let i=0;i<2;i++)out.push(pick(Math.random()<.85?[...C,...U]:R.length?R:L));
  const pools=RARE_W.map(([re,w])=>[R.filter(c=>re.test(c[2])),w]).filter(p=>p[0].length),tot=pools.reduce((s,p)=>s+p[1],0);let r=Math.random()*tot,rare=null;
  for(const [p,w] of pools){if((r-=w)<=0){rare=pick(p);break}}out.push(rare||pick(R.length?R:L));return out}
const dImgPT=id=>{const [s,n]=id.split(/-(?=[^-]+$)/);return `https://images.pokemontcg.io/${s}/${n}.png`};
// the card library shows a plain card back for cards it has no picture of yet (newest sets), so each
// dream card's picture is checked, and TCGdex (another free card library) fills any gaps.
const dImg=id=>DREAM.img?.[id]||dImgPT(id);
const dImgBig=id=>{const u=dImg(id);return /tcgdex/.test(u)?u.replace(/\/low\.webp$/,'/high.webp'):u.replace(/\.png$/,'_hires.png')};
// a missing picture comes back as 404 with a card back in it, so ask for the status (HEAD skips the picture cache)
async function dPicOK(u){try{const r=await fetch(u,{method:'HEAD',mode:'cors',cache:'no-store'});return r.status!==404}catch(e){return true}}
const DTDX_KEY='pokedex.dreamtdx.v1';
async function dTdxSet(name){let C={};try{C=JSON.parse(localStorage.getItem(DTDX_KEY)||'{}')}catch(e){}if(C[name]&&Date.now()-C[name].t<6048e5)return C[name].M;
  const get=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}};
  const L=await get(`https://api.tcgdex.net/v2/en/sets?name=eq:${encodeURIComponent(name)}`);if(!Array.isArray(L)||!L.length)return null;
  const d=await get(`https://api.tcgdex.net/v2/en/sets/${encodeURIComponent(L[L.length-1].id)}`);if(!d||!Array.isArray(d.cards))return null;
  const M={};d.cards.forEach(c=>{if(c.image)M[String(parseInt(c.localId,10)||c.localId)]=c.image+'/low.webp'});
  C[name]={t:Date.now(),M};try{localStorage.setItem(DTDX_KEY,JSON.stringify(C))}catch(e){}return M}
async function dreamPics(s,P){DREAM.img=DREAM.img||{};const ids=[...new Set(P.map(c=>c[0]))].filter(id=>!DREAM.img[id]);let Mp;
  await Promise.all(ids.map(async id=>{if(await dPicOK(dImgPT(id)))return;
    Mp=Mp||dTdxSet(s.name);const M=await Mp,n=id.split(/-(?=[^-]+$)/)[1],u=M&&(M[String(parseInt(n,10)||n)]);if(u)DREAM.img[id]=u}));saveDream()}
const dBig=c=>!/^(common|uncommon|rare)$/i.test(c[2]);
function openDream(){openSheet('Dream packs',async body=>{const n=dreamPacks(),got=Object.keys(DREAM.cards).length;
  body.innerHTML=`<div class="dr-hero"><div class="dr-pack sm"><i></i></div><div><b>${n} dream pack${n===1?'':'s'} to open</b><small>You get one every day, and one for every level. Dream cards go in your Dream binder, not your real Pokédex.</small></div></div>
    <div class="sec">Pick a set to open</div><div id="drSets"><p class="hint vt-load">Finding sets…</p></div>
    <button class="vr-door" data-fn="openDreamBinder"><span class="vr-di">📘</span><span><b>My Dream binder</b><small>${got} dream card${got===1?'':'s'} · ${DREAM.opened} packs opened</small></span><span class="chev">›</span></button>`;
  const S=await recentSets(),box=body.querySelector('#drSets');if(!box.isConnected)return;if(!S){box.innerHTML='<p class="hint">Couldn\'t reach the card library. Try again in a moment.</p>';return}
  box.innerHTML=`<div class="dr-sets">${S.slice(0,8).map(s=>`<button class="dr-set" data-s="${esc(s.id)}" ${n?'':'disabled'}>${s.logo?`<img src="${esc(s.logo)}" alt="" onerror="this.replaceWith(document.createTextNode('${esc(s.name).replace(/'/g,'')}'))">`:esc(s.name)}<small>${esc(s.name)}</small></button>`).join('')}</div>${n?'':'<p class="hint">No packs right now. Come back tomorrow, or level up to earn one!</p>'}`;
  box.onclick=async e=>{const b=e.target.closest('.dr-set');if(!b||b.disabled)return;b.classList.add('busy');const s=S.find(x=>x.id===b.dataset.s),L=await dreamSet(s.id);b.classList.remove('busy');
    if(!L||!L.length){toast('Couldn\'t open that set. Try another');return}if(!dreamPacks())return;
    b.classList.add('busy');const P=buildPack(L);await dreamPics(s,P);b.classList.remove('busy');if(!dreamPacks())return;
    if(DREAM.day!==today())DREAM.day=today();else DREAM.lvUsed++;DREAM.opened++;saveDream();dreamOpen(s,P)}})}
function dreamOpen(s,P){const ov=document.createElement('div');ov.className='dr-ov';ov.innerHTML=`<div class="dr-rays"></div><div class="dr-pack big" style="--logo:url('${esc(s.logo)}')"><span class="dr-top"></span><i></i><b>${esc(s.name)}</b></div><p class="dr-hint">Tap the pack to open it!</p>`;
  document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('on');let k=-1;const newOnes=new Set();
  const step=async()=>{if(k===-1){k=-2;ov.querySelector('.dr-pack').classList.add('torn');sfx?.('ball');await wait(RM?0:560);ov.querySelector('.dr-pack').remove();ov.querySelector('.dr-hint').textContent='Tap to see each card';
      ov.insertAdjacentHTML('beforeend',`<div class="dr-stack">${P.map((c,i)=>({c,i})).reverse().map(({c,i})=>`<div class="dr-c ${dBig(c)?'big':''}" data-k="${i}" style="--i:${i}"><div class="dr-in"><span class="dr-back"></span><img src="${dImg(c[0])}" alt="${esc(c[1])}"></div></div>`).join('')}</div>`);k=0;return}
    if(k<0||k>=P.length)return;const el=ov.querySelector(`.dr-c[data-k="${k}"]`),c=P[k];
    if(!el.classList.contains('shown')){el.classList.add('shown');if(!DREAM.cards[c[0]]){DREAM.cards[c[0]]=1;newOnes.add(c[0])}else DREAM.cards[c[0]]++;saveDream();
      if(dBig(c)){sfx?.('bingo');navigator.vibrate?.([30,40,30])}else sfx?.('tap');return}
    el.classList.add('gone');k++;if(k<P.length)return;await wait(RM?0:300);
    ov.querySelector('.dr-stack')?.remove();ov.querySelector('.dr-hint')?.remove();
    ov.insertAdjacentHTML('beforeend',`<div class="dr-sum"><b>Your dream pack</b><div class="dr-grid">${P.map(c=>`<span class="${dBig(c)?'big':''}"><img src="${dImg(c[0])}" alt="">${newOnes.has(c[0])?'<em>NEW</em>':''}</span>`).join('')}</div><button class="cta" id="drDone">Done</button></div>`);
    ov.querySelector('#drDone').onclick=ev=>{ev.stopPropagation();ov.classList.add('off');setTimeout(()=>{ov.remove();refreshSheet()},RM?0:260)}};
  ov.addEventListener('click',e=>{if(k===99)return;step()})}
function openDreamBinder(){openSheet('My Dream binder',body=>{const ids=Object.keys(DREAM.cards);
  body.innerHTML=`<p class="sub">${ids.length} dream cards from ${DREAM.opened} packs. These are pretend cards for fun, separate from your real Pokédex.</p>${ids.length?`<div class="cgrid">${ids.map(id=>`<button class="cthumb" data-vbig="${dImgBig(id)}"><img src="${dImg(id)}" alt="" loading="lazy">${DREAM.cards[id]>1?`<span>×${DREAM.cards[id]}</span>`:''}</button>`).join('')}</div>`:'<p class="hint">Open a dream pack to start your binder!</p>'}`;
  body.addEventListener('click',e=>{const b=e.target.closest('[data-vbig]');if(b)vaultZoom(b.dataset.vbig)});dreamMend(ids)})}
// cards opened before the picture check: find their real pictures once, then redraw the binder
let _dMend=false;async function dreamMend(ids){if(_dMend)return;const todo=ids.filter(id=>!DREAM.img?.[id]&&!DREAM.ok?.[id]);if(!todo.length)return;_dMend=true;
  try{const S=await recentSets()||[];const by={};todo.forEach(id=>{const sid=id.split(/-(?=[^-]+$)/)[0];(by[sid]=by[sid]||[]).push([id])});let fixed=0;
    for(const sid in by){const s=S.find(x=>x.id===sid);if(!s)continue;const before=Object.keys(DREAM.img||{}).length;await dreamPics(s,by[sid]);
      DREAM.ok=DREAM.ok||{};by[sid].forEach(([id])=>{if(!DREAM.img[id])DREAM.ok[id]=1});fixed+=Object.keys(DREAM.img).length-before}
    saveDream();if(fixed&&sheetStack[sheetStack.length-1]?.title==='My Dream binder')refreshSheet()}finally{_dMend=false}}

/* ================= 6 · Collection report (grown-ups) ================= */
async function printReport(){toast('Making the report…');await Promise.race([waitPrices(ownedIds()),wait(8000)]);const seen=new Set(),L=[];
  for(const n in own)own[n].forEach(c=>{if(seen.has(c.id))return;seen.add(c.id);L.push({...c,no:+n})});L.sort((a,b)=>a.no-b.no||(a.set||'').localeCompare(b.set||''));
  const tot=L.reduce((s,c)=>s+(priceOf(c.id)||0),0),priced=L.filter(c=>priceOf(c.id)!=null).length;
  const top=L.filter(c=>priceOf(c.id)!=null).sort((a,b)=>priceOf(b.id)-priceOf(a.id)).slice(0,10);
  document.querySelectorAll('.ckprint').forEach(x=>x.remove());const pr=document.createElement('div');pr.className='ckprint rp';
  pr.innerHTML=`<h1>${esc((prof.name||'').trim()?prof.name+"'s":'Our')} Pokémon card collection</h1><p>Report made ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})} · ${L.length} cards · ${new Set(L.map(c=>c.no)).size} different Pokémon · guide value about ${fmtGBP(Math.round(tot*100)/100)} (${priced} priced cards)</p>
    ${top.length?`<h2>Most valuable</h2><table><tr><th>Card</th><th>Set</th><th>No.</th><th>Rarity</th><th>Guide value</th></tr>${top.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.set||'')}</td><td>${esc(c.number||'')}${c.total?'/'+esc(c.total):''}</td><td>${esc(c.rarity||'')}</td><td>${fmtGBP(priceOf(c.id))}</td></tr>`).join('')}</table>`:''}
    <h2>Every card</h2><table><tr><th>#</th><th>Card</th><th>Set</th><th>No.</th><th>Rarity</th><th>Added</th><th>Guide value</th></tr>${L.map(c=>`<tr><td>${c.no}</td><td>${esc(c.name)}${(c.sp||[]).includes('first')?' (1st Ed.)':''}</td><td>${esc(c.set||'')}</td><td>${esc(c.number||'')}${c.total?'/'+esc(c.total):''}</td><td>${esc(c.rarity||'')}</td><td>${c.date?new Date(c.date).toLocaleDateString('en-GB'):''}</td><td>${priceOf(c.id)!=null?fmtGBP(priceOf(c.id)):'–'}</td></tr>`).join('')}</table>
    <p class="rp-note">Guide values are Cardmarket trend prices for near-mint cards, converted from euros at about 0.85. Real prices depend on condition. Card data from the Pokémon TCG API.</p>`;
  document.body.appendChild(pr);addEventListener('afterprint',()=>pr.remove(),{once:true});setTimeout(()=>window.print(),200)}
if(typeof parentBody==='function'){const _wowpbW=parentBody;parentBody=function(body){_wowpbW(body);body.insertAdjacentHTML('beforeend',`<div class="sec">Collection report</div><button class="ghost rp-btn" id="rpBtn">🧾 Print or save as PDF</button><p class="hint">A list of every card with its set, number, rarity and guide value. Handy for insurance. In the print window, choose "Save as PDF" to keep a copy.</p>`);
  body.querySelector('#rpBtn').onclick=printReport}}

/* ================= 7 · Shop mode ================= */
let shopSeen=[];
function openShop(){openSheet('Shop mode',body=>{body.innerHTML=`<div class="sh-hero"><span>🛒</span><div><b>At a card shop or a car boot?</b><small>Scan cards one after another. For each one you'll see if you need it, and a fair price.</small></div></div>
  <button class="cta" id="shGo">📷 Start scanning</button>${shopSeen.length?`<div class="sec">Cards you scanned</div><div class="vt-list">${shopSeen.map(x=>`<div class="vt-row"><span class="vt-th"><img src="${esc(x.img)}" alt=""></span><span class="vt-tx"><b>${esc(x.name)}</b><small>${esc(x.set)}</small><em class="${x.need?'tz-need':'vt-dex'}">${x.say}</em>${x.g!=null?`<small>Fair price about ${fmtGBP(x.g)}</small>`:''}</span></div>`).join('')}</div>`:''}
  <p class="hint">Nothing gets added to your Pokédex in Shop mode. Prices are guides for perfect cards: a bent or scratched card should cost less.</p>`;
  body.querySelector('#shGo').onclick=()=>{scanMode='shop';openScanner()}})}
async function shopFound(hit,no,sig){pileWait=true;const ov=$('#scanner'),tray=ov.querySelector('.pl-tray'),msg=$('#scMsg');let L=[];
  try{if(hit){const q=parseQuery(hit);L=await tcg(`number:"${q.num}" set.printedTotal:${q.tot}`);if(!L.length)L=await tcg(`number:"${q.num}" set.total:${q.tot}`)}else{L=(await cardsFor(no,sig,msg)).L}}catch(e){}
  if(!ov.isConnected||ov.hidden)return;if(!L.length){msg.textContent='Couldn\'t find that card. Try again';pileWait=false;return}
  let i=0;const show=async()=>{const c=L[i],p=byNo(c.nationalPokedexNumbers[0]),mine=ownsId(c.id),dex=has(p?.no),need=!dex;
    const say=mine?'You\'ve got this exact card':dex?`You've got ${esc(p.name)} already`:'YOU NEED THIS! New Pokémon';
    tray.innerHTML=`<div class="pl-card"><img src="${esc(c.images.small)}" alt=""><div class="pl-tx"><b>${esc(c.name)}</b><small>${esc(c.set.name)} · ${esc(c.number)}/${esc(c.set.printedTotal)}</small><span class="sh-say ${need?'need':mine?'got':'have'}">${say}</span><small class="sh-price">Checking the price…</small></div></div>
      ${L.length>1?`<div class="pl-alt">${L.slice(0,12).map((x,k)=>`<button class="${k===i?'on':''}" data-k="${k}"><img src="${esc(x.images.small)}" alt=""></button>`).join('')}</div>`:''}
      <div class="pl-btns">${need&&!wish[p.no]?'<button class="ghost sh-wish">☆ Wish list</button>':'<span></span>'}<button class="cta sh-next">Next card</button></div>`;
    tray.hidden=false;tray.classList.remove('rise');void tray.offsetWidth;tray.classList.add('rise');msg.textContent=need?'🎉 A new one for you!':'Got it already';
    await waitPrices([c.id]);const g=priceOf(c.id),pe=tray.querySelector('.sh-price');if(pe)pe.innerHTML=g==null?'No price found':`Fair price about <b>${fmtGBP(g)}</b> · over ${fmtGBP(Math.round((g*1.3+.5)*100)/100)} is pricey`;
    const rec={name:c.name,set:c.set.name,img:c.images.small,need,say,g};shopSeen=[rec,...shopSeen.filter(x=>x.img!==rec.img)].slice(0,30)};
  show();tray.onclick=e=>{const k=e.target.closest('[data-k]');if(k){i=+k.dataset.k;show();return}
    const w=e.target.closest('.sh-wish');if(w){const p=byNo(L[i].nationalPokedexNumbers[0]);wish[p.no]=1;save();w.textContent='★ On your wish list';w.disabled=true;toast(`${p.name} is on your wish list`);return}
    if(e.target.closest('.sh-next')){tray.hidden=true;pileWait=false;msg.textContent='Next card!'}}}
const _wowcsW=closeScanner;closeScanner=async function(){const wasShop=scanMode==='shop';const r=await _wowcsW();if(wasShop){scanMode='add';if(sheetStack.length&&$('#sheet .sh-title')?.textContent==='Shop mode')refreshSheet()}return r};
if(typeof openWorthCheck==='function'){const _wowowcW=openWorthCheck;openWorthCheck=function(x){_wowowcW(x);setTimeout(()=>{const b=$('#sheet .sh-body');if(b&&!b.querySelector('.sh-door'))b.insertAdjacentHTML('beforeend','<button class="vr-door sh-door" data-fn="openShop"><span class="vr-di">🛒</span><span><b>Shop mode</b><small>Scan lots of cards in a row at a shop</small></span><span class="chev">›</span></button>')},80)}}

/* ---------- doors ---------- */
if(typeof renderTrainer==='function'){const _wowrtWow=renderTrainer;renderTrainer=function(){_wowrtWow();const g=$('#trainerBody .play-grid');if(!g||g.querySelector('.pc-dream'))return;const n=dreamPacks();
  g.querySelector('.pc-wrapped')?.insertAdjacentHTML('beforebegin',`<button class="pcard pc-dream" data-fn="openDream"><b>Dream packs</b><span>${n?n+' to open!':'Open pretend packs'}</span>${n?`<em class="pc-badge">${n}</em>`:''}</button><button class="pcard pc-match" data-fn="openMatch"><b>Trade matchmaker</b><span>Who needs what?</span></button><button class="pcard pc-shop" data-fn="openShop"><b>Shop mode</b><span>Scan cards in a shop</span></button>`)}}
if(typeof cur!=='undefined'&&cur===4&&typeof renderTrainer==='function')renderTrainer();
