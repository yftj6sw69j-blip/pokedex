'use strict';
/* friends.js: the friends' card book. He scans a friend's phone and keeps their player card, like swapping cards at school.
   HOW IT STAYS PRIVATE (children use this)
     - Phone to phone only: one screen shows a code, the other phone's camera reads it. Nothing is sent, there is no
       server, no search, no chat and no account. The code is plain text, not a web link.
     - A code runs out after 10 minutes, so a photo of one that gets passed round stops working.
     - fbPack() below is the full list of what a code holds: a nickname, how the card looks, the level and a few numbers,
       and up to three best cards. NEVER add his birthday, height, photos, drawings, signature, dates, coins, what his
       cards are worth, sync codes or friend links to it.
     - The book lives in this device's storage only (FB_KEY). It is left out of family sync and out of the backup file.
     - No prizes, XP or trophies for having friends: nothing here may push a child to collect people.
   A CODE IS UNTRUSTED: fbRead() takes nothing as it comes. Every field is a known word from the app's own lists or a number
   inside its limits, names lose everything but letters, and pictures can only come from the two card libraries.
   COMPARING IS FRIENDLY: no winner, no ranks, no "you have more". Counts are added together, and everyone gets something
   they are best at out of their own cards.
   JOURNEY (MeFit: one object, no fades): my card turns over and the code is on its back → the friend's card spins up from
     where the camera was → it flies on an arc into its pocket in the book, turning once on the way.
   BATTERY: nothing loops except the card's own effects (studio.js). The cards in the book are still pictures.
   Loads after marks.js and nums.js. Names start fb or FB, classes fb-. */

