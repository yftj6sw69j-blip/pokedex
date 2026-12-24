'use strict';
/* nums.js: number facts. Arthur loves figures, so every catch tells him one surprising thing in numbers.
   Pull odds, luck, power, size, age, set maths, record breakers and "Guess the number".
   JOURNEY (MeFit: one object, no fades): the caught ball rocks shut → the number grows out of its button and counts up →
     it shrinks back into the ball → the ball flies home as before.
   WHERE THE NUMBERS COME FROM
     cardnums.txt  HP, biggest attack, print date and how many cards of each rarity, for every English set (PokemonTCG data).
     dex.txt       height and weight.
     NM_ODDS       pull rates COUNTED by TCGplayer's Authentication Center, as published on pullrates.com, ripmaster.com,
                   tcgvault.io and thepricedex.com (read December 2026). Pokémon publishes no official odds. A set or rarity
                   nobody has counted is left out, and the app then tells him something else. Never put a guess in here.
   PRIVACY: his birthday and height stay in this phone's storage (NM_KEY). They are not synced, backed up or sent.
   BATTERY: every animation here runs once and ends. Loads after tv.js. Names start nm, classes nm-. */

const NM_KEY='pokedex.nums.v1';
let NM={n:0,last:[],bday:'',cm:0,best:0};try{NM={...NM,...JSON.parse(localStorage.getItem(NM_KEY)||'{}')}}catch(e){}
const nmSave=()=>{try{localStorage.setItem(NM_KEY,JSON.stringify(NM))}catch(e){}};
if(typeof startFresh==='function'){const _sfNm=startFresh;startFresh=function(){localStorage.removeItem(NM_KEY);return _sfNm()}}

/* ---------- pull odds: % of packs with at least one, per rarity. n = packs counted ----------
   a+b = the study counted those rarities together. x = one exact card can't be worked out by sharing equally. */
const NM_SV=(n,dr,ur,ir,sir,hr,more={})=>({n,r:{'double rare':dr,'ultra rare':ur,'illustration rare':ir,'special illustration rare':sir,...(hr?{'hyper rare':hr}:{}),...more}});
const NM_ME=(n,dr,ur,ir,sir,mhr,more={})=>({n,r:{'double rare':dr,'ultra rare':ur,'illustration rare':ir,'special illustration rare':sir,...(mhr?{'mega hyper rare':mhr}:{}),...more}});
const NM_ODDS={
  swsh7:{n:8000,r:{'rare holo v':10.56,'rare holo vmax':5.6,'rare ultra':3.88,'rare rainbow':1.14,'rare secret':.91},x:['rare rainbow']},
  swsh10:{n:8000,r:{'rare holo v':12.77,'rare holo vmax+rare holo vstar':3.47,'rare ultra':3.95,'rare rainbow':1.28,'rare secret':.76}},
  swsh10tg:{n:8000,r:{'trainer gallery rare holo':8.48,'rare holo v+rare holo vmax+rare ultra+rare secret':4.1}},
  swsh11:{n:8000,r:{'rare holo v':11.63,'rare holo vmax+rare holo vstar':4.42,'rare ultra':3.9,'radiant rare':5.01,'rare rainbow':1.28,'rare secret':.76}},
  swsh11tg:{n:8000,r:{'trainer gallery rare holo':8.29,'rare holo v+rare holo vmax+rare ultra':3.17,'rare secret':.86}},
  swsh12:{n:8000,r:{'rare holo v':11.55,'rare holo vmax+rare holo vstar':3.72,'rare ultra':3.71,'radiant rare':4.55,'rare rainbow':1.26,'rare secret':.94}},
  swsh12tg:{n:8000,r:{'trainer gallery rare holo':8.25,'rare holo v+rare holo vmax+rare ultra':3.08,'rare secret':.9}},
  swsh12pt5:{n:1900,r:{'rare holo v':12.35,'rare holo vmax+rare holo vstar':5.3,'rare ultra':2.85,'radiant rare':4.55,'rare secret':.75}},
  swsh12pt5gg:{n:1900,r:{'trainer gallery rare holo':22.4,'rare holo v+rare holo vmax+rare holo vstar+rare ultra':12,'rare secret':.8}},
  sv1:NM_SV(8000,13.76,100/15.2,100/13,3.15,100/54.1),sv2:NM_SV(8000,13.72,6.64,7.7,3.17,1.76),sv3:NM_SV(8000,13.61,100/15.1,100/13.2,3.13,100/52.1),
  sv3pt5:NM_SV(1500,13.28,6.44,8.5,3.11,1.94),sv4:NM_SV(8000,15.57,100/15.1,100/13,2.11,100/82),sv4pt5:NM_SV(1500,15.89,6.61,7.22,1.72,1.61,{'shiny rare':25.44,'shiny ultra rare':7.72}),
  sv5:NM_SV(8000,16.83,100/15,100/13,1.17,100/139,{'ace spec rare':5}),sv6:NM_SV(8000,16.93,6.61,7.73,1.17,.68,{'ace spec rare':5.06}),sv7:NM_SV(8000,16.9,6.75,7.79,1.11,.73,{'ace spec rare':4.94}),
  sv8:NM_SV(8000,16.94,100/15,100/13,1.15,100/188,{'ace spec rare':5}),sv8pt5:{n:1200,r:{'double rare':16.51,'ultra rare':7.46,'ace spec rare':4.68,'special illustration rare':2.22,'hyper rare':.56}},
  sv9:NM_SV(8000,20.29,100/15,100/12,1.16,100/137),sv10:NM_SV(8000,19.83,100/16,100/12,1.06,100/149),
  zsv10pt5:{...NM_SV(700,21.11,100/17,100/6,1.25),x:['special illustration rare']},rsv10pt5:{...NM_SV(700,21.11,100/17,100/6,1.25),x:['special illustration rare']},
  me1:NM_ME(5000,20,100/12,100/9,.99,100/1260),me2:NM_ME(5000,20,100/12,100/9,1.25,100/1260),me2pt5:NM_ME(2000,20.37,4.81,11.25,1.44,.19,{'mega attack rare':3.47}),
  me3:NM_ME(3500,20,100/12,100/9,1.23),me4:NM_ME(8500,20.3,8.29,10.66,1.21,100/956),me5:NM_ME(4000,21.02,8.3,11.01,1.25,100/1081),
  me55:{n:3000,r:{'double rare':21.02,'illustration rare':19.72,'special illustration rare':4.88,'futuristic rare':.83}}};
