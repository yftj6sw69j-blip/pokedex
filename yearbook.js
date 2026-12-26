/* yearbook.js: "My Card Book", one book for each year, to turn on the phone and to print and keep.
   JOURNEY (MeFit: one object, no fades): the closed book rises onto the page → its cover lifts a little and drops, so he
     sees there are pages inside → he turns every page by hand, and it lands with the speed his finger left it.
   PAPER: the book leaves the app as one A4 PDF (ybPdf), because a phone prints a PDF exactly as it is, and a file can be kept
     for years. The PDF is made on the phone. It is behind the grown-ups question, as photos of him may be in it.
   PRIVATE: photos added here live only in this device's own database (YB_DB), like maker.js. Never put them in localStorage,
     prof or own, or family sync and the backup file would send them. What is on or off is in localStorage under YB_KEY.
   BATTERY: no loops. Pages are painted when they are next to the open one, and five are kept.
   Loads after ybpages.js and before slidein.js. Names start yb, classes yb-. */
const YB_KEY='pokedex.book.v1',YB_DB=KIDDB+'pokedex-book';let YB={off:{}};try{YB={...YB,...JSON.parse(localStorage.getItem(YB_KEY)||'{}')}}catch(e){}
const ybSave=()=>{try{localStorage.setItem(YB_KEY,JSON.stringify(YB))}catch(e){}};
const ybDb=()=>new Promise((res,rej)=>{const r=indexedDB.open(YB_DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('p',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const ybDo=async(mode,f)=>{const db=await ybDb();try{return await new Promise((res,rej)=>{const t=db.transaction('p',mode),r=f(t.objectStore('p'));t.oncomplete=()=>res(r&&r.result);t.onerror=t.onabort=()=>rej(t.error)})}finally{db.close()}};
if(typeof startFresh==='function'){const _sfYb=startFresh;startFresh=function(){try{localStorage.removeItem(YB_KEY);indexedDB.deleteDatabase(YB_DB)}catch(e){}return _sfYb()}}
let ybPhotos=[],ybAt={y:0,i:0,met:false};
// in January and February he wants the year that has just ended
const ybStart=()=>{const Y=ybYears(),n=new Date();return n.getMonth()<2&&Y.includes(n.getFullYear()-1)?n.getFullYear()-1:Y[0]};

function openYearbook(){const y=ybStart();if(!y){toast('Add a card first, then your book can begin!');return}ybAt={y,i:0,met:false};openSheet('My Card Book',ybPage)}
function ybPage(body){body.innerHTML=`<div class="yb-st" data-noswipe><div class="yb-wait"><span class="ball"></span><p>Making your book…</p></div></div><div class="yb-more"></div>`;ybFill(body)}
async function ybFill(body){const y=ybAt.y;await Promise.all([cmLoad(),nmLoad(),ybDo('readonly',s=>s.getAll()).then(L=>{ybPhotos=L||[]}).catch(()=>{}),Promise.race([waitPrices([...new Set(ybCards(y).map(c=>c.id))]),wait(4000)])]);if(!body.isConnected||ybAt.y!==y)return;
  const D=ybData(y,ybPhotos),off=YB.off[y]||{};if(!D.L.length){body.innerHTML='<p class="hint">There are no cards in this book yet.</p>';return}
  const P=ybPlan(D,off),box=body.querySelector('.yb-more'),Y=ybYears(),mine=ybPhotos.filter(p=>p.y===y).sort((a,b)=>String(a.t).localeCompare(String(b.t))),full=ybPlan(D,{}),has1=k=>full.some(p=>p.k===k);ybAt.i=Math.min(ybAt.i,P.length-1);
  const why={own:'Design a card to fill this chapter',pics:'Add a photo to fill this chapter',worth:showGBP()?'No prices yet':'Prices are switched off',recs:'Not enough cards yet',best:'Not enough cards yet'};
  box.innerHTML=`<div class="yb-bar"><button class="yb-pv" aria-label="Page before"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span role="status"><b></b><small></small></span><button class="yb-nx" aria-label="Next page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
   <button class="cta yb-out">Print or save my book</button>
   ${Y.length>1?`<h3 class="tp-h">Which year?</h3><div class="filters wrap">${Y.map(v=>`<button class="chip" data-yby="${v}" aria-pressed="${v===y}">${v}</button>`).join('')}</div>`:''}
   <h3 class="tp-h">My photos</h3><p class="sub yb-p">Opening packs, a card swap, Christmas morning. They go in the Photos and memories chapter.</p>
   <div class="yb-pics">${mine.map(p=>`<button data-ybp="${p.id}" aria-label="${esc(p.text||'Photo')}"><img src="${ybUrl(p)}" alt=""></button>`).join('')}<label class="yb-add"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Add a photo</span><input type="file" accept="image/*"></label></div>
   <h3 class="tp-h">What goes in</h3><div class="yb-list">${YB_CH.map(([k,t,c])=>`<button role="switch" data-ybk="${k}" aria-checked="${!off[k]&&has1(k)}" ${has1(k)?'':'disabled'} style="--c:${c}"><i class="yb-tab"></i><span><b>${t}</b>${has1(k)?(n=>n>1?`<small>${n} pages</small>`:'')(full.filter(p=>p.k===k).length):`<small>${why[k]||'Nothing here yet'}</small>`}</span><span class="yb-tg"><i></i></span></button>`).join('')}</div>
   <p class="hint">Your photos stay on this device. They leave it only when a grown-up prints, saves or shares the book.</p>`;
  const B=ybBook(body.querySelector('.yb-st'),D,P,i=>{ybAt.i=i;box.querySelector('.yb-bar b').textContent=P[i].t;box.querySelector('.yb-bar small').textContent=`Page ${i+1} of ${P.length}`;box.querySelector('.yb-pv').disabled=!i;box.querySelector('.yb-nx').disabled=i===P.length-1});
  box.querySelector('.yb-pv').onclick=()=>B.turn(-1);box.querySelector('.yb-nx').onclick=()=>B.turn(1);
  const redo=()=>{const b=body.isConnected&&body;if(!b)return;const s=$('#sheet'),t=s.scrollTop;b.querySelector('.yb-st').innerHTML='';ybFill(b).then(()=>{s.scrollTop=t})};
  box.onclick=e=>{const s=e.target.closest('[data-ybk]'),v=e.target.closest('[data-yby]'),ph=e.target.closest('[data-ybp]');
    if(s){sfx?.('tap');const k=s.dataset.ybk,o=YB.off[y]=YB.off[y]||{};if(o[k])delete o[k];else o[k]=1;ybSave();s.setAttribute('aria-checked',!o[k]);ybAt.i=0;clearTimeout(ybPage.t);ybPage.t=setTimeout(redo,420)} // after the switch has landed
    else if(v){sfx?.('tap');ybAt={y:+v.dataset.yby,i:0,met:false};refreshSheet()}
    else if(ph)ybPhoto(ybPhotos.find(p=>p.id===ph.dataset.ybp));
    else if(e.target.closest('.yb-out'))ybGate(y)};
  box.querySelector('.yb-add input').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const blob=await ybShrink(f);if(!blob){toast('That photo could not be opened');return}
    const n=new Date();ybPhoto({id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),y,t:(n.getFullYear()===y?n:new Date(y,11,31,12)).toISOString(),text:'',blob},true)}}

/* ---------- the book in his hand ----------
   One page at a time. .yb-top turns about its left edge; under it is the page after; what has been turned lies to the left,
   where only its edge shows. a = angle in degrees, 0 flat to -180 turned over. */
const YB_KEEP=5;
function ybBook(st,D,P,onPage){const W=Math.min(400,st.clientWidth-56,Math.max(230,(innerHeight-300)*YB_W/YB_H)),H=W*YB_H/YB_W,k=W*Math.min(3,devicePixelRatio||1)/YB_W,C=new Map();
  const get=i=>{if(i<0||i>=P.length)return null;let c=C.get(i);if(!c){c=ybPaint(D,P,i,k).then(v=>{c.v=v;return v});c.catch(e=>{console.error(e);C.delete(i)});C.set(i,c)}
    if(C.size>YB_KEEP)[...C.keys()].sort((a,b)=>Math.abs(b-at)-Math.abs(a-at)).slice(0,C.size-YB_KEEP).forEach(j=>C.delete(j));return c};
  let at=ybAt.i,a=0,run=0,busyT=false,drag=null;
  st.innerHTML=`<div class="yb-bk" style="width:${W}px;height:${H}px" role="img"><div class="yb-left"></div><div class="yb-pg yb-un"></div><div class="yb-pg yb-top"><div class="yb-f"></div><div class="yb-b"></div></div></div>`;st.style.height=H+58+'px'; // a page standing up looks about 1 ÷ (1 − W ÷ 2600) times as tall: 25 px more at each end
  const bk=st.firstChild,un=bk.querySelector('.yb-un'),top=bk.querySelector('.yb-top'),face=top.querySelector('.yb-f'),left=bk.querySelector('.yb-left');
  const put=(el,i)=>{const c=C.get(i);el.replaceChildren(...(c?.v?[c.v]:[]));if(c&&!c.v)c.then(v=>{if(+el.dataset.i===i)el.replaceChildren(v)}).catch(()=>{});el.dataset.i=i};
  // light: a page standing up is in shade, and throws some on the page below
  const show=()=>{top.style.transform=`rotateY(${a}deg)`;const s=Math.sin(-a*Math.PI/180);top.style.setProperty('--s',(.34*s).toFixed(3));un.style.setProperty('--s',(a>-90?.3*(1+a/90):0).toFixed(3))};
  // i = the page that is being held: it is flat at 0 and gone at -180
  const lay=(i,ang)=>{a=ang;get(i);put(face,i);if(i+1<P.length){get(i+1);put(un,i+1);un.hidden=false}else un.hidden=true;left.hidden=i===0;show()};
  const rest=()=>{lay(at,0);get(at+1);if(at)get(at-1);bk.setAttribute('aria-label',`${P[at].t}, page ${at+1}`);onPage(at)};
  // a spring worked out step by step, so it can start at the speed of his finger. LIFT with no bounce: a page can't go through the book
  const land=async(to,v=0)=>{const id=++run,w=2*Math.PI/.55;if(RM){a=to;show();return true}let last=performance.now();return new Promise(res=>{(function f(now){if(id!==run||!st.isConnected){res(false);return}let dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
      for(;dt>0;dt-=.004){const h=Math.min(.004,dt);v+=(-w*w*(a-to)-2*w*v)*h;a+=v*h}a=Math.max(-180,Math.min(0,a));if(Math.abs(a-to)<.4&&Math.abs(v)<12){a=to;show();res(true);return}show();requestAnimationFrame(f)})(last)})};
  const ready=async i=>{const c=get(i);if(c&&!c.v)await Promise.race([c.catch(()=>{}),nmReal(6000)])};
  // the page before comes back from the left, so it is the one that is held
  const turn=async d=>{if(busyT||drag||at+d<0||at+d>=P.length)return;busyT=true;await ready(at+d);if(!st.isConnected)return;sfx?.('flip');buzz(6);if(d>0){lay(at,0);await land(-180)}else{lay(at-1,-180);await land(0)}at+=d;busyT=false;rest()};
  st.onpointerdown=e=>{if(busyT||drag||e.button)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),d:0,v:0,lx:e.clientX,lt:performance.now()}};
  st.onpointermove=e=>{const g=drag;if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x,dy=e.clientY-g.y,now=performance.now();
    if(!g.d){if(Math.hypot(dx,dy)<8)return;if(Math.abs(dy)>Math.abs(dx)){drag=null;return}g.d=dx<0?1:-1;g.x=e.clientX;try{st.setPointerCapture(e.pointerId)}catch(x){}
      if(at+g.d<0||at+g.d>=P.length){g.stop=true}else if(g.d<0)lay(at-1,-180)}
    const go1=e.clientX-g.x;g.v=lerp(g.v,(e.clientX-g.lx)/Math.max(4,now-g.lt),.5);g.lx=e.clientX;g.lt=now;
    if(g.stop){a=g.d>0?Math.max(-9,go1*.05):0;show();return}
    // the edge he holds follows his finger: moving it by the page's width twice (from right to left of the spine) is half a turn
    const u=clamp01(Math.abs(Math.sign(go1)===-g.d?go1:0)/(W*1.15)),t=Math.acos(1-2*u)*180/Math.PI;a=g.d>0?-t:-180+t;show()};
  const up=async e=>{const g=drag;if(!g||e.pointerId!==g.id)return;if(!g.d){drag=null;if(e.type==='pointerup'&&performance.now()-g.t<400){const r=bk.getBoundingClientRect();turn(e.clientX<r.left+r.width*.35?-1:1)}return}
    busyT=true;drag=null;const v=performance.now()-g.lt>90?0:g.v,deg=v*1000*180/(W*1.15);if(g.stop){await land(0,0);busyT=false;rest();return}
    const go2=g.d>0?a+deg*.12<-70:a+deg*.12>-110;if(go2){sfx?.('flip');buzz(6)}await land(g.d>0?(go2?-180:0):(go2?0:-180),deg);if(go2)at+=g.d;busyT=false;rest()};
  st.onpointerup=up;st.onpointercancel=up;
  (async()=>{const meet=!ybAt.met;ybAt.met=true;busyT=true;if(meet)bk.style.visibility='hidden';if(meet)st.insertAdjacentHTML('beforeend','<div class="yb-wait"><span class="ball"></span><p>Making your book…</p></div>');onPage(at);
    await ready(at);if(!st.isConnected)return;st.querySelector('.yb-wait')?.remove();lay(at,0);if(meet){
      // rises from below the window it sits in, on LIFT; then the cover opens 26 degrees and drops shut
      const y0=H+60;bk.style.transform=`translateY(${y0}px)`;bk.style.visibility='';await play(640,t=>{bk.style.transform=`translateY(${y0*(1-springX(t/1000,SP.lift.T,SP.lift.b))}px)`});bk.style.transform='';
      if(!RM&&P.length>1){await Promise.race([get(1).catch(()=>{}),nmReal(2500)]);await play(900,t=>{a=-26*Math.sin(Math.PI*HAND(t/900))**2;show()});a=0}}
    busyT=false;rest()})();
  return {turn}}

