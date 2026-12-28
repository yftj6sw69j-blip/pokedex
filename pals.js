'use strict';
/* pals.js: his partner and his buddy, alive on the home screen, each with the character of its kind.
   HOW: the official picture is bent on a small mesh, 36 by 36 squares, drawn by the graphics chip. plRig finds the body,
   the joints and the feet from the outline of the picture, so all 1,025 work, sharp, with no extra pictures to load.
   ON THE GROUND: the feet are always on the ground line. Walking is done in steps: he only moves forward while a foot is
   in the air, so nothing slides. His own outline, laid flat and softened, is his shadow; it leaves his feet when he jumps.
   CHARACTER: PL_DATA has three letters for each Pokémon, in Pokédex order: character (PL_WHO), how it gets about (PL_GO)
   and the way it looks in its picture (l or r). The characters follow the Pokédex entries.
   TOUCH: tap = a reaction of its own; hold and rub = a stroke; tap the ground = a berry that the nearest one comes to eat.
   BATTERY: two small canvases, 30 pictures a second when they only stand there, and none at all when the scene is off
   screen, something covers it, or nobody has touched the phone for a minute (PL_REST).
   Loads after home.js and before calm.js. Class names start pl-. */
const PL_DATA='gqlbqlwqlpwlrwlowlpwlcwlbwrhslzhlgflhslzhlrflgblbflofreqlrqlrblxflmslxsleqlewlswlbwrsqlgqllwlbqlrqlxwlpwlswllqloqrpwlgwlsflhflcwlfwlzwlsulzulcwlmflssleslmqloqlfwlbwlrwlrwllqlbqlcwlpwlbwlzwlwwlwwlewlbwlbwlpwlhhlhhlcolxolrhlfwlrwleqloqlfqlfwlcoleolbbleblrblphlghlfslfslmhlrhlmolmolmwlxslhwlmwlruloulrhlehlfhlpwlswlbwlewlbwlhwlfolfolfqlbwllwlswllwlpolrolooroolchlwhlfwlxwlpwlrwlrwlxwlrqlfhlxslgslfslcqlgqleqllqlcwlsslhslsulxwlxflzwloflrfloflsslgsllwlwwlpolgqllqlgqlswrbqlrqlpwlewlxwlcqlpqlfblwblsflbflmulmuleflpolgoleqlpwlpwllwlgwlfblwblgqlpwllwlpwlpwlgwlfwlpwlpwlcwlpwlmwlzhlewlcflfwlfwlwqlbqlmblwwlmolwolfhlcqlshlrhlsslmflxsllwlswlrorbwlsulbwlmwlhwlrwlzslzslhqlhqlghlcolmsllblgflofllqlxqlwolpqlbqrcwlgqlpwlewlewlcwlewlfwllwllwlxqlbqlgqlhwlrsrxwlgflwfrpflbwlewlowllblbwlbwlpqlpwlbwlrqllqlcqleqlhsrzhlhflzhlfflgulmwlpwlmwlmwlwwlbbloblpfllblswlpwllwlpulmflrwlewlzqlewlzwlsuleflwhlswlrwlxwlbwlbwlpwlfwrpqloqlmwlmwrhqlrqlbwlwwlwwleqloqllwllwlpfloflgwlhslhslxolxolpolgolfqlrqlzqlehlmwlfwlhulcolbfllwlmwlpflgflxwlxslwolwolshlrhlrulxulfhlwhlshlhhleulbwlsolgslchlmwlmolrolmolwwlgqlgollqlpwlhwlxhlphlphlbhlshlhsloslwollolbwlzqlxqlcolwolwulzwlwwlwwlpflbflzolrwroolzolcwlhqlgqlwqlewlbwlbwlowlowlowleblbblxblfqlewlpwlpfleqlbqloqlswlowlrwlfwrgqlbqlshrlhlcflhflofleqleqlbqlghlpwlcslgslmwlcolgolswlowlmolobloqlrqlpwlmqlmqlwolwolswlfwllwlfblmhlhwlcwlxwlhwlewlbwlzqlrqlmulxurmwlmwlhulgoloolpflcwlgwlmwleolhwlbwlfwlbwlrwllflxflgqloqlmflbqlfhlbwlohlwhlshlmolzollolbolwqlowlrqlzwlxflgolphllwlsollqlwwlewlowlowroslhqrhwlbwlcwlbwloqlcqlrwllqllqllqlmqloqllwlrwlcwlpwlgwlewlzqlzwlfblgblobleqrrqrcwlbulbulpfllflewlbwllwlewlbwlwwlphlfwlrwlgwlbwlsulzhllwlrulshlxulphlmwlghlohlxolmqlcqlxwlpwlrqlphlsulbulmwlrwlwflsolmolcqlbwlsfleflfwlhwlmqllwlpqloqlcwlmwlwwlcolfolwolpbloblpolgolfolcqlgqlmqlcwlbhlmhlfhlmoloollolhulxulshlrulfoleoleolsolholxolcolwolmhlsolmolpwlrwlgwlfwlxqlwolshlehrfslewlowlrwlcwlbwlbwlxwlrqrbbloflsbloblhwleulhqlrqlxflsulgflbqlbqloqlrolmolwflbwloolzwleqlpwlxwlcwlpwlbwlhqlowlwwlcqlewlbwlswlrwlgblbflxflsulzhlpflbqloqlghllhlohlgqllqlmwlrwloqlswlcwlmolboloolghlfwlhwlhwlpulmhlrhlbhlshlxhlculbulzwlewlrwrowlgqlwqllqlowlmwlsolsslfsllwlcolsolgulmolmolcqlzqlhflxflwqlxflwsloolmolrqlzbloblwflsqlpqlowlfhlphlosleblmbllblhqlwqrculzslbulrulbulpflhflgfllqlbqlsolmhlxuleqlgqlcullulzwlowlzhlmwlmqloqlrqllwlpwlpwlowllhlwwlewlsulbwlmslhslgslsqllqleolzwlrwlewlsslmollslholeqlbwlowlcolpolzolwolcolzolbqlwflcolouleulfwlgolbwlhwlxhllwlswlmolrflrqlfwlewlchlbwlmwlewllwlewlowlbwlsqlswlwwlhwlhwlbblcbloblwulzulwflmqlmqlphlghlgqrbqrrqlxqllqleqlchlewlbwlsslmflgqlsslzslhbrholeolswlrwlculxulculbulsolmolswlrwlshlmwlmwlbwlrwlxwlsolbflpwlzhlpsllslbhlzulhsrgflcwlfwllwlhwleqlbqlfwlswlhwlfolrwlsolloleolbqroqlxolewlbwlrwlehlxwloqlsqlwwlgqlxwlgqlbolmwlrollolpqlewlmwlhwlfwlgqlowlewlpwlhqloqrculmulsulbwlcqlewlbwlphllhlpqllqlswlgwlgwlrblchlzqlgwlewllwlxwlfhlzwlpblbflfqllqlsqlmwlchlphlewlrulhulhwlrwleulwulcwlowlpwlcwlmwlsslhslmblpolbolfwlrwllqlbslchlworlqlgqloblphlgwleolholmolxwlzqlwqrfslowlxqlrwlhqlmflbqlcqleqrfwlbwrxoloflrwlhwlcwlbwlshlpwlzslpqlrqrmolxqlbwllwlcwlxwloqlfhlmhlghlxwlmwloflpwlbwlhhlrqlxqlbqlwqlcqlmol';
/* ---------- the rig: found from the picture's outline, so it works for every Pokémon ----------
   On a 56 × 56 copy: how deep each spot is inside the shape gives the body (the thick part); whatever sticks out of it
   is a limb (leg, arm, wing, ear, tail) with a joint where it meets the body and a bend that grows towards its tip. */
