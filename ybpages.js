/* ybpages.js: paints the pages of "My Card Book" (yearbook.js) on A4 canvases, for the screen and for paper.
   THE PAGE: 1240 × 1754 units is A4 at 150 units an inch, so 1 mm = 5.905 units and a real card (63 × 88 mm) is 372 × 520.
     Words and pictures stay 20 mm from both long sides, so hole punches never touch them. The coloured tab on the outside
     edge steps down the page from chapter to chapter, like the thumb tabs in a big reference book.
   INK: pages are white on purpose. Only the cover is full colour.
   Every picture is fetched with xrPic (recap.js), because a copy saved for showing on screen can't be painted.
   Names start yb. Loads after recap.js, nums.js and maker.js, before yearbook.js. */
const YB_W=1240,YB_H=1754,YB_M=118,YB_CW=YB_W-2*YB_M,YB_MM=YB_W/210,YB_INK='#14171f',YB_GREY='#5d6474',YB_LINE='#d5d9e2',YB_F='"Inter Tight",system-ui,-apple-system,sans-serif';
// chapters in book order: key, name on the "What goes in" list, tab colour
const YB_CH=[['year','My year in numbers','#2456d6'],['first','First cards','#16855a'],['best','Best pulls','#d42339'],['recs','Record breakers','#7a3bd6'],['worth','What my cards are worth','#b07400'],
  ['own','Cards I designed','#d43f86'],['pics','Photos and memories','#0a7f8a'],['all','Every card','#3f4960'],['letter','A letter to me, to fill in','#cf5320']];
const ybCol=k=>YB_CH.find(c=>c[0]===k)[2];
const ybDay=(d,y=true)=>{d=new Date(d||NaN);return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'long',...(y?{year:'numeric'}:{})})};

/* ---------- the year ---------- */
const ybYearOf=d=>new Date(d||NaN).getFullYear();
const ybCards=y=>xrAll().filter(c=>ybYearOf(c.date)===y).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
function ybYears(){const S=new Set(xrAll().map(c=>ybYearOf(c.date)).filter(y=>y>2000));return [...S].sort((a,b)=>b-a)}
function ybData(y,pics=[]){const all=xrAll(),L=ybCards(y),mine=L.filter(c=>!c.traded),before=new Set(all.filter(c=>ybYearOf(c.date)<y).map(c=>c.no));
  const mons=new Set(L.map(c=>c.no)),fresh=[...mons].filter(n=>!before.has(n)).length,G=new Map();L.forEach(c=>{const g=G.get(c.id);if(g)g.n++;else G.set(c.id,{c,n:1})});
  const M=Array(12).fill(0);L.forEach(c=>M[new Date(c.date).getMonth()]++);
  const best=mine.slice().sort((a,b)=>rlOf(b).n-rlOf(a).n||xrGBP(b)-xrGBP(a)),seen=new Set(),uniq=best.filter(c=>!seen.has(c.id)&&seen.add(c.id));
  const TC={};L.forEach(c=>{const t=byNo(c.no)?.types[0];if(t)TC[t]=(TC[t]||0)+1});const fav=Object.keys(TC).sort((a,b)=>TC[b]-TC[a])[0]||'fire';
  const mem=Object.keys(MEM).map(id=>({id,...MEM[id]})).filter(m=>ybYearOf(m.date)===y&&(m.photo||m.text)).map(m=>({t:m.date,text:m.text||'',load:m.photo?()=>memGet(m.id+':p'):null,card:all.find(c=>c.id===m.id)||null,name:m.name}));
  const own1=(CM.L||[]).filter(c=>ybYearOf(c.t0)===y);
  return {y,L,mine,best:uniq,fresh,mons:mons.size,groups:[...G.values()],M,fav,cards1:!all.some(c=>ybYearOf(c.date)<y),own:own1,
    packs:[...packs,...(pack&&pack.cards.length?[pack]:[])].filter(p=>ybYearOf(p.date)===y).length,
    pics:[...mem,...pics.filter(p=>p.y===y).map(p=>({t:p.t,text:p.text||'',load:async()=>p.blob}))].sort((a,b)=>String(a.t||'').localeCompare(String(b.t||''))),
    sum:L.reduce((s,c)=>s+xrGBP(c),0),lv:lvOf(xpOf(albums())),now:new Date()}}

