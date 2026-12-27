'use strict';
/* together.js: two friends' collections side by side. Swap finder, Team collection, and the Connect pages.
   HOW IT STAYS PRIVATE (children use this)
     - Side by side: one phone shows a code, the other reads it, and the code runs out after TG_MINS minutes. Works with no internet.
     - tgPack() is the full list of what that code holds: a nickname, which Pokémon he has, which he has spare (and how many
       stars each is worth), his wish list, and, only if a grown-up has turned Connect on, an invitation to link the apps.
       NEVER add his birthday, photos, the family sync code or a friend link.
     - Nothing goes online until a grown-up has answered the sum in tgGate() or tgSend(). Showing or reading a code never starts it.
     - Friends' lists are kept on this device only: not in family sync, not in the backup.
   A CODE IS UNTRUSTED: tgRead() checks every part and keeps numbers of real Pokémon only.
   IT IS A TEAM, NOT A RACE: no ranks and no winner. The page says what each one adds.
   Loads after friends.js, before livelink.js. Names start tg, classes tg-. */
const TG_KEY='pokedex.together.v1',TG_V='PKDXT1',TG_MINS=10,TG_MAX=50,TG_SPARE=160,TG_WHERE='connect/';
const TG64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/* ---------- packing: each Pokémon is two letters, or one long row of yes/no, whichever is shorter ---------- */
const tgTwo=L=>L.map(n=>TG64[n>>6]+TG64[n&63]).join('');
const tgPut=L=>L.length<86?'l'+tgTwo(L):'b'+bitsOf(new Set(L)); // 129 bytes = 172 letters = 86 Pokémon
const tgReal=n=>Number.isInteger(n)&&n>0&&!!byNo(n);
function tgUn(s){if(!/^(?:[A-Za-z0-9_-]{2})*$/.test(s)||s.length>2060)return null;const L=[];for(let i=0;i<s.length;i+=2)L.push(TG64.indexOf(s[i])*64+TG64.indexOf(s[i+1]));return [...new Set(L)].filter(tgReal)}
function tgGet(s){if(s[0]==='l')return tgUn(s.slice(1));if(s[0]!=='b'||!/^[A-Za-z0-9_-]{172}$/.test(s.slice(1)))return null;try{return [...setOf(s.slice(1))].filter(tgReal)}catch(e){return null}}
const tgMine=()=>Object.keys(own).map(Number).filter(n=>has(n)&&tgReal(n)).sort((a,b)=>a-b);
const tgWish=()=>Object.keys(wish).map(Number).filter(n=>tgReal(n)&&!has(n)).sort((a,b)=>a-b);
// his spares, the best one of each Pokémon first
function tgSpares(){const S=spares().filter(c=>tgReal(c.no)).map(c=>({c,no:c.no,v:Math.min(4,cardVal(c))})).sort((a,b)=>b.v-a.v||a.no-b.no),seen=new Set();return S.filter(s=>!seen.has(s.no)&&seen.add(s.no))}
function tgPack(inv=''){const S=tgSpares().slice(0,TG_SPARE);return [TG_V,Math.floor(Date.now()/60000).toString(36),FB.me.id,encodeURIComponent(FB.me.nick||'Trainer'),tgPut(tgMine()),[1,2,3,4].map(v=>tgTwo(S.filter(s=>s.v===v).map(s=>s.no))).join('.'),tgPut(tgWish()),inv].join('|')}
// gives a clean friend, null (not one of ours) or 'old' / 'new'
function tgRead(t,saved){if(typeof t!=='string'||t.length>4000)return null;if(/^PKDXT[2-9]\|/.test(t))return saved?null:'new';
  const P=t.split('|');if(P[0]!==TG_V||P.length!==8||!/^[a-z0-9]{1,8}$/.test(P[1])||!/^[a-z0-9]{8}$/.test(P[2]))return null;
  if(!saved&&Math.abs(Date.now()/60000-parseInt(P[1],36))>TG_MINS)return 'old';
  let nm='';try{nm=fbName(decodeURIComponent(P[3]))}catch(e){}
  const has1=tgGet(P[4]),wi=tgGet(P[6]),sp=P[5].split('.').map(tgUn);if(!has1||!wi||sp.length!==4||sp.some(x=>!x))return null;
  return {code:t,id:P[2],name:nm||'Friend',own:new Set(has1),sp:sp.flatMap((L,i)=>L.map(no=>({no,v:i+1}))),wish:new Set(wi),inv:/^[0-9a-f]{24}$/.test(P[7])?P[7]:''}}