const PL_G=56,PL_N=36;
function plRig(im){const G=PL_G,c=document.createElement('canvas');c.width=c.height=G;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,G,G);const D=g.getImageData(0,0,G,G).data,n=G*G,M=new Uint8Array(n);
  for(let i=0;i<n;i++)M[i]=D[i*4+3]>110?1:0;const X=i=>i%G,Y=i=>i/G|0,nb=(i,f)=>{const x=X(i),y=Y(i);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if((a||b)&&x+a>=0&&x+a<G&&y+b>=0&&y+b<G)f(i+a+b*G,a&&b?1.414:1)};
  let y0=G,y1=0,x0=G,x1=0,area=0;const rows=new Uint16Array(G);for(let i=0;i<n;i++)if(M[i]){const x=X(i),y=Y(i);area++;rows[y]++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  while(y1>G/2&&rows[y1]<2)y1--;if(area<40)return null;
  // depth inside the shape: two sweeps
  const d=new Float32Array(n);for(let i=0;i<n;i++)d[i]=M[i]?99:0;const at=(x,y)=>x<0||y<0||x>=G||y>=G?0:d[x+y*G];
  for(let y=0;y<G;y++)for(let x=0;x<G;x++){const i=x+y*G;if(d[i])d[i]=Math.min(d[i],at(x-1,y)+1,at(x,y-1)+1,at(x-1,y-1)+1.414,at(x+1,y-1)+1.414)}
  for(let y=G-1;y>=0;y--)for(let x=G-1;x>=0;x--){const i=x+y*G;if(d[i])d[i]=Math.min(d[i],at(x+1,y)+1,at(x,y+1)+1,at(x+1,y+1)+1.414,at(x-1,y+1)+1.414)}
  let dm=0,di=0;for(let i=0;i<n;i++)if(d[i]>dm){dm=d[i];di=i}
  const T=dm*.52,B=new Uint8Array(n),seeds=[];{const st=[di],s=new Uint8Array(n);s[di]=1;while(st.length){const i=st.pop();seeds.push(i);nb(i,j=>{if(!s[j]&&d[j]>T){s[j]=1;st.push(j)}})}}
  const R=Math.ceil(T);for(const i of seeds){const x=X(i),y=Y(i);for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++)if(a*a+b*b<=T*T+1){const q=x+a,w=y+b;if(q>=0&&w>=0&&q<G&&w<G&&M[q+w*G])B[q+w*G]=1}}
  let cx=0,cy=0,cn=0;for(let i=0;i<n;i++)if(B[i]){cx+=X(i);cy+=Y(i);cn++}cx/=cn;cy/=cn;
  // limbs: the pieces left over
  const L=[],id=new Int8Array(n).fill(-1),geo=new Float32Array(n),seen=new Uint8Array(n);
  for(let s=0;s<n;s++){if(!M[s]||B[s]||seen[s])continue;const P=[s];seen[s]=1;for(let k=0;k<P.length;k++)nb(P[k],j=>{if(M[j]&&!B[j]&&!seen[j]){seen[j]=1;P.push(j)}});
    if(P.length<Math.max(5,area*.006))continue;let J=P.filter(i=>{let t=0;nb(i,j=>{if(B[j])t=1});return t});
    if(!J.length){let b=1e9,k=P[0];for(const i of P){const q=Math.hypot(X(i)-cx,Y(i)-cy);if(q<b){b=q;k=i}}J=[k]}
    const inP=new Set(P);for(const i of P)geo[i]=1e9;const Q=J.slice();J.forEach(i=>geo[i]=0);for(let k=0;k<Q.length;k++){const i=Q[k];nb(i,(j,w)=>{if(inP.has(j)&&geo[i]+w<geo[j]-.01){geo[j]=geo[i]+w;Q.push(j)}})}
    let len=0,tip=P[0];for(const i of P)if(geo[i]<1e8&&geo[i]>len){len=geo[i];tip=i}if(len<2.6)continue;
    let jx=0,jy=0;J.forEach(i=>{jx+=X(i);jy+=Y(i)});jx/=J.length;jy/=J.length;const low=P.some(i=>Y(i)>=y1-2);
    L.push({P,len,n:P.length,x:jx,y:jy,tx:X(tip),ty:Y(tip),foot:low&&Y(tip)>jy&&Math.abs(X(tip)-jx)<Math.max(5,(Y(tip)-jy)*1.6)})}
  L.sort((a,b)=>b.n-a.n);L.length=Math.min(L.length,9);
  // how much each spot follows each limb, spread to the empty space around the picture and softened, so nothing tears
  const W=L.map(l=>{let w=new Float32Array(n).fill(-1);for(let i=0;i<n;i++)if(M[i])w[i]=0;for(const i of l.P){const u=Math.min(1,geo[i]/(l.len*.8));w[i]=u*u*(3-2*u)}
    let F=[];for(let i=0;i<n;i++)if(M[i])F.push(i);while(F.length){const N=[],add=new Map();for(const i of F)nb(i,j=>{if(w[j]<0){const a=add.get(j)||[0,0];a[0]+=w[i];a[1]++;add.set(j,a)}});add.forEach((a,j)=>{w[j]=a[0]/a[1];N.push(j)});F=N}
    for(let k=0;k<2;k++){const o=w.slice();for(let i=0;i<n;i++){let s=o[i]*2,q=2;nb(i,j=>{s+=o[j];q++});w[i]=s/q}}return w});
  // where it touches the ground: runs of solid spots along the lowest rows
  const T0=[];{let a=-1;for(let x=0;x<=G;x++){let on=0;if(x<G)for(let y=y1-2;y<=y1;y++)if(M[x+y*G])on=1;if(on&&a<0)a=x;if(!on&&a>=0){if(x-a>1)T0.push([a/G,x/G]);a=-1}}}
  const N=PL_N,V=(N+1)*(N+1),rest=new Float32Array(V*2),vw=L.map(()=>new Float32Array(V));
  for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){const v=x+y*(N+1),u=x/N*(G-1),t=y/N*(G-1),a=Math.min(G-2,u|0),b=Math.min(G-2,t|0),p=u-a,q=t-b;rest[v*2]=x/N;rest[v*2+1]=y/N;
    W.forEach((w,k)=>{const i=a+b*G;vw[k][v]=(w[i]*(1-p)+w[i+1]*p)*(1-q)+(w[i+G]*(1-p)+w[i+G+1]*p)*q})}
  return {V,rest,vw,gy:(y1+1)/G,ty:y0/G,x0:x0/G,x1:(x1+1)/G,cx:(cx+.5)/G,cy:(cy+.5)/G,feet:T0,
    limbs:L.map(l=>({x:(l.x+.5)/G,y:(l.y+.5)/G,tx:(l.tx+.5)/G,ty:(l.ty+.5)/G,len:l.len/G,big:l.n/area,foot:l.foot}))}}

/* ---------- characters ----------
   wait: seconds between things it does; go: how often it goes for a walk; pace: how quick its steps are; idle: what it does by
   itself (longer lists of the same word make it more likely); tap: what it does when tapped; say: what it says then. */
