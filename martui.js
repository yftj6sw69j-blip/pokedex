/* martui.js: the Poké Mart. A shop he walks into: Kecleon at the counter, one thing he's saving up for, and aisles of
   shelves with a price ticket under every item. What's for sale comes from the tables in mart.js, studio.js and marks.js.
   - Each item has a price and a level. Items he can't have yet stay on the shelf with their level on the ticket. The ones
     a long way off are still boxed up, except the last on each aisle: that's the top prize, always there to dream about.
   - Things for his trainer card are shown on his own card before he buys.
   JOURNEY (MeFit: one object, no fades): the item lifts off its shelf, travels on an arc to the middle and grows into the
     big view; buying presses it onto his card; closing takes it back to the same place on the shelf.
   BATTERY: nothing loops except Kecleon breathing (calm.js rests it). Shelves off screen aren't drawn (content-visibility).
   Loads after marks.js. Class names start ms-. Saved in prof.mart: owned, spent, goal (what he's saving for), seenLv. */

const MS_KIND={
  stamp:{list:CS_STAMPS,aisle:'stamps',card:1,what:'stamp'},badge:{list:CS_BADGES,aisle:'badges',card:1,what:'badge'},
  style:{list:CS_STYLES,aisle:'shine',card:1,what:'card style'},foil:{list:CS_FOILS,aisle:'shine',card:1,what:'foil'},
  edge:{list:CS_EDGES,aisle:'edges',card:1,what:'border'},scene:{list:CS_SCENES,aisle:'scenes',card:1,what:'picture'},
  fx:{list:CS_FX,aisle:'fx',card:1,what:'effect'},tint:{list:[['','Normal colours',0,1],['shiny','Shiny partner',2500,25,'Your partner turns into its rare shiny colours on your trainer card.']],aisle:'fx',card:1,what:'colour'},
  x:{list:MT_EXTRAS,aisle:'buddy',what:'extra'},p:{list:MT_PARTNERS.map(([n,p,l])=>[n,'',p,l]),aisle:'partners',what:'partner'},
  b:{list:MT_BALLS,aisle:'balls',what:'ball'},t:{list:MT_THEMES,aisle:'themes',what:'app theme'},h:{list:MT_HOMES,aisle:'buddy',what:'buddy home'},n:{list:MT_NAMES,aisle:'names',what:'name style'}};
// [key, name, shelves (kinds) in it, the line at the top]
const MS_AISLES=[['stamps','Stamps',['stamp'],'A stamp makes a real card rarer, even a common one.'],['badges','Badges',['badge'],'The marks on special cards, like Single Strike.'],
  ['shine','Card shine',['style','foil'],'Choose how your card shines, and the pattern in the foil.'],['edges','Borders',['edge'],'The metal round the edge of your card.'],
  ['scenes','Pictures',['scene'],'Where your partner stands on your card.'],['fx','Effects',['tint','fx'],'Little things that move around your partner.'],
  ['partners','Partners',['p'],'The rarest come last. Mythical Pokémon are only on the Reward road.'],['balls','Balls',['b'],'Change the big ball at the bottom of the app.'],
  ['themes','App themes',['t'],'Change the colours of the whole app.'],['buddy','Buddy',['x','h'],'New homes for your buddy.'],['names','Name styles',['n'],'How your name looks on your card.'],['eggs','Eggs and stickers',[],'Surprises! You never know what you\'ll get.']];