/* ---------- friends whose lists he has, on this device only ---------- */
let TG=[];const tgStore=()=>{try{localStorage.setItem(TG_KEY,JSON.stringify(TG.map(f=>({code:f.code,at:f.at}))))}catch(e){toast('Could not save on this device')}};
function tgLoad(){fbLoad();TG=[];try{const L=JSON.parse(localStorage.getItem(TG_KEY)||'[]');TG=(Array.isArray(L)?L:[]).slice(0,TG_MAX).map(x=>{const f=tgRead(x&&x.code,true);return f&&{...f,at:fbDay(x.at)||fbToday()}}).filter(Boolean)}catch(e){}}
function tgKeep(f){const g={...f,at:fbToday()};TG=[g,...TG.filter(x=>x.id!==f.id)].slice(0,TG_MAX);tgStore();return g}
if(typeof startFresh==='function'){const _sfTg=startFresh;startFresh=function(){try{localStorage.removeItem(TG_KEY)}catch(e){}return _sfTg()}}

/* ---------- the two pages he starts from ---------- */
const TG_PAGE={swap:['Swap finder','One scan each, and you both see which cards you could swap.'],team:['Team collection','Put your cards together and see how much of the Pokédex you fill as a team.']};
const tgFace=f=>{const b=FB.list.find(x=>x.id===f.id),no=b&&b.look.partner;return no?`<img src="${ART(no)}" alt="">`:`<i class="ball"></i>`};
const tgDay=d=>d===fbToday()?'today':fbSay(d).replace(/ \d{4}$/,'');
function tgHub(k){tgLoad();openSheet(TG_PAGE[k][0],body=>{body.innerHTML=`<p class="sub">${TG_PAGE[k][1]}</p>
   <div class="fb-do"><button class="fb-scan" data-tg="scan"><i aria-hidden="true"></i><b>Scan a friend’s code</b></button><button class="fb-show" data-tg="show"><i aria-hidden="true"></i><b>Show my code</b></button></div>
   ${TG.length?`<h3 class="tp-h">Friends you’re linked with</h3><div class="tg-list">${TG.map(f=>`<button data-id="${f.id}"><span class="tg-face">${tgFace(f)}</span><span><b>${esc(f.name)}</b><small>${lvBy(f.id)?'Connected':`Their cards from ${tgDay(f.at)}`}</small></span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div>`:''}
   <button class="tg-far" data-fn="openConnect"><b>Friend not here?</b><span>Connect with a message instead</span></button>
   <p class="hint">A code holds your nickname, which Pokémon you have, your spares and your wish list. It goes straight from one phone to the other and stops working after ${TG_MINS} minutes.${LV.on?' If you’ve both turned Connect on, it links your apps too.':''}</p>`;
  body.addEventListener('click',e=>{const b=e.target.closest('[data-tg],[data-id]');if(!b)return;sfx?.('tap');if(b.dataset.id)tgOpen(b.dataset.id,k);else if(b.dataset.tg==='scan')tgScan(k);else tgNamed(()=>tgShow(k))})})}
openMatch=()=>tgHub('swap');function openTeam(){tgHub('team')}
// a nickname first, once. go runs with the name saved
function tgNamed(go){tgLoad();if(!FB.me.id)fbPack();if(FB.me.nick){go();return}
  openSheet('My nickname',body=>{const first=fbName((prof.name||'').trim().split(/\s+/)[0]);
    body.innerHTML=`<p class="sub">This is the name your friends will see. Use your first name or a nickname, not your full name.</p><form class="fb-form"><label class="fl">Nickname<input maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${esc(first==='Trainer'?'':first)}" placeholder="Type a nickname"></label><p class="hint" role="status"></p><button class="cta">Save</button></form>`;
    body.querySelector('form').onsubmit=e=>{e.preventDefault();const v=fbName(body.querySelector('input').value);if(!v){body.querySelector('.hint').textContent='Type a nickname first.';return}FB.me.nick=v;fbSave();body.querySelector('input').blur();sheetStack.pop();sheetStack.push({title:'',render(){}});go(true)}})}
function tgShow(k){const again=sheetStack[sheetStack.length-1]?.title==='';openSheet('My code',async body=>{body.innerHTML=`<div class="tg-qr"><div role="img" aria-label="My code"></div><b>${esc(FB.me.nick)}’s cards</b></div>
   <p class="fb-how">On your friend’s phone, open <b>Trainer</b>, <b>Friends and shop</b>, <b>${TG_PAGE[k][0]}</b>, then <b>Scan a friend’s code</b>.</p><button class="cta" data-scan>Now scan my friend’s code</button>`;
  body.querySelector('[data-scan]').onclick=()=>tgScan(k);const box=body.querySelector('.tg-qr div');
  try{await loadLib('vendor/qrcode.js?v=1','qrcode')}catch(e){box.textContent='Couldn’t make the code. Check the internet and try again.';return}
  let inv='';const put=()=>{if(!box.isConnected)return;const q=qrcode(0,'L');q.addData(tgPack(inv));q.make();box.innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})};put();if(LV.on)lvInvite().then(c=>{inv=c;put()}).catch(()=>{}); // no internet: the code still works for swaps and team
  const t=setInterval(()=>{if(!box.isConnected)clearInterval(t);else if(!document.hidden)put()},60000)},{replace:again})}
