'use strict';
/* home.js: the home screen as his own camp, with his own player card on a gold stand in the middle of it.
   Journey: the land rises layer by layer → his card rises out of the stand with his partner in it → his buddy comes in on
   the left and his best card swings up on the right → his numbers sit below, then Today → further down each picture slides in
   from its own edge. The slide-in replays every time a part comes back into view, scrolling up or down. Only pictures
   move, never the tiles or the words, so a quick scroll never shows an empty page.
   THE LAND: pictures made in Blender (home/), three see-through layers per place, season and time of day:
   home/<land>-<season>-<phase>-<layer>.webp, layer f far, m middle, n near (x = near without the tent and fire).
   They shift by their distance when he scrolls or tilts the phone. sw.js keeps them for good, so a new picture under an
   old name needs a new number in HM_V.
   BATTERY: loops only move or show things (transform, opacity) and calm.js rests them. Tilt and the shooting star only
   work while the scene is on screen. This file only rearranges what the other files put on the page.
   Loads after them and before calm.js. */
const HM_V=1,hmSrc=n=>`home/${n}.webp?v=${HM_V}`;

/* ---------- colour of the hour ---------- */
const hmHex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hmMix=(a,b,k)=>{const x=hmHex(a),y=hmHex(b);return '#'+x.map((v,i)=>Math.round(lerp(v,y[i],k)).toString(16).padStart(2,'0')).join('')};
// UK sun: rises 8:05 at midwinter and 4:50 at midsummer, sets 15:55 and 21:20 (a cosine over the year)
function hmPhase(d=new Date()){const h=d.getHours()+d.getMinutes()/60,doy=(d-new Date(d.getFullYear(),0,0))/864e5,c=Math.cos(2*Math.PI*(doy+10)/365),up=6.45+1.63*c,dn=18.6-2.7*c;
  return h<up-.75||h>=dn+1?'night':h<up+1.25?'dawn':h<dn-1?'day':'dusk'}
const hmSeason=(d=new Date())=>['winter','spring','summer','autumn'][Math.floor((d.getMonth()+1)%12/3)]; // December to February is winter
// the moon as it really is tonight, one of 8 shapes: days since the new moon of 6 January 2000, 18:14, in months of 29.53 days
const hmMoon=(d=new Date())=>Math.round(((d-Date.UTC(2000,0,6,18,14))/864e5/29.530588%1)*8)%8;
const HM_SKY={dawn:['#3f4fa8','#ffc2a6'],day:['#1d64c4','#a5dcff'],dusk:['#35206e','#ff9160'],night:['#060a22','#2b4487']};
const HM_HELLO={dawn:'Good morning!',day:'Hello!',dusk:'Good evening!',night:'Good evening!'};

/* ---------- the lands: ground colour for while a picture is on its way, own sky (indoors or out in space), seasons ---------- */
const HM_LAND={'':{f:'meadow',c:'#2f8a49'},beach:{f:'beach',c:'#d8bd80',one:1},forest:{f:'forest',c:'#1f5f37'},snow:{f:'snow',c:'#dfe8f5',one:1},castle:{f:'castle',c:'#4d7a45',rest:'meadow'},
  cave:{f:'cave',c:'#1b123c',sky:['#120b2b','#4a3390'],bits:'gem'},volcano:{f:'volcano',c:'#1f0a0a',sky:['#1c0608','#b8361a'],bits:'ember'},space:{f:'space',c:'#3a3064',sky:['#04030f','#33206b'],stars:1},rainbow:{f:'rainbow',c:'#f3e6ff',sky:['#3a4fc4','#ffc4ea'],clouds:1}};
