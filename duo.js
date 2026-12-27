'use strict';
/* duo.js: what two connected friends can do together. The link itself is livelink.js; swaps and the team page are together.js.
   Friend's page (openDuo) → Swaps with a £ check · Team · Face-off · Finish a set · Card battle · Guess the card ·
     Challenge for two · Send a pack. News of what a friend has added sits at the top.
   VALUES: £ shows when this device shows prices (showGBP). A friend's cards use the same price list as his own (gOf); where that
     has no price yet, the guide price that came with the card. Always "about".
   FAIR TO BOTH: every round in the face-off is a different thing to be good at, and the page never says who is better.
   SAME ON BOTH PHONES: the battle and the challenge are worked out from the two lists, in an order both phones agree on (duPair),
     so nothing has to be sent back and forth.
   PRETEND PACKS: a gift comes out of his own packs, one a day to each friend, with a note picked from DU_NOTE. No typing.
   Nothing loops. Loads after livelink.js. Names start du, classes du-. */
const DU_NOTE=['Good luck!','Hope you get a shiny!','Thank you for the swap!','Happy birthday!','You’re a great trainer!','This one feels lucky!'];
const duGBP=c=>c?gOf(c.id,c)??c.p??estOf(c.rarity,c.setId)??0:0;
const duHash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h};
const duRand=seed=>{let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
const duPair=(a,b)=>a.team.id<b.team.id?[a,b]:[b,a];
const duPic=(c,big)=>c.photo||c.img?`<img src="${c.photo||esc(big&&(c.big||c.imgL)||c.img)}" alt="${esc(c.name)}" onerror="this.onerror=null;this.className='partart';this.src='${ART(c.no)}'">`:`<img class="partart" src="${ART(c.no)}" alt="${esc(c.name)}">`;
const duName=v=>esc(v.name);
// a page about one friend: draws again by itself when new cards arrive
function duPage(fid,title,draw){const v0=lvBy(fid);if(!v0)return;openSheet(title.replace('%',v0.name),body=>{const go=()=>{const v=lvBy(fid);if(!v){body.innerHTML='<p class="sub">You’re not connected any more.</p>';return}draw(body,v)};go();return body})}

/* ---------- the friend's page ---------- */
function openDuo(fid){const v0=lvBy(fid);if(!v0){tgOpen(fid,'swap');return}openSheet(`You and ${v0.name}`,body=>{const draw=()=>{const v=lvBy(fid);if(!v){body.innerHTML='<p class="sub">You’re not connected any more.</p>';return}
    const me=tgMine().length,nw=(LV.f[v.sid].nw||[]).map(id=>v.c.find(c=>c.id===id)).filter(Boolean).sort((a,b)=>duGBP(b)-duGBP(a)),gift=duGifts(v),S=tgSwaps(v.team),W=duWeek(v),sum=v.c.reduce((s,c)=>s+duGBP(c)*c.q,0);
    body.innerHTML=`<div class="du-top"><span class="du-mini">${fbMini(v.card)}</span><div><b>${duName(v)}</b><p>${nmN(v.team.own.size)} Pokémon<br>${nmN(v.c.reduce((s,c)=>s+c.q,0))} cards${showGBP()?`<br>worth about <em>${fmtGBP(sum)}</em>`:''}</p><small><i></i>Connected</small></div></div>
     ${gift.length?`<button class="du-gift" data-open="${gift[0].id}"><span class="du-pack" aria-hidden="true"></span><span><b>${duName(v)} sent you a dream pack!</b><small>“${DU_NOTE[gift[0].note]||DU_NOTE[0]}” Tap to open it.</small></span></button>`:''}
     ${nw.length?`<div class="du-news"><b>New since you last looked</b><div>${nw.slice(0,8).map(c=>`<span>${duPic(c)}<small>${esc(c.name)}</small></span>`).join('')}</div>${nw.length>8?`<p>and ${nw.length-8} more</p>`:''}</div>`:''}
     <div class="play-grid tp-grid du-grid">${[['du-swap','Swaps',S.pairs.length?`${S.pairs.length} ${S.fair===S.pairs.length?'fair ':''}${S.pairs.length===1?'swap':'swaps'} for you two`:'What could you two swap?'],['du-face','Face-off','Best cards, side by side'],['du-battle','Card battle','Your best five against theirs'],['du-set','Finish a set','See what you have between you'],
       ['du-guess','Guess the card',`Can you spot ${duName(v)}’s cards?`],['du-week','Challenge for two',W.done?W.got||duWins()>=3?'Done! See you next week':'Done! Get your pack':`${W.now} of ${W.n} this week`],['du-team','Team collection','Fill the Pokédex together'],['du-send','Send a pack','A dream pack with a note']].map(([k,t,s])=>`<button class="pcard" data-du="${k}"><b>${t}</b><span>${s}</span></button>`).join('')}</div>
     <button class="ghost danger tg-out">Unlink ${duName(v)}</button><p class="hint">Unlinking stops you both seeing each other’s cards straight away.</p>`;
    body.querySelectorAll('[data-du]').forEach(b=>tpTile(b,b.dataset.du));if(typeof siWatch==='function')siWatch(body,'.tp-tile');
    if(nw.length){LV.f[v.sid].nw=[];lvSave()}
    body.querySelector('.tg-out').onclick=async e=>{const b=e.currentTarget;if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent=`Tap again to unlink ${v.name}`;return}if(!await lvUnlink(fid)){toast('That didn’t go through. Check the internet and try again');return}TG=TG.filter(x=>x.id!==fid);tgStore();closeSheet()}};
  draw();lvWatch(body,()=>{const y=$('#sheet').scrollTop;draw();$('#sheet').scrollTop=y});
  body.addEventListener('click',e=>{const g=e.target.closest('[data-open]');if(g){duOpenGift(fid,g.dataset.open,g);return}const k=e.target.closest('[data-du]')?.dataset.du;if(!k)return;sfx?.('tap');
    ({'du-swap':()=>tgOpen(fid,'swap'),'du-team':()=>tgOpen(fid,'team'),'du-face':()=>duFace(fid),'du-battle':()=>duBattle(fid),'du-set':()=>duSets(fid),'du-guess':()=>duGuess(fid),'du-week':()=>duWeekPage(fid),'du-send':()=>duSend(fid)})[k]?.()})})}

