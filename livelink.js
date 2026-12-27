'use strict';
/* livelink.js: keeps two friends' Pokédexes linked, wherever they are. Database side: links/live.sql.
   HOW TWO PEOPLE LINK UP: a grown-up sends an invitation (a link that works once, for 30 days) → the friend pastes it into their
     own app → the one who sent it is asked "Do you know them?" → yes, and both can see each other's cards from then on.
     If both have Connect on already, showing a code side by side does the same.
   WHAT IS STORED ONLINE, and only once he has connected with somebody: lvData() below is the full list. Nickname, player card,
     cards with a guide price, spares, wish list, this week's counts, and pretend packs sent. NEVER add his full name, birthday,
     photos, drawings, memories, the family sync code or a friend link.
   WHO CAN READ IT: linked friends only. The key is made on this device and only its hash is stored. Unlink stops both sides at
     once, and Turn off deletes everything online.
   THERE IS NO CHAT: nobody can type anything to a friend. Notes on packs are picked from a list (DU_NOTE in duo.js).
   WHAT A FRIEND SENDS IS UNTRUSTED: lvRead() checks every field.
   BATTERY: one request when the app opens or comes back (at most once a minute), one a few seconds after his cards change, and
     every 15 s only while a friend's page is open in front of him. Loads after together.js. Names start lv. */
const LV_KEY='pokedex.live.v1',LV_CAP=1200,LV_KEEP=14*864e5;
let LV={id:'',key:'',on:0,f:{},wait:{},out:[],got:{},won:{},sum:'',code:[],sent:[],ask:[]},lvBusy=null,lvAsked=0,lvPage=null,lvT=0;
try{const s=JSON.parse(localStorage.getItem(LV_KEY)||'{}');LV={...LV,...s}}catch(e){}
const lvSave=()=>{try{localStorage.setItem(LV_KEY,JSON.stringify(LV))}catch(e){toast('This device is full, so friends’ cards could not be saved')}};
const lvHex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>b.toString(16).padStart(2,'0')).join('');
const lvCall=(fn,b)=>rpc(fn,{p_id:LV.id,p_key:LV.key,...b});
if(typeof startFresh==='function'){const _sfLv=startFresh;startFresh=function(){try{if(LV.on)lvCall('live_off',{}).catch(()=>{});LV.on=0;localStorage.removeItem(LV_KEY)}catch(e){}return _sfLv()}}

/* ---------- what is sent ---------- */
const lvMonday=(d=new Date())=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const lvWhole=c=>!c.traded;
// his cards, one row for each different card: picture code, HP, biggest attack, guide price, how many, stars if it is a spare
function lvCards(){const sp=new Map(tgSpares().map(s=>[s.c.id,s.v])),G=new Map();for(const c of nmMine()){const g=G.get(c.id);if(g){g.q++;continue}const k=nmLook(c);G.set(c.id,{id:c.id,no:c.no,rarity:c.rarity||'',name:c.name||byNo(c.no)?.name||'',setId:c.setId||'',number:String(c.number||''),set:c.set||'',img:fbPicCode(c.img),hp:k.hp||0,dm:k.dm||0,p:Math.round(100*(xrGBP(c)||0)),q:1,s:sp.get(c.id)||0,d:c.date||''})}
  return [...G.values()].filter(c=>tgReal(c.no)).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,LV_CAP)}
// new cards this week, counted by type: for the weekly challenge
function lvWeek(){const w=lvMonday(),from=new Date(w+'T00:00:00').getTime(),t={};let n=0,r=0;for(const c of nmMine()){if(!(new Date(c.date||0).getTime()>=from))continue;n++;if(tierOf(c.rarity)!=='c')r++;byNo(c.no)?.types.forEach(k=>t[k]=(t[k]||0)+1)}return {w,n,r,t}}
function lvData(){if(!FB.me.id)fbPack();LV.out=LV.out.filter(o=>Date.now()-o.at<LV_KEEP).slice(-20);
  return {v:1,nick:FB.me.nick||'Trainer',card:fbPack(),team:tgPack(),c:lvCards().map(c=>[c.id,c.no,c.rarity,c.name,c.setId,c.number,c.set,c.img,c.hp,c.dm,c.p,c.q,c.s]),wk:lvWeek(),out:LV.out}}