const FB_KEY='pokedex.friends.v1',FB_V='PKDXF1',FB_MAX=100,FB_MINS=10,FB_BOOK='Friends’ card book';
const fbInt=(s,lo,hi)=>/^\d{1,6}$/.test(s)?Math.min(hi,Math.max(lo,+s)):lo;
const fbOne=(list,k,def)=>list.includes(k)?k:def;
// a nickname: letters, spaces, - and ', 12 characters. At most 2 digits, so a phone number can't be typed in as a name
function fbName(s){let n=0;s=String(s==null?'':s).slice(0,200).normalize('NFC').replace(/[^\p{L}\p{M}\p{Nd} '’-]/gu,' ').replace(/\p{M}{2,}/gu,m=>[...m][0]).replace(/\p{Nd}/gu,d=>++n>2?'':d).replace(/\s+/g,' ').trim();return [...s].slice(0,12).join('').trim()}
const fbKeys=()=>({bg:AV_COLOURS.map(r=>r[0]),fav:Object.keys(T),style:CS_STYLES.map(r=>r[0]),foil:CS_FOILS.map(r=>r[0]),scene:CS_SCENES.map(r=>r[0]),fx:CS_FX.map(r=>r[0]),aura:RW_AURAS.map(r=>r[1]),
  rar:CS_RAR.map(r=>r[0]),frame:CARD_TIERS.map(r=>r[1]),stamp:CS_STAMPS.map(r=>r[0]),badge:CS_BADGES.map(r=>r[0]),edge:CS_EDGES.map(r=>r[0]),ns:MT_NAMES.map(r=>r[0]),title:RW_TITLES.map(r=>String(r[0]))});

/* ---------- card pictures: only a short code travels, and only two libraries can be asked ---------- */
const FB_PIC={p:[/^[a-z0-9]{2,14}\/[A-Za-z0-9_-]{1,12}$/,c=>`https://images.pokemontcg.io/${c}.png`,c=>`https://images.pokemontcg.io/${c}_hires.png`],
  t:[/^(en|ja|zh-tw)\/[A-Za-z0-9-]{1,10}\/[A-Za-z0-9-]{1,10}(\.5)?[a-z]{0,2}\/[A-Za-z0-9-]{1,10}$/,c=>`https://assets.tcgdex.net/${c}/low.webp`,c=>`https://assets.tcgdex.net/${c}/high.webp`]};
const fbPicOk=q=>typeof q==='string'&&q.length<60&&!!FB_PIC[q[0]]&&(q[0]==='p'||q[0]==='t')&&FB_PIC[q[0]][0].test(q.slice(1));
const fbPic=(q,big)=>FB_PIC[q[0]][big?2:1](q.slice(1));
function fbPicCode(url){let m=/^https:\/\/images\.pokemontcg\.io\/(.+)\.png$/.exec(url||''),q=m?'p'+m[1]:(m=/^https:\/\/assets\.tcgdex\.net\/(.+)\/(low|high)\.webp$/.exec(url||''))?'t'+m[1]:'';return fbPicOk(q)?q:''}

/* ---------- what is saved: {me:{id,nick,best}, list:[friends]} ---------- */
let FB={me:{id:'',nick:'',best:[]},list:[]};
const fbDay=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)?s:'';
const fbSave=()=>{try{localStorage.setItem(FB_KEY,JSON.stringify(FB))}catch(e){toast('Could not save on this device')}};
function fbLoad(){try{const s=JSON.parse(localStorage.getItem(FB_KEY)||'{}'),m=s.me||{};FB.me={id:/^[a-z0-9]{8}$/.test(m.id)?m.id:'',nick:fbName(m.nick||''),best:Array.isArray(m.best)?m.best.filter(fbPicOk).slice(0,3):[]};
  FB.list=(Array.isArray(s.list)?s.list:[]).slice(0,FB_MAX).map(x=>{const f=fbRead(x&&x.code,true);return f&&{...f,met:fbDay(x.met)||fbToday(),seen:fbDay(x.seen)||fbToday(),was:x.was&&fbDay(x.was.d)?{d:x.was.d,lv:+x.was.lv||0,n:+x.was.n||0,cards:+x.was.cards||0}:null}}).filter(Boolean)}catch(e){}}
const fbToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const fbSay=d=>new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
if(typeof startFresh==='function'){const _sfFb=startFresh;startFresh=function(){try{localStorage.removeItem(FB_KEY)}catch(e){}return _sfFb()}}

/* ---------- my own code ---------- */
// what he is best at, out of his own cards only: the type he has caught most of
function fbStar(){const n={};for(const k in own)if(has(+k))byNo(+k)?.types.forEach(t=>n[t]=(n[t]||0)+1);const b=Object.keys(n).sort((x,y)=>n[y]-n[x])[0];return b||''}
// his cards that have a real picture, rarest first. A photo he took is never used
function fbMine(){const seen=new Set(),L=[];for(const n in own)for(const c of own[n]){const q=fbPicCode(c.img);if(!q||seen.has(q)||!byNo(+n))continue;seen.add(q);L.push({q,no:+n,r:rlOf(c.rarity),date:c.date||'',name:c.name||byNo(+n).name})}
  return L.sort((a,b)=>b.r.n-a.r.n||b.date.localeCompare(a.date))}
const fbBest=()=>{const L=fbMine(),mine=FB.me.best.map(q=>L.find(c=>c.q===q)).filter(Boolean);return mine.length?mine:L.slice(0,3)};
function fbPack(){if(!FB.me.id){FB.me.id=[...crypto.getRandomValues(new Uint8Array(8))].map(b=>'abcdefghijklmnopqrstuvwxyz012345'[b&31]).join('');fbSave()}
  const x=csData(),c={style:'holo',foil:'shine',scene:'stage',fx:'motes',rar:'com',stamp:'',badge:'',edge:'',...csC()},S=rwState(),m=MT(),nos=Object.keys(own).filter(has).map(Number),st=fbStar();
  const tall=nos.reduce((b,n)=>byNo(n)&&(!b||byNo(n).ht>byNo(b).ht)?n:b,0),hp=fbMineHp(),ti=RW_TITLES.find(t=>t[1]===S.title);
  return [FB_V,Math.floor(Date.now()/60000).toString(36),FB.me.id,encodeURIComponent(FB.me.nick||'Trainer'),
    [prof.partner||0,prof.bg||'auto',prof.fav||'',c.style,c.foil,c.scene,c.fx,S.aura||'',c.rar,csTier(Math.max(x.lv,keepLv()),csC().frame)[1],c.stamp,c.badge,c.edge,c.shiny?1:0,m.name||'',ti?ti[0]:''].join('.'),
    m.onCard.slice(0,CS_MAXST).map((k,i)=>[k,...csPose(k,i).map((v,j)=>Math.round(j===2?v*100:v))].join(',')).join(';'),
    [x.lv,x.stars||0,x.stats[0][0],x.stats[1][0],x.stats[2][0]].join('.'),st,tall,hp.join('.'),
    fbBest().map(b=>[b.r.k,b.no,b.q].join(',')).join(';')].join('|')}
function fbMineHp(){let b=[0,0];if(typeof nmLook!=='function')return b;for(const n in own)for(const c of own[n]){const h=nmLook(c).hp;if(h>b[1]&&byNo(+n))b=[+n,h]}return b}

/* ---------- reading a code. Gives a clean friend, null (not one of ours) or 'old' / 'new' ---------- */
function fbRead(txt,saved){if(typeof txt!=='string'||txt.length>1400)return null;if(/^PKDXF[2-9]\|/.test(txt))return saved?null:'new';
  const P=txt.split('|');if(P[0]!==FB_V||P.length!==11||!/^[a-z0-9]{1,8}$/.test(P[1])||!/^[a-z0-9]{8}$/.test(P[2]))return null;
  if(!saved&&Math.abs(Date.now()/60000-parseInt(P[1],36))>FB_MINS)return 'old';
  let nm='';try{nm=fbName(decodeURIComponent(P[3]))}catch(e){}
  const K=fbKeys(),L=P[4].split('.'),N=P[6].split('.'),hp=P[9].split('.'),mon=s=>{const n=fbInt(s||'',0,99999);return n&&byNo(n)?n:0};if(L.length!==16||N.length!==5)return null;
  const f={code:txt,id:P[2],name:nm||'Friend',look:{partner:mon(L[0]),bg:fbOne(K.bg,L[1],'auto'),fav:fbOne(K.fav,L[2],''),style:fbOne(K.style,L[3],'holo'),foil:fbOne(K.foil,L[4],'shine'),scene:fbOne(K.scene,L[5],'stage'),fx:fbOne(K.fx,L[6],'motes'),aura:fbOne(K.aura,L[7],''),
      rar:fbOne(K.rar,L[8],'com'),frame:fbOne(K.frame,L[9],'rookie'),stamp:fbOne(K.stamp,L[10],''),badge:fbOne(K.badge,L[11],''),edge:fbOne(K.edge,L[12],''),shiny:L[13]==='1',ns:fbOne(K.ns,L[14],''),title:RW_TITLES.find(t=>String(t[0])===L[15])?.[1]||''},
    st:P[5].split(';').slice(0,CS_MAXST).map(s=>{const q=s.split(','),m=/^(\d{1,4})(?::(gold|holo|xmas|xgold))?$/.exec(q[0]||'');if(!m||!mon(m[1])||q.length!==5)return null;const v=q.slice(1).map(n=>/^-?\d{1,4}$/.test(n)?+n:0),in_=(x,a,b)=>Math.min(b,Math.max(a,x));
      return [mon(m[1])+(m[2]?':'+m[2]:''),[in_(v[0],6,94),in_(v[1],4,96),in_(v[2]/100,.5,2),in_(v[3],-360,360)]]}).filter(Boolean),
    lv:fbInt(N[0],1,LV_MAX),stars:fbInt(N[1],0,999),n:fbInt(N[2],0,DEX.length),cards:fbInt(N[3],0,99999),tro:fbInt(N[4],0,9999),
    star:fbOne(K.fav,P[7],''),tall:mon(P[8]),hp:[mon(hp[0]),fbInt(hp[1]||'',0,990)],
    best:P[10].split(';').slice(0,3).map(s=>{const q=s.split(',');return q.length===3&&mon(q[1])&&fbPicOk(q[2])?{r:RL.find(r=>r.k===q[0])||RL_NONE,no:mon(q[1]),q:q[2]}:null}).filter(Boolean)};
  return f}

/* ---------- drawing a friend's card with the same code that draws his own ----------
   studio.js reads everything from prof. fbAs() puts the friend's look there for one moment (nothing in between can
   save or wait) and always puts his own back. */
const fbProf=f=>({name:f.name,partner:f.look.partner,fav:f.look.fav,bg:f.look.bg,oldLv:(CARD_TIERS.find(t=>t[1]===f.look.frame)||[1])[0],rw:{claimed:{},title:f.look.title,aura:f.look.aura},
  mart:{spent:0,owned:{},stickers:{},onCard:f.st.map(s=>s[0]),eggs:[],ball:'poke',theme:''},
  card:{style:f.look.style,foil:f.look.foil,scene:f.look.scene,fx:f.look.fx,rar:f.look.rar,frame:f.look.frame,stamp:f.look.stamp,badge:f.look.badge,edge:f.look.edge,shiny:f.look.shiny,st:Object.fromEntries(f.st)}});
function fbAs(f,fn){const p=prof,t=csTry;prof=fbProf(f);csTry=null;try{return fn()}finally{prof=p;csTry=t}}
const fbFront=f=>fbAs(f,()=>{const d=csMake({lv:f.lv,stars:f.stars,next:'',p:1,left:0,stats:[[f.n,'Pokémon',''],[f.cards,'Cards',''],[f.tro,'Trophies','']]});d.querySelector('.tp-xp')?.remove();
  const b=d.querySelector('.cs-foot b'),n=d.querySelector('.pf-name');if(b)b.textContent=`${f.n}/${DEX.length}`;n.className='fb-nm'+(f.look.ns?' ns-'+f.look.ns:'');d.classList.add('fb-front');return d});
const fbType=k=>T[k]?T[k][3]:'';
const fbImg=(b,big)=>`<img src="${esc(fbPic(b.q,big))}" alt="${esc(byNo(b.no).name)} card" onerror="this.onerror=null;this.className='art';this.src='${ART(b.no)}'">`;
function fbBack(f,cls){return fbAs(f,()=>{const d=document.createElement('div'),col=tpCol(),c=csCfg();d.className=`tcard tp-hero cs-card cs-back fb-back ${cls} ${col[1]?'tp-rb':''}`;d.style.setProperty('--tc',col[0]);
  d.innerHTML=`<span class="cs-bk"><i></i>${csFoil(c.foil)}</span><span class="tp-frame"></span><div class="cs-bh"><b>${esc(f.name)}’s best cards</b></div>
   <div class="fb-fan n${f.best.length}">${f.best.map(b=>`<figure>${fbImg(b,1)}<figcaption><i style="color:${b.r.c}">${b.r.s}</i>${esc(byNo(b.no).name)}</figcaption></figure>`).join('')||'<p>No best cards picked yet.</p>'}</div>
   <dl class="fb-dl">${fbFacts(f).slice(0,3).map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><span class="cs-glare" aria-hidden="true"><i></i></span>`;mkEdge(d,c.edge);return d})}
const fbFacts=f=>[['Expert in',f.star?fbType(f.star):'Just starting'],['Tallest Pokémon',f.tall?`${esc(byNo(f.tall).name)}, ${nmM(byNo(f.tall).ht).replace(' ','\u00a0')}`:'None yet'],['Most HP',f.hp[1]?`${esc(byNo(f.hp[0])?.name||'')}, ${f.hp[1]}\u00a0HP`:'None yet'],['Pokémon caught',nmN(f.n)],['Trophies',nmN(f.tro)]];

/* ---------- the book ---------- */
// a small, still picture of a card: scene, partner, frame, name and level
function fbMini(f){return fbAs(f,()=>{const [c,rb]=tpCol(),k=f.look,no=k.partner;
  return `<span class="fb-mini cs-mc tcard tp-hero cf-${k.frame} ${k.edge?'mk-e-'+k.edge:''} ${rb?'tp-rb':''}" style="--tc:${c}"><span class="fb-win">${csScene(k.scene)}</span>${no?`<img src="${k.shiny?ARTS(no,true):ART(no)}" alt="" decoding="async" onerror="this.onerror=null;this.src='${ART(no)}'">`:'<i class="fb-ball"></i>'}<span class="tp-frame"></span><b>${esc(f.name)}</b><small>Level ${f.lv}${f.stars?` ★${f.stars}`:''}</small></span>`})}
const fbMe=()=>fbRead(fbPack(),true);
function fbSlot(f,me){return `<button class="fb-slot" data-fb="${me?'me':f.id}" aria-label="${me?'My card, as friends see it':esc(f.name)+'’s card, level '+f.lv}"><span class="fb-pocket">${fbMini(f)}</span><span class="fb-lab">${me?'My card':'Met '+new Date(f.met+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'2-digit'})}</span></button>`}
async function openFriends(){if(typeof nmLoad==='function')await Promise.race([nmLoad(),wait(1200)]);fbLoad();openSheet(FB_BOOK,fbBookPage)}
function fbBookPage(body){const L=[...FB.list].sort((a,b)=>b.met.localeCompare(a.met)||a.name.localeCompare(b.name)),S=[fbSlot(fbMe(),true),...L.map(f=>fbSlot(f))];
  while(S.length%4)S.push(`<span class="fb-slot none"><span class="fb-pocket"></span><span class="fb-lab"></span></span>`);
  let h='';for(let i=0;i<S.length;i+=4)h+=`<div class="fb-page">${S.slice(i,i+4).join('')}</div>`;
  body.innerHTML=`<p class="sub">${L.length?`${L.length} friend${L.length===1?'’s card is':'s’ cards are'} in your book.`:'Scan a friend’s phone to keep their player card. Yours is already in.'}</p>
   <div class="fb-do"><button class="fb-scan" data-fn="fbScan"><i aria-hidden="true"></i><b>Scan a friend’s card</b></button><button class="fb-show" data-fn="fbCode"><i aria-hidden="true"></i><b>Show my card</b></button></div>
   <div class="fb-book">${h}</div>
   <p class="hint">Swap cards with people you know, when you’re together. The book stays on this device. It isn’t in backups, but you can scan a friend again any time.</p>`;
  body.addEventListener('click',e=>{const b=e.target.closest('[data-fb]');if(!b)return;sfx?.('tap');if(b.dataset.fb==='me')fbCode();else fbOpen(b.dataset.fb)})}

/* ---------- a card he can tilt and turn over ---------- */
function fbHold(box,front,back,opt={}){const W=Math.min(326,innerWidth-48),el=document.createElement('div');el.className='cs-pair fb-pair';front.style.width=back.style.width='100%';el.style.width=W+'px';back.classList.add('cs-back');el.append(front,back);
  box.innerHTML='<div class="fb-air" data-noswipe></div><button class="fb-turn">Turn it over</button>';const air=box.firstChild;air.append(el);
  const E=csLight(el,{spin:true,deg:8});csFollow(E,air,()=>!E.lock);
  const turn=()=>{E.auto=null;E.tr=Math.round(E.tr/180)*180+180;E.tx=E.ty=0;sfx?.('flip');buzz(8);E.wake();opt.onTurn?.(Math.round(E.tr/180)%2!==0)};let p=null;
  air.addEventListener('pointerdown',e=>{p=[e.clientX,e.clientY]});air.addEventListener('pointerup',e=>{if(p&&Math.hypot(e.clientX-p[0],e.clientY-p[1])<8)turn();p=null});box.querySelector('.fb-turn').onclick=turn;
  return {el,air,E,turn}}

/* ---------- show my card: it turns over and the code is on its back ---------- */
function fbCode(){if(!FB.me.nick){fbNick();return}openSheet('Show my card',fbCodePage)}
function fbQr(){const q=qrcode(0,'M');q.addData(fbPack());q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true})}
async function fbCodePage(body){body.innerHTML='<div class="fb-stage"></div><div class="fb-under"></div>';const box=body.querySelector('.fb-stage'),me=fbMe(),back=document.createElement('div');
  back.className='tcard tp-hero cs-card fb-code';back.innerHTML=`<div class="fb-qr" role="img" aria-label="My card code"></div><b>${esc(me.name)}’s card</b>`;
  const H=fbHold(box,fbFront(me),back,{onTurn:b=>{H.E.lock=b;if(b)H.E.lean(0,0)}});
  body.querySelector('.fb-under').innerHTML=`<p class="fb-how">On your friend’s phone, open <b>Trainer</b>, <b>Friends and shop</b>, <b>${FB_BOOK}</b>, then <b>Scan a friend’s card</b>.</p>
   <button class="ghost" data-fn="fbScan">Now scan my friend’s card</button><div class="fb-two"><button class="ghost" data-fn="fbNick">Change my nickname</button><button class="ghost" data-fn="fbPick">Pick my best cards</button></div>
   <details class="fb-what"><summary>What’s in my code?</summary><p>Your nickname, how your card looks, your level, how many Pokémon, cards and trophies you have, your best type, your tallest Pokémon, your highest HP and three best cards.</p><p>It never holds your full name, birthday, photos, drawings or what your cards are worth. The code changes every minute and stops working after ${FB_MINS} minutes.</p></details>`;
  try{await loadLib('vendor/qrcode.js?v=1','qrcode')}catch(e){back.querySelector('.fb-qr').textContent='Couldn’t make the code. Check the internet and try again.';return}
  const put=()=>{if(back.isConnected)back.querySelector('.fb-qr').innerHTML=fbQr()};put();const t=setInterval(()=>{if(!back.isConnected){clearInterval(t);return}if(!document.hidden)put()},60000),vis=()=>{if(!back.isConnected)document.removeEventListener('visibilitychange',vis);else if(!document.hidden)put()};document.addEventListener('visibilitychange',vis);
  await wait(750);if(back.isConnected&&!H.E.tr)H.turn()}