const PL_WHO={
  b:{name:'Brave',wait:[2.5,5],go:.45,pace:1.05,idle:'proud stomp look hop',tap:'roar proud hop',say:['I\'m ready for anything!','Stay close, I\'ll look after you!','Which battle is next?','I\'ve been training all day!','Nothing scares me!']},
  g:{name:'Gentle',wait:[3.5,7],go:.35,pace:.82,idle:'sway look nod sniff',tap:'nod sway wag',say:['It\'s so nice to see you.','What a lovely day!','Take your time.','Shall we sit here together?','You\'re very kind.']},
  p:{name:'Playful',wait:[1.4,3.4],go:.6,pace:1.15,idle:'hops dance spin wag hop',tap:'spin hops dance',say:['Catch me if you can!','Again! Again!','Let\'s play!','Watch this!','Tag, you\'re it!']},
  s:{name:'Shy',wait:[3,6],go:.45,pace:1.1,idle:'cower look look sniff',tap:'cower peek',say:['Oh! H-hello…','Is it safe?','I was hiding. Did you see me?','Can I stand behind you?','You\'re my favourite person.'],hide:1},
  z:{name:'Sleepy',wait:[3,6],go:.15,pace:.62,idle:'nap nap stretch sway',tap:'stretch wake',say:['*Yaaawn*… hello.','Five more minutes…','I was having such a good dream.','Is it bedtime yet?','Zzz… what? I\'m awake!']},
  r:{name:'Grumpy',wait:[3,6],go:.35,pace:.95,idle:'stomp shake look huff',tap:'huff stomp shake',say:['Hmph!','I\'m not grumpy. YOU\'RE grumpy.','Fine. You can stay.','Mind my tail!','Don\'t tell anyone I like you.']},
  o:{name:'Proud',wait:[3,6],go:.35,pace:.85,idle:'proud proud look stretch',tap:'proud bow',say:['Yes, I do look amazing.','You may take a picture.','Best seat in the house!','Did you see that? Perfect.','I always win.']},
  c:{name:'Curious',wait:[1.8,4],go:.65,pace:1.05,idle:'sniff look look peek hop',tap:'look sniff hop',say:['Ooh, what\'s that?','What does this button do?','What did you find today?','I smell a new card!','Where does this path go?']},
  f:{name:'Silly',wait:[1.8,4.5],go:.45,pace:.95,idle:'roll dance spin tilt',tap:'roll tilt spin',say:['Wait… what was I doing?','Wibble wobble!','I forgot how legs work!','Is my head on the right way round?','Bloop!']},
  w:{name:'Wise',wait:[4,8],go:.25,pace:.75,idle:'nod sway look nod',tap:'nod bow',say:['I knew you would come.','Every card has a story.','Patience finds the rarest cards.','Great things start small.','Listen… the wind is changing.']},
  m:{name:'Cheeky',wait:[2,4.4],go:.6,pace:1.15,idle:'peek look wag hop spin',tap:'spin peek roll',say:['Hee hee hee!','Look behind you! Made you look.','It wasn\'t me!','I hid something. Guess where!','Shh, I\'m up to something.'],hide:1},
  x:{name:'Fierce',wait:[2.6,5],go:.45,pace:1.1,idle:'roar stomp look proud',tap:'roar roar stomp',say:['RAAAR!','Who goes there?','I could eat ten berries!','Everybody runs from me. Not you.','Hear me ROAR!']},
  h:{name:'Hungry',wait:[2.2,5],go:.5,pace:.95,idle:'sniff sniff munch look',tap:'munch sniff hop',say:['Got any berries?','My tummy is rumbling!','Is it lunchtime?','I can smell a berry…','Just one more snack!']},
  e:{name:'Speedy',wait:[1,2.6],go:.75,pace:1.45,idle:'hops shake hop look',tap:'hops spin shake',say:['Zoom!','Race you!','Can\'t stop! Won\'t stop!','I\'ve run ten laps already!','Go go go!']},
  l:{name:'Loving',wait:[2.4,5],go:.45,pace:1,idle:'wag nod sway hop',tap:'wag hops nod',say:['You\'re back! I missed you!','Best friends for ever!','I\'m so glad you picked me.','Can I have a cuddle?','You make every day better.']}};
// how it gets about. len: length of a step (of its own size), t: seconds a step takes, up: how high, rock: degrees it tips from foot to foot
const PL_GO={w:{len:.17,t:.44,up:.022,rock:4.2},q:{len:.2,t:.38,up:.026,rock:2.2,pitch:2.4},h:{len:.3,t:.6,up:.13,rock:0,sq:.1},b:{len:.2,t:.36,up:.07,rock:2,flap:.3},u:{len:.11,t:.2,up:.008,rock:1.4},
  s:{glide:.42,wave:.032},o:{glide:.42,air:.1,bob:.022},f:{glide:.55,air:.13,bob:.03,flap:.36}};
const plOf=no=>{const i=(no-1)*3;return {who:PL_DATA[i]||'c',go:PL_DATA[i+1]||'w',right:PL_DATA[i+2]==='r'}};

/* ---------- drawing: one program, one mesh; first the shadow, then the Pokémon ---------- */
const PL_W=1.75,PL_FOOT=.85; // the canvas is 1.75 times the picture, with the ground line 85% of the way down it
const PL_VS='attribute vec2 p,t;varying vec2 v;void main(){v=t;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}';
const PL_FS='precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec4 k;uniform vec3 c;void main(){if(k.x>1.5){float d=length(v-.5)*2.;gl_FragColor=vec4(0.,0.,0.,k.y*(1.-smoothstep(.1,1.,d)));}else if(k.x>.5){float a=texture2D(s,v,k.z).a;gl_FragColor=vec4(0.,0.,0.,a*k.y);}else{vec4 q=texture2D(s,v,-.6);float g=1.-k.w*smoothstep(k.z-.16,k.z,v.y);gl_FragColor=vec4(q.rgb*c*g,q.a);}}';
function plGL(cv){const o={alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'low-power'},g=cv.getContext('webgl',o);if(!g)return null;
  const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);return x},P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,PL_VS));g.attachShader(P,sh(g.FRAGMENT_SHADER,PL_FS));g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))return null;g.useProgram(P);
  const N=PL_N,V=(N+1)*(N+1),I=new Uint16Array(N*N*6+6),T=new Float32Array((V+4)*2);let k=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=x+y*(N+1);I.set([a,a+1,a+N+1,a+1,a+N+2,a+N+1],k);k+=6}I.set([V,V+1,V+2,V+1,V+3,V+2],k);
  for(let v=0;v<V;v++){T[v*2]=v%(N+1)/N;T[v*2+1]=(v/(N+1)|0)/N}T.set([0,0,1,0,0,1,1,1],V*2);
  const buf=(t,d,u)=>{const b=g.createBuffer();g.bindBuffer(t,b);g.bufferData(t,d,u);return b},at=(b,n)=>{g.bindBuffer(g.ARRAY_BUFFER,b);const l=g.getAttribLocation(P,n);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0)};
  at(buf(g.ARRAY_BUFFER,T,g.STATIC_DRAW),'t');const pb=buf(g.ARRAY_BUFFER,T,g.DYNAMIC_DRAW);at(pb,'p');buf(g.ELEMENT_ARRAY_BUFFER,I,g.STATIC_DRAW);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  const uk=g.getUniformLocation(P,'k'),uc=g.getUniformLocation(P,'c'),tx=g.createTexture();g.bindTexture(g.TEXTURE_2D,tx);
  return {g,V,pic(im){const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(im,0,0,512,512);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);for(const w of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,w,g.CLAMP_TO_EDGE)},
    clear(){g.viewport(0,0,cv.width,cv.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT)},
    mesh(p,k,c){g.bufferSubData(g.ARRAY_BUFFER,0,p);g.uniform4f(uk,...k);g.uniform3f(uc,...(c||[1,1,1]));g.drawElements(g.TRIANGLES,N*N*6,g.UNSIGNED_SHORT,0)},
    blob(q,a){g.bufferSubData(g.ARRAY_BUFFER,V*8,q);g.uniform4f(uk,2,a,0,0);g.drawElements(g.TRIANGLES,6,g.UNSIGNED_SHORT,N*N*12)},
    lost:()=>g.isContextLost(),free(){g.getExtension('WEBGL_lose_context')?.loseContext()}}}