/* ---------- what arrives ---------- */
const lvTxt=(s,n)=>String(s==null?'':s).slice(0,n*2).replace(/[^\p{L}\p{M}\p{N} &:'’.,!?()+☆★δ-]/gu,'').slice(0,n),lvNum=(v,hi)=>Number.isFinite(+v)?Math.min(hi,Math.max(0,Math.round(+v))):0;
function lvRead(d){if(!d||typeof d!=='object'||d.v!==1||!Array.isArray(d.c))return null;const card=fbRead(d.card,true),team=tgRead(d.team,true);if(!card||!team||card.id!==team.id)return null;
  const c=d.c.slice(0,LV_CAP).map(a=>Array.isArray(a)&&/^[A-Za-z0-9.~_!?-]{1,40}$/.test(a[0])&&tgReal(a[1])?{id:a[0],no:a[1],rarity:lvTxt(a[2],40),name:lvTxt(a[3],40)||byNo(a[1]).name,setId:/^[A-Za-z0-9.-]{0,16}$/.test(a[4])?String(a[4]):'',number:lvTxt(a[5],12),set:lvTxt(a[6],50),img:fbPicOk(a[7])?fbPic(a[7]):'',big:fbPicOk(a[7])?fbPic(a[7],1):'',hp:lvNum(a[8],600),dm:lvNum(a[9],600),p:lvNum(a[10],1e7)/100,q:Math.max(1,lvNum(a[11],999)),s:lvNum(a[12],4)}:null).filter(Boolean);
  const w=d.wk&&typeof d.wk==='object'?d.wk:{},t={};for(const k in T)t[k]=lvNum(w.t?.[k],9999);
  return {card,team,name:team.name,c,wk:{w:fbDay(w.w),n:lvNum(w.n,9999),r:lvNum(w.r,9999),t},out:(Array.isArray(d.out)?d.out:[]).slice(0,20).filter(o=>o&&/^[0-9a-f]{16}$/.test(o.to)&&/^[0-9a-f]{8}$/.test(o.id)&&/^[a-z0-9.~]{2,16}$/i.test(o.set)).map(o=>({to:o.to,id:o.id,set:o.set,note:lvNum(o.note,99),at:lvNum(o.at,1e14)}))}}
const lvMemo=new Map();
// a linked friend, ready to use: their page needs nothing from the internet
function lvFr(sid){const f=LV.f[sid];if(!f)return null;const m=lvMemo.get(sid);if(m&&m.at===f.at)return m.v;const v=lvRead(f.data);if(v)v.sid=sid;lvMemo.set(sid,{at:f.at,v});return v}
const lvBy=fid=>{for(const s in LV.f){const v=lvFr(s);if(v&&v.team.id===fid)return v}return null};
const lvMe=()=>({...lvRead(lvData()),sid:LV.id});

/* ---------- talking to the database ---------- */
async function lvStart(){tgLoad();await Promise.race([nmLoad(),wait(2500)]);if(!LV.id){LV.id=lvHex(8);LV.key=lvHex(16)}if(!LV.on){LV.sum='';LV.on=1}lvSave();await lvPush()}
const lvPic=d=>{const {card,team,...r}=d,cut=s=>s.split('|').filter((_,i)=>i!==1).join('|');return JSON.stringify([cut(card),cut(team),r])}; // the same cards a minute later is not a change
async function lvPush(){if(!LV.on)return;tgLoad();const d=lvData(),s=lvPic(d);let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;h=h+'.'+s.length;if(h===LV.sum)return;await lvCall('live_put',{p_data:d});LV.sum=h;lvSave()}
async function lvPull(){const have={};for(const s in LV.f)have[s]=LV.f[s].at;const r=await lvCall('live_get',{p_have:have}),now=new Set(),news=[];tgLoad();
  for(const l of r.links||[]){if(!/^[0-9a-f]{16}$/.test(l.id))continue;now.add(l.id);if(!l.data)continue;const v=lvRead(l.data);if(!v)continue;const old=lvFr(l.id),was=LV.f[l.id],first=!was;
    const ids=old?new Set(old.c.map(c=>c.id)):null,nw=ids?v.c.filter(c=>!ids.has(c.id)).map(c=>c.id):[];
    LV.f[l.id]={at:l.at,data:l.data,nw:[...new Set([...nw,...(was?.nw||[])])].slice(0,60)};delete LV.wait[l.id];tgKeep(v.team);fbKeep(v.card);if(first)news.push([v,'new']);else if(nw.length)news.push([v,nw])}
  for(const s in LV.wait){if(!LV.wait[s].at)LV.wait[s]={n:'',at:Date.now()};if(Date.now()-LV.wait[s].at>LV_KEEP)delete LV.wait[s]} // nobody is told about a no: the waiting just stops after two weeks
  let gone=0;for(const s in LV.f)if(!now.has(s)){delete LV.f[s];lvMemo.delete(s);gone++}
  const ask=(r.ask||[]).filter(a=>/^[0-9a-f]{16}$/.test(a.id)).map(a=>({id:a.id,name:fbName(a.name)||'Someone'})),old=LV.ask.map(a=>a.id),fresh=ask.filter(a=>!old.includes(a.id)).length,moved=fresh||ask.length!==old.length;
  LV.sent=LV.sent.filter(t=>Date.now()-t<30*864e5).slice(fresh);LV.ask=ask; // one invitation is used up for each new person who asks
  lvSave();lvHome();return {ask,news,changed:news.length+gone+moved}}
async function lvSync(){if(!LV.on||!DEX.length)return null;if(lvBusy)return lvBusy;lvAsked=Date.now();
  lvBusy=(async()=>{try{for(const c of [...LV.code]){const r=await lvCall('live_join',{p_code:c});LV.code=LV.code.filter(x=>x!==c);if(r&&!LV.f[r])LV.wait[r]={n:'',at:Date.now()};lvSave()}await lvPush();const r=await lvPull();lvTell(r);return r}catch(e){return null}finally{lvBusy=null}})();return lvBusy}
// one thing at a time, and only when nothing else is going on
function lvTell(r){if(r.changed&&lvPage?.isConnected)lvPage.lvDraw?.();
  if(r.ask.length){lvIdle(()=>lvAsk(r.ask[0]));return}
  const n=r.news[0];if(!n)return;const [v,w]=n;if(w==='new'){lvIdle(()=>lvHello(v));return}
  const best=v.c.filter(c=>w.includes(c.id)).sort((a,b)=>b.p-a.p||rlOf(b.rarity).n-rlOf(a.rarity).n)[0];if(best&&!lvPage?.isConnected)lvIdle(()=>toast(`${v.name} got ${best.name}${w.length>1?` and ${w.length-1} more`:''}!`))}
function lvIdle(fn){let k=0;(function f(){const sc=$('#scanner');if((busy||open||(typeof catching!=='undefined'&&catching)||document.hidden||$('.dr-ov,.lvreveal,.rw-ov,.tz-found,.fx-cel,#welcome,#splash .sp-card,.du-box')||sc&&!sc.hidden)&&k++<200){setTimeout(f,900);return}fn()})()}
function lvBox(html){$('.du-box')?.remove();const o=document.createElement('div');o.className='du-box';o.innerHTML=`<div class="du-card" role="dialog" aria-modal="true">${html}</div>`;document.body.append(o);if(!RM)o.firstChild.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:SP_MS.lift,easing:SP_CSS.lift});
  o.shut=()=>{if(RM){o.remove();return}o.firstChild.animate([{transform:'none'},{transform:'translateY(110%)'}],{duration:240,easing:'cubic-bezier(.3,0,.8,.15)',fill:'forwards'}).onfinish=()=>o.remove()};return o}