// every ordinary pack has the same number of these: Scarlet & Violet and Mega Evolution 4 and 3, Sword & Shield 5 and 3
const nmFixed=(sid,r)=>r!=='common'&&r!=='uncommon'?0:/^(sv\d|[zr]sv|me\d)/.test(sid)&&!/^me55/.test(sid)?(r==='common'?4:3):/^swsh(\d|1[0-2])$|^swsh12pt5$/.test(sid)?(r==='common'?5:3):0;
const nmRar=r=>String(r||'').toLowerCase().replace(/_/g,' ').replace(/^holo rare (v|vmax|vstar)$/,'rare holo $1').trim();
const nmRarSay=r=>String(r||'').replace(/_/g,' ').toLowerCase().replace(/\b(ex|gx|v|vmax|vstar)\b/g,m=>m==='ex'||m==='gx'?m:m.toUpperCase()).replace(/(^|\s)[a-z]/g,m=>m.toUpperCase());

/* ---------- the numbers file ---------- */
const NMS=new Map(),NM_AL='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';let nmHist=null,nmWait=null;
function nmLoad(){return nmWait=nmWait||fetch('cardnums.txt?v=1').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{t.trim().split('\n').forEach(l=>{const [id,date,tot,rar,nums]=l.split('|');
    NMS.set(id,{date,tot:+tot,rar:Object.fromEntries(rar.split(',').filter(Boolean).map(x=>{const i=x.lastIndexOf(':');return [nmRar(x.slice(0,i)),+x.slice(i+1)]})),nums:nums?nums.split(';').map(g=>{const [pre,lo,hp,dm]=g.split('~');return {pre,lo:+lo,hp,dm}}):[]})})})
  .catch(()=>{nmWait=null})}
function nmLook(c){const s=NMS.get(cardSet(c.setId)),m=/^(.*?)(\d+)$/.exec(cardNum(c.number));if(s&&m)for(const g of s.nums)if(g.pre.toLowerCase()===m[1].toLowerCase()){const i=+m[2]-g.lo;if(i>=0&&i<g.hp.length)return {hp:NM_AL.indexOf(g.hp[i])*10,dm:NM_AL.indexOf(g.dm[i])*10}}
  const ci=typeof CINFO!=='undefined'&&CINFO[c.id];return {hp:ci?ci.hp:0,dm:0}}
// how many cards of every one ever printed (in English) have less of it: k = 'hp' or 'dm'
function nmWorld(k,v){if(!nmHist){nmHist={hp:Array(62).fill(0),dm:Array(62).fill(0),n:0};for(const s of NMS.values())for(const g of s.nums)for(let i=0;i<g.hp.length;i++){const h=NM_AL.indexOf(g.hp[i]);if(!h)continue;nmHist.n++;nmHist.hp[h]++;nmHist.dm[NM_AL.indexOf(g.dm[i])]++}}
  if(!nmHist.n)return null;let lo=0;for(let i=0;i<v/10;i++)lo+=nmHist[k][i];return lo/nmHist.n}
// promo sets run for years under one date, so their date isn't when his card was printed
const nmDate=c=>{const sid=cardSet(c.setId);if(/promo/i.test(c.rarity||'')||/^(basep|np|dpp|hsp|bwp|xyp|smp|swshp|svp|mep)$/.test(sid))return null;const d=NMS.get(sid)?.date;return d?new Date(d+'T12:00:00'):null};

/* ---------- little helpers ---------- */
const nmN=(v,d=0)=>v.toLocaleString('en-GB',{maximumFractionDigits:d});
const nmPct=p=>p>=.995&&p<1?'99%':p>0&&p<.01?'under 1%':Math.round(p*100)+'%'; // never says 100% unless it is all of them
const nmIn=p=>{const v=100/p;return v<9.5&&Math.abs(v-Math.round(v))>.3?nmN(Math.round(v*2)/2,1):nmN(v>=1000?Math.round(v/10)*10:Math.round(v))};
const nmMs=['January','February','March','April','May','June','July','August','September','October','November','December'];
const nmYears=(a,b)=>{let y=b.getFullYear()-a.getFullYear();if(b.getMonth()<a.getMonth()||b.getMonth()===a.getMonth()&&b.getDate()<a.getDate())y--;return y};
const nmS=(n,w)=>`${nmN(n)} ${w}${n===1?'':'s'}`;
const nmBday=()=>{const d=NM.bday&&new Date(NM.bday+'T12:00:00');return d&&!isNaN(d)?d:null};
const nmM=m=>m<1?`${nmN(m*100)} cm`:`${nmN(m,2)} m`;
// each card once, whichever Pokémon numbers it is saved under. Swapped cards count as his
function nmMine(){const seen=new Set(),L=[];for(const n in own)own[n].forEach(c=>{const k=c.id+'~'+(c.copy||0);if(seen.has(k))return;seen.add(k);L.push({...c,no:+n})});return L}

