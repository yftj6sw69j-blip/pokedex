/* news.js: "What's new". Tells everyone about new things in the app, once, the first time they open it after an update.
   ADDING ONE: put a line at the TOP of NEWS with the next number. That is all: every copy of the app shows it by itself
   (main, /kid/ and friend links), because each keeps its own note of the last number it has shown.
     n number, d date it went live, t name, s one plain sentence for a child, how up to three short things to know,
     at where to find it ("Find it in ..."), pic a picture of the real page: news/<pic>.webp, 468 x 600, made with a pretend
     collection and never a real person's name (leave out for a big Pokémon instead), mon the Pokémon beside it, c light colour,
     k deep colour, go the function that opens it (leave out if there is nothing to open), cam:1 if that is the camera.
   WHO SEES WHAT: somebody brand new sees nothing until something is added after they joined. Somebody who already had the app
     before this file, or has been away a while, sees the newest NW_MAX, and the rest are one tap away. Nothing is sent anywhere, and it can't reach a phone while the app is closed.
   WHEN: on Home, once update.js has checked for a newer version, with nothing open, and no tap for NW_STILL ms.
   JOURNEY (MeFit: one object, no fades): one phone rises onto the stage and stays there. His finger turns the pages: the picture
     inside the phone slides with it, the phone leans into the turn, the light changes colour and the next Pokémon walks in.
     nwFrame(p) draws all of it from one number, how far along he is (1.5 = halfway between the 2nd and 3rd).
   BATTERY: no loops, and nothing is drawn unless he is swiping. It looks for a quiet moment once a second, NW_TRIES times at most, and only if there is news.
   Names start nw, classes nw-. Loads after update.js. */
const NEWS=[
  {n:14,d:'2027-01-01',t:'Play on a tablet too',s:'Your Pokédex now works on a tablet, and your levels, coins and packs come with you.',how:['On the new tablet, tap I already have a Pokédex','Ask a grown-up to type your family code','Play on either one and they stay the same'],at:'the welcome page on your new tablet',pic:'tablet',mon:137,c:'#4f8dff',k:'#0f2a63'},
  {n:13,d:'2026-12-27',t:'Your Pokémon come to life',s:'Your player card now stands in its own 3D world, and your partner can jump right out of it.',how:['Tap your partner to let it out, and stroke it with your finger','Tap the grass to drop a berry','Tap your name to pick up your card and turn it over'],at:'Home',pic:'home',mon:6,c:'#4f8dff',k:'#0f2a63'},
  {n:12,d:'2026-12-27',t:'Connect with a friend',s:'Link your Pokédex with a friend’s and see their newest cards.',how:['See whose cards are worth more, and finish a set together','Win a dream pack each with a new challenge every week','Send them a dream pack with a note'],at:'Trainer, then Friends and shop',pic:'connect',mon:133,c:'#ff6fae',k:'#521238',go:'openConnect'},
  {n:11,d:'2026-12-27',t:'Battle a friend',s:'Your best five cards against theirs, with a new battle every day.',how:['It uses the real HP and attack on your cards','You both see the same battle on your own phones','Then guess their cards while they’re still blurry'],at:'Connect, then your friend',pic:'battle',mon:448,c:'#ff4d5e',k:'#4a0b26',go:'openConnect'},
  {n:10,d:'2026-12-27',t:'Swap finder',s:'Scan a friend’s code and see which cards you could swap.',how:['You both get a Pokémon you don’t have yet','Connected friends see what each card is worth','Tap Team to fill the Pokédex together'],at:'Trainer, then Friends and shop',pic:'swap',mon:370,c:'#2fa7ae',k:'#0a3a40',go:'openMatch'},
  {n:9,d:'2026-12-27',t:'Pocket swap list',s:'Print your swaps, fold them up and take them to school.',how:['Pick up to 12 cards to swap and 12 to look for','Ask a grown-up to print it on one page','Write down the swaps you agree'],at:'Trainer, then Friends and shop',pic:'pocket',mon:225,c:'#d9a51f',k:'#3d2a08',go:'openPocket'},
  {n:8,d:'2026-12-27',t:'Artist trails',s:'See who drew your cards, and collect more by the same artist.',how:['Every artist has an album with your cards and the ones to find','Win bronze, silver and gold badges along each trail','Turn a card over to see who drew it'],at:'Albums, then Artists',pic:'artists',mon:235,c:'#3fb6d9',k:'#0c3347',go:'openArtists'},
  {n:7,d:'2026-12-27',t:'Card symbols',s:'Find out what the stars and shapes on your cards mean.',how:['Tap a symbol to see a real card that has it','See how hard each kind is to find','Learn what the boxes on the paper card list mean'],at:'Trainer, then Explore',pic:'symbols',mon:201,c:'#d9a51f',k:'#3d2a08',go:'openSymbols'},
  {n:6,d:'2026-12-27',t:'Play the card game',s:'Learn the real card game with a coach who explains every step.',how:['Play against the app, or pass the phone to a friend','Your own cards go into your deck first','The Table helper keeps count when you play with real cards'],at:'Trainer, then Play and make',pic:'game',mon:150,c:'#2fae8c',k:'#0a3a35',go:'openCardGame'},
  {n:5,d:'2026-12-27',t:'Sorting pile',s:'Scan your loose cards and get them ready for your binder.',how:['It tells you which two cards to slide each one between','See the binder, page and pocket for every card','Tap All in when a page is finished'],at:'the Add page',pic:'pile',mon:909,c:'#ff7a4a',k:'#4a170c',go:'openSorted'},
  {n:4,d:'2026-12-26',t:'Trainers and energy',s:'Your Trainer and Energy cards get a binder of their own.',how:['Scan a pile to find the ones worth keeping','They fill their own nine pocket pages','Your Pokédex count stays the same'],at:'Trainer, then Explore',pic:'other',mon:133,c:'#d98a4a',k:'#43200c',go:'openOther'},
  {n:3,d:'2026-12-26',t:'Card Lens',s:'Point the camera at a card and a label sticks to it.',how:['See its name, how rare it is and what it is worth','Find out if you need it or already have it','Nothing is added until you tap Catch it'],at:'the Add page',pic:'lens',mon:25,c:'#ff6fae',k:'#521238',go:'openLens',cam:1},
  {n:2,d:'2026-12-26',t:'Nine Pocket',s:'A number puzzle you play with cards, with a new one every day.',how:['Put nine cards on a page so the rows and columns score','Match types, climb the numbers or make an exact hundred','Your first two star page each day wins a dream pack'],at:'Trainer, under Favourites',pic:'nine',mon:196,c:'#a066f0',k:'#2a1458',go:'openNine'},
  {n:1,d:'2026-12-26',t:'My Card Book',s:'Your year of cards, made into a real book.',how:['Turn the pages on your phone','Add your own photos','Ask a grown-up to help you print it and keep it'],at:'Trainer, then My awards',pic:'book',mon:480,c:'#3f6bff',k:'#101f5c',go:'openYearbook'}];