const MS_FAR=12; // this many levels ahead and an item is still in its box
const msRow=(k,v)=>MS_KIND[k]?.list.find(r=>String(r[0])===String(v));
const msKey=(k,v)=>k.length>1?k+':'+v:k+v;
const msHas=(k,v)=>{const r=msRow(k,v);return !!r&&(!r[2]||!!MT().owned[msKey(k,v)])};
const msName=(k,v)=>k==='p'?pName(+v):msRow(k,v)[1]+(k==='h'?' home':k==='foil'?' foil':'');
const msOn=(k,v)=>{const m=MT(),c=csCfg();return k==='b'?m.ball===v:k==='t'?m.theme===v:k==='p'?prof.partner===+v:k==='h'?(m.home||'')===v:k==='n'?(m.name||'')===v:k==='x'?msHas(k,v)&&(v==='anim'?m.animOn!==false:m.shinyOn!==false):k==='tint'?!!c.shiny===!!v:k==='fx'?!rwState().aura&&c.fx===v:c[k]===v};
const msAll=()=>Object.entries(MS_KIND).flatMap(([k,K])=>K.list.filter(r=>r[2]).map(r=>[k,r]));
const msN=n=>n.toLocaleString('en-GB');
function msState(k,r,lv,coins){return msHas(k,r[0])?(msOn(k,r[0])?'on':'own'):lv<r[3]?'lock':coins>=r[2]?'buy':'save'}

/* ---------- pictures ---------- */
// a theme shown as a tiny phone wearing it
const MS_PH={'':['#0a0c13','#171b2a','#2a3048','#ff4656'],ocean:['#05101f','#0d2440','#1d4166','#29c6ff'],forest:['#06110b','#11281b','#234a33','#5be37a'],volcano:['#120605','#2a120f','#4c231d','#ff7a2b'],galaxy:['#07041a','#181036','#33255e','#b07cff'],gold:['#0f0b02','#241c09','#4a3a14','#ffd23f']};
const msPhone=r=>{const c=MS_PH[r[0]]||[r[4],r[6],r[8],r[9]];return `<span class="ms-ph" style="--a:${c[0]};--b:${c[1]};--c:${c[2]};--d:${c[3]}"><i></i><i></i><i></i><i></i></span>`};
// a little card. zoom shrinks what's inside, so a foil or an effect shows its whole pattern, not one corner of it
const msCardPic=(inner,tc='#4b57d6',zoom=1)=>`<span class="ms-cd" style="--tc:${tc}">${zoom===1?inner:`<span class="ms-zm" style="--z:${zoom}">${inner}</span>`}</span>`;
const MS_SCC={forest:'#3fae5a',ocean:'#2f9be8',peaks:'#6a78e0',stadium:'#3f8cff',city:'#8a5be0',snow:'#3fc4b8',volcano:'#e8552e',space:'#7a4fe0',cave:'#c94fd6'};
function msPic(k,v,big){const r=msRow(k,v);switch(k){
  case 'stamp':return mkStamp(v);case 'badge':return mkBadge(v,big?'big':'sq');
  case 'foil':return msCardPic(csFoil(v),'#4b57d6',.5);case 'style':return msCardPic(`<span class="cs-mc m-${v}">${v==='normal'?'':csFoil(csCfg().foil)}<i></i></span>`);
  case 'edge':return msCardPic(`<span class="cs-mc tcard tp-hero mk-e-${v}"><span class="tp-frame"></span></span>`);
  case 'scene':return msCardPic(csScenePic(v),MS_SCC[v]||'#e0a92e');case 'fx':return msCardPic(`<span class="cs-sc">${csParts(v,12)}</span>`,'#3f6fe0',.4);
  case 'tint':return prof.partner?`<img src="${ARTS(prof.partner,true)}" alt="">`:`<img src="${ARTS(133,true)}" alt="">`;
  case 'p':return `<img src="${ART(+v)}" alt="" loading="lazy">`;case 'b':return mtBall(v,big?150:66);case 't':return msPhone(r);
  case 'h':return `<span class="ms-hm hm-${v||'meadow'}"><img src="${ART(MT().buddy?MT().buddy.line[0]:25)}" alt="" loading="lazy"></span>`;
  case 'n':return `<span class="mt-ns ns-${v||'plain'}">${esc((prof.name||'Trainer').slice(0,big?14:8))}</span>`;
  case 'x':return v==='anim'?(prof.partner?animImg(prof.partner):'<i class="ms-bag"></i>'):`<img src="${ARTS(MT().buddy?MT().buddy.line[buddyStage(mtLv())]:25,true)}" alt="">`}
  return k==='egg'?`<span class="mt-egg ${big?'big':''}"><i></i></span>`:`<span class="mt-pack">${stHTML(25)}${stHTML(4,'b')}${stHTML(7,'c')}</span>`}