function fbNick(){openSheet('My nickname',body=>{const first=fbName((prof.name||'').trim().split(/\s+/)[0]);
  body.innerHTML=`<p class="sub">This is the name your friends will see. Use your first name or a nickname, not your full name.</p><form class="fb-form"><label class="fl">Nickname<input id="fbNick" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${esc(FB.me.nick||(first==='Trainer'?'':first))}" placeholder="Type a nickname"></label><p class="hint" role="status"></p><button class="cta">Save and show my card</button></form>`;
  body.querySelector('form').onsubmit=e=>{e.preventDefault();const v=fbName(body.querySelector('input').value);if(!v){body.querySelector('.hint').textContent='Type a nickname first.';return}FB.me.nick=v;fbSave();body.querySelector('input').blur();fbDropTo('Show my card');openSheet('Show my card',fbCodePage,{replace:true})}})}
// takes earlier copies of a page out of the pages behind this one, so back never shows it twice
function fbDropTo(title){for(let i=sheetStack.length-2;i>=0;i--)if(sheetStack[i].title===title)sheetStack.splice(i,1)}
function fbPick(){openSheet('My best cards',body=>{const L=fbMine();let sel=fbBest().map(c=>c.q);
  body.innerHTML=L.length?`<p class="sub">Pick up to three for the back of your card.</p><div class="cgrid fb-grid">${L.slice(0,90).map(c=>`<button class="cthumb" data-q="${esc(c.q)}"><img src="${esc(fbPic(c.q))}" alt="" loading="lazy"><span>${esc(c.name)}</span></button>`).join('')}</div>`:'<p class="hint">Add a card with a picture to your Pokédex first.</p>';
  const paint=()=>body.querySelectorAll('[data-q]').forEach(b=>{b.setAttribute('aria-pressed',sel.includes(b.dataset.q))});paint();
  body.addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;const q=b.dataset.q;if(sel.includes(q))sel=sel.filter(x=>x!==q);else{if(sel.length>2)sel.shift();sel.push(q)}FB.me.best=sel;fbSave();sfx?.('tap');buzz(6);paint()})})}