/* ---------- comparing sizes with things he knows (everyday averages) ---------- */
const NM_KG=[[.12,'a banana','bananas'],[.43,'a football','footballs'],[1,'a bag of sugar','bags of sugar'],[2.7,'a house brick','house bricks'],[4.5,'a pet cat','pet cats'],[13,'a bike','bikes'],[30,'a Labrador','Labradors'],[80,'a grown-up','grown-ups'],[190,'a lion','lions'],[480,'a grand piano','grand pianos'],[1300,'a small car','small cars']];
const NM_MT=[[.22,'a football','footballs'],[.3,'a school ruler','school rulers'],[1,'a guitar','guitars'],[2,'a front door','front doors'],[4.4,'a double-decker bus','double-decker buses'],[5.5,'a giraffe','giraffes']];
function nmLike(v,T,how){let best=null;for(const [q,one,many] of T){const r=v/q,n=Math.round(r);if(n<1||n>12)continue;const e=Math.abs(r-n)/r;if(e>.14)continue;const cost=e*3+n*.03;if(!best||cost<best.cost)best={cost,n,one,many}}
  if(!best)return '';return best.n===1?`about the same as ${best.one}`:`about ${best.n} ${best.many}${how?' '+how:''}`}
function nmTallSay(p){const h=NM.cm/100;if(h){const d=Math.round((p.ht-h)*100);if(Math.abs(d)<=2)return 'exactly as tall as you, give or take 2 cm';if(p.ht>=h*1.6)return `${nmN(p.ht/h,1)} times as tall as you`;if(p.ht<=h/1.9)return nmN(h/p.ht,1)==='2'?'you are twice as tall':`you are ${nmN(h/p.ht,1)} times as tall`;return d>0?`${d} cm taller than you`:`${-d} cm shorter than you`}
  return nmLike(p.ht,NM_MT,'on top of each other')}

/* ---------- pull odds ---------- */
function nmOdds(c){const sid=cardSet(c.setId),r=nmRar(c.rarity),S=NMS.get(sid),O=NM_ODDS[sid];if(!r)return null;
  if(O)for(const k in O.r){const G=k.split('+');if(!G.includes(r))continue;const cnt=G.reduce((s,g)=>s+(S?.rar[g]||0),0);return {any:O.r[k],one:cnt&&!O.x?.includes(r)?O.r[k]/cnt:null,cnt,n:O.n,mix:G.length>1,hit:true}}
  const f=nmFixed(sid,r),cnt=S?.rar[r];return f&&cnt?{any:null,one:100*f/cnt,cnt,f,hit:false}:null}

/* ---------- luck: the rare hits he has against what the same number of packs gives on average ----------
   Only sets with counted odds. Ten cards = one pack. hits per pack is the sum of every counted rarity of the set. */
const nmMain=sid=>sid.replace(/(tg|gg)$/,'');
function nmLuck(L=nmMine()){let cards=0,hits=0,exp=0;const per={};for(const k in NM_ODDS)per[nmMain(k)]=(per[nmMain(k)]||0)+Object.values(NM_ODDS[k].r).reduce((a,b)=>a+b,0)/100;
  L.forEach(c=>{const sid=cardSet(c.setId),q=per[nmMain(sid)];if(!q||c.traded)return;cards++;exp+=q/10;if(nmOdds(c)?.hit)hits++});return {cards,packs:cards/10,hits,exp,x:exp>=2?hits/exp:null}}

/* ---------- records ---------- */
const NM_REC=[
  ['heavy','Heaviest','⚖️',c=>byNo(c.no).wt,v=>nmN(v,1)+' kg',1],['light','Lightest','🪶',c=>byNo(c.no).wt,v=>nmN(v,1)+' kg',-1],
  ['tall','Tallest','📏',c=>byNo(c.no).ht,nmM,1],['small','Smallest','🐜',c=>byNo(c.no).ht,nmM,-1],
  ['hp','Most HP','❤️',c=>nmLook(c).hp,v=>v+' HP',1],['hit','Biggest attack','💥',c=>nmLook(c).dm,v=>v+' damage',1],
  ['old','Oldest card','🕰️',c=>+nmDate(c)||0,v=>{const d=new Date(v);return nmMs[d.getMonth()]+' '+d.getFullYear()},-1],
  ['rare','Rarest pull','🍀',c=>{const o=nmOdds(c);return o?.hit&&o.one?100/o.one:0},v=>'1 in '+nmIn(100/v)+' packs',1],
  ['val','Most valuable','💷',c=>PRICES[c.id]?.e?0:gOf(c.id,c)||0,v=>fmtGBP(v),1]];
const nmTop=(L,R)=>{let b=null;for(const c of L){const v=R[3](c);if(v>0&&(!b||(v-b.v)*R[5]>0))b={c,v}}return b};
// records this card has just taken from another Pokémon. Needs a few cards first, or everything would be a record
function nmBroken(c){const L=nmMine().filter(x=>!sameCard(x,c));if(new Set(L.map(x=>x.no)).size<6)return [];
  return NM_REC.map(R=>{if(R[0]==='val'&&!showGBP())return null;const v=R[3](c),b=nmTop(L,R);return v>0&&b&&(v-b.v)*R[5]>0?{R,v,was:b}:null}).filter(Boolean)}

/* ---------- the facts ----------
   {k kind, t small title, b big number, s the sentence, w how surprising 0 to 100} */