const MS_BOX='<span class="ms-box"><i></i><b>?</b></span>';

/* ---------- one place on a shelf ---------- */
function msSlot(k,r,lv,coins,top){const s=msState(k,r,lv,coins),v=r[0],box=s==='lock'&&r[3]>lv+MS_FAR&&!top,sil=k==='p'&&s==='lock',id=k+'|'+v,
    say=s==='on'?'✓ On':s==='own'?'Yours':s==='lock'?`Level ${r[3]}`:`${COIN}${msN(r[2])}`;
  return `<button class="ms-it s-${s} ${top?'ms-best':''} ${sil?'sil':''} ${MT().goal===id?'goal':''}" data-ms="${id}" ${box?'data-box':''}>
    <span class="ms-pic">${box?MS_BOX:msPic(k,v)}</span><span class="ms-tag">${say}</span><b>${box||sil?'???':esc(msName(k,v))}</b>${top&&s!=='on'&&s!=='own'?'<em>Top prize</em>':''}</button>`}
const msShelves=L=>{let h='';for(let i=0;i<L.length;i+=3)h+=`<div class="ms-shelf">${L.slice(i,i+3).join('')}</div>`;return h};

/* ---------- the counter: Kecleon keeps the shop, like in the Mystery Dungeon games ---------- */
const MS_AWN=(()=>{let s='';for(let i=0;i<9;i++){const x=i*46-12;s+=`<path d="M${x} 0H${x+46}V34A23 17 0 0 1 ${x} 34Z" fill="${i%2?'#f6f8ff':'#2f74e8'}"/><path d="M${x} 27V34A23 17 0 0 0 ${x+46} 34V27A23 17 0 0 1 ${x} 27Z" fill="#0a1a4530"/>`}return `<svg class="ms-awn" viewBox="0 0 390 54" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${s}</svg>`})();
function msCounter(coins,say){return `<div class="ms-shop">${MS_AWN}<span class="ms-wall" aria-hidden="true"><i></i><i></i></span><img class="ms-kec" src="${ART(352)}" alt="Kecleon, the shopkeeper"><p class="ms-say">${say}</p>
   <div class="ms-top"><span class="ms-mark" aria-hidden="true"></span><div class="ms-till"><span>${COIN}<b data-coins>${msN(coins)}</b></span><small>Pokécoins</small></div></div></div>`}
const msId=id=>{const i=id.indexOf('|');return [id.slice(0,i),id.slice(i+1)]};
function msGoal(coins,lv){const g=MT().goal;if(!g)return '';const [k,v]=msId(g),r=msRow(k,v);if(!r||msHas(k,v)){delete MT().goal;return ''}const p=clamp01(coins/r[2]),left=r[2]-coins,lock=lv<r[3];
  return `<button class="ms-goal" data-ms="${g}"><span class="ms-pic">${msPic(k,v)}</span><span class="ms-gt"><small>I'm saving up for</small><b>${k==='p'&&lock?'A secret partner':esc(msName(k,v))}</b><i style="--p:${p}"></i><small>${left>0?`${msN(coins)} of ${msN(r[2])} coins`:lock?'You have enough coins!':'You have enough! Tap to buy it'}${lock?` · level ${r[3]}`:''}</small></span></button>`}

/* ---------- the shop ---------- */
let msAisle='',msFresh=null;
function openMart(aisle){msAisle=typeof aisle==='string'&&MS_AISLES.some(a=>a[0]===aisle)?aisle:'';mtApply();msFresh=null;openSheet('Poké Mart',msShop)}
// what came in since he was last here. The first time, that's the new kinds of thing for his card
function msNews(lv){const m=MT();if(msFresh)return msFresh;const s=m.seenLv;msFresh=msAll().filter(([k,r])=>r[3]<=lv&&!msHas(k,r[0])&&(s==null?/^(stamp|badge|edge)$/.test(k):r[3]>s)).sort((a,b)=>b[1][3]-a[1][3]).map(([k,r])=>[k,r[0]]);
  if(s!==lv){m.seenLv=lv;save2()}return msFresh}