/* ---------- things they do. u goes 0 to 1, e is a swell that starts and ends at rest (sin² over the whole move) ----------
   Q is the pose for this picture: s stretch, lean, nod, lift, rock and roll (radians), f which way it faces, limb (all limbs), wing */
const plE=u=>Math.sin(Math.PI*u)**2,plHopAt=(u,h)=>{const a=clamp01((u-.22)/.56),up=4*a*(1-a),c=u<.22?plE(u/.22*.5+.0)*1:u>.78?Math.sin(Math.PI*(u-.78)/.22)**2:1-clamp01((u-.22)/.1);return [h*up,-.09*c+.05*up]};
const PL_ACT={
  hop:[.62,(u,Q)=>{const [l,s]=plHopAt(u,.13);Q.lift+=l;Q.s+=s;Q.limb+=l*2.2}],
  hops:[1.3,(u,Q)=>{const [l,s]=plHopAt(u*2%1,.12);Q.lift+=l;Q.s+=s;Q.limb+=l*2.4}],
  spin:[.95,(u,Q)=>{const [l,s]=plHopAt(u,.12);Q.lift+=l;Q.s+=s;Q.f*=Math.cos(2*Math.PI*(3*u*u-2*u*u*u))}],
  dance:[2.4,(u,Q,t)=>{const e=Math.min(1,plE(u)*3);Q.rock+=.12*e*Math.sin(t*10.5);Q.lift+=.03*e*Math.abs(Math.sin(t*10.5));Q.limb+=.28*e*Math.sin(t*10.5);Q.s+=.03*e*Math.cos(t*21)},'♪'],
  wag:[1.7,(u,Q,t)=>{const e=plE(u);Q.tail+=.42*e*Math.sin(t*17);Q.lean+=.025*e*Math.sin(t*17);Q.s+=.02*e},'♥'],
  sway:[2.8,(u,Q)=>{Q.lean+=.055*Math.sin(u*4*Math.PI)*plE(u)}],
  look:[2.2,(u,Q)=>{const e=clamp01(Math.min(u,1-u)*9);Q.f*=1-2*(3*e*e-2*e*e*e);Q.nod-=.05*plE(u)}],
  nod:[1.2,(u,Q)=>{Q.nod+=.16*plE(u*2%1)}],
  sniff:[1.6,(u,Q,t)=>{const e=Math.min(1,plE(u)*1.6);Q.lean+=.1*e;Q.nod+=.13*e+.03*e*Math.sin(t*22);Q.s-=.04*e},'?'],
  munch:[1.5,(u,Q,t)=>{const e=Math.min(1,plE(u)*1.8);Q.nod+=.1*e+.08*e*Math.sin(t*15);Q.s-=.03*e*(1+Math.sin(t*15))}],
  proud:[2.2,(u,Q)=>{const e=Math.min(1,plE(u)*1.5);Q.s+=.065*e;Q.nod-=.13*e;Q.limb+=.2*e;Q.wing+=.3*e}],
  bow:[1.6,(u,Q)=>{const e=plE(u);Q.nod+=.2*e;Q.lean+=.09*e;Q.wing+=.35*e}],
  stretch:[2.2,(u,Q)=>{const a=plE(clamp01(u*2.2)),b=plE(clamp01(u*1.7-.7));Q.s+=.09*b-.05*a;Q.limb+=.3*b;Q.nod-=.12*b}],
  wake:[1,(u,Q,t)=>{Q.lean+=.05*plE(u)*Math.sin(t*26);Q.s+=.05*plE(u)},'!'],
  shake:[.95,(u,Q,t)=>{const e=plE(u);Q.lean+=.05*e*Math.sin(t*34);Q.limb+=.22*e*Math.sin(t*34+1);Q.tail+=.2*e*Math.sin(t*34+2)}],
  stomp:[1.3,(u,Q)=>{const w=Math.sin(u*4*Math.PI),e=Math.min(1,plE(u)*3);Q.rock+=.1*e*w;Q.s-=.05*e*(1-Math.abs(w))**3}],
  huff:[1.5,(u,Q)=>{const a=plE(clamp01(u*1.8)),b=plE(clamp01(u*2-1));Q.s+=.06*a-.06*b;Q.nod-=.08*a-.16*b}],
  roar:[1.55,(u,Q,t)=>{const a=plE(clamp01(u/.36)),b=Math.min(1,plE(clamp01((u-.24)/.76))*1.6);Q.s+=-.09*a+.09*b;Q.lean+=-.08*a+.1*b;Q.nod+=.12*a-.24*b+.02*b*Math.sin(t*60);Q.limb+=.45*b;Q.wing+=.75*b;Q.lean+=.007*b*Math.sin(t*71)},'!'],
  cower:[1.9,(u,Q,t)=>{const e=Math.min(1,plE(u)*2);Q.s-=.12*e;Q.nod+=.12*e;Q.limb-=.12*e;Q.lean+=-.04*e+.006*e*Math.sin(t*55)}],
  peek:[1.7,(u,Q)=>{const e=plE(u);Q.lean+=.15*e;Q.nod-=.1*e;Q.s-=.04*e}],
  tilt:[1.9,(u,Q)=>{const e=Math.min(1,plE(u)*1.5);Q.nod+=.12*e;Q.rock+=.17*e;Q.s-=.02*e},'?'],
  roll:[1.15,(u,Q)=>{const [l,s]=plHopAt(u,.17);Q.lift+=l;Q.s+=s;Q.roll+=2*Math.PI*(3*u*u-2*u*u*u)}],
  nap:[9,(u,Q)=>{const e=clamp01(Math.min(u*9/1.4,(1-u)*9/1)),k=3*e*e-2*e*e*e;Q.s-=.075*k;Q.nod+=.17*k;Q.lean+=.03*k;Q.deep=Math.max(Q.deep,k)},'Zz'],
  pet:[1e9,(u,Q,t,P)=>{const k=P.pk;Q.s-=.045*k;Q.lean+=P.pd*.07*k;Q.nod-=.06*k;Q.tail+=.3*k*Math.sin(t*13);Q.deep=Math.max(Q.deep,.5*k)}]};