/* ---------- his own photos ---------- */
const YB_URL=new Map();const ybUrl=p=>{let u=YB_URL.get(p.id);if(!u){u=URL.createObjectURL(p.blob);YB_URL.set(p.id,u)}return u};
// drawn again as a new picture, so the place and time hidden inside a photo are dropped. 1500 px prints sharply across the page
async function ybShrink(f){const im=await cmImg(f);if(!im)return null;const k=Math.min(1,1500/Math.max(im.width,im.height)),cv=cmCanvas(Math.round(im.width*k),Math.round(im.height*k));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);return cmToBlob(cv,'image/jpeg',.86)}
function ybPhoto(p,fresh){if(!p)return;openSheet(fresh?'New photo':'My photo',body=>{body.innerHTML=`<img class="yb-big" src="${ybUrl(p)}" alt=""><label class="fl yb-w">What was happening?<textarea class="search" maxlength="140" placeholder="My first pack of the year!">${esc(p.text)}</textarea></label><label class="fl">When was it?<input type="date" min="${p.y}-01-01" max="${p.y}-12-31" value="${ybIso(p.t)}"></label>
    <button class="cta">Put it in my book</button>${fresh?'':'<button class="ghost yb-del">Take it out</button>'}`;
  body.querySelector('.cta').onclick=async()=>{const d=body.querySelector('input').value,n={...p,text:body.querySelector('textarea').value.trim()};if(d&&+d.slice(0,4)===p.y&&d!==ybIso(p.t))n.t=new Date(d+'T12:00:00').toISOString();
    try{await ybDo('readwrite',s=>s.put(n))}catch(e){toast('No room to save on this device. Free some space first');return}sfx?.('pop');backSheet()};
  const del=body.querySelector('.yb-del');if(del)del.onclick=async()=>{if(!del.classList.contains('sure')){del.classList.add('sure');del.textContent='Tap again to take it out';return}try{await ybDo('readwrite',s=>s.delete(p.id))}catch(e){toast('It could not be taken out. Try again');return}
    URL.revokeObjectURL(ybUrl(p));YB_URL.delete(p.id);await backSheet();FWD.length=0}})} // a forward swipe must not bring it back