function msShop(body){const lv=mtLv(),coins=mtCoins(),news=msNews(lv).filter(([k,v])=>!msHas(k,v)),all=msAll(),A=MS_AISLES.find(a=>a[0]===msAisle);
  const chips=`<nav class="ms-bar" aria-label="Aisles"><button data-go="" aria-current="${!A}">Shop front</button>${MS_AISLES.map(a=>`<button data-go="${a[0]}" aria-current="${a===A}">${a[1]}</button>`).join('')}</nav>`;
  let h='';
  if(!A){const can=all.filter(([k,r])=>!msHas(k,r[0])&&lv>=r[3]&&coins>=r[2]).length,next=all.filter(([k,r])=>r[3]>lv).sort((a,b)=>a[1][3]-b[1][3])[0];
    const nm=esc((prof.name||'Trainer').split(' ')[0]),g=MT().goal&&msId(MT().goal),gr=g&&msRow(...g);
    const say=gr&&coins>=gr[2]&&lv>=gr[3]?`You did it, ${nm}! You've saved enough for your <b>${MS_KIND[g[0]].what}</b>.`:news.length?`Hi ${nm}! <b>${news.length} new thing${news.length===1?'':'s'}</b> came in. Come and see!`:can?`Hi ${nm}! Have a look round. What will you pick?`:`Hi ${nm}! Every card you add gets you <b>10 coins</b>.`;
    const have=all.filter(([k,r])=>msHas(k,r[0])).length;
    h=msCounter(coins,all.length===have?'You own the whole shop! I have nothing left to sell.':say)+chips+(msGoal(coins,lv)||`<p class="ms-tip">Seen something you love? Open it and tap <b>Save up for this</b>.</p>`)
     +(news.length?`<h3 class="ms-h">Just in</h3>`+msShelves(news.filter(([k,v])=>MT().goal!==k+'|'+v).slice(0,6).map(([k,v])=>msSlot(k,msRow(k,v),lv,coins))):'')
     +`<h3 class="ms-h">Aisles</h3><div class="ms-doors">${MS_AISLES.map(([a,n,kinds])=>{const L=kinds.flatMap(k=>MS_KIND[k].list.filter(r=>r[2]).map(r=>[k,r])),got=L.filter(([k,r])=>msHas(k,r[0])).length,pic=L.length?L.filter(([,r])=>r[3]<=lv).pop()||L[0]:null;
        return `<button data-go="${a}"><span class="ms-pic">${pic?msPic(pic[0],pic[1][0]):msPic('egg')}</span><b>${n}</b><small>${L.length?`${got} of ${L.length}`:'Surprises'}</small></button>`}).join('')}</div>
     <div class="ms-col"><span>You have <b>${have}</b> of ${all.length} things</span><i style="--p:${have/all.length}"></i>${next?`<small>More things arrive at level ${next[1][3]}.</small>`:''}</div>
     <p class="hint">You get 10 coins for every card, 60 for every level, 40 for every reward chest and 500 for every Master Star. A card you take out takes its 10 coins with it.</p>`}
  else{const L=k=>{const l=MS_KIND[k].list,last=l[l.length-1],row=r=>msSlot(k,r,lv,coins,r===last),now=l.filter(r=>r[0]!==''&&(r[3]<=lv||msHas(k,r[0]))||r[0]===''&&!/^(stamp|badge|edge|tint)$/.test(k)),later=l.filter(r=>r[0]!==''&&!now.includes(r));
      const T=A[2].length>1?`<h3 class="ms-h">${({style:'Card styles',foil:'Foil patterns',tint:'Partner colours',fx:'Moving effects',x:'Extras',h:'Homes'})[k]}</h3>`:'';
      return T+msShelves(now.map(row))+(later.length?`<div class="ms-later"><span>Coming as you level up</span></div>`+msShelves(later.map(row)):'')};
    const eggs=()=>{const m=MT(),n=mtCards(),nSt=Object.values(m.stickers).reduce((s,x)=>s+x,0),sl=(id,pic,tag,name,on,x='')=>`<button class="ms-it s-${on}" ${id}><span class="ms-pic">${pic}</span><span class="ms-tag">${tag}</span><b>${name}</b>${x}</button>`;
      return msShelves([sl('data-ms="egg|"',msPic('egg'),COIN+EGG_PRICE,'Mystery egg',coins>=EGG_PRICE?'buy':'save'),sl('data-ms="pack|"',msPic('pack'),COIN+PACK_PRICE,'Sticker pack',coins>=PACK_PRICE?'buy':'save'),sl('data-fn="openStickers"','<span class="ms-bk"></span>',nSt+' inside','Sticker book','own')])
       +(m.eggs.length?`<h3 class="ms-h">Your eggs</h3>`+msShelves(m.eggs.map((e,i)=>{const left=Math.max(0,e.at+EGG_CARDS-n);return sl(left?'disabled':`data-hatch="${i}"`,`<span class="mt-egg ${left?'':'wob'}"><i></i></span>`,left?`${left} more card${left===1?'':'s'}`:'Hatch it!',left?'Not ready yet':'Ready!',left?'save':'buy')})):'')};
    h=chips+`<div class="ms-ah"><div><h3>${A[1]}</h3><p>${A[3]}</p></div><span class="ms-pill">${COIN}<b data-coins>${msN(coins)}</b></span></div>`+(A[2].length?A[2].map(L).join(''):eggs())}
  body.innerHTML=`<div class="ms ${A?'in':''}">${h}</div>`;
  const nav=body.querySelector('.ms-bar'),on=nav.querySelector('[aria-current=true]');nav.scrollLeft=on.offsetLeft-nav.clientWidth/2+on.offsetWidth/2;
  body.onclick=e=>{const g=e.target.closest('[data-go]');if(g){msGo(g.dataset.go);return}
    const hb=e.target.closest('[data-hatch]');if(hb){mtHatch(+hb.dataset.hatch,hb);return}
    const b=e.target.closest('[data-ms]');if(b)msOpen(b)}}
