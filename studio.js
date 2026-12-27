/* studio.js: his trainer card as a real collectable card, and the studio where he makes it his own.
   - Card style, like real cards: normal, holo (only the picture shines), reverse holo (everything but the picture
     shines) and full art (the picture covers the whole card). Foil patterns, picture scenes, floating effects,
     card designs he has earned, real rarity symbols (each one earned by owning a real card with it), stickers he
     puts anywhere, and a back he signs himself.
   - The big card: he holds it, tilts it to catch the light and spins it round.
   JOURNEYS (MeFit: one object, no fades)
     Big card: his card lifts off the page on an arc, turns once so he sees the back, lands in the middle; it goes home the same way.
     Studio: every choice spreads across the card from the podium; a new partner comes round on a spin.
   LIGHT: a foil is one small canvas. Three colour bands sit under cut-out patterns and each slides a different distance
     as the card tilts, so pieces flash at different angles like real foil.
   BATTERY: one spring loop per card that sleeps once the card is still; a foil is only painted when the light on it has
     moved, and only on the side he can see. The motion sensor runs only while the big card or the studio is open, ignores
     a shaky hand, and rests with calm.js. In the tray only the chosen effect moves.
   STAYS IN VIEW: the studio page itself never scrolls (studio.css, .sheet:has(.cs-ed)); only the tray does.
   Loads after trainer.js. Class names start cs-. Saved in prof.card. */

// Everything here is [key, name, price, level]. Price 0 is his from the start; the rest is sold in the Poké Mart
// (martui.js) once he reaches the level. The studio shows only what he owns.
const CS_STYLES=[['normal','Normal',0,1,'No shine. Most cards in a pack are like this.'],['holo','Holo',0,1,'Only the picture shines. The rest of the card stays plain.'],
  ['reverse','Reverse holo',500,4,'Everything shines except the picture. The opposite of a holo!'],['full','Full art',1500,12,'The picture covers the whole card, right to the edges.']];
const CS_FOILS=[['shine','Rainbow',0,1],['confetti','Confetti',250,2],['balls','Poké Balls',350,3],['hearts','Hearts',450,5],['stars','Starlight',550,7],['ice','Cracked ice',800,10],['paws','Paw prints',900,13],['bolt','Lightning',1100,16],['honey','Honeycomb',1300,20],
  ['cosmos','Cosmos',1600,24],['swirl','Whirlpool',1900,28],['scales','Dragon scales',2300,34],['prism','Prism',3000,42],['master','Master Balls',3800,50],['gold','Gold leaf',5000,60],['waves','Aurora waves',7500,75]];
const CS_SCENES=[['stage','Spotlight',0,1],['forest','Forest',0,1],['ocean','Under the sea',300,4],['peaks','Moonlit peaks',500,7],['stadium','Stadium',700,11],['city','Night city',1000,16],['snow','Northern lights',1400,22],['volcano','Volcano',1900,30],['space','Outer space',2700,40],['cave','Crystal cave',4000,55]];
const CS_FX=[['motes','Lights',0,1],['none','Nothing',0,1],['bubbles','Bubbles',200,2],['leaves','Leaves',300,5],['snow','Snow',400,8],['petals','Petals',550,12],['embers','Embers',800,18],['zaps','Sparks',1200,26],['comets','Shooting stars',1900,36]];
const CS_MAXST=5;
// what he owns. Whatever was already on his card when the shop took over stays his (csKeepWorn)
const csOwn=(kind,k)=>{const r=(typeof MS_KIND!=='undefined'&&MS_KIND[kind]?MS_KIND[kind].list:[]).find(r=>r[0]===k);return !!r&&(!r[2]||!!MT().owned[kind+':'+k])};
const csMine=kind=>MS_KIND[kind].list.filter(r=>csOwn(kind,r[0]));
function csKeepWorn(){const c=prof.card;if(!c||typeof MS_KIND==='undefined')return;const o=MT().owned;for(const kind of ['style','foil','scene','fx','stamp','badge','edge','tint']){const k=kind==='tint'?(c.shiny?'shiny':''):c[kind],r=k&&MS_KIND[kind].list.find(r=>r[0]===k);if(r&&r[2]&&!o[kind+':'+k])o[kind+':'+k]=1}}
// the symbols printed on modern cards: [key, name, stars or shape, colour, which of his cards count, what it means]
const CS_RAR=[['com','Common','●','ink',/^common$/i,'The most common cards in a pack.'],['unc','Uncommon','◆','ink',/^uncommon$/i,'A little harder to find than a common.'],['rare','Rare','★','ink',/^rare( holo)?$/i,'One black star.'],
  ['promo','Promo','★','promo',/promo/i,'A star with PROMO on it. These come from tins, boxes and events.'],['dbl','Double rare','★★','ink',/double rare/i,'Two black stars. Often a Pokémon ex.'],['ultra','Ultra rare','★★','silver',/^ultra rare$/i,'Two silver stars. Often full art.'],
  ['art','Illustration rare','★','gold',/^illustration rare$/i,'One gold star. The artist paints a whole scene.'],['sir','Special illustration rare','★★','gold',/special illustration/i,'Two gold stars. One of the best pulls there is!'],['hyper','Hyper rare','★★★','gold',/^hyper rare$/i,'Three gold stars. Gold all over!']];

const csC=()=>prof.card=prof.card||{};
let csTry=null; // a locked thing he is only trying on: {key:value}, never saved
const csCfg=()=>({style:'holo',foil:'shine',scene:'stage',fx:'motes',rar:'com',frame:'',stamp:'',badge:'',edge:'',...csC(),...csTry});
const csLv=()=>Math.max(levelNow(),keepLv());
const csCards=()=>Object.values(own).flat();
const csHas=re=>csCards().filter(c=>re.test(c.rarity||'')||(re.test('promo')&&spOf(c).includes('promo'))).length;
const csTier=(lv,k)=>{const t=k&&CARD_TIERS.find(t=>t[1]===k);return t&&(lv>=t[0]||csTry?.frame===k)?t:cardTier(lv)};
// repeatable "random" numbers, so patterns and scenes look the same every time
const csRnd=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};