const ybIso=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};

/* ---------- print or save: a grown-up opens it ---------- */
function ybGate(y){const a=6+rnd(4),b=6+rnd(4);openSheet('Print or save',body=>{body.innerHTML=`<p class="sub">Ask a grown-up to help with this part. What is ${a} × ${b}?</p><form class="find"><input class="search" inputmode="numeric" placeholder="Answer" aria-label="Answer"><button class="go" type="submit">Open</button></form><p class="hint" role="status"></p>`;
  body.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(+body.querySelector('input').value===a*b)openSheet('Print or save',B=>ybOut(B,y),{replace:true});else body.querySelector('.hint').textContent='Not quite. Ask a grown-up to help.'})})}
const YB_DPI=220; // print sharpness: 1819 × 2573 px a page
async function ybOut(body,y){const D=ybData(y,ybPhotos),P=ybPlan(D,YB.off[y]||{});body.innerHTML=`<p class="sub" role="status">Making page 1 of ${P.length}…</p><div class="yb-prog"><i></i></div><p class="hint">Keep the app open until it is ready.</p>`;
  const J=[];try{for(let i=0;i<P.length;i++){const cv=await ybPaint(D,P,i,YB_DPI/150);J.push({b:await cmToBlob(cv,'image/jpeg',.88),w:cv.width,h:cv.height});cv.width=cv.height=0;if(!body.isConnected)return; // he left: stop
      body.querySelector('.yb-prog i').style.transform=`scaleX(${(i+1)/P.length})`;body.querySelector('.sub').textContent=i+1<P.length?`Making page ${i+2} of ${P.length}…`:'Putting it together…'}
    if(J.some(j=>!j.b))throw Error('page')}catch(e){console.error(e);if(body.isConnected)body.innerHTML='<p class="sub">The book could not be made this time. Close the app, open it again and have another go.</p>';return}
  const pdf=await ybPdf(J,`Card Book ${y}`),name=`card-book-${y}.pdf`,file=new File([pdf],name,{type:'application/pdf'}),can=!!navigator.canShare?.({files:[file]}),url=URL.createObjectURL(pdf),mb=pdf.size/1048576;setTimeout(()=>URL.revokeObjectURL(url),18e5);if(!body.isConnected)return;
  body.innerHTML=`<p class="sub">The ${y} book is ready: ${P.length} A4 pages, ${mb<1?'under 1':Math.round(mb)} MB.</p>${can?'<button class="cta">Print, save or share</button>':''}<a class="${can?'ghost':'cta'} yb-dl" href="${url}" download="${name}">Save the book</a>
   <div class="yb-tips"><p><b>To print it</b>${can?'Choose Print from the list.':'Open the saved file and choose Print.'} Pick A4 and colour. Both sides of the paper is fine.</p><p><b>To keep it</b>${can?'Choose Save to Files too':'Keep a second copy somewhere safe'}, so the book is never lost.</p><p><b>To bind it</b>There is room down both sides for hole punches, so it fits a ring binder.</p></div>
   <p class="hint">Card pictures and photos are in this file, so think about who you send it to.</p>`;
  body.querySelector('button.cta')?.addEventListener('click',async()=>{try{await navigator.share({files:[file]})}catch(e){if(e?.name!=='AbortError')toast('That did not work. Try Save the book instead')}})}
