/* Poké Mart + Buddy.
   Arthur earns Pokécoins from his cards, levels and reward chests and chooses what to spend them on:
   Poké Ball styles (the big Add button), app themes, rare partners, sticker packs for his trainer card, and mystery eggs
   that hatch after he adds more cards. A buddy lives on the home screen, cheers every new card and evolves as he levels up.
   Motion (MeFit): things scale out from the button that made them, springs from the house set, idle loops on the --L clock, no fades. */
const MT=()=>{prof.mart=prof.mart||{};const m=prof.mart;m.spent=m.spent||0;m.owned=m.owned||{};m.stickers=m.stickers||{};m.onCard=m.onCard||[];m.eggs=m.eggs||[];m.ball=m.ball||'poke';m.theme=m.theme||'';return m};
const mtCards=()=>Object.values(own).reduce((s,a)=>s+a.length,0);
// earned is worked out from what he has, so nothing can be double-counted: 10 a card, 60 a level, 40 a reward chest
function mtEarned(){let lv=1;try{lv=lvOf(xpOf(albums()))}catch(e){}const ch=Object.keys((prof.rw&&prof.rw.claimed)||{}).length;return mtCards()*10+(lv-1)*60+ch*40+(typeof starsNow==='function'?starsNow()*STAR_COINS:0)}
const mtCoins=()=>Math.max(0,mtEarned()-MT().spent);
const COIN='<i class="mt-coin" aria-hidden="true"></i>';

/* The catalogue. Every item has a level gate, so he can see the whole shop (locked items show "Level N")
   and always has something to aim for. Prices climb with level; the rarest, most premium Pokémon come last. */
// balls: [key, name, price, level, top colour 1, top colour 2, bottom 1, bottom 2]. Older styles keep their hand-drawn CSS.
const MT_BALLS=[['poke','Poké Ball',0,1],['great','Great Ball',150,1],['heal','Heal Ball',200,2,'#ffb3df','#ff6fb8','#f4f5f8','#ffd0ea'],
 ['nest','Nest Ball',250,3,'#a8e05f','#5bb03a','#d9a25e','#9c6a2e'],['premier','Premier Ball',250,4],['net','Net Ball',300,5,'#4fe0e8','#1aa6b5','#f4f5f8','#d9dbe3'],
 ['quick','Quick Ball',300,6,'#5aa0ff','#2563d6','#ffe27a','#e9a800'],['ultra','Ultra Ball',300,8],['repeat','Repeat Ball',350,9,'#ffa24a','#ff7417','#ffe27a','#e9c000'],
 ['love','Love Ball',400,10,'#ff8fc1','#ff4f9a','#f4f5f8','#ffd6e8'],['luxury','Luxury Ball',400,12],['moon','Moon Ball',450,14,'#4b5fb5','#24337a','#ffe27a','#c9a400'],
 ['friend','Friend Ball',450,15,'#6be08a','#22a84c','#ff6a6a','#d6283a'],['dusk','Dusk Ball',500,16],['lure','Lure Ball',500,18,'#4fd2ff','#1b8fd1','#ff6a6a','#d6283a'],
 ['level','Level Ball',600,20,'#ff5a4f','#c9231a','#ffe27a','#d6a400'],['safari','Safari Ball',600,22,'#a3b85a','#5f7a26','#e8dfb8','#c2b47a'],
 ['dream','Dream Ball',800,25,'#ffc4ec','#d58bff','#ffeefa','#e7c8ff'],['beast','Beast Ball',1000,32,'#3f6dff','#1a2fb5','#ffe27a','#d6a400'],
 ['cherish','Cherish Ball',1500,40,'#e8323f','#8a0a18','#2a2a30','#111'],['master','Master Ball',3000,50]];