/* ---------- scanning ---------- */
function fbScan(){let told='';const say=t=>{const m=$('#mmScanOv .sc-msg');if(m&&told!==t){told=t;m.textContent=t}};
  qrScan(t=>{const f=fbRead(t);if(f==='old'){say('That code has run out. Ask your friend to open Show my card again.');return false}if(f==='new'){say('Your friend has a newer version. Update your app, then try again.');return false}
    if(!f){say(/^PKDX(M?1):/.test(t)?'That’s a swap code. Ask your friend to tap Show my card.':'That isn’t a friend’s card code.');return false}
    if(f.id===FB.me.id){say('That’s your own card! Point at your friend’s phone.');return false}
    setTimeout(()=>fbMet(f),60);return true},'Point at your friend’s card code')}

/* ---------- a card that has just been scanned ---------- */
function fbMet(f){const had=FB.list.find(x=>x.id===f.id);openSheet(`${f.name}’s card`,async body=>{
    body.innerHTML=`<div class="fb-stage"></div><div class="fb-under"><button class="cta fb-keep">${had?'Update my book':'Keep it in my book'}</button><button class="ghost fb-no">Not now</button></div>`;
    const box=body.querySelector('.fb-stage'),fr=fbFront(f),H=fbHold(box,fr,fbBack(f,'cf-'+f.look.frame));let done=false;
    body.querySelector('.fb-no').onclick=()=>closeSheet();
    body.querySelector('.fb-keep').onclick=()=>{if(done)return;done=true;if(!fbKeep(f)){done=false;return}fbFly(f,H)};
    if(RM)return;H.air.style.transform='scale(.18)';H.E.ry=H.E.tr=360;H.E.lock=true;await wait(220);sfx?.('catch');buzz([12,40,18]);
    await play(900,t=>{const q=springX(t/1000,.62,.08);H.air.style.transform=`scale(${lerp(.18,1,q)})`;H.E.ry=H.E.tr=360*(1-springX(t/1000,.8,0));H.E.draw()});H.air.style.transform='';H.E.ry=H.E.tr=0;H.E.lock=false;H.E.draw();H.E.sweep(1700)})}