const HM_DARK={dawn:['#5b4a9c',.3],day:['#ffffff',0],dusk:['#35184f',.55],night:['#081038',.75]};
// xmas = Christmas dress: winter everywhere it can be, and no tent, because the tree stands there
function hmLand(home,ph,xmas){const L=HM_LAND[home]||HM_LAND[''],own=!!L.sky,sn=own||L.one?'x':xmas?'winter':hmSeason(),p=own?'own':ph,sky=L.sky||HM_SKY[ph],near=own?L.c:hmMix(sn==='winter'&&!L.one?'#dfe8f5':L.c,...HM_DARK[ph]);
  const pic=l=>{const a=l!=='f'&&L.rest||L.f,x=l==='n'&&(L.rest||xmas&&(a==='meadow'||a==='snow'||a==='forest'));return hmSrc(`${a}-${sn}-${p}-${x?'x':l}`)};
  const stars=L.stars||(!own&&ph==='night'),clouds=!own||L.clouds,cp=own?'dawn':ph,bits=L.bits||(own?'':L.one?'':xmas?'':sn==='winter'?'flake':sn==='spring'?(ph==='night'?'':'petal'):sn==='autumn'?'leaf':ph==='night'||ph==='dusk'?'fly':'');
  return {near,camp:!xmas&&!L.rest&&(L.f==='meadow'||L.f==='forest'||L.f==='snow')&&(ph==='night'||ph==='dusk'),next:own?'':L.f,html:`<span class="hm-l s" style="background:linear-gradient(${sky[0]},${sky[1]} 72%)">${stars?`<i class="hm-st a" style="background-image:url(${hmSrc('stars1')})"></i><i class="hm-st b" style="background-image:url(${hmSrc('stars2')})"></i>`:''}${own?'':ph==='night'?`<i class="hm-moon" style="background-image:url(${hmSrc('moon')});--k:${hmMoon()}"></i>`:'<i class="hm-sun"></i>'}</span><span class="hm-aur" hidden><i style="--gl:url(${new URL(hmSrc('glow'),document.baseURI)})"></i></span>
    ${clouds?`<img class="hm-cl a" src="${hmSrc(`cloud-${cp}-a`)}" alt=""><img class="hm-cl b" src="${hmSrc(`cloud-${cp}-b`)}" alt="">`:''}<i class="hm-star"></i>
    ${['f','m','n'].map(l=>`<span class="hm-l ${l}"><img src="${pic(l)}" alt="" decoding="async" onload="this.classList.add('up')" onerror="this.remove()"></span>`).join('')}
    ${bits?`<span class="hm-bits ${bits}" aria-hidden="true">${'<i></i>'.repeat(6)}</span>`:''}`}}

/* ---------- put the page together (once) ---------- */
const HM={key:'',seen:false,xm:false};
(function(){const v=$('#v-home'),cta=v.querySelector('.cta'),bd=v.querySelector('.bd-home');v.classList.add('hm');
  const s=document.createElement('div');s.id='hmScene';s.className='hm-scene';
  s.innerHTML=`<i class="hm-top0"></i><i class="hm-hill"></i><div class="hm-land"></div><p class="hm-hi"><b></b><small></small></p><span class="hm-fire" aria-hidden="true"><i style="background-image:url(${hmSrc('fire')})"></i></span>
   <div class="hm-show"><img class="hm-sb" src="${hmSrc('stand-back')}" alt=""><i class="hm-led" style="--gl:url(${new URL(hmSrc('stand-glow'),document.baseURI)})"></i><img class="hm-sf" src="${hmSrc('stand-front')}" alt=""></div>
   <div class="hc-up"><div class="hc"><span class="hc-in"></span><button class="hc-win"></button><button class="hc-bot" aria-label="Pick up my player card"><span class="hc-nm"></span><small></small><span class="hc-xp"><i></i></span></button><span class="hc-sts"></span><i class="hc-sheen"></i></div><button class="hm-pal"></button></div><div class="hc-up md"><b class="hc-lv"></b></div>
   <div class="hm-ez"><span class="hm-cw"><button class="hm-card"></button></span><button class="hm-plq"></button></div><span class="hm-ground"></span>`;v.prepend(s);
  s.querySelector('.hc-nm').append($('#tname')); // his name, in the style he chose, moves on to the card
  s.querySelector('.hm-pal').addEventListener('click',()=>{if(!prof.partner){openProfile();return}hmHop();if(typeof cry==='function')cry(prof.partner)});
  s.querySelector('.hc-win').addEventListener('click',()=>{const P=typeof PL!=='undefined'&&PL.list.find(P=>P.role==='partner'&&P.ok);if(!prof.partner)openProfile();else if(P&&P.out&&!P.jump){P.hunt=0;plHome(P);plWake()}}); // tap the empty picture and he comes home
  s.querySelector('.hc-bot').addEventListener('click',()=>csHold(s.querySelector('.hc')));
  s.querySelector('.hm-card').addEventListener('click',e=>{e.stopPropagation();HM.card?hmOpenAR(HM.card,e.currentTarget):go(2)});
  s.querySelector('.hm-plq').addEventListener('click',()=>HM.card?openShowPick():go(2));
  // the two big buttons
  const a=document.createElement('div');a.className='hm-acts';cta.before(a);a.append(cta);if(bd)a.append(bd);const pic=(n,c)=>`<img class="${c}" src="${hmSrc(n)}" alt="">`;
  cta.innerHTML=`<span class="hm-pic" aria-hidden="true">${pic('card2','c2')}${pic('card1','c1')}${pic('ball','bl')}</span><b>Add a card</b><small>Scan it or type its number</small>`;
  if(bd)bd.querySelector('.bi').outerHTML=`<span class="hm-pic" aria-hidden="true">${pic('binder','bk')}</span>`;
  const hint=v.querySelector('.td-hint');if(hint)hint.textContent='Swipe for more';
  const td=v.querySelector('.today');if(td)a.before(td); // Today comes first now, so it shows without scrolling
  $('#homeBody').after($('#backupNag')); // the note for grown-ups waits at the end
  // the header is see-through while the sky is behind it
  const hd=()=>$('#app').style.setProperty('--hd',document.querySelector('.top').offsetHeight+parseFloat(getComputedStyle($('#app')).paddingTop)+'px');hd();addEventListener('resize',hd);document.fonts?.ready.then(hd)})();