// themes: [key, name, price, level, bg, stage, panel, panel2, line, glow]. The first six have hand CSS.
const MT_THEMES=[['','Classic night',0,1],['sunset','Sunset',300,3,'#1a0a12','#2a0f1c','#3a1726','#481d30','#64283f','#ff7a59'],['ocean','Deep ocean',400,5],
 ['candy','Candy land',400,7,'#1a0a1c','#2a1030','#3a1842','#481f52','#663070','#ff8fd0'],['forest','Forest',400,9],['arctic','Arctic',500,11,'#06121a','#0c1f2b','#132e3e','#1a3b4f','#2a5670','#bdf3ff'],
 ['volcano','Volcano',500,13],['ghost','Ghost house',600,16,'#0b0614','#150c22','#1f1330','#29193d','#3c2858','#9d7bff'],['neon','Neon city',700,19,'#05060f','#0a0c1f','#11152e','#171c3c','#252d5c','#00f0ff'],
 ['galaxy','Galaxy',800,22],['dragon','Dragon den',1000,27,'#10060a','#1f0b12','#2e101a','#3b1522','#5a2030','#ff3b5c'],['gold','Champion gold',1500,33],
 ['legend','Legendary',2500,45,'#07041a','#120a2a','#1d123d','#27184d','#3d2a70','#ffd23f']];
// partners: [Pokémon number, price, level]. Mythicals and the big legendaries are on the Reward road instead.
const MT_PARTNERS=[[175,300,1],[54,300,1],[52,300,1],[58,300,1],[447,350,1],[280,350,1],[778,450,2],
 [134,450,3],[135,450,3],[136,450,3],[196,500,4],[197,500,4],[470,500,4],[471,500,4],
 [59,600,6],[130,600,6],[131,600,6],[359,650,7],[282,650,7],[257,650,8],[571,700,8],[724,700,9],[727,700,9],[815,700,9],[818,700,9],
 [149,900,11],[445,900,11],[248,900,12],[373,950,12],[376,950,13],[635,1000,13],[706,1000,14],[887,1100,14],[998,1100,15],[937,1100,15],[936,1100,15],[823,1100,16],
 [144,1400,17],[145,1400,17],[146,1400,17],[243,1500,18],[244,1500,18],[245,1500,18],[380,1600,19],[381,1600,19],[807,1700,20],[491,1800,21],
 [250,2000,23],[382,2200,24],[383,2200,24],[483,2400,26],[484,2400,26],[487,2500,27],[643,2500,28],[644,2500,28],[646,2600,29],
 [716,2800,30],[717,2800,30],[718,3000,31],[791,3000,32],[792,3000,32],[800,3200,33],[888,3400,34],[889,3400,34],[898,3600,36],[1008,3800,38],[1024,4500,42]];
// buddy homes: [key, name, price, level, background]
const MT_HOMES=[['','Meadow',0,1,'linear-gradient(#1e3b2a,#14261c)'],['beach','Beach',200,2,'linear-gradient(#2b6f9a 0 55%,#e8cf8f 55%)'],['forest','Forest',250,4,'radial-gradient(circle at 20% 30%,#3fa55a 0 18%,transparent 19%),radial-gradient(circle at 75% 25%,#2f8a49 0 22%,transparent 23%),linear-gradient(#173a24,#0d2015)'],
 ['cave','Crystal cave',300,7,'radial-gradient(circle at 80% 30%,#9d7bff66 0 10%,transparent 11%),radial-gradient(circle at 15% 70%,#5bd8ff55 0 9%,transparent 10%),linear-gradient(#20183a,#0d0a1c)'],
 ['volcano','Volcano',400,10,'radial-gradient(120% 70% at 50% 110%,#ff6a2b,transparent 60%),linear-gradient(#3a0d0a,#160604)'],['snow','Snowy peak',400,13,'radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),radial-gradient(1.5px 1.5px at 60% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 80% 60%,#fff,transparent),linear-gradient(#5d8db5 0 60%,#eef6ff 60%)'],
 ['space','Outer space',600,18,'radial-gradient(1px 1px at 15% 25%,#fff,transparent),radial-gradient(1px 1px at 55% 70%,#fff,transparent),radial-gradient(1.5px 1.5px at 85% 35%,#fff,transparent),radial-gradient(circle at 80% 85%,#ff9d5c 0 12%,transparent 13%),linear-gradient(#120a2e,#04020d)'],
 ['castle','Castle',800,25,'linear-gradient(#3a2a5a 0 65%,#5a4a3a 65%)'],['rainbow','Rainbow sky',1200,35,'linear-gradient(120deg,#ff5f6d55,#ffc37155,#5bf3a155,#5bc8ff55,#b07cff55),linear-gradient(#22305a,#121a33)']];