/* ---------- foil patterns: each is three cut-outs (masks), so its pieces catch the light at different moments ---------- */
const csStar=(x,y,R,k=.18)=>{let d='';for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,r=i%2?R*k:R;d+=(i?'L':'M')+(x+Math.cos(a)*r).toFixed(1)+' '+(y+Math.sin(a)*r).toFixed(1)}return `<path d="${d}Z"/>`};
const CS_PAT={
  shine:()=>[180,180,['<path d="M0 0H180V180H0Z" opacity=".75"/>']],
  balls:()=>{const b=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(-18)" fill="none" stroke="#000" stroke-width="${r*.17}"><circle r="${r}"/><path d="M${-r} 0H${-r*.36}M${r*.36} 0H${r}"/><circle r="${r*.34}"/><path d="M${-r*.94} 0A${r*.94} ${r*.94} 0 0 1 ${r*.94} 0H${r*.4}A${r*.4} ${r*.4} 0 0 0 ${-r*.4} 0Z" fill="#000" fill-opacity=".45" stroke="none"/></g>`;
    return [132,132,[b(26,28,17)+b(92,94,17),b(92,28,11)+b(26,94,11),b(59,61,7)+b(125,61,7)+b(-7,61,7)+b(59,127,7)+b(59,-5,7)]]},
  stars:()=>{const r=csRnd(77),G=['','',''];for(let i=0;i<30;i++)G[i%3]+=csStar(10+r()*160,10+r()*160,i<6?10:3+r()*5);return [180,180,G]},
  ice:()=>{const r=csRnd(41),n=5,S=200/n,P=[];for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)P.push([x,y]);const pt=(x,y)=>{const q=csRnd(((x%n)*31+(y%n)*101+7)*997);q();return [(x+(q()-.5)*.86)*S,(y+(q()-.5)*.86)*S]},G=['','',''];
    // big uneven shards; the same shard can be bright or faint
    for(let y=-1;y<=n;y++)for(let x=-1;x<=n;x++){const m=(a)=>(a+n)%n,q=csRnd((m(x)*53+m(y)*17+3)*1009);q();const f=(i,j)=>{const p=pt(m(x+i),m(y+j));return [(p[0]-m(x+i)*S+(x+i)*S).toFixed(1),(p[1]-m(y+j)*S+(y+j)*S).toFixed(1)]},A=f(0,0),B=f(1,0),C=f(1,1),D=f(0,1);
      [q()<.5?[A,B,C]:[A,B,D],q()<.5?[A,C,D]:[B,C,D]].forEach(t=>{G[Math.floor(q()*3)]+=`<path d="M${t.map(p=>p.join(' ')).join('L')}Z" opacity="${(.3+q()*.7).toFixed(2)}"/>`})}return [200,200,G]},
  bolt:()=>{const b=(x,y,s,o=1)=>`<path transform="translate(${x} ${y}) scale(${s})" opacity="${o}" d="M12 0L0 20H9L4 38L24 14H14L20 0Z"/>`;return [140,160,[b(12,8,1.15)+b(84,92,1.15),b(82,14,.8)+b(14,100,.8),b(50,58,.55,.8)+b(118,62,.55,.8)+b(54,134,.5,.8)]]},
  cosmos:()=>{const r=csRnd(19),G=['','',''];for(let i=0;i<34;i++){const s=i<5?13+r()*7:i<14?5+r()*4:1.4+r()*2.6,x=22+r()*156,y=22+r()*156;G[i%3]+=i<5?`<circle cx="${x}" cy="${y}" r="${s}" opacity=".5"/><circle cx="${x-s*.3}" cy="${y-s*.3}" r="${s*.42}"/>`:`<circle cx="${x}" cy="${y}" r="${s}" opacity="${i<14?.8:1}"/>`}return [200,200,G]},
  scales:()=>{const G=['','',''],w=40,h=22;for(let row=0;row<6;row++)for(let c=-1;c<4;c++){const x=c*w+(row%2)*w/2,y=row*h,k=((c+3)%3+row)%3;for(const oy of [0,-6*h])G[k]+=`<path d="M${x} ${y+oy}Q${x+3} ${y+oy+h*1.25} ${x+w/2} ${y+oy+h*1.7}Q${x+w-3} ${y+oy+h*1.25} ${x+w} ${y+oy}Q${x+w/2} ${y+oy+h*.72} ${x} ${y+oy}Z" opacity=".8"/>`}return [120,132,G]},
  prism:()=>{const r=csRnd(5),G=['','',''],s=25;for(let y=0;y<6;y++)for(let x=0;x<6;x++)for(const [ox,oy] of [[0,0],[.5,.5]]){const cx=(x+ox)*s,cy=(y+oy)*s,k=Math.floor(r()*3),o=(.45+r()*.55).toFixed(2);for(const [a,b] of [[0,0],[150,0],[0,150],[150,150]])if(cx+a<176&&cy+b<176)G[k]+=`<path opacity="${o}" d="M${cx+a} ${cy+b-12}L${cx+a+12} ${cy+b}L${cx+a} ${cy+b+12}L${cx+a-12} ${cy+b}Z"/>`}return [150,150,G]},
  gold:()=>{const r=csRnd(9),G=['','',''];for(let i=0;i<46;i++){const x=16+r()*148,y=16+r()*148,s=2.5+r()*(i<9?13:6);let d='';const n=5+Math.floor(r()*3);for(let j=0;j<n;j++){const a=j/n*Math.PI*2,q=s*(.55+r()*.6);d+=(j?'L':'M')+(x+Math.cos(a)*q).toFixed(1)+' '+(y+Math.sin(a)*q).toFixed(1)}G[i%3]+=`<path d="${d}Z"/>`}return [180,180,G]},
  confetti:()=>{const r=csRnd(63),G=['','',''];for(let i=0;i<42;i++){const x=12+r()*156,y=12+r()*156,w=4+r()*5;G[i%3]+=i%4?`<rect x="${-w}" y="${-w*.4}" width="${w*2}" height="${w*.8}" rx="1" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.floor(r()*180)})"/>`:`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(w*.6).toFixed(1)}"/>`}return [180,180,G]},
  hearts:()=>{const h=(x,y,s,a)=>`<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 9C-12 1-10-9-4-9C-1-9 0-6 0-5C0-6 1-9 4-9C10-9 12 1 0 9Z"/>`;return [140,140,[h(28,28,1.7,-12)+h(98,98,1.7,10),h(98,28,1.05,14)+h(28,98,1.05,-10),h(63,63,.7,0)+h(63,126,.6,12)+h(126,63,.6,-12)]]},
  paws:()=>{const p=(x,y,s,a)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><ellipse cy="5" rx="8.5" ry="7"/><ellipse cx="-10" cy="-3" rx="3" ry="4.300"/><ellipse cx="-4" cy="-9" rx="3.200" ry="4.600"/><ellipse cx="4" cy="-9" rx="3.200" ry="4.600"/><ellipse cx="10" cy="-3" rx="3" ry="4.300"/></g>`;return [150,150,[p(30,32,1.35,-22)+p(106,108,1.35,20),p(106,34,.95,18)+p(30,108,.95,-16),p(68,70,.7,0)+p(134,72,.6,24)+p(68,136,.6,-20)]]},
  honey:()=>{const G=['','',''],R=17,w=R*Math.sqrt(3),q=csRnd(29);for(let y=0;y<6;y++)for(let x=0;x<6;x++){const cx=(x+(y%2)/2)*w,cy=y*R*1.5,k=Math.floor(q()*3),o=(.35+q()*.65).toFixed(2);for(const ox of [0,-6*w])for(const oy of [0,-9*R]){let d='';for(let i=0;i<6;i++){const a=Math.PI/3*i+Math.PI/6;d+=(i?'L':'M')+(cx+ox+Math.cos(a)*(R-1.6)).toFixed(1)+' '+(cy+oy+Math.sin(a)*(R-1.6)).toFixed(1)}G[k]+=`<path d="${d}Z" opacity="${o}"/>`}}return [6*w,9*R,G]},
  swirl:()=>{const s=(x,y,R,a)=>{let d='';for(let i=0;i<=40;i++){const t=i/40*Math.PI*4.5,r=R*i/40;d+=(i?'L':'M')+(Math.cos(t)*r).toFixed(1)+' '+(Math.sin(t)*r).toFixed(1)}return `<path transform="translate(${x} ${y}) rotate(${a})" d="${d}" fill="none" stroke="#000" stroke-width="${R*.17}" stroke-linecap="round"/>`};return [170,170,[s(42,42,36,0)+s(126,126,36,140),s(126,40,28,70)+s(40,128,28,220),s(84,84,15,30)+s(84,6,5,0)+s(6,84,5,0)]]},
  master:()=>{const b=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(-14)"><path fill-rule="evenodd" d="M${-r} -1A${r} ${r} 0 0 1 ${r} -1H${r*.36}A${r*.36} ${r*.36} 0 0 0 ${-r*.36} -1ZM${-r*.8} ${-r*.34}A${r*.24} ${r*.24} 0 1 0 ${-r*.4} ${-r*.72}ZM${r*.8} ${-r*.34}A${r*.24} ${r*.24} 0 1 1 ${r*.4} ${-r*.72}Z"/><path d="M${-r} 2A${r} ${r} 0 0 0 ${r} 2H${r*.36}A${r*.36} ${r*.36} 0 0 1 ${-r*.36} 2Z" opacity=".5"/><circle r="${r*.2}"/><path d="M${-r*.26} ${-r*.45}V${-r*.86}L0 ${-r*.6}L${r*.26} ${-r*.86}V${-r*.45}" fill="none" stroke="#fff" stroke-width="${r*.1}"/></g>`;return [148,148,[b(32,34,23)+b(106,108,23),b(106,32,14)+b(32,108,14),b(69,71,8)+b(143,71,0.1)+b(69,140,7)]]},
  waves:()=>{const G=['','',''],w=(y,h)=>`<path d="M0 ${y}C40 ${y-h} 80 ${y-h} 120 ${y}S200 ${y+h} 240 ${y}" fill="none" stroke="#000" stroke-linecap="butt"`;for(let i=0;i<12;i++)G[i%3]+=w(i*16,18)+` stroke-width="${[9,4,6][i%3]}"/>`+(i<2?w(i*16+192,18)+` stroke-width="${[9,4,6][i%3]}"/>`:'')+(i>10?w(i*16-192,18)+` stroke-width="${[9,4,6][i%3]}"/>`:'');return [240,192,G]}};
