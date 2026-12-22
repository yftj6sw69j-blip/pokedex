/* marks.js: the little marks that make a real card rarer, for his trainer card.
   - Stamps (1st Edition, Prerelease, Staff…): gold or silver foil printed on the corner of the picture.
   - Badges (Single Strike, Tera, ACE SPEC…): a coloured mark in the top corner.
   - Borders: the metal round the edge (classic yellow, silver, gold…).
   They are bought in the Poké Mart (martui.js) and saved in prof.card as stamp, badge and edge.
   Nothing here loops or blends, so the card stays light on the phone. The card's own gloss passes over them.
   Loads after studio.js. Class names start mk-. Every table is [key, name, price, level, …], like the ones in mart.js. */

/* ---------- drawing kit: everything is in a 100-high box, drawn in one foil colour (F) with holes showing the card ---------- */
const mkT=(x,y,s,t,o='')=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" ${o}>${t}</text>`;
const mkBall=(x,y,r)=>`<path fill-rule="evenodd" d="M${x-r} ${y}A${r} ${r} 0 1 1 ${x+r} ${y}A${r} ${r} 0 1 1 ${x-r} ${y}Z M${x-r*.84} ${y-r*.1}H${x-r*.36}A${r*.38} ${r*.38} 0 0 1 ${x+r*.36} ${y-r*.1}H${x+r*.84}A${r*.86} ${r*.86} 0 0 0 ${x-r*.84} ${y-r*.1}Z M${x-r*.84} ${y+r*.1}A${r*.86} ${r*.86} 0 0 0 ${x+r*.84} ${y+r*.1}H${x+r*.36}A${r*.38} ${r*.38} 0 0 1 ${x-r*.36} ${y+r*.1}Z"/><circle cx="${x}" cy="${y}" r="${r*.2}"/>`;
const mkStar=(x,y,R)=>{let d='';for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?R*.45:R;d+=(i?'L':'M')+(x+Math.cos(a)*r).toFixed(1)+' '+(y+Math.sin(a)*r).toFixed(1)}return `<path d="${d}Z"/>`};
// laurel: leaves on two arcs, the right side a mirror of the left
const mkLaurel=(x,y,R)=>{let s='';for(let i=0;i<6;i++){const a=(112+i*24)*Math.PI/180,px=Math.cos(a)*R,py=Math.sin(a)*R,t=112+i*24+62;for(const m of [1,-1])s+=`<ellipse cx="0" cy="0" rx="${R*.23}" ry="${R*.095}" transform="translate(${(x+px*m).toFixed(1)} ${(y+py).toFixed(1)}) rotate(${m>0?t:180-t})"/>`}return s};
const mkFlake=(x,y,R)=>{let s='';for(let i=0;i<6;i++)s+=`<path transform="translate(${x} ${y}) rotate(${i*60})" d="M0 0V${-R}M0 ${-R*.45}L${R*.26} ${-R*.7}M0 ${-R*.45}L${-R*.26} ${-R*.7}M0 ${-R*.74}L${R*.18} ${-R*.92}M0 ${-R*.74}L${-R*.18} ${-R*.92}"/>`;return `<g fill="none" stroke="F" stroke-width="${R*.13}" stroke-linecap="round">${s}</g>`};

