/* value.js: how rare is this print, and roughly what is it worth?
   Rarity is a coloured strip; value is coins (🪙 1 to 5) plus "about £X" (Matt: he sees both;
   grown-ups can hide the £ in the Grown-ups corner). Prices: what the card has been selling for on Cardmarket (EUR),
   falling back to TCGplayer market (USD), changed to £ at the day's rate. Guides only, near-mint copies.
   Every page reads the same figure from PRICES, so one card never shows two prices.
   Motion (MeFit): the value row rises in behind a mask when the price arrives; nothing fades. */

const PRICE_KEY='pokedex.price.v1',FX_KEY='pokedex.fx.v1';
// pounds for a euro and a dollar: the European Central Bank's rate, looked up once a day. These two are only the starting point (December 2026)
let EUR_GBP=.84,USD_GBP=.78,FXR={};
const fxUse=x=>{if(x?.e>.7&&x.e<1.05)EUR_GBP=x.e;if(x?.u>.55&&x.u<1)USD_GBP=x.u}; // a daft number is ignored
try{FXR=JSON.parse(localStorage.getItem(FX_KEY)||'{}');fxUse(FXR)}catch(e){}
const pGet=async u=>{try{const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);try{const r=await fetch(u,{signal:c.signal});return r.ok?await r.json():r.status===404?0:null}finally{clearTimeout(t)}}catch(e){return null}}; // null = no answer, 0 = not there
let _fxP=null;const fxLoad=()=>Date.now()-(FXR.t||0)<864e5?Promise.resolve():_fxP=_fxP||Promise.all(['eur','usd'].map(b=>pGet(`https://api.frankfurter.dev/v2/rate/${b}/gbp`))).then(([e,u])=>{
  FXR=e?.rate&&u?.rate?{e:e.rate,u:u.rate,t:Date.now()}:{...FXR,t:Date.now()-828e5};fxUse(FXR);_fxP=null;try{localStorage.setItem(FX_KEY,JSON.stringify(FXR))}catch(x){}}); // no answer: ask again in an hour
let PRICES={};try{PRICES=JSON.parse(localStorage.getItem(PRICE_KEY)||'{}')}catch(e){}
const cmMid=(...v)=>{const L=v.filter(x=>typeof x==='number'&&x>0).sort((a,b)=>a-b);return L.length===2?(L[0]+L[1])/2:L[L.length>>1]};
function gbpOf(c){const cm=c.cardmarket?.prices,tp=c.tcgplayer?.prices,ok=v=>typeof v==='number'&&v>0;
  // Cardmarket first (UK/EU): the middle one of its trend, 7 day and 30 day prices. The trend alone jumps about when few copies
  // sell (it was over 20% out for 8 of 85 cards checked). Then its other averages, TCGplayer (US) and Cardmarket's lowest listing
  const e=cm&&(cmMid(cm.trendPrice,cm.avg7,cm.avg30)||[cm.averageSellPrice,cm.avg1,cm.reverseHoloTrend].find(ok)),us=tp&&['normal','holofoil','unlimitedHolofoil','unlimited'].map(k=>tp[k]).map(x=>x&&[x.market,x.mid].find(ok)).find(ok);
  // Cardmarket sometimes files a rare print's sales under the common card (151 Charmander: 140 euros there, 26 cents in the
  // US). Over £5 and more than 20 times the US price is that mix-up, so the US price is used
  const mixed=e&&us&&e*EUR_GBP>5&&e*EUR_GBP>us*USD_GBP*20;if(e&&!mixed)return Math.round(e*EUR_GBP*100)/100;
  // TCGplayer: the ordinary print's price, not the 1st edition or reverse holo one
  if(tp){const pick=['normal','holofoil','unlimitedHolofoil','unlimited'].map(k=>tp[k]).find(x=>x&&[x.market,x.mid].find(ok))||Object.values(tp).find(x=>x&&[x.market,x.mid,x.low].find(ok));
    const v=pick&&[pick.market,pick.mid,pick.low].find(ok);if(v)return Math.round(v*USD_GBP*100)/100}
  if(cm&&ok(cm.lowPrice))return Math.round(cm.lowPrice*1.2*EUR_GBP*100)/100;
  return null}