/* ---------- which pages the book has ---------- */
const ybCut=(L,n)=>{const R=[];for(let i=0;i<L.length;i+=n)R.push(L.slice(i,i+n));return R};
const YB_ALL=49; // small pictures on one "every card" page: 7 × 7
function ybPlan(D,off={}){const P=[{k:'cover',t:'Cover',paint:ybCover}],on=k=>!off[k],add=(k,t,paint)=>P.push({k,t,paint});
  if(on('year'))add('year','My year in numbers',ybYear);
  if(on('first'))add('first','First cards',ybFirst);
  if(on('best')&&D.best.length)add('best','Best pulls',ybBest);
  if(on('recs')&&ybRecs(D).length)add('recs','Record breakers',ybRecords);
  if(on('worth')&&showGBP()&&D.sum>=.01)add('worth','What my cards are worth',ybWorth);
  if(on('own'))ybCut(D.own,4).forEach(L=>add('own','Cards I designed',(p,d)=>ybOwn(p,d,L)));
  if(on('pics'))ybCut(D.pics,2).forEach(L=>add('pics','Photos and memories',(p,d)=>ybPics(p,d,L)));
  if(on('all'))ybCut(D.groups,YB_ALL).forEach((L,i)=>add('all','Every card',(p,d)=>ybEvery(p,d,L,i)));
  if(on('letter'))add('letter','A letter to me',ybLetter);
  return P}

/* ---------- the pen: words and pictures in page units ---------- */
function ybPen(g){const font=(s,w)=>{g.font=`${w} ${s}px ${YB_F}`};
  const p={g,
    // one line. max = the widest it may be: it shrinks to 60% first, then loses its end
    text(s,x,y,size,{w=600,c=YB_INK,a='left',max=0,track=-.02}={}){s=String(s);let z=size;const set=()=>{font(z,w);if('letterSpacing' in g)g.letterSpacing=(z*track).toFixed(2)+'px'};set();
      if(max){while(g.measureText(s).width>max&&z>size*.6){z-=1;set()}if(g.measureText(s).width>max){const A=[...s];while(A.length>1&&g.measureText(A.join('')+'…').width>max)A.pop();s=A.join('').trimEnd()+'…'}}
      g.fillStyle=c;g.textAlign=a;g.fillText(s,x,y);const m=g.measureText(s).width;if('letterSpacing' in g)g.letterSpacing='0px';return m},
    // several lines; gives back the y under the last one
    para(s,x,y,width,size,{w=600,c=YB_INK,lh=1.32,lines=9,a='left'}={}){font(size,w);if('letterSpacing' in g)g.letterSpacing='0px';const R=[];let q='';
      const words=String(s).split(/\s+/).flatMap(v=>{const o=[];let r='';for(const ch of v){if(g.measureText(r+ch).width>width&&r){o.push(r);r=''}r+=ch}o.push(r);return o});
      for(const v of words){const t=q?q+' '+v:v;if(q&&g.measureText(t).width>width){R.push(q);q=v}else q=t}if(q)R.push(q);
      if(R.length>lines){R.length=lines;let e=R[lines-1];while(e&&g.measureText(e+'…').width>width)e=e.slice(0,-1);R[lines-1]=e.trimEnd()+'…'}
      R.forEach((t,i)=>{g.fillStyle=c;g.textAlign=a;g.fillText(t,x,y+i*size*lh)});return y+R.length*size*lh},
    box(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()},
    line(x1,y,x2,c=YB_LINE,t=2){g.fillStyle=c;g.fillRect(x1,y-t/2,x2-x1,t)},
    // a card. No picture: the Pokémon and its name on its type's colour
    async card(c,x,y,w,big,pre){const h=w*88/63,R=w*.045,im=pre!==undefined?await pre:await ybCardPic(c,big);g.save();g.shadowColor='#0b102640';g.shadowBlur=w*.05*ybK(g);g.shadowOffsetY=w*.018*ybK(g);this.box(x,y,w,h,R,'#e8ebf1');g.restore();
      g.save();g.beginPath();g.roundRect(x,y,w,h,R);g.clip();if(im){const k=Math.max(w/im.width,h/im.height);g.drawImage(im,x+(w-im.width*k)/2,y+(h-im.height*k)/2,im.width*k,im.height*k)}
      else{const a=await xrPic(ART(c.no));g.fillStyle=tc(byNo(c.no)?.types[0])[0]+'55';g.fillRect(x,y,w,h);if(a)g.drawImage(a,x+w*.08,y+h*.14,w*.84,w*.84);this.text(c.name,x+w/2,y+h*.92,w*.11,{w:700,a:'center',max:w*.88})}g.restore();return h},
    head(D,k,title,sub){const i=YB_CH.findIndex(c=>c[0]===k),c=ybCol(k);this.text(title,YB_M,226,88,{w:700,max:YB_CW,track:-.035});if(sub)this.text(sub,YB_M,282,32,{c:YB_GREY,max:YB_CW,track:-.01});
      const th=(YB_H-240)/YB_CH.length,y=120+i*th;g.fillStyle=c;g.beginPath();g.roundRect(YB_W-72,y,90,th-10,[16,0,0,16]);g.fill();this.text(this.no,YB_W-50,y+th/2+6,28,{w:700,c:'#fff',a:'center',track:0})}};
  return p}
