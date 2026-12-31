'use strict';
/* maker.js: he designs his own cards, with a photo, a photo of a drawing on paper, or a drawing made here.
   APART FROM HIS REAL CARDS: they give no XP, count towards nothing and never appear in the Pokédex, albums or binder.
   PRIVATE: everything (words, photo, drawing) is kept in this device's own database, 'pokedex-mycards', and nowhere else.
     It is never put in localStorage, prof or own, so family sync and the backup file can't pick it up. Saving a photo
     again as a new picture also drops the place and time hidden inside it. The only way out is Print or save, behind the
     grown-ups question.
   JOURNEYS (MeFit: one object, no fades)
     Drawing: the picture grows out of the card's window to fill the screen, and goes back into it.
     Finished: the card lifts off the page, turns once to show its back, and later flies to its place among his cards.
     Every new choice spreads across the card from the middle of the picture.
   BATTERY: a card is one painted picture plus one foil canvas; the tilt loop is studio.js's and sleeps when still.
   The painting itself is in makerart.js. Uses csLight, csFoil, csFollow, csStay from studio.js when a page opens.
   Loads after sale.js and before trainer.js. Class names start cm-. */

/* ---------- where they are kept ---------- */
const CM={L:null,url:new Map(),loading:null},CM_DB=KIDDB+'pokedex-mycards';
const cmDB=()=>new Promise((res,rej)=>{const r=indexedDB.open(CM_DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('c',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const cmDo=async(mode,f)=>{const db=await cmDB();try{return await new Promise((res,rej)=>{const t=db.transaction('c',mode),r=f(t.objectStore('c'));t.oncomplete=()=>res(r&&r.result);t.onerror=t.onabort=()=>rej(t.error)})}finally{db.close()}};
function cmLoad(){return CM.loading=CM.loading||cmDo('readonly',s=>s.getAll()).then(L=>{CM.L=(L||[]).sort((a,b)=>a.t0-b.t0)}).catch(()=>{CM.L=CM.L||[]})}
const cmBy=()=>(prof.name||'').trim()||'me';
function cmThumb(c){const u=CM.url.get(c.id);if(u&&u[0]===c.thumb)return u[1];if(u)URL.revokeObjectURL(u[1]);if(!c.thumb)return '';const n=URL.createObjectURL(c.thumb);CM.url.set(c.id,[c.thumb,n]);return n}
const cmToBlob=(cv,t='image/png',q)=>new Promise(r=>cv.toBlob(r,t,q));
const cmImg=b=>new Promise(res=>{if(!b)return res(null);const u=URL.createObjectURL(b),im=new Image();im.onload=()=>{const c=cmCanvas(im.naturalWidth,im.naturalHeight);c.getContext('2d').drawImage(im,0,0);URL.revokeObjectURL(u);res(c)};im.onerror=()=>{URL.revokeObjectURL(u);res(null)};im.src=u});
// the pictures of one card, ready to paint: src = his photo as saved, photo = with its look, draw = his drawing
async function cmOpen(c){const [src,draw,red]=await Promise.all([cmImg(c.photo),cmImg(c.draw),cmImg(c.redraw)]);const S={src,draw,red,photo:null};cmRelook(c,S);return S}
function cmRelook(c,S){if(c.kind!=='cut'){S.photo=c.kind==='photo'?cmLook(S.src,c.look,c.power):S.src;return}
  if(c.look==='ai'&&S.red){S.photo=S.red;return}
  if(S.inkOf!==S.src){S.inkOf=S.src;S.ink={}}const k=c.look+(c.look==='neon'?c.power:'');S.photo=S.ink[k]=S.ink[k]||cmInk(S.src,c.look,c.power)}
if(typeof startFresh==='function'){const _sfCm=startFresh;startFresh=function(){try{indexedDB.deleteDatabase(CM_DB)}catch(e){}return _sfCm()}}

const cmPick=L=>L[Math.floor(Math.random()*L.length)];
const CM_IDEA={a:['Captain','Professor','Tiny','Mighty','Sir','Grumpy','Super','Midnight','Wobbly','Turbo','Mega','Sneaky','Cosmic','Fluffy'],b:['Wobble','Grumblewing','Snoozer','Flapjack','Zoomtail','Fizzbang','Moonpaw','Thunderbean','Noodle','Splotch','Rumblefoot','Pickle','Glowbug','Snagglefang'],
  t:['Guards the biscuit tin','Never late for tea','Bravest in the bath','Lives under the stairs','Fastest thing in socks','Only comes out at night','Friend to all snails','King of the sofa'],
  m:['Sock Tornado','Jelly Bounce','Mega Sneeze','Moonbeam Blast','Tickle Trail','Thunder Stomp','Bubble Trap','Super Snore'],
  x:['Spins so fast that every sock in the house goes missing.','Makes a noise so loud the moon wakes up.','Bounces off anything. Twice.','Puts the other player to sleep until breakfast.','Runs over your feet and makes you giggle.','Hides so well that even I can\'t find it.']};
const cmNew=()=>({id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),no:Math.max(0,...(CM.L||[]).map(c=>c.no||0))+1,t0:Date.now(),name:'',title:'',move:'',text:'',frame:'comet',power:cmPick(CM_POWERS)[0],scene:'rays',shine:'picture',foil:'stars',stats:[6,6,6,6],kind:'',look:'',pos:{x:.5,y:.5,s:1,r:0},photo:null,draw:null,thumb:null});

/* ---------- a card he can tilt ---------- */
const CM_SHINES=[['none','No shine'],['picture','Picture'],['frame','Frame'],['all','All over']];
const CM_FOILS=[['stars','Stars'],['prism','Diamonds'],['shine','Rainbow'],['ice','Shards'],['confetti','Confetti'],['waves','Waves'],['swirl','Swirls'],['cosmos','Bubbles'],['hearts','Hearts'],['bolt','Bolts'],['honey','Honeycomb'],['paws','Paws'],['gold','Gold']];
function cmFace(cv,c){const f=document.createElement('div');f.className='cm-face cm-f-'+c.frame;f.append(cv);
  if(c.shine!=='none')f.insertAdjacentHTML('beforeend',`<span class="cm-foil cm-w-${c.shine}" style="clip-path:${cmClip(c.frame,c.shine)}">${csFoil(c.foil)}</span>`);f.insertAdjacentHTML('beforeend','<span class="cs-glare" aria-hidden="true"><i></i></span>');return f}
const cmPx=()=>Math.round(358*Math.min(3,Math.max(2,devicePixelRatio||1)));
async function cmFront(c,S,q=1){return cmPaint(document.createElement('canvas'),c,cmCompose(c,S,q),cmPx()*q,cmBy())}
async function cmRear(c){const b=document.createElement('div');b.className='cm-face cs-back';b.append(await cmBackPaint(document.createElement('canvas'),c,cmPx(),cmBy()));b.insertAdjacentHTML('beforeend','<span class="cs-glare" aria-hidden="true"><i></i></span>');return b}
async function cmPair(c,S){const el=document.createElement('div');el.className='cs-pair cm-pair';el.append(cmFace(await cmFront(c,S),c),await cmRear(c));return el}

/* ---------- his cards ---------- */
function openMaker(){openSheet('My own cards',cmGallery)}
function cmGallery(body){body.innerHTML='<div class="cm-gal"></div>';const box=body.firstChild,draw=()=>{const L=CM.L;
    box.innerHTML=L.length?`<button class="cta cm-make">Make a new card</button><div class="cm-grid">${[...L].reverse().map(c=>`<button class="cm-slot" data-cm="${c.id}" aria-label="${esc(c.name||'My card')}">${c.thumb?`<img src="${cmThumb(c)}" alt="">`:''}</button>`).join('')}</div>`
      :`<div class="cm-fan" aria-hidden="true"></div><h3 class="cm-t">Invent your own card</h3><p class="cm-p">Take a photo, snap a drawing you made on paper, or draw it right here. Then choose its power, its special move and how it shines.</p><button class="cta cm-make">Make my first card</button>`;
    box.insertAdjacentHTML('beforeend','<p class="hint cm-note">Your own cards stay in here. They don\'t mix with your real collection, and your photos and drawings stay on this device unless a grown-up shares them.</p>');
    if(!L.length)Promise.all([0,1,2].map(i=>cmShow(i,420))).then(C=>{const f=box.querySelector('.cm-fan');if(!f)return;C.forEach(c=>f.append(c));requestAnimationFrame(()=>requestAnimationFrame(()=>f.classList.add('in')))});
    if(typeof siWatch==='function')siWatch(box,'.cm-slot')};
  if(CM.L)draw();else cmLoad().then(()=>{if(box.isConnected)draw()});
  box.addEventListener('click',e=>{const s=e.target.closest('[data-cm]');if(e.target.closest('.cm-make')){sfx?.('ball');cmEdit(cmNew(),true)}else if(s){const c=CM.L.find(c=>c.id===s.dataset.cm);if(c)cmHold(s,c)}})}
const cmSlot=id=>document.querySelector(`#sheet .cm-slot[data-cm="${id}"]`);

/* ---------- the big card ---------- */
let cmBig=null;
async function cmHold(from,c,S){if(cmBig||busy)return;cmBig={busy:true,home(){}};let pair;try{pair=await cmPair(c,S||await cmOpen(c))}catch(e){cmBig=null;toast('That card could not be opened');return}
  if(!from.isConnected){cmBig=null;return}
  const W=Math.min(358,innerWidth-32),H=W*CM_H/CM_W,Z=Math.min(1.12,(innerHeight-196)/H,(innerWidth-32)/W),ov=document.createElement('div');ov.className='cs-big cm-big';ov.setAttribute('role','dialog');ov.setAttribute('aria-label',c.name||'My card');ov.style.setProperty('--tc',cmPow(c.power)[3]);
  pair.style.width=W+'px';ov.innerHTML='<i class="cs-dim"></i><div class="cs-air"></div><div class="cm-more"><button data-cmb="print">Print or save</button><button data-cmb="del">Delete</button></div><button class="cs-x" aria-label="Put my card back">✕</button><button class="cs-edit">Change it</button>';
  const air=ov.querySelector('.cs-air');air.append(pair);air.style.width=W+'px';air.style.height=H+'px';document.body.append(ov);
  const r=from.getBoundingClientRect(),A={x:r.left+r.width/2,y:r.top+r.height/2},C={x:innerWidth/2,y:(innerHeight-92)/2},z0=r.width/W;
  const E=csLight(pair,{spin:true,deg:9}),place=(q,z)=>{const p=arcPoint(A,C,q,.18);air.style.transform=`translate(${p.x-W/2}px,${p.y-H/2}px) scale(${z})`};
  from.style.visibility='hidden';sfx?.('pop');buzz(8);place(0,z0);void ov.offsetWidth;ov.classList.add('in');csSensor(E);cmBig={ov,E,busy:true};
  // lifts off on an arc and turns once all the way round, so he sees the back he made too
  await play(900,t=>{const q=springX(t/1000,.62,.08),s=springX(t/1000,.8,0);place(clamp01(q),lerp(z0,Z,q));E.ry=E.tr=360*s;E.draw()});E.ry=E.tr=0;E.draw();place(1,Z);cmBig.busy=false;E.sweep(1700);
  let d=null;ov.addEventListener('pointerdown',e=>{if(e.target.closest('button')||cmBig?.busy||d)return;d={id:e.pointerId,x:e.clientX,y:e.clientY,r:E.ry,lx:e.clientX,lt:performance.now(),v:0,far:0};E.auto=null;E.held=true;E.vr=0;ov.setPointerCapture?.(e.pointerId);E.wake()});
  ov.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x,dy=e.clientY-d.y,now=performance.now();d.far=Math.max(d.far,Math.hypot(dx,dy));d.v=lerp(d.v,(e.clientX-d.lx)/Math.max(4,now-d.lt),.5);d.lx=e.clientX;d.lt=now;E.ry=d.r+dx*180/(W*Z*.9);E.ty=Math.max(-1.4,Math.min(1.4,dy/110));if(RM)E.draw()}); // nine tenths of the card's width is half a turn
  const up=e=>{if(!d||e.pointerId!==d.id)return;const g=d;d=null;E.held=false;E.ty=0;const v=performance.now()-g.lt>90?0:g.v*1000*180/(W*Z*.9);
    if(g.far<8&&e.type==='pointerup'){E.tr=Math.round(E.ry/180)*180+180;sfx?.('flip');buzz(8)}else{const n=Math.round((E.ry+v*.16)/180)*180;if(Math.abs(n-g.r)>90)sfx?.('flip');E.tr=n;E.vr=v}E.wake()};
  ov.addEventListener('pointerup',up);ov.addEventListener('pointercancel',up);
  const end=()=>{from.style.visibility='';const s=cmSlot(c.id);if(s)s.style.visibility='';ov.remove();cmBig=null};
  cmBig.home=async()=>{if(!cmBig||cmBig.busy)return;cmBig.busy=true;csSensor(null);E.held=false;E.auto=null;const n=Math.round(E.ry/360)*360,s0=E.ry-n;
    const s=cmSlot(c.id);s?.scrollIntoView({block:'nearest'});const q=(s||from).getBoundingClientRect(),B={x:q.left+q.width/2,y:q.top+q.height/2};if(s)s.style.visibility='hidden';ov.classList.add('out');E.x=E.y=E.tx=E.ty=E.sx=E.sy=0;
    await play(460,t=>{const u=HAND(t/460),p=arcPoint(C,B,u,-.18);air.style.transform=`translate(${p.x-W/2}px,${p.y-H/2}px) scale(${lerp(Z,q.width/W,u)})`;E.ry=E.tr=s0*(1-u);E.draw()});end()};
  ov.querySelector('.cs-x').onclick=()=>cmBig?.home();ov.querySelector('.cs-edit').onclick=async()=>{await cmBig?.home();cmEdit(c)};
  ov.querySelector('.cm-more').onclick=async e=>{const b=e.target.closest('[data-cmb]');if(!b||cmBig?.busy)return;sfx?.('tap');if(b.dataset.cmb==='print'){await cmBig.home();cmOut(c);return}
    if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Tap again to delete';return}
    cmBig.busy=true;csSensor(null);try{await cmDo('readwrite',s=>s.delete(c.id))}catch(err){cmBig.busy=false;toast('It could not be deleted. Try again');return}
    CM.L=CM.L.filter(x=>x.id!==c.id);const u=CM.url.get(c.id);if(u){URL.revokeObjectURL(u[1]);CM.url.delete(c.id)}if(typeof FWD!=='undefined')FWD.length=0; // a forward swipe must not bring it back
    ov.classList.add('out');const y0=C.y-H/2;await play(300,t=>{const u=t/300,q=u*u*u;air.style.transform=`translate(${C.x-W/2}px,${y0+(innerHeight+H)*q}px) scale(${Z}) rotate(${14*q}deg)`});end();refreshSheet();toast('Card deleted')}}
const _abCm=appBack;appBack=function(){if(cmPadOn){cmPadOn.done();return}if(cmBig){cmBig.home();return}_abCm()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&(cmPadOn||cmBig)){e.stopImmediatePropagation();cmPadOn?cmPadOn.done():cmBig.home()}},true);