/* separate prices for each version of the same card: n normal/holo, r reverse holo, f 1st edition */
function variantsOf(c){const cm=c.cardmarket?.prices,tp=c.tcgplayer?.prices||{},ok=v=>typeof v==='number'&&v>0,u=x=>x&&[x.market,x.mid].find(ok),out={};
  const usd=(k,...ks)=>{for(const t of ks){const v=u(tp[t]);if(v){out[k]=Math.round(v*USD_GBP*100)/100;return}}};
  usd('f','1stEditionHolofoil','1stEditionNormal','1stEdition');usd('r','reverseHolofoil');usd('n','normal','holofoil','unlimitedHolofoil','unlimited');
  const er=cm&&cmMid(cm.reverseHoloTrend,cm.reverseHoloAvg7,cm.reverseHoloAvg30);if(er)out.r=Math.round(er*EUR_GBP*100)/100;
  return Object.keys(out).length?out:null}
const VER_NAME={n:'Normal',r:'Reverse holo',f:'1st edition'};
// the price for the version he actually has (ticked 1st edition or reverse holo), else the normal price
function cardGBP(id,card){const P=PRICES[id];if(!P)return {g:undefined};const oc=card||ownedCard(id),sp=oc&&typeof spOf==='function'?spOf(oc):[],v=P.v||{};
  if(sp.includes('first')&&v.f)return {g:v.f,ver:'f',est:!!v.fe};if(sp.includes('reverse')&&v.r)return {g:v.r,ver:'r'};
  if(sp.includes('first')&&P.g!=null&&!v.f)return {g:Math.round(P.g*3*100)/100,ver:'f',est:true}; // no 1st edition price listed: rough ×3
  return {g:P.g,est:!!P.e}}
const gOf=(id,card)=>cardGBP(id,card).g;
/* when no shop has a price yet (brand-new sets, double rares…), give a rough estimate from the rarity
   and how old the set is. Shown as "about £X · estimate" so nobody mistakes it for a real price. */
const EST_GBP=[[/special illustration/i,15],[/hyper|rainbow|secret|gold|crown/i,8],[/shiny ultra/i,4],[/illustration/i,4],[/amazing/i,3],
  [/ultra|full art|vmax|vstar/i,3],[/ace spec/i,1.5],[/radiant|shiny/i,1.5],[/double|holo v|\bv\b|\bex\b|\bgx\b|break|prime|legend|star/i,1],
  [/promo/i,1],[/holo/i,.5],[/rare/i,.25],[/uncommon/i,.1],[/common/i,.05]];
function estOf(rarity,setId){const r=rarity||'';const hit=EST_GBP.find(x=>x[0].test(r));if(!hit)return null;let g=hit[1];const sid=setId||'';
  if(/^(base|gym|neo|si1|lc|ecard)/.test(sid)&&/rare|holo/i.test(r))g*=8;else if(/^(ex\d|pop|np|dp|pl)/.test(sid)&&/rare|holo/i.test(r))g*=3;
  return Math.round(g*100)/100}
const ownedCard=id=>{for(const n in own){const c=own[n].find(x=>x.id===id);if(c)return c}return null};
let _psT=0;function priceSet(id,g,est,v){PRICES[id]=est?{g,t:Date.now(),e:1}:{g:g==null?null:g,t:Date.now(),...(v?{v}:{})};clearTimeout(_psT);_psT=setTimeout(()=>{try{localStorage.setItem(PRICE_KEY,JSON.stringify(PRICES))}catch(e){}},400)}
// everything is checked again after a day (the shops' figures change daily). s = came through priceCards below
const priceFresh=id=>!!PRICES[id]?.s&&Date.now()-PRICES[id].t<864e5;
const priceReal=id=>PRICES[id]&&PRICES[id].g!=null&&!PRICES[id].e;
const priceOne=(id,g)=>priceReal(id)?PRICES[id].g:g; // pages with their own list of prices show the shared one when there is one