const NW_KEY='pokedex.news.v1',NW_MAX=5,NW_STILL=1500,NW_TRIES=30;
const NW={t:0,tries:0,tap:0,checked:false,top:Math.max(...NEWS.map(x=>x.n))};
const nwRead=()=>{try{const v=localStorage.getItem(NW_KEY);return v===null?null:+v||0}catch(e){return NW.top}}; // no storage: stay quiet, or it would show every time
const nwKeep=()=>{try{localStorage.setItem(NW_KEY,NW.top)}catch(e){}};
const nwNew=()=>{const s=nwRead();return NEWS.filter(x=>x.n>(s||0)).slice(0,NW_MAX)};
const nwDay=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long'});
const nwTile=x=>`<button class="pcard tp-tile wide has-mon nw-t" data-nw="${x.n}" style="--c:${x.c};--d:${x.k}"><img class="tp-mon" src="${ART(x.mon)}" alt="" decoding="async" onerror="this.remove()"><b>${x.t}</b><span>${x.s}</span></button>`;
async function nwGo(n){const x=NEWS.find(y=>y.n==n),f=x&&window[x.go];if(typeof f!=='function')return;if(x.cam)await closeSheet(true);f()} // the camera is its own layer: put this page away first
const nwRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),nwMix=(a,b,u)=>{const A=nwRGB(a),B=nwRGB(b);return `rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],u)))})`};

