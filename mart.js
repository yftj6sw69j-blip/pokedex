/* Poké Mart + Buddy.
   Arthur earns Pokécoins from his cards, levels and reward chests and chooses what to spend them on:
   Poké Ball styles (the big Add button), app themes, rare partners, sticker packs for his trainer card, and mystery eggs
   that hatch after he adds more cards. A buddy lives on the home screen, cheers every new card and evolves as he levels up.
   Motion (MeFit): things scale out from the button that made them, springs from the house set, idle loops on the --L clock, no fades. */
const MT=()=>{prof.mart=prof.mart||{};const m=prof.mart;m.spent=m.spent||0;m.owned=m.owned||{};m.stickers=m.stickers||{};m.onCard=m.onCard||[];m.eggs=m.eggs||[];m.ball=m.ball||'poke';m.theme=m.theme||'';return m};
const mtCards=()=>Object.values(own).reduce((s,a)=>s+a.length,0);
// earned is worked out from what he has, so nothing can be double-counted: 10 a card, 60 a level, 40 a reward chest
function mtEarned(){let lv=1;try{lv=lvOf(xpOf(albums()))}catch(e){}const ch=Object.keys((prof.rw&&prof.rw.claimed)||{}).length;return mtCards()*10+(lv-1)*60+ch*40}
const mtCoins=()=>Math.max(0,mtEarned()-MT().spent);
const COIN='<i class="mt-coin" aria-hidden="true"></i>';

const MT_BALLS=[['poke','Poké Ball',0],['great','Great Ball',150],['premier','Premier Ball',250],['ultra','Ultra Ball',300],['luxury','Luxury Ball',400],['dusk','Dusk Ball',500],['master','Master Ball',1200]];
const MT_THEMES=[['','Classic night',0],['ocean','Deep ocean',400],['forest','Forest',400],['volcano','Volcano',400],['galaxy','Galaxy',800],['gold','Champion gold',1500]];
const MT_PARTNERS=[[197,'Umbreon',400],[778,'Mimikyu',450],[571,'Zoroark',500],[149,'Dragonite',700],[445,'Garchomp',800],[491,'Darkrai',1200],[807,'Zeraora',1200],[250,'Ho-Oh',1600]];
const MT_EGG=[447,175,446,172,173,174,440,246,443,147,610,633,371,374,280,438];
const EGG_PRICE=300,EGG_CARDS=5,PACK_PRICE=120;

function mtApply(){const m=MT(),h=document.documentElement;h.dataset.ball=m.ball;if(m.theme)h.dataset.theme=m.theme;else delete h.dataset.theme;
  MT_PARTNERS.forEach(([n])=>{if(m.owned['p'+n]&&!PARTNERS.includes(n))PARTNERS.push(n)});Object.keys(m.owned).filter(k=>/^e\d+$/.test(k)).forEach(k=>{const n=+k.slice(1);if(!PARTNERS.includes(n))PARTNERS.push(n)})}
function mtSpend(n){const m=MT();if(mtCoins()<n)return false;m.spent+=n;save2();return true}
function mtBall(k,size){return `<span class="mt-ball b-${k}" style="--s:${size||44}px"><i></i></span>`}

/* ---------- stickers ---------- */
const stRoll=()=>{const r=Math.random();return {no:1+Math.floor(Math.random()*1025),f:r<.03?'gold':r<.13?'holo':''}};
function stAdd(s){const m=MT(),k=s.no+(s.f?':'+s.f:'');m.stickers[k]=(m.stickers[k]||0)+1;return k}
const stHTML=(k,cls)=>{const [no,f]=String(k).split(':');return `<span class="mt-st ${f?'st-'+f:''} ${cls||''}"><img src="${ART(+no)}" alt="" loading="lazy"></span>`};

