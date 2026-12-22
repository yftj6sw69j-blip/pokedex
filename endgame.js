/* endgame.js: things to aim for over years, not weeks.
   - Master Stars: after level 99 every STAR_XP wins a star and STAR_COINS Pokécoins, for ever (sums in app.js).
   - Legend trophies: long-term goals with a progress bar, added to the list in achieve.js.
   - Moving to the harder levels 51 to 99 without anyone's level going down.
   Celebrations use the medal in fx.js, so there is no new animation here. */

const STAR_COINS=500;
const starsNow=()=>{try{return starsOf(xpOf(albums()))}catch(e){return 0}};

/* ---------- Legend trophies: [id, icon, name, how to win it, count so far, goal, XP] ---------- */
const memo=(k,f)=>k in achMemo?achMemo[k]:(achMemo[k]=f());
const nCards=()=>memo('cards',()=>cardsAll().length),nMon=()=>memo('mon',()=>ownedNos().length),
  nUltra=()=>memo('ultra',()=>cardsAll().filter(c=>c.tier==='u').length),
  legends=()=>memo('allLeg',()=>DEX.filter(p=>p.leg||p.myth)),nLeg=()=>memo('leg',()=>legends().filter(p=>has(p.no)).length),
  nFam=()=>memo('fam',()=>families().filter(f=>f.done&&f.tot>1).length),nAlb=k=>memo('al-'+k,()=>memo('alb',albums)[k].filter(a=>a.p>=1).length),
  nWeek=()=>Object.values(PLAY.claimed).reduce((s,w)=>s+w.length,0),
  // years between his first card and his newest one, so it only grows while he keeps collecting
  nYears=()=>memo('yrs',()=>{let a=Infinity,b=0;cardsAll().forEach(c=>{const t=Date.parse(c.date);if(t){a=Math.min(a,t);b=Math.max(b,t)}});return b?(b-a)/315576e5:0});
const LEGEND=[
  ['c1000','🏯','Card kingdom','Have 1,000 cards',nCards,1000,150],['c2500','🏙️','Card city','Have 2,500 cards',nCards,2500,300],
  ['c5000','🌠','Card universe','Have 5,000 cards',nCards,5000,500],['c10000','♾️','Card infinity','Have 10,000 cards',nCards,10000,1000],
  ['p400','🥾','Trailblazer','Catch 400 different Pokémon',nMon,400,150],['p600','🧗','Pathfinder','Catch 600 different Pokémon',nMon,600,250],
  ['p800','🚀','Star explorer','Catch 800 different Pokémon',nMon,800,500],['pall','📕','Pokédex complete','Catch every single Pokémon',nMon,1025,1000],
  ['u50','💫','Ultra vault','Have 50 ultra rare cards',nUltra,50,150],['u150','🔱','Ultra legend','Have 150 ultra rare cards',nUltra,150,300],['u500','☄️','Ultra supernova','Have 500 ultra rare cards',nUltra,500,1000],
  ['leg25','⚡','Legend keeper','Catch 25 legendary or mythical Pokémon',nLeg,25,150],['leg60','🌩️','Legend lord','Catch 60 legendary or mythical Pokémon',nLeg,60,400],
  ['fam25','🐣','Family friend','Complete 25 evolution families',nFam,25,150],['fam100','🌳','Family tree','Complete 100 evolution families',nFam,100,400],['fam250','🌲','Family forest','Complete 250 evolution families',nFam,250,1000],
  ['set1','📗','Set finisher','Finish a whole card set',()=>nAlb('set'),1,250],['set5','📚','Set master','Finish 5 whole card sets',()=>nAlb('set'),5,500],['set15','🏛️','Set legend','Finish 15 whole card sets',()=>nAlb('set'),15,1000],
  ['reg1','🗾','Region ruler','Catch every Pokémon from one region',()=>nAlb('gen'),1,300],['reg9','🌐','World ruler','Catch every Pokémon from all 9 regions',()=>nAlb('gen'),9,1000],
  ['typ1','🎨','Type legend','Finish a whole type album',()=>nAlb('type'),1,300],['typ18','🎆','Every type legend','Finish all 18 type albums',()=>nAlb('type'),18,1000],
  ['pk50','🛍️','Pack hero','Finish 50 packs',()=>packs.length,50,150],['pk200','🚚','Pack legend','Finish 200 packs',()=>packs.length,200,400],['pk500','🏭','Pack titan','Finish 500 packs',()=>packs.length,500,1000],
  ['wk50','📆','Challenge hero','Finish 50 weekly challenges',nWeek,50,150],['wk200','🗓️','Challenge legend','Finish 200 weekly challenges',nWeek,200,400],
  ['yr1','🎂','One year trainer','Add cards a whole year after your first one',nYears,1,250],['yr3','🎈','Three year trainer','Still adding cards after 3 years',nYears,3,500],['yr5','🎇','Five year trainer','Still adding cards after 5 years',nYears,5,1000],
  ['star','⭐','Master Star','Win your first Master Star after level 99',starsNow,1,500]];
LEGEND.forEach(([id,ic,name,how,n,goal,xp])=>ACH.push([id,ic,name,how,()=>n()>=goal,xp,n,goal]));

/* ---------- Master Stars on the Levels page ---------- */
function starPanel(xp){const n=starsOf(xp);return `<div class="mst ${n?'on':''}"><span class="mst-s">★${n?`<b>${n}</b>`:''}</span><span><b>Master Stars</b><small>${n?`You have ${n}! The next one needs ${xpInto(xp).left.toLocaleString()} XP.`:`After level ${LV_MAX}, every ${STAR_XP.toLocaleString()} XP wins a Master Star and ${STAR_COINS} Pokécoins. You can keep winning them for ever.`}</small></span></div>`}

/* ---------- moving to the harder levels above 50 ----------
   Anyone already past 50 is topped up once, so they stay at the same level and just as far through it. */
const XP_OLD=n=>n<=1?0:300*(n-1)+75*(n-1)*(n-2);
const _xpE=xpOf;xpOf=function(A){return _xpE(A)+(prof.keepXP&&Object.keys(own).length?prof.keepXP:0)};
function endMigrate(){if(prof.lv51||!DEX.length)return false;const xp=_xpE(albums());let l=1;while(l<LV_MAX&&xp>=XP_OLD(l+1))l++;
  prof.lv51=1;if(l>50)prof.keepXP=Math.round(l>=LV_MAX?XP_AT(l)-xp:XP_AT(l)+(xp-XP_OLD(l))/(XP_OLD(l+1)-XP_OLD(l))*(XP_AT(l+1)-XP_AT(l))-xp);
  save2();return !!prof.keepXP}
const _rhE=renderHomeExtra;renderHomeExtra=function(A,xp,lv){if(endMigrate()){renderHome();return}_rhE(A,xp,lv);
  // a new star is celebrated once, however it was won
  const n=starsOf(xp);if(n>(prof.starSeen||0)&&prof.onboarded!==false){prof.starSeen=n;save2();celebLater({kind:'star',n})}};
