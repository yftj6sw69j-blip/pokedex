/* spguide.js: "Which special is it?" Shiny vs holo vs reverse holo, explained with pictures,
   plus a camera tilt test that watches where the card flashes as he tilts it.
   Shiny = the Pokémon's colours are different (compare the two pictures).
   Holo = the picture box shines. Reverse holo = everything except the picture shines.
   Motion (MeFit): the shine bands sweep on the --L clock inside masks; nothing fades. */

const SPG_SHINY=no=>`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${no}.png`;
// a "Not sure? How to tell" button under the special chips on the back of a card
const _backSpg=backHTML;backHTML=function(p){const h=_backSpg(p);if(!h.includes('class="sp-row"'))return h;
  return h.replace('<div class="sp-chips">',`<button class="sp-how" data-spg="${p.no}">❓ Not sure? How to tell</button><div class="sp-chips">`)};
$('#stage').addEventListener('click',e=>{const b=e.target.closest('[data-spg]');if(!b)return;e.stopPropagation();openSpGuide(+b.dataset.spg)},true);

function spMark(no,k,on){const list=own[no];if(!list||!list.length)return;const f=Math.min(fav[no]||0,list.length-1),c=list[f],sp=spOf(c);
  const next=on?[...new Set([...sp,k])]:sp.filter(x=>x!==k);const lb=lvOf(xpOf(albums()));for(const n in own)own[n].forEach(x=>{if(x.id===c.id){x.sp=next;x.spSet=1}});save();
  if(typeof refreshTile==='function')refreshTile(no);if($('#front')&&typeof frontHTML==='function'){const p=byNo(no);$('#front').innerHTML=frontHTML(p,topCard(no))}renderHome();
  if(on){toast(`${SPECIAL[k][0]} ${SPECIAL[k][1]}! +${SPECIAL[k][2]} XP`);if(typeof sfx==='function')sfx('bingo')}
  const la=lvOf(xpOf(albums()));if(la>lb&&typeof celebrateAfter==='function')setTimeout(()=>celebrateAfter(lb,la),300)}

function openSpGuide(no){const p=byNo(no);openSheet('Which special is it?',body=>{const list=own[no]||[],c=list[Math.min(fav[no]||0,list.length-1)],sp=c?spOf(c):[];
  const yes=k=>`<button class="spg-yes ${sp.includes(k)?'on':''}" data-spk="${k}">${sp.includes(k)?'✓ Mine is '+SPECIAL[k][1].toLowerCase():'Mine is '+SPECIAL[k][1].toLowerCase()}</button>`;
  body.innerHTML=`<p class="sub">Three easy checks. Hold your ${esc(p.name)} card next to the screen.</p>
   <div class="sec">1 · Is it shiny?</div><p class="hint" style="margin-top:0">Shiny means the Pokémon itself has <b>different colours</b> from normal. It has nothing to do with sparkles. Shiny cards usually have a little star next to the number, or say "Shiny" in the rarity.</p>
   <div class="spg-two"><figure><img src="${ART(no)}" alt="Normal ${esc(p.name)}"><figcaption>Normal colours</figcaption></figure>
     <figure class="spg-sh"><img src="${SPG_SHINY(no)}" alt="Shiny ${esc(p.name)}" onerror="this.closest('figure').classList.add('na')"><figcaption>✨ Shiny colours</figcaption></figure></div>${yes('shiny')}
   <div class="sec">2 · Where does it shine?</div><p class="hint" style="margin-top:0">Tilt your card under a light and watch where the rainbow flash goes.</p>
   <div class="spg-two"><figure><div class="spg-card holo"><i class="spg-art"><b></b></i><i class="spg-txt"></i><i class="spg-txt s"></i></div><figcaption><b>Holo</b><br>Only the <b>picture</b> shines</figcaption></figure>
     <figure><div class="spg-card rev"><i class="spg-art"></i><i class="spg-txt"></i><i class="spg-txt s"></i><b class="spg-all"></b></div><figcaption><b>Reverse holo</b><br>Everything <b>except</b> the picture shines</figcaption></figure></div>
   <div class="spg-btn2">${yes('reverse')}</div>
   <p class="hint">If the picture fills the <b>whole card</b> and the whole card is shiny or bumpy, it's a <b>Full art</b>.</p>${yes('fullart')}
   <div class="sec">3 · Not sure? Let the camera check</div>
   <button class="cta spg-tilt" data-fn="spTilt">📷 Do the tilt test</button><p class="hint">Hold the card in the box and slowly tilt it for a few seconds. I'll watch where it flashes.</p>`;
  body.onclick=e=>{const y=e.target.closest('[data-spk]');if(!y)return;const k=y.dataset.spk;spMark(no,k,!spOf(c).includes(k));refreshSheet()};spTilt.no=no})}