/* ---------- 1 · is this swap fair in pounds? ----------
   within 20% or 50p of each other counts as fair: guide prices move about that much in a month */
const duFair=(a,b)=>Math.abs(a-b)<=Math.max(.5,.2*Math.max(a,b));
function duWorth(give,get,S,f){if(!showGBP()||!get.c)return '';const a=duGBP(give.c),b=duGBP(get.c),d=Math.abs(a-b),nm=esc(f.name);let say='A fair swap';
  if(!duFair(a,b)){const more=a>b,pool=(more?S.moreGet:S.moreGive).filter(x=>x.c).map(x=>({x,g:duGBP(x.c)})).filter(x=>x.g>0&&duFair(x.g,d)).sort((p,q)=>Math.abs(p.g-d)-Math.abs(q.g-d))[0];
    say=`${more?'Yours':`${nm}’s`} is worth about ${fmtGBP(d)} more. ${pool?`${more?`Ask ${nm} to add`:'You could add'} ${esc(byNo(pool.x.no).name)} (${fmtGBP(pool.g)}) to make it even.`:'Talk about it before you swap.'}`}
  return `<span class="du-worth ${duFair(a,b)?'ok':''}"><b>${fmtGBP(a)}</b><b>${fmtGBP(b)}</b><small>${say}</small></span>`}