function tgScan(k){let told='';const say=t=>{const m=$('#mmScanOv .sc-msg');if(m&&told!==t){told=t;m.textContent=t}};
  qrScan(t=>{const f=tgRead(t);if(f==='old'){say('That code has run out. Ask your friend to open Show my code again.');return false}
    if(f==='new'){say('Your friend has a newer version. Update your app, then try again.');return false}
    if(!f){say(/^PKDXM1:/.test(t)?'Your friend has an older version. Ask them to update their app.':/^PKDXF/.test(t)?'That’s a player card. Ask your friend to open Swap finder and tap Show my code.':'That isn’t one of our codes.');return false}
    tgLoad();if(f.id===FB.me.id){say('That’s your own code! Point at your friend’s phone.');return false}
    tgKeep({...f,code:f.code.replace(/[0-9a-f]{24}$/,'')});if(f.inv&&LV.on){LV.code.push(f.inv);lvStart().then(lvSync).catch(()=>{})}sfx?.('catch');setTimeout(()=>tgOpen(f.id,k),60);return true},'Point at your friend’s code')}

/* ---------- what two collections can do for each other ---------- */
// connected, with prices showing: fair = about the same price (duFair), then the same stars where one is worth at most twice the
// other. Otherwise fair = the same number of stars. Wish list Pokémon are paired first, then the best cards
function tgSwaps(f){const mine=tgSpares(),W=new Set(tgWish()),give=mine.filter(s=>!f.own.has(s.no)).map(s=>({...s,wish:f.wish.has(s.no)})),L=lvBy(f.id),get=f.sp.filter(s=>!has(s.no)).map(s=>({...s,wish:W.has(s.no),c:L&&(L.c.find(c=>c.no===s.no&&c.s)||L.c.find(c=>c.no===s.no))}));
  const by=(a,b)=>b.wish-a.wish||b.v-a.v||a.no-b.no;give.sort(by);get.sort(by);const G=[...give],pairs=[],left=[];
  const P=showGBP()&&L?s=>s.c?duGBP(s.c):0:null;let todo=get;
  if(P){const rest=[];for(const w of get){const g=P(w);let k=-1;if(g>0)G.forEach((x,i)=>{const d=Math.abs(P(x)-g);if(P(x)>0&&duFair(P(x),g)&&(k<0||d<Math.abs(P(G[k])-g)))k=i});if(k<0)rest.push(w);else pairs.push({get:w,give:G.splice(k,1)[0]})}todo=rest}
  const fair=pairs.length;for(const w of todo){const i=G.findIndex(g=>g.v===w.v&&(!P||!P(g)||!P(w)||Math.max(P(g),P(w))<=2*Math.min(P(g),P(w))));if(i<0)left.push(w);else pairs.push({get:w,give:G.splice(i,1)[0]})}
  return {give,get,pairs,fair:P?fair:pairs.length,P,moreGet:left,moreGive:G}}
