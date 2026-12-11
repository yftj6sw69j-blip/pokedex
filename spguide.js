/* spguide.js: "Which special is it?" Shiny vs holo vs reverse holo, explained with pictures,
   plus a camera tilt test that watches where the card flashes as he tilts it.
   Shiny = the Pokémon's colours are different (compare the two pictures).
   Holo = the picture box shines. Reverse holo = everything except the picture shines.
   Motion (MeFit): the shine bands sweep on the --L clock inside masks; nothing fades. */

const SPG_SHINY=no=>`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${no}.png`;
// a "What is my card?" button under the special chips on the back of a card
const _backSpg=backHTML;backHTML=function(p){const h=_backSpg(p);if(!h.includes('class="sp-row"'))return h;
  return h.replace('<div class="sp-chips">',`<button class="sp-how" data-spg="${p.no}">🔍 What is my card? Find out</button><div class="sp-chips">`)};
$('#stage').addEventListener('click',e=>{const b=e.target.closest('[data-spg]');if(!b)return;e.stopPropagation();openCardId(+b.dataset.spg)},true);

function spMark(no,k,on){const list=own[no];if(!list||!list.length)return;const f=Math.min(fav[no]||0,list.length-1),c=list[f],sp=spOf(c);
  const next=on?[...new Set([...sp,k])]:sp.filter(x=>x!==k);const lb=lvOf(xpOf(albums()));for(const n in own)own[n].forEach(x=>{if(sameCard(x,c)){x.sp=next;x.spSet=1}});save();
  if(typeof refreshTile==='function')refreshTile(no);if($('#front')&&typeof frontHTML==='function'){const p=byNo(no);$('#front').innerHTML=frontHTML(p,topCard(no))}renderHome();
  if(on){toast(`${SPECIAL[k][0]} ${SPECIAL[k][1]}! +${SPECIAL[k][2]} XP`);if(typeof sfx==='function')sfx('bingo')}
  const la=lvOf(xpOf(albums()));if(la>lb&&typeof celebrateAfter==='function')setTimeout(()=>celebrateAfter(lb,la),300)}


/* the little symbol printed at the bottom of modern cards that tells you the rarity */
function rarSym(r,setId){r=r||'';const sv=/^(sv|me|zsv|rsv)/.test(setId||'');const S=(n,c)=>`<span class="rs rs-${c}">${'★'.repeat(n)}</span>`;
  if(/special illustration/i.test(r))return S(2,'gold');if(/hyper/i.test(r))return S(3,'gold');if(/illustration/i.test(r))return S(1,'gold');
  if(sv&&/^ultra rare$/i.test(r))return S(2,'silver');if(/double rare/i.test(r))return S(2,'black');
  if(/^common$/i.test(r))return '<span class="rs rs-black">●</span>';if(/^uncommon$/i.test(r))return '<span class="rs rs-black">◆</span>';
  if(/^rare( holo)?$/i.test(r))return S(1,'black');return ''}
const isFoilRarity=r=>/holo|ultra|illustration|secret|hyper|rainbow|double|shiny|radiant|amazing|gold|ace spec|vmax|vstar|\bex\b|\bgx\b|\bv\b/i.test(r||'');