/* ---------- his player card on the stand: the one he makes in the studio, with the same picture, foil, frame and stickers ---------- */
function hcDraw(){const s=$('#hmScene'),h=s.querySelector('.hc'),c=csCfg(),lv=levelNow(),t=csTier(Math.max(lv,keepLv()),c.frame),col=tpCol(),xp=HM.xp=xpOf(albums()),X=xpInto(xp),k=[prof.partner,c.style,c.foil,c.scene,t[1],col.join(),MT().onCard.join(),JSON.stringify(csC().st||0)].join('|');
  if(h._k!==k){h._k=k;h.className=`hc mf-${t[1]} ${col[1]?'tp-rb':''} hc-${c.style}`;const md=s.querySelector('.md');md.className='hc-up md hc-m mf-'+t[1];[h,md].forEach(e=>e.style.setProperty('--tc',col[0]));s.style.setProperty('--pc',col[0]);const tr=$('#v-home .trainer');tr.className=tr.className.replace(/\bcf-\w+/g,'').trim()+' cf-'+t[1];h.querySelector('.hc-in').innerHTML=c.style==='reverse'?csFoil(c.foil):'';h.querySelector('.hc-win').innerHTML=`<span class="cs-win" aria-hidden="true">${csScene(c.scene)}${c.style==='holo'||c.style==='full'?csFoil(c.foil):''}</span>${prof.partner?`<span class="hc-gw"><img class="hc-gone" src="${ARTS(prof.partner,!!(prof.card&&prof.card.shiny))}" alt=""></span>`:''}<em>Out playing!</em>`;h.querySelector('.hc-sts').innerHTML=csStickers()}
  h.querySelector('.hc-win').setAttribute('aria-label',prof.partner?'My partner\'s home. Tap to call it back':'Pick my partner Pokémon');
  h.querySelector('small').textContent=rankOf(lv);s.querySelector('.hc-lv').innerHTML=`<span><em>Level</em>${lv}</span>`;h.querySelector('.hc-xp i').style.setProperty('--p',X.p);HM.foil=[...h.querySelectorAll('.cs-foil')];hcLight()}
// the light on the foil follows the phone, and moves across when he scrolls
function hcLight(){if(RM||!HM.foil)return;const v=(HM.lx||0)+Math.sin(scrollY/90)*.5;HM.foil.forEach(f=>{if(f._w)csPaint(f,v)})}
function hcSweep(){if(RM)return;clearTimeout(HM.sw);HM.sw=setTimeout(()=>play(1700,t=>{const u=t/1700;HM.lx=Math.sin(2*Math.PI*HAND(u))*.8;hcLight()}),700)}

/* ---------- his best card on its own small stand: the one he picked, or his most valuable ---------- */
const hmWorth=c=>{const v=cardGBP(c.id,c);if(v.g!=null)return v;const g=estOf(c.rarity,c.setId);return {g,est:g!=null}};
function hmCards(){const seen=new Set(),L=[];for(const n in own)own[n].forEach(c=>{if(seen.has(c.id))return;seen.add(c.id);L.push({...c,no:+n,w:hmWorth(c)})});
  const k=c=>(c.w.g||0)+(c.photo||c.img?.01:0);return L.sort((a,b)=>k(b)-k(a)||(b.date||'').localeCompare(a.date||''))}