// the cut-outs as repeating canvas patterns at s pixels per point, made once. ok turns true when the pictures are in
const csTileC={};
function csTile(k,s){const id=k+s;if(csTileC[id])return csTileC[id];const [w,h,G]=(CS_PAT[k]||CS_PAT.shine)(),t=csTileC[id]={ok:false,p:[],wait:new Set()};let left=G.length;
  G.forEach((g,i)=>{const im=new Image(),W=Math.round(w*s),H=Math.round(h*s);im.onload=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0,W,H);t.p[i]=x.createPattern(c,'repeat');if(!--left){t.ok=true;t.wait.forEach(cv=>csPaint(cv,cv._sh,true));t.wait.clear()}};
    im.src=`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}">${g}</svg>`)}`});return t}
// the colour band repeats every 240 px, measured straight across: 240 × cos 25° = 217.5 along the gradient, which runs along (cos 25°, sin 25°)
const CS_BAND={foil:[[0,'#ff5f9e00'],[26,'#ff5f9ecc'],[48,'#ffb24fd9'],[68,'#fff27ae6'],[90,'#5dffb0d9'],[112,'#4fd2ffd9'],[136,'#a77bffcc'],[164,'#a77bff00'],[217.5,'#a77bff00']],
  gold:[[0,'#7a4a0055'],[34,'#ffcf3ae6'],[62,'#fffbe0'],[92,'#ffcf3ae6'],[130,'#a8690066'],[217.5,'#a8690066']]};
const csBandC=new Map();
function csBand(k,w,h,s){const id=[k,w,h,s].join();let b=csBandC.get(id);if(b)return b;if(csBandC.size>7)csBandC.delete(csBandC.keys().next().value);
  const mk=(W,H)=>{const c=document.createElement('canvas');c.width=Math.ceil(W*s);c.height=Math.ceil(H*s);c.getContext('2d',{willReadFrequently:s>1.25});return c},strip=mk(w+240,h),x=strip.getContext('2d'),n=Math.ceil(((w+240)*.9063+h*.4226)/217.5),L=n*217.5;x.scale(s,s);
  const g=x.createLinearGradient(0,0,L*.9063,L*.4226);for(let i=0;i<n;i++)for(const [at,c] of CS_BAND[k])g.addColorStop(Math.min(1,(i*217.5+at)/L),c);x.fillStyle=g;x.fillRect(0,0,w+240,h);
  b={strip,tmp:mk(w,h)};csBandC.set(id,b);return b}
// how far each layer slides for a full tilt, as a share of the band: different shares = different flashes. Then where each starts
const CS_SLIDE=[.5,-.72,.95],CS_START=[0,-80,-160];
function csPaint(cv,sh=0,force){const w=cv.clientWidth,h=cv.clientHeight;if(!force&&cv._w===w&&cv._h===h&&Math.abs(sh-cv._sh)<.0025)return;cv._sh=sh;if(!w||!h)return;
  const k=cv.dataset.k,s=w>150?1.25:cv.closest('.big')?5:2,t=csTile(k,s);if(!t.ok){t.wait.add(cv);return}
  if(cv._w!==w||cv._h!==h){cv._w=w;cv._h=h;cv.width=Math.ceil(w*s);cv.height=Math.ceil(h*s)}
  const b=csBand(k==='gold'?'gold':'foil',w,h,s),g=cv.getContext('2d',{willReadFrequently:s>1.25}), // the still ones in the tray need no graphics memory
    x=b.tmp.getContext('2d');
  t.p.forEach((p,i)=>{const off=(((-CS_START[i]-sh*CS_SLIDE[i]*240)%240)+240)%240;y=i?x:g;y.globalCompositeOperation='copy';y.drawImage(b.strip,-off*s,0);y.globalCompositeOperation='destination-in';y.fillStyle=p;y.fillRect(0,0,cv.width,cv.height);
    if(i){g.globalCompositeOperation='source-over';g.drawImage(b.tmp,0,0)}});
  if(w<=150){const i=new Image();i.alt='';i.className=cv.className;i.src=cv.toDataURL();cv.replaceWith(i)}} // the small ones in the tray never move: a plain picture costs nothing to keep
// a new foil paints itself once on the next frame, wherever it was put. The hidden side of a card waits until it is turned over
let csAsk=0,csTry2=0; // csTry2: a page that is still opening has no size yet, so look again a few times
const csNewFoils=()=>{csAsk=0;let late=false;document.querySelectorAll('canvas.cs-foil').forEach(cv=>{if(cv._w||cv.closest('.cs-pair:not(.cs-over)>.cs-back'))return;csPaint(cv,cv._sh||0,true);if(!cv._w&&!cv.clientWidth)late=true});if(late&&++csTry2<4)setTimeout(csNewFoils,400);else csTry2=0};
const csFoil=(k,cls='')=>{csAsk=csAsk||requestAnimationFrame(csNewFoils);return `<canvas class="cs-foil f-${k} ${cls}" data-k="${k}" aria-hidden="true"></canvas>`};

/* ---------- picture scenes: three layers at different depths, painted in the colour he picked ---------- */
const CS_SV=(d,p)=>`<svg class="cs-l" data-d="${d}" viewBox="0 0 360 300" aria-hidden="true">${p}</svg>`;
const csP=(d,c,x='')=>`<path d="${d}" style="fill:var(--s${c})" ${x}/>`;
const csStars=(n,seed,H=170)=>{const r=csRnd(seed);let s='';for(let i=0;i<n;i++)s+=`<circle cx="${(r()*360).toFixed(1)}" cy="${(r()*H).toFixed(1)}" r="${(.6+r()*1.3).toFixed(1)}" opacity="${(.4+r()*.6).toFixed(2)}"/>`;return `<g fill="#fff">${s}</g>`};
const csPine=(x,y,h,c)=>{const w=h*.36;let d='';for(let i=0;i<4;i++){const t=y-h+i*h*.2,b=t+h*.36,q=w*(.42+i*.2);d+=`M${x} ${t}L${x+q} ${b}H${x-q}Z`}return csP(d+`M${x-h*.03} ${y-h*.1}h${h*.06}V${y+4}h${-h*.06}Z`,c)};
const csPines=(n,y,h,c,seed)=>{const r=csRnd(seed);let s='';for(let i=0;i<n;i++)s+=csPine((i+.5)*400/n-20+(r()-.5)*14,y+r()*8,h*(.75+r()*.5),c);return s};
const CS_ART={
  forest:()=>[csP('M-20 160Q60 130 140 152T300 140T380 156V480H-20Z',1)+csPines(16,168,58,1,3),csPines(9,214,96,2,11)+csP('M-20 206Q90 190 180 206T380 200V480H-20Z',2),
    csPine(8,262,190,3)+csPine(350,264,206,3)+csPine(46,268,112,3)+csPine(318,270,104,3)+csP('M-20 252Q60 236 180 254T380 244V480H-20Z',3)],
  ocean:()=>[[20,104,196,290].map((x,i)=>`<path d="M${x} -20h${34+i*6}L${x+70+i*10} 320h${-70-i*8}Z" style="fill:var(--s0)" opacity="${[.1,.16,.12,.08][i]}"/>`).join('')+csP('M-20 210Q30 150 70 196T150 206T250 180T330 196T380 170V480H-20Z',1),
    csP('M-20 238Q50 214 110 236T250 226T380 240V480H-20Z',2)+[[34,240,82],[60,240,56],[300,238,92],[328,240,62]].map(([x,y,h])=>`<path d="M${x} ${y}q-9 ${-h*.25} 0 ${-h*.5}t0 ${-h*.5}q13 ${h*.2} 9 ${h*.5}t2 ${h*.5}Z" style="fill:var(--s2)"/>`).join('')
      +[[62,70,1],[86,86,.7],[288,54,-.9],[262,68,-.6]].map(([x,y,s])=>`<path transform="translate(${x} ${y}) scale(${s} ${Math.abs(s)})" d="M0 0C8-9 22-9 30 0L40-7V7L30 0C22 9 8 9 0 0Z" style="fill:var(--s2)"/>`).join(''),
    csP('M-20 262Q60 244 160 264T380 254V480H-20Z',3)+[[12,1.1],[336,1.25]].map(([x,s])=>`<g transform="translate(${x} 264) scale(${s})" style="stroke:var(--s3)" stroke-width="11" stroke-linecap="round" fill="none"><path d="M0 0V-62M0-22L-20-46M0-34L18-58M-20-46V-66M18-58V-80"/></g>`).join('')],
  peaks:()=>[csStars(46,21)+`<circle cx="76" cy="62" r="27" style="fill:var(--s0)"/><circle cx="67" cy="54" r="5" opacity=".14"/><circle cx="85" cy="70" r="7" opacity=".12"/>`+csP('M-20 210L44 112L86 160L150 78L214 168L262 116L330 186L380 140V480H-20Z',1)
      +`<path d="M44 112L62 133L50 130L42 142L34 128Z M150 78L175 113L160 108L150 126L138 108L126 112Z M262 116L280 135L268 133L260 146L250 130Z" style="fill:var(--s0)" opacity=".85"/>`,
    csP('M-20 220Q50 170 120 206T260 194T380 204V480H-20Z',2)+csPines(18,214,34,2,8),csPines(4,262,86,3,4)+csP('M-20 256Q80 232 180 254T380 246V480H-20Z',3)+csPine(344,266,128,3)+csPine(14,266,118,3)],
  stadium:()=>{const r=csRnd(33);let crowd='';for(let i=0;i<150;i++){const row=i%5,x=r()*380-10,y=118+row*15+Math.abs(x-180)**2*-.0009+r()*4;crowd+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.5+r()).toFixed(1)}" opacity="${(.25+r()*.6).toFixed(2)}"/>`}
    const lamp=x=>`<path d="M${x-26} 34h52v22h-52Z" style="fill:var(--s2)"/>`+[-17,0,17].map(o=>`<circle cx="${x+o}" cy="45" r="6.5" fill="#fff"/>`).join('')+`<path d="M${x-22} 56h44L${180+(180-x)*-.25+70} 330H${180+(180-x)*-.25-70}Z" style="fill:var(--s0)" opacity=".13"/>`;
    return [csP('M-20 92Q180 128 380 92V480H-20Z',1)+`<g fill="#fff">${crowd}</g>`,`<path d="M56 34V210M304 34V210" style="stroke:var(--s2)" stroke-width="6"/>`+lamp(56)+lamp(304)+csP('M-20 186Q180 214 380 186V480H-20Z',2)+`<path d="M-20 193Q180 221 380 193" fill="none" style="stroke:var(--s0)" stroke-width="3" opacity=".7"/>`,
      csP('M-20 236Q180 216 380 236V480H-20Z',3)+`<g fill="none" style="stroke:var(--s0)" stroke-width="2.5" opacity=".4"><ellipse cx="180" cy="266" rx="150" ry="34"/><path d="M-20 266H30M330 266H380"/></g>`]},
  city:()=>{const row=(seed,y,wm,hm,c,win)=>{const r=csRnd(seed);let s='',x=-24;while(x<384){const w=wm*(.7+r()*.7),h=hm*(.45+r()*.75);s+=csP(`M${x} ${y-h}H${x+w}V480H${x}Z`,c);if(r()>.6)s+=csP(`M${x+w/2-1.5} ${y-h-18}h3v20h-3Z`,c);
      if(win)for(let wy=y-h+9;wy<y+30;wy+=11)for(let wx=x+6;wx<x+w-7;wx+=9)if(r()>.52)s+=`<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="4" height="5.5" fill="${r()>.25?'#ffe27a':'#fff'}" opacity="${win}"/>`;x+=w+(win>.6?3:1)}return s};
    return [csStars(26,5,90)+`<circle cx="66" cy="74" r="20" style="fill:var(--s0)"/>`+row(12,190,30,120,1,.35),row(27,226,40,120,2,.75),csP('M-20 262H380V480H-20Z',3)+`<path d="M-20 262H380" style="stroke:var(--s0)" stroke-width="2" opacity=".55"/><path d="M8 262V196q0-14 16-14M352 262V196q0-14-16-14" fill="none" style="stroke:var(--s3)" stroke-width="5"/><circle cx="27" cy="184" r="6" fill="#ffe27a"/><circle cx="333" cy="184" r="6" fill="#ffe27a"/>`]},
  snow:()=>[csStars(40,63)+[['#5bf3c4',52,15],['var(--tc)',84,20],['#9d8cff',112,11]].map(([c,y,w],i)=>`<path d="M-30 ${y}C60 ${y-46} 110 ${y+44} 190 ${y-4}S320 ${y-40} 400 ${y+14}" fill="none" style="stroke:${c}" stroke-width="${w}" stroke-linecap="round" opacity="${[.42,.5,.4][i]}"/><path d="M-30 ${y-10}C60 ${y-56} 110 ${y+34} 190 ${y-14}S320 ${y-50} 400 ${y+4}" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>`).join('')+csP('M-20 216L50 140L104 190L170 122L236 196L290 146L380 214V480H-20Z',1),
    `<path d="M-20 226Q60 190 150 220T380 206V480H-20Z" fill="#b9d3ea"/>`+[[40,218,60],[300,212,70],[330,216,48]].map(([x,y,h])=>csPine(x,y,h,2)).join(''),`<path d="M-20 262Q80 228 190 256T380 246V480H-20Z" fill="#eaf4ff"/><path d="M-20 290Q100 262 220 284T380 274V480H-20Z" fill="#cfe2f4"/>`],
  volcano:()=>[`<circle cx="180" cy="86" r="86" fill="#ff7a2f" opacity=".28"/><path d="M150 84C120 60 128 30 100 6S60-30 80-50h190c10 34-22 44-26 74s-24 40-34 60Z" style="fill:var(--s1)" opacity=".8"/>`+csP('M-20 236L58 188L146 82H214L302 188L380 236V480H-20Z',1)+`<path d="M146 82H214L206 96L198 88L190 128L180 92L170 112L160 88L152 96Z" fill="#ffb347"/><path d="M190 120C186 150 204 160 198 196S216 230 210 260H196C200 230 184 214 188 190S178 150 184 120Z" fill="#ff7a2f"/>`,
    csP('M-20 226L40 196L96 232L150 214L236 236L300 200L380 230V480H-20Z',2)+`<path d="M-20 252L60 240L110 256L170 246L250 258L320 242L380 254V268H-20Z" fill="#ff8a3c"/><path d="M-20 258L60 248L110 263L170 253L250 265L320 250L380 261V270H-20Z" fill="#ffd27a"/>`,csP('M-20 262L30 236L74 268L130 262L200 272L276 264L322 232L380 264V480H-20Z',3)],
  space:()=>[csStars(90,44,300)+`<g transform="rotate(-18 282 66)"><circle cx="282" cy="66" r="34" style="fill:var(--s1)"/><path d="M250 56Q282 68 314 52L316 62Q282 80 248 68Z" style="fill:var(--s0)" opacity=".4"/><path d="M236 66C236 50 328 50 328 66S236 82 236 66M248 66C248 76 316 76 316 66S248 58 248 66" fill-rule="evenodd" style="fill:var(--s0)" opacity=".8"/><path d="M248 66A34 34 0 0 1 316 66Z" style="fill:var(--s1)"/></g>`,
    `<circle cx="60" cy="104" r="19" style="fill:var(--s0)"/><circle cx="53" cy="98" r="4" opacity=".16"/><circle cx="67" cy="110" r="5.5" opacity=".14"/>`+csP('M-20 236Q180 176 380 236V480H-20Z',2),csP('M-20 262Q180 218 380 262V480H-20Z',3)+[[70,262,24],[290,258,28],[24,284,16],[336,286,18]].map(([x,y,w])=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w*.28}" fill="#0007"/><path d="M${x-w} ${y}A${w} ${w*.28} 0 0 0 ${x+w} ${y}" fill="none" style="stroke:var(--s0)" stroke-width="1.5" opacity=".5"/>`).join('')],
  cave:()=>{const cr=(x,y,h,a,c)=>{const w=h*.24;return `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M${-w} 0V${-h*.72}L0 ${-h}L${w} ${-h*.72}V0Z" style="fill:var(--s${c})"/><path d="M${-w} 0V${-h*.72}L0 ${-h}L${-w*.2} ${-h*.66}V0Z" fill="#fff" opacity=".28"/></g>`};
    return [csP('M-20 -20H380V60L330 40L300 92L262 44L224 70L180 34L140 66L104 40L70 98L40 46L-20 70Z',1)+[[60,230,110,-14],[96,236,74,8],[270,236,86,-6],[306,232,118,14]].map(a=>cr(...a,1)).join(''),
      csP('M-20 -20H380V24L346 60L330 18L286 44L250 8L110 8L76 36L34 14L14 66L-20 20Z',2)+[[18,252,120,-10],[52,256,78,14],[318,256,84,-14],[346,252,130,9]].map(a=>cr(...a,0)).join('')+csP('M-20 236Q180 210 380 236V480H-20Z',2),
      csP('M-20 262Q60 240 180 262T380 252V480H-20Z',3)+[[4,276,70,-16],[356,276,76,16]].map(a=>cr(...a,1)).join('')]}};