/* ---------- stamps: [key, name, price, level, foil, width, drawing, what it means on a real card] ---------- */
const CS_STAMPS=[['','No stamp',0,1],
 ['snow','Holiday',250,1,'silver',100,()=>mkFlake(50,50,44),'The snowflake stamp comes from the Pokémon Holiday Calendar.'],
 ['first','1st Edition',400,2,'gold',100,()=>`<path fill-rule="evenodd" d="M16 36A34 34 0 1 1 84 36A34 34 0 1 1 16 36ZM42 58H61V11H49L36 21V32L48 25V58Z"/>`+mkT(50,96,23,'EDITION'),'The most famous stamp of all. It was printed on the very first batch of a set.'],
 ['boo','Trick or Trade',500,4,'gold',100,()=>`<path fill-rule="evenodd" d="M46 6H57L55 22C84 14 98 32 98 54C98 80 80 94 50 94S2 80 2 54C2 32 16 14 45 22ZM18 44L40 54L22 60ZM82 44L60 54L78 60ZM18 68L30 74L36 68L44 78L50 70L56 78L64 68L70 74L82 68C78 82 66 86 50 86S22 82 18 68Z"/>`,'A pumpkin stamp from the Halloween packs people hand out to trick or treaters.'],
 ['pre','Prerelease',700,6,'gold',190,()=>`<path d="M8 20H190L182 28H0ZM8 72H190L182 80H0Z"/><g transform="skewX(-14) translate(12 0)">${mkT(95,62,37,'PRERELEASE','textLength="176" lengthAdjust="spacingAndGlyphs"')}</g>`,'Given out at special events before a new set is in the shops.'],
 ['center','Pokémon Center',900,9,'gold',150,()=>mkBall(75,28,27)+mkT(75,75,21,'POKÉMON')+mkT(75,97,24,'CENTER'),'Only on cards from the official Pokémon Center shop.'],
 ['league','League',1100,13,'silver',120,()=>mkLaurel(60,38,35)+mkBall(60,34,21)+mkT(60,98,25,'LEAGUE'),'A prize for playing at a Pokémon League club.'],
 ['day','Pokémon Day',1500,18,'gold',130,()=>`<path d="M74 0L38 40H58L48 68L92 26H70L82 0Z"/>`+mkT(65,96,23,'POKÉMON DAY','textLength="126" lengthAdjust="spacingAndGlyphs"'),'Pokémon Day is 27 February, the day the first games came out in 1996.'],
 ['staff','Staff',2000,24,'gold',160,()=>`<path fill-rule="evenodd" d="M0 16H160V84H0ZM7 23V77H153V23Z"/>`+mkT(80,67,48,'STAFF','textLength="130" lengthAdjust="spacingAndGlyphs"'),'Only for the helpers who run the events, so there are far fewer than the normal card.'],
 ['regional','Regionals',2600,31,'silver',130,()=>`<path fill-rule="evenodd" d="M40 4H90V12H106C106 32 98 42 84 44C80 50 75 53 70 54V62H82V70H48V62H60V54C55 53 50 50 46 44C32 42 24 32 24 12H40ZM40 19H32C33 28 37 34 42 36ZM90 19H98C97 28 93 34 88 36Z"/>`+mkT(65,97,24,'REGIONALS'),'For players at the Regional Championships.'],
 ['finalist','Finalist',3300,38,'gold',130,()=>mkStar(65,31,30)+mkStar(22,42,17)+mkStar(108,42,17)+mkT(65,94,30,'FINALIST','textLength="120" lengthAdjust="spacingAndGlyphs"'),'For players who made it to the final. Hardly anyone has one.'],
 ['winner','Winner',4200,46,'gold',130,()=>mkLaurel(65,40,38)+mkStar(65,34,24)+mkT(65,98,29,'WINNER'),'Won by coming first at a tournament.'],
 ['worlds','World Championships',6000,62,'gold',130,()=>`<g fill="none" stroke="F" stroke-width="5"><circle cx="65" cy="35" r="32"/><ellipse cx="65" cy="35" rx="14" ry="32"/><path d="M33 35H97M38 18H92M38 52H92"/></g>`+mkT(65,97,29,'WORLDS'),'Only from the Pokémon World Championships.'],
 ['no1','No. 1 Trainer',9000,80,'rainbow',150,()=>`<path d="M36 46L28 8L54 26L75 0L96 26L122 8L114 46Z"/><circle cx="28" cy="7" r="6"/><circle cx="122" cy="7" r="6"/>`+mkT(75,73,28,'No. 1')+mkT(75,97,25,'TRAINER'),'Trophy cards for the best players in Japan in the 1990s. Some of the rarest cards in the world!']];