// rarity colour bands
const RAR_BANDS=[['gold',/illustration|secret|hyper|rainbow|shiny|gold|crown|ace spec/i,'Super rare'],['purple',/ultra|double|holo v|vmax|vstar|\bex\b|\bgx\b|amazing|radiant|legend|break|prime|star/i,'Ultra rare'],
  ['teal',/promo/i,'Promo'],['blue',/holo|rare/i,'Rare'],['green',/uncommon/i,'Uncommon'],['grey',/common/i,'Common']];
function rarBand(r){r=r||'';const b=RAR_BANDS.find(x=>x[1].test(r));return b?{k:b[0],l:b[2]}:{k:'grey',l:r?r:'Unknown'}}
const coinsOf=g=>g==null?0:g<.5?1:g<2?2:g<10?3:g<40?4:5;
const showGBP=()=>prof.showPrice!==false;
const fmtGBP=g=>g==null?'no price yet':g<1?Math.round(g*100)+'p':'£'+(g<100?g.toFixed(2):Math.round(g).toLocaleString('en-GB'));
function valueHTML(rarity,id,g,card){const b=rarBand(rarity);let est=false,ver='';const own0=g!==undefined;if(priceReal(id))g=undefined;if(g===undefined){const cg=cardGBP(id,card);g=cg.g;est=!!cg.est;ver=cg.ver||''}const known=PRICES[id]||g!=null;
  if(known&&g==null){const oc=ownedCard(id);g=estOf(rarity||oc?.rarity,oc?.setId||String(id||'').split('-')[0]);est=g!=null}const n=coinsOf(g);
  const val=!known?'<em class="vl-wait">checking value…</em>':g==null?'<em>Value: not known yet</em>':
    `<span class="vl-coins" aria-label="Value ${n} of 5">${'🪙'.repeat(n)}<i>${'🪙'.repeat(5-n)}</i></span>${showGBP()?`<b class="vl-gbp">about ${fmtGBP(g)}${ver?` <small class="vl-est vl-ver">${VER_NAME[ver]}</small>`:''}${est?' <small class="vl-est">estimate</small>':''}</b>`:''}`;
  return `<span class="vl rb-${b.k}" ${rarity?`style="--rb:${rlOf(rarity).c}"`:''} data-pv="${esc(id||'')}"${!known||est&&!ver||own0&&!priceReal(id)?' data-pw':''}><span class="vl-r"><i></i>${esc(b.l)}</span><span class="vl-v">${val}</span></span>`}

/* ---------- finding prices: the one way in, for real cards and dream cards alike ----------
   TCGdex is asked first, one card at a time, by set and number. The Pokémon TCG API has no prices at all for several new sets
   (Ascended Heroes, 30th Celebration…) and turned down more than half of our requests when this was written (December 2026),
   so it is only asked about what is left. Then a rough guess from the rarity, marked "estimate". */
const TDX_SETS={}; // each set's card list from TCGdex: number → its id there
// → [language, TCGdex id], 0 when TCGdex doesn't have the card, null when it didn't answer
function tdxIdOf(id){const w=/^tdx-(en|ja|zh-tw)-(.+)$/.exec(id);if(w)return Promise.resolve([w[1],w[2]]);const m=/^(.+)-([^-]+)$/.exec(id);if(!m||typeof mvTdx!=='function')return Promise.resolve(null);
  TDX_SETS[m[1]]=TDX_SETS[m[1]]||pGet(`https://api.tcgdex.net/v2/en/sets/${encodeURIComponent(mvTdx(m[1]))}`).then(d=>{if(!d?.cards){delete TDX_SETS[m[1]];return d===0?0:null}return Object.fromEntries(d.cards.map(c=>[cardNum(c.localId).toLowerCase(),c.id]))});
  return TDX_SETS[m[1]].then(M=>{const t=M&&M[cardNum(m[2]).toLowerCase()];return t?['en',t]:M===null?null:0})}