const ybK=g=>g.getTransform().a; // canvas shadows ignore the scale, so they are multiplied by it
const ybCardPic=(c,big)=>c.photo?xrPic(c.photo):big?xrPic(c.imgL,c.img):xrPic(c.img,c.imgL);
async function ybPaint(D,P,i,k){try{await Promise.all(['700 90px "Inter Tight"','600 40px "Inter Tight"'].map(f=>document.fonts.load(f)))}catch(e){}
  const cv=document.createElement('canvas');cv.width=Math.round(YB_W*k);cv.height=Math.round(YB_H*k);const g=cv.getContext('2d');g.fillStyle='#ffffff';g.fillRect(0,0,cv.width,cv.height);g.scale(k,k);g.imageSmoothingQuality='high';
  const p=ybPen(g);p.no=i+1;p.k=k;await P[i].paint(p,D);return cv}

/* ---------- the cover: the year as big as the page, and his best card on top of it ---------- */
async function ybCover(p,D){const g=p.g,[c1,c2]=T[D.fav],B=D.best[0]||D.L[0],im=B&&await ybCardPic(B,1);g.fillStyle=c2;g.fillRect(0,0,YB_W,YB_H);
  // two digits a line, each line stretched to the width of the page
  const y=String(D.y),rows=[y.slice(0,2),y.slice(2)];g.textAlign='left';g.textBaseline='alphabetic';rows.forEach((s,i)=>{g.font=`700 700px ${YB_F}`;const m=g.measureText(s),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent,H=590;
    g.save();g.translate(80,140+H+i*(H+44));g.scale((YB_W-160)/w,H/h);g.fillStyle=c1;g.fillText(s,m.actualBoundingBoxLeft,0);g.restore()});
  const w=520,h=w*88/63;g.save();g.translate(YB_W/2,760);g.rotate(-5*Math.PI/180);if(B)await p.card(B,-w/2,-h/2,w,1,Promise.resolve(im));g.restore();
  const who=xrWho();p.text(who==='My'?'My':who,YB_M-20,1568,124,{w:700,c:'#fff',max:YB_CW+40,track:-.035});p.text('Card Book',YB_M-20,1668,84,{w:700,c:c1,max:YB_CW,track:-.03})}

/* ---------- my year in numbers ---------- */
async function ybYear(p,D){const live=D.now<new Date(D.y+1,0,1),b=nmBday(),end=live?D.now:new Date(D.y,11,31),age=b?nmYears(b,end):0,cm=D.now<new Date(D.y+1,2,1)?NM.cm:0;p.head(D,'year',`My ${D.y} in numbers`,live?`Counted on ${ybDay(D.now)}`:'');
  const col=ybCol('year'),R=[[D.L.length,D.L.length===1?'card':'cards'],[D.mons,'different Pokémon'],...(D.cards1?[]:[[D.fresh,'new to me that year']]),...(D.packs?[[D.packs,D.packs===1?'pack opened':'packs opened']]:[]),['Level '+D.lv,rankOf(D.lv)+(live?'':', when this book was made')]];
  let y=440;R.forEach(([v,t])=>{const w=p.text(typeof v==='number'?nmN(v):v,YB_M,y,128,{w:700,c:col,track:-.04});p.text(t,YB_M+w+28,y,44,{max:YB_CW-w-28});p.line(YB_M,y+34,YB_W-YB_M);y+=158});
  // his height is only known as it is now, so a book made long after its year leaves it out (cm)
  // months of the year, or the days when every card came in one month
  const busy=D.M.filter(Boolean).length,m=D.M.findIndex(Boolean),days=new Date(D.y,m+1,0).getDate(),V=busy>1?D.M:Array.from({length:days},(_,i)=>D.L.filter(c=>new Date(c.date).getDate()===i+1).length),mx=Math.max(...V),top=y+30,base=1500-(age||cm?60:0),n=V.length,sw=YB_CW/n,bw=sw*.7,H=base-top-110;
  p.text(busy>1?'Cards each month':`Cards each day in ${nmMs[m]}`,YB_M,top+24,40,{w:700});V.forEach((v,i)=>{const h=v?Math.max(8,H*v/mx):3,x=YB_M+i*sw+(sw-bw)/2;p.box(x,base-h,bw,h,[Math.min(8,bw/3,h/2),Math.min(8,bw/3,h/2),0,0],v===mx?col:v?'#9fb6f0':YB_LINE);
    if(v)p.text(v,x+bw/2,base-h-12,busy>1?28:20,{w:700,a:'center',track:0});p.text(busy>1?nmMs[i].slice(0,3):i+1,x+bw/2,base+34,busy>1?26:18,{c:YB_GREY,a:'center',track:0})});
  if(age||cm)p.text([age?`I was ${age}`:'',cm?`${age?'':'I was '}${cm} cm tall`:''].filter(Boolean).join(' and ')+(live?' when I made this book.':' at the end of the year.'),YB_M,1590,44,{w:700,max:YB_CW})}

