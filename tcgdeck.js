/* tcgdeck.js: build a real 60-card deck from the cards he owns, check it follows the rules,
   draw a test opening hand, and learn to play the card game step by step.
   Motion (MeFit): the count ring fills on GLIDE, rule ticks stamp in on SNAP, hand cards deal out on
   arcs 3 frames apart, lesson slides wipe across behind masks. Nothing fades. */

const DECK_KEY='pokedex.decks.v1',CINFO_KEY='pokedex.cardinfo.v1';
let DECKS=[];try{DECKS=JSON.parse(localStorage.getItem(DECK_KEY)||'[]')}catch(e){}
const saveDecks=()=>{try{localStorage.setItem(DECK_KEY,JSON.stringify(DECKS))}catch(e){}};
let CINFO={};try{CINFO=JSON.parse(localStorage.getItem(CINFO_KEY)||'{}')}catch(e){}
const ENERGY=['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal'];
const EN_IC={Grass:'🌿',Fire:'🔥',Water:'💧',Lightning:'⚡',Psychic:'🔮',Fighting:'🥊',Darkness:'🌑',Metal:'⚙️',Colorless:'⭐',Fairy:'✨',Dragon:'🐉'};
// what kind of Pokémon card is it (Basic, Stage 1, Stage 2) and what does it need?
async function cardInfo(ids){ids=[...new Set(ids)].filter(id=>id&&!/^manual-/.test(id)&&!CINFO[id]);
  for(let i=0;i<ids.length;i+=20){const part=ids.slice(i,i+20),j=await tcgTry(`${TCG}?q=${encodeURIComponent(part.map(id=>`id:"${id}"`).join(' OR '))}&pageSize=50&select=id,name,subtypes,hp,types,evolvesFrom,attacks`,3);if(!j)break;
    (j.data||[]).forEach(c=>CINFO[c.id]={n:c.name,s:(c.subtypes||[]).filter(s=>/Basic|Stage|MEGA|VMAX|VSTAR|BREAK|Restored|Level-Up/i.test(s))[0]||'Basic',hp:+c.hp||0,t:(c.types||[])[0]||'Colorless',
      from:c.evolvesFrom||'',cost:[...new Set((c.attacks||[]).flatMap(a=>a.cost||[]).filter(x=>x!=='Colorless'))]})}
  try{localStorage.setItem(CINFO_KEY,JSON.stringify(CINFO))}catch(e){}}
const infoOf=c=>CINFO[c.id]||{n:c.name,s:'Basic',hp:0,t:'Colorless',from:'',cost:[]};
const isBasic=c=>/^Basic/i.test(infoOf(c).s);

/* ---------- a deck: {id,name,mon:{cardId:n},tr:[{id,name,img,sub,n}],en:{Fire:n}} ---------- */
const newDeck=name=>({id:'d'+Date.now(),name:name||'My deck',mon:{},tr:[],en:{}});
const monCard=id=>{for(const n in own){const c=own[n].find(x=>x.id===id);if(c)return {...c,no:+n}}return null};
function deckCount(d){const m=Object.entries(d.mon).reduce((s,[id,v])=>s+(monCard(id)?v:0),0),t=d.tr.reduce((s,x)=>s+x.n,0),e=Object.values(d.en).reduce((s,v)=>s+v,0);return {m,t,e,all:m+t+e}}
function deckRules(d){const k=deckCount(d),R=[];const mons=Object.keys(d.mon).map(monCard).filter(Boolean);
  R.push({ok:k.all===60,t:k.all===60?'Exactly 60 cards':k.all<60?`Add ${60-k.all} more card${60-k.all===1?'':'s'} (a deck has 60)`:`Take out ${k.all-60} card${k.all-60===1?'':'s'} (a deck has 60)`});
  R.push({ok:mons.some(isBasic),t:mons.some(isBasic)?'Has Basic Pokémon to start with':'Needs at least one Basic Pokémon'});
  const names={};mons.forEach(c=>names[infoOf(c).n]=(names[infoOf(c).n]||0)+d.mon[c.id]);d.tr.forEach(x=>names[x.name]=(names[x.name]||0)+x.n);
  const over=Object.entries(names).filter(([,n])=>n>4);R.push({ok:!over.length,t:over.length?`Only 4 of a card with the same name: ${over.map(o=>esc(o[0])).join(', ')}`:'No more than 4 of any card'});
  // tips (not rules)
  const T2=[];const have=new Set(mons.map(c=>infoOf(c).n));
  mons.filter(c=>infoOf(c).from&&!have.has(infoOf(c).from)).forEach(c=>T2.push(`${esc(infoOf(c).n)} evolves from ${esc(infoOf(c).from)}. Add a ${esc(infoOf(c).from)} so you can evolve it.`));
  const need=[...new Set(mons.flatMap(c=>infoOf(c).cost))].filter(t=>ENERGY.includes(t)&&!d.en[t]);need.forEach(t=>T2.push(`Your attacks need ${EN_IC[t]} ${t} Energy. Add some!`));
  if(k.all>=40){if(k.e<8)T2.push('Most decks have about 10 to 14 Energy cards.');if(k.m<8)T2.push('Most decks have about 12 to 20 Pokémon.')}
  if(mons.filter(isBasic).reduce((s,c)=>s+d.mon[c.id],0)<6&&k.m)T2.push('Have at least 6 Basic Pokémon so you always have one to start with.');
  return {R,T:T2,ok:R.every(r=>r.ok)}}