// TCGdex's prices in the shape gbpOf reads, so both libraries go through the same rules
function tdxShape(d){const p=d.pricing,c=p?.cardmarket,t=p?.tcgplayer,N={'normal':'normal','holofoil':'holofoil','unlimited':'unlimited','unlimited-holofoil':'unlimitedHolofoil','reverse-holofoil':'reverseHolofoil','1st-edition':'1stEdition','1st-edition-normal':'1stEditionNormal','1st-edition-holofoil':'1stEditionHolofoil'},tp={};
  for(const k in N)if(t?.[k])tp[N[k]]={market:t[k].marketPrice,mid:t[k].midPrice,low:t[k].lowPrice};
  return {...(c?{cardmarket:{prices:{trendPrice:c.trend,avg7:c.avg7,avg30:c.avg30,averageSellPrice:c.avg,avg1:c.avg1,lowPrice:c.low,reverseHoloTrend:c['trend-holo'],reverseHoloAvg7:c['avg7-holo'],reverseHoloAvg30:c['avg30-holo']}}}:{}),...(Object.keys(tp).length?{tcgplayer:{prices:tp}}:{})}}
// put a library's answer away. x = TCGdex's id: the same card can be saved under two ids, and both get the price
function priceKeep(id,c,x,d){const g=gbpOf(c);if(g==null)return false;const v=variantsOf(c)||{},p=c.cardmarket?.prices||{};
  // Base Set: Cardmarket sells 1st Edition and shadowless copies as one item, apart from the ordinary card. Nearer than a guess, but still an estimate
  if(!v.f){const a=d?.variants_detailed||[],f=a.find(y=>y.stamp?.length===1&&y.stamp[0]==='1st-edition'&&y.pricing?.cardmarket?.idProduct&&y.pricing.cardmarket.idProduct!==d.pricing?.cardmarket?.idProduct),q=f&&gbpOf(tdxShape(f));if(q>g){v.f=q;v.fe=1}}
  priceSet(id,g,false,Object.keys(v).length?v:undefined);const P=PRICES[id];P.s=1;if(x)P.x=x;const now=p.trendPrice||p.avg7;if(now&&p.avg30)P.ch=Math.round((cmMid(p.trendPrice,p.avg7)-p.avg30)/p.avg30*1000)/1000;
  if(x)for(const k in PRICES)if(k!==id&&PRICES[k].x===x)PRICES[k]={...P};return true}
const _prP=new Map(); // cards being looked up right now
async function priceCards(ids,step){ids=[...new Set(ids)].filter(id=>id&&!/^manual-|^t\d|^x\d/.test(id));const wait4=ids.map(id=>_prP.get(id)).filter(Boolean),L=ids.filter(id=>!_prP.has(id)&&!priceFresh(id));
  if(L.length){const job=(async()=>{await fxLoad();const left=[],down=new Set(),Q=[...L];let n=0;
    const one=async id=>{const t=await tdxIdOf(id),d=t&&await pGet(`https://api.tcgdex.net/v2/${t[0]}/cards/${encodeURIComponent(t[1])}`);
      if(!(d&&priceKeep(id,tdxShape(d),t.join('/'),d))){left.push(id);if(t===null||t&&!d)down.add(id)}if(step&&++n%20===0)step()};
    await Promise.all(Array.from({length:8},async()=>{while(Q.length)await one(Q.shift())}));
    const R={},ask=left.filter(id=>!/^tdx-/.test(id));
    for(let i=0;i<ask.length;i+=20){const q=ask.slice(i,i+20).map(id=>`id:"${id}"`).join(' OR ');let j=null;for(let a=0;a<3&&!j;a++){if(a)await new Promise(r=>setTimeout(r,900*a));j=await pGet(`${TCG}?q=${encodeURIComponent(q)}&pageSize=50&select=id,rarity,cardmarket,tcgplayer`)}
      if(!j)break;(j.data||[]).forEach(c=>{R[c.id]=c.rarity;if(priceKeep(c.id,c)&&left.includes(c.id))left.splice(left.indexOf(c.id),1)})}
    // nobody has a price: keep the last real one, else guess. After no answer ask again in ten minutes, not tomorrow
    left.forEach(id=>{const oc=ownedCard(id),P=PRICES[id];if(!priceReal(id)){const e=estOf(oc?.rarity||R[id],(oc?.setId||id.split('-')[0]).replace(/^tdx-\w+-/,''));priceSet(id,e,e!=null)}
      else P.t=Date.now();PRICES[id].s=1;if(down.has(id))PRICES[id].t=Date.now()-858e5});
  })().catch(()=>{}).finally(()=>L.forEach(id=>_prP.delete(id)));L.forEach(id=>_prP.set(id,job));wait4.push(job)}
  await Promise.all(wait4)}