function fbKeep(f){const i=FB.list.findIndex(x=>x.id===f.id),o=FB.list[i];if(!o&&FB.list.length>=FB_MAX){toast('Your book is full. Take a card out first.');return false}
  const g={...f,met:o?o.met:fbToday(),seen:fbToday(),was:o?(o.seen===fbToday()&&o.was?o.was:{d:o.seen,lv:o.lv,n:o.n,cards:o.cards}):null};if(o)FB.list[i]=g;else FB.list.push(g);fbSave();return true}
// the card lifts, travels on an arc and turns once. At the edge-on moment the big card becomes the small one
async function fbFly(f,H){const r=H.el.getBoundingClientRect(),i=sheetStack.findIndex(x=>x.title===FB_BOOK);if(i>=0)sheetStack.splice(i+1,Math.max(0,sheetStack.length-i-2));
  let fly=null,A,B;if(!RM){fly=document.createElement('div');fly.className='fb-fly';fly.style.cssText=`width:${r.width}px;height:${r.height}px`;const a=document.createElement('div');a.className='cs-pair';a.append(fbFront(f));const b=document.createElement('span');b.className='fb-pocket';b.innerHTML=fbMini(f);b.hidden=true;fly.append(a,b);A=a;B=b;
    fly.style.transform=`translate(${r.left}px,${r.top}px)`;document.body.append(fly);H.el.style.visibility='hidden'}
  if(i>=0)closeSheet();else openSheet(FB_BOOK,fbBookPage,{replace:true});if(!fly)return;
  await play(260,t=>{const u=t/260;fly.style.transform=`translate(${r.left}px,${r.top-10*HAND(u)}px)`}); // the lift before the throw, while the book comes back in
  const slot=$(`#sheet [data-fb="${f.id}"] .fb-pocket`),s=$('#sheet'),bd=$('#sheet .sh-body');if(!slot){fly.remove();return}
  slot.scrollIntoView({block:'center'});slot.style.visibility='hidden';const q=slot.getBoundingClientRect(),bx=bd.getBoundingClientRect(),dx=s.getBoundingClientRect().left+bd.offsetLeft-bx.left, // the page may still be sliding: aim at where it will stop
    P={x:r.left+r.width/2,y:r.top-10+r.height/2},Q={x:q.left+dx+q.width/2,y:q.top+q.height/2};
  B.style.cssText=`position:absolute;left:50%;top:50%;width:${q.width}px;height:${q.height}px;margin:${-q.height/2}px 0 0 ${-q.width/2}px`;
  await play(720,t=>{const u=HAND(t/720),p=arcPoint(P,Q,u,.2),a=180*u,k=lerp(1,q.width/r.width,u),big=a<90;A.hidden=!big;B.hidden=big;B.style.scale=String(r.width/q.width);
    fly.style.transform=`translate(${p.x-r.width/2}px,${p.y-r.height/2}px) perspective(900px) rotateY(${big?a:a-180}deg) scale(${k})`});
  slot.style.visibility='';fly.remove();sfx?.('pop');buzz(14);if(!RM)slot.animate([{transform:'scale(1.06,.945)'},{transform:'none'}],{duration:SP_MS.drop,easing:SP_CSS.drop})}