let lvLater=new Set();
function lvAsk(a){const nm=fbName(a.name)||'Someone';if(lvLater.has(a.id)||$('.du-box'))return;const o=lvBox(`<div class="du-ball"></div><h2>${esc(nm)} wants to connect</h2><p>They used your invitation. If you say yes, you’ll see each other’s cards, and they’ll stay up to date.</p><p><b>Is this someone you know in real life?</b></p><button class="cta" data-y="1">Yes, connect with ${esc(nm)}</button><button class="ghost" data-y="0">No, don’t connect</button><button class="ghost" data-y="">Ask me later</button>`);
  o.onclick=async e=>{const b=e.target.closest('[data-y]');if(!b)return;lvLater.add(a.id);if(!b.dataset.y){o.shut();return}const done=()=>{LV.ask=LV.ask.filter(x=>x.id!==a.id);lvSave();lvHome();if(lvPage?.isConnected)lvPage.lvDraw?.()};o.querySelectorAll('button').forEach(x=>{x.disabled=true});
    try{await lvCall('live_answer',{p_who:a.id,p_yes:b.dataset.y==='1'});done();o.shut();if(b.dataset.y==='1'){await lvBusy;await lvSync()}}catch(x){lvLater.delete(a.id);toast('That didn’t go through. Check the internet and try again');o.shut()}}}
