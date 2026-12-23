/* value.js: how rare is this print, and roughly what is it worth?
   Rarity is a coloured strip; value is coins (🪙 1 to 5) plus "about £X" (Matt: he sees both;
   grown-ups can hide the £ in the Grown-ups corner). Prices: Cardmarket trend price (EUR) converted to £,
   falling back to TCGplayer market (USD). Guides only, near-mint copies.
   Motion (MeFit): the value row rises in behind a mask when the price arrives; nothing fades. */

const EUR_GBP=.85,USD_GBP=.79,PRICE_KEY='pokedex.price.v1';
let PRICES={};try{PRICES=JSON.parse(localStorage.getItem(PRICE_KEY)||'{}')}catch(e){}
function gbpOf(c){const cm=c.cardmarket?.prices,tp=c.tcgplayer?.prices,ok=v=>typeof v==='number'&&v>0;
  // Cardmarket first (UK/EU), any of its averages, then TCGplayer (US), then Cardmarket's lowest listing
  const e=cm&&[cm.trendPrice,cm.avg7,cm.avg30,cm.averageSellPrice,cm.avg1,cm.reverseHoloTrend].find(ok),us=tp&&['normal','holofoil','unlimitedHolofoil','unlimited'].map(k=>tp[k]).map(x=>x&&[x.market,x.mid].find(ok)).find(ok);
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
  const er=cm&&[cm.reverseHoloTrend,cm.reverseHoloAvg30,cm.reverseHoloAvg7].find(ok);if(er)out.r=Math.round(er*EUR_GBP*100)/100;
  return Object.keys(out).length?out:null}
const VER_NAME={n:'Normal',r:'Reverse holo',f:'1st edition'};
// the price for the version he actually has (ticked 1st edition or reverse holo), else the normal price
function cardGBP(id,card){const P=PRICES[id];if(!P)return {g:undefined};const oc=card||ownedCard(id),sp=oc&&typeof spOf==='function'?spOf(oc):[],v=P.v||{};
  if(sp.includes('first')&&v.f)return {g:v.f,ver:'f'};if(sp.includes('reverse')&&v.r)return {g:v.r,ver:'r'};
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
/* real price from TCGdex (also Cardmarket data) for cards the first price source doesn't cover */
async function tdxPriceEN(c){if(!c||!c.name||!c.number)return null;const base='https://api.tcgdex.net/v2/en/cards';
  const get=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}};
  const L=await get(`${base}?name=eq:${encodeURIComponent(c.name)}&localId=eq:${encodeURIComponent(c.number)}`);if(!Array.isArray(L)||!L.length)return null;
  for(const b of L.slice(0,4)){const d=await get(`${base}/${encodeURIComponent(b.id)}`);if(!d)continue;
    if(L.length>1&&c.set&&d.set?.name&&d.set.name.toLowerCase()!==String(c.set).toLowerCase())continue;
    const cm=d.pricing?.cardmarket,tp=d.pricing?.tcgplayer,ok=v=>typeof v==='number'&&v>0;
    const e=cm&&[cm.trend,cm.avg7,cm.avg30,cm.avg,cm['trend-holo'],cm.low].find(ok);if(e)return Math.round(e*EUR_GBP*100)/100;
    if(tp){const v=Object.values(tp).map(x=>x&&typeof x==='object'&&[x.marketPrice,x.midPrice,x.lowPrice].find(ok)).filter(Boolean);if(v.length)return Math.round(Math.max(...v)*USD_GBP*100)/100}}
  return null}
let _psT=0;function priceSet(id,g,est,v){PRICES[id]=est?{g,t:Date.now(),e:1}:{g:g==null?null:g,t:Date.now(),...(v?{v}:{})};clearTimeout(_psT);_psT=setTimeout(()=>{try{localStorage.setItem(PRICE_KEY,JSON.stringify(PRICES))}catch(e){}},400)}
// real prices are kept a week; estimates and blanks are checked again after a day
const priceFresh=id=>PRICES[id]&&Date.now()-PRICES[id].t<(PRICES[id].g==null||PRICES[id].e?864e5:6048e5)&&(PRICES[id].v!==undefined||PRICES[id].vv||PRICES[id].e||PRICES[id].g==null||/^tdx-/.test(id));

// rarity colour bands
const RAR_BANDS=[['gold',/illustration|secret|hyper|rainbow|shiny|gold|crown|ace spec/i,'Super rare'],['purple',/ultra|double|holo v|vmax|vstar|\bex\b|\bgx\b|amazing|radiant|legend|break|prime|star/i,'Ultra rare'],
  ['teal',/promo/i,'Promo'],['blue',/holo|rare/i,'Rare'],['green',/uncommon/i,'Uncommon'],['grey',/common/i,'Common']];