/* ---------- print or save: the one way out of the app, so a grown-up opens it ---------- */
const cmOut=c=>cmAsk('Print or save',B=>cmOutBody(B,c));
function cmAsk(title,then){const a=6+Math.floor(Math.random()*4),b=6+Math.floor(Math.random()*4);openSheet(title,body=>{
  body.innerHTML=`<p class="sub">Ask a grown-up to help with this part. What is ${a} × ${b}?</p><form class="find"><input class="search" inputmode="numeric" placeholder="Answer" aria-label="Answer"><button class="go" type="submit">Open</button></form><p class="hint" role="status"></p>`;
  body.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(+body.querySelector('input').value===a*b)openSheet(title,then,{replace:true});else body.querySelector('.hint').textContent='Not quite. Ask a grown-up to help.'})})}
async function cmOutBody(body,c){body.innerHTML='<div class="cm-outp"></div><button class="cta cm-prn" disabled>Print at real card size</button><button class="ghost cm-sav" disabled>Save or share the picture</button><p class="hint">Printed at 100% it is 63 × 88 mm, the same size as a real card, so it fits a binder pocket. A picture you save or share leaves the app, so think about who will see it if it shows a face.</p>';
  let F,K;try{const S=await cmOpen(c);[F,K]=await Promise.all([cmPaint(document.createElement('canvas'),c,cmCompose(c,S),CM_W*2,cmBy()).then(v=>cmToBlob(v)),cmBackPaint(document.createElement('canvas'),c,CM_W*2,cmBy()).then(v=>cmToBlob(v))])}catch(e){}
  if(!F||!K){toast('The picture could not be made');return}if(!body.isConnected)return;const u=URL.createObjectURL(F),v=URL.createObjectURL(K),name=(c.name||'my card').replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()||'my-card';
  setTimeout(()=>{URL.revokeObjectURL(u);URL.revokeObjectURL(v)},6e5);
  body.querySelector('.cm-outp').innerHTML=`<img src="${u}" alt="The front of the card"><img src="${v}" alt="The back of the card">`;body.querySelectorAll('button').forEach(b=>b.disabled=false);
  body.querySelector('.cm-prn').onclick=()=>{const p=document.createElement('div');p.className='ckprint cm-print';p.innerHTML=`<img src="${u}" alt=""><img src="${v}" alt="">`;document.body.append(p);const done=()=>{p.remove();removeEventListener('afterprint',done)};addEventListener('afterprint',done);
    Promise.all([...p.querySelectorAll('img')].map(i=>i.decode().catch(()=>{}))).then(()=>{try{print()}catch(e){done();toast('Printing isn\'t available here. Save the picture and print that.')}})};
  body.querySelector('.cm-sav').onclick=()=>cmGive(new File([F],name+'.png',{type:'image/png'}))}