function nmFacts(c,p=byNo(c.no)){const F=[],add=(k,t,b,s,w)=>F.push({k,t,b,s,w}),O=nmOdds(c),lk=nmLook(c),mine=nmMine(),L=mine.filter(x=>!sameCard(x,c)),nm=esc(p.name);
  nmBroken(c).forEach(({R,v,was},i)=>add('rec','New record!',R[4](v),`${R[1]==='Rarest pull'?'Your rarest pull':R[1]==='Oldest card'?'Your oldest card':R[0]==='hp'?'The most HP of all your cards':'Your '+R[1].toLowerCase()+(/attack/.test(R[1])?'':/valuable/.test(R[1])?' card':' Pokémon')}! The old record was ${esc(was.c.name)}${R[0]==='old'?', from':' with'} ${R[4](was.v)}.`,100-i));
  if(O?.hit){const kind=O.mix?'a card like this':nmA(nmRarSay(c.rarity));add('odds','How rare is it?','1 in '+nmIn(O.any),`About one pack in every ${nmIn(O.any)} has ${kind}.`,40+Math.min(45,Math.log2(100/O.any)*7));
    if(O.one)add('one','This exact card','1 in '+nmIn(O.one),`About one pack in every ${nmIn(O.one)} has this exact card.`,45+Math.min(40,Math.log2(100/O.one)*4))}
  else if(O?.one)add('one','This exact card','1 in '+nmIn(O.one),`A pack has ${O.f} ${nmRar(c.rarity)} cards and this set has ${O.cnt} different ones. So about one pack in every ${nmIn(O.one)} has this one.`,44);
  if(lk.hp){const H=L.map(x=>nmLook(x).hp).filter(Boolean),w=nmWorld('hp',lk.hp);
    if(H.length>=5){const q=H.filter(h=>h<lk.hp).length/H.length;if(!q)add('hp','Power ranking',lk.hp+' HP','It has the least HP of all your cards. Every team needs a little one!',18);else add('hp','Power ranking',nmPct(q),`Its ${lk.hp} HP beats ${nmPct(q)} of your other cards${w!=null?` and ${nmPct(w)} of every Pokémon card ever printed`:''}.`,q>.5?35+q*45:20)}
    else if(w!=null)add('hp','Power ranking',nmPct(w),`Its ${lk.hp} HP beats ${nmPct(w)} of every Pokémon card ever printed.`,30+w*30)}
  if(lk.dm){const w=nmWorld('dm',lk.dm);if(w!=null&&w>.4)add('hit','Biggest attack',lk.dm+' damage',w>=1?'No Pokémon card has ever hit harder!':`That's a harder hit than ${nmPct(w)} of every Pokémon card ever printed.`,20+w*50)}
  const kg=nmLike(p.wt,NM_KG),mt=nmTallSay(p);
  if(p.wt)add('kg','How heavy?',nmN(p.wt,1)+' kg',kg?`${nm} weighs ${kg}.`:`That's how much ${nm} weighs.`,kg?p.wt>150||p.wt<1?66:46:15);
  if(p.ht)add('ht','How tall?',nmM(p.ht),mt?(mt.startsWith('you are')?`${mt[0].toUpperCase()+mt.slice(1)} as ${nm}.`:`${nm} is ${mt}.`):`That's how tall ${nm} is.`,mt?p.ht>3||p.ht<.35?64:44:15);
  const d=nmDate(c);if(d&&d<new Date()){const y=nmYears(d,new Date()),b=nmBday(),when=`${nmMs[d.getMonth()]} ${d.getFullYear()}`,mo=(new Date().getFullYear()-d.getFullYear())*12+new Date().getMonth()-d.getMonth();let s=`This set came out in ${when}`;
    if(b){if(b>d){const q=nmYears(d,b);s+=q?`, ${nmS(q,'year')} before you were born`:', less than a year before you were born'}else{const a=nmYears(b,d);s+=a?`, when you were ${a}`:', when you were a baby'}}
    add('age','How old is it?',y?nmS(y,'year')+' old':mo>0?nmS(mo,'month')+' old':'Brand new',s+'.',Math.min(80,30+y*4+(b?12:0)))}
  const A=albums().set.find(a=>a.setId===cardSet(c.setId));if(A&&A.tot>=20){const q=A.have/A.tot,n1=Math.round(1/q);add('set','Set maths',`${A.have} of ${A.tot}`,A.p>=1?`That's every card in ${esc(A.name)}!`:`${n1>=2?`You have about 1 in every ${n1} cards from ${esc(A.name)}.`:`You have ${nmPct(q)} of ${esc(A.name)}.`} The next new one takes you from ${nmN(q*100,1)}% to ${nmN((A.have+1)/A.tot*100,1)}%.`,A.p>=1?90:34+(q>.4?25:0))}
  return F.sort((a,b)=>b.w-a.w)}
const nmA=s=>(/^[aeiou]/i.test(s)?'an ':'a ')+s;
// one fact for this catch: the most surprising, but not the kinds he has just had
function nmPick(c,keep){const F=nmFacts(c);if(!F.length)return null;const rank=f=>f.w-(f.k==='rec'?0:[34,24,14,6][NM.last.indexOf(f.k)]||0);
  const f=F.reduce((m,x)=>rank(x)>rank(m)?x:m);if(keep){NM.last=[f.k,...NM.last.filter(k=>k!==f.k)].slice(0,4);nmSave()}return f}

