/* addplus.js: quicker ways to add cards.
   1 Say it to add it: tap the mic and say the Pokémon's name.
   2 Pile mode: the camera stays open and adds card after card, with a quick "is this right?" for each.
   Also lets other pages borrow the scanner (scanMode 'check' for the worth checker).
   Motion (MeFit): the mic ring pulses on the --L clock while listening, the pile tray rises on LIFT
   and each added card flies into the counter on Hand-off. Nothing fades. */

/* ================= 1 · Say it to add it ================= */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function bestSpoken(alts){for(const t of alts){const clean=t.replace(/[^a-z0-9 /]/gi,' ').trim();if(!clean)continue;
    const whole=suggestFor(clean,1)[0];if(whole&&normName(whole.name)===normName(clean))return whole.name;
    for(const w of clean.split(/\s+/).sort((a,b)=>b.length-a.length)){const p=suggestFor(w,1)[0];if(p&&w.length>=3)return p.name}
    if(whole)return whole.name}
  return null}
(function(){if(!SR)return;const form=$('#findForm');if(!form||form.querySelector('.mic'))return;
  form.insertAdjacentHTML('afterbegin','<button type="button" class="mic" aria-label="Say the Pokémon\'s name"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>');
  const mic=form.querySelector('.mic');let rec=null;
  mic.addEventListener('click',()=>{if(rec){rec.stop();return}
    try{rec=new SR()}catch(e){toast('Talking isn\'t available on this device');mic.remove();return}
    rec.lang='en-GB';rec.interimResults=false;rec.maxAlternatives=5;mic.classList.add('on');$('#search').placeholder='Listening… say a Pokémon';
    rec.onresult=e=>{const alts=[...e.results[0]].map(a=>a.transcript);const name=bestSpoken(alts);
      if(name){$('#search').value=name;if(typeof sfx==='function')sfx('tap');find(name)}else toast(`I heard "${alts[0]}". Try again, or type it`)};
    rec.onerror=e=>{toast(e.error==='not-allowed'||e.error==='service-not-allowed'?'Allow the microphone in your settings to talk to the Pokédex':e.error==='no-speech'?'I didn\'t hear anything. Tap the mic and say the name':'Couldn\'t hear that. Try again, or type it')};
    rec.onend=()=>{mic.classList.remove('on');$('#search').placeholder='025/198 or Pikachu';rec=null};
    try{rec.start()}catch(e){rec=null;mic.classList.remove('on')}})})();

/* ================= 2 · scanner modes and pile mode ================= */
let scanMode='add',scanCheckCb=null,pileOn=false,pileList=[],pileLb=0,pileLast={hit:'',t:0},pileWait=false;
const _osP=openScanner;openScanner=async function(){const first=!$('#scanner');await Promise.resolve();
  const p=_osP();const ov=$('#scanner');
  if(ov&&!ov.querySelector('.pl-toggle')){ov.insertAdjacentHTML('beforeend',`<button class="pl-toggle" aria-pressed="false"><i></i><span><b>Pile mode</b><small>Keep scanning card after card</small></span></button><div class="pl-tray" hidden></div><div class="pl-count" hidden></div>`);
    ov.querySelector('.pl-toggle').addEventListener('click',e=>{pileOn=!pileOn;e.currentTarget.setAttribute('aria-pressed',pileOn);toast(pileOn?'Pile mode on: scan one card after another':'Pile mode off')})}
  ov.querySelector('.pl-toggle').hidden=scanMode!=='add';ov.querySelector('.pl-toggle').setAttribute('aria-pressed',pileOn);
  if(scanMode==='add'&&pileOn&&!pileList.length)pileLb=lvOf(xpOf(albums()));
  return p};
scanLoop=async function(){const ov=$('#scanner');if(!ov||ov.hidden||!scanStream)return;if(pileWait){scanTimer=setTimeout(scanLoop,350);return}const v=ov.querySelector('video');
  try{const hit=await readCorner(v);
    if(hit&&!(hit===pileLast.hit&&Date.now()-pileLast.t<4000)){pileLast={hit,t:Date.now()};navigator.vibrate?.(30);
      if(scanMode==='check'){$('#scMsg').textContent=`Found ${hit}!`;await wait(300);const cb=scanCheckCb;scanMode='add';scanCheckCb=null;closeScanner();cb&&cb(hit);return}
      if(pileOn){pileFound(hit)}
      else{$('#scMsg').textContent=`Found ${hit}!`;await wait(300);closeScanner();$('#search').value=hit;find(hit);return}}}catch(e){}
  scanTimer=setTimeout(scanLoop,350)};