/* ---------- the shop ---------- */
let mtTab='balls';
function openMart(){mtApply();openSheet('Poké Mart',body=>{const m=MT(),c=mtCoins();
  const item=(id,pic,name,price,state,extra)=>`<div class="mt-item ${state}" data-mi="${id}"><div class="mt-pic">${pic}</div><b>${name}</b>${extra||''}
    <button class="mt-buy ${state}" data-buy="${id}" data-price="${price}">${state==='on'?'✓ Using':state==='own'?'Use':price?`${COIN}${price}`:'Free'}</button></div>`;
  let grid='';
  if(mtTab==='balls')grid=MT_BALLS.map(([k,n,p])=>item('b:'+k,mtBall(k,56),n,p,m.ball===k?'on':(!p||m.owned['b'+k])?'own':'')).join('');
  if(mtTab==='themes')grid=MT_THEMES.map(([k,n,p])=>item('t:'+k,`<span class="mt-sw th-${k||'night'}"></span>`,n,p,m.theme===k?'on':(!p||m.owned['t'+k])?'own':'')).join('');
  if(mtTab==='partners')grid=MT_PARTNERS.map(([no,n,p])=>item('p:'+no,`<img src="${ART(no)}" alt="">`,n,p,prof.partner===no?'on':m.owned['p'+no]?'own':'')).join('');
  if(mtTab==='eggs'){const cards=mtCards();
    grid=item('egg','<span class="mt-egg"><i></i></span>','Mystery egg',EGG_PRICE,'',`<small>Hatches after ${EGG_CARDS} more cards</small>`)+item('pack',`<span class="mt-pack">${stHTML(25)}${stHTML(4,'b')}${stHTML(7,'c')}</span>`,'Sticker pack',PACK_PRICE,'','<small>3 stickers, maybe holo or gold</small>')
      +m.eggs.map((e,i)=>{const left=Math.max(0,e.at+EGG_CARDS-cards);return `<div class="mt-item mt-myegg ${left?'':'ready'}"><div class="mt-pic"><span class="mt-egg ${left?'':'wob'}"><i></i></span></div><b>${left?'Your egg':'Ready to hatch!'}</b><small>${left?`${left} more card${left===1?'':'s'} to go`:'Tap to hatch it'}</small>${left?'':`<button class="mt-buy" data-hatch="${i}">🥚 Hatch!</button>`}</div>`}).join('')}
  const nSt=Object.values(m.stickers).reduce((s,x)=>s+x,0);
  body.innerHTML=`<div class="mt-top"><div class="mt-bal">${COIN}<b>${c.toLocaleString()}</b><span>Pokécoins</span></div><small>You get 10 for every card, 60 for every level and 40 for every reward chest.</small></div>
   <div class="mt-tabs" role="tablist">${[['balls','Balls'],['themes','Themes'],['partners','Partners'],['eggs','Eggs & stickers']].map(([k,n])=>`<button role="tab" aria-selected="${mtTab===k}" data-mt="${k}">${n}</button>`).join('')}</div>
   <div class="mt-grid">${grid}</div>
   <button class="vr-door mt-book" data-fn="openStickers"><span class="vr-di">📒</span><span><b>My sticker book</b><small>${nSt?nSt+' sticker'+(nSt===1?'':'s')+' · put 3 on your trainer card':'Buy a sticker pack to start your book'}</small></span><span class="chev">›</span></button>
   <p class="hint">Coins are worked out from your collection, so a card you take out also takes its 10 coins away.</p>`;
  riseIn(body);
  body.onclick=e=>{const t=e.target.closest('[data-mt]');if(t){mtTab=t.dataset.mt;refreshSheet();return}
    const h=e.target.closest('[data-hatch]');if(h){mtHatch(+h.dataset.hatch,h);return}
    const b=e.target.closest('[data-buy]');if(b)mtBuy(b)}})}