/* ---------- 2 · face-off ---------- */
function duRounds(me,v){const best=(L,f,d=1)=>{let b=null;for(const c of L){const x=f(c);if(x>0&&(!b||(x-b.x)*d>0))b={c,x}}return b},R=k=>NM_REC.find(r=>r[0]===k),sum=L=>L.reduce((s,c)=>s+duGBP(c)*c.q,0),rank=c=>rlOf(c.rarity).n*1e4+Math.min(9999,duGBP(c));
  const out=[],add=(t,f,say,d)=>{const a=best(me.c,f,d),b=best(v.c,f,d);if(a||b)out.push({t,a,b,sa:a?say(a.x,a.c):'None yet',sb:b?say(b.x,b.c):'None yet',w:!b?0:!a?1:a.x===b.x?-1:(a.x-b.x)*(d||1)>0?0:1})};
  if(showGBP()){const a=sum(me.c),b=sum(v.c);out.push({t:'Whole collection',big:1,sa:fmtGBP(a),sb:fmtGBP(b),w:Math.abs(a-b)<.01?-1:a>b?0:1});add('Most valuable card',duGBP,x=>fmtGBP(x))}
  add('Fanciest card',rank,(x,c)=>c.rarity||'Card');add('Highest HP',c=>nmLook(c).hp||c.hp||0,x=>`${x} HP`);add('Biggest attack',c=>nmLook(c).dm||c.dm||0,x=>`${x} damage`);add('Oldest card',R('old')[3],R('old')[4],-1);add('Tallest Pokémon',R('tall')[3],R('tall')[4]);add('Smallest Pokémon',R('small')[3],R('small')[4],-1);
  {const a=new Set(me.c.map(c=>byNo(c.no).types[0])).size,b=new Set(v.c.map(c=>byNo(c.no).types[0])).size;out.push({t:'Different types',big:1,sa:String(a),sb:String(b),w:a===b?-1:a>b?0:1})}return out}
function duFace(fid){duPage(fid,'You and % face-off',async(body,v)=>{body.innerHTML='<p class="hint vt-load">Laying out your best cards…</p>';await nmLoad();const me=lvMe(),top=L=>[...L].sort((a,b)=>b.p-a.p).slice(0,30).map(c=>c.id);if(showGBP())await Promise.race([waitPrices([...new Set([...top(me.c),...top(v.c)])]),wait(3000)]).catch(()=>{});if(!body.isConnected)return;
  const R=duRounds(me,v),n=[0,1].map(i=>R.filter(r=>r.w===i).length),side=(r,i)=>`<span class="du-side ${r.w===i?'win':''}">${r.big?'':(i?r.b:r.a)?duPic((i?r.b:r.a).c):'<i></i>'}<b>${esc(i?r.sb:r.sa)}</b></span>`;
  body.innerHTML=`<div class="du-vs"><b>${nmN(n[0])}</b><span>You</span><i></i><span>${duName(v)}</span><b>${nmN(n[1])}</b></div><p class="sub du-c">${n[0]&&n[1]?'You both have something to be proud of.':'Keep collecting: every new card changes this.'}</p>
   ${R.map((r,i)=>`<div class="du-r ${r.big?'big':''}" style="--i:${i}"><h3>${r.t}</h3>${side(r,0)}${side(r,1)}${r.w<0?'<em>A draw!</em>':''}</div>`).join('')}<p class="hint">Gold wins the round.${showGBP()?' Prices are guide prices, so they’re about right, not exact.':''}</p>`})}

/* ---------- 3 · finish a set ---------- */
function duSets(fid){duPage(fid,'Finish a set with %',(body,v)=>{const me=lvMe(),G=new Map();[me.c,v.c].forEach((L,i)=>L.forEach(c=>{const k=dSid(c.id);if(!/^[a-z0-9]+$/i.test(k)||/^tdx|^promo/i.test(c.id))return;const g=G.get(k)||{id:k,name:'',all:new Set(),n:[0,0]};if(!g.name&&c.set)g.name=c.set;g.all.add(c.id);g.n[i]++;G.set(k,g)}));
  const L=[...G.values()].map(g=>({...g,name:DR_ALL.find(s=>s.id===g.id)?.name||g.name||g.id,total:dTotal({id:g.id})})).filter(g=>g.total>=20).sort((a,b)=>b.all.size/b.total-a.all.size/a.total).slice(0,40);
  body.innerHTML=L.length?`<p class="sub">Your cards and ${duName(v)}’s, counted together. Tap a set to see what’s missing.</p><div class="du-sets">${L.map(g=>`<button data-set="${esc(g.id)}"><b>${esc(g.name)}</b><small>${g.all.size} of ${g.total}</small><span class="tg-bar"><i style="--p:${Math.min(1,g.all.size/g.total)};--c:#3fb6ff"></i><i style="--p:${Math.min(1,g.n[0]/g.total)};--c:#ff5d74"></i></span></button>`).join('')}</div><p class="hint">Red is what you have. Blue is what ${duName(v)} adds.</p>`:'<p class="sub">Add some cards from the same set, and it shows up here.</p>';
  requestAnimationFrame(()=>requestAnimationFrame(()=>body.classList.add('go2')));body.querySelector('.du-sets')?.addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(b)duSet(fid,b.dataset.set,L.find(g=>g.id===b.dataset.set).name)})})}