// walking to another aisle: these shelves leave on the Exit curve, the next ones slide in behind a mask
async function msGo(a){if(a===msAisle)return;const nav=$('#sheet .ms-bar'),L=MS_AISLES.map(x=>x[0]),d=(a?L.indexOf(a)+1:0)>(msAisle?L.indexOf(msAisle)+1:0)?1:-1,x=nav.scrollLeft;msAisle=a;sfx?.('tap');
  const old=$('#sheet .ms');if(!RM)await old.animate([{transform:'none',clipPath:'inset(0)'},{transform:`translateX(${-28*d}px)`,clipPath:d>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)'}],{duration:150,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'}).finished.catch(()=>{});
  refreshSheet();$('#sheet').scrollTop=0;const n=$('#sheet .ms-bar'),to=n.scrollLeft;n.scrollLeft=x;n.scrollTo({left:to,behavior:RM?'auto':'smooth'});
  if(!RM){$('#sheet .ms').animate([{transform:`translateX(${28*d}px)`,clipPath:d>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)'},{transform:'none',clipPath:'inset(0)'}],{duration:SP_MS.lift,easing:SP_CSS.lift});
    [...document.querySelectorAll('#sheet .ms-it .ms-pic')].slice(0,9).forEach((e,i)=>e.animate([{transform:'translateY(-34px)'},{transform:'none'}],{duration:SP_MS.drop,easing:SP_CSS.drop,delay:i*33,fill:'backwards'}))}}

/* ---------- picking something up ---------- */
let msUp=null;
const msLine=(k,r)=>({stamp:r[7],badge:r[7],edge:r[4],style:r[4],tint:r[4],foil:'A new pattern in the foil of your card. It moves as the card tilts.',scene:'A new place for your partner to stand on your card.',fx:'These float around your partner on your card.',
  p:'A new partner for your trainer card and your home screen.',b:'The big Add ball at the bottom of the app changes to this one.',t:'Changes the colours of the whole app.',h:'Your buddy moves in here on the home screen.',n:'A new look for your name on your card and at home.',x:r[4]+'.',
  egg:`It hatches after you add ${EGG_CARDS} more cards. There's a partner and 2 stickers inside.`,pack:'3 stickers for your trainer card. Some are holo, and a few are gold!'})[k];
function msPanel(k,v){const r=msRow(k,v),lv=mtLv(),coins=mtCoins(),one=!r,price=r?r[2]:k==='egg'?EGG_PRICE:PACK_PRICE,s=one?(coins>=price?'buy':'save'):msState(k,r,lv,coins),id=k+'|'+v,goal=MT().goal===id,short=price-coins,
    sil=k==='p'&&s==='lock',name=one?(k==='egg'?'Mystery egg':'Sticker pack'):sil?'A secret partner':msName(k,v),off=s==='on'&&/^(stamp|badge|x)$/.test(k);
  const b=s==='buy'?`<button class="ms-buy" data-do="buy">Buy for ${COIN}${msN(price)}</button>`:s==='own'?`<button class="ms-buy use" data-do="use">${MS_KIND[k].card?'Put it on my card':k==='p'?'Make my partner':'Use it'}</button>`
    :s==='on'?(off?`<button class="ms-buy off" data-do="off">${k==='x'?'Turn it off':'Take it off'}</button>`:`<span class="ms-buy done">✓ ${MS_KIND[k].card?'On your card':'Using it now'}</span>`)
    :`<span class="ms-buy wait">${s==='lock'?`Opens at level ${r[3]}`:`${COIN}${msN(short)} more to go`}</span>`;
  const save=!one&&(s==='lock'||s==='save')?`<button class="ms-save ${goal?'is':''}" data-do="goal">${goal?'✓ Saving up for this':'Save up for this'}</button>`:'';
  return `<h3>${esc(name)}</h3><p>${sil?'You can see who it is when it opens.':esc(msLine(k,r||[]))}</p>${s==='lock'||s==='save'?`<div class="ms-pr"><i style="--p:${s==='lock'?clamp01(lv/r[3]):clamp01(coins/price)}"></i><small>${s==='lock'?`You're level ${lv} · it costs ${msN(price)} coins`:`${msN(coins)} of ${msN(price)} coins`}</small></div>`:''}<div class="ms-btns">${b}${save}</div>`}
async function msOpen(btn){if(msUp||btn.disabled)return;const [k,v]=msId(btn.dataset.ms);if(btn.hasAttribute('data-box')){const r=msRow(k,v);toast(`Still in its box. It opens at level ${r[3]}.`);if(!RM)btn.querySelector('.ms-box').animate([{transform:'none'},{transform:'rotate(-7deg)',offset:.2},{transform:'rotate(6deg)',offset:.45},{transform:'rotate(-3deg)',offset:.7},{transform:'none'}],{duration:360,easing:'cubic-bezier(.05,.7,.1,1)'});return}
  const r=msRow(k,v),lock=!!r&&!msHas(k,v)&&mtLv()<r[3],sil=k==='p'&&lock,card=!!MS_KIND[k]?.card&&!lock,ov=document.createElement('div');ov.className='ms-up'+(sil?' sil':'');ov.setAttribute('role','dialog');ov.setAttribute('aria-label',r&&!sil?msName(k,v):'Poké Mart');ov.setAttribute('data-noswipe','');
  ov.innerHTML=`<i class="ms-dim"></i><div class="ms-hero"></div><div class="ms-pan"></div><button class="ms-x" aria-label="Put it back">✕</button>`;const hero=ov.querySelector('.ms-hero'),pan=ov.querySelector('.ms-pan');
  if(card){csTry={[k==='tint'?'shiny':k]:v||'',...(k==='foil'&&csCfg().style==='normal'?{style:'holo'}:{})};hero.append(csMake(csData()));csTry=null;hero.classList.add('ms-mine')}else hero.innerHTML=`<span class="ms-pic big k-${k}">${msPic(k,v,1)}</span>`;
  pan.innerHTML=msPanel(k,v);document.body.append(ov);ov.style.setProperty('--tc',tpCol()[0]);
  const from=btn.querySelector('.ms-pic'),q=from.getBoundingClientRect(),W=hero.offsetWidth,H=hero.offsetHeight,room=innerHeight-pan.offsetHeight-24-14,Z=Math.min(1,(room-26)/H,(innerWidth-44)/W),z0=Math.min(q.width/W,q.height/H),A={x:q.left+q.width/2,y:q.top+q.height/2},C={x:innerWidth/2,y:24+room/2};
  const E=card?csLight(hero.firstElementChild,{deg:10}):null;if(E)csFollow(E,hero);
  const place=(p,z)=>hero.style.transform=`translate(${p.x-W/2}px,${p.y-H/2}px) scale(${z})`;
  ov.style.setProperty('--ox',A.x+'px');ov.style.setProperty('--oy',A.y+'px');msUp={ov,busy:true,k,v,hero,E,C,Z,A,z0,place,W,H};from.style.visibility='hidden';sfx?.('pop');buzz(8);place(A,z0);void ov.offsetWidth;ov.classList.add('in');
  ov.addEventListener('click',e=>{const d=e.target.closest('[data-do]');if(d)msDo(d.dataset.do,d);else if(e.target.closest('.ms-x,.ms-dim'))msClose()});
  await play(620,t=>{const s=springX(t/1000,SP.lift.T,SP.lift.b);place(arcPoint(A,C,clamp01(s),.18),lerp(z0,Z,s))});place(C,Z);msUp&&(msUp.busy=false);E?.sweep(1700)}
async function msClose(){const U=msUp;if(!U||U.busy)return;U.busy=true;csTry=null;U.ov.classList.add('out');const t=document.querySelector(`#sheet [data-ms="${CSS.escape(U.k+'|'+U.v)}"] .ms-pic`),q=t?.getBoundingClientRect(),B=q&&q.width&&q.bottom>0&&q.top<innerHeight?{x:q.left+q.width/2,y:q.top+q.height/2}:{x:U.C.x,y:innerHeight+U.H/2};if(t)t.style.visibility='hidden';
  await play(340,m=>{const u=HAND(m/340);U.place(arcPoint(U.C,B,u,-.18),lerp(U.Z,U.z0,u))});document.querySelectorAll('#sheet .ms-pic').forEach(e=>e.style.visibility='');U.ov.remove();msUp=null}
const _abMs=appBack;appBack=function(){if(msUp){msClose();return}_abMs()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&msUp){e.stopImmediatePropagation();msClose()}},true);