const csSceneC={};
const csScene=k=>k==='stage'||!CS_ART[k]?'':csSceneC[k]=csSceneC[k]||CS_ART[k]().map((p,i)=>CS_SV([6,13,22][i],p)).join('');
const csParts=(k,n=12)=>{const r=csRnd(k.length*131+5);return k==='none'?'':`<span class="cs-fx x-${k}" aria-hidden="true">${Array.from({length:k==='comets'?4:n},(_,i)=>`<i style="--x:${((i+.5)/n*100+(r()-.5)*7).toFixed(1)}%;--s:${(.6+r()*.8).toFixed(2)};--i:${i};--w:${Math.round((r()-.5)*70)}px"></i>`).join('')}</span>`};

/* ---------- dressing the card ---------- */
const csSym=(k,big)=>{const r=CS_RAR.find(r=>r[0]===k)||CS_RAR[0];return `<span class="cs-sym y-${r[3]} ${big?'big':''}"><i>${r[2]}</i>${r[3]==='promo'?'<em>PROMO</em>':''}</span>`};
const csPose=(k,i)=>{const p=(csC().st||{})[k];return p||[15+i*10,9+(i%2?-1.4:0),1,[-12,6,14,-8,10][i%5]]}; // [x %, y %, size, turn°]
const csStickers=()=>MT().onCard.map((k,i)=>{const [x,y,s,r]=csPose(k,i);return `<span class="cs-st" data-k="${k}" style="left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${r}deg) scale(${s})">${stHTML(k)}</span>`}).join('');
function csDress(card){const c=csCfg();card.querySelectorAll('.cs-win,.cs-body,.cs-fx,.cs-glare,.cs-sts,.cs-foot,.tc-sts,.tp-next').forEach(e=>e.remove());card.classList.add('cs-card');
  card.classList.toggle('cs-full',c.style==='full');card.classList.toggle('cs-scn',c.scene!=='stage');
  const aura=typeof rwState==='function'&&rwState().aura&&!csTry?.fx,fx=aura?'none':c.fx;
  card.insertAdjacentHTML('afterbegin',`${c.style==='reverse'?`<span class="cs-body" aria-hidden="true">${csFoil(c.foil)}</span>`:''}<span class="cs-win" aria-hidden="true">${csScene(c.scene)}${c.style==='holo'||c.style==='full'?csFoil(c.foil):''}</span>${csParts(fx)}`);
  card.insertAdjacentHTML('beforeend',`<div class="cs-foot"><span>${csSym(c.rar)}<b>${Object.keys(own).filter(has).length}/${DEX.length}</b></span><span>${(CS_RAR.find(r=>r[0]===c.rar)||CS_RAR[0])[1]}</span></div><span class="cs-sts">${csStickers()}</span><span class="cs-glare" aria-hidden="true"><i></i></span>`);
  const im=card.querySelector('.tp-pal img');if(im&&c.shiny&&prof.partner){im.onerror=()=>{im.onerror=null;im.src=ART(prof.partner)};im.src=ARTS(prof.partner,true)}
  card.querySelector('.tp-motes')?.remove();return card}
// a complete copy of his card, for the studio and the big card
function csData(){const A=albums(),xp=xpOf(A),I=xpInto(xp),all=[...A.gen,...A.type,...A.mini,...A.set];return {lv:I.lv,next:I.next,stars:I.stars,p:clamp01(I.p),left:Math.max(0,I.left),
  stats:[[Object.keys(own).length,'Pokémon',''],[csCards().length,'Cards',''],[all.filter(a=>tier(a.p)!=='none').length,'Trophies',''],...(typeof mtCoins==='function'?[[mtCoins(),'Coins','']]:[])]}}
function csMake(x){const lv=Math.max(x.lv,keepLv()),t=csTier(lv,csCfg().frame),d=document.createElement('div');d.className='tcard cf-'+t[1];d.innerHTML=`<span class="cf-fx" aria-hidden="true"></span><span class="cf-badge">${t[2]}</span>`;
  const S=rwState();if(S.aura&&!csTry?.fx){d.insertAdjacentHTML('afterbegin',`<span class="rw-aura a-${S.aura}" aria-hidden="true">${rwSparks(10)}</span>`);d.classList.add('has-aura')}
  tpHero(d,x);d.querySelectorAll('button').forEach(b=>{b.tabIndex=-1;b.removeAttribute('data-fn')});csDress(d);tpFrame(d,TP_END);d.querySelectorAll('[data-n]').forEach(b=>b.textContent=(+b.dataset.n).toLocaleString('en-GB'));return d}
// the back of the card: like a real trainer ID, with his best card and his own signature
const csNo=()=>{const s=(prof.name||'')+(csCards().map(c=>c.date||'').filter(Boolean).sort()[0]||'');return String([...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%99991,7)).padStart(5,'0')};
const csShow=()=>{const s=csC().show;return s?(own[s.no]||[]).find(c=>c.id===s.id&&c.img)||null:null};
const csSig=()=>{const s=csC().sig;return s&&s.p&&s.p.length?`<svg class="cs-ink" viewBox="0 0 300 90" aria-hidden="true">${s.p.map(d=>`<path pathLength="1" d="${esc(d)}" style="stroke:${esc(s.c||'#1b3fae')}"/>`).join('')}</svg>`:''};
function csBack(cls){const c=csCfg(),d=document.createElement('div'),col=tpCol(),show=csShow(),first=csCards().map(x=>x.date||'').filter(Boolean).sort()[0],bud=MT().buddy,fd=first&&new Date(first);
  const rows=[['Trainer since',fd&&!isNaN(fd)?fd.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'Today'],['Favourite type',prof.fav?T[prof.fav][3]:'Not picked yet'],['Partner',prof.partner?byNo(prof.partner)?.name:'Not picked yet'],['Buddy',bud?byNo(bud.line[buddyStage(levelNow())])?.name:'Not picked yet']];
  d.className=`tcard tp-hero cs-card cs-back ${cls} ${col[1]?'tp-rb':''}`;d.style.setProperty('--tc',col[0]);
  d.innerHTML=`<span class="cs-bk"><i></i>${csFoil(c.foil)}</span><span class="tp-frame"></span><div class="cs-bh"><b>Trainer ID</b><span>No. ${csNo()}</span></div>
   <div class="cs-bm"><span class="cs-shw">${show?`<img src="${esc(show.imgL||show.img)}" alt="${esc(show.name||'My favourite card')}">`:`<em>${esc('Pick a favourite card')}</em>`}</span><dl>${rows.map(([a,b])=>`<dt>${a}</dt><dd>${esc(String(b||''))}</dd>`).join('')}</dl></div>
   <div class="cs-sig">${csSig()||'<em>Not signed yet</em>'}</div><div class="cs-bf">Signed by ${esc((prof.name||'').trim()||'Trainer')}</div><span class="cs-glare" aria-hidden="true"><i></i></span>`;return d}

