/* binder2.js: add a card straight from the physical binder ("My binder"): scan it, use a photo, or type it.
   The card goes into the Pokédex as usual, then the binder opens on the exact page and pocket.
   After any new Pokémon, a slip rises from the bottom with its binder page and a "Show me" button.
   Motion (MeFit): the slip rises behind a mask on LIFT and leaves downward; nothing fades. */

let bnRoute=0;
if(typeof openSheet==='function'){const _osB2=openSheet;openSheet=function(...a){document.querySelector('.bn-slip')?.remove();return _osB2(...a)}}
 // when a card was started from the binder sheet (counts for 5 minutes)
function bnAddRow(){return `<div class="bn-add"><div class="bn-t">Add a card to your binder</div>
  <div class="bn-btns"><button class="bn-b" data-fn="bnScan"><span>📷</span>Scan it</button><button class="bn-b" data-fn="bnPhoto"><span>🖼️</span>Photo</button><button class="bn-b" data-fn="bnType"><span>⌨️</span>Type it</button></div>
  <p class="hint">It goes in your Pokédex too, then this binder opens on the right page and pocket.</p></div>`}
const _bRenderB2=bRender;bRender=function(body){_bRenderB2(body);if(body&&!body.querySelector('.bn-add'))body.insertAdjacentHTML('afterbegin',bnAddRow())};
async function bnLeave(){bnRoute=Date.now();if(typeof closeSheet==='function')await closeSheet(true);await go(2)}
async function bnScan(){await bnLeave();if(typeof scanMode!=='undefined')scanMode='add';openScanner()}
async function bnType(){await bnLeave();const s=$('#search');if(s){s.value='';s.focus()}toast('Type the name or number on the card')}
function bnPhoto(){bnPickPhoto(async f=>{await bnLeave();photoFind(f)})}

/* ---------- a photo of a card (from the camera roll or camera): read the name, match the picture ---------- */
function bnPickPhoto(cb){const i=document.createElement('input');i.type='file';i.accept='image/*';i.style.display='none';document.body.appendChild(i);
  i.addEventListener('change',()=>{const f=i.files&&i.files[0];i.remove();if(f)cb(f)},{once:true});i.click()}
async function photoFind(file){const out=$('#results'),title=$('#resTitle');title.hidden=false;title.textContent='Reading your photo…';out.innerHTML='<div class="loading"><span class="ball"></span></div>';
  try{const url=URL.createObjectURL(file),im=await new Promise((res,rej)=>{const x=new Image();x.onload=()=>res(x);x.onerror=rej;x.src=url});
    // the card usually fills most of the photo: try a few framings of the name strip, best match wins
    const W=im.naturalWidth,H=im.naturalHeight,crops=[[.05,.025,.74,.11],[.08,.06,.74,.15],[.1,.1,.72,.2],[.04,0,.8,.08]],w=await nameWorker();let best=null;
    for(const [x0,y0,x1,y1] of crops){const cv=document.createElement('canvas');cv.width=720;cv.height=Math.max(8,Math.round(720*(y1-y0)*H/((x1-x0)*W)));
      const g=cv.getContext('2d');g.filter='grayscale(1) contrast(1.6)';g.drawImage(im,x0*W,y0*H,(x1-x0)*W,(y1-y0)*H,0,0,cv.width,cv.height);if(typeof inkUp==='function')inkUp(cv);
      const {data}=await w.recognize(cv),m=matchName(data.text);if(m&&(!best||m.d<best.d))best=m;if(best&&best.d===0)break}
    const sig=sigOf(im,0,0,W,H);URL.revokeObjectURL(url);
    if(!best){title.textContent='I couldn\'t read the name';out.innerHTML='<p class="hint">Try a photo with the whole card filling the picture and the name easy to see, or type the name above.</p>';return}
    $('#search').value=byNo(best.no).name;findScanned(best.no,sig)}
  catch(e){title.textContent='I couldn\'t read that photo';out.innerHTML='<p class="hint">Try another photo, or type the name above.</p>'}}
// the Add page gets a Photo button under the scan button
(function(){const sb=$('#scanBtn');if(sb&&!$('#photoFindBtn')){const b=document.createElement('button');b.id='photoFindBtn';b.className='ghost photo-find';b.innerHTML='🖼️ Use a photo of the card';
  b.addEventListener('click',()=>bnPickPhoto(photoFind));sb.after(b)}})();

/* ---------- after a catch: binder slip, or straight to the binder page when it came from there ---------- */
function bnSlip(no){const w=bWhere(no),first=(own[no]||[]).length===1;document.querySelector('.bn-slip')?.remove();const s=document.createElement('div');s.className='bn-slip';
  s.innerHTML=`<span class="bi">📒</span><span class="mask"><span><b>${first?'Binder':'Same pocket'}:</b> ${bBinders()>1?'binder '+w.b+', ':''}page ${w.p}, pocket ${w.slot}<small>${first?bSpot(w)+' · '+bSide(w.p)+' page':'Same pocket as your other '+esc(byNo(no).name)+': one pocket per Pokémon. Put your favourite in front, the other behind it'}</small></span></span><span class="bn-bt"><button class="bn-show">Show me</button><button class="bn-what">What is it?</button></span>`;
  document.body.appendChild(s);void s.offsetWidth;s.classList.add('in');riseIn(s);
  const bye=()=>{s.classList.remove('in');s.classList.add('out');setTimeout(()=>s.remove(),RM?0:400)};
  s.querySelector('.bn-show').addEventListener('click',()=>{bye();openBinder(no)},{once:true});s.querySelector('.bn-what').addEventListener('click',()=>{bye();openCardId(no)},{once:true});setTimeout(bye,9000)}
// replace the plain toast from binder.js with the slip
afterCatch=(function(prev){return async function(p,card,lb,la){const route=bnRoute&&Date.now()-bnRoute<3e5;bnRoute=0;const r=await prev(p,card,lb,la);
  try{bLayout();if(route)setTimeout(()=>openBinder(p.no),900);else setTimeout(()=>{if(!document.querySelector('.celeb:not([hidden]),.lvreveal,.rw-ov'))bnSlip(p.no)},1700)}catch(e){}
  return r}})(afterCatch);