// name styles for his name on the trainer card: [key, name, price, level]
const MT_NAMES=[['','Plain white',0,1],['gold','Gold',300,3],['fire','Fire',400,6],['ice','Ice',400,9],['rainbow','Rainbow',700,14],['neon','Neon glow',900,20],['galaxy','Galaxy',1200,28],['legend','Legendary shine',2000,45]];
// buddy extras: [key, name, price, level, line]
const MT_EXTRAS=[['anim','Moving partner',600,5,'Your partner moves on your trainer card'],['shiny','Shiny buddy',2500,20,'Your buddy turns into its rare shiny colours']];
const MT_EGG=[447,175,446,172,173,174,440,246,443,147,610,633,371,374,280,438,227,123,212,302,355,425,479,607,686,722,725,728,808];
const EGG_PRICE=300,EGG_CARDS=5,PACK_PRICE=120;
const mtLv=()=>{try{return lvOf(xpOf(albums()))}catch(e){return 1}};
// moving Pokémon: Showdown's animated sprites from the same PokeAPI library as the artwork; the still artwork stands in if one won't load
const ANIM=(no,shiny)=>`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${shiny?'shiny/':''}${no}.gif`;
const ARTS=(no,shiny)=>shiny?`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${no}.png`:ART(no);
const animImg=(no,shiny,cls)=>`<img class="${cls||''} anim" src="${ANIM(no,shiny)}" alt="" onerror="this.onerror=null;this.classList.remove('anim');this.src='${ARTS(no,shiny)}'">`;
const pName=no=>{try{return byNo(no)?.name||'#'+no}catch(e){return '#'+no}};
// colours for the newer balls and themes are written into one style tag from the tables above
(function mtCSS(){let c='';MT_BALLS.forEach(b=>{if(b[4]){const g=`linear-gradient(180deg,${b[4]} 0,${b[5]} 46%,#151515 46% 54%,${b[6]} 54%,${b[7]})`;c+=`.b-${b[0]},html[data-ball=${b[0]}] .ballbtn{--ball:${g};background:var(--ball)}`}});
  MT_THEMES.forEach(t=>{if(t[4]){c+=`html[data-theme=${t[0]}]{--bg:${t[4]};--stage:${t[5]};--panel:${t[6]};--panel2:${t[7]};--line:${t[8]};--glow:${t[9]}}.th-${t[0]}{--sw:radial-gradient(120% 80% at 50% 0,${t[9]}77,transparent 60%),linear-gradient(${t[6]},${t[4]})}`}});
  MT_HOMES.forEach(h=>{c+=`#buddy[data-home="${h[0]}"] .bdy-stage,.hm-${h[0]||'meadow'}{background:${h[4]}}`});
  const st=document.createElement('style');st.id='mtCSS';st.textContent=c;document.head.appendChild(st)})();

function mtApply(){const m=MT(),h=document.documentElement;h.dataset.ball=m.ball;if(m.theme)h.dataset.theme=m.theme;else delete h.dataset.theme;
  if(m.name)h.dataset.ns=m.name;else delete h.dataset.ns;
  MT_PARTNERS.forEach(([n])=>{if(m.owned['p'+n]&&!PARTNERS.includes(n))PARTNERS.push(n)});Object.keys(m.owned).filter(k=>/^e\d+$/.test(k)).forEach(k=>{const n=+k.slice(1);if(!PARTNERS.includes(n))PARTNERS.push(n)})}
function mtSpend(n){const m=MT();if(mtCoins()<n)return false;m.spent+=n;save2();return true}
function mtBall(k,size){return `<span class="mt-ball b-${k}" style="--s:${size||44}px"><i></i></span>`}
// how much of the shop he has collected
function mtCollected(){const m=MT();let have=0,all=0;const c=(own)=>{all++;if(own)have++};
  MT_BALLS.forEach(b=>c(!b[2]||m.owned['b'+b[0]]));MT_THEMES.forEach(t=>c(!t[2]||m.owned['t'+t[0]]));MT_PARTNERS.forEach(p=>c(m.owned['p'+p[0]]));
  MT_HOMES.forEach(h=>c(!h[2]||m.owned['h'+h[0]]));MT_NAMES.forEach(n=>c(!n[2]||m.owned['n'+n[0]]));MT_EXTRAS.forEach(x=>c(m.owned['x'+x[0]]));return {have,all}}