function rarBand(r){r=r||'';const b=RAR_BANDS.find(x=>x[1].test(r));return b?{k:b[0],l:b[2]}:{k:'grey',l:r?r:'Unknown'}}
const coinsOf=g=>g==null?0:g<.5?1:g<2?2:g<10?3:g<40?4:5;
const showGBP=()=>prof.showPrice!==false;
const fmtGBP=g=>g==null?'no price yet':g<1?Math.round(g*100)+'p':'£'+(g<100?g.toFixed(2):Math.round(g).toLocaleString('en-GB'));
function valueHTML(rarity,id,g,card){const b=rarBand(rarity);let est=false,ver='';if(g===undefined){const cg=cardGBP(id,card);g=cg.g;est=!!cg.est;ver=cg.ver||''}const known=PRICES[id]||g!=null;
  if(known&&g==null){const oc=ownedCard(id);g=estOf(rarity||oc?.rarity,oc?.setId||String(id||'').split('-')[0]);est=g!=null}const n=coinsOf(g);
  const val=!known?'<em class="vl-wait">checking value…</em>':g==null?'<em>Value: not known yet</em>':
    `<span class="vl-coins" aria-label="Value ${n} of 5">${'🪙'.repeat(n)}<i>${'🪙'.repeat(5-n)}</i></span>${showGBP()?`<b class="vl-gbp">about ${fmtGBP(g)}${ver?` <small class="vl-est vl-ver">${VER_NAME[ver]}</small>`:''}${est?' <small class="vl-est">estimate</small>':''}</b>`:''}`;
  return `<span class="vl rb-${b.k}" ${rarity?`style="--rb:${rlOf(rarity).c}"`:''} data-pv="${esc(id||'')}"><span class="vl-r"><i></i>${esc(b.l)}</span><span class="vl-v">${val}</span></span>`}

// batch-fetch prices for cards he owns (20 at a time), then patch any value rows on screen
let priceBusy=false;
async function fetchPrices(ids){ids=[...new Set(ids)].filter(id=>id&&!/^t\d|^x\d/.test(id)&&!priceFresh(id));if(!ids.length||priceBusy)return;priceBusy=true;
  try{for(let i=0;i<ids.length;i+=20){const part=ids.slice(i,i+20),q=part.map(id=>`id:"${id}"`).join(' OR ');
      const url=`${TCG}?q=${encodeURIComponent(q)}&pageSize=50&select=id,rarity,cardmarket,tcgplayer`;let j=null;
      for(let a=0;a<3&&!j;a++){try{const r=await fetch(url);if(!r.ok)throw 0;j=await r.json()}catch(e){await new Promise(r=>setTimeout(r,900*(a+1)))}}
      if(!j){part.forEach(id=>{const oc=ownedCard(id);if(oc&&!PRICES[id]){const e=estOf(oc.rarity,oc.setId);if(e!=null)priceSet(id,e,true)}});patchValues();break}const got=new Set();const miss=[];(j.data||[]).forEach(c=>{got.add(c.id);const g=gbpOf(c);if(g!=null){priceSet(c.id,g,false,variantsOf(c));PRICES[c.id].vv=1}else miss.push([c.id,c.rarity])});part.forEach(id=>{if(!got.has(id))miss.push([id,''])});
      // no price from the first source: try TCGdex, then fall back to a rarity estimate
      for(const [id,rar] of miss){const oc=ownedCard(id);let g=await tdxPriceEN(oc);if(g!=null){priceSet(id,g);continue}
        const e=estOf(rar||oc?.rarity,oc?.setId||id.split('-')[0]);priceSet(id,e,e!=null)}
      patchValues()}}
  finally{priceBusy=false}}
function patchValues(){document.querySelectorAll('.vl[data-pv]').forEach(el=>{const id=el.dataset.pv;if(!PRICES[id]||!el.querySelector('.vl-wait'))return;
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
    <p class="hint" id="pTot">Collection guide value: <b>about ${fmtGBP(t.s)}</b> from ${t.n} priced card${t.n===1?'':'s'}${t.miss?` (${t.miss} still checking or without a price)`:''}. Prices are Cardmarket averages for near-mint cards, converted to pounds, so treat them as a rough guide.</p>`);
  body.querySelector('#pPrice').addEventListener('change',e=>{prof.showPrice=e.target.checked;save2();toast(prof.showPrice?'£ prices are on':'£ prices are off')});
  fetchPrices(ownedIds())};