/* ---------- pages ---------- */
function openDecks(){openSheet('Deck builder',async body=>{
  body.innerHTML=`<div class="dk-hero"><span aria-hidden="true">🃏</span><div><b>Build a deck to play with</b><small>Use the cards you really have</small></div></div>
    <button class="vr-door" data-fn="openLearn"><span class="vr-di">🎓</span><span><b>Learn to play</b><small>${prof.learnXP?'You passed! Read it again any time':'8 quick steps, then a quiz for +50 XP'}</small></span><span class="chev">›</span></button>
    <button class="vr-door" data-fn="openCardGame"><span class="vr-di">🎮</span><span><b>Play a practice game</b><small>With a coach who explains every step</small></span><span class="chev">›</span></button>
    <div class="sec">My decks</div><div class="dk-list">${DECKS.map((d,i)=>{const k=deckCount(d),ok=k.all===60;return `<button class="dk-row" data-d="${i}"><span class="dk-ring" style="--p:${Math.min(1,k.all/60)}"><b>${k.all}</b></span><span class="dk-tx"><b>${esc(d.name)}</b><small>${k.m} Pokémon · ${k.t} Trainers · ${k.e} Energy</small></span><span class="dk-st ${ok?'ok':''}">${ok?'Ready!':'Building'}</span></button>`}).join('')||'<p class="hint">No decks yet.</p>'}</div>
    <div class="dk-new"><button class="cta" id="dkAuto">✨ Make me a deck</button><button class="ghost" id="dkBlank">Start an empty deck</button></div>
    <p class="hint">"Make me a deck" picks your strongest type, adds your Pokémon and their evolutions, plus Energy and the Trainer cards most decks use.</p>`;
  body.querySelector('.dk-list').addEventListener('click',e=>{const r=e.target.closest('[data-d]');if(r)openDeck(+r.dataset.d)});
  body.querySelector('#dkBlank').onclick=()=>{DECKS.push(newDeck('Deck '+(DECKS.length+1)));saveDecks();openDeck(DECKS.length-1)};
  body.querySelector('#dkAuto').onclick=async e=>{e.currentTarget.textContent='Building your deck…';await autoDeck();openDeck(DECKS.length-1)}})}
