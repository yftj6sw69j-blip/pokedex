/* world.js: Japanese and Chinese cards. A language switch on Add looks cards up in TCGdex
   (free, no key: https://tcgdex.dev) instead of the English card library. He types the Pokémon's
   name in English as usual; the app finds that Pokémon's Japanese or Chinese (Traditional) cards
   and he taps his. Cards keep their language, and get a value where Cardmarket has one.
   Motion (MeFit): the language thumb slides on SNAP; nothing fades. */

const WLANG={en:['🇬🇧','English'],ja:['🇯🇵','Japanese'],'zh-tw':['🇹🇼','Chinese']};
let CARD_LANG='en';try{CARD_LANG=localStorage.getItem('pokedex.lang')||'en';if(!WLANG[CARD_LANG])CARD_LANG='en'}catch(e){}
const TDX='https://api.tcgdex.net/v2/';
async function tdx(path,tries=2){for(let a=0;a<tries;a++){try{const r=await fetch(TDX+CARD_LANG+path);if(r.ok)return await r.json();if(r.status===404)return null}catch(e){}await wait(700*(a+1))}return null}
// Japanese sets use short rarity codes
const JRAR={C:'Common',U:'Uncommon',R:'Rare',RR:'Double Rare',RRR:'Double Rare',AR:'Illustration Rare',SAR:'Special Illustration Rare',SR:'Ultra Rare',CHR:'Ultra Rare',CSR:'Special Illustration Rare',UR:'Hyper Rare',HR:'Hyper Rare',S:'Shiny Rare',SSR:'Shiny Ultra Rare',ACE:'ACE SPEC Rare',MUR:'Hyper Rare'};
const rarOf=r=>JRAR[(r||'').trim().toUpperCase()]||r||'';
const localNames={};
async function localName(no){if(localNames[no+CARD_LANG]!==undefined)return localNames[no+CARD_LANG];let n=null;
  try{const j=await (await fetch(`https://pokeapi.co/api/v2/pokemon-species/${no}`)).json(),want=CARD_LANG==='ja'?['ja-Hrkt','ja']:['zh-Hant','zh-Hans'];
    for(const w of want){const x=(j.names||[]).find(k=>k.language.name===w);if(x){n=x.name;break}}}catch(e){}
  return localNames[no+CARD_LANG]=n}
/* TCGdex has no picture for some English cards (every MEP promo, the Trainer Galleries, McDonald's cards…). Scrydex, the picture
   store of the Pokémon TCG API, has most of them under the same set and number. For a card it doesn't have either it sends a card
   back and still says 200, so the size is compared with the one it sends for a card that can't exist. The address asked carries
   the date because phones may keep an answer for a year: a picture that is added later is found the next day. */
const sxUrl=k=>`https://images.scrydex.com/pokemon/${encodeURIComponent(k)}/small`;let _sxNone=null;
const sxSize=async k=>{try{const r=await fetch(sxUrl(k)+'?d='+new Date().toISOString().slice(0,10),{cache:'no-store'});return r.ok?(await r.blob()).size:0}catch(e){return 0}};
async function sxPic(id){const m=/^tdx-en-(.+)-([^-]+)$/.exec(id||'');if(!m)return null;
  const k=cardSet('tdx-en-'+m[1])+'-'+cardNum(m[2]),none=await (_sxNone=_sxNone||sxSize('none-0')),n=none&&await sxSize(k);
  if(!none)_sxNone=null;if(!n||n===none)return null;const u=sxUrl(k);return {img:u,imgL:u.replace(/small$/,'large')}}
// cards already saved with the Pokémon's drawing get their real picture as soon as there is one. Only img and imgL change.
async function fixNoPics(){const bare=c=>/^tdx-en-/.test(c.id)&&/\/official-artwork\//.test(c.img||''),ids=[...new Set(Object.values(own).flat().filter(bare).map(c=>c.id))];let hit=0;
  for(const id of ids){const p=await sxPic(id);if(p)Object.values(own).flat().forEach(c=>{if(c.id===id&&bare(c)){Object.assign(c,p);hit++}})}
  if(hit){save();renderHome();if(!$('#v-dex').hidden)renderGrid()}}
(async()=>{do await wait(2500);while(!DEX.length||!FLAV.length);await fixNoPics()})().catch(()=>{}); // drawing the pages needs the Pokémon list first
function tdxMap(c,no,pic){const img=c.image?c.image+'/low.webp':pic?.img,big=c.image?c.image+'/high.webp':pic?.imgL,lang=CARD_LANG;
  const out={id:`tdx-${lang}-${c.id}`,name:c.name,number:c.localId||'',rarity:rarOf(c.rarity),supertype:'Pokémon',_lang:lang,
    images:{small:img||ART(no),large:big||ART(no)},set:{id:`tdx-${lang}-${c.set?.id||''}`,name:c.set?.name||'',printedTotal:c.set?.cardCount?.official||''},
    nationalPokedexNumbers:(c.dexId&&c.dexId.length?c.dexId:[no])};
  if(typeof priceKeep==='function'&&!priceKeep(out.id,tdxShape(c),lang+'/'+c.id,c)&&!priceReal(out.id)){const g=estOf(out.rarity,'');if(g!=null){priceSet(out.id,g,true);PRICES[out.id].s=1}}return out}
/* TCGdex also lists Pokémon TCG Pocket, the phone game (sets A1, B1a, P-A…). Those cards are never printed on
   paper, and many borrow a real card's picture, so they are never offered as one of his cards. */