// prices for the cards he owns, then patch any value rows on screen
let priceBusy=false;
async function fetchPrices(ids){ids=(ids||[]).filter(id=>!priceFresh(id));if(!ids.length||priceBusy)return;priceBusy=true;
  try{await priceCards(ids,patchValues);patchValues()}finally{priceBusy=false}}
// the rows on this page that only have a guess, or a price from the page's own list
const priceRows=async root=>{const ids=[...root.querySelectorAll('.vl[data-pw]')].map(e=>e.dataset.pv).filter(Boolean).slice(0,60);if(ids.length){await priceCards(ids,patchValues);patchValues()}};
function patchValues(){document.querySelectorAll('.vl[data-pv]').forEach(el=>{const id=el.dataset.pv;if(!PRICES[id]||!el.hasAttribute('data-pw')||!priceReal(id)&&!el.querySelector('.vl-wait'))return;if(priceReal(id))el.removeAttribute('data-pw');
  const r=el.querySelector('.vl-r').textContent;const tmp=document.createElement('div');
  const own1=Object.values(own).flat().find(c=>c.id===id);tmp.innerHTML=valueHTML(own1?.rarity||r,id);const nv=tmp.firstElementChild.querySelector('.vl-v');
  el.querySelector('.vl-v').replaceWith(nv);if(!RM){nv.classList.add('vl-in')}})}
const ownedIds=()=>Object.values(own).flat().map(c=>c.id);

// on the back of every card he owns
const _backVal=backHTML;backHTML=function(p){const h=_backVal(p),list=own[p.no]||[];if(!list.length)return h;
  const f=Math.min(fav[p.no]||0,list.length-1),o=list[f];setTimeout(()=>fetchPrices(list.map(c=>c.id)),50);
  const row=`<div class="vl-row"><div class="mch">This card</div>${valueHTML(o.rarity,o.id,undefined,o)}</div>`;
  return h.includes('<button class="vr-door"')?h.replace('<button class="vr-door"',row+'<button class="vr-door"'):h.includes('<div class="sp-row">')?h.replace('<div class="sp-row">',row+'<div class="sp-row">'):h+row};

// on every version tile
const _vtV=verTile;verTile=function(x,got){const h=_vtV(x,got);const g=x.gbp!==undefined?x.gbp:undefined;return h.replace(/<\/div>$/,`${valueHTML(x.rarity,x.id,g)}</div>`)};
const _ovV=openVersions;openVersions=function(no){_ovV(no);setTimeout(()=>fetchPrices([...verOwned(no).keys()]),200)};

// Grown-ups corner: switch £ on, see the whole collection's guide value
const _pbV=parentBody;parentBody=function(body){_pbV(body);
  const tot=()=>{let s=0,n=0,miss=0;const seen=new Set();for(const k in own)own[k].forEach(c=>{const g=gOf(c.id,c);if(g!=null){s+=g;n++}else miss++});return {s,n,miss}};
  const t=tot();body.insertAdjacentHTML('afterbegin',`<div class="sec">Card values</div><label class="vl-sw"><input type="checkbox" id="pPrice" ${prof.showPrice!==false?'checked':''}><span><b>Show £ prices on cards</b><small>On: cards show a 1 to 5 coin value and "about £X". Off: coins only.</small></span></label>
    <p class="hint" id="pTot">Collection guide value: <b>about ${fmtGBP(t.s)}</b> from ${t.n} priced card${t.n===1?'':'s'}${t.miss?` (${t.miss} still checking or without a price)`:''}. Prices are what cards have been selling for on Cardmarket over the last month, changed to pounds. They are for cards in great condition, so played or bent ones are worth less. "Estimate" means no shop price was found.</p>`);
  body.querySelector('#pPrice').addEventListener('change',e=>{prof.showPrice=e.target.checked;save2();toast(prof.showPrice?'£ prices are on':'£ prices are off')});
  fetchPrices(ownedIds())};
