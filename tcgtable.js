'use strict';
/* tcgtable.js: the Table helper. Two people play with REAL cards, the phone lies flat between them and does the fiddly part:
   damage, Prize cards, conditions, the coin, whose turn it is, and what may be done this turn.
   Each player has a half, the far one upside down so it faces them. Tap a Pokémon's spot, then − or +.
   End turn does the checkup in the rulebook's order: Poisoned 10, Burned 20 and a coin, Asleep and a coin, Paralyzed wears off.
   It doesn't know the cards, so it never says whether a move is allowed, only what the turn allows.
   Kept on this device only (KH_KEY). BATTERY: nothing loops. Names start kh or KH. Loads after tcgplay.js (KG_ words, kgCost colours). */
const KH_KEY='pokedex.realtable.v1';
const khNew=n=>({n,me:0,turn:1,did:{},p:[0,1].map(()=>({d:[0,0,0,0,0,0],prz:6,z:'',k:0,b:0}))});
let KH=null;try{KH=JSON.parse(localStorage.getItem(KH_KEY)||'null')}catch(e){}
const khKeep=()=>{try{localStorage.setItem(KH_KEY,JSON.stringify(KH))}catch(e){}};
let KHO=null; // the helper on screen: {ov,sel:[0,0],msg:['',''],busy}
const KH_DO=[['draw','Draw a card'],['en','One Energy'],['sup','One Supporter'],['run','One retreat']];
function openTable(){openSheet('Table helper',body=>{body.innerHTML=`<p class="sub">Use your real cards. Lay the phone flat between you, and it keeps count.</p>
  ${KH?`<button class="kg-res" id="khRes"><b>Carry on</b><span>${esc(KH.n[0])} against ${esc(KH.n[1])}, turn ${KH.turn}</span></button>`:''}
  <label class="fl">Who are you playing?<input id="khOpp" maxlength="12" autocomplete="off" placeholder="Type their name" value="${esc(KS.opp)}"></label>
  <h3 class="tp-h">Get the table ready</h3><ol class="kg-need"><li><b>Shuffle</b> your 60 cards and draw 7.</li><li><b>Pick a Basic Pokémon</b> and put it face down in front of you. That is your Active Pokémon. Up to 5 more Basics go behind it, on your Bench.</li><li><b>No Basic Pokémon?</b> Show your hand, shuffle it back and draw 7 again. The other player can draw an extra card.</li><li><b>Put 6 Prize cards</b> to one side, face down, from the top of your deck.</li><li><b>Turn your Pokémon over.</b> You’re ready!</li></ol>
  <button class="cta" id="khGo">Flip a coin and start</button>`;
  body.querySelector('#khOpp').addEventListener('input',e=>{KS.opp=e.target.value.slice(0,12);kgKeep()});
  body.querySelector('#khGo').onclick=()=>{document.activeElement?.blur?.();KH=khNew([kgMe(),KS.opp.trim()||'Player 2']);KH.me=Math.random()<.5?0:1;khKeep();khOpen(true)};if(KH)body.querySelector('#khRes').onclick=()=>khOpen()})}
async function khOpen(fresh){if(KHO)return;const ov=document.createElement('div');ov.className='kg kh';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Table helper');ov.setAttribute('data-noswipe','');
  ov.innerHTML='<section class="kh-h o"></section><div class="kh-mid"><button class="kh-x" data-h="x" aria-label="Stop">×</button><button class="kh-flip" data-h="coin">Flip a coin</button><span class="kh-t"></span></div><section class="kh-h m"></section>';document.body.append(ov);KHO={ov,sel:[0,0],msg:['',''],busy:false};
  if(!RM)ov.animate([{clipPath:'inset(50% 0)'},{clipPath:'inset(0 0)'}],{duration:480,easing:'cubic-bezier(.2,0,0,1)'});ov.addEventListener('click',khTap);navigator.wakeLock?.request('screen').then(l=>{if(KHO)KHO.lock=l;else l.release()}).catch(()=>{});
  khDraw();if(fresh){KHO.busy=true;await khCoin(KH.me===0);if(!KHO)return;KHO.busy=false;khSay(KH.me,'You go first! No attack and no Supporter on this turn.');khSay(1-KH.me,`${esc(KH.n[KH.me])} goes first.`)}}