/* ---------- light and tilt: one spring loop per card, asleep when still ---------- */
const CS_LIVE={n:0}; // loops running now (0 at rest; used by the checks)
function csLight(el,opt={}){const deg=opt.deg??11,K=(2*Math.PI/.42)**2,D=4*Math.PI/.42; // spring T 0.42 s, b 0: follows the finger closely, never wobbles
  const E={x:0,y:0,vx:0,vy:0,tx:0,ty:0,ry:0,vr:0,tr:0,held:false,sx:0,sy:0,raf:0};let L=[];
  el.classList.add('cs-live');
  // every piece the light moves, with the side of the card it is on. A card that is on its way out keeps still
  E.bind=()=>{L=[...el.querySelectorAll('.cs-foil,.cs-l,.cs-glare i,.tp-pal,.cs-sts')].filter(n=>!n.closest('.cs-old')).map(n=>[n,n.matches('.cs-foil')?1:n.matches('.cs-glare i')?3:n.matches('.cs-sts')?4:2,n.matches('.tp-pal')?-9:+n.dataset.d,!!n.closest('.cs-back')]);E.draw()};
  E.draw=()=>{const a=E.ry*Math.PI/180,back=Math.cos(a)<0,nx=Math.max(-1.6,Math.min(1.6,E.x+(opt.spin?Math.sin(a)*2.2*(back?-1:1):0))),ny=E.y;
    if(opt.spin&&E.back!==back){E.back=back;el.classList.toggle('cs-over',back);opt.onSide?.(back)}
    for(const [n,k,f,side] of L){if(opt.spin&&side!==back)continue;if(k===1)csPaint(n,nx+ny*.45);else if(k===4){if(n.querySelector('.st-holo,.st-gold'))n.style.setProperty('--sh',(50-nx*70).toFixed(1)+'%')}else n.style.translate=k===2?`${(-nx*f).toFixed(2)}px ${(-ny*f*.35).toFixed(2)}px`:`${(nx*47.2).toFixed(2)}% ${(ny*57.7).toFixed(2)}%`}
    (opt.turn||el).style.transform=`perspective(1100px) rotateX(${(-E.y*deg).toFixed(2)}deg) rotateY(${(E.ry+E.x*deg).toFixed(2)}deg)`};
  const step=now=>{const dt=Math.min(.033,(now-E.t)/1000||.016);E.t=now;if(!el.isConnected){E.raf=0;CS_LIVE.n--;return}
    if(E.auto&&!E.auto(now))E.auto=null;const n=4,h=dt/n;for(let i=0;i<n;i++){const gx=E.tx+E.sx,gy=E.ty+E.sy;E.vx+=(K*(gx-E.x)-D*E.vx)*h;E.x+=E.vx*h;E.vy+=(K*(gy-E.y)-D*E.vy)*h;E.y+=E.vy*h;
      if(!E.held){E.vr+=(110*(E.tr-E.ry)-21*E.vr)*h;E.ry+=E.vr*h}} // the turn settles on the house Settle spring, carrying on at the speed his finger left it
    const still=!E.auto&&!E.held&&Math.abs(E.vx)+Math.abs(E.vy)<.004&&Math.abs(E.x-E.tx-E.sx)+Math.abs(E.y-E.ty-E.sy)<.002&&Math.abs(E.vr)<.2&&Math.abs(E.ry-E.tr)<.05;
    if(still){E.x=E.tx+E.sx;E.y=E.ty+E.sy;E.ry=E.tr;E.vx=E.vy=E.vr=0;E.raf=0;CS_LIVE.n--}else E.raf=requestAnimationFrame(step);E.draw()};
  E.wake=()=>{if(RM){E.ry=E.tr;E.draw();return}if(E.raf)return;CS_LIVE.n++;E.t=performance.now();E.raf=requestAnimationFrame(step)};
  E.lean=(x,y)=>{E.tx=Math.max(-1,Math.min(1,x));E.ty=Math.max(-1,Math.min(1,y));E.wake()};
  // one slow pass of light: out to one side, across, and home. sin over one full period, so it starts and ends at rest
  E.sweep=(ms=1900,d=0)=>{if(RM)return;const t0=performance.now()+d;E.auto=now=>{const u=clamp01((now-t0)/ms);E.tx=Math.sin(2*Math.PI*HAND(u))*.8;E.ty=Math.sin(Math.PI*u)*-.25;if(u>=1){E.tx=E.ty=0;return false}return true};E.wake()};
  E.bind();return E}
// follow a finger or mouse: where it is on the card is where the card leans
function csFollow(E,box,on=()=>true){let id=null,r;const at=e=>{if(!r||e.type==='pointerdown'||e.pointerType==='mouse')r=box.getBoundingClientRect();E.auto=null;E.lean((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1)};
  box.addEventListener('pointerdown',e=>{if(!on(e))return;id=e.pointerId;at(e)});box.addEventListener('pointermove',e=>{if((e.pointerId===id||e.pointerType==='mouse')&&on(e))at(e)});
  const end=()=>{id=null;E.lean(0,0)};['pointerup','pointercancel','pointerleave'].forEach(k=>box.addEventListener(k,end))}
// the phone's own tilt. The first reading is "level", so it works however he is holding it
const CSM={E:null,b:null,g:null};
function csMotion(e){const E=CSM.E;if(!E||e.gamma==null)return;if(CSM.b==null){CSM.b=e.beta;CSM.g=e.gamma}
  // "level" drifts slowly to how he holds it now, so the card never stays stuck at an angle
  CSM.b+=(e.beta-CSM.b)*.012;CSM.g+=(e.gamma-CSM.g)*.012;const x=Math.max(-1,Math.min(1,(e.gamma-CSM.g)/18)),y=Math.max(-1,Math.min(1,(e.beta-CSM.b)/18));
  const far=Math.abs(x-E.sx)+Math.abs(y-E.sy);if(far<(E.raf?.05:.1))return; // a hand is never quite still (up to about a degree): that must not wake the card
  if(typeof CALM!=='undefined'){if(CALM.idle){if(far<.3)return;calmWake()}else if(far>.3)CALM.last=Date.now()} // put down for 20 s it rests; a real tilt wakes it
  E.sx=x;E.sy=y;E.wake()}
async function csSensor(E){CSM.E=E;CSM.b=null;removeEventListener('deviceorientation',csMotion);if(!E||RM)return;await askTilt();if(tiltOn&&CSM.E===E)addEventListener('deviceorientation',csMotion)}
document.addEventListener('visibilitychange',()=>{removeEventListener('deviceorientation',csMotion);if(!document.hidden&&CSM.E&&tiltOn){CSM.b=null;addEventListener('deviceorientation',csMotion)}});

/* ---------- on the Trainer page ---------- */
const csNews=()=>{const s=csC().seen;if(s==null)return [];const lv=csLv();return (CARD_TIERS.filter(t=>t[0]>s&&t[0]<=lv).map(t=>'design:'+t[1]))};
function csHero(){const card=$('#trainerBody .tp-hero');if(!card||card.classList.contains('cs-card'))return;if(csC().seen==null){csC().seen=csLv();save2()}
  csDress(card);card.style.touchAction='pan-y';const E=card._E=csLight(card,{deg:7});csFollow(E,card);
  card.insertAdjacentHTML('beforeend',`<button class="cs-hold" aria-label="Hold my card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg></button>`);
  card.querySelector('.cs-hold').addEventListener('click',e=>{e.stopPropagation();csHold(card)});if(csNews().length)card.querySelector('.tp-name').classList.add('cs-new')}
const _tbCs=tpBuild;tpBuild=function(){_tbCs();csHero()};
mtStickersOnCard=function(){}; // the studio places them now (csDress)
const _otCs=onTab;onTab=function(i,prev){_otCs(i,prev);if(i===4)$('#trainerBody .tp-hero')?._E?.sweep(2100,TP.met?500:2400)};
// scrolling past the card moves the light across it. Only while the card is on screen
let csSy=0;addEventListener('scroll',()=>{if(cur!==4||RM||csBig||document.body.classList.contains('sheet-open'))return;const c=$('#trainerBody .tp-hero'),d=scrollY-csSy;csSy=scrollY;if(!c||!c._E||c.classList.contains('off')||Math.abs(d)<1)return;c._E.auto=null;c._E.lean(Math.sin(scrollY/70)*.55,0);clearTimeout(csHero.t);csHero.t=setTimeout(()=>c._E.lean(0,0),260)},{passive:true});
// the design he chose shows everywhere his card does; a brand-new design always goes straight on
const _pcCs=paintCards;paintCards=function(lv){_pcCs(lv);const l=Math.max(lv||levelNow(),keepLv()),t=csTier(l,csC().frame),d=cardTier(l);if(t===d)return;
  document.querySelectorAll('.trainer,#trainerBody .tcard').forEach(el=>{el.classList.remove('cf-'+d[1]);el.classList.add('cf-'+t[1]);const b=el.querySelector(':scope>.cf-badge');if(b)b.textContent=t[2]})};
const _rcCs=revealCard;revealCard=function(it){delete csC().frame;save2();return _rcCs(it)};

/* ---------- the big card: hold it, tilt it, spin it ---------- */
let csBig=null;
function csPair(x){const el=document.createElement('div');el.className='cs-pair';const f=csMake(x),b=csBack([...f.classList].find(c=>c.startsWith('cf-')));el.append(f,b);return el}
async function csHold(from){if(csBig||busy)return;const x=csData(),W=Math.min(358,$('#trainerBody')?.clientWidth||358,innerWidth-32),ov=document.createElement('div');ov.className='cs-big';ov.setAttribute('data-noswipe','');ov.setAttribute('role','dialog');ov.setAttribute('aria-label','My trainer card');
  const pair=csPair(x);pair.style.width=W+'px';ov.innerHTML='<i class="cs-dim"></i><div class="cs-air"></div><div class="cs-hint mask"><span>Tilt it to catch the light. Tap to turn it over.</span></div><button class="cs-x" aria-label="Put my card back">✕</button><button class="cs-edit">Change my card</button>';
  ov.style.setProperty('--tc',tpCol()[0]);ov.querySelector('.cs-air').append(pair);document.body.append(ov);const H=pair.offsetHeight,Z=Math.min(1.12,(innerHeight-176)/H,(innerWidth-32)/W),air=ov.querySelector('.cs-air');air.style.width=W+'px';air.style.height=H+'px';
  const r=from.getBoundingClientRect(),A={x:r.left+r.width/2,y:r.top+r.height/2},C={x:innerWidth/2,y:(innerHeight-44)/2},z0=from.offsetWidth/W;
  const E=csLight(pair,{spin:true,deg:9}),place=(q,z)=>{const p=arcPoint(A,C,q,.18);air.style.transform=`translate(${p.x-W/2}px,${p.y-H/2}px) scale(${z})`};
  csBig={ov,E,busy:true};from.style.visibility='hidden';sfx?.('pop');buzz(8);place(0,z0);void ov.offsetWidth;ov.classList.add('in');csSensor(E);
  // lifts off on an arc and turns once all the way round, so he sees there is a back
  await play(900,t=>{const q=springX(t/1000,.62,.08),s=springX(t/1000,.8,0);place(clamp01(q),lerp(z0,Z,q));E.ry=E.tr=360*s;E.draw()});E.ry=E.tr=0;E.draw();place(1,Z);riseIn(ov);csBig.busy=false;E.sweep(1700);
  let d=null;const air2=ov;
  air2.addEventListener('pointerdown',e=>{if(e.target.closest('button')||csBig?.busy||d)return;d={id:e.pointerId,x:e.clientX,y:e.clientY,r:E.ry,lx:e.clientX,lt:performance.now(),v:0,far:0};E.auto=null;E.held=true;E.vr=0;ov.setPointerCapture?.(e.pointerId);E.wake()});
  air2.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x,dy=e.clientY-d.y,now=performance.now();d.far=Math.max(d.far,Math.hypot(dx,dy));d.v=lerp(d.v,(e.clientX-d.lx)/Math.max(4,now-d.lt),.5);d.lx=e.clientX;d.lt=now;
    E.ry=d.r+dx*180/(W*Z*.9);E.ty=Math.max(-1.4,Math.min(1.4,dy/110));if(RM)E.draw()}); // a drag of nine tenths of the card's width is half a turn
  const up=e=>{if(!d||e.pointerId!==d.id)return;const g=d;d=null;E.held=false;E.ty=0;const v=performance.now()-g.lt>90?0:g.v*1000*180/(W*Z*.9);
    if(g.far<8&&e.type==='pointerup'){E.tr=Math.round(E.ry/180)*180+180;sfx?.('flip');buzz(8)}else{const n=Math.round((E.ry+v*.16)/180)*180;if(Math.abs(n-g.r)>90)sfx?.('flip');E.tr=n;E.vr=v}E.wake()};
  air2.addEventListener('pointerup',up);air2.addEventListener('pointercancel',up);
  const home=csBig.home=async()=>{if(!csBig||csBig.busy)return;csBig.busy=true;csSensor(null);E.held=false;E.auto=null;const n=Math.round(E.ry/360)*360,s0=E.ry-n;ov.classList.add('out');
    const t=from.closest('#v-trainer')&&$('#trainerBody .tp-hero')||from,q=t.getBoundingClientRect(),B={x:q.left+q.width/2,y:q.top+q.height/2};E.x=E.y=E.tx=E.ty=E.sx=E.sy=0;
    await play(460,t=>{const u=HAND(t/460),p=arcPoint(C,B,u,-.18);air.style.transform=`translate(${p.x-W/2}px,${p.y-H/2}px) scale(${lerp(Z,z0,u)})`;E.ry=E.tr=s0*(1-u);E.draw()});t.style.visibility=from.style.visibility='';ov.remove();csBig=null};
  ov.querySelector('.cs-x').onclick=home;ov.querySelector('.cs-edit').onclick=async()=>{await home();openProfile()}}