/* ---------- first cards ---------- */
async function ybFirst(p,D){const L=[],S=new Set();for(const c of D.L)if(!S.has(c.id)){S.add(c.id);L.push(c)}const [A,...R]=L,col=ybCol('first');p.head(D,'first',D.cards1?'My very first cards':`My first cards of ${D.y}`,D.cards1?'The cards that started my Pokédex':'');
  const w=440,h=w*88/63,x=YB_M+w+52,rw=YB_W-YB_M-x;const Q=R.slice(0,8),pics=Q.map(c=>ybCardPic(c));await p.card(A,YB_M,350,w,1);p.text('Number 1',x,430,44,{w:700,c:col});let y=p.para(A.name,x,520,rw,76,{w:700,lh:1.08,lines:3});
  y=p.para(`${A.set?`From the ${A.set} set. `:''}Added on ${ybDay(A.date)}.`,x,y,rw,36,{c:YB_GREY,lines:5});await ybRow(p,Q,pics,1010,4,(c,i)=>`${i+2}. ${c.name}`,2)}
// rows of cards with a name under each. Four across: (1004 − 3 × 36) ÷ 4 = 224 wide
async function ybRow(p,L,pics,y,cols,say,rows,gap=36){const w=(YB_CW-gap*(cols-1))/cols,h=w*88/63,fit=Math.min(1,((YB_H-90-y)/rows-58)/h),cw=w*fit,ch=h*fit;
  for(let i=0;i<L.length;i++){const x=YB_M+(i%cols)*(w+gap)+(w-cw)/2,Y=y+Math.floor(i/cols)*(ch+58);await p.card(L[i],x,Y,cw,0,pics[i]);p.text(say(L[i],i),x+cw/2,Y+ch+36,25,{a:'center',max:w,track:-.01})}}

/* ---------- best pulls: the best one at the size of the real card ---------- */
async function ybBest(p,D){const [A,...R]=D.best,col=ybCol('best'),w=63*YB_MM,x=YB_M+w+52,rw=YB_W-YB_M-x,o=nmOdds(A),l=rlOf(A);p.head(D,'best',`My best pulls of ${D.y}`,'The rarest cards I found');
  const Q=R.slice(0,8),pics=Q.map(c=>ybCardPic(c));await p.card(A,YB_M,350,w,1);p.text('Best of all',x,392,44,{w:700,c:col});let y=p.para(A.name,x,476,rw,72,{w:700,lh:1.08,lines:2});
  if(A.rarity){p.g.font=`700 28px ${YB_F}`;const t=nmRarSay(A.rarity),cw=Math.min(rw,p.g.measureText(t).width+44);p.box(x,y-40,cw,50,25,l.c);p.text(t,x+cw/2,y-5,28,{w:700,a:'center',max:cw-30,track:0});y+=70}
  y=p.para(`${A.set?`From the ${A.set} set. `:''}Found on ${ybDay(A.date)}.`,x,y,rw,34,{c:YB_GREY,lines:3});if(o?.hit&&o.one)p.para(`About 1 pack in every ${nmIn(o.one)} has this exact card.`,x,Math.min(y+14,830),rw,34,{w:700,lines:2});
  p.text('About as big as the real card',YB_M+w/2,350+w*88/63+40,24,{c:YB_GREY,a:'center'});if(Q.length)await ybRow(p,Q,pics,966,4,c=>c.name,2)}