const isPocket=c=>/\/tcgp\//.test(c?.image||'')||(CARD_LANG==='en'&&/^(P-[A-Z]|[A-Z]\d+[a-z]?)-/.test(c?.id||''));
async function worldCards(no){let L=await tdx(`/cards?dexId=eq:${no}`);
  if(!Array.isArray(L)||!L.length){const nm=await localName(no);if(nm)L=await tdx(`/cards?name=${encodeURIComponent(nm)}`)}
  if(!Array.isArray(L))return null;L=L.filter(c=>!isPocket(c)).slice(-40).reverse();const out=[];let k=0;
  const work=async()=>{while(k<L.length){const i=k++,b=L[i],c=await tdx(`/cards/${encodeURIComponent(b.id)}`,1);if(c&&c.category!=='Trainer'&&c.category!=='Energy')out[i]=tdxMap(c,no,c.image||CARD_LANG!=='en'?null:await sxPic('tdx-en-'+c.id))}};
  await Promise.all([work(),work(),work(),work(),work(),work()]);return out.filter(Boolean)}

/* ---------- the switch on Add ---------- */
(function(){const form=$('#findForm');if(!form||$('#langSw'))return;
  form.insertAdjacentHTML('beforebegin',`<div class="lang-sw" id="langSw" role="radiogroup" aria-label="Card language">${Object.entries(WLANG).map(([k,[f,n]])=>`<button role="radio" data-l="${k}" aria-checked="${k===CARD_LANG}"><span>${f}</span>${n}</button>`).join('')}<i></i></div><p class="hint lang-hint" id="langHint"></p>`);
  const sw=$('#langSw'),hint=$('#langHint');
  const paint=()=>{const i=Object.keys(WLANG).indexOf(CARD_LANG);sw.style.setProperty('--x',i*100+'%');sw.querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',b.dataset.l===CARD_LANG));
    hint.textContent=CARD_LANG==='en'?'':`${WLANG[CARD_LANG][1]} cards: type the Pokémon's name in English, like Pikachu, then tap your card. The camera reads English cards only.`;hint.hidden=CARD_LANG==='en'};
  sw.addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b||b.dataset.l===CARD_LANG)return;CARD_LANG=b.dataset.l;try{localStorage.setItem('pokedex.lang',CARD_LANG)}catch(err){}paint();sfx?.('tap');
    $('#results').innerHTML='';$('#resTitle').hidden=true;const v=$('#search').value.trim();if(v)find(v)});paint()})();

const _findW=find;find=async function(qs){if(CARD_LANG==='en'){await _findW(qs);const q=parseQuery(qs);if(q.kind==='dex')enMore(q.no,qs);return}const q=parseQuery(qs),out=$('#results'),title=$('#resTitle'),L=WLANG[CARD_LANG][1];
  if(q.kind!=='dex'){title.hidden=true;out.innerHTML=`<p class="hint">For ${L} cards, type the Pokémon's name in English, like <b>Pikachu</b>.</p>`;return}
  title.hidden=false;title.textContent=`Looking for ${L} cards…`;out.innerHTML='<div class="loading"><span class="ball"></span></div>';
  const R=await worldCards(q.no);if(!out.isConnected)return;
  if(R===null){title.textContent='The card library isn\'t answering';out.innerHTML=`<p class="hint">I couldn't reach the ${L} card library. Check the internet and try again.</p>${manualHTML(q.no)}`;return}
  found=R;if(!R.length){title.textContent=`No ${L} cards found`;out.innerHTML=`<p class="hint">I couldn't find ${L} ${esc(byNo(q.no).name)} cards. You can still add it without the picture.</p>${manualHTML(q.no)}`;return}
  title.textContent=`${WLANG[CARD_LANG][0]} ${L} ${byNo(q.no).name} cards · tap yours`;out.innerHTML=`<div class="picks">${R.map(cardTile).join('')}</div>${manualHTML(q.no)}`};
const _teW=toEntry;toEntry=function(c){const e=_teW(c);if(c._lang)e.lang=c._lang;return e};
// a flag on the card back for non-English cards
const _bhL=backHTML;backHTML=function(p){const h=_bhL(p),L=own[p.no]||[],o=L[Math.min(fav[p.no]||0,L.length-1)];
  return o&&o.lang&&WLANG[o.lang]?h.replace('<div class="cinfo">',`<div class="cinfo">${WLANG[o.lang][0]} ${WLANG[o.lang][1]} card · `):h};

/* English cards from brand-new sets can be missing from the main card library for a while.
   TCGdex lists them sooner, so any print it has that isn't already shown is added to the results. */
const normNum=n=>String(n||'').replace(/^0+/,'').toLowerCase();
async function enMore(no,qs){const out=$('#results');let more=null;try{more=await worldCards(no)}catch(e){}
  if(!more||!more.length||CARD_LANG!=='en'||(qs!==undefined&&$('#search').value.trim()!==String(qs).trim()))return;
  const key=c=>cardSet(c.set?.id)+'|'+normNum(c.number);const have=new Set((found||[]).map(key));
  const add=more.filter(c=>!have.has(key(c)));if(!add.length)return;
  let picks=out.querySelector('.picks');if(!picks){out.innerHTML=`<div class="picks"></div>${manualHTML(no)}`;picks=out.querySelector('.picks');const t=$('#resTitle');t.hidden=false;t.textContent=`${byNo(no).name} cards · tap yours`}
  const start=found.length;found.push(...add);picks.insertAdjacentHTML('beforeend',add.map((c,i)=>cardTile(c,start+i).replace('<span class="pt1">','<span class="new-tag">Newer set</span><span class="pt1">')).join(''))}
if(typeof findScanned==='function'){const _fsW=findScanned;findScanned=async function(no,sig){await _fsW(no,sig);if(CARD_LANG==='en')enMore(no)}}