const khSay=(p,h)=>{if(!KHO)return;KHO.msg[p]=h;khDraw()};
function khDraw(){const o=KHO;if(!o)return;[0,1].forEach(p=>{const P=KH.p[p],s=o.sel[p],mine=KH.me===p,first=KH.turn===1&&mine,own=Math.ceil(KH.turn/2),el=o.ov.querySelector(p?'.kh-h.o':'.kh-h.m'),bad=[P.z,P.k&&'k',P.b&&'b'].filter(Boolean);
    const rule=o.msg[p]||(mine?(own<2?'Your first turn: nobody can evolve yet.':'Your turn. Attack last: it ends your turn.'):`${esc(KH.n[KH.me])}’s turn`);el.classList.toggle('rest',!mine);
    el.innerHTML=`<div class="kh-say">${rule}</div>
     <div class="kh-row">${P.d.map((d,i)=>`<button class="kh-m ${i?'':'a'} ${s===i?'on':''}" data-h="sel ${p} ${i}" aria-label="${i?`Bench ${i}`:'Active'}, ${d} damage"><small>${i?`Bench ${i}`:'Active'}</small><b>${d}</b></button>`).join('')}</div>
     <div class="kh-ctl"><button data-h="add ${p} -10" ${P.d[s]?'':'disabled'} aria-label="Take 10 damage off">−10</button><button data-h="add ${p} 10">+10</button><button data-h="add ${p} 50">+50</button><button class="ko" data-h="ko ${p}">Knocked Out</button>${s?`<button class="sw" data-h="swap ${p}">Make Active</button>`:''}</div>
     ${s?'':`<div class="kh-bad">${['z','p','c','k','b'].map(k=>`<button data-h="bad ${p} ${k}" aria-pressed="${bad.includes(k)}" class="${k}">${kgBadIs[k]}</button>`).join('')}</div>`}
     <div class="kh-foot"><span class="kh-prz" aria-label="${P.prz} Prize cards left">${'<i></i>'.repeat(P.prz)}<b>${P.prz} left</b></span><button data-h="prz ${p}" ${P.prz?'':'disabled'}>Take a Prize</button></div>
     ${mine?`<div class="kh-do">${KH_DO.map(([k,t])=>{const no=k==='sup'&&first;return `<button data-h="did ${k}" aria-pressed="${!!KH.did[k]}" ${no?'disabled':''}>${no?'No Supporter yet':t}</button>`}).join('')}</div><button class="kh-end" data-h="end">${first?'End turn':'I’ve attacked, or I’m done'}</button>`:''}`});
  o.ov.querySelector('.kh-t').textContent=`Turn ${KH.turn}`}
async function khCoin(h){const o=KHO,c=document.createElement('div');c.className='kg-coin';c.innerHTML='<span><i class="h"></i><i class="t"></i></span>';c.style.top='50%';o.ov.append(c);const s=c.firstChild,turn=(h?0:180)+1440;sfx?.('ball');
  await play(1050,t=>{const u=t/1050,q=GLIDE(u)*.35+u*.65;c.style.transform=`translate(-50%,-50%) scale(${lerp(.4,1,clamp01(u*5))+Math.sin(Math.PI*u)*.9})`;s.style.transform=`rotateX(${turn*q}deg)`});s.style.transform=`rotateX(${turn}deg)`;sfx?.(h?'bingo':'tap');buzz(20);if(KHO!==o)return h;o.ov.querySelector('.kh-flip').textContent=h?'Heads!':'Tails!';await nmReal(900);c.remove();return h}