const hmPrice=c=>c.w.g==null?'':showGBP()?`about ${fmtGBP(c.w.g)}`:'🪙'.repeat(coinsOf(c.w.g));
function hmShow(){const s=$('#hmScene'),L=hmCards(),c=L.find(x=>x.id===prof.show)||L[0]||null,b=s.querySelector('.hm-card'),q=s.querySelector('.hm-plq');HM.card=c;
  const t=c&&tc(byNo(c.no)?.types[0]),k=c?[c.id,c.photo?1:0,c.img].join():'none';s.style.setProperty('--tc',t?t[0]:'#ffd76a');s.querySelector('.hm-show').classList.toggle('none',!c);
  if(b._k!==k){b._k=k;b.setAttribute('aria-label',c?`See my ${c.name} card in 3D`:'Add my first card');b.style.setProperty('--sh','none');
    b.innerHTML=c?`${cardImg({...c,photo:c.photo||''},c.no)}<i class="hm-sheen"></i>`:'<span>+</span>';const im=b.querySelector('img');
    if(im){im.loading='eager';im.onerror=()=>{im.onerror=null;im.className='partart';im.src=ART(c.no)};
      if(!c.photo&&c.imgL&&c.imgL!==c.img){const big=new Image();big.src=c.imgL;big.decode?.().then(()=>{if(b._k===k&&im.isConnected&&!im.classList.contains('partart'))im.src=c.imgL}).catch(()=>{})}}}
  const h=c?`<b>${esc(c.name)}</b><small>${hmPrice(c)||esc(c.set||'My card')}${c.w.est&&c.w.g!=null&&showGBP()?' <em>estimate</em>':''}</small>`:'<b>Best card</b><small>goes here</small>';
  if(q._h!==h){q._h=h;q.innerHTML=h;q.setAttribute('aria-label',c?`${c.name}, ${hmPrice(c)}. Change my best card`:'Add my first card')}}
// real prices for the dozen that might be the best one, once each time the app opens
setTimeout(()=>{if(document.hidden||!DEX.length)return;const L=hmCards().slice(0,12).map(c=>c.id);if(L.length&&L.some(id=>!priceFresh(id)))fetchPrices(L).then(()=>{hmShow()}).catch(()=>{})},5000);
function openShowPick(){openSheet('Card on show',body=>{const L=hmCards(),on=L.some(c=>c.id===prof.show)?prof.show:'',tile=(c,auto)=>`<button class="hm-pk" data-show="${auto?'':esc(c.id)}" aria-pressed="${auto?!on:on===c.id}">${cardImg(c,c.no)}<b>${auto?'My most valuable':esc(c.name)}</b><small>${auto?'Changes by itself':hmPrice(c)||esc(c.set||'')}</small></button>`;let n=60;
  const draw=()=>{body.innerHTML=`<p class="hint">Which card goes next to your player card on the home screen?</p><div class="hm-pks">${L.length?tile(L[0],1):''}${L.slice(0,n).map(c=>tile(c)).join('')}</div>${L.length>n?'<button class="cta hm-more">Show more cards</button>':''}`};draw();
  body.onclick=e=>{if(e.target.closest('.hm-more')){n+=90;draw();return}const b=e.target.closest('[data-show]');if(!b)return;if(b.dataset.show)prof.show=b.dataset.show;else delete prof.show;save2();sfx?.('pop');closeSheet(true).then(()=>{const s=$('#hmScene');s.classList.remove('in');hmShow();void s.offsetWidth;requestAnimationFrame(()=>s.classList.add('in'))})}})}

/* ---------- his card in 3D and through the camera: the AR page, opened over the app ----------
   The card lifts off the stand to the middle of the screen while a circle opens out from it; the 3D stand rises there. */