/* ---------- the big pages, one for each new thing ---------- */
function openNews(list){if(!Array.isArray(list))return openOlder();const L=list,N=L.length;let at=0,met=false;nwKeep(); // at: come back to the same page after trying something
  openSheet("What's new",body=>{
    body.innerHTML=`<div class="nw"><div class="nw-stage" aria-hidden="true"><div class="nw-rise"><div class="nw-ph"><div class="nw-strip">${L.map(x=>x.pic?`<span><img src="news/${x.pic}.webp?v=1" alt="" onerror="this.remove()"></span>`:`<span class="nw-big"><img src="${ART(x.mon)}" alt=""></span>`).join('')}</div></div></div>
      ${L.map(x=>`<img class="nw-mon" src="${ART(x.mon)}" alt="" ${x.pic?'':'hidden'} onerror="this.remove()">`).join('')}</div>
     <div class="nw-deck" tabindex="0" aria-label="New things, swipe for the next one">${L.map((x,i)=>`<section class="nw-pg" aria-label="${i+1} of ${N}"><div class="nw-tx"><small>New on ${nwDay(x.d)}</small><h3><span class="mask"><span>${x.t}</span></span></h3><p>${x.s}</p>
       ${x.how?`<ul>${x.how.map(h=>`<li>${h}</li>`).join('')}</ul>`:''}${x.at?`<div class="nw-at">Find it in <b>${x.at}</b></div>`:''}</div></section>`).join('')}</div>
     <div class="nw-foot">${N>1?`<div class="nw-dots" aria-hidden="true">${L.map(()=>'<i></i>').join('')}<b></b></div>`:''}<div class="nw-btns"><button class="nw-try">Try it</button><button class="cta nw-next"></button></div><button class="nw-old">See everything that's been added</button></div></div>`;
    const q=s=>body.querySelector(s),deck=q('.nw-deck'),stage=q('.nw-stage'),strip=q('.nw-strip'),ph=q('.nw-ph'),dot=q('.nw-dots b'),mons=[...body.querySelectorAll('.nw-mon')],nx=q('.nw-next'),ty=q('.nw-try');let raf=0;
    const frame=()=>{raf=0;const W=deck.clientWidth;if(!W)return;const p=Math.max(0,Math.min(N-1,deck.scrollLeft/W)),i=Math.min(N-1,Math.floor(p)),f=p-i,b=L[Math.min(N-1,i+1)],lean=Math.sin(Math.PI*f)**2; // no speed at either end, so it never jerks
      stage.style.setProperty('--c',nwMix(L[i].c,b.c,f));stage.style.setProperty('--k',nwMix(L[i].k,b.k,f));
      strip.style.transform=`translateX(${-100*p/N}%)`;ph.style.transform=`rotate(${-6*lean}deg) scale(${1-.06*lean})`; // 6% squeeze, the house anticipation size
      mons.forEach((m,j)=>{const d=j-p;m.style.visibility=Math.abs(d)<1?'visible':'hidden';m.style.transform=`translate(${d*W*.75}px,${-.2*W*.75*Math.sin(Math.PI*Math.min(1,Math.abs(d)))}px)`}); // an arc 20% of the way high
      if(dot)dot.style.transform=`translateX(${p*16}px)`; // 8 px dot + 8 px gap
      const n=Math.round(p);if(n!==at||!nx.textContent){at=n;nx.textContent=n<N-1?'Next':'Done';ty.hidden=!L[n].go}};
    deck.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(frame)},{passive:true});
    deck.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();to(at+d)}});
    const to=n=>deck.scrollTo({left:n*deck.clientWidth,behavior:RM?'auto':'smooth'});
    nx.onclick=()=>{sfx?.('tap');if(at<N-1)to(at+1);else closeSheet()};ty.onclick=()=>nwGo(L[at].n);q('.nw-old').onclick=()=>openOlder();
    const rise=q('.nw-rise');if(!met&&!RM)rise.style.transform='translateY(110%)';
    requestAnimationFrame(async()=>{deck.scrollLeft=at*deck.clientWidth;frame();if(met||RM)return;met=true; // it is hidden until now, so there was nothing to measure
      const m=mons[at],M=m&&m.style.transform;if(m)m.style.transform='translateX(60vw)';
      await Promise.race([strip.querySelector('img')?.decode?.().catch(()=>{}),wait(1200)]);
      await play(1000,t=>{rise.style.transform=`translateY(${110*(1-springX(t/1000,SP.settle.T,.05))}%)`;if(m&&!raf&&deck.scrollLeft===at*deck.clientWidth)m.style.transform=`translateX(${60*(1-springX(Math.max(0,t-200)/1000,SP.lift.T,SP.lift.b))}vw)`}); // the Pokémon follows 6 frames later
      rise.style.transform='';frame()})})}

/* ---------- everything so far, newest first ---------- */
function openOlder(){const days=[...new Set(NEWS.map(x=>x.d))];nwKeep();
  openSheet('Everything new',body=>{body.innerHTML=days.map(d=>`<h3 class="tp-h">${nwDay(d)}</h3><div class="nw-l">${NEWS.filter(x=>x.d===d).map(nwTile).join('')}</div>`).join('');
    body.querySelectorAll('[data-nw]').forEach(b=>b.addEventListener('click',()=>openNews(NEWS.filter(x=>x.n==b.dataset.nw))));
    if(typeof siWatch==='function')siWatch(body,'.nw-t')})}
function nwRow(){return `<button class="album door" data-fn="openNews"><div class="ic dic dic-news" aria-hidden="true"></div><div class="tx"><div class="t1">What's new</div><div class="t2">See the newest things in the app</div></div><span class="chev" aria-hidden="true">›</span></button>`}

function nwTick(){clearTimeout(NW.t);if(document.hidden||NW.tries++>=NW_TRIES)return;const again=()=>{NW.t=setTimeout(nwTick,1000)};
  if(!DEX.length)return again(); // still loading: his profile isn't known yet
  if(nwRead()===null&&!prof.onboarded){nwKeep();return} // brand new: all of it is new to them, so there is nothing to announce
  const L=nwNew();if(!L.length)return;
  if((!NW.checked&&Date.now()-NW.from<6000)||cur!==0||busy||updBusy()||$('#updPill')||Date.now()-NW.tap<NW_STILL)return again();
  openNews(L)}
function nwLook(){NW.tries=0;NW.from=Date.now();NW.from=Date.now();clearTimeout(NW.t);NW.t=setTimeout(nwTick,1000)}
document.addEventListener('pointerdown',()=>{NW.tap=Date.now()},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)nwLook()});
// update.js asks for a newer version 1.5 s after opening and may reload: let it answer first, or go on after 6 s if it can't
{const _ucNw=updCheck;updCheck=async function(a){NW.checked=false;const r=await _ucNw(a);if(r!==true)NW.checked=true;return r}} // true: a newer version is on its way, and that one tells the news
nwLook();