function msUse(k,v){const m=MT(),c=csC();if(k==='b')m.ball=v;else if(k==='t')m.theme=v;else if(k==='p')prof.partner=+v;else if(k==='h')m.home=v;else if(k==='n')m.name=v;else if(k==='x')m[v+'On']=true;
  else if(k==='tint')c.shiny=v?'1':'';else{c[k]=v;if(k==='fx')rwState().aura='';if(k==='foil'&&csCfg().style==='normal')c.style='holo'}}
function msAfter(){save2();mtApply();applyProfile();try{buddyRender()}catch(e){}const y=$('#sheet').scrollTop;refreshSheet();$('#sheet').scrollTop=y}
// new words in the panel: it rises or settles to its new height instead of jumping
function msWords(pan,html){const a=pan.offsetHeight;pan.innerHTML=html;const d=pan.offsetHeight-a;if(d&&!RM)pan.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:SP_MS.drop,easing:SP_CSS.drop})}
async function msDo(what,btn){const U=msUp;if(!U||U.busy)return;const {k,v,ov}=U,m=MT(),pan=ov.querySelector('.ms-pan'),r=msRow(k,v),paint=()=>msWords(pan,msPanel(k,v));
  if(what==='goal'){const id=k+'|'+v;m.goal===id?delete m.goal:m.goal=id;save2();sfx?.('pop');buzz(8);paint();refreshSheet();return}
  if(what==='off'){if(k==='x')m[v+'On']=false;else csC()[k]='';msAfter();paint();sfx?.('tap');return}
  if(what==='use'){msUse(k,v);msAfter();paint();sfx?.('pop');msPress(U);return}
  const price=r?r[2]:k==='egg'?EGG_PRICE:PACK_PRICE,had=mtCoins();if(r&&(mtLv()<r[3]||msHas(k,v))||had<price||!mtSpend(price))return;U.busy=true;
  if(r){m.owned[msKey(k,v)]=1;if(m.goal===k+'|'+v)delete m.goal;msUse(k,v)}else if(k==='egg')m.eggs.push({at:mtCards(),t:Date.now()});
  const got=k==='pack'?[stRoll(),stRoll(),stRoll()].map(stAdd):null;msAfter();
  if(got){U.busy=false;await msClose();const at=document.querySelector('#sheet [data-ms="pack|"]')||document.body;mtReveal(at,'Sticker pack!',`<div class="mt-rv-st">${got.map(x=>stHTML(x)).join('')}</div>`,'Find them in your sticker book');return}
  // the coins run down in the shop's own price button, while the thing he bought is pressed on
  msWords(pan,`<h3>${k==='egg'?'Look after your egg!':"It's yours!"}</h3><p>${k==='egg'?`Add ${EGG_CARDS} more cards and it hatches.`:MS_KIND[k].card?"It's on your trainer card now.":k==='p'?`${esc(pName(+v))} is your partner now.`:'You can change it here any time.'}</p><div class="ms-left">${COIN}<b>${msN(had)}</b><small>coins left</small></div><div class="ms-btns"><button class="ms-buy" data-do="ok">Brilliant!</button></div>`);
  pan.querySelector('[data-do]').onclick=e=>{e.stopPropagation();U.busy=false;msClose()};const n=pan.querySelector('.ms-left b');play(800,t=>{n.textContent=msN(Math.round(lerp(had,had-price,HAND(clamp01(t/800)))))});
  await msPress(U,true)}