/* ---------- one Pokémon ---------- */
const PL_REST=60000,PL={list:[],on:false,raf:0,last:0,food:[],loops:0};
// steps of at most 1/120 s: one big step on a slow phone (D × dt over 2) would make the spring blow up
const plSpring=(o,k,to,dt,K,D)=>{const v=k+'v',n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let i=0;i<n;i++){o[v]=(o[v]||0)+(K*(to-o[k])-D*(o[v]||0))*h;o[k]+=o[v]*h}};
class PlPal{
  constructor(role,no,src,layer){Object.assign(this,{role,no,src,x:0,y:0,sz:100,z:0,face:1,turn:1,lift:0,t:Math.random()*20,acts:[],path:null,next:1.5+Math.random()*1.5,home:null,out:false,pk:0,pd:0,look:0,ok:false,gone:false});
    const d=plOf(no),p=byNo(no);this.who=PL_WHO[d.who]||PL_WHO.c;this.wk=d.who;this.go=PL_GO[d.go]||PL_GO.w;this.gk=d.go;this.right=d.right;
    this.wt=p?.wt||20;this.ht=p?.ht||1;this.heavy=this.wt>100?1.32:this.wt<8?.88:1; // big ones take slower steps
    this.big=Math.max(.8,Math.min(1.14,.95+.1*Math.log2(this.ht/1.1)/1.6)); // a hint of its real size: 30 cm is 0.83, 2 m is 1.0 and 9 m is 1.14
    const el=this.el=document.createElement('div');el.className='pl-one pl-'+role;el.innerHTML='<canvas></canvas><button class="pl-hit"></button><i class="pl-em" hidden></i><span class="pl-say" hidden></span>';layer.append(el);
    this.cv=el.firstChild;this.hit=el.querySelector('.pl-hit');this.em=el.querySelector('.pl-em');this.say=el.querySelector('.pl-say');this.hit.setAttribute('aria-label',`Say hello to ${p?.name||'my Pokémon'}`);
    const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{if(this.gone)return;try{const R=plRig(im);if(!R)throw 0;this.im=im;this.rig(R);if(!this.gl0())throw 0;this.ok=true;el.classList.add('ok');this.onready?.();plWake()}catch(e){this.fail()}};im.onerror=()=>{if(this.src!==ART(no)){im.onerror=()=>this.fail();im.src=this.src=ART(no)}else this.fail()};im.src=src;plTouch(this)}
  fail(){this.el.remove();this.gone=true;this.onfail?.()} // no graphics chip or no picture: the still picture stays
  gl0(){this.G=plGL(this.cv);if(!this.G)return false;this.G.pic(this.im);this.cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=false});this.cv.addEventListener('webglcontextrestored',()=>{this.G=plGL(this.cv);if(this.G){this.G.pic(this.im);this.ok=true;plWake()}});return true}
  rig(R){this.R=R;const h=R.gy-R.ty,w=R.x1-R.x0;this.fit=1/Math.max(h,w*.86);this.h=h;const F=R.feet;this.fc=F.length?(F[0][0]+F[F.length-1][1])/2:R.cx;if(Math.abs(this.fc-R.cx)>w*.3)this.fc=(this.fc+R.cx)/2;
    this.fl=F.length?F[0][0]:R.cx-.1;this.fr=F.length?F[F.length-1][1]:R.cx+.1;const back=this.right?-1:1; // away from where it looks
    let tail=-1,tb=-1;R.limbs.forEach((l,i)=>{const q=(l.tx-R.cx)*back;if(!l.foot&&q>tb&&l.ty>R.ty+h*.12&&l.big<.4){tb=q;tail=i}});
    this.L=R.limbs.map((l,i)=>({...l,i,side:Math.sign(l.tx-l.x||1),ph:i*1.9,amp:1/(1+l.big*5),tail:i===tail&&tb>w*.2,wing:!l.foot&&l.y<R.gy-h*.3&&Math.abs(l.tx-R.cx)>w*.24&&l.big>.035,leg:l.foot?(l.tx<this.fc?0:1):-1}));
    this.P=new Float32Array((R.V+4)*2);this.S=new Float32Array(R.V*2);this.q=new Float32Array(8)}
  // where and how big on the scene; s is how tall he looks, in scene steps
  scale(){return this.sz*this.big*this.fit}
  layout(u){const px=Math.round(this.max*this.big*this.fit*PL_W*u*Math.min(devicePixelRatio||1,2.5)/8)*8;if(this.cv.width!==px){this.cv.width=this.cv.height=px}this.css=this.max*this.big*this.fit*PL_W*u;this.cv.style.width=this.cv.style.height=this.css+'px';this.cv.style.left=-this.css/2+'px';this.cv.style.top=-this.css*PL_FOOT+'px';
    const h=this.h*this.max*this.big*this.fit*u,w=(this.R.x1-this.R.x0)*this.max*this.big*this.fit*u*.8;this.H=h;Object.assign(this.hit.style,{left:-w/2+'px',width:w+'px',top:-h+'px',height:h+'px'});this.em.style.top=-h-20+'px';this.say.style.bottom=h+14+'px'}
  act(k,then){const a=PL_ACT[k];if(!a)return;if(this.acts.some(b=>b.k===k&&k==='pet'))return;this.acts=this.acts.filter(b=>b.k==='pet');this.acts.push({k,t:0,d:a[0],fn:a[1],then});if(a[2])this.emote(a[2],k==='nap'?a[0]:0)}
  stop(k){this.acts=this.acts.filter(a=>a.k!==k)}
  busy(){return this.acts.length||this.path||this.jump}
  emote(c,s=0){const e=this.em;clearTimeout(this.et);e.textContent=c;e.dataset.c=c;e.hidden=false;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');this.et=setTimeout(()=>{e.classList.remove('on');this.et=setTimeout(()=>e.hidden=true,180)},Math.max(1500,s*1000-600))}
  speak(t,html){const s=this.say;clearTimeout(this.st);s[html?'innerHTML':'textContent']=t;s.hidden=false;s.classList.remove('on');const W=PL.w*PL.u,x=(this.x+PL.off)*PL.u;s.style.setProperty('--dx','0px');const w=s.offsetWidth,l=x-w/2;s.style.setProperty('--dx',(l<10?10-l:l+w>W-10?W-10-l-w:0)+'px');void s.offsetWidth;s.classList.add('on');this.st=setTimeout(()=>{s.classList.remove('on');this.st=setTimeout(()=>s.hidden=true,200)},Math.max(2400,900+t.replace(/<[^>]+>/g,'').length*75))}
  // walk to a place: x across, y up from the bottom, sz how big. Resolves when he is there
  walk(x,y=this.y,o={}){return new Promise(done=>{const dx=x-this.x,dy=y-this.y,S=this.scale(),D=Math.hypot(dx,dy*1.6);if(this.path){this.path.done(false)}if(D<2){this.path=null;done(true);return}this.stop('nap');
    if(Math.abs(dx)>4)this.face=dx<0?1:-1;const G=this.go,p=this.path={x0:this.x,y0:this.y,z0:this.sz,x,y,sz:o.sz||this.sz,t:0,u:0,done,D};
    if(G.glide){p.T=Math.max(.7,D/(G.glide*S*this.who.pace*(o.fast||1)/this.heavy)*1.35)}else{const len=G.len*S*(o.fast>1?1.15:1);p.n=Math.max(1,Math.round(D/len));p.T=p.n*G.t*this.heavy/this.who.pace/(o.fast||1)}})}
  leap(x,y,sz,o={}){return new Promise(done=>{this.path?.done(false);this.path=null;this.acts=[];if(Math.abs(x-this.x)>6)this.face=x<this.x?1:-1;this.jump={x0:this.x,y0:this.y,z0:this.sz,x,y,sz,t:0,T:o.T||.85,h:o.h||70,mid:o.mid,done}})}
  tick(dt){this.t+=dt;const G=this.go,Q={s:0,lean:0,nod:0,lift:0,rock:0,roll:0,f:1,limb:0,wing:0,tail:0,deep:0,step:null,wave:0,spd:0},p=this.path,t=this.t;
    if(p){p.t+=dt;const w=clamp01(p.t/p.T);let u;
      if(G.glide){u=w*w*(3-2*w);Q.spd=6*w*(1-w)/1.5;Q.wave=1}
      else{const k=Math.min(p.n-1e-6,w*p.n),i=k|0,a=k-i,m=clamp01((a-.12)/.76);u=Math.min(1,(i+m*m*(3-2*m))/p.n);const sd=(i%2?1:-1),e=Math.sin(Math.PI*a)**2;Q.lift+=G.up*Math.sin(Math.PI*m)**(G.sq?1:1);Q.rock+=G.rock*Math.PI/180*e*sd;if(G.sq){Q.s+=-G.sq*(1-Math.sin(Math.PI*a))**2+.05*Math.sin(Math.PI*m)}if(G.pitch)Q.nod+=G.pitch*Math.PI/180*Math.sin(2*Math.PI*a)*1.4;
        if(G.flap)Q.wing+=G.flap*Math.sin(Math.PI*m);Q.step={side:sd,e:Math.sin(Math.PI*m)};Q.lean+=.02*Math.min(1,p.n/3)*e;Q.spd=1}
      this.x=p.x0+(p.x-p.x0)*u;this.y=p.y0+(p.y-p.y0)*u;this.sz=p.z0+(p.sz-p.z0)*u;if(w>=1){this.path=null;p.done(true)}}
    const j=this.jump;if(j){j.t+=dt;const u=clamp01(j.t/j.T),a=clamp01((u-.16)/.66),v=a*a*(3-2*a)*.35+a*.65;this.x=j.x0+(j.x-j.x0)*v;this.y=j.y0+(j.y-j.y0)*v;this.sz=j.z0+(j.sz-j.z0)*v;const up=4*a*(1-a);Q.s+=u<.16?-.12*Math.sin(Math.PI*u/.16*.5)**2:u>.82?-.12*Math.sin(Math.PI*(u-.82)/.18)**2:-.12*(1-clamp01((u-.16)/.08))+.07*up;Q.limb+=.3*up;Q.wing+=.5*up;this.hop=up*j.h;if(a>.45&&j.mid){j.mid();j.mid=null}if(u>=1){this.jump=null;this.hop=0;j.done(true)}}else this.hop=0;
    this.f=this.f??this.face*(this.right?-1:1);plSpring(this,'f',this.face*(this.right?-1:1),dt,520,42); // turns round on the house Snap spring
    Q.f=this.f;for(const a of [...this.acts]){a.t+=dt;const u=clamp01(a.t/a.d);a.fn(u,Q,t,this);if(u>=1){this.acts=this.acts.filter(b=>b!==a);a.then?.()}}
    // held and stroked: leans into the hand on the Settle spring
    plSpring(this,'pk',this.petting?1:0,dt,110,21);
    const air=(G.air||0)*(1-.55*Q.deep);plSpring(this,'lift',air*(Q.spd?1.15:1),dt,30,11);Q.lift+=this.lift+(G.bob||0)*Math.sin(t*2.1);
    this.Q=Q;return Q}
  draw(){const {R,P,S,L,G}=this,Q=this.Q,g=this.go,t=this.t,V=R.V,gy=R.gy,H=this.h,cx=R.cx,k=this.sz/this.max,dir=this.right?1:-1; // k: smaller further away
    // breathing: 15 breaths a minute, slower and deeper asleep. sin with a longer way out than in
    const br=Math.sin(t*(Q.deep>.5?1.15:1.75)*(this.who.pace*.35+.65)+.35*Math.sin(t*1.75)),B=(.011+.014*Q.deep)*br,s=1+Q.s+B,wx=1-Q.s*.75+B*.45,lean=Q.lean*dir+.006*Math.sin(t*.9)+(this.look||0)*.02,nod=Q.nod*dir+.012*Math.sin(t*1.1+1),wave=(g.wave||0)*(.35+.65*Q.spd),swim=this.gk==='o'?.012*(1+Q.spd):0;
    // each limb's angle now: legs step, wings beat, tails swing, the rest drifts a little behind the body
    const fl=g.flap?g.flap*(this.gk==='f'?(.45+.55*Q.spd)*Math.sin(t*(this.ht<.6?15:this.ht<1.2?9:6)):0):0,A=L.map(l=>{let a;if(l.leg>=0){a=Q.step&&Q.step.side===(l.leg?1:-1)?-dir*-.3*Q.step.e:0;a+=Q.limb*.05*l.side}
      else{a=.032*Math.sin(t*1.75+l.ph)+l.side*(-Q.limb*.55-(l.wing?Q.wing*.7:Q.wing*.1))+(l.wing?-l.side*fl:0)-Q.lean*dir*.8;if(l.tail)a+=Q.tail+.05*Math.sin(t*2.3+1)}
      return Math.max(-.7,Math.min(.7,a*l.amp))}),C=A.map(a=>[Math.cos(a)-1,Math.sin(a)]);
    const rk=Q.rock,px=rk>0?this.fr:this.fl,cr=Math.cos(rk),sr=Math.sin(rk),ro=Q.roll*-dir*0+Q.roll,co=Math.cos(ro),so=Math.sin(ro),cn=Math.cos(nod),sn=Math.sin(nod),nx=cx,ny=gy-H*.5,cyb=gy-H*.46,F=(Q.f<0?-1:1)*Math.max(.06,Math.abs(Q.f)),lf=Q.lift+(this.hop||0)/this.scale();
    const q=PL_W/k,Z=.5,sh=.34*(1-Math.min(.6,lf*.9));
    for(let v=0;v<V;v++){const X=R.rest[v*2],Y=R.rest[v*2+1];let x=X,y=Y;
      for(let i=0;i<L.length;i++){const w=R.vw[i][v];if(w<.004)continue;const dx=X-L[i].x,dy=Y-L[i].y,c=C[i][0]*w,n=C[i][1]*w;x+=dx*c-dy*n;y+=dx*n+dy*c}
      let h=(gy-y)/H;const hp=h<0?0:h>1.2?1.2:h;
      const m=h<.5?0:h>.95?1:(h-.5)/.45,mw=m*m*(3-2*m);if(mw){const dx=x-nx,dy=y-ny;x+=(dx*(cn-1)-dy*sn)*mw;y+=(dx*sn+dy*(cn-1))*mw*.8}
      if(wave)x+=wave*Math.sin(hp*6-t*7)*hp;if(swim)y+=swim*Math.sin((x-cx)*7*-dir+t*4.4);
      const bulge=1+(wx-1)*(h<.1?h*10:1);x=cx+(x-cx)*bulge;y=gy-(gy-y)*s;x+=lean*hp*Math.sqrt(hp)*H*1.4;
      if(ro){const dx=x-cx,dy=y-cyb;x=cx+dx*co-dy*so;y=cyb+dx*so+dy*co}
      if(rk){const dx=x-px,dy=y-gy;x=px+dx*cr-dy*sr;y=gy+dx*sr+dy*cr}
      y-=lf;x=(x-this.fc)*F;y-=gy;P[v*2]=Z+x/q;P[v*2+1]=PL_FOOT+y/q;
      // the shadow: his outline laid on the ground towards us, light from behind on the right
      const up=y>0?0:-y;S[v*2]=Z+(x-up*.3)/q;S[v*2+1]=PL_FOOT+(y>0?y*.3:up*.15)/q}
    G.clear();const soft=.7+Math.min(1.2,lf*6);G.mesh(S,[1,sh*(PL.dark?.75:1),soft,0]);
    // a dark spot right under each foot, there only while it touches the ground
    const feet=R.feet.length?R.feet:[[this.fl,this.fr]],Kb=.62*Math.max(0,1-lf*9);if(Kb>.02)for(const [a,b] of feet){const w=(b-a)*.62+.035,mx=((a+b)/2-this.fc)*F,hh=.024;this.q.set([mx-w,-hh,mx+w,-hh,mx-w,hh,mx+w,hh].map((n,i)=>i%2?PL_FOOT+n/q:Z+n/q));G.blob(this.q,Kb)}
    else if(lf>.02){const w=.2*(1-Math.min(.5,lf)),hh=.03;this.q.set([-w,-hh,w,-hh,-w,hh,w,hh].map((n,i)=>i%2?PL_FOOT+n/q:Z+n/q));G.blob(this.q,.34*(1-Math.min(.7,lf)))}
    G.mesh(P,[0,0,gy,.2*Math.max(0,1-lf*8)],PL.tint);
    const u=PL.u;this.el.style.transform=`translate(${(this.x*u).toFixed(2)}px,${(-this.y*u).toFixed(2)}px)`;const up=(lf*this.scale()*u+(k-1)*this.H*1).toFixed(1);if(up!==this.upv){this.upv=up;this.el.style.setProperty('--up',-up+'px');this.el.style.setProperty('--k',k.toFixed(3))}}
  free(){this.gone=true;clearTimeout(this.et);clearTimeout(this.st);this.path?.done(false);this.G?.free();this.el.remove()}}