/* ---------- the moment in the catch: the number comes out of the ball ---------- */
// the first number in the text counts up from 0; the last frame is always the exact text
function nmCount(el,txt,ms){const m=/^(1 in )?([\d,.]+)/.exec(txt);if(!m||RM){el.textContent=txt;return Promise.resolve()}const pre=m[1]||'',v=+m[2].replace(/,/g,''),dp=(m[2].split('.')[1]||'').length,rest=txt.slice(m[0].length),yr=/^\d{4}$/.test(m[2]);if(yr||!isFinite(v)){el.textContent=txt;return Promise.resolve()}
  return play(ms,t=>{el.textContent=t>=ms?txt:pre+(v*GLIDE(t/ms)).toLocaleString('en-GB',{minimumFractionDigits:dp,maximumFractionDigits:dp})+rest})}
const nmReal=ms=>new Promise(r=>setTimeout(r,ms)); // reading time is kept even with Reduce Motion on
function nmAsk(c,p){const yr=nmDate(c)?.getFullYear(),hp=nmLook(c).hp,Q=[];
  const opts=(v,fmt,mk)=>{const S=[v];let g=0;while(S.length<3&&g++<40){const x=mk();if(x>0&&!S.some(y=>fmt(y)===fmt(x)||Math.abs(Math.log(x/y))<.16))S.push(x)}return S.length===3?S.sort((a,b)=>a-b).map(x=>({v:x,t:fmt(x),ok:x===v})):null};
  const near=v=>v*Math.pow(2,(Math.random()<.5?-1:1)*(.45+Math.random()*1.1)),kgR=x=>x>=20?Math.round(x):Math.round(x*10)/10;
  if(p.wt)Q.push(['kg',`How heavy is ${esc(p.name)}?`,opts(p.wt,v=>nmN(v,1)+' kg',()=>kgR(near(p.wt)))]);
  if(p.ht)Q.push(['ht',`How tall is ${esc(p.name)}?`,opts(p.ht,nmM,()=>Math.round(near(p.ht)*10)/10)]);
  const O=nmOdds(c);if(O?.hit)Q.push(['odds','How many packs to find one this rare?',opts(Math.round(100/O.any),v=>'1 in '+nmN(v),()=>Math.round(near(100/O.any)))]);
  const G=Q.filter(q=>q[2]);return G.length?G[rnd(G.length)]:null}
async function nmMoment({p,card,L,S,x,y,r}){await Promise.race([nmLoad(),nmReal(1200)]);NM.n++;const guess=NM.n%5===0&&nmAsk(card,p);let f=nmPick(card,!guess);if(guess&&f?.k==='rec'){f=nmPick(card,true)}else if(guess){f=nmFacts(card).find(q=>q.k===guess[0])||f}nmSave();if(!f)return;
  const ask=guess&&f.k!=='rec'?guess:null,el=document.createElement('div');el.className='nm-m'+(f.k==='rec'?' rec':'');el.style.bottom=(innerHeight-(y-r-18))+'px';el.style.setProperty('--c',L.c);el.setAttribute('role','status');
  el.innerHTML=`<span class="nm-t"></span><b class="nm-b"></b><div class="nm-o"></div><p class="nm-s"></p>`;stage.appendChild(el);const q=s=>el.querySelector(s),B=q('.nm-b');
  const fit=()=>{const n=f.b.length;B.style.setProperty('--fs',Math.min(84,(innerWidth-48)/(n*.56))+'px')};
  // grows out of the ball's button: the panel's own bottom middle sits on it
  const grow=()=>play(520,t=>{const q1=springX(t/1000,SP.lift.T,SP.lift.b);el.style.transform=`translateY(${(1-clamp01(q1))*(r+18)}px) scale(${Math.max(0,q1)})`});
  const tapped=ms=>new Promise(res=>{let ok=false;const end=()=>{clearTimeout(t);stage.removeEventListener('pointerdown',go1);res()},go1=()=>{if(ok)end()},t=setTimeout(end,ms);setTimeout(()=>{ok=true},450);stage.addEventListener('pointerdown',go1)});
  if(ask){el.classList.add('ask');q('.nm-t').textContent='Guess the number!';q('.nm-s').textContent=ask[1];q('.nm-o').innerHTML=ask[2].map((o,i)=>`<button data-i="${i}">${o.t}</button>`).join('');sfx?.('pop');
    const pick=new Promise(res=>{const t=setTimeout(()=>res(-1),9000);q('.nm-o').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();clearTimeout(t);res(+b.dataset.i)})});await grow();const i=await pick;
    q('.nm-o').querySelectorAll('button').forEach((b,j)=>{b.disabled=true;if(ask[2][j].ok)b.classList.add('ok');else if(j===i)b.classList.add('no')});const won=i>=0&&ask[2][i].ok;
    if(won){sfx?.('bingo');buzz([20,40,20]);fxBurst(S,x,y-r-90,[L.c,L.c2,'#ffe27a','#ffffff'],30,.8)}else sfx?.('flip');
    q('.nm-t').textContent=won?'You got it!':i<0?'Here\'s the answer':'So close!';q('.nm-s').innerHTML=f.s;await tapped(2600+f.s.length*28)}
  else{q('.nm-t').textContent=f.t;q('.nm-s').innerHTML=f.s;B.textContent=f.b;fit();sfx?.(f.k==='rec'?'level':'pop');const g=grow();const n=nmCount(B,f.b,f.k==='rec'?1000:760);if(f.k==='rec'){buzz([30,40,60]);setTimeout(()=>fxBurst(S,x,y-r-110,['#ffe27a','#ffcf3a','#ffffff',L.c],54,1),RM?0:420)}await g;
    await tapped(1500+f.s.length*34);n.catch?.(()=>{})}
  await play(240,t=>{const q1=EXIT(t/240);el.style.transform=`translateY(${q1*(r+18)}px) scale(${1-q1})`});el.remove()}