// the smallest PDF that holds one JPEG on each A4 page (595.28 × 841.89 points)
async function ybPdf(J,title){const enc=new TextEncoder(),out=[],off=[];let n=0;const w=x=>{const b=typeof x==='string'?enc.encode(x):x;out.push(b);n+=b.size??b.length},obj=(i,s)=>{off[i]=n;w(`${i} 0 obj\n${s}\nendobj\n`)};
  w('%PDF-1.4\n');w(new Uint8Array([37,226,227,207,211,10]));obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${J.length}/Kids[${J.map((_,i)=>`${4+i*3} 0 R`).join(' ')}]>>`);obj(3,`<</Title(${title.replace(/[^\w ]/g,'')})>>`);
  J.forEach((j,i)=>{const p=4+i*3,c='q 595.28 0 0 841.89 0 0 cm /I Do Q';obj(p,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${p+2} 0 R>>>>/Contents ${p+1} 0 R>>`);obj(p+1,`<</Length ${c.length}>>\nstream\n${c}\nendstream`);
    off[p+2]=n;w(`${p+2} 0 obj\n<</Type/XObject/Subtype/Image/Width ${j.w}/Height ${j.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.b.size}>>\nstream\n`);w(j.b);w('\nendstream\nendobj\n')});
  const x=n,N=4+J.length*3;w(`xref\n0 ${N}\n0000000000 65535 f \n${Array.from({length:N-1},(_,i)=>String(off[i+1]).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${N}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(out,{type:'application/pdf'})}

/* the way in: a tile in the My awards room */
const _tbYb=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-book')){const y=ybStart();
  g.insertAdjacentHTML('beforeend',`<button class="pcard pc-book" data-fn="openYearbook"><b>My Card Book</b><span>${y?`My ${y} in a book to print and keep`:'A book of my year to print and keep'}</span></button>`)}_tbYb()};