function tgTeam(f){const me=new Set(tgMine()),all=new Set([...me,...f.own]),both=[...me].filter(n=>f.own.has(n)).length;return {me,all,both,mine:me.size-both,theirs:f.own.size-both,left:DEX.filter(p=>!all.has(p.no))}}
// what to hunt first: the ones whose family one of them has already started, then the rest in order
function tgHunt(T){const fam=p=>(p.from&&T.all.has(p.from)?1:0)+((typeof kids!=='undefined'&&kids[p.no]||[]).some(n=>T.all.has(n))?1:0);return T.left.map(p=>[fam(p),p]).sort((a,b)=>b[0]-a[0]||a[1].no-b[1].no).map(x=>x[1])}

/* ---------- a friend's page: Swaps and Team ---------- */
function tgOpen(id,k,o){const f0=TG.find(x=>x.id===id);if(!f0)return;openSheet(`You and ${f0.name}`,body=>{let f=TG.find(x=>x.id===id);if(!f)return;let on=k;const f2=()=>{f=TG.find(x=>x.id===id)||f};
  body.innerHTML=`<div class="tg-tabs" role="tablist"><i></i><button role="tab" data-k="swap">Swaps</button><button role="tab" data-k="team">Team</button></div><div class="tg-in"></div>
    ${lvBy(id)?'':`<p class="hint">${esc(f.name)}’s cards are from ${tgDay(f.at)}. Connect to keep them up to date.</p>`}`;
  const tabs=body.querySelector('.tg-tabs'),box=body.querySelector('.tg-in');
  const show=first=>{tabs.style.setProperty('--on',on==='team'?1:0);tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.k===on));box.innerHTML=on==='team'?tgTeamHTML(f):tgSwapHTML(f);
    if(!first&&!RM)box.animate([{clipPath:on==='team'?'inset(0 0 0 100%)':'inset(0 100% 0 0)',transform:`translateX(${on==='team'?24:-24}px)`},{clipPath:'inset(0)',transform:'none'}],{duration:SP_MS.lift,easing:SP_CSS.lift});
    requestAnimationFrame(()=>requestAnimationFrame(()=>box.classList.add('go2')));box.classList.remove('go2')};show(true);
  if(on==='swap'&&showGBP()&&lvBy(id)){const S=tgSwaps(f),ids=[...S.give,...S.get].map(s=>s.c?.id).filter(Boolean).slice(0,60);waitPrices(ids).then(()=>{if(body.isConnected&&on==='swap'){const y=$('#sheet').scrollTop;show(true);$('#sheet').scrollTop=y}}).catch(()=>{})}
  tabs.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b||b.dataset.k===on)return;on=k=b.dataset.k;sfx?.('tap');show()});
  box.addEventListener('click',e=>{const w=e.target.closest('[data-want]');if(w){const n=+w.dataset.want;if(wish[n])delete wish[n];else wish[n]=1;save();sfx?.('tap');buzz(6);w.setAttribute('aria-pressed',!!wish[n]);return}
    const m=e.target.closest('[data-more]');if(m){m.previousElementSibling.querySelectorAll('[hidden]').forEach(x=>{x.hidden=false});m.remove()}});
  lvWatch(body,()=>{const y=$('#sheet').scrollTop;f2();show(true);$('#sheet').scrollTop=y})},o)}
