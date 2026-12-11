/* For sale box: spare cards to sell or swap.
   Scan them in one after another, pull in the Pokédex's own spares, and answer "have you got number 41?"
   without squinting at the tiny number: every card shows its number big, and each has a box slot so it's quick to find. */
const SB_KEY='pokedex.sale.v1';
let SB=(()=>{try{return JSON.parse(localStorage.getItem(SB_KEY))||null}catch(e){return null}})()||{items:[],sold:[],slot:0,view:'set'};
const sbSave=()=>{try{localStorage.setItem(SB_KEY,JSON.stringify(SB))}catch(e){}};
const sbNum=n=>String(n||'').replace(/^0+(?=\d)/,'').toLowerCase();
const sbPad=n=>/^\d+$/.test(String(n||''))?String(n).padStart(3,'0'):String(n||'?');
const sbG=it=>{try{return gOf(it.id,it)}catch(e){return null}};
const sbTot=L=>Math.round(L.reduce((s,x)=>s+(sbG(x)||0),0)*100)/100;
function sbAdd(c,from){const it={k:'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),id:c.id,name:c.name,no:c.no,number:c.number||'',total:c.total||'',set:c.set||'',setId:c.setId||'',rarity:c.rarity||'',img:c.img||'',imgL:c.imgL||c.img||'',sp:c.sp,slot:++SB.slot,from:from||'scan',copy:c.copy||0,added:new Date().toISOString()};
  SB.items.push(it);sbSave();return it}
// Pokédex spares = extra copies of the exact same card (a different print of the same Pokémon is a keeper, not a spare)
function sbSpares(){const L=[];for(const n in own){const A=own[n]||[],keep=A[Math.min(fav[n]||0,A.length-1)],seen=new Set();if(keep)seen.add(keep.id);
  A.forEach(c=>{if(c===keep)return;if(seen.has(c.id))L.push({...c,no:+n});else seen.add(c.id)})}return L}
const sbFromDex=(c,it)=>it.from==='dex'&&it.id===c.id&&(it.copy||0)===(c.copy||0);
function sbMatch(q){q=String(q||'').trim().toLowerCase();if(!q)return [];const m=q.match(/^#?0*(\d{1,3})(?:\s*\/\s*0*(\d{1,3}))?$/);
  if(m)return SB.items.filter(x=>sbNum(x.number)===m[1]&&(!m[2]||sbNum(x.total)===m[2]));
  return SB.items.filter(x=>(x.name||'').toLowerCase().includes(q)||(x.set||'').toLowerCase().includes(q)||(byNo(x.no)?.name||'').toLowerCase().includes(q))}
const sbSort=(a,b)=>(a.set||'').localeCompare(b.set||'')||(parseInt(a.number)||0)-(parseInt(b.number)||0)||a.slot-b.slot;
function sbCard(x,big){return `<button class="sb-card ${big?'big':''}" data-sb="${x.k}"><span class="sb-img">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:`<img src="${ART(x.no)}" alt="">`}</span>
  <span class="sb-no">${esc(sbPad(x.number))}${x.total?`<small>/${esc(x.total)}</small>`:''}</span><span class="sb-slot">Slot ${x.slot}</span>${big?`<span class="sb-nm"><b>${esc(x.name)}</b><small>${esc(x.set)}</small></span>`:''}</button>`}

function openSaleBox(){openSheet('For sale box',body=>{const L=[...SB.items].sort(SB.view==='value'?(a,b)=>(sbG(b)||0)-(sbG(a)||0):SB.view==='slot'?(a,b)=>a.slot-b.slot:sbSort);
  const sets={};L.forEach(x=>{(sets[x.set||'Other']=sets[x.set||'Other']||[]).push(x)});const soldT=Math.round(SB.sold.reduce((s,x)=>s+(+x.price||0),0)*100)/100;
  const spareN=sbSpares().filter(c=>!SB.items.some(it=>sbFromDex(c,it))).length;
  body.innerHTML=`<div class="sb-top"><div><b>${SB.items.length}</b><span>card${SB.items.length===1?'':'s'} in the box</span></div><div><b>${fmtGBP(sbTot(SB.items))}</b><span>guide value</span></div><div><b>${SB.sold.length?fmtGBP(soldT):'£0'}</b><span>${SB.sold.length?SB.sold.length+' sold':'sold so far'}</span></div></div>
   <form class="sb-ask" id="sbAsk"><label for="sbQ">Someone asked for…</label><div class="sb-askrow"><input class="search" id="sbQ" placeholder="41, or 41/198, or a name" autocomplete="off" inputmode="text"><button class="go" type="submit">Check</button></div></form>
   <div id="sbAns"></div>
   <div class="sb-acts"><button class="cta" id="sbScan">📷 Scan spares in</button><button class="ghost" id="sbType">⌨️ Type one in</button>${spareN?`<button class="ghost sb-dex" id="sbDex">📚 Bring in ${spareN} double${spareN===1?'':'s'} from my Pokédex</button>`:''}</div>
   ${SB.items.length?`<div class="sb-views" role="radiogroup">${[['set','By set'],['value','By £'],['slot','By slot']].map(([k,n])=>`<button role="radio" aria-checked="${SB.view===k}" data-sbv="${k}">${n}</button>`).join('')}</div>
   ${SB.view==='set'?Object.entries(sets).map(([s,A])=>`<div class="sb-set"><div class="sb-sh"><b>${esc(s)}</b><span>${A.length} · ${fmtGBP(sbTot(A))}</span></div>
      <div class="sb-strip">${A.map(x=>`<button class="sb-chip" data-sb="${x.k}">${esc(sbPad(x.number))}</button>`).join('')}</div><div class="sb-grid">${A.map(x=>sbCard(x)).join('')}</div></div>`).join('')
    :`<div class="sb-grid">${L.map(x=>sbCard(x)).join('')}</div>`}
   <button class="ghost sb-share" id="sbShare">📤 Share my list</button>`
   :`<div class="sb-empty"><span>📦</span><b>Your box is empty</b><small>Scan your spare cards in one after another. Each one gets a slot number, so keep them in that order in a tin or a binder and you'll find any card in seconds.</small></div>`}
   ${SB.sold.length?`<div class="sec">Sold</div><div class="sb-sold">${SB.sold.slice(-20).reverse().map(x=>`<div><img src="${esc(x.img||ART(x.no))}" alt=""><span><b>${esc(x.name)}</b><small>${esc(sbPad(x.number))}${x.total?'/'+esc(x.total):''} · ${esc(x.set||'')}</small></span><em>${x.price?fmtGBP(+x.price):'swapped'}</em></div>`).join('')}</div>`:''}
   <p class="hint">Guide values are for perfect cards. Cards in the box stay out of your Pokédex count unless they came from it.</p>`;
  riseIn(body);if(typeof waitPrices==='function'&&SB.items.length)waitPrices([...new Set(SB.items.map(x=>x.id))]).then(()=>{if($('#sheet .sh-title')?.textContent==='For sale box'&&!body.querySelector('#sbQ')?.value)sbRefreshTop(body)});
  const ask=body.querySelector('#sbAsk');ask.onsubmit=e=>{e.preventDefault();sbAnswer(body.querySelector('#sbQ').value)};
  body.querySelector('#sbQ').oninput=e=>{const v=e.target.value.trim();if(!v)body.querySelector('#sbAns').innerHTML='';else if(/^\d/.test(v)||v.length>=3)sbAnswer(v,true)};
  body.onclick=e=>{const c=e.target.closest('[data-sb]');if(c){openSaleCard(c.dataset.sb);return}
    const v=e.target.closest('[data-sbv]');if(v){SB.view=v.dataset.sbv;sbSave();refreshSheet();return}
    if(e.target.closest('#sbScan')){scanMode='sale';openScanner();return}
    if(e.target.closest('#sbType')){openSaleType();return}
    if(e.target.closest('#sbDex')){const S=sbSpares().filter(c=>!SB.items.some(it=>sbFromDex(c,it)));S.forEach(c=>sbAdd(c,'dex'));toast(`${S.length} spare${S.length===1?'':'s'} put in the box`);refreshSheet();return}
    if(e.target.closest('#sbShare')){sbShare();return}}})}
function sbRefreshTop(body){const t=body.querySelector('.sb-top div:nth-child(2) b');if(t)t.textContent=fmtGBP(sbTot(SB.items))}
// the big answer: yes with the card and its slot, or no (and whether it's in the Pokédex instead)
function sbAnswer(q,live){const box=$('#sbAns');if(!box)return;const R=sbMatch(q);q=String(q).trim();
  if(!R.length){if(live&&!/^\d+(\/\d+)?$/.test(q)&&q.length<3)return;const m=q.match(/^#?0*(\d{1,3})(?:\s*\/\s*0*(\d{1,3}))?$/);
    const inDex=m?Object.values(own).flat().filter(c=>sbNum(c.number)===m[1]&&(!m[2]||sbNum(c.total)===m[2])):[];
    box.innerHTML=`<div class="sb-no-ans"><span>✖</span><div><b>Not in your box</b><small>${inDex.length?`You have ${esc(inDex[0].name)} ${esc(sbPad(inDex[0].number))} in your Pokédex, but it isn't a spare.`:'No spare with that number or name.'}</small></div></div>`;riseIn(box);return}
  box.innerHTML=`<div class="sb-yes"><div class="sb-yh"><span>✔</span><b>Yes! ${R.length===1?'You have it':`You have ${R.length} that match`}</b></div><div class="sb-yl">${R.slice(0,12).map(x=>`<div class="sb-yi">${sbCard(x,true)}<em>${fmtGBP(sbG(x))}</em></div>`).join('')}</div></div>`;
  if(!live)navigator.vibrate?.(20);riseIn(box)}
function openSaleCard(k){const x=SB.items.find(i=>i.k===k);if(!x)return;const g=sbG(x),dex=x.from==='dex';
  openSheet(x.name,body=>{body.innerHTML=`<div class="sb-detail"><img src="${esc(x.imgL||x.img||ART(x.no))}" alt=""><div class="sb-dt"><span class="sb-bigno">${esc(sbPad(x.number))}${x.total?`<small>/${esc(x.total)}</small>`:''}</span><b>${esc(x.set||'')}</b><span class="sb-slotbig">Slot ${x.slot}</span><small>${esc(x.rarity||'')}</small><small>Guide value ${fmtGBP(g)}</small></div></div>
    <form class="sb-sell" id="sbSell"><label for="sbP">Sold it? What did you get?</label><div class="sb-askrow"><span class="sb-gbp">£</span><input class="search" id="sbP" inputmode="decimal" placeholder="${g!=null?g.toFixed(2):'0.00'}"><button class="cta" type="submit">Sold</button></div></form>
    <div class="sb-acts"><button class="ghost" id="sbSwap">🔁 Swapped it</button><button class="ghost" id="sbOut">Take it out of the box</button></div>
    <p class="hint">${dex?'This one came from your Pokédex, so selling or swapping it takes it out of your Pokédex too.':'This one was scanned straight into the box, so your Pokédex doesn\'t change.'}</p>`;
    const done=(price,swap)=>{SB.items=SB.items.filter(i=>i.k!==k);SB.sold.push({name:x.name,no:x.no,number:x.number,total:x.total,set:x.set,img:x.img,price:swap?0:price,date:new Date().toISOString()});sbSave();
      if(dex&&typeof dropCard==='function'&&(own[x.no]||[]).some(c=>sameCard(c,x))){dropCard(x.no,x);save();renderHome?.();renderGrid?.()}
      toast(swap?`${x.name} swapped`:`${x.name} sold for ${fmtGBP(price)}`);closeSheet()};
    body.querySelector('#sbSell').onsubmit=e=>{e.preventDefault();const v=parseFloat(body.querySelector('#sbP').value);done(isNaN(v)?(g||0):Math.round(v*100)/100)};
    body.querySelector('#sbSwap').onclick=()=>done(0,true);
    body.querySelector('#sbOut').onclick=e=>{const b=e.currentTarget;if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Yes, take it out';return}
      SB.items=SB.items.filter(i=>i.k!==k);sbSave();toast('Taken out of the box');closeSheet()}})}
// type a number like 41/198, or a name, then tap the card
function openSaleType(){openSheet('Put a card in the box',body=>{body.innerHTML=`<form class="find" id="sbtF"><input class="search" id="sbtQ" placeholder="Number like 41/198, or a name" autocomplete="off"><button class="go" type="submit">Find</button></form><div id="sbtR"></div>`;
  let L=[];const R=body.querySelector('#sbtR');
  body.querySelector('#sbtF').onsubmit=async e=>{e.preventDefault();const v=body.querySelector('#sbtQ').value.trim();if(!v)return;const q=parseQuery(v);R.innerHTML='<div class="loading"><span class="ball"></span></div>';
    try{L=q.kind==='num'?await tcg(`number:"${q.num}" set.printedTotal:${q.tot}`):q.kind==='dex'?await tcg(`nationalPokedexNumbers:${q.no}`):[];if(q.kind==='num'&&!L.length)L=await tcg(`number:"${q.num}" set.total:${q.tot}`)}catch(err){L=[]}
    if(!R.isConnected)return;R.innerHTML=L.length?`<p class="hint">Tap your card</p><div class="picks">${L.map((c,i)=>`<button class="pick" data-sbt="${i}"><span class="pimg"><img src="${esc(c.images.small)}" alt="" loading="lazy"></span><span class="pt1">${esc(c.name)}</span><span class="pt2">${esc(c.set.name)} · ${esc(c.number)}/${esc(c.set.printedTotal)}</span></button>`).join('')}</div>`:'<p class="hint">No cards found. Try the number at the bottom of the card, like 41/198.</p>'};
  R.onclick=e=>{const b=e.target.closest('[data-sbt]');if(!b)return;const it=sbAdd(toEntry(L[+b.dataset.sbt]),'type');toast(`In the box! Slot ${it.slot}`);closeSheet()}})}
function sbShare(){const sets={};[...SB.items].sort(sbSort).forEach(x=>{(sets[x.set||'Other']=sets[x.set||'Other']||[]).push(x)});
  const txt=`My Pokémon cards for sale or swap (${SB.items.length})\n\n`+Object.entries(sets).map(([s,A])=>`${s}\n`+A.map(x=>`  ${sbPad(x.number)}${x.total?'/'+x.total:''}  ${x.name}${x.rarity?' · '+x.rarity:''}${sbG(x)!=null?' · about '+fmtGBP(sbG(x)):''}`).join('\n')).join('\n\n');
  if(navigator.share)navigator.share({title:'My cards for sale',text:txt}).catch(()=>{});else navigator.clipboard?.writeText(txt).then(()=>toast('List copied. Paste it in a message'),()=>toast('Couldn\'t copy the list'))}

/* scanning straight into the box: one card after another, each one confirmed with a tap */
async function saleFound(hit,no,sig){pileWait=true;const ov=$('#scanner'),tray=ov?.querySelector('.pl-tray'),msg=$('#scMsg');let L=[];
  try{if(hit){const q=parseQuery(hit);L=await tcg(`number:"${q.num}" set.printedTotal:${q.tot}`);if(!L.length)L=await tcg(`number:"${q.num}" set.total:${q.tot}`)}else{L=(await cardsFor(no,sig,msg)).L}}catch(e){}
  if(!ov||!ov.isConnected||ov.hidden)return;if(!L.length){msg.textContent='Couldn\'t find that card. Try again';pileWait=false;return}
  let i=0;const show=()=>{const c=L[i],already=SB.items.filter(x=>x.id===c.id).length;
    tray.innerHTML=`<div class="pl-card"><img src="${esc(c.images.small)}" alt=""><div class="pl-tx"><b>${esc(c.name)}</b><small>${esc(c.set.name)}</small><span class="sb-trno">${esc(sbPad(c.number))}<small>/${esc(c.set.printedTotal)}</small></span>${already?`<small>${already} already in the box</small>`:''}</div></div>
      ${L.length>1?`<div class="pl-alt">${L.slice(0,12).map((x,k)=>`<button class="${k===i?'on':''}" data-k="${k}"><img src="${esc(x.images.small)}" alt=""></button>`).join('')}</div>`:''}
      <div class="pl-btns"><button class="ghost sb-skip">Skip</button><button class="cta sb-put">📦 Put in the box</button></div>`;
    tray.hidden=false;tray.classList.remove('rise');void tray.offsetWidth;tray.classList.add('rise');msg.textContent=L.length>1?'Is this the one? Tap the right picture if not':'Is this the one?'};
  show();tray.onclick=e=>{const k=e.target.closest('[data-k]');if(k){i=+k.dataset.k;show();return}
    if(e.target.closest('.sb-put')){const it=sbAdd(toEntry(L[i]),'scan');tray.hidden=true;msg.textContent=`In the box! Write slot ${it.slot} on it. Next card…`;const cnt=ov.querySelector('.pl-count');if(cnt){cnt.hidden=false;cnt.innerHTML=`📦 <b>${it.name} ${sbPad(it.number)}</b> is slot ${it.slot} · ${SB.items.length} in the box`;cnt.classList.remove('bump');void cnt.offsetWidth;cnt.classList.add('bump')}sfx?.('tap');pileWait=false;return}
    if(e.target.closest('.sb-skip')){tray.hidden=true;pileWait=false;msg.textContent='Next card!'}}}
if(typeof onScanHit==='function'){const _ohSB=onScanHit;onScanHit=async function(a){if(scanMode==='sale'){await saleFound(a.hit,a.no,a.sig);setTimeout(scanLoop,300);return}return _ohSB(a)}}
if(typeof openScanner==='function'){const _osSB=openScanner;openScanner=async function(){const r=_osSB();await wait(40);const ov=$('#scanner');if(ov&&scanMode==='sale'){const t=ov.querySelector('.sc-tip');if(t)t.textContent='Scan your spare cards one after another. Tap "Put in the box" for each.';const pt=ov.querySelector('.pl-toggle');if(pt)pt.hidden=true}return r}}
if(typeof closeScanner==='function'){const _csSB=closeScanner;closeScanner=async function(){const was=scanMode==='sale';const r=await _csSB();if(was){scanMode='add';if($('#sheet .sh-title')?.textContent==='For sale box')refreshSheet()}return r}}

/* doors: a Trainer tile, and a link from the trade helper */
if(typeof renderTrainer==='function'){const _rtSB=renderTrainer;renderTrainer=function(){_rtSB();const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-sale'))
  g.insertAdjacentHTML('afterbegin',`<button class="pcard pc-sale" data-fn="openSaleBox"><b>For sale box</b><span>${SB.items.length?SB.items.length+' spare'+(SB.items.length===1?'':'s')+' ready':'Scan your spares in'}</span></button>`)}}