function openCardId(no){openSheet('What is my card?',body=>{const p=byNo(no),list=own[no]||[],c=list[Math.min(fav[no]||0,list.length-1)];
  if(!c){body.innerHTML='<p class="hint">Add this card first, then I can tell you all about it.</p>';return}
  if(typeof fetchPrices==='function'&&!priceFresh(c.id))fetchPrices([c.id]).then(()=>{if(!$('#sheet').hidden)refreshSheet()});
  const sp=spOf(c),r=c.rarity||'',old=typeof FIRST_ED!=='undefined'&&FIRST_ED.includes(c.setId),foil=isFoilRarity(r),sym=rarSym(r,c.setId),P=PRICES[c.id]||{},v=P.v||{};
  const facts=[[sym||'🏷️',`Rarity: <b>${esc(r||'Unknown')}</b>`,sym?'Look at the bottom of the card for this little symbol.':'This is how rare the card is in packs.']];
  if(/holo/i.test(r))facts.push(['🌈','<b>Holo</b>','The picture shines when you tilt it.']);
  else if(foil)facts.push(['✨','<b>Foil card</b>','The card has a special shiny finish.']);
  if(sp.includes('shiny')||/shiny/i.test(r))facts.push(['⭐','<b>Shiny Pokémon</b>','The Pokémon has rare, different colours.']);
  if(sp.includes('fullart'))facts.push(['🖼️','<b>Full art</b>','The picture covers the whole card.']);
  if(sp.includes('promo')||/promo/i.test(r+' '+(c.set||'')))facts.push(['🎖️','<b>Promo</b>','It came from a tin, box, event or magazine, not a normal pack.']);
  if(old)facts.push(['🏛️','<b>An old card from 1999 to 2002</b>','These can be 1st edition. Check below!']);
  const ak=no+'|'+c.id+'|'+(c.copy||0),A=CI_ANS[ak]=CI_ANS[ak]||{};
  const yn=k=>{const done=k in A,y=sp.includes(k);return `<div class="ci-yn"><button class="ci-y ${done&&y?'on':''}" data-cik="${k}" data-on="1">Yes</button><button class="ci-n ${done&&!y?'on':''}" data-cik="${k}" data-on="0">No</button></div>${done?`<div class="ci-done">✓ ${CI_SAY[k][y?1:0]}</div>`:''}`};
  const pr=(k,base)=>{const g=k==='n'?(v.n??P.g):v[k];return g!=null?`<b>${fmtGBP(g)}</b>`:base?'':'<i>no price yet</i>'};
  const checks=[];
  if(old)checks.push(`<div class="ci-chk"><div class="ci-mock"><div class="spg-card"><i class="spg-art"></i><i class="ci-stamp">1</i><i class="spg-txt"></i><i class="spg-txt s"></i></div></div>
     <div class="ci-q"><b>Is there a black circle saying "Edition 1" just under the picture, on the left?</b><small>No circle means unlimited (the usual one).</small>${yn('first')}</div></div>`);
  if(!old&&!foil)checks.push(`<div class="ci-chk"><div class="ci-mock"><div class="spg-card rev"><i class="spg-art"></i><i class="spg-txt"></i><i class="spg-txt s"></i><b class="spg-all"></b></div></div>
     <div class="ci-q"><b>Tilt it. Does everything shine except the picture?</b><small>That's a reverse holo. Not sure? <button class="ci-link" data-fn="spTilt">Do the camera tilt test</button></small>${yn('reverse')}</div></div>`);
  if(!(sp.includes('shiny')||/shiny/i.test(r)))checks.push(`<div class="ci-chk"><div class="ci-mock ci-sh"><img src="${ART(no)}" alt=""><img src="${SPG_SHINY(no)}" alt="" onerror="this.remove()"></div>
     <div class="ci-q"><b>Is your ${esc(p.name)} coloured like the second picture?</b><small>Left: normal colours. Right: shiny colours.</small>${yn('shiny')}</div></div>`);
  const vers=[['n',old?'Unlimited (normal)':foil||/holo/i.test(r)?'This card':'Normal']];if(v.r||(!old&&!foil))vers.push(['r','Reverse holo']);if(old)vers.push(['f','1st edition']);
  const now=cardGBP(c.id).ver||'n';
  body.innerHTML=`<div class="ci-top">${c.img?`<img class="ci-img" src="${esc(c.img)}" alt="">`:`<img class="ci-img art" src="${ART(no)}" alt="">`}<div><div class="mask"><span class="ci-nm">${esc(c.name||p.name)}</span></div>
     <div class="mask"><span class="muted">${esc(c.set||'')}${c.number?' · number '+esc(c.number)+(c.total?'/'+c.total:''):''}</span></div></div></div>
   <div class="sec">What I already know</div><div class="ci-facts">${facts.map(f=>`<div class="ci-f"><span class="ci-fi">${f[0]}</span><span>${f[1]}<small>${f[2]}</small></span><em>✓</em></div>`).join('')}</div>
   ${checks.length?`<div class="sec">Check ${checks.length===1?'this':'these'} with your eyes</div>${checks.join('')}`:''}
   <div class="sec">What it's worth</div><div class="ci-vals">${vers.map(([k,l])=>`<div class="ci-v ${now===k?'on':''}"><span>${l}${now===k?' <em>yours</em>':''}</span>${pr(k)}</div>`).join('')}</div>
   <p class="hint">Prices are a rough guide for a card in perfect condition. ${old?'1st edition old cards are worth much more, so check the stamp carefully!':vers.some(x=>x[0]==='r')?'Reverse holos are often worth a bit more than the normal card.':''}</p>`;
  riseIn(body.querySelector('.ci-top'));spTilt.no=no;
  body.onclick=e=>{const b=e.target.closest("[data-cik]");if(!b)return;const k=b.dataset.cik,on=b.dataset.on==='1';A[k]=on;if(spOf(c).includes(k)!==on)spMark(no,k,on);sfx?.('tap');toast('Got it: '+CI_SAY[k][on?1:0]);refreshSheet()}})}
// answers given on the "What is my card?" page (per card, while the app is open), and what each answer means
const CI_ANS={};
const CI_SAY={first:['no stamp, so it\'s unlimited (the usual one)','1st edition! These are worth much more'],reverse:['not a reverse holo','a reverse holo'],shiny:['normal colours, so not shiny','a shiny Pokémon!']};
const openSpGuide=openCardId;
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