/* ---------- stickers ---------- */
const stRoll=()=>{const r=Math.random();return {no:1+Math.floor(Math.random()*1025),f:r<.03?'gold':r<.13?'holo':''}};
function stAdd(s){const m=MT(),k=s.no+(s.f?':'+s.f:'');m.stickers[k]=(m.stickers[k]||0)+1;return k}
const stHTML=(k,cls)=>{const [no,f]=String(k).split(':');return `<span class="mt-st ${f?'st-'+f:''} ${cls||''}"><img src="${ART(+no)}" alt="" loading="lazy">${/^x/.test(f||"")&&typeof xmHat==="function"?xmHat(+no):""}</span>`};

/* ---------- the shop ---------- */
let mtTab='partners';
const MT_TABS=[['partners','Partners'],['balls','Balls'],['themes','Themes'],['buddy','Buddy'],['style','Name style'],['eggs','Eggs & stickers']];
function openMart(){mtApply();openSheet('Poké Mart',body=>{const m=MT(),c=mtCoins(),lv=mtLv();
  // state: on = using it, own = bought, lock = level too low, '' = can buy
  const st=(isOn,owned,need)=>isOn?'on':owned?'own':lv<need?'lock':'';
  const item=(id,pic,name,price,state,need,extra)=>`<div class="mt-item ${state}" data-mi="${id}"><div class="mt-pic">${pic}</div><b>${name}</b>${extra||''}
    ${state==='lock'?`<span class="mt-buy lock">🔒 Level ${need}</span>`:`<button class="mt-buy ${state}" data-buy="${id}" data-price="${price}">${state==='on'?'✓ Using':state==='own'?'Use':price?`${COIN}${price.toLocaleString()}`:'Free'}</button>`}</div>`;
  let grid='',note='';
  if(mtTab==='balls')grid=MT_BALLS.map(([k,n,p,need])=>item('b:'+k,mtBall(k,56),n,p,st(m.ball===k,!p||m.owned['b'+k],need),need)).join('');
  if(mtTab==='themes')grid=MT_THEMES.map(([k,n,p,need])=>item('t:'+k,`<span class="mt-sw th-${k||'night'}"></span>`,n,p,st(m.theme===k,!p||m.owned['t'+k],need),need)).join('');
  if(mtTab==='partners'){note=`<p class="hint">The rarest partners unlock as you level up. Mythical Pokémon are only on the Reward road!</p>`;
    let last=0;grid=MT_PARTNERS.map(([no,p,need])=>{const lock=lv<need;const h=need!==last&&lock?`<div class="mt-sep">🔒 Level ${need}</div>`:'';last=need;
      return h+item('p:'+no,lock?`<img class="mt-sil" src="${ART(no)}" alt="">`:animImg(no,false,'mt-mon'),lock?'???':esc(pName(no)),p,st(prof.partner===no,m.owned['p'+no],need),need)}).join('')}
  if(mtTab==='buddy'){note=m.buddy?'':`<p class="hint">Choose your buddy on the home screen first, then dress up its home here.</p>`;
    grid=MT_EXTRAS.map(([k,n,p,need,line])=>item('x:'+k,k==='anim'?(prof.partner?animImg(prof.partner,false,'mt-mon'):'🎬'):(m.buddy?animImg(m.buddy.line[0],true,'mt-mon'):'✨'),n,p,
        st(m.owned['x'+k]&&(k==='anim'?m.animOn!==false:m.shinyOn!==false),m.owned['x'+k],need),need,`<small>${line}</small>`)).join('')
      +MT_HOMES.map(([k,n,p,need])=>item('h:'+k,`<span class="mt-home hm-${k||'meadow'}"></span>`,n+' home',p,st((m.home||'')===k,!p||m.owned['h'+k],need),need)).join('')}
  if(mtTab==='style')grid=MT_NAMES.map(([k,n,p,need])=>item('n:'+k,`<span class="mt-ns ns-${k||'plain'}">${esc((prof.name||'Trainer').slice(0,9))}</span>`,n,p,st((m.name||'')===k,!p||m.owned['n'+k],need),need)).join('');
  if(mtTab==='eggs'){const cards=mtCards();
    grid=item('egg','<span class="mt-egg"><i></i></span>','Mystery egg',EGG_PRICE,'',1,`<small>Hatches after ${EGG_CARDS} more cards</small>`)+item('pack',`<span class="mt-pack">${stHTML(25)}${stHTML(4,'b')}${stHTML(7,'c')}</span>`,'Sticker pack',PACK_PRICE,'',1,'<small>3 stickers, maybe holo or gold</small>')
      +m.eggs.map((e,i)=>{const left=Math.max(0,e.at+EGG_CARDS-cards);return `<div class="mt-item mt-myegg ${left?'':'ready'}"><div class="mt-pic"><span class="mt-egg ${left?'':'wob'}"><i></i></span></div><b>${left?'Your egg':'Ready to hatch!'}</b><small>${left?`${left} more card${left===1?'':'s'} to go`:'Tap to hatch it'}</small>${left?'':`<button class="mt-buy" data-hatch="${i}">🥚 Hatch!</button>`}</div>`}).join('')}
  const nSt=Object.values(m.stickers).reduce((s,x)=>s+x,0),C=mtCollected();
  body.innerHTML=`<div class="mt-top"><div class="mt-bal">${COIN}<b>${c.toLocaleString()}</b><span>Pokécoins</span></div><small>You get 10 for every card, 60 for every level, 40 for every reward chest and 500 for every Master Star.</small>
     <div class="mt-col"><span>Collected <b>${C.have}</b> of ${C.all}</span><i style="--p:${C.have/C.all}"></i></div></div>
   <div class="mt-tabs" role="tablist">${MT_TABS.map(([k,n])=>`<button role="tab" aria-selected="${mtTab===k}" data-mt="${k}">${n}</button>`).join('')}</div>
   ${note}<div class="mt-grid">${grid}</div>
   <button class="vr-door mt-book" data-fn="openStickers"><span class="vr-di">📒</span><span><b>My sticker book</b><small>${nSt?nSt+' sticker'+(nSt===1?'':'s')+' · put 5 on your trainer card':'Buy a sticker pack to start your book'}</small></span><span class="chev">›</span></button>
   <p class="hint">Coins are worked out from your collection, so a card you take out also takes its 10 coins away.</p>`;
  riseIn(body);
  body.onclick=e=>{const t=e.target.closest('[data-mt]');if(t){mtTab=t.dataset.mt;refreshSheet();return}
    const h=e.target.closest('[data-hatch]');if(h){mtHatch(+h.dataset.hatch,h);return}
    const b=e.target.closest('[data-buy]');if(b)mtBuy(b)}})}