function mtBuy(btn){const m=MT(),id=btn.dataset.buy,price=+btn.dataset.price,[kind,val]=id.split(':');
  const owned=kind==='b'?(!price||m.owned['b'+val]):kind==='t'?(!price||m.owned['t'+val]):kind==='p'?m.owned['p'+val]:false;
  if(owned){if(kind==='b')m.ball=val;if(kind==='t')m.theme=val;if(kind==='p'){prof.partner=+val;applyProfile()}save2();mtApply();sfx?.('tap');refreshSheet();return}
  if(mtCoins()<price){btn.classList.remove('no');void btn.offsetWidth;btn.classList.add('no');toast(`You need ${price-mtCoins()} more coins. Add cards to earn more!`);return}
  if(!btn.classList.contains('sure')){btn.classList.add('sure');btn.innerHTML=`Buy for ${COIN}${price}?`;return}
  if(!mtSpend(price))return;
  if(kind==='b'){m.owned['b'+val]=1;m.ball=val}
  else if(kind==='t'){m.owned['t'+val]=1;m.theme=val}
  else if(kind==='p'){m.owned['p'+val]=1;prof.partner=+val;applyProfile()}
  else if(id==='egg'){m.eggs.push({at:mtCards(),t:Date.now()})}
  else if(id==='pack'){const got=[stRoll(),stRoll(),stRoll()].map(stAdd);save2();mtApply();refreshSheet();mtReveal(btn,'Sticker pack!',`<div class="mt-rv-st">${got.map(k=>stHTML(k)).join('')}</div>`,'Find them in your sticker book');return}
  save2();mtApply();sfx?.('catch');refreshSheet();
  const name=kind==='b'?MT_BALLS.find(x=>x[0]===val)[1]:kind==='t'?MT_THEMES.find(x=>x[0]===val)[1]:kind==='p'?MT_PARTNERS.find(x=>x[0]===+val)[1]:'Mystery egg';
  const pic=kind==='b'?mtBall(val,120):kind==='t'?`<span class="mt-sw big th-${val}"></span>`:kind==='p'?`<img src="${ART(+val)}" alt="">`:'<span class="mt-egg big"><i></i></span>';
  mtReveal(btn,name,`<div class="mt-rv-pic">${pic}</div>`,kind==='p'?`${name} is your partner now!`:id==='egg'?`Add ${EGG_CARDS} more cards and it hatches`:'It\'s on now. Change it any time in the Poké Mart')}
// the prize grows out of the button that bought it, then shrinks back into it on tap
function mtReveal(from,title,inner,line){document.querySelector('.mt-rv')?.remove();const r=from.getBoundingClientRect(),ov=document.createElement('div');ov.className='mt-rv';
  ov.style.setProperty('--ox',(r.left+r.width/2)+'px');ov.style.setProperty('--oy',(r.top+r.height/2)+'px');
  ov.innerHTML=`<div class="mt-rv-c"><div class="mask"><span class="mt-rv-t">${title}</span></div>${inner}<div class="mask"><span class="mt-rv-l">${line}</span></div><button class="cta">Yay!</button></div>`;
  document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('in');riseIn(ov.querySelector('.mt-rv-c'));
  const bye=()=>{ov.classList.remove('in');ov.classList.add('out');setTimeout(()=>ov.remove(),RM?0:320)};ov.addEventListener('click',bye,{once:true})}
function mtHatch(i,btn){const m=MT(),e=m.eggs[i];if(!e||mtCards()<e.at+EGG_CARDS)return;m.eggs.splice(i,1);
  const pool=MT_EGG.filter(n=>!m.owned['e'+n]),no=(pool.length?pool:MT_EGG)[Math.floor(Math.random()*(pool.length||MT_EGG.length))];m.owned['e'+no]=1;
  const st=[stRoll(),stRoll()].map(stAdd);save2();mtApply();refreshSheet();sfx?.('catch');
  mtReveal(btn,`It's ${esc(byNo(no).name)}!`,`<div class="mt-rv-pic mt-hatch"><span class="mt-egg big crack"><i></i></span><img src="${ART(no)}" alt=""></div><div class="mt-rv-st sm">${st.map(k=>stHTML(k)).join('')}</div>`,`${esc(byNo(no).name)} can be your partner now, and you got 2 stickers`)}