const _abCs=appBack;appBack=function(){if(csBig){csBig.home();return}_abCs()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&csBig){e.stopImmediatePropagation();csBig.home()}},true);

/* ---------- the studio ---------- */
const CS_TABS=[['shine','Shine'],['marks','Stamps'],['scene','Picture'],['partner','Partner'],['fx','Effects'],['design','Design'],['stickers','Stickers'],['name','Name'],['back','Back']];
let csTab='shine';
openProfile=function(){csTry=null;openSheet('My trainer card',csStudio)};
function csStudio(body){const x=csData(),lv=csLv(),news=csNews(),cc=csC();cc.seen=lv;save2();
  body.innerHTML=`<div class="cs-ed"><div class="cs-prev" data-noswipe><div class="cs-air"></div></div>
   <div class="cs-bar"><button class="cs-dice" aria-label="Surprise me"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><g fill="currentColor" stroke="none"><circle cx="8.3" cy="8.3" r="1.6"/><circle cx="15.7" cy="8.3" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="8.3" cy="15.7" r="1.6"/><circle cx="15.7" cy="15.7" r="1.6"/></g></svg></button><div class="cs-tabs" role="tablist" aria-label="What to change">${CS_TABS.map(([k,l])=>`<button role="tab" data-cst="${k}" class="${news.some(n=>n.startsWith(k+':'))?'cs-new':''}">${l}</button>`).join('')}</div></div><div class="cs-tray"></div></div>`;
  const prev=body.querySelector('.cs-prev'),air=body.querySelector('.cs-air'),tray=body.querySelector('.cs-tray'),W=358;let pair=csPair(x),E,sel=null,run=0;pair.style.width=W+'px';air.append(pair);
  const fit=()=>{if(!prev.isConnected)return;const H=pair.offsetHeight||505,z=Math.min(1,(prev.clientHeight-14)/H,(prev.clientWidth-20)/W);air.style.width=W+'px';air.style.height=H+'px';air.style.transform=`translate(${(prev.clientWidth-W*z)/2}px,${(prev.clientHeight-H*z)/2}px) scale(${z})`};
  let hh=0;setTimeout(()=>body.querySelector('.cs-ed')?.classList.add('cs-in'),900);requestAnimationFrame(()=>{fit();const ro=new ResizeObserver(()=>{fit();if(hh!==pair.offsetHeight){hh=pair.offsetHeight;E.bind()}});ro.observe(prev);ro.observe(pair)});csStay(body);
  E=csLight(pair,{spin:true,deg:10});csFollow(E,prev,e=>!e.target.closest?.('button')&&!drag);csSensor(E);E.sweep(1900,450);
  const front=()=>[...pair.children].filter(e=>!e.classList.contains('cs-back')).pop();
  // every new look spreads across the card from the podium, then the light passes over it
  async function look(sweep=true){const id=++run,old=[...pair.children].filter(e=>!e.classList.contains('cs-back'));old.slice(0,-1).forEach(e=>e.remove());const was=old[old.length-1];was.style.clipPath='';was.classList.add('cs-old');const now=csMake(x),b=csBack([...now.classList].find(c=>c.startsWith('cf-')));
    pair.querySelector('.cs-back').replaceWith(b);if(RM||csTab==='back'){was.replaceWith(now);E.bind();return}
    now.classList.add('cs-on');was.after(now);E.bind();const h=now.offsetHeight,R=Math.hypot(W/2,h*.55)+30;if(sweep)E.sweep(1700,120);
    await play(560,t=>{if(id===run)now.style.clipPath=`circle(${R*HAND(t/560)}px at 50% 46%)`});if(id!==run)return;was.remove();now.classList.remove('cs-on');now.style.clipPath='';E.bind()}
  const say=t=>{const s=tray.querySelector('.cs-say');if(s)s.innerHTML=`<span class="mask"><span>${t}</span></span>`,riseIn(s)};
  const item=(k,id,name,need,pic,on)=>{const lock=lv<need;return `<button class="cs-it ${lock?'lock':''} ${news.includes(csTab+':'+id)?'cs-new':''}" data-cso="${k}" data-v="${id}" data-need="${need}" aria-pressed="${on}"><span class="cs-pic">${pic}</span><b>${name}</b>${lock?`<small>Level ${need}</small>`:''}</button>`};
  // the things he owns of one kind, then a way to get more
  const mine=(kind,cur,pic)=>csMine(kind).map(r=>item(kind,r[0],r[1],0,pic(r),cur===r[0])).join('')+(csMine(kind).length<MS_KIND[kind].list.length?`<button class="cs-it cs-more" data-aisle="${MS_KIND[kind].aisle}"><span class="cs-pic"><i class="ms-bag"></i></span><b>Get more</b></button>`:'');
  const mini=(st,f)=>`<span class="cs-mc m-${st}">${st==='normal'?'':csFoil(f)}<i></i></span>`,row=h=>`<div class="cs-row">${h}</div>`,H=(t,s='')=>`<h3 class="cs-h">${t}</h3>${s}`;
  function draw(){const c=csCfg(),col=tpCol()[0];body.querySelectorAll('[data-cst]').forEach(b=>{const on=b.dataset.cst===csTab;b.setAttribute('aria-selected',on);if(on){b.classList.remove('cs-new');const T=b.parentElement;T.scrollTo({left:b.offsetLeft-T.offsetLeft-T.clientWidth/2+b.offsetWidth/2,behavior:RM?'auto':'smooth'})}});tray.style.setProperty('--tc',col);sel=null;pair.classList.toggle('cs-place',csTab==='stickers');
    E.tr=csTab==='back'?180:0;E.wake();
    if(csTab==='shine'){const s=CS_STYLES.find(s=>s[0]===c.style);tray.innerHTML=H('Card style')+row(mine('style',c.style,s=>mini(s[0],c.foil)))+`<p class="cs-say">${csStyleSay(s)}</p>`+H('Foil pattern')+row(mine('foil',c.foil,f=>`<span class="cs-mc m-full">${csFoil(f[0])}</span>`))}
    if(csTab==='marks')tray.innerHTML=H('Stamp')+row(mine('stamp',c.stamp,s=>s[0]?mkStamp(s[0]):'<i class="mk-no"></i>'))+`<p class="cs-say">${csMarkSay()}</p>`+H('Badge')+row(mine('badge',c.badge,b=>b[0]?mkBadge(b[0],'ic'):'<i class="mk-no"></i>'))
    if(csTab==='scene'){const k0=prof.bg||'auto',sw=k=>k==='auto'?(prof.fav?tc(prof.fav)[0]:'#ff4656'):k==='gold'?'#ffcf3a':k==='night'?'#3a3f7a':k==='rainbow'?'#fff':T[k][0];
      tray.innerHTML=H('Scene')+row(mine('scene',c.scene,s=>csScenePic(s[0])))+'<p class="cs-say"></p>'+H('Colour')+`<div class="cs-row cs-cols">${AV_COLOURS.map(([k,l])=>`<button class="avcol ${k==='rainbow'?'rb':''}" data-bg="${k}" aria-pressed="${k0===k}" style="--c:${sw(k)}"><i></i><span>${l}</span></button>`).join('')}</div>`}
    if(csTab==='partner'){const L=PARTNERS.includes(prof.partner)||!prof.partner?PARTNERS:[prof.partner,...PARTNERS];
      tray.innerHTML=H('Partner')+`<div class="cs-row two">${L.map(n=>`<button class="partner ${prof.partner===n?'on':''}" data-pn="${n}" aria-pressed="${prof.partner===n}"><img src="${ART(n)}" alt="" loading="lazy">${esc(byNo(n).name)}</button>`).join('')}</div><p class="cs-say"></p>`+H('Colours')+row(item('shiny','','Normal',1,prof.partner?`<img src="${ART(prof.partner)}" alt="">`:'',!c.shiny)+(csOwn('tint','shiny')?item('shiny','1','Shiny',0,prof.partner?`<img src="${ARTS(prof.partner,true)}" alt="">`:'✨',!!c.shiny):'<button class="cs-it cs-more" data-aisle="fx"><span class="cs-pic"><i class="ms-bag"></i></span><b>Get shiny</b></button>'))}
    if(csTab==='fx'){const A=rwState(),got=RW_AURAS.filter(a=>A.claimed[a[0]]);tray.innerHTML=H('Floating around my partner')+row(mine('fx',A.aura?null:c.fx,f=>`<span class="cs-sc">${csParts(f[0],6)}</span>`))+'<p class="cs-say"></p>'+H('Auras from the Reward road')+(got.length?row(got.map(a=>item('aura',a[1],a[2].replace(' aura',''),1,`<span class="cs-sc rw-swatch"><span class="rw-aura a-${a[1]}">${rwSparks(5)}</span></span>`,A.aura===a[1])).join('')):`<p class="cs-say">Your first aura is on the Reward road at level ${RW_AURAS[0][0]}.</p>`)}
    if(csTab==='design'){const t=csTier(lv,c.frame);tray.innerHTML=H('Card design')+row([...CARD_TIERS].sort((a,b)=>(lv<a[0])-(lv<b[0])||(lv<a[0]?a[0]-b[0]:b[0]-a[0])).map(q=>item('frame',q[1],q[2].replace(' card',''),q[0],`<span class="cs-mc tcard tp-hero cf-${q[1]}"><span class="cf-fx"></span><span class="tp-frame"></span></span>`,t===q)).join(''))
      +H('Border')+row(mine('edge',c.edge,e=>`<span class="cs-mc tcard tp-hero cf-${t[1]} ${e[0]?'mk-e-'+e[0]:''}"><span class="tp-frame"></span></span>`))
      +H('Rarity symbol')+row(CS_RAR.map(r=>{const n=csHas(r[4]);return `<button class="cs-it ${n?'':'lock'}" data-cso="rar" data-v="${r[0]}" data-need="${n?0:999}" aria-pressed="${c.rar===r[0]}"><span class="cs-pic">${csSym(r[0],1)}</span><b>${r[1]}</b></button>`}).join(''))+`<p class="cs-say">${csRarSay(CS_RAR.find(r=>r[0]===c.rar))}</p>`}
    if(csTab==='stickers'){const m=MT(),K=Object.keys(m.stickers);tray.innerHTML=H('My stickers')+(K.length?`<p class="cs-say">${m.onCard.length?'Drag them anywhere on the card.':`Tap a sticker to put it on. You can wear ${CS_MAXST}.`}</p><div class="cs-tools" hidden><button data-tool="less">Smaller</button><button data-tool="more">Bigger</button><button data-tool="turn">Turn</button><button data-tool="off">Take off</button></div><div class="cs-row two st">${K.map(k=>`<button class="cs-stk" data-stk="${k}" aria-pressed="${m.onCard.includes(k)}" aria-label="${esc(byNo(+k.split(':')[0])?.name||'')} sticker">${stHTML(k)}</button>`).join('')}</div>`:'<p class="cs-say">You have no stickers yet. Sticker packs are in the Poké Mart.</p>')+'<button class="cs-link" data-fn="openMart">Get stickers in the Poké Mart</button>'}
    if(csTab==='name'){const S=rwState(),ti=RW_TITLES.filter(([l])=>S.claimed[l]&&RW[l].kind==='title'),m=MT(),ns=MT_NAMES.filter(n=>!n[2]||m.owned['n'+n[0]]);
      tray.innerHTML=`<label class="fl">My name<input id="pfName" maxlength="20" autocomplete="off" value="${esc(prof.name||'')}" placeholder="Type your name"></label>`+(ti.length?H('Title')+`<div class="cs-row pills"><button data-ttl="" aria-pressed="${!S.title}">No title</button>${ti.map(([,t])=>`<button data-ttl="${esc(t)}" aria-pressed="${S.title===t}">${esc(t)}</button>`).join('')}</div>`:'')
       +H('Name style')+`<div class="cs-row pills">${ns.map(n=>`<button data-ns="${n[0]}" aria-pressed="${(m.name||'')===n[0]}"><span class="mt-ns ns-${n[0]||'plain'}">${n[1]}</span></button>`).join('')}<button data-fn="openMart">More in the Poké Mart</button></div>`
       +H('Favourite type')+`<div class="cs-row pills">${Object.keys(T).map(k=>`<button data-ft="${k}" aria-pressed="${prof.fav===k}"><i class="dot" style="background:${T[k][0]}"></i>${T[k][3]}</button>`).join('')}</div>`}
    if(csTab==='back'){const s=csC().show,L=csCards().filter(k=>k.img),n=k=>rlOf(k.rarity).n,seen=new Set(),F=L.sort((a,b)=>n(b)-n(a)||String(b.date||'').localeCompare(String(a.date||''))).filter(k=>!seen.has(k.id)&&seen.add(k.id)).slice(0,60);
      tray.innerHTML=H('Sign your card')+`<div class="cs-pad" data-noswipe><canvas aria-label="Sign here with your finger"></canvas><span>Sign here with your finger</span></div><div class="cs-inks">${['#1b3fae','#15171f','#c2182b','#6a2fd0','#0d7a4a'].map(k=>`<button data-ink="${k}" style="--c:${k}" aria-label="Ink colour" aria-pressed="${(csC().sig?.c||'#1b3fae')===k}"></button>`).join('')}<button class="cs-clr">Start again</button></div>`
       +H('My favourite card')+(F.length?`<div class="cs-row">${F.map(k=>`<button class="cs-fav" data-fid="${esc(k.id)}" data-fno="${Object.keys(own).find(n=>own[n].includes(k))}" aria-pressed="${!!s&&s.id===k.id}"><img src="${esc(k.img)}" alt="${esc(k.name||'')}" loading="lazy"></button>`).join('')}</div>`:'<p class="cs-say">Add a card to your Pokédex and you can show it off here.</p>');csPad(tray,()=>back())}
    tray.scrollTop=0;tray.querySelectorAll('[aria-pressed=true]').forEach(b=>{const r=b.closest('.cs-row');if(r)r.scrollLeft=b.offsetLeft-r.clientWidth/2+b.offsetWidth/2});
    if(!RM)tray.querySelectorAll('.cs-row>*').forEach((e,i)=>{if(i<9)e.animate([{transform:'translateY(26px) scale(.86)'},{transform:'none'}],{duration:SP_MS.lift,easing:SP_CSS.lift,delay:i*24,fill:'backwards'})})}
  const back=()=>{const b=csBack([...front().classList].find(c=>c.startsWith('cf-')));pair.querySelector('.cs-back').replaceWith(b);E.bind()};
  let late=0;const press=(b,sel)=>tray.querySelectorAll(sel).forEach(o=>o.setAttribute('aria-pressed',o===b));
  function choose(b){const k=b.dataset.cso,v=b.dataset.v,need=+b.dataset.need,lock=k==='rar'?need>0:lv<need,cc=csC(),key=k==='shiny'?'shiny':k;press(b,`[data-cso="${k}"]`);if(k==='fx'||k==='aura')press(b,'[data-cso=fx],[data-cso=aura]');
    if(k==='aura'){csTry=null;rwState().aura=v;save2();look();return}
    if(lock)csTry={[key]:v};else{csTry=null;if(k==='frame')cc.frame=v===cardTier(lv)[1]?'':v;else cc[key]=v;if(k==='fx')rwState().aura='';save2()}
    const L=k==='style'?CS_STYLES:k==='foil'?CS_FOILS:null,r=k==='rar'&&CS_RAR.find(r=>r[0]===v);
    if(k==='rar')say(csRarSay(r));else if(lock)say(`Just trying it on. It's yours at <b>level ${need}</b>.`);else if(k==='style'){say(csStyleSay(CS_STYLES.find(s=>s[0]===v)))}else if(k==='stamp'||k==='badge')say(csMarkSay(k));else if(tray.querySelector('.cs-say b'))say(k==='foil'?csStyleSay(CS_STYLES.find(s=>s[0]===csCfg().style)):'');
    if(k==='foil'&&csCfg().style==='normal'){csTry={...csTry,style:'holo'};if(!lock){csTry=null;cc.style='holo';save2()}press(tray.querySelector('[data-cso=style][data-v=holo]'),'[data-cso=style]')}
    if(k==='foil')tray.querySelectorAll('[data-cso=style] .cs-foil').forEach(f=>{f.outerHTML=csFoil(v)});
    if(k==='shiny')spin();else look()}
  // a new partner comes round on the same spin: edge-on is where it changes
  async function spin(){const id=++run,no=prof.partner,c=csCfg(),pal=front().querySelector('.tp-pal'),had=!!pal;if(!had){await look();return}const im=new Image();im.alt='';im.src=c.shiny?ARTS(no,true):ART(no);await Promise.race([im.decode().catch(()=>{im.src=ART(no)}),wait(1500)]);if(id!==run)return;let done=0;
    const swap=()=>{if(!done){done=1;pal.replaceChildren(im)}};await play(420,t=>{if(id!==run)return;const a=Math.PI*HAND(t/420);if(a>=Math.PI/2)swap();pal.style.transform=`scaleX(${Math.abs(Math.cos(a))})`});if(id!==run)return;swap();pal.style.transform='';back();tpHop(front())}
  const stick=()=>{const s=front().querySelector('.cs-sts');s.innerHTML=csStickers();mark()},mark=()=>{front().querySelectorAll('.cs-st').forEach(e=>e.classList.toggle('sel',e.dataset.k===sel));const t=tray.querySelector('.cs-tools');if(t)t.hidden=!sel;const p=tray.querySelector('.cs-say');if(p)p.hidden=!!sel};
  const pose=(k,f)=>{const cc=csC(),p=[...csPose(k,Math.max(0,MT().onCard.indexOf(k)))];f(p);cc.st=cc.st||{};cc.st[k]=p.map(v=>+v.toFixed(2))};
  // stickers follow the finger exactly, from wherever on the sticker he grabbed
  let drag=null;prev.addEventListener('pointerdown',e=>{if(csTab!=='stickers')return;const r=front().querySelector('.cs-sts').getBoundingClientRect();
    const hit=[...front().querySelectorAll('.cs-st')].map(s=>{const b=s.getBoundingClientRect();return [s,Math.hypot(b.left+b.width/2-e.clientX,b.top+b.height/2-e.clientY),b.width/2]}).filter(h=>h[1]<Math.max(26,h[2]*1.15)).sort((a,b)=>a[1]-b[1])[0];
    if(!hit){sel=null;mark();return}const k=hit[0].dataset.k;MT().onCard.forEach((q,i)=>pose(q,()=>{}));const p=csPose(k,0);sel=k;mark();sfx?.('pop');buzz(8);E.auto=null;E.lean(0,0);drag={k,el:hit[0],id:e.pointerId,ox:p[0]-(e.clientX-r.left)/r.width*100,oy:p[1]-(e.clientY-r.top)/r.height*100,r};hit[0].classList.add('up');prev.setPointerCapture?.(e.pointerId)},true);
  prev.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const {r,k,el}=drag,x=Math.max(6,Math.min(94,(e.clientX-r.left)/r.width*100+drag.ox)),y=Math.max(4,Math.min(96,(e.clientY-r.top)/r.height*100+drag.oy));pose(k,p=>{p[0]=x;p[1]=y});el.style.left=x+'%';el.style.top=y+'%'},true);
  const drop=()=>{if(!drag)return;drag.el.classList.remove('up');drag=null;save2();sfx?.('tap')};prev.addEventListener('pointerup',drop,true);prev.addEventListener('pointercancel',drop,true);
  body.querySelector('.cs-dice').addEventListener('click',()=>{const pick=(L,not)=>{const o=csMine(L),q=o.filter(i=>i[0]!==not&&i[0]!=='none'&&i[0]!=='normal'),z=q.length?q:o;return z[Math.floor(Math.random()*z.length)][0]},cc=csC(),c=csCfg();csTry=null;cc.style=pick('style',c.style);cc.foil=pick('foil',c.foil);cc.scene=pick('scene',c.scene);cc.fx=pick('fx',c.fx);cc.stamp=pick('stamp',c.stamp);cc.badge=pick('badge',c.badge);rwState().aura='';
    prof.bg=AV_COLOURS[1+Math.floor(Math.random()*(AV_COLOURS.length-1))][0];save2();paintAvatars();sfx?.('ball');buzz(12);if(csTab==='back'){csTab='shine'}look();draw()});
  body.querySelector('.cs-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-cst]');if(!b||b.dataset.cst===csTab)return;const undo=csTry;csTry=null;csTab=b.dataset.cst;sfx?.('tap');if(undo)look(false);draw()});
  tray.addEventListener('input',e=>{if(e.target.id!=='pfName')return;const v=e.target.value.trim().slice(0,20);prof.name=v||'Trainer';save2();front().querySelector('.pf-name').textContent=v||'Trainer';clearTimeout(late);late=setTimeout(back,350)});
  tray.addEventListener('change',e=>{if(e.target.id==='pfName')applyProfile()});tray.addEventListener('keydown',e=>{if(e.target.id==='pfName'&&e.key==='Enter')e.target.blur()});
  tray.addEventListener('click',e=>{const q=s=>e.target.closest(s),m=MT();let b;if(b=q('[data-aisle]')){sfx?.('tap');openMart(b.dataset.aisle)}
    else if(b=q('[data-cso]')){sfx?.('tap');buzz(6);choose(b)}
    else if(b=q('[data-bg]')){prof.bg=b.dataset.bg;save2();press(b,'[data-bg]');paintAvatars();tray.style.setProperty('--tc',tpCol()[0]);sfx?.('tap');look()}
    else if(b=q('[data-pn]')){if(+b.dataset.pn===prof.partner)return;const had=prof.partner;prof.partner=+b.dataset.pn;save2();applyProfile();press(b,'[data-pn]');tray.querySelectorAll('.partner').forEach(o=>o.classList.toggle('on',o===b));had?spin():look();tray.querySelectorAll('[data-cso=shiny] .cs-pic').forEach((p,i)=>p.innerHTML=`<img src="${i?ARTS(prof.partner,true):ART(prof.partner)}" alt="">`)}
    else if(b=q('[data-stk]')){const k=b.dataset.stk,i=m.onCard.indexOf(k);if(i>=0){m.onCard.splice(i,1);sel=null}else{if(m.onCard.length>=CS_MAXST){toast(`You can wear ${CS_MAXST} stickers. Take one off first.`);return}m.onCard.forEach(q=>pose(q,()=>{}));const n=m.onCard.length;if(!(csC().st||{})[k]){csC().st=csC().st||{};csC().st[k]=[[16,84,16,84,50][n],[9,16,46,44,8][n],1,[-12,10,8,-10,6][n]]}m.onCard.push(k);sel=k}
      save2();b.setAttribute('aria-pressed',m.onCard.includes(k));stick();const el=front().querySelector('.cs-st.sel .mt-st');if(el&&!RM)el.animate([{transform:'scale(2.1)'},{transform:'none'}],{duration:SP_MS.drop,easing:SP_CSS.drop});sfx?.('pop')}
    else if(b=q('[data-tool]')){if(!sel)return;const t=b.dataset.tool;if(t==='off'){m.onCard.splice(m.onCard.indexOf(sel),1);tray.querySelector(`[data-stk="${sel}"]`)?.setAttribute('aria-pressed',false);sel=null}else pose(sel,p=>{if(t==='less')p[2]=Math.max(.6,p[2]-.2);if(t==='more')p[2]=Math.min(2.2,p[2]+.2);if(t==='turn')p[3]=(p[3]+15)%360});
      save2();if(sel){const el=front().querySelector('.cs-st.sel'),p=csPose(sel,0);el.style.transform=`translate(-50%,-50%) rotate(${p[3]}deg) scale(${p[2]})`}else stick();sfx?.('tap')}
    else if(b=q('[data-ttl]')){rwState().title=b.dataset.ttl;save2();press(b,'[data-ttl]');look(false)}
    else if(b=q('[data-ns]')){m.name=b.dataset.ns;save2();mtApply();press(b,'[data-ns]')}
    else if(b=q('[data-ft]')){prof.fav=b.dataset.ft;save2();applyProfile();press(b,'[data-ft]');look()}
    else if(b=q('[data-ink]')){csC().sig={p:[],...csC().sig,c:b.dataset.ink};save2();press(b,'[data-ink]');back();tray.querySelector('canvas')._draw()}
    else if(b=q('.cs-clr')){csC().sig={p:[],c:csC().sig?.c};save2();back();tray.querySelector('canvas')._draw()}
    else if(b=q('[data-fid]')){csC().show={no:+b.dataset.fno,id:b.dataset.fid};save2();press(b,'[data-fid]');back();sfx?.('pop');const im=pair.querySelector('.cs-shw img');if(im&&!RM)im.animate([{transform:'scale(.2)'},{transform:'none'}],{duration:SP_MS.lift,easing:SP_CSS.lift})}});
  draw()}