// Trainer cards most beginner decks use (names only: he adds the real ones he has)
const STAPLES=[["Professor's Research",'Supporter',4],['Nest Ball','Item',4],['Ultra Ball','Item',3],["Boss's Orders",'Supporter',2],['Switch','Item',2],['Rare Candy','Item',2],['Potion','Item',2],['Energy Retrieval','Item',2],['Poké Ball','Item',2],['Iono','Supporter',2]];
async function autoDeck(){const all=allCards();await cardInfo(all.map(c=>c.id));
  const byT={};all.forEach(c=>{const t=infoOf(c).t;if(t&&t!=='Colorless'&&ENERGY.includes(t))byT[t]=(byT[t]||0)+1+(infoOf(c).hp/100)});
  const top=Object.entries(byT).sort((a,b)=>b[1]-a[1]).map(x=>x[0]),t1=top[0]||'Fire',t2=top[1];
  const d=newDeck(`My ${t1} deck`);const pick=all.filter(c=>[t1,t2,'Colorless'].includes(infoOf(c).t)).sort((a,b)=>infoOf(b).hp-infoOf(a).hp);
  const names=new Set();let m=0;pick.forEach(c=>{if(m>=18)return;const nm=infoOf(c).n;if([...names].filter(n=>n===nm).length)return;d.mon[c.id]=1;names.add(nm);m++});
  // pull in what they evolve from, if he has it
  Object.keys(d.mon).map(monCard).forEach(c=>{const f=infoOf(c).from;if(f&&!names.has(f)){const b=all.find(x=>infoOf(x).n===f);if(b){d.mon[b.id]=1;names.add(f);m++}}});
  let tr=0;STAPLES.forEach(([n,s,k])=>{if(tr+k<=60-m-12){d.tr.push({id:'s:'+n,name:n,img:'',sub:s,n:k});tr+=k}});
  const e=60-m-tr;if(t2&&pick.some(c=>infoOf(c).t===t2)){d.en[t1]=Math.ceil(e*.65);d.en[t2]=e-d.en[t1]}else d.en[t1]=e;
  DECKS.push(d);saveDecks()}

function openDeck(i){const d=DECKS[i];if(!d)return;openSheet(d.name,async body=>{
  const draw=()=>{const k=deckCount(d),{R,T:tips,ok}=deckRules(d),mons=Object.keys(d.mon).map(monCard).filter(Boolean);
    body.innerHTML=`<div class="dk-top"><span class="dk-ring big" style="--p:${Math.min(1,k.all/60)}"><b>${k.all}</b><small>of 60</small></span><div class="dk-rules">${R.map(r=>`<div class="dk-rule ${r.ok?'ok':''}"><i>${r.ok?'✓':'!'}</i>${r.t}</div>`).join('')}</div></div>
      ${ok?'<div class="dk-ready">🎉 This deck is ready to play!</div>':''}${tips.length?`<div class="dk-tips">${tips.slice(0,3).map(t=>`<p>💡 ${t}</p>`).join('')}</div>`:''}
      <div class="dk-acts"><button class="ghost" id="dkHand">🖐️ Test hand</button><button class="ghost" id="dkName">✏️ Rename</button><button class="ghost" id="dkDel">🗑️ Delete</button></div><div id="dkHandOut"></div>
      <div class="sec">Pokémon · ${k.m} <button class="sec-link" id="dkAddMon">+ Add</button></div>
      <div class="dk-cards">${mons.sort((a,b)=>(isBasic(b)-isBasic(a))||infoOf(a).n.localeCompare(infoOf(b).n)).map(c=>`<div class="dk-c"><span class="dk-th">${cardImg(c)}</span><span class="dk-ct"><b>${esc(infoOf(c).n)}</b><small>${esc(infoOf(c).s)}${infoOf(c).hp?' · '+infoOf(c).hp+' HP':''}</small></span><span class="dk-step"><button data-m="${esc(c.id)}" data-v="-1">−</button><b>${d.mon[c.id]}</b><button data-m="${esc(c.id)}" data-v="1">+</button></span></div>`).join('')||'<p class="hint">Add Pokémon from your collection.</p>'}</div>
      <div class="sec">Trainers · ${k.t} <button class="sec-link" id="dkAddTr">+ Add</button></div>
      <div class="dk-cards">${d.tr.map((x,j)=>`<div class="dk-c"><span class="dk-th tr">${x.img?`<img src="${esc(x.img)}" alt="">`:'🎒'}</span><span class="dk-ct"><b>${esc(x.name)}</b><small>${esc(x.sub||'Trainer')}</small></span><span class="dk-step"><button data-t="${j}" data-v="-1">−</button><b>${x.n}</b><button data-t="${j}" data-v="1">+</button></span></div>`).join('')||'<p class="hint">Trainer cards help you draw, search and heal.</p>'}</div>
      <div class="sec">Energy · ${k.e}</div><div class="dk-en">${ENERGY.map(t=>`<div class="dk-e ${d.en[t]?'on':''}"><span>${EN_IC[t]}</span><small>${t}</small><span class="dk-step"><button data-e="${t}" data-v="-1">−</button><b>${d.en[t]||0}</b><button data-e="${t}" data-v="1">+</button></span></div>`).join('')}</div>`;
    animateRings?.(body)};
  body.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const v=+b.dataset.v;
    if(b.dataset.m){d.mon[b.dataset.m]=Math.max(0,Math.min(4,(d.mon[b.dataset.m]||0)+v));if(!d.mon[b.dataset.m])delete d.mon[b.dataset.m]}
    else if(b.dataset.t){const x=d.tr[+b.dataset.t];x.n=Math.max(0,Math.min(4,x.n+v));if(!x.n)d.tr.splice(+b.dataset.t,1)}
    else if(b.dataset.e){d.en[b.dataset.e]=Math.max(0,(d.en[b.dataset.e]||0)+v);if(!d.en[b.dataset.e])delete d.en[b.dataset.e]}
    else if(b.id==='dkAddMon'){pickMon(d,i);return}else if(b.id==='dkAddTr'){pickTrainer(d,i);return}
    else if(b.id==='dkHand'){testHand(d,body.querySelector('#dkHandOut'));return}
    else if(b.id==='dkName'){const n=prompt('Name your deck',d.name);if(n&&n.trim()){d.name=n.trim().slice(0,30);$('#sheet .sh-title').textContent=d.name}}
    else if(b.id==='dkDel'){if(confirm(`Delete ${d.name}? Your cards stay in your Pokédex.`)){DECKS.splice(i,1);saveDecks();closeSheet();return}}
    else return;
    saveDecks();const y=$('#sheet').scrollTop;draw();$('#sheet').scrollTop=y;sfx?.('tap')});
  draw();await cardInfo(Object.keys(d.mon));if(body.isConnected)draw()})}