function duSet(fid,id,name){duPage(fid,name,async(body,v)=>{body.innerHTML='<p class="hint vt-load">Finding every card in the set…</p>';const S=await dreamSet(id);if(!body.isConnected)return;if(!S){body.innerHTML='<p class="sub">Couldn’t reach the card library. Go back and try again in a moment.</p>';return}
  const mine=new Set(lvMe().c.map(c=>c.id)),th=new Set(v.c.map(c=>c.id)),n=S.filter(c=>mine.has(c[0])||th.has(c[0])).length,miss=S.filter(c=>!mine.has(c[0])&&!th.has(c[0])).sort((a,b)=>rlOf(a[2]).n-rlOf(b[2]).n),half=[miss.filter((_,i)=>i%2===0),miss.filter((_,i)=>i%2)];
  // the missing ones are dealt out in turn from the easiest up, the same way round on both phones
  const [p]=duPair({team:{id:FB.me.id}},v),H=p===v?[half[1],half[0]]:half,row=L=>`<div class="tg-row du-miss">${L.map((c,i)=>`<span class="tg-one" ${i>=6?'hidden':''}><span class="tg-card">${`<img src="${dImgPT(c[0])}" alt="" loading="lazy">`}</span><b>${esc(c[1])}</b><small>${esc(c[2])}</small></span>`).join('')}</div>${L.length>6?`<button class="ghost" data-more>Show ${L.length-6} more</button>`:''}`;
  body.innerHTML=`<div class="tg-big"><b>${Math.round(100*n/S.length)}%</b><span>${n} of ${S.length} Pokémon cards between you</span></div>${miss.length?`<p class="sub du-c">Share the hunt: half each, easiest first.</p><h3 class="tp-h">You look for</h3>${row(H[0])}<h3 class="tp-h">${duName(v)} looks for</h3>${row(H[1])}`:'<p class="sub du-c">You’ve finished it together!</p>'}`;body.classList.add('tg-in');
  body.onclick=e=>{const m=e.target.closest('[data-more]');if(m){m.previousElementSibling.querySelectorAll('[hidden]').forEach(x=>{x.hidden=false});m.remove()}}})}

/* ---------- 4 · card battle ----------
   Five cards each, strongest first. A hit is 6/10 of the card's biggest attack, doubled when its type is strong against the other
   (battle.js), half as much again on a lucky hit (1 in 8). The seed is the day and the two ids: a new battle every day, and the
   same one on both phones */
function duFive(v){const seen=new Set();return v.c.map(c=>{const k=nmLook(c);return {...c,hp:k.hp||c.hp,dm:k.dm||c.dm}}).filter(c=>c.hp>0).sort((a,b)=>b.hp+b.dm-a.hp-a.dm||(a.id<b.id?-1:1)).filter(c=>!seen.has(c.no)&&seen.add(c.no)).slice(0,5)}
function duFight(a,b,day=fbToday()){const [P,Q]=duPair(a,b),T5=[duFive(P),duFive(Q)],rn=duRand(duHash(day+P.team.id+Q.team.id)),at=[0,0],hp=T5.map(t=>t.map(c=>c.hp)),log=[];if(!T5[0].length||!T5[1].length)return null;let turn=rn()<.5?0:1;
  for(let i=0;i<120&&at[0]<T5[0].length&&at[1]<T5[1].length;i++){const o=1-turn,me=T5[turn][at[turn]],foe=T5[o][at[o]],sup=beats(byNo(me.no),byNo(foe.no)),lucky=rn()<.125,d=Math.max(10,Math.round(Math.max(30,me.dm)*.6*(sup?2:1)*(lucky?1.5:1)/10)*10);
    hp[o][at[o]]=Math.max(0,hp[o][at[o]]-d);log.push({by:turn,i:at[turn],j:at[o],d,sup,lucky,left:hp[o][at[o]],ko:hp[o][at[o]]===0});if(!hp[o][at[o]])at[o]++;turn=o}
  const win=at[0]>=T5[0].length?1:0;return {teams:T5,log,win,left:T5[win].length-at[win],me:P===a?0:1}}