// the studio page fits the space there is. When the keyboard comes up it fits the part above it, so he sees his name change on the card
function csStay(body){const s=body.closest('.sheet'),vv=window.visualViewport;if(!s||s._stay)return;s._stay=true;
  const set=()=>{const ed=s.querySelector('.cs-ed'),kb=!!ed&&!s.hidden&&!!vv&&vv.scale<1.05&&innerHeight-vv.height>120;ed?.classList.toggle('cs-kb',kb);s.style.top=kb?vv.offsetTop+'px':'';s.style.bottom=kb?'auto':'';s.style.height=kb?vv.height+'px':'';if(ed&&s.scrollTop)s.scrollTop=0};
  vv?.addEventListener('resize',set);vv?.addEventListener('scroll',set);s.addEventListener('scroll',()=>{if(s.scrollTop&&s.querySelector('.cs-ed'))s.scrollTop=0},{passive:true});s.addEventListener('focusout',()=>setTimeout(set,60))}
const csScenePic=k=>`<span class="cs-sc">${k==='stage'?'<span class="tp-beam b1"></span><span class="tp-beam b2"></span>':csScene(k)}</span>`;
const csMarkSay=k=>{const c=csCfg(),r=(k!=='badge'&&CS_STAMPS.find(s=>s[0]&&s[0]===c.stamp))||CS_BADGES.find(b=>b[0]&&b[0]===c.badge);return r?`<b>${r[1]}.</b> ${esc(r[7])}`:'A stamp or a badge makes even a common card a rare one.'};
const csStyleSay=s=>{const n=csCards().filter(c=>{const r=c.rarity||'',p=spOf(c);return s[0]==='holo'?/holo/i.test(r):s[0]==='reverse'?p.includes('reverse'):s[0]==='full'?p.includes('fullart')||['ultra','art','sir','gold'].includes(rlOf(r).k):false}).length;return esc(s[4])+(n?` <b>You have ${n} real one${n===1?'':'s'}.</b>`:'')};
const csRarSay=r=>{const n=csHas(r[4]);return n?`${r[5]} <b>You have ${n}.</b>`:`${r[5]} <b>Add a real one to your Pokédex to wear it.</b>`};
// house springs as CSS easings for the small one-off moves here
const SP_CSS={lift:toLinear(SP.lift).css,drop:toLinear(SP.drop).css},SP_MS={lift:toLinear(SP.lift).ms,drop:toLinear(SP.drop).ms};
const _shCs=closeSheet;closeSheet=async function(a){csTry=null;document.querySelector('.cs-in')?.classList.remove('cs-in');if(!csBig)csSensor(null);return _shCs(a)};