function lvHello(v){const o=lvBox(`<div class="fb-stage"></div><h2>You and ${esc(v.name)} are connected!</h2><button class="cta">See what you can do together</button><button class="ghost">Close</button>`),st=o.querySelector('.fb-stage');st.innerHTML=`<span class="du-mini">${fbMini(v.card)}</span>`;sfx?.('catch');buzz([12,40,18]);
  if(!RM)play(900,t=>{const q=springX(t/1000,.62,.08);st.firstChild.style.transform=`perspective(700px) scale(${lerp(.18,1,q)}) rotateY(${360*(1-springX(t/1000,.8,0))}deg)`});
  o.onclick=e=>{const b=e.target.closest('button');if(!b)return;o.shut();if(b.classList.contains('cta'))openDuo(v.team.id)}}

/* ---------- invitations ---------- */
// the name after the code is only there so the page can say who it is from. It is cleaned like every other name
const LV_CODE=/(?:connect\/#|PKDXL)([0-9a-f]{24})(?![0-9a-f])(?:\/([^\s"<>]{1,80}))?/;
const lvFrom=t=>{const m=LV_CODE.exec(String(t||'').slice(0,20000));try{return m&&m[2]?fbName(decodeURIComponent(m[2])):''}catch(e){return ''}};
async function lvInvite(){await lvStart();return lvCall('live_invite',{})}
// ok: what to say. false: could not. null: that isn't an invitation
async function lvUse(t){const m=LV_CODE.exec(String(t||'').slice(0,20000));if(!m)return null;await lvStart();const r=await lvCall('live_join',{p_code:m[1]});if(!r)return false;if(!LV.f[r]){LV.wait[r]={n:lvFrom(t),at:Date.now()};lvSave();lvHome()}lvSync();return r}
async function lvUnlink(fid){const v=lvBy(fid);if(!v)return true;try{await lvCall('live_answer',{p_who:v.sid,p_yes:false})}catch(e){return false}delete LV.f[v.sid];lvMemo.delete(v.sid);lvSave();return true}
async function lvOff(){try{await lvCall('live_off',{})}catch(e){return false}LV={...LV,id:'',key:'',on:0,f:{},wait:{},out:[],sum:'',code:[],sent:[],ask:[]};lvMemo.clear();lvSave();return true}

/* ---------- the one row on Home: only there while something is waiting ----------
   somebody wants to connect → your friend has to say yes → your invitation hasn't been used yet → got an invitation? */
const lvWaits=()=>Object.values(LV.wait).map(w=>w.n||'');
function lvRow(){const a=LV.ask[0],w=lvWaits(),any=Object.keys(LV.f).length;
  if(a)return ['ask',`${a.name} wants to connect!`,'Tap here to say yes'];
  if(w.length)return ['wait',`Waiting for ${w[0]||'your friend'} to say yes`,'It happens next time they open their app'];
  if(LV.sent.length)return ['wait','Waiting for your friend to join','They need to tap the link you sent'];
  return any||!DEX.length?null:['got','Got an invitation?','Tap here to connect with a friend']}
function lvHome(){const at=$('#drHome')||$('#v-home .hm-acts');if(!at)return;const n=lvRow();let b=$('#lvHome');if(!n){b?.remove();return}
  if(!b){b=document.createElement('button');b.id='lvHome';b.onclick=()=>{const k=b.dataset.k;sfx?.('tap');if(k==='ask'){lvLater.delete(LV.ask[0]?.id);if(LV.ask[0])lvAsk(LV.ask[0])}else if(k==='got')lvGot();else openConnect()}}
  const top=(n[0]==='ask'||n[0]==='got'&&window.FRIEND)&&$('#v-home .trainer');if(top){if(top.nextElementSibling!==b)top.after(b)}else if(at.nextElementSibling!==b)at.after(b); // somebody waiting for a yes, or a friend's own copy: under the player card, where it is seen without scrolling
  b.dataset.k=n[0];b.className='lv-home '+n[0];const h=`<i aria-hidden="true"></i><span><b>${esc(n[1])}</b><small>${esc(n[2])}</small></span><span class="chev" aria-hidden="true">›</span>`;if(b._h!==h){b._h=h;b.innerHTML=h}}
{const _rhLv=renderHome;renderHome=function(...a){const r=_rhLv(...a);lvHome();return r}}
// read what was copied, inside the tap (iPhone shows its own Paste button for this), then go straight on with it
async function lvGot(){let t='';try{t=await navigator.clipboard.readText()}catch(e){}openConnect.use=LV_CODE.test(t)?t:'';openConnect.box=!openConnect.use;openConnect()}
// connect/ can hand an invitation straight to a Pokédex in the same browser: it leaves it here with the name of the save it is for
const LV_MINE=window.FRIEND?window.FRIEND.save:/\/kid\//.test(location.pathname)?'kid:':'';
function lvHanded(){let h=null;try{h=JSON.parse(localStorage.getItem('connect.go')||'null');if(!h||h.to!==LV_MINE)return;localStorage.removeItem('connect.go')}catch(e){return}
  if(Date.now()-h.at<6e5&&LV_CODE.test(h.t))lvIdle(()=>{openConnect.use=h.t;openConnect()})}
{const t=setInterval(()=>{if(!DEX.length)return;clearInterval(t);lvHome();if(prof.onboarded)lvHanded()},500)}

/* ---------- when ---------- */
{const _svLv=save;save=function(){_svLv();if(LV.on){clearTimeout(lvT);lvT=setTimeout(lvSync,4000)}}}
const lvBack=()=>{if(LV.on&&!document.hidden&&Date.now()-lvAsked>60000)lvSync()};
document.addEventListener('visibilitychange',lvBack);setTimeout(lvBack,4000);
// while a friend's page is in front of him
function lvWatch(body,draw){body.lvDraw=draw;lvPage=body;if(!LV.on)return;if(Date.now()-lvAsked>15000)lvSync();const t=setInterval(()=>{if(!body.isConnected){clearInterval(t);if(lvPage===body)lvPage=null;return}lvPage=body;if(!document.hidden&&!CALM.idle)lvSync()},15000)}