function pickMon(d,i){openSheet('Add Pokémon',async body=>{body.innerHTML='<p class="hint vt-load">Getting your cards ready…</p>';const all=allCards();await cardInfo(all.map(c=>c.id));if(!body.isConnected)return;
  let tf='';const draw=()=>{const L=all.filter(c=>!tf||infoOf(c).t===tf),types=[...new Set(all.map(c=>infoOf(c).t))];
    body.innerHTML=`<p class="sub">Tap cards to put them in your deck. Tap again to add another copy (up to 4).</p><div class="dk-tf"><button data-tf="" aria-pressed="${!tf}">All</button>${types.map(t=>`<button data-tf="${t}" aria-pressed="${tf===t}">${EN_IC[t]||''} ${t}</button>`).join('')}</div>
      <div class="cgrid">${L.map(c=>`<button class="cthumb dk-pick ${d.mon[c.id]?'in':''}" data-id="${esc(c.id)}">${cardImg(c)}<span>${esc(c.name)} · ${esc(infoOf(c).s)}</span>${d.mon[c.id]?`<em class="dk-n">×${d.mon[c.id]}</em>`:''}</button>`).join('')}</div>`};
  body.addEventListener('click',e=>{const f=e.target.closest('[data-tf]');if(f){tf=f.dataset.tf;draw();return}const b=e.target.closest('.dk-pick');if(!b)return;const id=b.dataset.id;
    d.mon[id]=((d.mon[id]||0)%4)+1;saveDecks();sfx?.('tap');const y=$('#sheet').scrollTop;draw();$('#sheet').scrollTop=y});draw()})}