/* ---------- record breakers ---------- */
const ybRecs=D=>NM_REC.filter(R=>R[0]!=='val').map(R=>({R,b:nmTop(R[0]==='rare'?D.mine:D.L,R)})).filter(x=>x.b);
async function ybRecords(p,D){const L=ybRecs(D),col=ybCol('recs'),K=nmLuck(D.mine),luck=K.x!=null,top=330,step=Math.min(168,(YB_H-90-top-(luck?150:0))/L.length),ch=step-24,cw=ch*63/88,pics=L.map(({b})=>ybCardPic(b.c));p.head(D,'recs',`Records of ${D.y}`,'The biggest, smallest, oldest and strongest');
  for(let i=0;i<L.length;i++){const {R,b}=L[i],y=top+i*step,x=YB_M+cw+34,right=YB_W-YB_M;await p.card(b.c,YB_M,y,cw,0,pics[i]);const vw=p.text(R[4](b.v),right,y+ch/2+22,64,{w:700,c:col,a:'right',max:470,track:-.03});
    p.text(R[1],x,y+ch/2-6,40,{w:700,max:right-x-vw-24});p.text(b.c.name,x,y+ch/2+36,30,{c:YB_GREY,max:right-x-vw-24});if(i<L.length-1)p.line(YB_M,y+step-12,right)}
  if(luck){const y=top+L.length*step+70;const lw=p.text(nmN(K.x,1)+'×',YB_M,y+30,92,{w:700,c:col})+36;p.para(`My luck score. I found ${nmS(K.hits,'big hit')}, and an average collector finds about ${nmN(K.exp,1)} in that many packs.`,YB_M+lw,y-14,YB_CW-lw,32,{lines:3})}}

/* ---------- what they are worth: prices from the day the book was made, to look back on ---------- */
async function ybWorth(p,D){const S=new Set(),L=D.L.slice().sort((a,b)=>xrGBP(b)-xrGBP(a)).filter(c=>xrGBP(c)>0&&!S.has(c.id)&&S.add(c.id)).slice(0,8),col=ybCol('worth'),pics=L.map(c=>ybCardPic(c));p.head(D,'worth','What my cards are worth',`Guide prices on ${ybDay(D.now)}`);
  p.text('about '+fmtGBP(D.sum),YB_M,480,150,{w:700,c:col,max:YB_CW,track:-.04});p.text(`for all ${nmN(D.L.length)} card${D.L.length===1?'':'s'} from ${D.y}`,YB_M,548,40,{c:YB_GREY,max:YB_CW});
  const top=620,step=(1500-top)/8,ch=step-14,cw=ch*63/88;for(let i=0;i<L.length;i++){const c=L[i],y=top+i*step,x=YB_M+cw+30,vw=p.text((cardGBP(c.id,c).est?'about ':'')+fmtGBP(xrGBP(c)),YB_W-YB_M,y+ch/2+18,52,{w:700,a:'right'});await p.card(c,YB_M,y,cw,0,pics[i]);p.text(c.name,x,y+ch/2-2,36,{w:700,max:YB_W-YB_M-vw-30-x});p.text(c.set||'',x,y+ch/2+34,26,{c:YB_GREY,max:YB_W-YB_M-vw-30-x});p.line(YB_M,y+step-7,YB_W-YB_M)}
  p.text('Look up the top one again in ten years. My guess:',YB_M,1610,34,{w:700,max:720});p.text('£',YB_M+760,1610,44,{w:700});p.line(YB_M+794,1616,YB_W-YB_M,YB_INK,3)}

/* ---------- cards he designed: printed at real card size ---------- */
async function ybOwn(p,D,L){p.head(D,'own','Cards I designed','Invented by me, and nobody else has them');const w=63*YB_MM,h=88*YB_MM,gx=(YB_CW-2*w)/3;
  for(let i=0;i<L.length;i++){const c=L[i],one=L.length===1,x=one?(YB_W-w)/2:YB_M+gx+(i%2)*(w+gx),y=360+Math.floor(i/2)*(h+124);let im=null;try{const S=await cmOpen(c);im=await cmPaint(document.createElement('canvas'),c,cmCompose(c,S),Math.round(w*p.k),cmBy())}catch(e){im=await cmImg(c.thumb)}
    if(im)p.g.drawImage(im,x,y,w,h);p.text(c.name||'My card',x+w/2,y+h+42,32,{w:700,a:'center',max:w+40});p.text('Made on '+ybDay(c.t0,false),x+w/2,y+h+78,25,{c:YB_GREY,a:'center'})}}