const mtFind=(kind,val)=>kind==='b'?MT_BALLS.find(x=>x[0]===val):kind==='t'?MT_THEMES.find(x=>x[0]===val):kind==='p'?MT_PARTNERS.find(x=>x[0]===+val):kind==='h'?MT_HOMES.find(x=>x[0]===val):kind==='n'?MT_NAMES.find(x=>x[0]===val):kind==='x'?MT_EXTRAS.find(x=>x[0]===val):null;
function mtUse(kind,val){const m=MT();if(kind==='b')m.ball=val;if(kind==='t')m.theme=val;if(kind==='p'){prof.partner=+val;applyProfile()}if(kind==='h')m.home=val;if(kind==='n')m.name=val;
  if(kind==='x'){if(val==='anim')m.animOn=true;if(val==='shiny')m.shinyOn=true}}
function mtBuy(btn){const m=MT(),id=btn.dataset.buy,price=+btn.dataset.price,[kind,val]=id.split(':'),row=mtFind(kind,val);
  if(row&&mtLv()<row[3])return;
  const owned=kind==='p'||kind==='x'?m.owned[kind+val]:row?(!price||m.owned[kind+val]):false;
  if(owned){if(btn.classList.contains('on')&&kind==='x'){if(val==='anim')m.animOn=false;if(val==='shiny')m.shinyOn=false}else mtUse(kind,val);
    save2();mtApply();applyProfile();sfx?.('tap');refreshSheet();try{buddyRender()}catch(e){}return}
  if(mtCoins()<price){btn.classList.remove('no');void btn.offsetWidth;btn.classList.add('no');toast(`You need ${(price-mtCoins()).toLocaleString()} more coins. Add cards to earn more!`);return}
  if(!btn.classList.contains('sure')){btn.classList.add('sure');btn.innerHTML=`Buy for ${COIN}${price.toLocaleString()}?`;return}
  if(!mtSpend(price))return;
  if(row){m.owned[kind+val]=1;mtUse(kind,val)}
  else if(id==='egg'){m.eggs.push({at:mtCards(),t:Date.now()})}
  else if(id==='pack'){const got=[stRoll(),stRoll(),stRoll()].map(stAdd);save2();mtApply();refreshSheet();mtReveal(btn,'Sticker pack!',`<div class="mt-rv-st">${got.map(k=>stHTML(k)).join('')}</div>`,'Find them in your sticker book');return}
  save2();mtApply();applyProfile();sfx?.('catch');refreshSheet();try{buddyRender()}catch(e){}
  const name=kind==='p'?pName(+val):row?row[1]+(kind==='h'?' home':''):'Mystery egg';
  const pic=kind==='b'?mtBall(val,120):kind==='t'?`<span class="mt-sw big th-${val}"></span>`:kind==='p'?animImg(+val):kind==='h'?`<span class="mt-home big hm-${val}"></span>`:kind==='n'?`<span class="mt-ns big ns-${val}">${esc(prof.name||'Trainer')}</span>`
    :kind==='x'?(val==='shiny'&&m.buddy?animImg(m.buddy.line[buddyStage(mtLv())],true):prof.partner?animImg(prof.partner):'🎬'):'<span class="mt-egg big"><i></i></span>';
  mtReveal(btn,name,`<div class="mt-rv-pic">${pic}</div>`,kind==='p'?`${name} is your partner now!`:id==='egg'?`Add ${EGG_CARDS} more cards and it hatches`:kind==='x'?row[4]+'!':'It\'s on now. Change it any time in the Poké Mart')}