/* ---------- tilt test: compare flashes in the picture box with flashes in the rest of the card ---------- */
async function spTilt(){const no=spTilt.no;let stream;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}},audio:false})}
  catch(e){toast('The camera is not available. Ask a grown-up to allow it.');return}
  const ov=document.createElement('div');ov.className='spt';ov.innerHTML=`<video playsinline muted autoplay></video><div class="spt-box"><i class="spt-art"></i><i class="spt-bar"></i></div>
   <div class="spt-msg"><div class="mask"><span>Card in the box, then tap Start</span></div></div><div class="spt-row"><button class="ghost spt-x">Cancel</button><button class="cta spt-go">Start</button></div>`;
  document.body.appendChild(ov);const v=ov.querySelector('video');v.srcObject=stream;riseIn(ov.querySelector('.spt-msg'));
  const stop=()=>{stream.getTracks().forEach(t=>t.stop());ov.remove()};
  const act=await new Promise(r=>{ov.querySelector('.spt-x').onclick=()=>r('x');ov.querySelector('.spt-go').onclick=()=>r('go')});if(act==='x')return stop();
  ov.querySelector('.spt-row').hidden=true;const msg=ov.querySelector('.spt-msg');msg.innerHTML='<div class="mask"><span>Now tilt it slowly… left, right, up, down</span></div>';riseIn(msg);
  const box=ov.querySelector('.spt-box'),bar=ov.querySelector('.spt-bar'),cv=document.createElement('canvas');cv.width=63;cv.height=88;const g=cv.getContext('2d',{willReadFrequently:true});
  const art=[],rest=[],N=45;
  for(let k=0;k<N;k++){await wait(110);bar.style.transform=`scaleX(${(k+1)/N})`;const vw=v.videoWidth,vh=v.videoHeight;if(!vw)continue;
    const br=box.getBoundingClientRect(),vr=v.getBoundingClientRect(),s=Math.max(vr.width/vw,vr.height/vh),ox=(vr.width-vw*s)/2,oy=(vr.height-vh*s)/2;
    g.drawImage(v,(br.left-vr.left-ox)/s,(br.top-vr.top-oy)/s,br.width/s,br.height/s,0,0,63,88);const d=g.getImageData(0,0,63,88).data;
    let aS=0,aN=0,aH=0,rS=0,rN=0,rH=0;
    for(let y=0;y<88;y++)for(let x=0;x<63;x++){const i=(y*63+x)*4,L=.299*d[i]+.587*d[i+1]+.114*d[i+2],mx=Math.max(d[i],d[i+1],d[i+2]),mn=Math.min(d[i],d[i+1],d[i+2]),hot=L>215||(mx-mn>120&&L>150)?1:0;
      const inArt=x>=5&&x<58&&y>=10&&y<43;if(inArt){aS+=L;aN++;aH+=hot}else if(y>=46&&y<84&&x>=3&&x<60||y<9){rS+=L;rN++;rH+=hot}}
    art.push([aS/aN,aH/aN]);rest.push([rS/rN,rH/rN])}
  stop();
  // how much each part changed while tilting, after taking away the change in overall light
  const spread=A=>{const m=A.map(a=>a[0]),h=A.map(a=>a[1]);return {l:Math.max(...m)-Math.min(...m),h:Math.max(...h)-Math.min(...h)}};
  const a=spread(art),r=spread(rest),base=Math.min(a.l,r.l),fa=(a.l-base)+a.h*120,fr=(r.l-base)+r.h*120,ratio=(fa+1)/(fr+1);
  let k,why;if(fa<6&&fr<6){k='none';why='Hardly any flashes. It looks like a normal (non-holo) card.'}
  else if(ratio>1.7){k='holo';why='The picture box flashed much more than the rest. That\'s a holo card.'}
  else if(ratio<.6){k='reverse';why='The edges and words flashed but the picture didn\'t. That\'s a reverse holo.'}
  else{k='full';why='The whole card flashed. It may be a full art or textured card.'}
  spTilt.last={k,fa,fr,ratio};
  const ic={none:'🃏',holo:'🌈',reverse:'🔁',full:'🖼️'}[k],nm={none:'Normal card',holo:'Holo',reverse:'Reverse holo',full:'Whole card shines'}[k];
  const mark=k==='reverse'?'reverse':k==='full'?'fullart':'';
  openSheet('Tilt test result',body=>{body.innerHTML=`<div class="spt-res"><div class="spt-ic">${ic}</div><div class="mask"><span class="spt-k">Best guess</span></div><div class="mask"><span class="spt-nm">${nm}</span></div>
     <p class="sub">${why}</p><div class="spt-bars"><div><span>Picture</span><i style="--p:${Math.min(1,fa/40)}"></i></div><div><span>Rest of card</span><i style="--p:${Math.min(1,fr/40)}"></i></div></div>
     ${mark&&own[no]?`<button class="cta" data-spm="${mark}">Yes, mark it ${SPECIAL[mark][1].toLowerCase()}</button>`:''}<button class="ghost" data-fn="spTilt">Try again</button>
     <p class="hint">Good light helps. A lamp works better than daylight. It's a guess, so trust your eyes too.</p></div>`;riseIn(body.querySelector('.spt-res'));
    body.onclick=e=>{const m=e.target.closest('[data-spm]');if(m){spMark(no,m.dataset.spm,true);closeSheet()}}})}