const tgMon=(s,mine)=>`<span class="tg-mon">${mine||s.c?.img?`<span class="tg-card">${thumb(s.c,s.no)}</span>`:`<span class="tg-art"><img src="${ART(s.no)}" alt="" loading="lazy"></span>`}<b>${esc(byNo(s.no).name)}</b></span>`;
const tgStars=v=>`<em aria-label="${v} star${v===1?'':'s'}">${stars(v)}</em>`;
const tgRow=(L,cls,mine,say)=>`<div class="tg-row ${cls}">${L.map((s,i)=>`<span class="tg-one" ${i>=9?'hidden':''}>${tgMon(s,mine)}${tgStars(s.v)}${s.wish?`<small>${say}</small>`:''}</span>`).join('')}</div>${L.length>9?`<button class="ghost" data-more>Show ${L.length-9} more</button>`:''}`;
function tgSwapHTML(f){const S=tgSwaps(f),n=S.pairs.length,nm=esc(f.name);
  return `${n?`<div class="tg-big"><b>${n}</b><span>${S.fair===n?'fair ':''}${n===1?'swap':'swaps'} for you two</span></div>`:'<h3 class="tp-h">No fair swaps yet</h3>'}
   ${n?`<p class="sub">You’d both get a new Pokémon every time.</p>${S.pairs.slice(0,30).map(({give,get},i)=>`<div class="tg-pair" data-pair="${i}"><span class="tg-side"><small>You give</small>${tgMon(give,true)}${give.wish?`<i>On ${nm}’s wish list</i>`:''}</span><span class="tg-mid">${give.v===get.v?tgStars(get.v):''}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h15l-4-4M20 15H5l4 4"/></svg></span><span class="tg-side"><small>You get</small>${tgMon(get)}${get.wish?'<i>On your wish list</i>':''}</span>${typeof duWorth==='function'?duWorth(give,get,S,f):''}</div>`).join('')}`
     :`<p class="sub">${S.get.length||S.give.length?'No two cards match yet, but look below.':`No swaps just now. Spares show up when you or ${nm} get a second card of the same Pokémon.`}</p>`}
   ${S.moreGet.length?`<h3 class="tp-h">${nm} also has spare</h3><p class="hint">All new for you.</p>${tgRow(S.moreGet,'',false,'You want it')}`:''}
   ${S.moreGive.length?`<h3 class="tp-h">You also have spare</h3><p class="hint">All new for ${nm}.</p>${tgRow(S.moreGive,'',true,`${nm} wants it`)}`:''}
   <p class="hint">★ common, ★★ rare, ★★★ ultra rare. Special cards get one more. ${S.P?'Prices are guide prices, so they’re about right, not exact.':'Same stars means a fair swap.'} Always check with a grown-up before you swap for real.</p>`}
function tgTeamHTML(f){const T=tgTeam(f),nm=esc(f.name),N=DEX.length,C=2*Math.PI*84,part=(n,off,c)=>`<circle cx="100" cy="100" r="84" fill="none" stroke="${c}" stroke-width="17" stroke-dasharray="${C*n/N} ${C}" transform="rotate(${-90+360*off/N} 100 100)" style="--l:${C*n/N}"/>`,H=tgHunt(T);
  return `<div class="tg-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="84" fill="none" stroke="#ffffff14" stroke-width="17"/>${part(T.mine,0,'#ff5d74')}${part(T.both,T.mine,'#ffd23f')}${part(T.theirs,T.mine+T.both,'#3fb6ff')}</svg><span><b>${T.all.size.toLocaleString('en-GB')}</b><small>of ${N.toLocaleString('en-GB')} together</small></span></div>
   <div class="tg-key"><span style="--k:#ff5d74"><b>${T.mine}</b>only you</span><span style="--k:#ffd23f"><b>${T.both}</b>both of you</span><span style="--k:#3fb6ff"><b>${T.theirs}</b>only ${nm}</span></div>
   <h3 class="tp-h">Region by region</h3><div class="tg-regs">${GENS.map(([g,r])=>{const L=DEX.filter(p=>p.gen===g),a=L.filter(p=>T.me.has(p.no)).length,t=L.filter(p=>T.all.has(p.no)).length,o=L.filter(p=>T.me.has(p.no)&&!f.own.has(p.no)).length;return `<div><b>${r}</b><span class="tg-bar"><i style="--p:${t/L.length};--c:#3fb6ff"></i><i style="--p:${a/L.length};--c:#ffd23f"></i><i style="--p:${o/L.length};--c:#ff5d74"></i></span><small>${t===L.length?'All of them!':`${t} of ${L.length}`}</small></div>`}).join('')}</div>
   ${H.length?`<h3 class="tp-h">Neither of you has yet</h3><p class="hint">Tap one to put it on your wish list. Pokémon from families you’ve started come first.</p><div class="tg-hunt">${H.slice(0,60).map((p,i)=>`<button data-want="${p.no}" aria-pressed="${!!wish[p.no]}" ${i>=12?'hidden':''}><img src="${ART(p.no)}" alt="" loading="lazy"><b>${esc(p.name)}</b></button>`).join('')}</div>${H.length>12?`<button class="ghost" data-more>Show ${Math.min(60,H.length)-12} more</button>`:''}`:'<div class="tg-big"><b>All of them!</b><span>Between you, you have every Pokémon.</span></div>'}`}