// the prize grows out of the button that bought it, then shrinks back into it on tap
function mtReveal(from,title,inner,line){document.querySelector('.mt-rv')?.remove();const r=from.getBoundingClientRect(),ov=document.createElement('div');ov.className='mt-rv';
  ov.style.setProperty('--ox',(r.left+r.width/2)+'px');ov.style.setProperty('--oy',(r.top+r.height/2)+'px');
  ov.innerHTML=`<div class="mt-rv-c"><div class="mask"><span class="mt-rv-t">${title}</span></div>${inner}<div class="mask"><span class="mt-rv-l">${line}</span></div><button class="cta">Yay!</button></div>`;
  document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('in');riseIn(ov.querySelector('.mt-rv-c'));
  const bye=()=>{ov.classList.remove('in');ov.classList.add('out');setTimeout(()=>ov.remove(),RM?0:320)};ov.addEventListener('click',bye,{once:true})}
function mtHatch(i,btn){const m=MT(),e=m.eggs[i];if(!e||mtCards()<e.at+EGG_CARDS)return;m.eggs.splice(i,1);
  const pool=MT_EGG.filter(n=>!m.owned['e'+n]),no=(pool.length?pool:MT_EGG)[Math.floor(Math.random()*(pool.length||MT_EGG.length))];m.owned['e'+no]=1;
  const st=[stRoll(),stRoll()].map(stAdd);save2();mtApply();refreshSheet();sfx?.('catch');
  mtReveal(btn,`It's ${esc(byNo(no).name)}!`,`<div class="mt-rv-pic mt-hatch"><span class="mt-egg big crack"><i></i></span>${animImg(no)}</div><div class="mt-rv-st sm">${st.map(k=>stHTML(k)).join('')}</div>`,`${esc(byNo(no).name)} can be your partner now, and you got 2 stickers`)}

/* ---------- sticker book: pick up to 5 for the trainer card ---------- */
function openStickers(){openSheet('My sticker book',body=>{const m=MT(),K=Object.keys(m.stickers).sort((a,b)=>(+a.split(':')[0])-(+b.split(':')[0]));
  body.innerHTML=K.length?`<p class="hint">Tap a sticker to put it on your trainer card (up to 5). Move them about in My trainer card.</p><div class="st-grid">${K.map(k=>`<button class="st-cell ${m.onCard.includes(k)?'on':''}" data-stk="${k}">${stHTML(k)}${m.stickers[k]>1?`<em>×${m.stickers[k]}</em>`:''}<small>${esc(byNo(+k.split(':')[0])?.name||'')}</small></button>`).join('')}</div>`
    :`<div class="sb-empty"><span>📒</span><b>No stickers yet</b><small>Buy a sticker pack in the Poké Mart, or hatch an egg.</small></div>`;
  body.onclick=e=>{const b=e.target.closest("[data-stk]");if(!b)return;const k=b.dataset.stk,i=m.onCard.indexOf(k);if(i>=0)m.onCard.splice(i,1);else{if(m.onCard.length>=5)m.onCard.shift();m.onCard.push(k)}save2();sfx?.('pop');refreshSheet()}})}