function arCard(){const c=HM.arC;return c&&{id:c.id,name:c.name,rarity:c.rarity,set:c.set,number:c.total?`${c.number}/${c.total}`:c.number,kind:byNo(c.no)?.types[0],img:c.imgL||c.img,small:c.img||c.imgL,g:c.w.g??null,est:!!c.w.est,hide:!showGBP(),mine:1}}
const hmOpenTile=(el,c)=>{el.dataset.no=c.no;fav[c.no]=Math.max(0,own[c.no].findIndex(x=>x.id===c.id));openTile(el)};
function hmOpenAR(c,from){if($('.hm-ar')||busy)return;if(!/^https/.test(c.imgL||c.img||'')){hmOpenTile(from,c);return}
  HM.arC=c;const r=from.getBoundingClientRect(),o=document.createElement('div');o.className='hm-ar';o.setAttribute('role','dialog');o.setAttribute('aria-label',`${c.name} in 3D`);o.style.setProperty('--cx',r.left+r.width/2+'px');o.style.setProperty('--cy',r.top+r.height/2+'px');
  o.innerHTML=`<iframe title="My card in 3D" allow="camera;gyroscope;accelerometer;magnetometer;xr-spatial-tracking;web-share" src="ar/?in=1"></iframe><img class="hm-fly" src="${esc(from.querySelector('img')?.currentSrc||c.img||c.imgL)}" alt=""><button class="hm-arx" aria-label="Back to my Pokédex">✕</button>`;document.body.append(o);
  // the card's middle goes to 44% of the way down the screen, 1.5 times as big, along a shallow arc
  const f=o.querySelector('.hm-fly'),x=r.left+r.width/2,y=r.top+r.height/2,X=innerWidth/2-x,Y=innerHeight*.44-y;f.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;from.style.visibility='hidden';sfx?.('pop');
  f.animate([{transform:'none'},{transform:`translate(${X*.5+Y*.12}px,${Y*.5}px) scale(1.28)`,offset:.5},{transform:`translate(${X}px,${Y}px) scale(1.5)`}],{duration:RM?0:620,easing:'cubic-bezier(.05,.7,.1,1)',fill:'forwards'});void o.offsetWidth;o.classList.add('on');
  let done=false;const shut=(why)=>{if(done)return;done=true;removeEventListener('message',msg);o.querySelector('iframe').remove();o.classList.remove('on');setTimeout(()=>{o.remove();from.style.visibility='';calmSweepSoon();if(why==='fail')hmOpenTile(from,c)},RM?0:330)};
  const msg=e=>{if(e.source!==o.querySelector('iframe')?.contentWindow)return;if(e.data==='ar:up'){f.classList.add('off')}else if(e.data==='ar:close')shut();else if(e.data==='ar:fail'){f.classList.remove('off');toast('3D isn\'t working on this phone right now');shut('fail')}else if(e.data==='ar:cam')o.classList.add('cam');else if(e.data==='ar:home')o.classList.remove('cam')};
  addEventListener('message',msg);o._shut=shut;o.querySelector('.hm-arx').addEventListener('click',()=>shut())}
const calmSweepSoon=()=>{if(typeof calmSoon==='function')calmSoon(50)};
{const _abHm=appBack;appBack=function(){const o=$('.hm-ar');if(o){o._shut();return}_abHm()}}

/* ---------- a rare find (ultra rare or better, or worth £10 or more) lights up the sky for two days ---------- */
function hmGlow(){const s=$('#hmScene'),a=s.querySelector('.hm-aur');if(!a)return;let best=null;const now=Date.now();
  for(const n in own)own[n].forEach(c=>{const t=+new Date(c.date||0);if(now-t<1728e5&&t<=now+6e4&&(/^(gold|purple)$/.test(rarBand(c.rarity).k)||gOf(c.id,c)>=10)&&(!best||t>best.t))best={t,c,no:+n}});
  const p=best&&byNo(best.no),t=p&&p.types.map(k=>tc(k)[0]);a.hidden=!best;if(best){a.style.setProperty('--g1',t[0]);a.style.setProperty('--g2',t[1]||hmMix(t[0],'#ffffff',.35))}
  HM.rare=best?best.c.name:''}

