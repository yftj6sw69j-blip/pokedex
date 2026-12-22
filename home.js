'use strict';
/* home.js: the home screen as his own camp.
   Journey: he opens the app onto the land → his partner rises from behind the hill → his buddy trots in beside it →
   the trainer card sits on the grass and its XP bar fills → further down, each thing's picture slides in from its own edge.
   The slide-in replays every time a part comes back into view, scrolling up or down. Only pictures move, never the
   tiles or the words, so a quick scroll never shows an empty page.
   The sky follows the real clock, and a home bought in the Poké Mart becomes the whole land.
   This file only rearranges what the other files put on the page. Loads after them and before calm.js.
   BATTERY: the loops are the clouds, the partner's breathing and (after dark) the fire: transform only, and calm.js rests them. */

/* ---------- colour of the hour ---------- */
const hmHex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hmMix=(a,b,k)=>{const x=hmHex(a),y=hmHex(b);return '#'+x.map((v,i)=>Math.round(lerp(v,y[i],k)).toString(16).padStart(2,'0')).join('')};
// UK sun: rises 8:05 at midwinter and 4:50 at midsummer, sets 15:55 and 21:20 (a cosine over the year)
function hmPhase(d=new Date()){const h=d.getHours()+d.getMinutes()/60,doy=(d-new Date(d.getFullYear(),0,0))/864e5,c=Math.cos(2*Math.PI*(doy+10)/365),up=6.45+1.63*c,dn=18.6-2.7*c;
  return h<up-.75||h>=dn+1?'night':h<up+1.25?'dawn':h<dn-1?'day':'dusk'}
const HM_SKY={dawn:['#3f4fa8','#ffc2a6'],day:['#1d64c4','#a5dcff'],dusk:['#35206e','#ff9160'],night:['#060a22','#2b4487']};
const HM_TINT={dawn:['#5b4a9c',.22],day:['#ffffff',0],dusk:['#35184f',.42],night:['#081038',.62]}; // the land takes on this much of the hour's colour
const HM_HELLO={dawn:'Good morning!',day:'Hello!',dusk:'Good evening!',night:'Good evening!'};