function mtStickersOnCard(){const tcd=$('#trainerBody .tcard');if(!tcd)return;tcd.querySelector('.tc-sts')?.remove();const S=MT().onCard;if(!S.length)return;
  tcd.insertAdjacentHTML('beforeend',`<div class="tc-sts" aria-hidden="true">${S.map((k,i)=>stHTML(k,'p'+i)).join('')}</div>`)}

/* ---------- Buddy: one Pokémon on the home screen that grows up with him ---------- */
const BUDDIES=[[172,25,26],[4,5,6],[7,8,9],[1,2,3],[258,259,260],[393,394,395],[155,156,157],[906,907,908]];
const BUDDY_AT=[1,8,20]; // levels for each stage
const buddyLv=()=>{try{return lvOf(xpOf(albums()))}catch(e){return 1}};
const buddyStage=lv=>lv>=BUDDY_AT[2]?2:lv>=BUDDY_AT[1]?1:0;
const BUDDY_SAY=['You\'ve got {c} cards! 🤩','Let\'s find a new one!','Level {l}! Keep going!','I love your binder!','Shiny hunting today?','{left} more levels and I evolve!'];
function buddyRender(){const home=$('#v-home'),tr=home?.querySelector('.trainer');if(!tr)return;let el=$('#buddy');const m=MT();
  if(!el){el=document.createElement('div');el.id='buddy';el.className='buddy';tr.after(el);
    el.addEventListener('click',e=>{if(e.target.closest('.bd-pickme')){openBuddyPick();return}if(!MT().buddy)return;const lv=buddyLv(),st=buddyStage(lv),next=BUDDY_AT[st+1];
      const say=BUDDY_SAY[Math.floor(Math.random()*BUDDY_SAY.length)].replace('{c}',mtCards()).replace('{l}',lv).replace('{left}',next?next-lv:0);
      buddyCheer(next||!/evolve/.test(say)?say:'I\'m all grown up! 💪')})}
  if(!m.buddy){el.innerHTML=`<button class="bd-pickme"><span class="bdy-egg"></span><span><b>Choose your buddy!</b><small>A Pokémon that grows up with you</small></span><span class="chev">›</span></button>`;return}
  const lv=buddyLv(),st=buddyStage(lv),no=m.buddy.line[st],next=BUDDY_AT[st+1],p=byNo(no);
  const sh=!!(m.owned.xshiny&&m.shinyOn!==false);el.dataset.home=m.home||'';
  el.innerHTML=`<div class="bdy-stage">${animImg(no,sh,'bdy-mon')}<i class="bdy-shadow"></i></div><div class="bdy-tx"><b>${sh?'✨ Shiny ':''}${esc(p?.name||'')}</b><small>${next?`Evolves at level ${next}`:'Fully evolved!'}</small>${next?`<span class="bdy-bar"><i style="--p:${Math.min(1,(lv-BUDDY_AT[st])/(next-BUDDY_AT[st]))}"></i></span>`:''}</div><span class="bdy-say" hidden></span>`;
  if(st>(m.buddy.seen??st)){m.buddy.seen=st;save2();setTimeout(()=>buddyEvolve(m.buddy.line[st-1],no),900)}else if(m.buddy.seen===undefined){m.buddy.seen=st;save2()}}
function buddyCheer(text,coins){const el=$('#buddy');if(!el)return;const mon=el.querySelector('.bdy-mon'),s=el.querySelector('.bdy-say');
  if(mon){mon.classList.remove('cheer');void mon.offsetWidth;mon.classList.add('cheer')}
  if(s&&text){s.innerHTML=text+(coins?` <em>+${coins} ${COIN}</em>`:'');s.hidden=false;s.classList.remove('pop');void s.offsetWidth;s.classList.add('pop');clearTimeout(buddyCheer.t);buddyCheer.t=setTimeout(()=>{s.hidden=true},3200)}}