/* ---------- redraw with a grown-up ----------
   The app never talks to an AI service. A grown-up takes the clean drawing and the words to the picture tool they use
   themselves, and brings the new picture back. Only the drawing goes: no name, no words from the card */
const CM_REDO=[['game','Game art','polished character artwork for a new monster collecting video game: clean dark outlines that get thicker and thinner, bright flat colours, one crisp soft-blue shadow and small white highlights'],['water','Watercolour','the watercolour artwork in a monster collecting game guide: thin dark ink lines, soft washes of colour that pool at the edges, and a little paper grain'],
  ['scene','Card scene','the picture on a collectable trading card: clean dark outlines, rich colours, glowing light and a few sparkles','Show the whole creature large and in the middle, in a place that suits it, such as the sea for a fish or a forest for an animal with fur. Fill the whole picture with that place. Make it wide, about 5 by 4. No words, no frame, no border.'],
  ['pixel','Pixel','a sprite from an old handheld video game: big square pixels, about 100 across, a dark outline one pixel wide and only a few colours'],['toon','Cartoon','a polished modern cartoon: clean bold outlines, bright flat colours and simple soft shading'],['film','3D film','a character from a 3D animated family film: soft light, rounded shapes and gentle detail'],['paint','Painted','a richly painted storybook illustration: visible brush strokes, warm light and deep colour'],['clay','Clay','a handmade clay model: rounded shapes, small fingerprints and soft studio light']];
const cmWords=k=>`Redraw the creature in this picture as finished artwork. Style: ${(k=CM_REDO.find(r=>r[0]===k))[2]}.

Keep it the same creature: the same body shape, the same number of arms, legs, ears, wings and tails, the same face, the same pose and the same colours in the same places. Bring it to life and tidy the lines, but don't add anything that isn't in the drawing.

It is an original creature, so don't make it look like any existing character or brand.

${k[3]||'Show the whole creature in the middle, on a plain pure white background. No shadow on the floor, no words, no frame.'}`;
// plain white (or see-through, which is made white first) all round the edge: the creature can be lifted off it
function cmPlain(im){const w=im.width,h=im.height,d=im.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,P=[],m=3,st=Math.max(1,Math.round((w+h)/400));for(let x=m;x<w-m;x+=st)P.push([x,m],[x,h-1-m]);for(let y=m;y<h-m;y+=st)P.push([m,y],[w-1-m,y]);
  return P.filter(([x,y])=>{const j=(y*w+x)*4;return Math.min(d[j],d[j+1],d[j+2])>222}).length>P.length*.8}