const _csP=closeScanner;closeScanner=async function(){const r=await _csP();if(scanMode==='check'){scanMode='add';scanCheckCb=null}pileWait=false;
  const tray=$('#scanner .pl-tray');if(tray)tray.hidden=true;if(pileList.length)pileSummary();return r};

async function pileFound(hit,pre){pileWait=true;const ov=$('#scanner'),tray=ov.querySelector('.pl-tray'),msg=$('#scMsg');msg.textContent=`Found ${hit}! Looking it up…`;
  let L=pre||[];if(!pre){const q=parseQuery(hit);try{L=await tcg(`number:"${q.num}" set.printedTotal:${q.tot}`);if(!L.length)L=await tcg(`number:"${q.num}" set.total:${q.tot}`)}catch(e){}}
  if(!ov.isConnected||ov.hidden)return;
  if(!L.length){msg.textContent=`Couldn't find ${hit}. Try again, or close and type it`;pileWait=false;return}
  let i=0;const show=()=>{const c=L[i],p=byNo(c.nationalPokedexNumbers[0]),dupe=(own[p?.no]||[]).some(x=>x.id===c.id);
    tray.innerHTML=`<div class="pl-card"><img src="${esc(c.images.small)}" alt=""><div class="pl-tx"><b>${esc(c.name)}</b><small>${esc(c.set.name)} · ${esc(c.number)}/${esc(c.set.printedTotal)}</small>
      <small>${dupe?'You have this card already. Adding it makes a spare':!has(p?.no)?'✨ A new Pokémon!':'Another '+esc(p?.name||'')+' card'}</small></div></div>
      ${L.length>1?`<div class="pl-alt">${L.map((x,k)=>`<button class="${k===i?'on':''}" data-k="${k}"><img src="${esc(x.images.small)}" alt="${esc(x.set.name)}"></button>`).join('')}</div>`:''}
      <div class="pl-btns"><button class="ghost pl-skip">Skip</button><button class="cta pl-add">${dupe?'Add another one':'Yes, add it!'}</button></div>`;
    tray.hidden=false;tray.classList.remove('rise');void tray.offsetWidth;tray.classList.add('rise')};
  show();msg.textContent=L.length>1?'Which one is it? Tap the right picture':'Is this your card?';
  tray.onclick=e=>{const k=e.target.closest('[data-k]');if(k){i=+k.dataset.k;show();return}
    if(e.target.closest('.pl-skip')){tray.hidden=true;pileWait=false;msg.textContent='Next card!';return}
    const a=e.target.closest('.pl-add');if(a&&!a.disabled){pileAdd(L[i]);tray.hidden=true;pileWait=false;msg.textContent='Added! Next card…'}}}
function pileAdd(c){const card=toEntry(c),p=byNo(card.no);if(!p)return;const cn=(own[p.no]||[]).filter(x=>x.id===card.id).length;if(cn)card.copy=cn;const isNew=!has(p.no);
  (own[p.no]=own[p.no]||[]).push(card);(card.also||[]).forEach(n=>{if(byNo(n)&&!(own[n]||[]).some(x=>x.id===card.id))(own[n]=own[n]||[]).push({...card,no:n,also:[]})});
  delete wish[p.no];card.wasNew=isNew;save();if(pack){pack.cards.push(card.id);save2();renderPackBar()}
  const xp=(isNew?100:20)+(card.tier==='r'?150:card.tier==='u'?400:0);pileList.push({card,p,isNew,xp});if(typeof sfx==='function')sfx(card.tier==='c'?'pop':'catch');
  const cnt=$('#scanner .pl-count');cnt.hidden=false;cnt.innerHTML=`<b>${pileList.length}</b> added · +${pileList.reduce((s,x)=>s+x.xp,0)} XP`;cnt.classList.remove('bump');void cnt.offsetWidth;cnt.classList.add('bump')}
function pileSummary(){const L=pileList.slice();pileList=[];const lb=pileLb||1;renderHome();renderGrid();
  const xp=L.reduce((s,x)=>s+x.xp,0),nw=L.filter(x=>x.isNew).length;
  openSheet('Pile added!',body=>{body.innerHTML=`<div class="dp-sum"><b>${L.length}</b><span>card${L.length===1?'':'s'} added</span><b>${nw}</b><span>new Pokémon</span><b>+${xp}</b><span>XP</span></div>
    ${cardThumbs(L.map(x=>({...x.card,no:x.p.no})))}`});
  setTimeout(()=>{if(typeof celebrateAfter==='function')celebrateAfter(lb,lvOf(xpOf(albums())));if(typeof treasureCheck==='function')L.forEach(x=>treasureCheck(x.card))},500)}