/* ---------- touch: tap for a reaction; hold, then rub, for a stroke. A quick swipe still scrolls the page ---------- */
function plTouch(P){const b=P.hit;let id=null,sx=0,sy=0,tm=0,far=0,hold=false,lx=0,rub=0;
  const end=()=>{clearTimeout(tm);if(hold){P.petting=false;setTimeout(()=>P.stop('pet'),500);if(rub>90)P.speak(P.wk==='r'?'…Fine. That\'s quite nice.':P.wk==='x'?'Grrr… purrr.':'Aaah, that\'s nice!')}hold=false;id=null};
  const start=()=>{hold=true;rub=0;P.petting=true;P.path&&(P.path.done(false),P.path=null);P.stop('nap');P.act('pet');navigator.vibrate?.(8);P.emote('♥')};
  b.addEventListener('pointerdown',e=>{plWake();id=e.pointerId;sx=lx=e.clientX;sy=e.clientY;far=0;clearTimeout(tm);if(!P.jump)tm=setTimeout(()=>{if(id!==null&&far<8)start()},180)});
  b.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;far=Math.max(far,Math.hypot(e.clientX-sx,e.clientY-sy));if(!hold){if(far>=8)clearTimeout(tm);return}const d=e.clientX-lx;lx=e.clientX;const o=rub;rub+=Math.abs(d);P.pd=Math.max(-1,Math.min(1,(e.clientX-b.getBoundingClientRect().left)/b.offsetWidth*2-1));if((o/70|0)!==(rub/70|0)){P.emote('♥');navigator.vibrate?.(6)}});
  b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);
  b.addEventListener('touchmove',e=>{if(hold&&e.cancelable){e.preventDefault();e.stopPropagation()}},{passive:false});b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('click',e=>{e.stopPropagation();if(far>=8||rub>8){rub=0;return}rub=0;plTap(P)})}