function cmRedo(c,S){cmAsk('Redraw with a grown-up',body=>{let k=CM_REDO[0][0];
  body.innerHTML=`<p class="sub">This app can't redraw by itself. An AI picture app on your phone does that part, such as ChatGPT or Gemini, on your own account.</p>
    <div class="cm-redo"><canvas aria-label="The drawing that will be saved"></canvas><ol><li>Save the drawing</li><li>Copy the words</li><li>Give both to your AI app</li><li>Add its picture here</li></ol></div>
    <h3 class="cs-h">Style</h3><div class="cs-row pills cm-rs">${CM_REDO.map(([id,n])=>`<button data-rs="${id}" aria-pressed="${id===k}">${n}</button>`).join('')}</div>
    <button class="ghost cm-r1">1. Save or share the drawing</button><button class="ghost cm-r2">2. Copy the words</button><textarea class="search cm-rw" readonly rows="6" aria-label="The words to copy"></textarea>
    <p class="cm-r0"><b>3. Now open your AI app</b>Start a new chat, add the drawing, paste the words and send. Save the picture it makes to your phone, then come back here.</p>
    <label class="cta cm-r3"><span>4. Add the new picture</span><input type="file" accept="image/*"></label>
    <p class="hint">Only the drawing and these words leave this app: no name and nothing else from the card. The AI app keeps what you send it under its own rules, so check those first. The new picture is saved on this device, next to the drawing it came from.</p>`;
  const cv=body.querySelector('canvas'),im=S.src,pd=Math.round(Math.max(im.width,im.height)*.06),g=cv.getContext('2d'),tx=body.querySelector('textarea');cv.width=im.width+pd*2;cv.height=im.height+pd*2;g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,pd,pd);
  tx.value=cmWords(k);body.querySelector('.cm-rs').onclick=e=>{const b=e.target.closest('[data-rs]');if(!b)return;k=b.dataset.rs;sfx?.('tap');body.querySelectorAll('[data-rs]').forEach(o=>o.setAttribute('aria-pressed',o===b));tx.value=cmWords(k)};
  let file=null;cmToBlob(cv).then(b=>{file=new File([b],'drawing.png',{type:'image/png'})}); // made now, because iPhone only shares straight from the tap
  body.querySelector('.cm-r1').onclick=()=>{if(!file)return;sfx?.('tap');cmGive(file)};
  body.querySelector('.cm-r2').onclick=async()=>{sfx?.('tap');try{await navigator.clipboard.writeText(tx.value)}catch(e){tx.focus();tx.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}if(!ok){toast('Hold the words below to copy them');return}}toast('Copied. Paste them in your AI app')};
  body.querySelector('input[type=file]').onchange=async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;const lab=body.querySelector('.cm-r3');if(lab.classList.contains('busy'))return;lab.classList.add('busy');
    try{const raw=await cmImg(f);if(!raw){toast('That picture could not be opened');return}const z=Math.min(1,1400/Math.max(raw.width,raw.height)),s=cmCanvas(Math.round(raw.width*z),Math.round(raw.height*z)),q=s.getContext('2d',{willReadFrequently:true});q.fillStyle='#fff';q.fillRect(0,0,s.width,s.height);q.imageSmoothingQuality='high';q.drawImage(raw,0,0,s.width,s.height);
      await wait(30);const cut=cmPlain(s)?cmCut(s,true):null,pic=cut||s,was={redraw:c.redraw,full:c.full,look:c.look,pos:c.pos,red:S.red};
      Object.assign(c,{redraw:await cmToBlob(pic,cut?'image/png':'image/jpeg',.9),full:!cut,look:'ai',pos:cut?{x:.5,y:.47,s:.92,r:0}:{x:.5,y:.5,s:1,r:0}});S.red=pic;cmRelook(c,S);
      try{await cmSave(c,S)}catch(err){Object.assign(c,{redraw:was.redraw,full:was.full,look:was.look,pos:was.pos});S.red=was.red;cmRelook(c,S);toast('No room to save on this device. Free some space first');return}
      sfx?.('catch');buzz([20,40,30]);if(body.isConnected)backSheet()}finally{lab.classList.remove('busy')}}})}
// share sheet where there is one, a download where there isn't
async function cmGive(f){if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}return}const u=URL.createObjectURL(f),l=document.createElement('a');l.href=u;l.download=f.name;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}
// the card and its small picture, into his own store on this device
async function cmSave(c,S){const v=await cmPaint(document.createElement('canvas'),c,cmCompose(c,S,.6),400,cmBy());c.thumb=await cmToBlob(v,'image/jpeg',.86);c.t1=Date.now();if(!CM.L.includes(c))CM.L.push(c);await cmDo('readwrite',s=>s.put(c))}