/* ---------- a friend's page: hold their card, then see your cards together ---------- */
// lengths he knows, for cards laid end to end (a card is 8.8 cm long)
const FB_LEN=[[.088,'one card','cards'],[2,'a bed','beds'],[4.5,'a car','cars'],[11,'a double-decker bus','double-decker buses'],[25,'a swimming pool','swimming pools'],[105,'a football pitch','football pitches']];
function fbLen(n){const m=n*.088,L=[...FB_LEN].slice(1).reverse(),x=L.find(r=>m/r[0]>=.93);return `${nmN(m,m<10?1:0)} m${x?`, ${Math.round(m/x[0])===1?`about as long as ${x[1]}`:`about ${Math.round(m/x[0])} ${x[2]} long`}`:''}`}
function fbTeam(a,b){const x=a.star,y=b.star,s=[];if(x&&y)s.push(x===y?`You are both ${fbType(x)} experts!`:`A ${fbType(x)} expert and ${/^[AEIOU]/.test(fbType(y))?'an':'a'} ${fbType(y)} expert make a strong team.`);
  if(a.look.partner&&a.look.partner===b.look.partner)s.push(`You both chose ${esc(byNo(a.look.partner).name)} as a partner.`);else if(a.look.fav&&a.look.fav===b.look.fav&&x!==y)s.push(`${fbType(a.look.fav)} is the favourite type of both of you.`);return s.join(' ')}