function duBattle(fid){duPage(fid,'Battle with %',async(body,v)=>{body.innerHTML='<p class="hint vt-load">Shuffling the teams…</p>';await nmLoad();const F=duFight(lvMe(),v);if(!body.isConnected)return;if(!F){body.innerHTML='<p class="sub">You both need at least one card with HP on it. Add some more cards, then come back.</p>';return}
  const m=F.me,mine=F.teams[m],foe=F.teams[1-m],row=(L,c)=>`<div class="du-five ${c}">${L.map((c,i)=>`<span data-i="${i}">${duPic(c)}<b>${c.hp}</b></span>`).join('')}</div>`;
  body.innerHTML=`<p class="du-who">${duName(v)}’s five</p>${row(foe,'f')}<div class="du-arena" aria-live="polite"><div class="du-spot f"></div><p class="du-log"><b>Ready?</b><span>A new battle every day. ${duName(v)} sees the same one.</span></p><div class="du-spot m"></div></div>${row(mine,'m')}<p class="du-who">Your five</p><button class="cta du-start">Battle!</button>`;
  const A=body.querySelector('.du-arena'),spot=[A.querySelector('.m'),A.querySelector('.f')],log=A.querySelector('.du-log'),btn=body.querySelector('.du-start'),face=[mine,foe],bar=(s,h,mx)=>{s.querySelector('i').style.transform=`scaleX(${h/mx})`;s.querySelector('b').textContent=`${h} HP`};
  const put=(k,i)=>{const c=face[k][i],s=spot[k];s.innerHTML=`<span class="du-hp"><b>${c.hp} HP</b><u><i></i></u></span><span class="du-fc">${duPic(c,1)}</span>`;const from=body.querySelector(`.du-five.${k?'f':'m'} [data-i="${i}"]`),q=from.getBoundingClientRect(),r=s.querySelector('.du-fc').getBoundingClientRect();from.classList.add('out');
    if(!RM)return s.querySelector('.du-fc').animate([{transform:`translate(${q.left+q.width/2-r.left-r.width/2}px,${q.top+q.height/2-r.top-r.height/2}px) scale(${q.width/r.width})`},{transform:'none'}],{duration:SP_MS.lift,easing:SP_CSS.lift}).finished.catch(()=>{})};
  btn.onclick=async()=>{let quick=btn.dataset.go==='1';if(quick){btn.dataset.q='1';return}btn.dataset.go='1';btn.className='ghost du-start';btn.textContent='Skip to the end';const slow=t=>btn.dataset.q?Promise.resolve():nmReal(t);
    sfx?.('flip');await Promise.all([put(0,0),put(1,0)]);const cur=[0,0];
    for(const e of F.log){if(!body.isConnected)return;const k=e.by===m?0:1,o=1-k,me=face[k][e.i],him=face[o][e.j];if(cur[k]!==e.i){cur[k]=e.i;await put(k,e.i)}if(cur[o]!==e.j){cur[o]=e.j;await put(o,e.j)}
      if(btn.dataset.q){bar(spot[o],e.left,him.hp);if(e.ko)body.querySelector(`.du-five.${o?'f':'m'} [data-i="${e.j}"]`).classList.add('ko');continue}
      // the lunge: 7% back first, then an arc into the other card and home. The other one is knocked at the moment of contact
      const c=spot[k].querySelector('.du-fc'),h=spot[o].querySelector('.du-fc'),dir=k?1:-1,H=A.clientHeight*.3;log.innerHTML=`<b>${e.sup?'Super effective!':e.lucky?'Lucky hit!':`${esc(me.name)} attacks`}</b><span>${e.d} damage to ${esc(him.name)}</span>`;
      let hit=false;const bang=()=>{hit=true;sfx?.('pop');buzz(e.sup||e.lucky?[14,30,14]:10);bar(spot[o],e.left,him.hp)};
      await play(560,t=>{const u=t/560,back=u<.22?-.07*Math.sin(Math.PI*u/.22)**2*4:0,go1=u<.22?0:Math.sin(Math.PI*HAND(Math.min(1,(u-.22)/.78)))**1.4,z=back*30+go1*H;if(u>=.5&&!hit)bang();c.style.transform=`translate(${18*Math.sin(Math.PI*go1)*dir}px,${dir*z}px) rotate(${dir*4*go1}deg)`;
        const kn=u>.5?Math.sin(Math.PI*Math.min(1,(u-.5)/.4)):0;h.style.transform=`translateY(${dir*14*kn}px) rotate(${dir*3*kn}deg)`});if(!hit)bang();c.style.transform=h.style.transform='';
      await slow(e.sup||e.lucky?620:420);
      if(e.ko){body.querySelector(`.du-five.${o?'f':'m'} [data-i="${e.j}"]`).classList.add('ko');log.innerHTML=`<b>${esc(him.name)} is out!</b>`;if(!RM)await h.animate([{transform:'none'},{transform:`translate(${dir*40}px,${-dir*30}px) rotate(${dir*50}deg) scale(0)`}],{duration:300,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'}).finished.catch(()=>{});await slow(300)}}
    if(!body.isConnected)return;const won=F.win===m;spot[won?1:0].classList.add('lost');sfx?.(won?'catch':'pop');log.innerHTML=`<b>${won?'You win today!':`${duName(v)} wins today!`}</b><span>${F.left} ${F.left===1?'card':'cards'} still standing. New battle tomorrow.</span>`;btn.className='cta du-start';btn.textContent='Watch it again';btn.onclick=()=>duReplay(fid)}})}
const duReplay=fid=>{sheetStack.pop();duBattle(fid)};

/* ---------- 5 · guess the card ---------- */
function duGuess(fid){duPage(fid,'Guess %’s cards',(body,v)=>{const pool=shuffle(v.c.filter(c=>c.img).slice()),seen=new Set(),Q=pool.filter(c=>!seen.has(c.no)&&seen.add(c.no)).slice(0,5);if(Q.length<3){body.innerHTML=`<p class="sub">${duName(v)} needs a few more cards first.</p>`;return}let i=0,pts=0;
  const next=()=>{const c=Q[i];if(!c){body.innerHTML=`<div class="tg-big"><b>${pts}</b><span>out of ${Q.length*3} points</span></div><p class="sub du-c">${pts>=Q.length*2?`You know ${duName(v)}’s cards really well!`:'Have another go. The cards change every time.'}</p><button class="cta">Play again</button>`;body.querySelector('.cta').onclick=()=>{sheetStack.pop();duGuess(fid)};return}
    let lv=0;const p=byNo(c.no),same=shuffle(DEX.filter(x=>x.no!==c.no&&x.types[0]===p.types[0]).slice()).slice(0,3),O=shuffle([p,...same]),clue=[`It’s a ${T[p.types[0]][3]} type.`,`${nmLook(c).hp||c.hp?`It has ${nmLook(c).hp||c.hp} HP. `:''}It starts with ${p.name[0]}.`];
    body.innerHTML=`<p class="du-cnt">Card ${i+1} of ${Q.length} · ${pts} points</p><div class="du-g" style="--b:26px">${duPic(c,1)}</div><p class="du-clue" role="status">Who is it?</p><div class="du-opts">${O.map(x=>`<button data-no="${x.no}">${esc(x.name)}</button>`).join('')}</div><button class="ghost du-hint">Make it clearer</button>`;
    const pic=body.querySelector('.du-g'),h=body.querySelector('.du-hint');h.onclick=()=>{lv++;pic.style.setProperty('--b',[26,15,8][lv]+'px');body.querySelector('.du-clue').textContent=clue[lv-1];sfx?.('tap');if(lv===2)h.remove()};
    body.querySelector('.du-opts').onclick=e=>{const b=e.target.closest('button');if(!b||pic.classList.contains('open'))return;const ok=+b.dataset.no===c.no;b.classList.add(ok?'yes':'no');body.querySelector(`[data-no="${c.no}"]`).classList.add('yes');pic.classList.add('open');pic.style.setProperty('--b','0px');if(ok)pts+=3-lv;sfx?.(ok?'catch':'pop');buzz(ok?[10,30,14]:8);h.remove();
      body.querySelector('.du-clue').innerHTML=`${ok?`Yes! +${3-lv}`:'Not this time'}. ${esc(c.name)}${c.rarity?`, ${esc(c.rarity)}`:''}${showGBP()&&duGBP(c)?`, about ${fmtGBP(duGBP(c))}`:''}.`;body.insertAdjacentHTML('beforeend',`<button class="cta">${i+1<Q.length?'Next card':'See my score'}</button>`);body.querySelector(':scope>.cta').onclick=()=>{i++;next()}}};next()})}

/* ---------- 6 · a challenge for two, new every Monday. Real cards both of you add this week count ---------- */
function duWeek(v){const w=lvMonday(),[p,q]=duPair({team:{id:FB.me.id}},v),rn=duRand(duHash(w+p.team.id+q.team.id)),me=lvWeek(),th=v.wk.w===w?v.wk:{n:0,r:0,t:{}},ty=['water','fire','grass','electric','psychic','fighting','normal','bug'].filter(k=>T[k]),k=ty[Math.floor(rn()*ty.length)],
  C=[{t:`Find 5 ${T[k][3]} Pokémon`,n:5,f:x=>x.t[k]||0},{t:'Add 12 cards',n:12,f:x=>x.n},{t:'Find 4 rare cards',n:4,f:x=>x.r},{t:`Find 4 ${T[k][3]} Pokémon`,n:4,f:x=>x.t[k]||0}],c=C[Math.floor(rn()*C.length)],a=c.f(me),b=c.f(th),key=w+v.team.id;return {t:c.t,n:c.n,a,b,of:Math.max(c.n,a+b),now:Math.min(c.n,a+b),done:a+b>=c.n,key,got:!!LV.won[key]}}
const duWins=()=>Object.keys(LV.won).filter(k=>k.startsWith(lvMonday())).length;
function duWeekPage(fid){duPage(fid,'You and %, this week',(body,v)=>{const W=duWeek(v),left=7-(new Date().getDay()+6)%7,full=duWins()>=3&&!W.got;
  body.innerHTML=`<div class="du-ch"><b>${W.t}</b><span>between you, by Sunday night</span><div class="du-prog"><i style="--a:0;--p:${W.a/W.of};--c:#ff5d74"></i><i style="--a:${W.a/W.of};--p:${W.b/W.of};--c:#3fb6ff"></i></div><strong>${W.now} of ${W.n}</strong></div>
   <div class="tg-key du-2"><span style="--k:#ff5d74"><b>${W.a}</b>you</span><span style="--k:#3fb6ff"><b>${W.b}</b>${duName(v)}</span></div>
   ${W.done?W.got?'<p class="sub du-c">You did it! Your dream pack is won. A new challenge starts on Monday.</p>':full?'<p class="sub du-c">You did it! You’ve already won three packs from challenges this week.</p>':'<p class="sub du-c">You did it together!</p><button class="cta">Get my dream pack</button>':`<p class="sub du-c">${left===1?'Today is the last day':`${left} days to go`}. Finish it and you each win a dream pack.</p>`}<p class="hint">Only real cards added this week count.</p>`;
  requestAnimationFrame(()=>requestAnimationFrame(()=>body.classList.add('go2')));const b=body.querySelector('.cta');if(b)b.onclick=()=>{if(LV.won[W.key])return;LV.won[W.key]=1;const old=lvMonday(new Date(Date.now()-21*864e5));for(const k in LV.won)if(k.slice(0,10)<old)delete LV.won[k];lvSave();DREAM.bank=(DREAM.bank||0)+1;saveDream();dreamHome();sfx?.('catch');buzz([12,40,18]);toast('+1 dream pack');b.outerHTML='<button class="cta" data-fn="openDream">Open it now</button>'}})}

/* ---------- 7 · send a pack ---------- */
const duSentToday=v=>LV.out.some(o=>o.to===v.sid&&new Date(o.at).toDateString()===new Date().toDateString());
function duSend(fid){duPage(fid,'Send % a pack',async(body,v)=>{const n=dreamPacks();if(duSentToday(v)){body.innerHTML=`<p class="sub">You’ve sent ${duName(v)} a pack today. You can send another one tomorrow.</p>`;return}if(!n){body.innerHTML='<p class="sub">You have no dream packs to give just now. Add some real cards to win more.</p>';return}
  body.innerHTML='<p class="hint vt-load">Finding packs…</p>';const S=((await recentSets())||[...DR_ALL].reverse()).slice(0,6);if(!body.isConnected)return;let set=S[0].id,note=0;
  body.innerHTML=`<p class="sub">It comes out of your own ${dCount(n,'dream pack')}. ${duName(v)} opens it in their app.</p><h3 class="tp-h">Which pack?</h3><div class="du-packs">${S.map(s=>`<button data-set="${esc(s.id)}"><span class="du-pack">${s.logo?`<img src="${esc(s.logo)}" alt="" onerror="this.remove()">`:''}</span><b>${esc(s.name)}</b></button>`).join('')}</div><h3 class="tp-h">Pick a note</h3><div class="du-notes">${DU_NOTE.map((t,i)=>`<button data-note="${i}">${t}</button>`).join('')}</div><button class="cta">Send it to ${duName(v)}</button>`;
  const paint=()=>{body.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.set===set));body.querySelectorAll('[data-note]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.note===note))};paint();
  body.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.set){set=b.dataset.set;sfx?.('tap');paint()}else if(b.dataset.note){note=+b.dataset.note;sfx?.('tap');paint()}};
  body.querySelector('.cta').onclick=async e=>{const b=e.currentTarget;if(b.disabled||!dreamPacks())return;b.disabled=true;b.textContent='Sending…';const o={to:v.sid,id:lvHex(4),set,note,at:Date.now()};LV.out.push(o);
    try{await lvBusy;await lvPush()}catch(x){LV.out=LV.out.filter(y=>y!==o);lvSave();b.disabled=false;b.textContent=`Send it to ${v.name}`;toast('That didn’t send. Check the internet and try again');return}
    dreamSpend();saveDream();dreamHome();lvSave();sfx?.('catch');buzz([10,30,14]);const p=body.querySelector(`[data-set="${CSS.escape(set)}"] .du-pack`),r=p.getBoundingClientRect(); // it lifts, then leaves off the top on an arc
    if(!RM){p.style.position='relative';p.style.zIndex=5;await play(620,t=>{const u=t/620,d=u<.2?.07*Math.sin(Math.PI*u/.2)**2*r.height:0,f=u<.2?0:EXIT((u-.2)/.8),y=-(r.bottom+30)*f+d,x=(innerWidth/2-r.left-r.width/2)*f+40*Math.sin(Math.PI*f);p.style.transform=`translate(${x}px,${y}px) rotate(${14*f}deg)`})}
    body.onclick=null;body.innerHTML=`<div class="tg-big"><b>Sent!</b><span>${duName(v)} gets it next time they open their app.</span></div><button class="cta">Done</button>`;body.querySelector('.cta').onclick=()=>backSheet()}})}
// packs waiting from this friend: one a day at most counts, whatever their app sends
function duGifts(v){const day=new Set();return v.out.filter(o=>o.to===LV.id&&Date.now()-o.at<LV_KEEP&&!day.has(new Date(o.at).toDateString())&&day.add(new Date(o.at).toDateString())).filter(o=>!LV.got[o.id])}
async function duOpenGift(fid,id,el){const v=lvBy(fid),g=v&&duGifts(v).find(o=>o.id===id);if(!g||el.disabled)return;el.disabled=true;el.querySelector('small').textContent='Opening it…';const all=await dreamSets(),s=all.find(x=>x.id===g.set)||all[0];LV.got[id]=Date.now();for(const k in LV.got)if(Date.now()-LV.got[k]>2*LV_KEEP)delete LV.got[k];lvSave();DREAM.bank=(DREAM.bank||0)+1;saveDream();
  const was=DREAM.opened;await dreamGo(s,el.querySelector('.du-pack'));if(DREAM.opened===was)toast('Your pack is waiting in Dream packs');if(el.isConnected)el.remove();dreamHome()}