/* ---------- making a card ---------- */
const CM_TABS=[['pic','Picture'],['words','Words'],['power','Power'],['frame','Frame'],['shine','Shine'],['stats','Scores']];
const cmIc={draw:'<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',cut:'<path d="M5 3h10l4 4v14H5zM15 3v4h4"/><path d="M8.5 16c1-5 6-5 7 0z"/>'};
const cmSvg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${cmIc[k]}</svg>`;
let cmEd=null; // the card being made: flush() saves it now
function cmEdit(c,fresh){let S=null,tab='pic';openSheet(fresh?'My new card':'My card',body=>{body.innerHTML=`<div class="cs-ed cm-ed"><div class="cs-prev" data-noswipe><div class="cs-air"></div></div>
    <div class="cs-bar"><button class="cs-dice" aria-label="Surprise me"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><g fill="currentColor" stroke="none"><circle cx="8.3" cy="8.3" r="1.6"/><circle cx="15.7" cy="8.3" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="8.3" cy="15.7" r="1.6"/><circle cx="15.7" cy="15.7" r="1.6"/></g></svg></button><div class="cs-tabs" role="tablist" aria-label="What to change">${CM_TABS.map(([k,l])=>`<button role="tab" data-cmt="${k}">${l}</button>`).join('')}</div><button class="cm-ok">Done</button></div><div class="cs-tray"></div></div>`;
    (async()=>{if(!CM.L)await cmLoad();S=S||await cmOpen(c);const pair=await cmPair(c,S);if(body.isConnected)cmEditor(body,c,S,pair,()=>tab,t=>tab=t)})()})}
function cmEditor(body,c,S,pair,getTab,setTab){const W=358,H=Math.round(W*CM_H/CM_W),prev=body.querySelector('.cs-prev'),air=body.querySelector('.cs-air'),tray=body.querySelector('.cs-tray');
  pair.style.width=W+'px';air.style.width=W+'px';air.style.height=H+'px';air.append(pair);
  const fit=()=>{if(!prev.isConnected)return;const z=Math.min(1,(prev.clientHeight-14)/H,(prev.clientWidth-20)/W);air.style.transform=`translate(${(prev.clientWidth-W*z)/2}px,${(prev.clientHeight-H*z)/2}px) scale(${z})`};
  fit();new ResizeObserver(fit).observe(prev);csStay(body);setTimeout(()=>body.querySelector('.cs-ed')?.classList.add('cs-in'),900);
  const E=csLight(pair,{spin:true,deg:10}),movable=()=>getTab()==='pic'&&!!S.photo;csFollow(E,prev,()=>!movable());csSensor(E);E.sweep(1900,450);

  /* saving: a moment after each change, and at once when he leaves. Nothing is saved until he changes something */
  let dirty=false,timer=0,saving=Promise.resolve(),told=false;
  const flush=()=>{clearTimeout(timer);if(!dirty)return saving;dirty=false;return saving=saving.then(async()=>{
      try{await cmSave(c,S)}catch(e){if(!told)toast('No room to save on this device. Free some space first');told=true}
      const s=cmSlot(c.id);if(s)s.innerHTML=`<img src="${cmThumb(c)}" alt="">`;else if(document.querySelector('#sheet .cm-gal'))refreshSheet()})};
  const keep=()=>{dirty=true;clearTimeout(timer);timer=setTimeout(flush,700)};cmEd={flush,touch:()=>{dirty=true}};

  /* painting. spread: the new look opens out from the middle of the picture. Otherwise it changes in place */
  let run=0,busyP=false,again=null;
  async function look(spread){const id=++run,cv=await cmFront(c,S);if(id!==run||!pair.isConnected)return;const now=cmFace(cv,c),old=[...pair.children].filter(e=>!e.classList.contains('cs-back'));
    cmRear(c).then(b=>{if(id===run)pair.querySelector('.cs-back')?.replaceWith(b),E.bind()});
    old.slice(0,-1).forEach(e=>e.remove());const was=old[old.length-1];was.style.clipPath='';if(!spread||RM){was.replaceWith(now);E.bind();return}
    was.classList.add('cs-old');now.classList.add('cs-on');was.after(now);E.bind();E.sweep(1700,120);const R=Math.hypot(W/2,H*.66)+6; // from 34% down the card to its far corner
    await play(560,t=>{if(id===run)now.style.clipPath=`circle(${R*HAND(t/560)}px at 50% 34%)`});if(id!==run)return;was.remove();now.classList.remove('cs-on');now.style.clipPath='';E.bind()}
  // while a finger moves the photo or he types: only the painted picture changes, at half size when it has to keep up
  async function quick(q=1){if(busyP){again=q;return}busyP=true;const id=++run,cv=await cmFront(c,S,q);busyP=false;if(!pair.isConnected)return;if(id===run){const f=[...pair.children].filter(e=>!e.classList.contains('cs-back'));f.slice(0,-1).forEach(e=>e.remove());const l=f[f.length-1];l.classList.remove('cs-on','cs-old');l.style.clipPath='';l.querySelector('canvas').replaceWith(cv);E.bind()}
    if(again!=null){const n=again;again=null;quick(n)}}
  const set=(o,spread=true)=>{Object.assign(c,o);keep();return look(spread)};

  /* moving the photo: one finger slides it, two fingers size and turn it */
  const F=new Map();let g0=null;const mid=()=>{const p=[...F.values()],a=p[0],b=p[1]||p[0];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI,n:p.length}};
  const grab=()=>{g0=F.size?{...mid(),p:{...c.pos}}:null},px=()=>pair.getBoundingClientRect().width/CM_W;
  prev.addEventListener('pointerdown',e=>{if(!movable()||F.size>1)return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});prev.setPointerCapture?.(e.pointerId);E.auto=null;E.lean(0,0);grab()});
  prev.addEventListener('pointermove',e=>{if(!F.has(e.pointerId))return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});const m=mid(),k=px(),p=g0.p;c.pos={x:Math.max(-.2,Math.min(1.2,p.x+(m.x-g0.x)/k/CM_AW)),y:Math.max(-.2,Math.min(1.2,p.y+(m.y-g0.y)/k/CM_AH)),s:m.n>1&&g0.d>20?Math.max(.3,Math.min(4,p.s*m.d/g0.d)):p.s,r:m.n>1?p.r+m.a-g0.a:p.r};quick(.5)});
  const lift=e=>{if(!F.delete(e.pointerId))return;grab();if(!F.size){const z=tray.querySelector('#cmZoom');if(z)z.value=c.pos.s;quick();keep()}};prev.addEventListener('pointerup',lift);prev.addEventListener('pointercancel',lift);

  /* the tray */
  const row=h=>`<div class="cs-row">${h}</div>`,h=t=>`<h3 class="cs-h">${t}</h3>`,it=(k,v,n,pic,on)=>`<button class="cs-it" data-cmv="${k}" data-v="${v}" aria-pressed="${on}"><span class="cs-pic">${pic}</span><b>${n}</b></button>`;
  const paintMinis=()=>tray.querySelectorAll('canvas[data-sc]').forEach(cv=>{cv.width=210;cv.height=234;const g=cv.getContext('2d');g.scale(234/CM_AH,234/CM_AH);g.translate(-(CM_AW-CM_AH*210/234)/2,0);cmScene(g,cv.dataset.sc,c.power)});
  // the art styles, each shown on a small copy of his own drawing, one at a time so the page stays quick
  const paintInks=async()=>{const im=S.src,L=[...tray.querySelectorAll('canvas[data-ink]')];if(!im||!L.length)return;const k=Math.min(196/im.width,220/im.height),s=cmCanvas(Math.round(im.width*k*2),Math.round(im.height*k*2)),q=s.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(im,0,0,s.width,s.height);
    for(const cv of L){await wait(16);if(!cv.isConnected||S.src!==im)return;const ai=cv.dataset.ink==='ai',o=ai?S.red:cmInk(s,cv.dataset.ink,c.power),k=Math.min(196/(ai?o:im).width,220/(ai?o:im).height),g=cv.getContext('2d');cv.width=210;cv.height=234;g.imageSmoothingQuality='high';g.fillStyle=cmMix(cmPow(c.power)[2],'#ffffff',.45);g.fillRect(0,0,210,234);const w=(ai?o:im).width*k,h=(ai?o:im).height*k;g.drawImage(o,105-w/2,117-h/2,w,h)}};
  const mini=(f,p)=>{const cv=document.createElement('canvas');cmPaint(cv,{...c,frame:f,power:p,name:' ',title:'',move:'',text:'',no:c.no,stats:[1,1,1,1]},null,168,cmBy());return cv};
  const left=()=>CM_POINTS-c.stats.reduce((a,b)=>a+b,0);
  function draw(){const t=getTab();body.querySelectorAll('[data-cmt]').forEach(b=>{const on=b.dataset.cmt===t;b.setAttribute('aria-selected',on);if(on){const T=b.parentElement;T.scrollTo({left:b.offsetLeft-T.offsetLeft-T.clientWidth/2+b.offsetWidth/2,behavior:RM?'auto':'smooth'})}});tray.style.setProperty('--tc',cmPow(c.power)[3]);tray.scrollTop=0;
    if(t==='pic'){tray.innerHTML=`<div class="cm-src"><button data-cma="draw">${cmSvg('draw')}<b>${S.draw?'Draw more':'Draw it'}</b></button><label>${cmSvg('cam')}<b>${c.kind==='photo'?'New photo':'Add a photo'}</b><input type="file" accept="image/*" data-kind="photo"></label><label>${cmSvg('cut')}<b>Drawing on paper</b><input type="file" accept="image/*" data-kind="cut"></label></div>
       ${S.photo?`<p class="cs-say">Slide it on the card with one finger. Two fingers make it bigger or turn it.</p><div class="cm-size"><span>Size</span><input type="range" id="cmZoom" min=".3" max="4" step=".02" value="${c.pos.s}" aria-label="Size"><button data-cma="turn">Turn</button><button data-cma="off">Take off</button></div>${c.kind==='photo'?h('Photo look')+`<div class="cs-row pills">${CM_LOOKS.map(([k,n])=>`<button data-cmv="look" data-v="${k}" aria-pressed="${c.look===k}">${n}</button>`).join('')}</div>`:''}${c.kind==='cut'?h('Art style')+row([...(S.red?[['ai','Redrawn']]:[]),...CM_ARTS].map(([k,n])=>it('look',k,n,`<canvas class="cm-inkp" data-ink="${k}"></canvas>`,c.look===k)).join(''))+'<button class="cs-link" data-cma="redo">Redraw with a grown-up</button>':''}`:''}
       ${h('Background')}${row(CM_SCENES.map(([k,n])=>it('scene',k,n,`<canvas data-sc="${k}"></canvas>`,c.scene===k)).join(''))}`;paintMinis();paintInks()}
    if(t==='words')tray.innerHTML=[['name','Name',22,'What is it called?'],['title','Who is it?',30,'Guards the biscuit tin'],['move','Special move',24,'Sock Tornado'],['text','What does the move do?',100,'Makes every sock go missing']].map(([k,l,n,p])=>`<label class="fl">${l}<input data-cmw="${k}" maxlength="${n}" autocomplete="off" enterkeyhint="done" value="${esc(c[k])}" placeholder="${esc(p)}"></label>`).join('')+'<button class="cs-link" data-cma="idea">Give me an idea</button>';
    if(t==='power')tray.innerHTML=`<div class="cm-pows">${CM_POWERS.map(p=>`<button class="cs-it" data-cmv="power" data-v="${p[0]}" aria-pressed="${c.power===p[0]}"><span class="cs-pic"><canvas data-gem="${p[0]}" width="180" height="180"></canvas></span><b>${p[1]}</b></button>`).join('')}</div>`,tray.querySelectorAll('[data-gem]').forEach(async cv=>{const i=await cmIcon(cv.dataset.gem,'#ffffff');cmGem(cv.getContext('2d'),90,88,70,cv.dataset.gem,i)});
    if(t==='frame'){tray.innerHTML=`<div class="cm-frs">${CM_FRAMES.map(f=>it('frame',f[0],f[1],'',c.frame===f[0])).join('')}</div>`;tray.querySelectorAll('.cs-it').forEach(b=>b.querySelector('.cs-pic').append(mini(b.dataset.v,c.power)))}
    if(t==='shine')tray.innerHTML=h('Where it shines')+`<div class="cs-row pills">${CM_SHINES.map(([k,n])=>`<button data-cmv="shine" data-v="${k}" aria-pressed="${c.shine===k}">${n}</button>`).join('')}</div>`+h('Pattern')+row(CM_FOILS.map(([k,n])=>it('foil',k,n,`<span class="cs-mc m-full">${csFoil(k)}<i></i></span>`,c.foil===k)).join(''));
    if(t==='stats'){tray.innerHTML=`<p class="cs-say cm-left"></p>${CM_STATS.map((n,i)=>`<div class="cm-stat" data-i="${i}"><b>${n}</b><button data-d="-1" aria-label="Less ${n}">−</button><span class="cm-pips" aria-hidden="true">${'<i></i>'.repeat(10)}</span><em></em><button data-d="1" aria-label="More ${n}">+</button></div>`).join('')}`;pips()}}
  function pips(){tray.querySelectorAll('.cm-stat').forEach(r=>{const v=c.stats[r.dataset.i];r.querySelector('em').textContent=v;r.querySelectorAll('i').forEach((p,i)=>p.classList.toggle('on',i<v))});const n=left(),l=tray.querySelector('.cm-left');if(l)l.innerHTML=n?`<b>${n} point${n===1?'':'s'}</b> left to share out.`:'All 24 points used. Take some away to use them somewhere else.'}
  const press=(b,s)=>tray.querySelectorAll(s).forEach(o=>o.setAttribute('aria-pressed',o===b));
  body.querySelector('.cs-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-cmt]');if(!b||b.dataset.cmt===getTab())return;setTab(b.dataset.cmt);sfx?.('tap');draw()});
  body.querySelector('.cs-dice').addEventListener('click',()=>{const o={power:cmPick(CM_POWERS.filter(p=>p[0]!==c.power))[0],frame:cmPick(CM_FRAMES.filter(f=>f[0]!==c.frame))[0],scene:cmPick(CM_SCENES)[0],foil:cmPick(CM_FOILS)[0],shine:cmPick(CM_SHINES.slice(1))[0]};sfx?.('ball');buzz(12);Object.assign(c,o);cmRelook(c,S);set({});draw()});
  body.querySelector('.cm-ok').addEventListener('click',async()=>{if(cmBig)return;document.activeElement?.blur?.();if(!CM.L.includes(c))dirty=true;await flush();sfx?.('catch');buzz([20,40,30]);
    await cmHold(pair,c,S);if(cmBig){const back=cmBig,r=back.ov.getBoundingClientRect();fxPop?.(back.ov,r.width/2,(r.height-92)/2,[cmPow(c.power)[2],cmPow(c.power)[3],'#ffffff'],46,1);backSheet()}}); // the page behind goes back to his cards, where this one will land
  tray.addEventListener('click',async e=>{const q=s=>e.target.closest(s);let b;
    if(b=q('[data-cmv]')){const k=b.dataset.cmv,v=b.dataset.v;if(c[k]===v)return;sfx?.('tap');buzz(6);press(b,`[data-cmv="${k}"]`);c[k]=v;if(k==='foil'&&c.shine==='none'){c.shine='picture';tray.querySelectorAll('[data-cmv="shine"]').forEach(o=>o.setAttribute('aria-pressed',o.dataset.v==='picture'))}if(k==='power')tray.style.setProperty('--tc',cmPow(v)[3]);if(k==='look'||k==='power'){if(c.kind==='cut')await wait(40);cmRelook(c,S)}set({})}
    else if(b=q('[data-d]')){const i=+b.closest('.cm-stat').dataset.i,v=c.stats[i]+ +b.dataset.d;if(v<1||v>10)return;if(+b.dataset.d>0&&!left()){const l=tray.querySelector('.cm-left');if(!RM)l.animate([{transform:'translateX(0)'},{transform:'translateX(7px)'},{transform:'translateX(-5px)'},{transform:'none'}],{duration:260});buzz(20);return}
      c.stats=c.stats.map((s,j)=>j===i?v:s);sfx?.('tap');pips();keep();quick()}
    else if(b=q('[data-cma]')){const a=b.dataset.cma;sfx?.('tap');
      if(a==='draw')cmPad(c,S,pair,()=>{keep();quick();draw()});
      if(a==='redo'){await flush();cmRedo(c,S)}
      if(a==='turn'){c.pos={...c.pos,r:(Math.round(c.pos.r/15)*15+15)%360};keep();quick()}
      if(a==='off'){S.src=S.photo=S.red=null;set({photo:null,redraw:null,full:false,kind:'',look:'',pos:{x:.5,y:.5,s:1,r:0}});draw()}
      if(a==='idea'){Object.assign(c,{name:(cmPick(CM_IDEA.a)+' '+cmPick(CM_IDEA.b)).slice(0,22),title:cmPick(CM_IDEA.t),move:cmPick(CM_IDEA.m),text:cmPick(CM_IDEA.x)});tray.querySelectorAll('[data-cmw]').forEach(i=>i.value=c[i.dataset.cmw]);set({})}}});
  tray.addEventListener('input',e=>{const w=e.target.dataset?.cmw;if(w){c[w]=e.target.value;keep();quick()}if(e.target.id==='cmZoom'){c.pos={...c.pos,s:+e.target.value};keep();quick(.5)}});
  tray.addEventListener('focusin',e=>{if(e.target.dataset?.cmw)setTimeout(()=>e.target.closest('.fl')?.scrollIntoView({block:'start'}),350)});
  tray.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.cmw)e.target.blur()});
  tray.addEventListener('change',async e=>{if(e.target.id==='cmZoom'){quick();return}const f=e.target.files?.[0],kind=e.target.dataset.kind;if(!f||!kind)return;e.target.value='';const lab=e.target.closest('label');lab.classList.add('busy');
    let im=await cmImg(f);if(im){const k=Math.min(1,(kind==='cut'?1400:1200)/Math.max(im.width,im.height));if(k<1){const s=cmCanvas(Math.round(im.width*k),Math.round(im.height*k)),g=s.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(im,0,0,s.width,s.height);im=s}}
    if(!im){lab.classList.remove('busy');toast('That picture could not be opened');return}
    let use=kind;if(kind==='cut'){await wait(30);const cut=cmCut(im);if(cut){im=cut;if(c.kind!=='cut')c.scene='white'}else{use='photo';toast('I couldn\'t find the drawing, so here is the whole photo')}}
    c.redraw=null;c.full=false;S.red=null;c.photo=await cmToBlob(im,use==='cut'?'image/png':'image/jpeg',.88);S.src=im;c.kind=use;c.look=use==='cut'?'toon':'';c.pos=use==='cut'?{x:.5,y:.47,s:.92,r:0}:{x:.5,y:.5,s:1,r:0};cmRelook(c,S);sfx?.('pop');set({});draw()});
  draw()}
// leaving in any way (back, swipe, app put away) saves first
const _shCm=closeSheet;closeSheet=async function(a){cmEd?.flush();cmEd=null;return _shCm(a)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){cmPadOn?.keep();cmEd?.flush()}});

/* ---------- the drawing pad: the picture fills the screen, tools underneath ---------- */
let cmPadOn=null;
const CM_TOOLS=[['pen','Pen'],['crayon','Crayon'],['glow','Glow'],['fill','Fill'],['part','Parts'],['rub','Rubber']];
const CM_INKS=['#1b1d2b','#ffffff','#8a90a3','#8a5a35','#e8293f','#ff7a2b','#ffc62e','#5fce3a','#138a4e','#29b8f0','#2456e0','#7a3fe0','#ff5fb0','#ffc9a3'],CM_SIZES=[6,12,22,40];
let cmGrain=null;
function cmCrayon(g,col){if(!cmGrain){const r=cmRnd(77);cmGrain=Array.from({length:96*96},()=>r()<.7?.75+r()*.25:r()*.3)}const t=cmCanvas(96,96),q=t.getContext('2d'),D=q.createImageData(96,96),n=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16));cmGrain.forEach((a,i)=>{D.data.set([...n,a*255],i*4)});q.putImageData(D,0,0);return g.createPattern(t,'repeat')}
// fill: everything the finger's spot can reach. On empty paper the colour goes in behind the lines, so no pale edge is left
function cmFill(cv,x,y,col){const w=cv.width,h=cv.height,g=cv.getContext('2d',{willReadFrequently:true}),D=g.getImageData(0,0,w,h).data,s=(y*w+x)*4,empty=D[s+3]<128,R=[D[s],D[s+1],D[s+2]],same=i=>{const j=i*4;return empty?D[j+3]<128:D[j+3]>=128&&Math.abs(D[j]-R[0])+Math.abs(D[j+1]-R[1])+Math.abs(D[j+2]-R[2])<70};
  const n=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)),M=new Uint8Array(w*h),St=new Int32Array(w*h);let t=0;St[t++]=y*w+x;M[y*w+x]=1;while(t){const i=St[--t],X=i%w;if(X&&!M[i-1]&&same(i-1)){M[i-1]=1;St[t++]=i-1}if(X<w-1&&!M[i+1]&&same(i+1)){M[i+1]=1;St[t++]=i+1}if(i>=w&&!M[i-w]&&same(i-w)){M[i-w]=1;St[t++]=i-w}if(i<w*(h-1)&&!M[i+w]&&same(i+w)){M[i+w]=1;St[t++]=i+w}}
  const c=cmCanvas(w,h),q=c.getContext('2d'),I=q.createImageData(w,h);for(let i=0;i<M.length;i++)if(M[i]){const j=i*4;I.data[j]=n[0];I.data[j+1]=n[1];I.data[j+2]=n[2];I.data[j+3]=255}q.putImageData(I,0,0);
  g.save();g.globalCompositeOperation=empty?'destination-over':'source-over';for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1],[0,0]])g.drawImage(c,a*(empty?2:1),b*(empty?2:1));g.restore()}
function cmPad(c,S,pair,after){if(cmPadOn)return;const ov=document.createElement('div'),P=cmWin(c.frame).map(([x,y])=>`${((x-CM_AX)/CM_AW*100).toFixed(2)} ${((y-CM_AY)/CM_AH*100).toFixed(2)}`).join('L');
  ov.className='cs-big cm-pad';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Draw my picture');ov.style.setProperty('--tc',cmPow(c.power)[3]);
  ov.innerHTML=`<i class="cs-dim"></i><div class="cm-top"><button data-p="undo" disabled>Undo</button><button data-p="clear">Clear</button><button data-p="done" class="cm-ok">Done</button></div><div class="cm-sheet"><canvas class="cm-bg"></canvas><canvas class="cm-dr"></canvas><canvas class="cm-lv"></canvas><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill-rule="evenodd" d="M-1-1H101V101H-1ZM${P}Z"/></svg></div>
   <div class="cm-tools"><div class="cm-tl" role="toolbar" aria-label="Tools">${CM_TOOLS.map(([k,l])=>`<button data-tl="${k}">${l}</button>`).join('')}</div><div class="cm-mid"></div><div class="cm-inks">${[...CM_INKS,cmPow(c.power)[3],cmPow(c.power)[2]].map(k=>`<button data-ink="${k}" style="--c:${k}" aria-label="Colour"></button>`).join('')}</div></div>`;
  document.body.append(ov);const box=ov.querySelector('.cm-sheet'),tl=ov.querySelector('.cm-tools'),mid=ov.querySelector('.cm-mid'),[bg,dr,lv]=box.querySelectorAll('canvas');
  const cw=Math.round(CM_AW*CM_K),ch=Math.round(CM_AH*CM_K);[dr,lv].forEach(v=>{v.width=cw;v.height=ch});const b0=cmCompose(c,{photo:S.photo});bg.width=cw;bg.height=ch;bg.getContext('2d').drawImage(b0,0,0);
  const g=dr.getContext('2d',{willReadFrequently:true}),l=lv.getContext('2d');if(S.draw)g.drawImage(S.draw,0,0,cw,ch);let T={tool:'pen',ink:CM_INKS[0],size:1,part:'blob'},U=[],st=null,moved=false,unsaid=false,touched=!!S.draw;
  const topH=ov.querySelector('.cm-top').offsetHeight,room=()=>Math.min(innerWidth-20,(innerHeight-topH-tl.offsetHeight-22)*CM_AW/CM_AH);
  function ui(){ov.querySelectorAll('[data-tl]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tl===T.tool));ov.querySelectorAll('[data-ink]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ink===T.ink));ov.querySelector('[data-p=undo]').disabled=!U.length;
    const sizes=`<div class="cm-szs">${CM_SIZES.map((s,i)=>`<button data-sz="${i}" aria-pressed="${T.size===i}" aria-label="Size ${i+1}"><i style="--z:${6+i*7}px"></i></button>`).join('')}</div>`;
    mid.innerHTML=T.tool==='fill'?'<p>Tap a space to fill it with colour.</p>':T.tool==='part'?`<div class="cm-parts">${CM_PARTS.map(([k,n])=>`<button data-pt="${k}" aria-pressed="${T.part===k}" aria-label="${n}">${cmPartSVG(k,T.ink==='#1b1d2b'?cmPow(c.power)[3]:T.ink)}</button>`).join('')}</div>${sizes}`:sizes}
  const partCol=()=>T.ink==='#1b1d2b'?cmPow(c.power)[3]:T.ink; // a black creature would hide its own outline
  ui();const w=room();box.style.width=w+'px';box.style.height=w*CM_AH/CM_AW+'px';const end={x:(innerWidth-w)/2,y:topH+(innerHeight-topH-tl.offsetHeight-w*CM_AH/CM_AW)/2};
  // it grows out of the card's own window, and goes back the same way
  const win=()=>{const r=pair.getBoundingClientRect(),k=r.width/CM_W;return {x:r.left+CM_AX*k,y:r.top+CM_AY*k,z:CM_AW*k/w}},at=(a,q)=>box.style.transform=`translate(${lerp(a.x,end.x,q)}px,${lerp(a.y,end.y,q)}px) scale(${lerp(a.z,1,q)})`;
  let live=false;{const a=win();at(a,0);void ov.offsetWidth;ov.classList.add('in');play(560,t=>at(a,springX(t/1000,SP.lift.T,0))).then(()=>{at(a,1);live=true})}
  const undoPoint=()=>{const k=cmCanvas(cw,ch);k.getContext('2d').drawImage(dr,0,0);U.push(k);if(U.length>8){const o=U.shift();o.width=o.height=0}ov.querySelector('[data-p=undo]').disabled=false;touched=true;moved=true};
  const pt=e=>{const r=box.getBoundingClientRect();return [(e.clientX-r.left)/r.width*cw,(e.clientY-r.top)/r.height*ch]};
  const trace=(q,p)=>{q.beginPath();q.moveTo(...p[0]);if(p.length<3)q.lineTo(p[p.length-1][0]+.1,p[p.length-1][1]);else{for(let i=1;i<p.length-1;i++)q.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);q.lineTo(...p[p.length-1])}q.stroke()};
  const partSize=()=>CM_PARTS.find(p=>p[0]===T.part)[2]*[.45,.7,1,1.4][T.size]*CM_K;
  let im=null;function paint(q=l){if(!st)return;if(q===l)l.clearRect(0,0,cw,ch);if(st.tool==='part'){if(im){const s=partSize(),p=st.p[st.p.length-1];q.drawImage(im,p[0]-s/2,p[1]-s/2,s,s)}return}
    q.save();q.lineCap=q.lineJoin='round';const z=CM_SIZES[T.size]*CM_K;
    if(st.tool==='glow'){q.strokeStyle=T.ink;[[2.7,.16],[1.8,.3],[1,1]].forEach(([k,a])=>{q.globalAlpha=a;q.lineWidth=z*k;trace(q,st.p)});q.globalAlpha=.85;q.strokeStyle='#ffffff';q.lineWidth=z*.42;trace(q,st.p)}
    else{q.lineWidth=z*(st.tool==='crayon'?1.15:1);q.strokeStyle=st.pat||T.ink;trace(q,st.p)}q.restore()}
  let raf=0;const soon=()=>{raf=raf||requestAnimationFrame(()=>{raf=0;paint()})};
  box.addEventListener('pointerdown',async e=>{if(!live||st||!e.isPrimary)return;e.preventDefault();const p=pt(e);
    if(T.tool==='fill'){undoPoint();cmFill(dr,Math.max(0,Math.min(cw-1,Math.round(p[0]))),Math.max(0,Math.min(ch-1,Math.round(p[1]))),T.ink);sfx?.('pop');buzz(8);return}
    box.setPointerCapture?.(e.pointerId);undoPoint();const me=st={id:e.pointerId,tool:T.tool,p:[p],pat:T.tool==='crayon'?cmCrayon(l,T.ink):null};
    if(T.tool==='part'){im=null;im=await cmPart(T.part,partCol());if(me.over){st=me;paint(g);st=im=null;l.clearRect(0,0,cw,ch);return}}if(st===me&&T.tool!=='rub')soon();if(T.tool==='rub')rub()});
  const rub=()=>{const p=st.p;g.save();g.globalCompositeOperation='destination-out';g.lineCap=g.lineJoin='round';g.lineWidth=CM_SIZES[T.size]*CM_K*1.5;g.beginPath();g.moveTo(...(p[p.length-2]||p[0]));g.lineTo(p[p.length-1][0]+.1,p[p.length-1][1]);g.stroke();g.restore()};
  box.addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.id)return;const L=e.getCoalescedEvents?.()||[];for(const q of L.length?L:[e]){const p=pt(q),z=st.p[st.p.length-1];if(st.tool!=='part'&&Math.hypot(p[0]-z[0],p[1]-z[1])<3)continue;st.p.push(p);if(st.tool==='rub')rub()}if(st.tool!=='rub')soon()});
  const up=e=>{if(!st||e.pointerId!==st.id)return;cancelAnimationFrame(raf);raf=0;if(st.tool==='part'){buzz(8);sfx?.('pop');if(!im){st.over=true;st=null;return}}if(st.tool!=='rub')paint(g);l.clearRect(0,0,cw,ch);st=null;im=null};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
  const blank=()=>{const D=g.getImageData(0,0,cw,ch).data;for(let i=3;i<D.length;i+=16)if(D[i])return false;return true};
  const keep=async()=>{if(!moved)return;moved=false;if(!touched||blank()){S.draw=null;c.draw=null}else{const k=cmCanvas(cw,ch);k.getContext('2d').drawImage(dr,0,0);S.draw=k;c.draw=await cmToBlob(k)}};
  async function done(){if(!cmPadOn||!live)return;live=false;const ch2=moved||unsaid;await keep();if(ch2)after();ov.classList.add('out');const a=win();await play(380,t=>at(a,1-HAND(t/380)));U.forEach(k=>k.width=k.height=0);ov.remove();cmPadOn=null}
  cmPadOn={done,keep:()=>{if(moved)keep().then(()=>{unsaid=true;cmEd?.touch();return cmEd?.flush()})}};
  ov.addEventListener('click',e=>{const q=s=>e.target.closest(s);let b;if(b=q('[data-p]')){const k=b.dataset.p;if(k==='done'){sfx?.('pop');done();return}sfx?.('tap');
      if(k==='undo'&&U.length){const u=U.pop();g.clearRect(0,0,cw,ch);g.drawImage(u,0,0);u.width=u.height=0;moved=true;ov.querySelector('[data-p=undo]').disabled=!U.length}
      if(k==='clear'){undoPoint();g.clearRect(0,0,cw,ch)}}
    else if(b=q('[data-tl]')){T.tool=b.dataset.tl;if(T.tool==='part')T.size=2;sfx?.('tap');ui()}
    else if(b=q('[data-ink]')){T.ink=b.dataset.ink;if(T.tool==='rub')T.tool='pen';sfx?.('tap');const y=mid.querySelector('.cm-parts')?.scrollLeft;ui();if(y)mid.querySelector('.cm-parts').scrollLeft=y}
    else if(b=q('[data-sz]')){T.size=+b.dataset.sz;sfx?.('tap');mid.querySelectorAll('[data-sz]').forEach(o=>o.setAttribute('aria-pressed',o===b))}
    else if(b=q('[data-pt]')){T.part=b.dataset.pt;sfx?.('tap');mid.querySelectorAll('[data-pt]').forEach(o=>o.setAttribute('aria-pressed',o===b))}})}

/* ---------- its door on the Trainer page ---------- */
if(typeof renderTrainer==='function'){const _rtCm=renderTrainer;const say=()=>{const n=CM.L?.length;return n?`${n} card${n===1?'':'s'} made by you`:'Draw it or take a photo'};renderTrainer=function(){_rtCm();const g=$('#trainerBody .play-grid');if(!g||g.querySelector('.pc-maker'))return;
  g.insertAdjacentHTML('afterbegin',`<button class="pcard pc-maker" data-fn="openMaker"><b>Design my own card</b><span>${say()}</span></button>`);if(!CM.L)cmLoad().then(()=>{const s=$('#trainerBody .pc-maker>span:last-child');if(s)s.textContent=say()})}}