/* ---------- on the back of the card: a door to all of its numbers ---------- */
const _bhNm=backHTML;backHTML=function(p){const h=_bhNm(p),o=(own[p.no]||[]).length&&topCard(p.no);if(!o)return h;const F=nmFacts({...o,no:p.no}),a=F.find(f=>f.k==='one'||f.k==='odds'),b=F.find(f=>f.k==='hp'),s=[a?a.b+' packs':'',b?'beats '+b.b+' on HP':''].filter(Boolean).join(' · ')||F.slice(0,2).map(f=>f.b).join(' · ');
  const d=`<button class="vr-door nm-door" data-nums="${p.no}"><span class="vr-di nm-di">#</span><span><b>Number facts</b><small>${s||'Size, age and power'}</small></span><span class="chev">›</span></button>`;
  return h.includes('<button class="vr-door"')?h.replace('<button class="vr-door"',d+'<button class="vr-door"'):h+d};
document.addEventListener('click',e=>{const b=e.target.closest('[data-nums]');if(!b)return;e.stopPropagation();const no=+b.dataset.nums;if(open){closeTile();setTimeout(()=>openNums(no),380)}else openNums(no)},true);

/* ---------- height chart: everything drawn to one scale ---------- */
const nmKid='<svg viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true"><circle cx="20" cy="11" r="11"/><path d="M8 26Q8 24 11 24H29Q32 24 32 26L37 56Q37 60 34 60T31 57L28 40V96Q28 100 24.500 100T21 96V66H19V96Q19 100 15.500 100T12 96V40L9 57Q9 60 6 60T3 56Z"/></svg>';
function nmChart(p){const h=NM.cm/100,top=Math.max(p.ht,h,2)*1.08,H=190,px=m=>Math.max(4,m/top*H).toFixed(1),step=top>12?5:top>5?2:top>2.6?1:.5;let g='';for(let v=step;v<top;v+=step)g+=`<i style="bottom:${v/top*H}px"><em>${nmN(v,1)} m</em></i>`;
  return `<div class="nm-ch" style="height:${H}px" role="img" aria-label="Height chart: ${esc(p.name)} is ${nmM(p.ht)}${h?`, you are ${NM.cm} cm`:''}">${g}<span class="nm-row">
    <span class="nm-fig"><img src="${ART(p.no)}" alt="" style="height:${px(p.ht)}px"></span>${h?`<span class="nm-fig kid" style="height:${px(h)}px;width:${(px(h)*.4).toFixed(1)}px">${nmKid}</span>`:''}<span class="nm-fig dr" style="height:${px(2)}px;width:${(px(2)*.42).toFixed(1)}px"></span></span></div>
    <div class="nm-key"><span><b>${esc(p.name)}</b>${nmM(p.ht)}</span>${h?`<span><b>You</b>${nmM(h)}</span>`:''}<span><b>Front door</b>2 m</span></div>`}

/* ---------- pages ---------- */
function openNums(no){const p=byNo(no);openSheet(p.name+' in numbers',body=>{const draw=()=>{const o=topCard(no);if(!o)return;const c={...o,no},F=nmFacts(c),O=nmOdds(c);
    body.innerHTML=`<div class="nm-top">${o.photo||o.img?`<img src="${o.photo||esc(o.img)}" alt="${esc(o.name)}">`:`<img class="partart" src="${ART(no)}" alt="">`}<span><b>${esc(o.name)}</b><small>${esc(o.set||'')}${o.number?' · '+esc(o.number)+(o.total?'/'+esc(o.total):''):''}</small>${o.rarity?rlChip(o.rarity):''}</span></div>
     <div class="nm-list">${F.map(f=>`<div class="nm-f k-${f.k}"><span class="nm-t">${f.t}</span><b>${f.b}</b><p>${f.s}</p></div>`).join('')}</div>
     <h3 class="tp-h">Height chart</h3>${nmChart(p)}<button class="ghost nm-me">${NM.cm&&NM.bday?'Change my height or birthday':'Add my height and birthday'}</button>
     <p class="hint">${O?.hit?`The pack odds are averages from people who counted more than ${nmN(O.n)} real packs. Pokémon doesn't share official ones, and your packs can always surprise you.`:O?'':nmRar(o.rarity)&&nmRar(o.rarity)!=='promo'?'Nobody has published a proper count of packs for this kind of card, so there are no pack odds for it.':''}</p>`;
    body.querySelector('.nm-me').onclick=()=>openAboutMe()};draw();nmLoad().then(()=>{if(body.isConnected){draw();riseIn(body)}})})}
function openAboutMe(){openSheet('About me',body=>{const max=new Date().toISOString().slice(0,10);body.innerHTML=`<p class="sub">Your facts can then say how old you were when a card came out, and how tall a Pokémon is next to you.</p>
   <label class="fl nm-in">My birthday<input type="date" id="nmB" max="${max}" min="1920-01-01" value="${esc(NM.bday)}"></label><label class="fl nm-in">My height in centimetres<input id="nmH" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="Like 135" value="${NM.cm||''}"></label>
   <button class="cta" id="nmOk">Save</button><p class="hint">This stays on this phone. It isn't shared with other devices.</p>`;
  body.querySelector('#nmOk').onclick=()=>{const b=body.querySelector('#nmB').value,h=body.querySelector('#nmH').value.trim(),cm=Math.round(+h);if(h&&!(cm>=50&&cm<=230)){toast('Type your height in centimetres, like 135');return}if(b&&(b>max||b<'1920')){toast('That birthday doesn\'t look right');return}NM.bday=b;NM.cm=h?cm:0;nmSave();sfx?.('pop');toast('Saved');backSheet()}})}