function openBuddyPick(){openSheet('Choose your buddy',body=>{body.innerHTML=`<p class="hint">Your buddy lives on your home screen, cheers when you add cards and <b>evolves at level ${BUDDY_AT[1]} and ${BUDDY_AT[2]}</b>. You can only choose once, so pick your favourite!</p>
   <div class="bdy-pick">${BUDDIES.map((L,i)=>`<button class="bdy-opt" data-bi="${i}"><img src="${ART(L[0])}" alt=""><b>${esc(byNo(L[0])?.name||'')}</b><small>${L.slice(1).map(n=>esc(byNo(n)?.name||'')).join(' → ')}</small></button>`).join('')}</div>`;
  body.onclick=e=>{const b=e.target.closest('[data-bi]');if(!b)return;if(!b.classList.contains('sure')){body.querySelectorAll('.bdy-opt.sure').forEach(x=>x.classList.remove('sure'));b.classList.add('sure');b.querySelector('small').textContent='Tap again to choose!';return}
    const m=MT();m.buddy={line:BUDDIES[+b.dataset.bi]};save2();closeSheet(true);setTimeout(()=>{buddyRender();const lv=buddyLv(),st=buddyStage(lv);m.buddy.seen=0;save2();
      if(st>0)setTimeout(()=>buddyEvolve(m.buddy.line[0],m.buddy.line[st],true),700);else buddyCheer('Hi! I\'m your buddy! 👋')},400)}})}
// evolution: one object. The buddy glows white, spins edge-on, and the new form comes round the same spin
function buddyEvolve(from,to,first){document.querySelector('.bdy-evo')?.remove();const ov=document.createElement('div');ov.className='bdy-evo';
  const sh=!!(MT().owned.xshiny&&MT().shinyOn!==false);ov.innerHTML=`<div class="be-c"><div class="be-mon">${animImg(from,sh)}</div><div class="mask"><span class="be-t">What? ${esc(byNo(from).name)} is evolving!</span></div><button class="cta" hidden>Brilliant!</button></div>`;
  document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('in');sfx?.('ball');const img=ov.querySelector('img'),mon=ov.querySelector('.be-mon');
  setTimeout(()=>{mon.classList.add('spin')},700);
  setTimeout(()=>{img.onerror=()=>{img.onerror=null;img.classList.remove('anim');img.src=ARTS(to,sh)};img.classList.add('anim');img.src=ANIM(to,sh)},700+600); // the swap happens edge-on, halfway through the spin
  setTimeout(()=>{mon.classList.add('be-done');ov.querySelector('.be-t').textContent=`${first?'Your buddy grew up into':'It became'} ${byNo(to).name}!`;riseIn(ov.querySelector('.be-c'));const b=ov.querySelector('.cta');b.hidden=false;sfx?.('catch');
    b.onclick=()=>{ov.classList.remove('in');ov.classList.add('out');setTimeout(()=>{ov.remove();buddyRender()},RM?0:320)}},700+1200)}

/* ---------- doors and hooks ---------- */
if(typeof renderTrainer==='function'){const _rtMt=renderTrainer;renderTrainer=function(){_rtMt();const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-mart'))
  g.insertAdjacentHTML('afterbegin',`<button class="pcard pc-mart" data-fn="openMart"><b>Poké Mart</b><span>${COIN} ${mtCoins().toLocaleString()} coins to spend</span></button>`);mtStickersOnCard()}}
if(typeof renderHome==='function'){const _rhMt=renderHome;renderHome=function(){_rhMt();try{mtApply();buddyRender()}catch(e){}}}
if(typeof afterCatch==='function')afterCatch=(function(prev){return async function(p,card,lb,la){const r=await prev(p,card,lb,la);try{setTimeout(()=>buddyCheer(card.wasNew||!(own[p.no]||[]).slice(0,-1).length?`A new ${esc(p.name)}! 🎉`:`Another ${esc(p.name)}!`,10),400)}catch(e){}return r}})(afterCatch);
if(typeof partnerArt==='function'){const _paMt=partnerArt;partnerArt=function(){const m=MT();return prof.partner&&m.owned.xanim&&m.animOn!==false?animImg(prof.partner):_paMt()}}
mtApply();try{buddyRender()}catch(e){}