/* ---------- sticker book: pick up to 3 for the trainer card ---------- */
function openStickers(){openSheet('My sticker book',body=>{const m=MT(),K=Object.keys(m.stickers).sort((a,b)=>(+a.split(':')[0])-(+b.split(':')[0]));
  body.innerHTML=K.length?`<p class="hint">Tap a sticker to put it on your trainer card (up to 3).</p><div class="st-grid">${K.map(k=>`<button class="st-cell ${m.onCard.includes(k)?'on':''}" data-stk="${k}">${stHTML(k)}${m.stickers[k]>1?`<em>×${m.stickers[k]}</em>`:''}<small>${esc(byNo(+k.split(':')[0])?.name||'')}</small></button>`).join('')}</div>`
    :`<div class="sb-empty"><span>📒</span><b>No stickers yet</b><small>Buy a sticker pack in the Poké Mart, or hatch an egg.</small></div>`;
  body.onclick=e=>{const b=e.target.closest("[data-stk]");if(!b)return;const k=b.dataset.stk,i=m.onCard.indexOf(k);if(i>=0)m.onCard.splice(i,1);else{if(m.onCard.length>=3)m.onCard.shift();m.onCard.push(k)}save2();sfx?.('pop');refreshSheet()}})}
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
  el.innerHTML=`<div class="bdy-stage"><img class="bdy-mon" src="${ART(no)}" alt=""><i class="bdy-shadow"></i></div><div class="bdy-tx"><b>${esc(p?.name||'')}</b><small>${next?`Evolves at level ${next} · ${next-lv} to go`:'Fully evolved!'}</small>${next?`<span class="bdy-bar"><i style="--p:${Math.min(1,(lv-BUDDY_AT[st])/(next-BUDDY_AT[st]))}"></i></span>`:''}</div><span class="bdy-say" hidden></span>`;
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
  ov.innerHTML=`<div class="be-c"><div class="be-mon"><img src="${ART(from)}" alt=""></div><div class="mask"><span class="be-t">What? ${esc(byNo(from).name)} is evolving!</span></div><button class="cta" hidden>Brilliant!</button></div>`;
  document.body.appendChild(ov);void ov.offsetWidth;ov.classList.add('in');sfx?.('ball');const img=ov.querySelector('img'),mon=ov.querySelector('.be-mon');
  setTimeout(()=>{mon.classList.add('spin')},700);
  setTimeout(()=>{img.src=ART(to)},700+600); // the swap happens edge-on, halfway through the spin
  setTimeout(()=>{mon.classList.add('be-done');ov.querySelector('.be-t').textContent=`${first?'Your buddy grew up into':'It became'} ${byNo(to).name}!`;riseIn(ov.querySelector('.be-c'));const b=ov.querySelector('.cta');b.hidden=false;sfx?.('catch');
    b.onclick=()=>{ov.classList.remove('in');ov.classList.add('out');setTimeout(()=>{ov.remove();buddyRender()},RM?0:320)}},700+1200)}

/* ---------- doors and hooks ---------- */
if(typeof renderTrainer==='function'){const _rtMt=renderTrainer;renderTrainer=function(){_rtMt();const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-mart'))
  g.insertAdjacentHTML('afterbegin',`<button class="pcard pc-mart" data-fn="openMart"><b>Poké Mart</b><span>${COIN} ${mtCoins().toLocaleString()} coins to spend</span></button>`);mtStickersOnCard()}}
if(typeof renderHome==='function'){const _rhMt=renderHome;renderHome=function(){_rhMt();try{mtApply();buddyRender()}catch(e){}}}
if(typeof afterCatch==='function')afterCatch=(function(prev){return async function(p,card,lb,la){const r=await prev(p,card,lb,la);try{setTimeout(()=>buddyCheer(card.wasNew||!(own[p.no]||[]).slice(0,-1).length?`A new ${esc(p.name)}! 🎉`:`Another ${esc(p.name)}!`,10),400)}catch(e){}return r}})(afterCatch);
mtApply();try{buddyRender()}catch(e){}