// only good news: what has gone up since the last scan
function fbNews(f){const w=f.was;if(!w)return '';const up=[[f.lv-w.lv,'level','levels'],[f.n-w.n,'new Pokémon','new Pokémon'],[f.cards-w.cards,'more card','more cards']].filter(u=>u[0]>0).map(([n,o,m])=>`${nmN(n)} ${n===1?o:m}`);return up.length?`${esc(f.name)} has gained ${up.length>1?up.slice(0,-1).join(', ')+' and '+up[up.length-1]:up[0]} since ${fbSay(w.d)}!`:''}
function fbOpen(id){const f0=FB.list.find(x=>x.id===id);if(!f0)return;openSheet(`${f0.name}’s card`,body=>{const f=FB.list.find(x=>x.id===id),me=fbMe();if(!f)return;const nm=esc(f.name),team=fbTeam(me,f),news=fbNews(f),A=fbFacts(me),B=fbFacts(f);
  body.innerHTML=`<div class="fb-stage"></div>${news?`<p class="fb-news">${news}</p>`:''}
   <h3 class="tp-h">Your cards together</h3><div class="fb-sum"><span><b>${nmN(me.cards)}</b><small>You</small></span><i>+</i><span><b>${nmN(f.cards)}</b><small>${nm}</small></span><i>=</i><span class="tot"><b>${nmN(me.cards+f.cards)}</b><small>cards</small></span></div>
   <p class="fb-say">Laid end to end they would stretch ${fbLen(me.cards+f.cards)}. ${team}</p>
   <h3 class="tp-h">Side by side</h3><table class="fb-vs"><thead><tr><th scope="col">You</th><td></td><th scope="col">${nm}</th></tr></thead><tbody>${A.map(([k,v],i)=>`<tr><td>${v}</td><th scope="row">${k}</th><td>${B[i][1]}</td></tr>`).join('')}</tbody></table>
   <button class="fb-swap" data-fn="openMatch"><b>Got spares to swap?</b><span>The Swap finder finds cards you can both use</span></button>
   <p class="hint">You met on ${fbSay(f.met)}.${f.seen!==f.met?` Last scanned on ${fbSay(f.seen)}.`:''} Scan ${nm}’s phone again to update this card.</p><button class="ghost danger fb-out">Take ${nm}’s card out of my book</button>`;
  const H=fbHold(body.querySelector('.fb-stage'),fbFront(f),fbBack(f,'cf-'+f.look.frame));H.E.sweep(1700,500);
  body.querySelector('.fb-out').onclick=e=>{const b=e.currentTarget;if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent=`Tap again to take ${f.name}’s card out`;return}FB.list=FB.list.filter(x=>x.id!==id);fbSave();toast(`${f.name}’s card is out of your book`);closeSheet()}})}

/* ---------- a tile in Trainer > Friends and shop (its place, colours and Pokémon are in trainer.js as pc-friends) ---------- */
if(typeof tpBuild==='function'){const _tbFb=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-friends'))g.insertAdjacentHTML('beforeend','<button class="pcard pc-friends" data-fn="openFriends"><b>Friends’ card book</b><span>Swap player cards with a friend</span></button>');_tbFb()}}