/* ---------- photos and memories: two on a page ---------- */
async function ybPics(p,D,L){p.head(D,'pics','Photos and memories','');const RH=L.length===1?1360:690,g=p.g; // a photo on its own gets the whole page
  for(let i=0;i<L.length;i++){const m=L[i],y=300+i*(RH+20),im=m.load?await cmImg(await m.load().catch(()=>null)):null,H=RH-40;let x=YB_M,tw=YB_CW;
    if(im){const wide=im.width/im.height>1.25,mw=wide?YB_CW:L.length===1?700:470,mh=wide?H-120:H,k=Math.min(mw/im.width,mh/im.height),w=im.width*k,h=im.height*k;g.save();g.beginPath();g.roundRect(YB_M,y,w,h,18);g.clip();g.drawImage(im,YB_M,y,w,h);g.restore();
      if(wide){const ty=y+h+46,used=YB_CW;const ny=p.para(m.text||(m.card?m.card.name:ybDay(m.t)),YB_M,ty,used,34,{w:700,lines:2});if(m.text)p.text([m.card?.name,ybDay(m.t)].filter(Boolean).join(', '),YB_M,ny,26,{c:YB_GREY,max:used});continue}
      x+=w+44;tw=YB_CW-w-44;if(tw<240){x=YB_M;tw=YB_CW;p.para([m.text,[m.card?.name,ybDay(m.t)].filter(Boolean).join(', ')].filter(Boolean).join('. '),x,y+h+56,tw,36,{w:700,lines:3});continue}}
    let ty=y+44;if(m.card){const cw=Math.min(im?200:300,tw);const ch=await p.card(m.card,x,y,cw,1);if(im)ty=y+ch+66;else{x+=cw+44;tw-=cw+44}}
    if(m.text)ty=p.para(m.text,x,ty,tw,42,{w:700,lines:im?6:8});p.para([m.card?.name||m.name,ybDay(m.t)].filter(Boolean).join(', '),x,ty+6,tw,28,{c:YB_GREY,lines:2})}}

/* ---------- every card ---------- */
async function ybEvery(p,D,L,n){const T0=D.groups.length,a=n*YB_ALL+1;p.head(D,'all',`Every card of ${D.y}`,T0>YB_ALL?`${nmN(a)} to ${nmN(a+L.length-1)} of ${nmN(T0)} different cards`:`${nmN(T0)} different card${T0===1?'':'s'}`);
  const gap=14,w=(YB_CW-6*gap)/7,h=w*88/63,pics=L.map(({c})=>ybCardPic(c));for(let i=0;i<L.length;i++){const x=YB_M+(i%7)*(w+gap),y=330+Math.floor(i/7)*(h+gap);await p.card(L[i].c,x,y,w,0,pics[i]);
    if(L[i].n>1){p.box(x+w-46,y+6,40,32,16,YB_INK);p.text('×'+L[i].n,x+w-26,y+30,22,{w:700,c:'#fff',a:'center',track:0})}}}

/* ---------- a letter to himself: filled in with a pen, not on the phone ---------- */
async function ybLetter(p,D){const b=nmBday(),at=b?b.getFullYear()+18:0,grown=at&&at<=D.y,when=grown||!at?D.y+10:at;p.head(D,'letter',grown||!at?'To me, in ten years':'To me, when I’m 18',`Write in pen, then don’t open it until ${when}`);
  let y=390;['My favourite card this year is','The card I want most next year is','I always open my packs with','The funniest thing that happened was','When I read this, I think I will be'].forEach((q,i)=>{p.text(q,YB_M,y,36,{w:700});const two=i>2;p.line(YB_M,y+84,YB_W-YB_M,'#9aa1b0');if(two)p.line(YB_M,y+154,YB_W-YB_M,'#9aa1b0');y+=two?226:156});
  p.text('A note from a grown-up',YB_M,y+10,36,{w:700,c:ybCol('letter')});for(let i=0;i<3;i++)p.line(YB_M,y+94+i*70,YB_W-YB_M,'#9aa1b0');p.text(`This book was made on ${ybDay(D.now)}.`,YB_M,1680,26,{c:YB_GREY})}