function openMyNums(){openSheet('My numbers',body=>{const draw=()=>{const L=nmMine(),K=nmLuck(L),rec=NM_REC.filter(R=>R[0]!=='val'||showGBP()).map(R=>({R,b:nmTop(L,R)})).filter(x=>x.b),x=K.x,left=Math.max(0,Math.ceil((2-K.exp)/(K.cards?K.exp/K.cards:.035)));
    body.innerHTML=`<div class="nm-luck"><span class="nm-t">Luck score</span>${x!=null?`<b>${nmN(x,1)}<i>×</i></b><p>You've found <strong>${nmS(K.hits,'big hit')}</strong>. An average collector finds about ${nmN(K.exp,1)} in that many packs. ${x>=1.15?'You\'re luckier than average!':x>=.85?'That\'s right about average.':'Your big ones are still out there!'}</p><span class="nm-bar"><i style="--p:${clamp01(x/2)}"></i><em></em></span><span class="nm-ends"><span>Unlucky</span><span>Average</span><span>Super lucky</span></span>`:`<b>?</b><p>Add about ${nmS(left,'more card')} from newer sets to find out how lucky you are.</p>`}</div>
     <p class="hint">Ten cards count as one pack, in the sets where people have counted the odds. It's fairest if you add every card, not only the shiny ones.</p>
     <button class="cta" data-fn="openGuess">Play Guess the number</button>
     <h3 class="tp-h">Record breakers</h3>${rec.length?`<div class="nm-recs">${rec.map(({R,b})=>`<button class="nm-r" data-nums="${b.c.no}"><img src="${ART(b.c.no)}" alt="" loading="lazy"><span><small>${R[2]} ${R[1]}</small><b>${R[4](b.v)}</b><em>${esc(b.c.name)}</em></span></button>`).join('')}</div>`:'<p class="hint">Add a card to set your first records.</p>'}
     <button class="ghost nm-me">${NM.cm&&NM.bday?'Change my height or birthday':'Add my height and birthday'}</button>`;
    body.querySelector('.nm-me').onclick=()=>openAboutMe()};draw();Promise.all([nmLoad(),Promise.race([waitPrices(ownedIds()),wait(4000)])]).then(()=>{if(body.isConnected){const y=$('#sheet').scrollTop;draw();$('#sheet').scrollTop=y}})})}

/* ---------- Guess the number: five of his own cards, slide to the number, then the card turns over ---------- */
const NM_OF=5;let nmG=null;
const NM_Q={hp:{say:p=>`How much HP does this ${esc(p.name)} card have?`,lo:30,hi:340,snap:v=>Math.round(v/10)*10,fmt:v=>v+' HP',lin:1},kg:{say:p=>`How heavy is ${esc(p.name)}?`,lo:.1,hi:1000,snap:v=>v<10?Math.round(v*10)/10:v<100?Math.round(v):Math.round(v/5)*5,fmt:v=>nmN(v,1)+' kg'},
  ht:{say:p=>`How tall is ${esc(p.name)}?`,lo:.1,hi:20,snap:v=>v<3?Math.round(v*10)/10:Math.round(v*2)/2,fmt:nmM},odds:{say:()=>'How many packs would you open to find a card this rare?',lo:3,hi:1500,snap:v=>v<20?Math.round(v):v<100?Math.round(v/5)*5:Math.round(v/10)*10,fmt:v=>'1 in '+nmN(v)},
  yr:{say:()=>'What year did this card come out?',lo:1999,hi:new Date().getFullYear(),snap:Math.round,fmt:v=>String(v),lin:1,yr:1}};