// pressed on like a real stamp: it lifts a little (anticipation), then lands on the DROP spring with a ring of light
async function msPress(U,big){const mk=U.hero.querySelector(U.k==='stamp'?'.mk-s':U.k==='badge'?'.mk-b':'.none'),el=mk||U.hero.firstElementChild,mark=!!mk;U.E?.lean(0,0);buzz(big?[12,60,24]:10);
  if(RM){sfx?.('catch');return}
  if(mark){const z=big?2.3:1.5;await el.animate([{scale:1},{scale:z}],{duration:220,easing:'cubic-bezier(.2,0,0,1)',fill:'forwards'}).finished;sfx?.(big?'catch':'pop');el.getAnimations().forEach(a=>a.cancel());el.animate([{scale:z},{scale:1}],{duration:SP_MS.drop,easing:SP_CSS.drop})}
  else{sfx?.(big?'catch':'pop');el.animate([{scale:1},{scale:.93,offset:.22,easing:SP_CSS.lift},{scale:1}],{duration:SP_MS.lift+120,easing:'cubic-bezier(.2,0,0,1)'})}
  if(!big)return;const q=el.getBoundingClientRect(),x=q.left+q.width/2,y=q.top+q.height/2,ring=document.createElement('i');ring.className='ms-ring';ring.style.left=x+'px';ring.style.top=y+'px';U.ov.append(ring);
  setTimeout(()=>{ring.classList.add('ms-go');fxPop(U.ov,x,y,['#ffd23f','#fff3b0','#4fd2ff','#ff8fc1'],mark?46:70,mark?.8:1)},mark?90:40);setTimeout(()=>ring.remove(),900);U.E?.sweep(1500,240)}

/* ---------- outside the shop ---------- */
// the tile on the Trainer page
function msTile(){const g=MT().goal,c=mtCoins();if(g){const [k,v]=msId(g),r=msRow(k,v);if(r&&!msHas(k,v))return c>=r[2]&&mtLv()>=r[3]?`You can buy your ${MS_KIND[k].what} now!`:`${COIN} ${msN(Math.min(c,r[2]))} of ${msN(r[2])} saved`}return `${COIN} ${msN(c)} coins to spend`}
// the Reward road says when new things reach the shop
const _rxMs=rwExtras;rwExtras=function(l){const x=_rxMs(l),n=msAll().filter(([,r])=>r[3]===l).length;if(l>1&&n)x.push(`🛒 ${n} new thing${n===1?'':'s'} in the Poké Mart`);return x};
mtApply();