/* ---------- Connect: an invitation in a message, for a friend who isn't here (livelink.js does the linking) ---------- */
function openConnect(){tgLoad();openSheet('Connect with a friend',body=>{const draw=()=>{const live=Object.keys(LV.f).map(lvFr).filter(Boolean),w=lvWaits(),st=(c,t,p,x='')=>`<div class="lv-st ${c}"><i aria-hidden="true"></i><span><b>${t}</b><small>${p}</small></span>${x}</div>`;
  // what is waiting comes first, in the words of what happens next
  body.innerHTML=`${LV.ask.map(a=>st('ask',`${esc(a.name)} wants to connect!`,'Say yes if you know them in real life.',`<button class="cta" data-ask="${a.id}">Answer ${esc(a.name)}</button>`)).join('')}
   ${w.map(n=>st('wait',`Waiting for ${n?esc(n):'your friend'} to say yes`,'It happens next time they open their app. Nothing more for you to do.')).join('')}
   ${LV.sent.length?st('wait',LV.sent.length===1?'Waiting for your friend to join':`Waiting for ${LV.sent.length} friends to join`,'They tap the link you sent. Then this app asks you to say yes.'):''}
   <p class="sub">Link your Pokédex with a friend’s, wherever they are. When one of you adds a card, the other one sees it.</p>
   <button class="tg-act send" data-c="send"><i aria-hidden="true"></i><span><b>Invite a friend</b><small>A grown-up sends them a link</small></span></button><button class="tg-act paste" data-c="paste"><i aria-hidden="true"></i><span><b>I’ve been invited</b><small>Tap the link you were sent first, then here</small></span></button>
   <form class="tg-paste" hidden><label class="fl">Paste the invitation here<textarea rows="3" class="search" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label><button class="cta">Connect</button></form><p class="hint tg-say" role="status"></p>
   ${live.length?`<h3 class="tp-h">Connected with</h3><div class="tg-list">${live.map(f=>`<button data-id="${f.team.id}"><span class="tg-face">${tgFace(f.team)}</span><span><b>${esc(f.name)}</b><small>${nmN(f.team.own.size)} Pokémon, ${nmN(f.c.reduce((s,c)=>s+c.q,0))} cards</small></span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div>`:''}
   <details class="fb-what"><summary>What can a friend see?</summary><p>Your nickname, your player card, your cards and what they’re worth, your spares and your wish list. Never your full name, birthday, photos or messages. There is no chat.</p><p>To stay up to date, that list is kept online. Only friends you’ve said yes to can open it.</p>${LV.on?'<button class="ghost danger" data-c="off">Turn Connect off and delete my list</button>':''}</details>`};draw();lvWatch(body,()=>{if(body.querySelector('.tg-paste:not([hidden])'))return;draw()});
  const say=t=>{body.querySelector('.tg-say').textContent=t};
  const take=async t=>{if(!LV_CODE.test(t))return null;say('Connecting…');try{const r=await lvUse(t);if(r===false){say('That invitation has been used already or has run out. Ask your friend for a new one.');return false}draw();if(LV.f[r])tgSayLinked();return true}catch(e){say('That didn’t work. Check the internet and try again.');return false}};
  // a nickname comes first. After typing one, this page opens again and carries on with the invitation
  const back=(t,n)=>{sheetStack.splice(-n);openConnect.after=t;openConnect()};
  const use=t=>tgNamed(again=>{if(LV.on){if(again)back(t,2);else take(t);return}tgGate(lvFrom(t)?`Connect with ${lvFrom(t)}?`:'Connect with a friend?',`<b>Ask a grown-up to do this bit.</b> Connecting keeps ${esc(FB.me.nick)}’s nickname, player card, card list, guide prices and wish list online, so both apps stay up to date. Only friends you say yes to can see it. You can turn it off at any time.`,()=>back(t,again?3:2))});
  body.addEventListener('submit',e=>{e.preventDefault();const tx=body.querySelector('textarea');tx.blur();if(LV_CODE.test(tx.value))use(tx.value);else say('That doesn’t look like an invitation. Copy the whole message and try again.')});
  body.addEventListener('click',async e=>{const b=e.target.closest('[data-c],[data-id],[data-ask]');if(!b)return;sfx?.('tap');if(b.dataset.id){openDuo(b.dataset.id);return}if(b.dataset.ask){const a=LV.ask.find(x=>x.id===b.dataset.ask);if(a){lvLater.delete(a.id);lvAsk(a)}return}if(b.dataset.c==='send'){tgNamed(tgSend);return}
    if(b.dataset.c==='off'){if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Tap again to turn it off';return}if(await lvOff()){draw();toast('Connect is off, and your list is deleted')}else toast('That didn’t go through. Check the internet and try again');return}
    let t='';try{t=await navigator.clipboard.readText()}catch(x){}
    if(LV_CODE.test(t)){use(t);return}
    box(t);body.querySelector('textarea').focus()});
  const box=t=>{body.querySelector('form').hidden=false;say(t?'That wasn’t an invitation. Tap the link you were sent, tap Connect there, then come back.':'')};
  if(openConnect.after){const t=openConnect.after;openConnect.after='';take(t)}
  if(openConnect.use){const t=openConnect.use;openConnect.use='';setTimeout(()=>use(t),RM?0:320)}else if(openConnect.box){openConnect.box=false;box('');say('Tap the link you were sent, tap Connect there, then come back. Or paste it here.')}})}
const tgSayLinked=()=>toast('You’re connected!');
// a sum only a grown-up can do quickly: nothing goes online before it
function tgGate(title,say,ok){const a=6+rnd(4),b=6+rnd(4);openSheet(title,body=>{body.innerHTML=`<p class="sub">${say}</p><p class="sub">Happy with that? What is ${a} × ${b}?</p><form class="find"><input class="search" inputmode="numeric" placeholder="Answer" aria-label="Answer"><button class="go" type="submit">Connect</button></form><p class="hint" role="status"></p>`;
  body.querySelector('form').onsubmit=e=>{e.preventDefault();if(+body.querySelector('input').value===a*b)ok();else body.querySelector('.hint').textContent='Not quite. Ask a grown-up to help.'}})}
function tgSend(named){const a=6+rnd(4),b=6+rnd(4);openSheet('Invite a friend',body=>{body.innerHTML=`<p class="sub"><b>Ask a grown-up to do this bit.</b> Only invite people you know in real life. Connecting keeps ${esc(FB.me.nick)}’s nickname, player card, card list, guide prices and wish list online, so both apps stay up to date. Only friends you say yes to can see it, and you can turn it off at any time.</p><p class="sub">Happy with that? What is ${a} × ${b}?</p><form class="find"><input class="search" inputmode="numeric" placeholder="Answer" aria-label="Answer"><button class="go" type="submit">Open</button></form><p class="hint" role="status"></p>`;
  body.querySelector('form').addEventListener('submit',e=>{e.preventDefault();if(+body.querySelector('input').value===a*b)openSheet('Invite a friend',tgSendPage,{replace:true});else body.querySelector('.hint').textContent='Not quite. Ask a grown-up to help.'})},{replace:named===true})}
async function tgSendPage(body){body.innerHTML='<p class="sub">Making your invitation…</p>';let code='';try{code=await lvInvite()}catch(e){}if(!body.isConnected)return;
  if(!/^[0-9a-f]{24}$/.test(code)){body.innerHTML='<p class="sub">Couldn’t make an invitation. Check the internet, then go back and try again.</p>';return}
  // the message is for the friend: one line and a link. What to do next is on the page behind the link
  const me=FB.me.nick,url=new URL(TG_WHERE,document.baseURI).href+'#'+code+'/'+encodeURIComponent(me),all=`${me} wants to connect Pokédexes with you! Tap this link:\n${url}`,ios=/iPhone|iPad|iPod/.test(navigator.userAgent),app=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  body.innerHTML=`<p class="sub">Send this to your friend, or their grown-up. You don’t need to tap the link yourself.</p><div class="lv-msg"><small>Your friend gets this</small><p>${esc(me)} wants to connect Pokédexes with you! Tap this link:</p><u>${esc(location.host)}/…</u></div>
   ${navigator.share?'<button class="cta">Send it</button>':''}<button class="${navigator.share?'ghost':'cta'} tg-copy">Copy it instead</button>
   ${ios&&!app?`<p class="lv-tip"><b>You’re in the browser.</b> If ${esc(me)} plays from the home screen, open that one and send it from there. They keep separate cards.</p>`:''}
   <ol class="lv-steps"><li>You send it to one friend</li><li>They tap the link and connect</li><li>This app asks you to say yes</li></ol><p class="hint">It works once, for 30 days. Make a new one for each friend.</p>`;
  let done=false;const sent=()=>{if(done||!body.isConnected)return;done=true;LV.sent.push(Date.now());lvSave();lvHome();sfx?.('catch');buzz([10,30,14]);
    body.innerHTML=`<div class="lv-sent"><span class="du-ball" aria-hidden="true"></span><h3>All done for now</h3><p>When your friend has tapped the link, open this app again. It will ask you to say yes to them.</p></div><button class="cta">Done</button><button class="ghost" data-again>Send the same one again</button>`;
    if(!RM)body.querySelector('.du-ball').animate([{transform:'translateY(-90px) rotate(-200deg) scale(.4)'},{transform:'none'}],{duration:SP_MS.lift,easing:SP_CSS.lift});
    body.querySelector('.cta').onclick=()=>closeSheet(true);body.querySelector('[data-again]').onclick=send;lvWatch(body,()=>{})};
  const copy=async()=>{try{await navigator.clipboard.writeText(all);toast('Copied! Now paste it in a message to your friend');sent()}catch(e){toast('Couldn’t copy it on this phone')}};
  const send=async()=>{if(!navigator.share)return copy();try{await navigator.share({text:all});sent()}catch(e){if(e?.name!=='AbortError')copy()}};
  if(navigator.share)body.querySelector('.cta').onclick=send;body.querySelector('.tg-copy').onclick=copy}

/* ---------- the welcome for a friend's own link (startWelcome in features.js calls this at the end) ----------
   one dream pack as a hello, once per Pokédex. No internet: it waits in Dream packs */
function helloWarm(){(async()=>{try{const S=await recentSets();if(S&&S[0])await dreamSet(S[0].id)}catch(e){}})()}
async function helloPack(){if(DREAM.hello)return;DREAM.hello=1;dreamEarn();DREAM.bank=(DREAM.bank||0)+1;saveDream();dreamHome();const was=DREAM.opened;
  try{const S=await recentSets();if(S&&S[0])await dreamGo(S[0],$('.tab.add .ballbtn'))}catch(e){}
  if(DREAM.opened===was)toast('Your free dream pack is waiting on the Trainer page')}

/* ---------- tiles in Trainer > Friends and shop (their places and colours are in trainer.js) ---------- */
{const _tbTg=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g){const m=g.querySelector('.pc-match');if(m)m.innerHTML='<b>Swap finder</b><span>What could you two swap?</span>';
  if(!g.querySelector('.pc-team'))g.insertAdjacentHTML('beforeend','<button class="pcard pc-team" data-fn="openTeam"><b>Team collection</b><span>Fill the Pokédex with a friend</span></button><button class="pcard pc-connect" data-fn="openConnect"><b>Connect</b><span>Link your app with a friend’s</span></button><button class="pcard pc-pocket" data-fn="openPocket"><b>Pocket swap list</b><span>Print it and take it to school</span></button>')}_tbTg()}}