const plPick=a=>a[Math.random()*a.length|0],plWords=s=>s.split(' ');
function plTap(P){if(P.jump)return;plWake();buzz?.(8);if(typeof cry==='function')cry(P.no);
  if(P.role==='partner'){if(P.home&&!P.out){plOut(P);return}}
  if(P.path){P.path.done(false);P.path=null}P.act(plPick(plWords(P.who.tap)));P.taps=(P.taps||0)+1;P.next=2.5;
  const m=P.role==='buddy'&&P.taps%3===0&&typeof buddyLine==='function'?buddyLine():null;P.speak(m||plLine(P))}
const plLine=P=>{const L=P.who.say.filter(s=>s!==P.last);return P.last=plPick(L)};

/* ---------- his partner lives in his player card, jumps out on to the grass and goes home again ---------- */
function plOut(P){P.out=true;PL.card=$('#hmScene .hc');const g=PL.card?.querySelector('.hc-gone');if(g){const S=P.scale(),F=P.Q.f<0?-1:1;Object.assign(g.style,{width:`calc(${S}*var(--u))`,marginLeft:`calc(${-S*(F>0?P.fc:1-P.fc)}*var(--u))`,bottom:`calc(${PL.cardY-171-(1-P.R.gy)*S}*var(--u))`,scale:F+' 1'})}PL.card?.classList.add('away');const x=150+Math.random()*90;sfx?.('pop');P.leap(x,PL.front,P.ground,{h:60,T:.9}).then(()=>{P.act(plPick(plWords(P.who.tap)));P.speak(plLine(P));P.next=2.2;P.back=16+Math.random()*10})}
function plHome(P){P.out=false;P.leap(P.home.x,P.home.y,P.home.sz,{h:46,T:.9}).then(ok=>{PL.card?.classList.remove('away');P.next=2.5;P.act('proud')})}

/* ---------- what they get up to by themselves ---------- */
const plNight=()=>/night/.test($('#hmScene')?.dataset.ph||'');
function plThink(P,dt){if(P.petting||P.busy()||P.hunt)return;if(P.out){P.back-=dt;if(P.back<=0){plHome(P);return}}
  P.next-=dt;if(P.next>0)return;const W=P.who,[a,b]=W.wait;P.next=a+(b-a)*Math.random();const r=Math.random(),mate=PL.list.find(o=>o!==P&&o.ok);
  if(P.home&&!P.out){P.act(plPick(plWords(W.idle).filter(k=>k!=='roll'&&k!=='nap'||W!==PL_WHO.p)));return} // in the card he stays in the picture
  if(mate&&!mate.busy()&&!mate.hunt&&!mate.petting&&(P.out||mate.out)&&r<.3){P.out?plMeet(mate,P):plMeet(P,mate);return}
  if(plNight()&&r>.93&&!P.out){P.act('nap');return}
  if(Math.random()<W.go){plStroll(P);return}P.act(plPick(plWords(W.idle)))}
function plStroll(P){if(P.out){P.walk(Math.max(120,Math.min(300,P.x+(Math.random()-.5)*130)),PL.front);return}
  const r=Math.random();// his buddy: about its own corner, or off behind the stand and out on the other side
  if(P.role==='buddy'&&r<(P.who.hide?.5:.22)){plBehind(P);return}
  P.walk(38+Math.random()*52,PL.base+Math.random()*12)}
// behind the card: shy and cheeky ones stop there and peep out
async function plBehind(P){const far={y:PL.base+34,sz:P.ground*.82},L=70,R=322;P.hunt=1;const go=async(x,y,sz)=>{const ok=await P.walk(x,y,{sz});if(!ok)throw 0};
  try{await go(76,far.y,far.sz);if(P.who.hide){await go(118,far.y,far.sz);P.face=1;await plAct(P,'peek');await plAct(P,'look')}
    await go(R,far.y,far.sz);P.face=1;await plAct(P,plPick(plWords(P.who.idle)));await plWait(.6+Math.random()*2);await go(76,far.y,far.sz);await go(58,PL.base,P.ground)}catch(e){}
  P.hunt=0;if(P.y>PL.base+14&&!P.path&&!P.gone)P.walk(58,PL.base,{sz:P.ground})}
const plAct=(P,k)=>new Promise(r=>P.act(k,r)),plWait=s=>new Promise(r=>PL.wait.push({t:s,r}));PL.wait=[];
// say hello: one goes over, both turn to each other, hop in turn and share a heart
async function plMeet(A,B){A.hunt=B.hunt=1;const to=B.x-(B.x>A.x?1:-1)*(A.sz+B.sz)*.42;const ok=await A.walk(Math.max(34,Math.min(356,to)),B.out?PL.front+2:A.y);if(ok&&!B.jump&&!B.path){A.face=B.x<A.x?1:-1;B.face=A.x<B.x?1:-1;await plAct(A,'hop');await plAct(B,'hop');A.emote('♥');await plAct(B,'nod')}A.hunt=B.hunt=0;A.next=B.next=1.5}

/* ---------- a berry: tap the ground and one drops there; the nearest one runs over and eats it ---------- */
function plBerry(x,y){const free=PL.list.filter(P=>P.ok&&!P.jump&&!(P.home&&!P.out));if(PL.food.length>2||!free.length)return;const e=document.createElement('i');e.className='pl-berry';e.style.left=x*PL.u+'px';e.style.bottom=y*PL.u+'px';PL.layer.append(e);const f={x,y,e};PL.food.push(f);sfx?.('pop');
  free.sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x));plEat(free.find(P=>!P.hunt&&!P.eating)||free[0],f)}