const MK_FOIL={gold:['#fff6c8','#ffd75a','#d99512','#ffeb9c'],silver:['#ffffff','#cfd8e8','#8d9ab2','#f3f7ff'],rainbow:['#ffe27a','#ff8fc1','#8fd0ff','#b6ffb0']};
let mkN=0;
function mkStamp(k,cls=''){const s=CS_STAMPS.find(s=>s[0]===k);if(!k||!s)return '';const id='mkf'+(++mkN),c=MK_FOIL[s[4]];
  return `<svg class="mk-stp ${cls}" viewBox="-3 -3 ${s[5]+6} 106" style="--w:${(s[5]+6)/106}" role="img" aria-label="${s[1]} stamp"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${s[5]}" y2="100"><stop stop-color="${c[0]}"/><stop offset=".38" stop-color="${c[1]}"/><stop offset=".64" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></linearGradient></defs><g fill="url(#${id})">${s[6]().replaceAll('"F"',`"url(#${id})"`)}</g></svg>`}

/* ---------- badges: [key, name, price, level, colour, dark colour, icon in a 24 box, what it means on a real card] ---------- */
const CS_BADGES=[['','No badge',0,1],
 ['single','Single Strike',350,3,'#ff4b3e','#7d0f14','<path d="M20 2L9 13L5 12L3 21L12 19L11 15L22 5Z"/>','Red Single Strike cards save up for one huge hit. From the Battle Styles set.'],
 ['rapid','Rapid Strike',350,3,'#35a8ff','#0d3a86','<path d="M12 2L2 12L6 12L3 17L13 7L9 7ZM18 6L8 16L12 16L9 22L20 11L15 11Z"/>','Blue Rapid Strike cards hit lots of times, fast. From the Battle Styles set.'],
 ['fusion','Fusion Strike',700,8,'#ff5fb4','#7a1160','<path d="M12 2A10 10 0 0 1 22 12H16A4 4 0 0 0 12 8ZM12 22A10 10 0 0 1 2 12H8A4 4 0 0 0 12 16ZM12 10L14 12L12 14L10 12Z"/>','Pink Fusion Strike cards bend the rules. Mew has a famous one.'],
 ['ancient','Ancient',900,11,'#e58a3a','#6b2f0c','<path d="M12 2C6 6 4 11 5 16L8 13C8 16 9 19 12 22C15 19 16 16 16 13L19 16C20 11 18 6 12 2Z"/>','For Paradox Pokémon from the distant past, like Roaring Moon.'],
 ['future','Future',900,11,'#a77bff','#3a1a90','<path fill-rule="evenodd" d="M12 1L22 6.500V17.500L12 23L2 17.500V6.500ZM12 6L6.500 9V15L12 18L17.500 15V9ZM12 9.500L14.500 12L12 14.500L9.500 12Z"/>','For Paradox Pokémon from the far future, like Iron Valiant.'],
 ['plasma','Team Plasma',1200,15,'#4fd6e8','#0c5266','<path d="M12 1L21 5V13C21 18 17 21 12 23C7 21 3 18 3 13V5ZM13 5L7 13H11L10 19L17 10H13Z" fill-rule="evenodd"/>','Team Plasma cards have a blue border and only help each other.'],
 ['delta','Delta Species',1500,20,'#f2c14b','#6d4a08','<path fill-rule="evenodd" d="M12 2L23 22H1ZM12 9L6.500 18.500H17.500Z"/>','Pokémon with a surprise type, like a fire Pokémon that is suddenly electric.'],
 ['tera','Tera',1900,26,'#5fe3d0','#1a4f8a','<path fill-rule="evenodd" d="M7 3H17L23 10L12 22L1 10ZM8.500 6L6 9.500H18L15.500 6ZM7.500 12L12 18L16.500 12Z"/>','Terastal Pokémon sparkle like a crystal.'],
 ['prism','Prism Star',2800,37,'#f7f9ff','#5a6480','<path fill-rule="evenodd" d="M12 1L23 12L12 23L1 12ZM12 6L10.500 10.500L6 12L10.500 13.500L12 18L13.500 13.500L18 12L13.500 10.500Z"/>','You can only have one of each Prism Star card in a deck.'],
 ['radiant','Radiant',3600,44,'#ffe27a','#a05a00','<path d="M12 0L14 7L20.500 3.500L17 10L24 12L17 14L20.500 20.500L14 17L12 24L10 17L3.500 20.500L7 14L0 12L7 10L3.500 3.500L10 7Z"/>','Shiny Pokémon with a sparkling pattern. Only one is allowed in a deck.'],
 ['ace','ACE SPEC',4800,54,'#ff4fa0','#8a0a4a','<path fill-rule="evenodd" d="M12 1L21 23H15.500L14 19H10L8.500 23H3ZM12 9L10.800 15H13.200Z"/>','So powerful that a whole deck can only have one ACE SPEC card.'],
 ['amazing','Amazing Rare',7000,70,'#ffd23f','#d0327a','<path d="M12 1C14 6 17 5 21 4C19 8 20 10 24 12C19 14 19 17 21 21C16 19 14 20 12 24C11 19 8 19 4 21C5 17 5 14 0 12C5 11 5 7 3 3C8 5 10 5 12 1Z"/>','A splash of rainbow paint bursts out of the picture.']];