function pickTrainer(d,i){openSheet('Add Trainer cards',body=>{
  body.innerHTML=`<p class="sub">Search for Trainer cards you have, like Potion or Nest Ball.</p><form class="vt-q" id="tcF"><input class="search" id="tcQ" placeholder="Trainer card name" autocomplete="off" enterkeyhint="search"><button class="go">Find</button></form><div id="tcR"></div>
    <div class="sec">Ones most decks use</div><div class="dk-staples">${STAPLES.map(([n,s])=>`<button class="ghost" data-sn="${esc(n)}" data-ss="${s}">${esc(n)}</button>`).join('')}</div>`;
  const add=(x)=>{const h=d.tr.find(t=>t.name===x.name);if(h)h.n=Math.min(4,h.n+1);else d.tr.push({...x,n:1});saveDecks();toast(`${x.name} added`);sfx?.('tap')};
  body.addEventListener('click',e=>{const s=e.target.closest('[data-sn]');if(s){add({id:'s:'+s.dataset.sn,name:s.dataset.sn,img:'',sub:s.dataset.ss});return}
    const r=e.target.closest('[data-tc]');if(r){const x=JSON.parse(r.dataset.tc);add(x)}});
  body.querySelector('#tcF').onsubmit=async e=>{e.preventDefault();const q=body.querySelector('#tcQ').value.trim().replace(/["*:]/g,''),out=body.querySelector('#tcR');if(q.length<2)return;
    out.innerHTML='<div class="loading"><span class="ball"></span></div>';const j=await tcgTry(`${TCG}?q=${encodeURIComponent(`supertype:trainer name:"${q}*"`)}&orderBy=-set.releaseDate&pageSize=24&select=id,name,subtypes,images,set`,3);
    const seen=new Set(),L=(j?.data||[]).filter(c=>!seen.has(c.name)&&seen.add(c.name));
    out.innerHTML=!j?'<p class="hint">Couldn\'t search right now.</p>':!L.length?'<p class="hint">No Trainer cards with that name.</p>':`<div class="cgrid">${L.map(c=>`<button class="cthumb" data-tc='${esc(JSON.stringify({id:c.id,name:c.name,img:c.images?.small||'',sub:(c.subtypes||[])[0]||'Trainer'}))}'><img src="${esc(c.images?.small||'')}" alt="" loading="lazy"><span>${esc(c.name)}</span></button>`).join('')}</div>`}})}
function testHand(d,out){const pile=[];Object.entries(d.mon).forEach(([id,n])=>{const c=monCard(id);if(c)for(let k=0;k<n;k++)pile.push({k:'m',c})});
  d.tr.forEach(x=>{for(let k=0;k<x.n;k++)pile.push({k:'t',x})});Object.entries(d.en).forEach(([t,n])=>{for(let k=0;k<n;k++)pile.push({k:'e',t})});
  if(pile.length<7){out.innerHTML='<p class="hint">Add more cards first.</p>';return}
  for(let k=pile.length-1;k>0;k--){const r=Math.floor(Math.random()*(k+1));[pile[k],pile[r]]=[pile[r],pile[k]]}
  const H=pile.slice(0,7),basic=H.some(h=>h.k==='m'&&isBasic(h.c));
  out.innerHTML=`<div class="dk-hand">${H.map((h,j)=>`<span class="dk-hc" style="--j:${j};--r:${(j-3)*6}deg">${h.k==='m'?cardImg(h.c):h.k==='t'?(h.x.img?`<img src="${esc(h.x.img)}" alt="">`:`<em>🎒<small>${esc(h.x.name)}</small></em>`):`<em>${EN_IC[h.t]}<small>${h.t} Energy</small></em>`}</span>`).join('')}</div>
    <p class="dk-verdict ${basic?'ok':''}">${basic?'✓ You have a Basic Pokémon to start with. Good hand!':'✗ No Basic Pokémon! In a real game you\'d show your hand, shuffle it back and draw again (a "mulligan").'}</p>`}

/* ---------- learn to play ---------- */
const LESSONS=[['🏆','How to win','Be the first to do one of these:<ul><li>Take all <b>6 Prize cards</b>. You take one each time you Knock Out a Pokémon.</li><li>Knock Out your opponent\'s last Pokémon in play.</li><li>Your opponent can\'t draw a card at the start of their turn.</li></ul>'],
 ['🧰','Get ready','<ul><li>Shuffle your 60 cards and draw <b>7</b>.</li><li>Put one <b>Basic Pokémon</b> face down as your <b>Active</b> Pokémon, and up to 5 more on your <b>Bench</b>.</li><li>Put the top <b>6 cards</b> to one side face down. These are your Prize cards.</li><li>No Basic Pokémon? Show your hand, shuffle it back and draw 7 again.</li></ul>'],
 ['🔄','Your turn, part 1','First, <b>draw a card</b>. Then do any of these, in any order:<ul><li>Put Basic Pokémon on your Bench.</li><li><b>Evolve</b> a Pokémon by putting its next stage on top (not on the turn it arrives, and not on your very first turn).</li><li>Attach <b>one Energy</b> card to one of your Pokémon. Only one per turn!</li></ul>'],
 ['🎒','Your turn, part 2','<ul><li>Play <b>Item</b> cards: as many as you like.</li><li>Play <b>one Supporter</b> card a turn.</li><li><b>Retreat</b> your Active Pokémon once a turn: discard Energy equal to its retreat cost, then swap it with a Bench Pokémon.</li><li>Use Pokémon <b>Abilities</b>.</li></ul>'],
 ['⚔️','Attack!','Your Active Pokémon needs the Energy shown next to the attack. Attacking <b>ends your turn</b>.<p>The player who goes first can\'t attack or play a Supporter on their very first turn.</p>'],
 ['💥','Damage and Knock Outs','Put damage counters on the Pokémon. <b>Weakness</b> doubles the damage. <b>Resistance</b> takes 30 off. When damage reaches its HP, it\'s <b>Knocked Out</b>: the attacker takes a Prize card. Pokémon <b>ex</b> give 2 Prize cards, and <b>Mega Pokémon ex</b> give 3!'],
 ['😵','Special Conditions','Attacks can make a Pokémon <b>Asleep</b>, <b>Confused</b>, <b>Paralyzed</b>, <b>Poisoned</b> or <b>Burned</b>. Turn the card sideways or upside down, or put a marker on it. Moving it to the Bench cures them all!'],
 ['📦','Deck rules','<ul><li>Exactly <b>60 cards</b>.</li><li>No more than <b>4</b> cards with the same name (Basic Energy doesn\'t count).</li><li>At least one Basic Pokémon.</li></ul>Use the Deck builder to check yours!']];
const QUIZ=[['How many Energy cards can you attach each turn?',['One','Two','As many as you like'],0],['How many Prize cards do you put aside?',['4','6','10'],1],['What happens after you attack?',['You draw a card','Your turn ends','You attack again'],1],['What does Weakness do to damage?',['Doubles it','Takes 30 off','Nothing'],0]];
function openLearn(){let s=0;openSheet('Learn to play',body=>{const draw=()=>{if(s<LESSONS.length){const [ic,h,tx]=LESSONS[s];
      body.innerHTML=`<div class="ln-dots">${LESSONS.map((_,k)=>`<i class="${k<=s?'on':''}"></i>`).join('')}</div><div class="ln-card"><span class="ln-ic">${ic}</span><div class="mask"><span class="ln-h">${s+1}. ${h}</span></div><div class="ln-tx">${tx}</div></div>
        <div class="ln-nav"><button class="ghost" id="lnB" ${s?'':'disabled'}>‹ Back</button><button class="cta" id="lnN">${s===LESSONS.length-1?'Take the quiz!':'Next ›'}</button></div>`}
    else{const q=s-LESSONS.length;if(q>=QUIZ.length){const first=!prof.learnXP;if(first){prof.learnXP=50;save2();renderHome()}
        body.innerHTML=`<div class="ln-card done"><span class="ln-ic">🎓</span><div class="mask"><span class="ln-h">You know how to play!</span></div><p class="ln-tx">${first?'+50 XP. ':''}Now build a deck and challenge a friend or a grown-up.</p></div><button class="cta" id="lnDeck">Go to my decks</button>`;
        body.querySelector('#lnDeck').onclick=()=>closeSheet();sfx?.('level');return}
      const [qq,opts,ans]=QUIZ[q];body.innerHTML=`<div class="qz-top"><span>Quiz</span><b>${q+1} of ${QUIZ.length}</b></div><span class="qz-q">${qq}</span><div class="qz-opts ln-opts">${opts.map((o,k)=>`<button class="qz-opt" data-k="${k}">${o}</button>`).join('')}</div>`;
      body.querySelector('.ln-opts').onclick=async e=>{const b=e.target.closest('[data-k]');if(!b)return;const ok=+b.dataset.k===ans;b.classList.add(ok?'right':'wrong');
        if(!ok){body.querySelector(`[data-k="${ans}"]`).classList.add('right')}body.querySelectorAll('.qz-opt').forEach(x=>x.disabled=true);await wait(1100);s++;draw()}}
    riseIn(body);body.querySelector('#lnN')?.addEventListener('click',()=>{s++;draw()});body.querySelector('#lnB')?.addEventListener('click',()=>{s--;draw()})};draw()})}
const _xpL=xpOf;xpOf=function(A){return _xpL(A)+(prof.learnXP||0)};