async function plEat(P,f){if(P.eating){return}P.eating=true;P.hunt=1;P.back=Math.max(P.back||0,9);P.stop('nap');P.emote('!');if(P.wk==='s')await plWait(.9);
  while(f){const side=P.x<f.x?-1:1,ok=await P.walk(f.x+side*P.sz*.3,f.y,{fast:P.wk==='h'||P.wk==='e'?2.1:1.6});if(!P.gone&&(ok||Math.abs(P.x-f.x)<P.sz*.6)){P.face=side;P.act('munch');await plWait(.55);f.e.classList.add('b1');await plWait(.45);f.e.classList.add('b2');await plWait(.35)}
    f.e.remove();PL.food=PL.food.filter(o=>o!==f);f=P.gone?null:PL.food[0]}
  P.eating=false;P.hunt=0;P.next=2;P.act('hop');P.emote('♥');P.speak(plPick(['Yum!','Delicious!','More, please!','That was a juicy one!']));if(!P.out)setTimeout(()=>{if(!P.gone&&!P.busy()&&!P.out)P.walk(58,PL.base,{sz:P.ground})},2400)}

/* ---------- the loop ---------- */
const plSeen=()=>PL.vis&&!document.hidden&&(typeof cur==='undefined'||cur===0)&&!document.body.classList.contains('sheet-open')&&!$('.hm-ar,.cs-big,.bdy-evo')&&Date.now()-(typeof CALM!=='undefined'?CALM.last:Date.now())<PL_REST;
function plLoop(now){PL.raf=0;if(!plSeen()){PL.loops=0;PL.last=0;PL.t=setTimeout(plWake,1500);return}PL.raf=requestAnimationFrame(plLoop);const el=now-(PL.last||now-16);
  // standing about needs 30 pictures a second; anything quicker gets all of them
  const quick=PL.list.some(P=>P.path||P.jump||P.petting||P.acts.some(a=>a.k!=='nap'&&a.k!=='sway'));if(!quick&&el<30)return;PL.last=now;const dt=Math.max(0,Math.min(.05,el/1000));
  for(const w of [...PL.wait]){w.t-=dt;if(w.t<=0){PL.wait=PL.wait.filter(o=>o!==w);w.r()}}
  for(const P of PL.list){if(!P.ok)continue;plThink(P,dt);P.tick(dt);P.draw();const z=P.home&&(!P.out||P.jump)?6:P.y>PL.base+20?2:P.out?7:4;if(z!==P.zz){P.zz=z;P.el.style.zIndex=z}}}
function plWake(){clearTimeout(PL.t);if(PL.raf||RM&&PL.still)return;if(!PL.list.some(P=>P.ok))return;if(!plSeen()){if(!document.hidden&&PL.vis)PL.t=setTimeout(plWake,1500);return}
  if(RM){PL.still=1;PL.list.forEach(P=>{if(P.ok){P.lift=P.go.air||0;P.tick(0);P.draw();P.el.style.zIndex=P.home?6:4}});setTimeout(()=>PL.still=0,400);return}PL.loops=1;PL.last=0;PL.raf=requestAnimationFrame(plLoop)}

/* ---------- who is on the scene. home.js calls this each time it draws ---------- */
const PL_TINT={dawn:[1,.95,.94],day:[1,1,1],dusk:[1,.9,.88],night:[.86,.9,1]};
function plSync(){const s=$('#hmScene');if(!s)return;let l=PL.layer;if(!l){l=PL.layer=document.createElement('div');l.className='pl-layer';s.append(l);
    new IntersectionObserver(e=>{PL.vis=e[e.length-1].isIntersecting;plWake()}).observe(s);new MutationObserver(()=>{const on=s.classList.contains('in');if(on&&!PL.in)plEnter();PL.in=on}).observe(s,{attributes:true,attributeFilter:['class']});
    s.addEventListener('click',e=>{if(e.target.closest('button,.buddy,.hc'))return;const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/PL.u,y=(r.bottom-e.clientY)/PL.u;if(y<150)plBerry(Math.max(20,Math.min(370,x)),Math.max(PL.front,Math.min(PL.base+6,y)))});
    addEventListener('resize',()=>{plSize();PL.list.forEach(P=>{if(P.R)P.layout(PL.u)});plWake()});document.addEventListener('visibilitychange',plWake);['pointerdown','touchmove'].forEach(k=>addEventListener(k,()=>{if(!PL.raf)setTimeout(plWake,30)},{passive:true}))}
  plSize();const ph=s.dataset.land&&HM_LAND[s.dataset.land==='meadow'?'':s.dataset.land]?.sky?'day':s.dataset.ph;PL.tint=PL_TINT[ph]||PL_TINT.day;PL.dark=ph==='night';
  const m=MT(),sh=!!(m.owned.xshiny&&m.shinyOn!==false),want=[];if(m.buddy)want.push(['buddy',m.buddy.line[buddyStage(buddyLv())],sh]);if(prof.partner)want.push(['partner',prof.partner,!!(prof.card&&prof.card.shiny)]);
  PL.list=PL.list.filter(P=>{if(want.some(w=>w[0]===P.role&&w[1]===P.no&&w[2]===P.sh))return true;P.free();s.classList.remove('pl-has-'+P.role);if(P.role==='partner')PL.card?.classList.remove('away');return false});
  for(const [role,no,shiny] of want){if(PL.list.some(P=>P.role===role))continue;const P=new PlPal(role,no,ARTS(no,shiny),l);P.sh=shiny;PL.list.push(P);const still=on=>s.classList.toggle('pl-has-'+role,on);still(false);
    if(role==='buddy'){P.ground=P.sz=P.max=96;P.max=104;P.x=PL.in||RM?58:-60;P.y=PL.base}else{P.ground=112;P.max=206;P.home={x:195,y:PL.cardY,sz:206};Object.assign(P,{x:195,y:PL.cardY,sz:206})}
    P.onready=()=>{P.layout(PL.u);P.tick(0);P.draw();still(true);PL.in=s.classList.contains('in');if(!RM){if(role==='partner')plBurst(P,PL.in?.05:9);else if(PL.in&&P.x<0)P.walk(58)}};P.onfail=()=>{still(false);PL.list=PL.list.filter(o=>o!==P)}}
  plWake()}
function plSize(){const s=$('#hmScene');PL.u=parseFloat(getComputedStyle($('.hm-show')).width)/270||1;PL.w=s.offsetWidth/PL.u;PL.off=(PL.w-390)/2;PL.layer.style.left=PL.off*PL.u+'px';PL.base=66;PL.front=34;PL.cardY=177}
// each time the scene comes back into view: his buddy comes in from the side at its own pace, his partner drops into the card
function plEnter(){for(const P of PL.list){if(!P.ok||P.out)continue;P.acts=[];if(P.path){P.path.done(false);P.path=null}P.hunt=P.eating=0;if(RM)continue;if(P.role==='buddy'){P.x=-50;P.y=PL.base;P.sz=P.ground;P.face=-1;P.walk(58,PL.base,{fast:1.25}).then(ok=>{if(ok)P.act(plPick(plWords(P.who.tap)))})}
    else plBurst(P,.68)}plWake()}
// he bursts out of the picture once the card has risen: from a fifth of his size at the back of the window to full size at the front
function plBurst(P,wait){P.jump=null;P.hunt=1;P.x=P.home.x;P.y=P.home.y+30;P.sz=P.home.sz*.2;P.el.style.scale='0';const n=P.bn=(P.bn||0)+1;plWait(wait).then(()=>{if(P.gone||P.bn!==n)return;P.el.style.scale='';P.leap(P.home.x,P.home.y,P.home.sz,{h:22,T:.62}).then(()=>{P.hunt=0;P.act('roar')})})}
// his buddy joins in when he adds a card
if(typeof buddyCheer==='function'){const _bcPl=buddyCheer;buddyCheer=function(text,coins){const B=PL.list.find(P=>P.role==='buddy'&&P.ok);if(!B)return _bcPl(text,coins);if(text)B.speak(text+(coins?` <em>+${coins} ${COIN}</em>`:''),true);B.act('hops');plWake()}}
if(typeof DEX!=='undefined'&&DEX.length)plSync();