function hmDraw(){const s=$('#hmScene');if(!s)return;let home='';try{home=MT().home||''}catch(e){}const ph=hmPhase(),no=prof.partner||0,key=[home,ph,no,hmSeason(),HM.xm].join();
  if(key!==HM.key){HM.key=key;const L=hmLand(home,ph,HM.xm);s.querySelector('.hm-land').innerHTML=L.html;s.style.setProperty('--near',L.near);s.dataset.ph=ph;s.dataset.land=home||'meadow';s.classList.toggle('dark',!HM_LAND[home]?.sky?ph==='night'||ph==='dusk':home!=='rainbow');s.classList.toggle('camp',L.camp);
    const p=s.querySelector('.hm-pal');p.classList.toggle('none',!no);p.setAttribute('aria-label',no?`Say hello to ${byNo(no)?.name||'my partner'}`:'Pick my partner Pokémon');
    p.innerHTML=no?`<i class="hm-sh"></i><img src="${ART(no)}" alt="">`:`<img class="hm-pb" src="${hmSrc('ball')}" alt=""><em>Pick your partner</em>`;
    if(no)hmFeet(p);
    if(L.next){clearTimeout(HM.pre);HM.pre=setTimeout(()=>{if(document.hidden)return;const o=['dawn','day','dusk','night'],q=o[(o.indexOf(ph)+1)%4];s.querySelectorAll('.hm-l img').forEach(i=>{new Image().src=i.getAttribute('src').replace(`-${ph}-`,`-${q}-`)})},9000)}} // the next part of the day is ready before it comes, even with no internet
  hmGlow();hcDraw();hmShow();if(typeof plSync==='function')plSync();const h=s.querySelector('.hm-hi');h.firstChild.textContent=(typeof xmGreet==='function'&&xmGreet())||HM_HELLO[ph];h.lastChild.textContent=HM.rare?`${HM.rare} lit up the sky!`:'';
  const b=$('#buddy');if(b&&b.parentElement!==s)s.append(b);if(b)b.classList.toggle('egg',!!b.querySelector('.bd-pickme'));
  const o=$('#otd'),a=$('#v-home .hm-acts');if(o&&o.parentElement===a)a.after(o)}
// feet on the ground: how much empty space the picture has under him (its lowest solid row, read from a 40 px copy)
function hmFeet(p){const im=new Image(),k=HM.key;im.crossOrigin='anonymous';im.onload=()=>{try{const n=40,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,n,n);const d=g.getImageData(0,0,n,n).data;let y=n-1;for(;y>n/2;y--){let on=0;for(let x=0;x<n;x++)if(d[(y*n+x)*4+3]>120)on++;if(on>1)break}
  const e=p.querySelector('img:not(.hm-pb)');if(e&&HM.key===k)e.style.top=(n-1-y)/n*100+'%'}catch(e){}};im.src=ART(prof.partner)}
// hop: crouch (sx·sy = 1, 7%), jump 14% of his height, land
function hmHop(){const im=$('#hmScene .hm-pal img');if(!im||RM||im._hop)return;im._hop=1;const H=im.offsetHeight*.14;
  play(620,t=>{const u=t/620,c=u<.25?Math.sin(Math.PI*u/.25)**2:u>.75?Math.sin(Math.PI*(u-.75)/.25)**2:0,a=clamp01((u-.25)/.5),sy=1-.07*c;im.style.translate=`0 ${-H*4*a*(1-a)}px`;im.style.scale=`${1/sy} ${sy}`}).then(()=>{im._hop=0;im.style.translate=im.style.scale=''})}
const _rhHm=renderHome;renderHome=function(){_rhHm();if(DEX.length)hmDraw()};
setTimeout(()=>{if(DEX.length&&HM.xp!==undefined&&xpOf(albums())!==HM.xp)renderHome()},1800); // album points can arrive just after the first drawing
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&DEX.length)hmDraw()}); // back later in the day: a new sky

/* ---------- slide in, every time ----------
   A part plays when 30% of it is on screen and rewinds only once it has left the screen completely, so nothing
   ever rewinds while he can see it. The watched boxes themselves never move, so the watching stays steady. */