/* signing: his finger strokes, smoothed, kept as short paths in a 300 × 90 box */
function csPad(tray,done){const cv=tray.querySelector('.cs-pad canvas'),hint=tray.querySelector('.cs-pad span'),g=cv.getContext('2d');let P=null;const sig=()=>csC().sig||{p:[]};
  const path=q=>{let d=`M${q[0][0]} ${q[0][1]}`;if(q.length<3)return d+`L${q[q.length-1][0]+.5} ${q[q.length-1][1]}`;for(let i=1;i<q.length-1;i++)d+=`Q${q[i][0]} ${q[i][1]} ${(q[i][0]+q[i+1][0])/2} ${(q[i][1]+q[i+1][1])/2}`;return d};
  const draw=cv._draw=()=>{const w=cv.clientWidth;if(!w)return;const s=Math.min(3,devicePixelRatio||1);if(cv.width!==Math.round(w*s)){cv.width=Math.round(w*s);cv.height=Math.round(w*.3*s)}const k=cv.width/300;g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,300,90);g.lineWidth=3.4;g.lineCap=g.lineJoin='round';g.strokeStyle=sig().c||'#1b3fae';
    [...sig().p,...(P?[path(P)]:[])].forEach(d=>g.stroke(new Path2D(d)));hint.hidden=!!P||sig().p.length>0};
  const at=e=>{const r=cv.getBoundingClientRect();return [Math.round((e.clientX-r.left)/r.width*300),Math.round((e.clientY-r.top)/r.height*90)]};
  cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture?.(e.pointerId);P=[at(e)];draw()});
  cv.addEventListener('pointermove',e=>{if(!P)return;const p=at(e),l=P[P.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])<2.5)return;P.push(p);draw()});
  const up=()=>{if(!P)return;const s=sig(),d=path(P);P=null;if(s.p.join('').length+d.length<14000){csC().sig={p:[...s.p,d],c:s.c};save2()}draw();done()};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);requestAnimationFrame(draw)}