function mkBadge(k,cls=''){const b=CS_BADGES.find(b=>b[0]===k);return !k||!b?'':`<span class="mk-bdg ${cls}" data-b="${k}" style="--a:${b[4]};--b:${b[5]}"><svg viewBox="0 0 24 24" aria-hidden="true">${b[6]}</svg><b>${b[1]}</b></span>`}

/* ---------- borders: [key, name, price, level, what it means]. The metals are in mart.css ---------- */
const CS_EDGES=[['','My design',0,1,'The border that comes with your card design.'],['yellow','Classic yellow',300,3,'Pokémon cards had yellow borders for more than 20 years.'],['silver','Silver',600,10,'Pokémon cards have silver borders now.'],
 ['black','Midnight black',1100,17,'Black borders make the picture stand out.'],['crystal','Crystal blue',1600,24,'Clear and icy, like a Tera Pokémon.'],['gold','Solid gold',2600,36,'Gold all the way round, like a gold hyper rare.'],['aurora','Aurora',5000,58,'Every colour in the sky.']];

/* ---------- on the card ---------- */
const _cdMk=csDress;csDress=function(card){_cdMk(card);const c=csCfg();card.querySelectorAll('.mk-on').forEach(e=>e.remove());mkEdge(card,c.edge);
  card.insertAdjacentHTML('beforeend',(c.stamp?`<span class="mk-on mk-s" aria-hidden="true">${mkStamp(c.stamp)}</span>`:'')+(c.badge?`<span class="mk-on mk-b" aria-hidden="true">${mkBadge(c.badge)}</span>`:''));
  // "1st Edition common": the stamp makes even a common card a special one
  const n=card.querySelector('.cs-foot>span:last-child'),s=c.stamp&&CS_STAMPS.find(s=>s[0]===c.stamp);if(n&&s){const t=n.textContent;n.textContent=`${s[1]} ${t.charAt(0).toLowerCase()+t.slice(1)}`}return card};
function mkEdge(card,k){[...card.classList].filter(c=>c.startsWith('mk-e-')).forEach(c=>card.classList.remove(c));if(k)card.classList.add('mk-e-'+k)}
const _cbMk=csBack;csBack=function(cls){const d=_cbMk(cls);mkEdge(d,csCfg().edge);return d};