/* ---------- the land, drawn on a 400 × 300 stage: horizon at 190, feet at 268 ---------- */
const hp=(d,c,o)=>`<path d="${d}" fill="${c}"${o?` opacity="${o}"`:''}/>`;
const hmPine=(x,y,h,c)=>hp(`M${x} ${y-h}l${h*.24} ${h*.38}h${-h*.1}l${h*.18} ${h*.32}h${-h*.1}l${h*.16} ${h*.3}H${x-h*.38}l${h*.16} ${-h*.3}h${-h*.1}l${h*.18} ${-h*.32}h${-h*.1}z`,c);
const hmOak=(x,y,r,c,t)=>hp(`M${x-r*.14} ${y}v${-r*1.3}h${r*.28}V${y}z`,t)+`<circle cx="${x}" cy="${y-r*1.7}" r="${r}" fill="${c}"/><circle cx="${x-r*.75}" cy="${y-r*1.25}" r="${r*.68}" fill="${c}"/><circle cx="${x+r*.78}" cy="${y-r*1.3}" r="${r*.72}" fill="${c}"/>`;
const hmPalm=(x,y,h,c)=>`<path d="M${x} ${y}q${h*.04} ${-h*.5} ${h*.2} ${-h}" stroke="${c}" stroke-width="${h*.06}" fill="none"/>`+[-1,-.5,.35,1].map(k=>hp(`M${x+h*.2} ${y-h}q${k*h*.3} ${-h*.32} ${k*h*.62} ${h*.1}q${-k*h*.3} ${-h*.16} ${-k*h*.62} ${-h*.1}z`,c)).join('');
const hmGem=(x,y,h,c)=>hp(`M${x} ${y-h}l${h*.24} ${h*.3}-${h*.08} ${h*.7}h${-h*.32}l${-h*.08} ${-h*.7}z`,c)+hp(`M${x} ${y-h}l${h*.24} ${h*.3}-${h*.08} ${h*.7}h${-h*.16}z`,'#fff',.28);
const hmDots=(n,w,h,c)=>`<g fill="${c}">${Array.from({length:n},(_,i)=>`<circle cx="${i*97%w}" cy="${i*61%h}" r="${i%4?1:1.7}"/>`).join('')}</g>`;
const hmTent=(x,y,lit)=>hp(`M${x-46} ${y}L${x-4} ${y-58}L${x+50} ${y}z`,'#e8543f')+hp(`M${x-4} ${y-58}L${x+50} ${y}H${x+22}z`,'#b03328')+hp(`M${x-24} ${y}L${x-4} ${y-44}L${x+10} ${y}z`,lit?'#ffd777':'#6b1c18')+hp(`M${x-4} ${y-58}l-2 -9 14 5-12 6z`,'#ffe27a');
// each home: [far, mid and near land, own sky (indoors or out in space), far(c), mid(c), near(c, lit)]
const HM_LAND={
  '':{c:['#7fa8d8','#4fae62','#2f8a49'],
    far:c=>hp('M0 196L62 118 104 158 168 84 226 150 268 116 330 170 372 132 400 160V220H0z',c)+hp('M168 84l-24 28 11-4 10 9 12-11 9 8 7-7zM62 118l-15 19 9-3 7 6 9-9 6 2z','#fff',.75),
    mid:c=>hp('M0 188Q70 160 150 184T300 178T400 172V300H0z',c)+[[18,190,40],[44,188,30],[352,180,42],[382,178,54]].map(t=>hmPine(...t,hmMix(c,'#0b3a26',.45))).join(''),
    near:(c,l)=>hmTent(196,232,l)+hp('M0 232Q110 208 220 230T400 222V300H0z',c)},
  beach:{c:['#3f9fd0','#2f86c4','#ecd394'],
    far:c=>hp('M250 188Q286 148 326 164T400 186z',hmMix(c,'#1f5a4a',.55))+hp('M0 186H400V300H0z',c),
    mid:c=>hp('M0 206Q100 198 200 206T400 204V300H0z',c)+'<path d="M24 198h46M120 204h30M214 198h60M318 206h40" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"/>',
    near:c=>hp('M0 230Q120 212 230 232T400 226V300H0z','#fff',.6)+hp('M0 236Q120 218 230 238T400 232V300H0z',c)+hmPalm(20,250,118,hmMix(c,'#1a4a30',.8))},
  forest:{c:['#4d9470','#2f7d4a','#1f5f37'],
    far:c=>[...Array(13)].map((_,i)=>hmPine(i*34-6,206,86+i*37%40,c)).join('')+hp('M0 200H400V300H0z',c),
    mid:c=>[...Array(8)].map((_,i)=>hmPine(i*58+4,222,88+i*41%44,c)).join('')+hp('M0 216H400V300H0z',c),
    near:(c,l)=>hmTent(196,238,l)+hp('M0 238Q110 214 220 236T400 228V300H0z',c)},
  cave:{sky:['#120b2b','#4a3390'],c:['#3a2a74','#2a1d58','#1b123c'],
    far:c=>hp('M0 0H400V60L372 118 350 52 318 96 296 40 250 74 214 30 176 84 150 36 110 70 82 34 50 112 26 52 0 96z',c)+hp('M0 200Q200 170 400 196V300H0z',c),
    mid:c=>[[36,214,74,'#5bd8ff'],[64,216,46,'#8fe9ff'],[362,210,88,'#b48bff'],[334,214,50,'#d9b8ff'],[180,206,34,'#7ad7ff']].map(t=>hmGem(...t)).join('')+hp('M0 206Q120 190 240 210T400 200V300H0z',c),
    near:c=>hp('M0 234Q110 214 220 236T400 226V300H0z',c)},
  volcano:{sky:['#1c0608','#b8361a'],c:['#4a1614','#34100f','#1f0a0a'],
    far:c=>hp('M60 206L166 78q34 -12 68 0L352 206z',c)+hp('M166 78q34 -12 68 0-34 14-68 0z','#ffb04a')+hp('M186 84l12 34-9 26 16 62h22l-14-52 9-30-6-40z','#ff7a2b'),
    mid:c=>hp('M0 200Q90 180 190 204T400 190V300H0z',c)+'<path d="M0 222Q100 208 200 224T400 214" stroke="#ff7a2b" stroke-width="6" fill="none"/>',
    near:c=>hp('M0 238Q110 216 220 238T400 228V300H0z',c)},
  snow:{c:['#b9cdea','#dfeaf8','#f4f8ff'],
    far:c=>hp('M0 200L70 96 128 160 206 66 282 156 330 110 400 190V220H0z',c)+hp('M206 66l-40 48 18-6 16 14 18-16 16 12 14-6zM70 96l-25 37 13-4 10 9 14-12 10 4z','#fff',.9),
    mid:c=>hp('M0 192Q80 170 170 190T400 180V300H0z',c)+[[22,196,52],[54,194,36],[346,188,40],[378,188,60]].map(t=>hmPine(...t,hmMix(c,'#1f5a5a',.65))).join(''),
    near:(c,l)=>hmTent(196,234,l)+hp('M0 234Q110 212 220 232T400 224V300H0z',c)},
  space:{sky:['#04030f','#33206b'],c:['#8a6bd8','#5a4a8c','#3a3064'],
    far:c=>`<circle cx="92" cy="146" r="34" fill="${c}"/><ellipse cx="92" cy="146" rx="60" ry="11" fill="none" stroke="#ffd9a0" stroke-width="5" transform="rotate(-16 92 146)"/>`+hp('M59 138a34 34 0 0 1 66 0q-33 14-66 0z',c),
    mid:c=>hp('M0 206Q200 164 400 206V300H0z',c)+`<ellipse cx="66" cy="208" rx="22" ry="5" fill="#0004"/><ellipse cx="320" cy="200" rx="30" ry="6" fill="#0004"/>`,
    near:c=>hp('M0 238Q200 204 400 238V300H0z',c)+`<ellipse cx="190" cy="246" rx="26" ry="5" fill="#0004"/>`},
  castle:{c:['#8f86b8','#6a8f5c','#4d7a45'],
    far:c=>hp('M96 206V118h-6V98h10v9h9v-9h10v9h9v-9h10v20h-6v40h44V84h-7V62h12v10h11V62h12v10h11V62h12v22h-7v74h44v-40h-6V98h10v9h9v-9h10v9h9v-9h10v20h-6v88z',c)+hp('M178 206v-26q22 -26 44 0v26zM194 104q6 -12 12 0v18h-12zM112 134q5 -9 10 0v15h-10zM278 134q5 -9 10 0v15h-10z','#ffe29a',.9)+hp('M199 62V40l24 8-22 8z','#ff5a68'),
    mid:c=>hp('M0 198Q80 178 180 200T400 188V300H0z',c),
    near:c=>hp('M0 236Q110 212 220 234T400 226V300H0z',c)+hp('M186 300Q176 262 204 233h14Q214 262 250 300z','#e4cfa0',.75)},
  rainbow:{sky:['#3a4fc4','#ffc4ea'],c:['#c9b6ff','#ffd9f2','#ffffff'],
    far:()=>['#ff5f6d','#ffb14a','#ffe66b','#6be08a','#5bb8ff','#b07cff'].map((c,i)=>`<circle cx="200" cy="222" r="${166-i*11}" fill="none" stroke="${c}" stroke-width="11.500"/>`).join(''),
    mid:c=>`<g fill="${c}">`+[[0,214,40],[50,206,34],[98,220,36],[300,216,36],[346,204,40],[396,214,38]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')+'<path d="M0 216H400V300H0z"/></g>',
    near:c=>`<g fill="${c}">`+[...Array(9)].map((_,i)=>`<circle cx="${i*50}" cy="${252+i*7%9}" r="32"/>`).join('')+'<path d="M0 250H400V300H0z"/></g>'}};
const hmSvg=s=>`<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${s}</svg>`;
function hmLand(home,ph){const L=HM_LAND[home]||HM_LAND[''],inn=!!L.sky,sky=L.sky||HM_SKY[ph],[t,k]=inn?['#ffffff',0]:HM_TINT[ph],[f,m,n]=L.c.map(c=>hmMix(c,t,k)),dark=ph==='night'||ph==='dusk',stars=home==='space'||(!inn&&ph==='night');
  const sun=inn?'':ph==='night'?'<circle cx="318" cy="60" r="17" fill="#fff4d0"/><circle cx="311" cy="55" r="15" fill="#0b1233"/>':`<circle cx="318" cy="${ph==='day'?62:140}" r="40" fill="#fff" opacity=".16"/><circle cx="318" cy="${ph==='day'?62:140}" r="22" fill="${ph==='day'?'#fff6cc':'#ffe3a3'}"/>`;
  return {near:n,html:`<span class="hm-l s" style="background:linear-gradient(${sky[0]},${sky[1]} 66%)">${hmSvg((stars?hmDots(44,400,170,'#fff'):'')+sun)}</span>
    ${inn&&home!=='rainbow'?'':`<span class="hm-cl a"></span><span class="hm-cl b"></span>`}
    <span class="hm-l f">${hmSvg(L.far(home==='castle'?hmMix(L.c[0],t,k*.8):f))}</span><span class="hm-l m">${hmSvg(L.mid(m))}</span><span class="hm-l n">${hmSvg(L.near(n,dark))}</span>`}}

/* ---------- put the page together (once) ---------- */
const HM={key:'',seen:false};
(function(){const v=$('#v-home'),tr=v.querySelector('.trainer'),cta=v.querySelector('.cta'),bd=v.querySelector('.bd-home');v.classList.add('hm');
  const s=document.createElement('div');s.id='hmScene';s.className='hm-scene';
  s.innerHTML='<i class="hm-top0"></i><div class="hm-land"></div><p class="hm-hi"></p><button class="hm-pal"></button><span class="hm-fire" aria-hidden="true"><i></i><i></i></span><span class="hm-ground"></span>';v.prepend(s);
  s.querySelector('.hm-pal').addEventListener('click',()=>{if(!prof.partner){openProfile();return}hmHop();if(typeof cry==='function')cry(prof.partner)});
  // the two big buttons
  const a=document.createElement('div');a.className='hm-acts';cta.before(a);a.append(cta);if(bd)a.append(bd);
  cta.innerHTML='<span class="hm-pic" aria-hidden="true"><i class="hm-c c1"></i><i class="hm-c c2"></i><span class="ball"></span></span><b>Add a card</b><small>Scan it or type its number</small>';
  if(bd){bd.querySelector('.bi').outerHTML='<span class="hm-pic" aria-hidden="true"><span class="hm-book"><i></i><i></i><i></i><i></i><i></i><i></i></span></span>'}
  const hint=v.querySelector('.td-hint');if(hint)hint.textContent='Swipe for more';
  $('#homeBody').after($('#backupNag')); // the note for grown-ups waits at the end
  // the header is see-through while the sky is behind it
  const hd=()=>$('#app').style.setProperty('--hd',document.querySelector('.top').offsetHeight+parseFloat(getComputedStyle($('#app')).paddingTop)+'px');hd();addEventListener('resize',hd);document.fonts?.ready.then(hd)})();

function hmDraw(){const s=$('#hmScene');if(!s)return;let home='';try{home=MT().home||''}catch(e){}const ph=hmPhase(),no=prof.partner||0,key=home+ph+no;
  if(key!==HM.key){HM.key=key;const L=hmLand(home,ph);s.querySelector('.hm-land').innerHTML=L.html;s.style.setProperty('--near',L.near);s.dataset.ph=ph;s.classList.toggle('camp',(home===''||home==='forest'||home==='snow')&&(ph==='night'||ph==='dusk'));
    s.querySelector('.hm-hi').textContent=HM_HELLO[ph];const p=s.querySelector('.hm-pal');p.classList.toggle('none',!no);p.setAttribute('aria-label',no?`Say hello to ${byNo(no)?.name||'my partner'}`:'Pick my partner Pokémon');
    p.innerHTML=no?`<i class="hm-sh"></i><img src="${ART(no)}" alt="">`:'<span class="ball"></span><em>Pick your partner</em>'}
  const b=$('#buddy');if(b&&b.parentElement!==s)s.append(b);if(b)b.classList.toggle('egg',!!b.querySelector('.bd-pickme'));
  const o=$('#otd'),a=$('#v-home .hm-acts');if(o&&o.parentElement===a)a.after(o)}
// hop: crouch (sx·sy = 1, 7%), jump 14% of his height, land
function hmHop(){const im=$('#hmScene .hm-pal img');if(!im||RM||im._hop)return;im._hop=1;const H=im.offsetHeight*.14;
  play(620,t=>{const u=t/620,c=u<.25?Math.sin(Math.PI*u/.25)**2:u>.75?Math.sin(Math.PI*(u-.75)/.25)**2:0,a=clamp01((u-.25)/.5),sy=1-.07*c;im.style.translate=`0 ${-H*4*a*(1-a)}px`;im.style.scale=`${1/sy} ${sy}`}).then(()=>{im._hop=0;im.style.translate=im.style.scale=''})}
const _rhHm=renderHome;renderHome=function(){_rhHm();if(DEX.length)hmDraw()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&DEX.length)hmDraw()}); // back later in the day: a new sky

/* ---------- slide in, every time ----------
   A part plays when 30% of it is on screen and rewinds only once it has left the screen completely, so nothing
   ever rewinds while he can see it. The watched boxes themselves never move, so the watching stays steady. */
(function(){const parts=[...document.querySelectorAll('#hmScene,#v-home .trainer,#v-home .hm-acts,#tdTrack,#latest')];
  if(RM||!('IntersectionObserver' in window)){parts.forEach(e=>e.classList.add('in'))}
  else{const io=new IntersectionObserver(es=>es.forEach(e=>{const c=e.target.classList;if(!e.isIntersecting)c.remove('in');else if(e.intersectionRatio>=.3)c.add('in')}),{threshold:[0,.3]});parts.forEach(e=>io.observe(e))}
  const top=()=>$('#app').classList.toggle('hm-top',HM.sky&&cur===0);
  if('IntersectionObserver' in window)new IntersectionObserver(es=>{HM.sky=es[es.length-1].isIntersecting;top()}).observe($('#hmScene .hm-top0'));
  const _otHm=onTab;onTab=function(i,prev){_otHm(i,prev);setTimeout(top,i===0?0:260);setTimeout(top,700)}})();
if(DEX.length)renderHome();