async function khTap(e){const o=KHO,b=e.target.closest('[data-h]');if(!b||!o)return;const [k,a,v]=b.dataset.h.split(' '),p=+a,P=KH.p[p];if(k==='x'){if(!o.sure){o.sure=setTimeout(()=>{o.sure=0;b.textContent='×';b.classList.remove('sure')},3000);b.textContent='Stop?';b.classList.add('sure');return}clearTimeout(o.sure);o.lock?.release?.().catch?.(()=>{});KHO=null;if(!RM)await o.ov.animate([{clipPath:'inset(0 0)'},{clipPath:'inset(50% 0)'}],{duration:260,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'}).finished.catch(()=>{});o.ov.remove();if($('#sheet .sh-title')?.textContent==='Table helper')refreshSheet();return}
  if(o.busy)return;sfx?.('tap');o.msg=['',''];
  if(k==='coin'){o.busy=true;const h=await khCoin(Math.random()<.5);o.busy=false;if(KHO===o){khSay(0,h?'<b>Heads!</b>':'<b>Tails!</b>');khSay(1,h?'<b>Heads!</b>':'<b>Tails!</b>')}return}
  if(k==='sel')o.sel[p]=+v;if(k==='add'){P.d[o.sel[p]]=Math.max(0,Math.min(990,P.d[o.sel[p]]+ +v))}
  if(k==='swap'){const s=o.sel[p];[P.d[0],P.d[s]]=[P.d[s],P.d[0]];P.z='';P.k=P.b=0;o.sel[p]=0;o.msg[p]='Swapped. Conditions are cured on the Bench.'}
  if(k==='bad'){if('zpc'.includes(v))P.z=P.z===v?'':v;else P[v]=P[v]?0:1;if(P.z===v||P[v])o.msg[p]=kgBadTip[v]}
  if(k==='ko'){P.d[o.sel[p]]=0;if(!o.sel[p]){P.z='';P.k=P.b=0;o.msg[p]='Discard it and everything attached. Now send out one from your Bench: tap its spot, then Make Active.'}else o.msg[p]='Discard it and everything attached.';o.msg[1-p]='Take a Prize card! For a Pokémon ex or V take 2, for a Mega Evolution ex take 3.';o.sel[p]=0}
  if(k==='prz'){P.prz--;if(!P.prz){o.msg[p]='<b>That was the last one. You win!</b>';o.msg[1-p]=`${esc(KH.n[p])} wins. Good game!`;sfx?.('level');fxPop(o.ov,innerWidth/2,innerHeight*(p?.25:.75),['#ffe27a','#ffffff','#ff6470','#7fa8ff'],100,1.2)}else o.msg[p]=`Put it in your hand. ${P.prz} to go!`}
  if(k==='did')KH.did[a]=KH.did[a]?0:1;
  if(k==='end'){o.busy=true;o.ov.classList.add('wait');const G=KH,notes=[[],[]],both=[G.me,1-G.me];
    for(const q of both)if(G.p[q].k){G.p[q].d[0]+=10;notes[q].push('Poison: 10 damage.')}
    for(const q of both)if(G.p[q].b){G.p[q].d[0]+=20;khSay(q,'Burn: 20 damage. Heads puts it out.');const h=await khCoin(Math.random()<.5);if(KHO!==o)return;if(h)G.p[q].b=0;notes[q].push(h?'Burn: 20 damage, then the fire went out.':'Burn: 20 damage.')}
    for(const q of both)if(G.p[q].z==='z'){khSay(q,'Asleep. Heads wakes it up.');const h=await khCoin(Math.random()<.5);if(KHO!==o)return;if(h)G.p[q].z='';notes[q].push(h?'It woke up!':'Still Asleep.')}
    if(G.p[G.me].z==='p'){G.p[G.me].z='';notes[G.me].push('No longer Paralyzed.')}
    G.me=1-G.me;G.turn++;G.did={};o.sel=[0,0];o.msg=notes.map((n,q)=>n.length?n.join(' ')+(q===G.me?' Your turn: draw a card.':''):'');o.busy=false;o.ov.classList.remove('wait')}
  khKeep();khDraw();if(k==='coin'||k==='end')o.ov.querySelector('.kh-flip').textContent='Flip a coin'}