(function(){const parts=[...document.querySelectorAll('#hmScene,#v-home .trainer,#v-home .hm-acts,#tdTrack,#latest')],s=$('#hmScene');
  if(RM||!('IntersectionObserver' in window)){parts.forEach(e=>e.classList.add('in'))}
  else{const io=new IntersectionObserver(es=>es.forEach(e=>{const c=e.target.classList;if(!e.isIntersecting)c.remove('in');else if(e.intersectionRatio>=.3){if(e.target===s&&!c.contains('in'))hcSweep();c.add('in')}}),{threshold:[0,.3]});parts.forEach(e=>io.observe(e))}
  const top=()=>$('#app').classList.toggle('hm-top',HM.sky&&cur===0);
  if('IntersectionObserver' in window)new IntersectionObserver(es=>{HM.sky=es[es.length-1].isIntersecting;top()}).observe($('#hmScene .hm-top0'));
  const _otHm=onTab;onTab=function(i,prev){_otHm(i,prev);setTimeout(top,i===0?0:260);setTimeout(top,700)};

  /* ---------- depth: tilt the phone and the layers part ----------
     The phone's resting angle is learned as it goes (6% of the way there each reading), so any way of holding it is "straight".
     12° of tilt is the full shift. Drawn only while something is still moving. */
  const calm=()=>typeof CALM!=='undefined'&&CALM.idle,onHome=()=>HM.vis&&cur===0&&!document.hidden&&!document.body.classList.contains('sheet-open')&&!$('.hm-ar');
  let b0=null,g0=0,tx=0,ty=0,x=0,y=0,raf=0;
  const step=()=>{raf=0;x+=(tx-x)*.12;y+=(ty-y)*.12;s.style.setProperty('--tx',x.toFixed(3));s.style.setProperty('--ty',y.toFixed(3));HM.lx=x*.9;hcLight();if(Math.abs(tx-x)+Math.abs(ty-y)>.004)raf=requestAnimationFrame(step)};
  const tilt=e=>{if(e.gamma==null||!onHome()||calm())return;const lim=v=>Math.max(-1,Math.min(1,v));if(b0===null||Math.abs(e.gamma-g0)>60){b0=e.beta;g0=e.gamma}b0+=(e.beta-b0)*.02;g0+=(e.gamma-g0)*.02;
    const nx=lim((e.gamma-g0)/12),ny=lim((e.beta-b0)/12);if(Math.abs(nx-tx)+Math.abs(ny-ty)<.03)return;tx=nx;ty=ny;if(!raf)raf=requestAnimationFrame(step)};
  let on=false;const listen=()=>{const w=!RM&&HM.vis&&cur===0&&!document.hidden&&(tiltOn||HM.free);if(w===on)return;on=w;b0=null;(w?addEventListener:removeEventListener)('deviceorientation',tilt)};
  // iPhone only hands out the angle after he has said yes once (asked when he first opens a card). Other phones just give it
  HM.free=typeof DeviceOrientationEvent!=='undefined'&&!DeviceOrientationEvent.requestPermission&&matchMedia('(pointer:coarse)').matches;
  const _atHm=askTilt;askTilt=async function(){await _atHm();listen()};

  /* ---------- a shooting star, now and then, after dark ---------- */
  const star=()=>{clearTimeout(HM.st);if(!HM.vis||RM)return;HM.st=setTimeout(()=>{const e=s.querySelector('.hm-star'),sky=s.dataset.land==='space'||s.dataset.ph==='night'&&!HM_LAND[s.dataset.land]?.sky;
      if(e&&sky&&onHome()&&!calm()){const w=s.offsetWidth,x0=w*(.3+.6*Math.random()),y0=20+70*Math.random(),d=w*(.42+.2*Math.random()),a=150+16*Math.random();e.style.left=x0+'px';e.style.top=y0+'px'; // falls to the left, 150 to 166 degrees round
        e.animate([{transform:`rotate(${a}deg) translateX(0) scaleX(0)`},{transform:`rotate(${a}deg) translateX(${d*.35}px) scaleX(1)`,offset:.4},{transform:`rotate(${a}deg) translateX(${d}px) scaleX(0)`}],{duration:950,easing:'cubic-bezier(.3,0,.6,1)'})}
      star()},9000+14000*Math.random())};
  if('IntersectionObserver' in window)new IntersectionObserver(es=>{HM.vis=es[es.length-1].isIntersecting;listen();star()}).observe(s);
  document.addEventListener('visibilitychange',()=>{listen();if(document.hidden)clearTimeout(HM.st);else star()});

  if(!RM)addEventListener('scroll',()=>{if(HM.vis&&cur===0&&!HM.lf)HM.lf=requestAnimationFrame(()=>{HM.lf=0;hcLight()})},{passive:true});
  /* ---------- scroll depth for phones that can't do it in CSS (iPhones before iOS 26) ---------- */
  if(!RM&&!(window.CSS&&CSS.supports('animation-timeline:scroll()'))){let f=0;addEventListener('scroll',()=>{if(f||!HM.vis||cur!==0)return;f=requestAnimationFrame(()=>{f=0;const k=Math.max(0,Math.min(1,scrollY/300));s.querySelectorAll('.hm-l').forEach(l=>{const d=l.classList.contains('s')?120:l.classList.contains('f')?70:l.classList.contains('m')?34:0;if(d)l.style.transform=`translateY(${(d*k).toFixed(1)}px)`})})},{passive:true})}})();
if(DEX.length)renderHome();