const nmVal=(q,u)=>q.snap(q.lin?lerp(q.lo,q.hi,u):q.lo*Math.pow(q.hi/q.lo,u));
// closeness: 100 for spot on, 0 when out by a factor of 3 (HP and sizes) or by 10 years
const nmPts=(q,g,a)=>Math.round(100*Math.max(0,1-(q.yr?Math.abs(g-a)/10:Math.abs(Math.log(g/a))/Math.log(3))));
function openGuess(){nmG={i:0,pts:0,xp:0,used:new Set()};openSheet('Guess the number',body=>{body.innerHTML='<p class="hint vt-load">Shuffling your cards…</p>';nmLoad().then(()=>{if(body.isConnected)nmRound(body)})})}
function nmRound(body){const L=nmMine(),pool=L.length>=3?L:shuffle(DEX.filter(p=>p.gen===1).slice()).slice(0,12).map(p=>({no:p.no,name:p.name,id:'dex'+p.no}));let c,k,a,g=0;
  do{c=pool[rnd(pool.length)];const p=byNo(c.no),K=[['kg',p.wt],['ht',p.ht],['hp',nmLook(c).hp],['yr',nmDate(c)?.getFullYear()]],O=nmOdds(c);if(O?.hit)K.push(['odds',100/O.any],['odds',100/O.any]);const q=K.filter(x=>x[1]&&x[0]!==nmG.k);[k,a]=q[rnd(q.length)]}while(nmG.used.has(c.id+k)&&g++<30);
  nmG.used.add(c.id+k);nmG.k=k;const p=byNo(c.no),q=NM_Q[k],pic=c.photo||c.imgL||c.img;let u=.5,done=false;if(k==='odds')a=q.snap(a);
  body.innerHTML=`<div class="qz-top"><span>Round <b>${nmG.i+1}</b> of ${NM_OF}</span><span>Score <b>${nmG.pts}</b></span></div><div class="nm-g"><div class="nm-card ${pic?'':'art'}"><div class="nm-flip"><span class="nm-face">${pic?`<img src="${c.photo||esc(pic)}" alt="">`:`<img src="${ART(c.no)}" alt="">`}</span><span class="nm-back fx-ov"><span class="dr-back"></span></span></div></div>
    <p class="nm-q">${q.say(p)}</p><b class="nm-v">${q.fmt(nmVal(q,u))}</b><input type="range" class="nm-sl" data-noswipe min="0" max="1000" value="500" aria-label="My guess"><div class="nm-sc"><span>${q.fmt(q.lo)}</span><span>${q.fmt(q.hi)}</span></div>
    <button class="cta nm-go">That's my guess</button></div>`;
  const s=x=>body.querySelector(x),fl=s('.nm-flip'),sl=s('.nm-sl'),V=s('.nm-v');fl.style.transform='rotateY(180deg)';sl.style.setProperty('--p',.5);
  sl.addEventListener('input',()=>{u=sl.value/1000;sl.style.setProperty('--p',u);V.textContent=q.fmt(nmVal(q,u))});
  s('.nm-go').onclick=async()=>{if(done)return;done=true;const mine=nmVal(q,u),pts=q.fmt(mine)===q.fmt(a)?100:Math.min(99,nmPts(q,mine,a)),X=PLAY.game;let xp=0;sl.disabled=true;s('.nm-go').remove();nmG.i++;nmG.pts+=pts;
    // the same daily limit as Who's that Pokémon, so games can't outrun real cards
    if(pts>=50){if(X.day!==today()){X.day=today();X.xpToday=0}if(X.xpToday<GAME_CAP){xp=Math.min(pts>=80?GAME_XP:5,GAME_CAP-X.xpToday);X.xpToday+=xp;X.xp=(X.xp||0)+xp;savePlay()}}nmG.xp+=xp;
    sfx?.('flip');await play(620,t=>{fl.style.transform=`rotateY(${180*(1-springX(t/1000,.5,.08))}deg)`});if(!body.isConnected)return;fl.style.transform='';if(pts>=80){sfx?.('bingo');buzz([20,40,20]);const r=s('.nm-card').getBoundingClientRect();fxPop(document.body,r.left+r.width/2,r.top+r.height/2,['#ffe27a','#ffffff','#ff8a5c'],26,.8)}
    V.textContent=q.fmt(a);V.classList.add('ans');const last=nmG.i>=NM_OF;
    s('.nm-g').insertAdjacentHTML('beforeend',`<div class="nm-after"><div class="mask"><span class="qz-res ${pts>=50?'ok':''}">${pts===100?'Spot on!':pts>=80?'So close!':pts>=50?'Good guess!':'That was a tricky one!'} ${pts} points</span></div><div class="mask"><span class="muted">You said ${q.fmt(mine)}${xp?` · +${xp} XP`:''}</span></div><button class="cta">${last?'See my score':'Next card'}</button></div>`);riseIn(s('.nm-after'));if(xp)renderHome();
    s('.nm-after .cta').onclick=()=>last?nmEnd(body):(nmRound(body),riseIn(body));s('.nm-after').scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'})}}
function nmEnd(body){const was=NM.best||0,P=nmG.pts,best=P>was;if(best){NM.best=P;nmSave()}const max=NM_OF*100;
  body.innerHTML=`<div class="qz-end"><div class="lv-badge"><span>SCORE</span><b>${P}</b></div><div class="mask"><span class="pf-name">${P>=max*.85?'Number genius!':P>=max*.65?'Super guesser!':P>=max*.4?'Good going!':'Have another go!'}</span></div><div class="mask"><span class="muted">${P} out of ${max}${best?' · a new best!':` · best ${was}`}${nmG.xp?` · +${nmG.xp} XP`:''}</span></div><button class="cta">Play again</button></div>`;riseIn(body);if(P>=max*.65)sfx?.('level');
  body.querySelector('.cta').onclick=()=>{nmG={i:0,pts:0,xp:0,used:new Set()};nmRound(body);riseIn(body)}}

/* ---------- TV mode: one fact beside each card ---------- */
const nmTvMemo=new Map(),nmKey=c=>c.id+'~'+(c.copy||0);
function nmTv(c,fresh){const k=nmKey(c);if(fresh||!nmTvMemo.has(k)){const f=nmPick(c,fresh);if(!f)return '';nmTvMemo.set(k,f)}const f=nmTvMemo.get(k);return tvM('tv-fact'+(f.k==='rec'?' rec':''),`${f.k==='rec'?'<i>New record!</i> ':''}<b>${f.b}.</b> ${f.s}`)}

/* ---------- Trainer page tiles ---------- */
TP_TILES['pc-nums']=['mine',376,'#3fa0c8','#0b2f47'];TP_TILES['pc-guess']=['play',178,'#35b58a','#083a30'];
const _tbNm=tpBuild;tpBuild=function(){const g=$('#trainerBody .play-grid');if(g&&!g.querySelector('.pc-nums'))g.insertAdjacentHTML('beforeend','<button class="pcard pc-guess" data-fn="openGuess"><b>Guess the number</b><span>HP, weight, odds and more</span></button><button class="pcard pc-nums" data-fn="openMyNums"><b>My numbers</b><span>Records and luck score</span></button>');_tbNm()};
setTimeout(nmLoad,1500);
