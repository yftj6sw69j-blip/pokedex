/* stage.js: the 3D scene for "Card comes alive". The same scene is used on the dark opening page and over the camera.
   JOURNEY (MeFit motion rules: one object, no fades)
   a line of light traces the real card → the card's picture peels up out of that outline, dips, then rises on an arc and turns
   once → the stand climbs out of the glowing opening beneath and catches it → the ring lights, flames and pieces burst from
   the ring → the value slides out from behind the card. Losing the card plays the lift backwards.
   Everything is drawn from render(t), t = seconds since the card was found.
   UNITS: 1 = the width of a card (63 mm). body = a frame with y up; on a table it stands on the card, when the card is held up
   or in a binder it lies in the card's own plane instead (no stand: the card floats out towards him).
   3D pieces: assets/ar.glb, modelled in Blender, with its soft shading and table shadow baked (ao.webp, shadow.webp).
   flame.webp: 48 frames of a small gas simulation, brightness only, tinted here for each type. */
import * as T from './vendor/three-ar.js?v=1';

export const CH=88/63;                       // a card is 63 × 88 mm
const LEAN=12*Math.PI/180,SEAT=.17;          // how the stand holds the card (same numbers as in Blender)
const L0=4.8;                                // master idle clock: every idle period divides it
const TAU=Math.PI*2,c01=x=>x<0?0:x>1?1:x,mix=(a,b,k)=>a+(b-a)*k;
const seg=(t,a,d)=>c01((t-a)/d);
function bz(x1,y1,x2,y2){const f=(a,b,s)=>3*a*s*(1-s)**2+3*b*s*s*(1-s)+s**3;return x=>{if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1;for(let i=0;i<22;i++){const m=(lo+hi)/2;f(x1,x2,m)<x?lo=m:hi=m}return f(y1,y2,(lo+hi)/2)}}
export const GLIDE=bz(.05,.7,.1,1),HAND=bz(.2,0,0,1),EXIT=bz(.3,0,.8,.15);
// house spring by duration T and bounce b, from rest to 1
const spring=(t,D,b)=>{if(t<=0)return 0;const w=TAU/D,z=1-b,wd=w*Math.sqrt(Math.max(1e-6,1-z*z)),e=Math.exp(-z*w*t);return z>=.999?1-e*(1+w*t):1-e*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))};

/* ---------- each type's own look ---------- */
// a = light colour, b = second colour, prop = what flies round it, n = how many, fl = flame height (0 = none), rip = ripples on the table
export const TYPES={
  Fire:{a:'#ff7a1a',b:'#ffd257',prop:'crystal',tint:'#ff5a12',n:0,fl:1.15,sp:1},
  Water:{a:'#2fb4ff',b:'#b5f0ff',prop:'drop',tint:'#58c6ff',n:16,fl:0,rip:1,sp:.55},
  Grass:{a:'#57e06a',b:'#d9ff8a',prop:'leaf',tint:'#4cc552',n:18,fl:0,sp:.5},
  Lightning:{a:'#ffd21f',b:'#fff6b0',prop:'bolt',tint:'#ffc81a',n:9,fl:0,arc:1,sp:1},
  Psychic:{a:'#c266ff',b:'#ffb3f4',prop:'crystal',tint:'#b45cff',n:11,fl:0,sp:.7},
  Fighting:{a:'#ff8a4a',b:'#ffd9b0',prop:'rock',tint:'#a9694a',n:13,fl:0,sp:.6},
  Darkness:{a:'#7a5cff',b:'#c9b8ff',prop:'shard',tint:'#2b2440',n:9,fl:.95,sp:.5},
  Metal:{a:'#a9c4e6',b:'#ffffff',prop:'shard',tint:'#c4d2e4',n:14,fl:0,sp:.5},
  Dragon:{a:'#28d8c0',b:'#ffd76a',prop:'crystal',tint:'#f0b83c',n:8,fl:1,sp:.8},
  Fairy:{a:'#ff7fc4',b:'#ffe3f4',prop:'petal',tint:'#ff9fd2',n:18,fl:0,sp:.8},
  Colorless:{a:'#ffe9b8',b:'#ffffff',prop:'star',tint:'#ffd873',n:10,fl:0,sp:.8}};

/* ---------- files, loaded once ---------- */
const AT='assets/';let _files=null;
// the phone may have kept a copy of this picture that a page can show but not read (from an ordinary <img>). Asking under a new address gets a readable one
const pic1=u=>new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>no(new Error('picture '+u));i.src=u}),pic=u=>pic1(u).catch(e=>{if(!/^https/.test(u))throw e;return pic1(u+(u.includes('?')?'&':'?')+'read=1')});
export const picture=pic;
export function files(){return _files=_files||Promise.all([new T.GLTFLoader().loadAsync(AT+'ar.glb?v=1'),pic(AT+'ao.webp?v=1'),pic(AT+'flame.webp?v=1'),pic(AT+'shadow.webp?v=1')]).then(([g,ao,fl,sh])=>({g:g.scene,ao,fl,sh})).catch(e=>{_files=null;throw e})}

/* ---------- shaders ---------- */
const VUV='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const RR='float rr(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}';
const HSV='vec3 hue(float h){return .5+.5*cos(6.28318*(h+vec3(0.,.33,.67)));}';
const quad=(w,h)=>new T.PlaneGeometry(w,h);
const shade=(u,f,o={})=>new T.ShaderMaterial({uniforms:u,vertexShader:o.v||VUV,fragmentShader:f,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,...o.m});
const ADD={blending:T.AdditiveBlending};

export class Stage{
  constructor(gl,scene,cam,f,opt={}){Object.assign(this,{gl,scene,cam,f,opt});this.t=-1;this.out=0;this.boost=-9;this.anchor=new T.Group();this.anchor.visible=false;scene.add(this.anchor);
    this.body=new T.Group();this.anchor.add(this.body);this.clip=new T.Plane(new T.Vector3(0,1,0),0);gl.localClippingEnabled=true;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.12;gl.outputColorSpace=T.SRGBColorSpace;
    this.tex=i=>{const x=new T.Texture(i);x.needsUpdate=true;return x};this.light();this.build()}
  /* a photographer's studio, for the reflections in the gold: three soft boxes and a warm floor */
  light(){const s=new T.Scene(),box=(x,y,z,w,h,c,k)=>{const m=new T.Mesh(quad(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
    s.add(new T.Mesh(new T.SphereGeometry(20,24,16),new T.MeshBasicMaterial({color:new T.Color('#3a3f4c'),side:T.BackSide})));
    box(0,9,2,8,5,'#ffffff',7);box(-9,3,3,3,9,'#fff3df',5);box(9,2,-1,2.4,9,'#dfe9ff',4.5);box(0,2,10,7,2,'#ffffff',1.6);box(0,-9,0,14,14,'#6b5a48',.7);
    const p=new T.PMREMGenerator(this.gl);this.env=p.fromScene(s,.02).texture;this.scene.environment=this.env;p.dispose();
    const k=new T.DirectionalLight('#fff4e2',1.5);k.position.set(-1.8,3.2,1.6);this.body.add(k,k.target);this.glowL=new T.PointLight('#fff',0,3.2,1.6);this.glowL.position.set(0,.5,.45);this.body.add(this.glowL)}
  build(){const {f,body}=this,U=this.U={t:{value:0},a:{value:new T.Color()},b:{value:new T.Color()}};
    // the outline of light, and the dark glass opening it leaves where the real card is
    this.port=new T.Mesh(quad(1.6,2),shade({...U,k:{value:0},d:{value:0}},`varying vec2 vUv;uniform float t,k,d;uniform vec3 a,b;${RR}void main(){vec2 p=(vUv-.5)*vec2(1.6,2.);float s=rr(p,vec2(.512,.7105),.045);
      float g=atan(p.x,-p.y)/6.28318+.5;float on=step(g,k);float line=exp(-s*s*9000.)*1.5+exp(-abs(s)*26.)*.55*(.93+.07*sin(t*2.618));float head=exp(-pow(abs(g-k)*26.,2.))*step(.002,k)*step(k,.998);
      float in_=smoothstep(.003,-.003,s)*d;float depth=smoothstep(-.34,0.,s);vec3 c=mix(vec3(.008,.010,.02),a*.55,depth*depth*depth);float al=in_*.94;float L=(line*on+head*line*1.6)*smoothstep(.2,.0,s);
      gl_FragColor=vec4(c*al+mix(a,b,.35+.65*exp(-s*s*9000.))*L,max(al,min(1.,L*.55)));}`,{m:{blending:T.NormalBlending,premultipliedAlpha:true}}));this.port.position.z=.004;this.port.renderOrder=1;this.anchor.add(this.port);
    // light spilling on to the table, with ripples for water
    this.pool=new T.Mesh(quad(4.4,4.4),shade({...U,k:{value:0},rip:{value:0},ring:{value:-1}},`varying vec2 vUv;uniform float t,k,rip,ring;uniform vec3 a,b;void main(){vec2 p=(vUv-.5)*4.4;float r=length(p),e=smoothstep(2.2,1.2,r);float g=exp(-r*1.55)*.62*k*(.925+.075*sin(t*2.618));
      float w=sin(r*19.-t*5.236)*.5+.5;g+=rip*k*pow(w,7.)*exp(-r*1.2)*.75*smoothstep(.55,.8,r);float q=ring<0.?0.:exp(-pow((r-.62-ring*1.5)/(.03+ring*.07),2.))*(1.-ring);
      gl_FragColor=vec4((a*g+b*q*.9)*e,1.);}`,{m:ADD}));this.pool.renderOrder=2;body.add(this.pool);this.pool.rotation.x=-Math.PI/2;this.pool.position.y=.003;
    this.shadow=new T.Mesh(quad(3.2,3.2),shade({m:{value:this.tex(f.sh)},k:{value:0}},'varying vec2 vUv;uniform sampler2D m;uniform float k;void main(){float s=texture2D(m,vUv).r;gl_FragColor=vec4(vec3(0.),min(.72,s*1.25)*k*smoothstep(1.,.62,length(vUv-.5)*2.));}'));this.shadow.rotation.x=-Math.PI/2;this.shadow.position.y=.002;body.add(this.shadow);
    // the stand
    const ao=this.tex(f.ao);ao.flipY=false;ao.channel=0;this.rig=new T.Group();body.add(this.rig);const st=f.g.getObjectByName('stand').clone();this.mats={};
    st.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;const m=n==='gold'?new T.MeshStandardMaterial({color:'#f2b03d',metalness:1,roughness:.24,aoMap:ao,envMapIntensity:1}):n==='obsidian'?new T.MeshPhysicalMaterial({color:'#05060b',metalness:.1,roughness:.22,envMapIntensity:.16,aoMap:ao}):new T.MeshBasicMaterial({color:'#fff',toneMapped:false});
      m.clippingPlanes=[this.clip];if(m.isMeshStandardMaterial)m.envMap=this.env;o.material=m;this.mats[n]=m});this.rig.add(st);
    // the card: front with foil, dark back with a gold ring, a thin edge that catches the light
    this.card=new T.Group();body.add(this.card);const R=.045,w=.5,h=CH/2,sh=new T.Shape();sh.moveTo(-w+R,-h);sh.lineTo(w-R,-h);sh.absarc(w-R,-h+R,R,-Math.PI/2,0);sh.lineTo(w,h-R);sh.absarc(w-R,h-R,R,0,Math.PI/2);sh.lineTo(-w+R,h);sh.absarc(-w+R,h-R,R,Math.PI/2,Math.PI);sh.lineTo(-w,-h+R);sh.absarc(-w+R,-h+R,R,Math.PI,Math.PI*1.5);
    const g=new T.ShapeGeometry(sh,8),P=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<P.count;i++)uv.setXY(i,P.getX(i)+.5,P.getY(i)/CH+.5);
    const VN='varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-p.xyz;gl_Position=projectionMatrix*p;}';
    this.front=new T.Mesh(g,shade({...U,m:{value:null},foil:{value:.3},art:{value:0},sw:{value:-1},lit:{value:1}},`varying vec2 vUv;varying vec3 vN,vV;uniform sampler2D m;uniform float t,foil,art,sw,lit;uniform vec3 a;${HSV}
      float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453);}
      void main(){vec3 c=texture2D(m,vUv).rgb;vec3 n=normalize(vN),v=normalize(vV);vec2 k=v.xy-n.xy;float nv=clamp(dot(n,v),0.,1.);
      float box=smoothstep(.075,.09,vUv.x)*smoothstep(.925,.91,vUv.x)*smoothstep(.52,.535,vUv.y)*smoothstep(.905,.89,vUv.y);float zone=mix(box,1.,art);float lum=dot(c,vec3(.3,.59,.11));
      float band=vUv.x*.9+vUv.y*1.25+k.x*1.9+k.y*1.4;vec3 ir=hue(band*1.4);float st=pow(.5+.5*sin(band*14.),3.);
      vec2 q=vUv*vec2(46.,64.);vec2 id=floor(q);float r=h2(id);float gl=step(.90,r)*smoothstep(.42,.0,length(fract(q)-.5))*pow(.5+.5*sin((k.x+k.y)*22.+r*40.),9.);
      float f=foil*zone*(.30+.70*smoothstep(.12,.75,lum));c+=ir*f*(.08+.24*st)*(1.-c*.55)+gl*foil*zone*.95;
      float sh=exp(-pow((vUv.x*.94+vUv.y*.34-.64-k.x*1.5)*4.2,2.))*.07;float s2=sw<0.?0.:exp(-pow((vUv.x+vUv.y*.36-sw*1.9+.25)*9.,2.))*.34;c+=(sh+s2)*vec3(1.,.98,.94);
      c+=a*pow(1.-nv,3.)*.35;c*=lit*(.90+.10*nv);gl_FragColor=vec4(c,1.);}`,{v:VN,m:{transparent:false,depthWrite:true,side:T.FrontSide}}));this.front.position.z=.0045;
    this.back=new T.Mesh(g,shade({...U},`varying vec2 vUv;uniform float t;uniform vec3 a,b;${RR}void main(){vec2 p=(vUv-.5)*vec2(1.,${CH.toFixed(4)});float s=rr(p,vec2(.46,.6585),.03),r=length(p);vec3 c=mix(a*.32,vec3(.012,.014,.03),smoothstep(0.,.75,r));vec3 go=vec3(1.,.76,.33);
      c=mix(c,go,exp(-s*s*60000.)+exp(-pow((r-.25)*150.,2.))+exp(-pow((r-.225)*300.,2.))*.6);float d=max(abs(p.x)*1.7+abs(p.y),0.);c=mix(c,mix(a,b,.5),smoothstep(.155,.145,d)*(.55+.45*step(p.x,0.)));gl_FragColor=vec4(c,1.);}`,{m:{transparent:false,depthWrite:true,side:T.FrontSide}}));this.back.rotation.y=Math.PI;this.back.position.z=-.0045;
    const ed=[];const O=sh.getPoints(8),ep=[],en=[],ix=[];O.forEach((p,i)=>{const q=O[(i+1)%O.length],o=O[(i+O.length-1)%O.length];const nx=q.y-o.y,ny=o.x-q.x,l=Math.hypot(nx,ny)||1;for(const z of[-.0045,.0045]){ep.push(p.x,p.y,z);en.push(nx/l,ny/l,0)}});for(let i=0;i<O.length;i++){const a=i*2,b=(i+1)%O.length*2;ix.push(a,b,a+1,b,b+1,a+1)}
    const eg=new T.BufferGeometry();eg.setAttribute('position',new T.BufferAttribute(new Float32Array(ep),3));eg.setAttribute('normal',new T.BufferAttribute(new Float32Array(en),3));eg.setIndex(ix);this.card.add(this.front,this.back,new T.Mesh(eg,new T.MeshStandardMaterial({color:'#dfe3ea',roughness:.4,metalness:.1,side:T.DoubleSide})));
    // a halo behind the card
    this.halo=new T.Mesh(quad(3,3.4),shade({...U,k:{value:0}},`varying vec2 vUv;uniform float t,k;uniform vec3 a,b;${RR}void main(){vec2 p=(vUv-.5)*vec2(3.,3.4);float s=max(0.,rr(p,vec2(.5,.698),.05));float e=smoothstep(0.,.35,1.5-length(p*vec2(1.,.9)));gl_FragColor=vec4(mix(a,b,exp(-s*22.)*.6)*(exp(-s*4.6)*.42+exp(-s*30.)*.5)*k*e*(.925+.075*sin(t*2.618+1.)),1.);}`,{m:ADD}));this.halo.position.z=-.03;this.halo.renderOrder=3;this.card.add(this.halo);
    // flames: five sheets of the simulation on an arc behind the card, always turned to face the camera
    const ft=this.tex(f.fl);ft.generateMipmaps=false;ft.minFilter=T.LinearFilter;this.flames=[];for(let i=0;i<7;i++){const u={...U,m:{value:ft},k:{value:0},o:{value:i*17%48},fx:{value:i%2?-1:1}};
      const m=new T.Mesh(quad(.86,1.5).translate(0,.72,0),shade(u,`varying vec2 vUv;uniform sampler2D m;uniform float t,k,o,fx;uniform vec3 a,b;float fr(float n,vec2 u){n=mod(n,48.);vec2 c=vec2(mod(n,8.),5.-floor(n/8.));return texture2D(m,(c+clamp(u,.006,.994))/vec2(8.,6.)).r;}
        void main(){vec2 u=vec2(fx>0.?vUv.x:1.-vUv.x,vUv.y);float n=t*20.+o,i=floor(n);float f=mix(fr(i,u),fr(i+1.,u),fract(n))*smoothstep(0.,.02,k)*smoothstep(.0,.2,vUv.y);vec3 c=mix(a*.55,a,smoothstep(.05,.4,f));c=mix(c,b,smoothstep(.35,.75,f));c=mix(c,vec3(1.),smoothstep(.8,1.05,f)*.8);gl_FragColor=vec4(c*smoothstep(.02,.5,f)*f*1.7,1.);}`,{m:ADD}));
      const a=(i/6-.5)*2.5;m.position.set(Math.sin(a)*.62,0,-Math.cos(a)*.42-.02);m.userData={s:[.72,1.02,1.2,1.3,1.16,1.06,.68][i],i};m.renderOrder=4;body.add(m);this.flames.push(m)}
    // flying pieces
    this.props=new T.Group();body.add(this.props);this.dummy=new T.Object3D();
    // sparks: all worked out on the graphics chip from the clock, so they cost nothing to move
    const N=150,sg=new T.BufferGeometry(),r=new Float32Array(N*4);for(let i=0;i<N*4;i++)r[i]=(Math.sin(i*127.1+3.7)*43758.5453%1+1)%1;sg.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));sg.setAttribute('r',new T.BufferAttribute(r,4));
    this.sparks=new T.Points(sg,shade({...U,k:{value:0},go:{value:0},px:{value:1},bst:{value:9}},'varying float vA,vM;uniform vec3 a,b;void main(){float d=length(gl_PointCoord-.5)*2.;float g=exp(-d*d*5.)*(1.-d*d*d*d);if(d>1.)discard;gl_FragColor=vec4(mix(a,vec3(1.),vM*exp(-d*d*16.))*g*vA+b*exp(-d*d*30.)*vA*.8,1.);}',{m:ADD,v:`attribute vec4 r;varying float vA,vM;uniform float t,k,px,bst,go;void main(){
      float per=${L0}/(1.+floor(r.w*3.)),q=fract(t/per+r.x),an=r.y*6.28318+q*(r.z-.5)*3.;float rad=mix(.52,.30+r.z*.75,q);vec3 p=vec3(cos(an)*rad,q*(1.1+r.w*.9)-.02,sin(an)*rad*.85);p.x+=sin(q*9.+r.z*20.)*.05;
      float e=clamp(bst/.95,0.,1.);if(r.x<.45&&e<1.){float o=1.-pow(1.-e,3.);p=vec3(cos(an)*(.3+o*(1.+r.z)),.8+(r.w-.42)*2.4*o-e*e*.5,sin(an)*(.3+o*.9));vA=(1.-e)*1.6;}else vA=sin(3.14159*q)*(.55+.45*sin(t*7.854*(1.+floor(r.z*3.))+r.y*30.));
      vA*=k*step(r.w*.999,go+.0)*step(.001,k);vM=r.z;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(60.,(.018+.030*r.z*r.z)*px/-m.z);}`}));this.sparks.frustumCulled=false;this.sparks.renderOrder=6;body.add(this.sparks);
    // lightning arcs that jump between the ring and the card
    this.arcs=new T.Mesh(quad(1.9,1.9),shade({...U,k:{value:0}},`varying vec2 vUv;uniform float t,k;uniform vec3 a,b;float h(float n){return fract(sin(n*91.7)*4375.5);}float nz(float x,float s){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i+s),h(i+1.+s),f)-.5;}
      void main(){vec2 p=(vUv-.5)*1.9;float g=0.;for(int i=0;i<3;i++){float fi=float(i),tick=floor(t*10.+fi*3.3),on=step(.45,h(tick+fi*17.));float x0=(fi-1.)*.62+(h(tick*1.3+fi)-.5)*.3;float w=nz(p.y*5.,tick*3.)*.34+nz(p.y*14.,tick*7.)*.13+nz(p.y*37.,tick*5.)*.045;float d=abs(p.x-x0-w);float e=smoothstep(.95,.6,abs(p.y));g+=on*(exp(-d*170.)*1.4+exp(-d*20.)*.24)*e;}gl_FragColor=vec4(mix(a,vec3(1.),clamp(g*.6,0.,1.))*g*k,1.);}`,{m:ADD}));this.arcs.position.set(0,.85,-.16);this.arcs.renderOrder=5;body.add(this.arcs);
    // the value: a dark glass plate with a gold edge
    this.pc=document.createElement('canvas');this.pc.width=640;this.pc.height=480;this.pt=new T.CanvasTexture(this.pc);this.pt.colorSpace=T.NoColorSpace;this.pt.generateMipmaps=true;this.pt.minFilter=T.LinearMipmapLinearFilter;this.pt.anisotropy=4;
    this.plate=new T.Mesh(quad(.8,.6),shade({...U,m:{value:this.pt},sw:{value:0}},'varying vec2 vUv;uniform sampler2D m;uniform float sw;void main(){vec4 c=texture2D(m,vUv);float s=exp(-pow((vUv.x+vUv.y*.3-sw*1.8+.2)*9.,2.))*.35;gl_FragColor=vec4(c.rgb+s*c.a,c.a);}',{m:{premultipliedAlpha:true,depthWrite:false}}));this.plate.renderOrder=7;this.body.add(this.plate)}

  /* ---------- which card ---------- */
  setCard(c,img){this.c=c;const y=this.y=TYPES[c.type]||TYPES.Colorless;this.U.a.value.set(y.a).convertLinearToSRGB();this.U.b.value.set(y.b).convertLinearToSRGB();if(this.ct)this.ct.dispose();const x=this.ct=new T.Texture(img);x.colorSpace=T.NoColorSpace;x.anisotropy=Math.min(8,this.gl.capabilities.getMaxAnisotropy());x.needsUpdate=true;
    const u=this.front.material.uniforms;u.m.value=x;const r=c.rarity||'';u.art.value=/illustration|ultra|secret|hyper|rainbow|full|shiny|gold|crown|vmax|vstar|double|amazing|radiant|special/i.test(r)?1:0;u.foil.value=u.art.value?.8:/holo|rare|promo/i.test(r)?.62:.12;
    this.mats.glow.color.set(y.a).lerp(new T.Color('#fff'),.35);this.glowL.color.set(y.a);this.pool.material.uniforms.rip.value=y.rip||0;
    if(this.pm){this.props.remove(this.pm);this.pm.material.dispose();this.pm.dispose();this.pm=null}
    if(y.n){const g=this.f.g.getObjectByName(y.prop).geometry,k=y.prop,m=new T.MeshPhysicalMaterial({color:y.tint,side:T.DoubleSide,metalness:k==='shard'||k==='star'||k==='bolt'?.9:0,roughness:k==='rock'?.82:k==='leaf'||k==='petal'?.42:.12,clearcoat:k==='rock'?0:.8,emissive:y.a,emissiveIntensity:k==='bolt'?.75:k==='crystal'?.38:k==='drop'?.22:k==='rock'?.03:.12});
      if(k==='drop'){m.transparent=true;m.opacity=.82}this.pm=new T.InstancedMesh(g,m,y.n);this.pm.frustumCulled=false;this.props.add(this.pm)}
    this.drawPlate(0)}
  /* the words on the plate; k = how far the price has counted up */
  drawPlate(k){const c=this.c,g=this.pc.getContext('2d'),W=640,H=480,F='"Inter Tight","SF Pro Display",system-ui,sans-serif',key=[c.id,c.g,Math.round(k*60)].join();if(key===this.pk)return;this.pk=key;g.clearRect(0,0,W,H);
    const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};rr(10,10,W-20,H-20,44);let q=g.createLinearGradient(0,0,W*.4,H);q.addColorStop(0,'rgba(34,38,56,.93)');q.addColorStop(1,'rgba(9,11,20,.95)');g.fillStyle=q;g.fill();
    q=g.createLinearGradient(0,0,W,H);q.addColorStop(0,'#fff0b8');q.addColorStop(.35,'#e2a02a');q.addColorStop(.6,'#ffe9a6');q.addColorStop(1,'#b87510');g.strokeStyle=q;g.lineWidth=7;g.stroke();
    const fit=(s,z,w,wt=700)=>{do{g.font=`${wt} ${z}px ${F}`;z-=2}while(g.measureText(s).width>w&&z>20)};g.textBaseline='alphabetic';g.fillStyle='#fff';fit(c.name,68,W-104);g.fillText(c.name,52,102);
    g.fillStyle=this.y.a;fit(c.rarity||'Promo',32,W-104,600);g.fillText(c.rarity||'Promo',52,150);g.fillStyle='#aab2c8';const s=[c.set,c.number].filter(Boolean).join(' · ');fit(s,28,W-104,500);g.fillText(s,52,190);
    g.fillStyle='rgba(255,255,255,.14)';g.fillRect(52,220,W-104,2);
    if(c.g==null||c.hide){g.fillStyle='#fff';fit(c.hide?'In your collection':'No price yet',48,W-104,600);g.fillText(c.hide?'One to treasure':'No price yet',52,320)}
    else{g.fillStyle='#aab2c8';g.font=`600 32px ${F}`;g.fillText('about',52,276);const dp=c.g>=1000?0:2,M=x=>'£'+x.toLocaleString('en-GB',{minimumFractionDigits:dp,maximumFractionDigits:dp}),v=M(Math.max(.01,c.g*k)),full=M(c.g);fit(full,124,W-104,700);q=g.createLinearGradient(0,290,0,390);q.addColorStop(0,'#FFE27A');q.addColorStop(1,'#E9A800');g.fillStyle=q;g.fillText(v,48,384);g.fillStyle='#8f97ad';fit(c.est?'A rough guess from its rarity':'Cardmarket guide, great condition',26,W-104,500);g.fillText(c.est?'A rough guess from its rarity':'Cardmarket guide, great condition',52,434)}
    this.pt.needsUpdate=true}

  /* ---------- where it is ---------- */
  // up = true: the card lies on something flat. yaw turns the stand to face him
  setMode(up,yaw=0){this.up=up;this.yaw=yaw;const b=this.body;if(up){b.rotation.set(Math.PI/2,0,0);b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),yaw));b.position.set(0,0,0)}else{b.rotation.set(0,0,0);b.position.set(0,-CH/2,.05)}}
  start(){this.t=0;this.leaving=0;this.anchor.visible=true;this.boost=-9}
  leave(){if(!this.leaving&&this.t>=0){this.leaving=1e-6;this.lt=Math.min(this.t,2.35)}}
  tap(){if(this.t>2.6&&!this.leaving&&this.t-this.boost>1.2)this.boost=this.t}
  get done(){return this.t<0}
  tick(dt){if(this.t<0)return;if(this.leaving){this.leaving+=dt;const k=this.leaving/.55;if(k>=1){this.t=-1;this.anchor.visible=false;return}this.render(this.lt*(1-EXIT(k)*.999),this.t+=dt)}else{this.t+=dt;this.render(this.t,this.t)}}

  /* ---------- one moment. t = the story, w = the wall clock for idle loops ---------- */
  render(t,w){const S=this,y=S.y,up=S.up;S.U.t.value=w%(L0*5);
    // the outline draws round in .5 s, then the opening darkens as the card leaves it
    const tr=HAND(seg(t,0,.5)),lift=seg(t,.42,1.15);S.port.material.uniforms.k.value=tr;S.port.material.uniforms.d.value=c01((t-.42)/.08);
    // the card's flight: a small dip, then a quadratic arc out and up, turning once
    const e=HAND(lift),dip=lift<.2&&lift>0?Math.sin(Math.PI*lift/.2)**2*.03:0,c=S.card,idle=c01((t-1.9)/.6),bob=Math.sin(w*TAU/L0)*.018*idle,sway=Math.sin(w*TAU/L0+1)*.05*idle;
    const b=t-S.boost,bk=S.boost>0&&b<1.15?b/1.15:-1,be=bk<0?0:HAND(bk),hop=bk<0?0:Math.sin(Math.PI*c01(bk*1.15))**2*.16;
    const A=S._A=S._A||{p0:new T.Vector3(),p1:new T.Vector3(),q0:new T.Quaternion(),q1:new T.Quaternion(),e:new T.Euler(),s:new T.Quaternion(),Y:new T.Vector3(0,1,0)};
    if(up){A.p0.set(0,.006,0);A.q0.setFromAxisAngle(A.Y,-S.yaw).multiply(A.s.setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)); // flat, exactly over the real card
      A.p1.set(0,SEAT+CH/2*Math.cos(LEAN),-CH/2*Math.sin(LEAN));A.q1.setFromAxisAngle(new T.Vector3(1,0,0),-LEAN)}
    else{A.p0.set(0,CH/2,-.044);A.q0.identity();A.p1.set(0,CH/2+.04,.34);A.q1.identity()}
    const land=up?(spring(t-1.45,.5,.12)-1)*(t>1.45?.0:0):0;c.position.lerpVectors(A.p0,A.p1,e);const arc=4*e*(1-e);if(up){c.position.y+=arc*.42;c.position.z+=arc*.16}else c.position.z+=arc*.22;c.position.y+=-dip+hop+(up?0:bob);if(!up)c.position.z+=bob*.8;
    c.quaternion.copy(A.q0).slerp(A.q1,HAND(c01(lift*1.15)));const spin=TAU*HAND(seg(t,.62,1.05))+TAU*be;c.quaternion.multiply(A.s.setFromAxisAngle(A.Y,spin+(up?0:sway)));if(!up)c.quaternion.multiply(A.s.setFromAxisAngle(new T.Vector3(1,0,0),Math.cos(w*TAU/L0)*.04*idle));
    // the glow stays on the far side of the card, whichever face is showing
    c.updateWorldMatrix(true,false);S.halo.position.z=c.worldToLocal((S._h=S._h||new T.Vector3()).setFromMatrixPosition(S.cam.matrixWorld)).z>0?-.03:.03;
    S.card.visible=t>.4;S.front.material.uniforms.sw.value=bk>=0?bk*1.2:t>1.5?((t-1.5)%L0)/1.1:-1;
    // the stand climbs out of the opening. Nothing below the table is drawn
    S.rig.visible=up&&t>.6;if(S.rig.visible){const r=spring(t-.62,.8,.08);S.rig.position.y=-.92*(1-r);S.rig.rotation.y=(1-HAND(seg(t,.62,1.0)))*-1.6;S.body.updateWorldMatrix(true,false);S.clip.setFromNormalAndCoplanarPoint(new T.Vector3(0,1,0).transformDirection(S.body.matrixWorld),new T.Vector3().setFromMatrixPosition(S.body.matrixWorld))}
    S.shadow.visible=up;S.shadow.material.uniforms.k.value=HAND(seg(t,.8,.75));S.pool.visible=up;const P=S.pool.material.uniforms;P.k.value=HAND(seg(t,.1,1.4));P.ring.value=bk>=0?c01(b/.9):t>1.55&&t<2.45?(t-1.55)/.9:-1;
    S.halo.material.uniforms.k.value=HAND(seg(t,1.3,.6))*(1+(bk<0?0:Math.sin(Math.PI*bk)*.9));S.glowL.intensity=HAND(seg(t,1.3,.6))*(1.1+.12*Math.sin(w*TAU/L0*2)+(bk<0?0:Math.sin(Math.PI*bk)*2));
    // flames grow from the ring
    for(const m of S.flames){m.visible=!!y.fl;if(!m.visible)continue;const k=spring(t-1.5-Math.abs(m.userData.i-3)*.07,.7,.1)*(1+(bk<0?0:Math.sin(Math.PI*bk)*.45));m.material.uniforms.k.value=k;m.scale.set(m.userData.s*(.75+.25*k)*1.05,Math.max(.001,k*y.fl*m.userData.s),1);m.position.y=up?.12:-.02;
      S.face(m)}
    S.arcs.visible=!!y.arc;if(y.arc){S.arcs.material.uniforms.k.value=c01((t-1.6)/.1)*(bk<0?.8:1.4);S.face(S.arcs)}
    // the pieces fly out of the ring to their orbits, then keep circling
    if(S.pm){const D=S.dummy,n=y.n;for(let i=0;i<n;i++){const r1=(i*.618034)%1,r2=(i*.754878)%1,r3=(i*.569840)%1,g=spring(t-1.45-r2*.3,.75,.12),a=i/n*TAU+w*TAU/(L0*(r3>.5?5:2.5))*1+r1*.6,R=(.72+r1*.34)*(bk<0?1:1+Math.sin(Math.PI*bk)*.38),hh=.22+r2*1.45;
        D.position.set(Math.cos(a)*mix(.45,R,g),mix(.05,hh+Math.sin(w*TAU/L0*2+i)*.03,g),Math.sin(a)*mix(.35,R*.72,g)-(up?.12:-.05));const s=Math.max(.0001,g)*({leaf:.17,petal:.14,drop:.10,bolt:.24,star:.15,rock:.14,shard:.22,crystal:.24}[y.prop])*(.7+r3*.6);
        // pieces shrink away as they pass the price, so it can always be read
        const nx=(D.position.x-(up?.93:.1))/.56,ny=(D.position.y-(up?SEAT+.62:.2))/.44,cl=D.position.z>-.25&&t>1.9?c01((Math.hypot(nx,ny)-.95)/.45):1;D.scale.setScalar(Math.max(.0001,s*cl*cl*(3-2*cl)));
        const f=w*TAU/L0;y.prop==='drop'?D.rotation.set(0,a,Math.sin(f+i)*.12):D.rotation.set(f*(r1>.5?1:-1)+i,f*(r2>.5?1:.5)+i*2,Math.sin(f+i)*.6);D.updateMatrix();S.pm.setMatrixAt(i,D.matrix)}S.pm.instanceMatrix.needsUpdate=true}
    const K=S.sparks.material.uniforms;K.k.value=c01((t-1.5)/.12);K.go.value=y.sp*c01((t-1.5)/1);K.bst.value=bk>=0?b:t-1.5<.95?Math.max(0,t-1.5):9;K.px.value=S.gl.domElement.height*S.cam.projectionMatrix.elements[5]*.5*S.scaleNow();
    // the value slides out from behind the card, to his right
    const pl=S.plate,pe=spring(t-2,.62,.08);pl.visible=t>2;if(pl.visible){const x=mix(.12,up?.93:.1,pe),z=mix(-.06,.16,pe);pl.position.set(x,(up?SEAT+.62:mix(.5,.2,pe))+Math.sin(w*TAU/L0+2)*.014*idle,z+(up?0:.26));pl.rotation.set(up?-.1:0,up?-.30*pe:0,0);pl.scale.setScalar(mix(.7,1,c01(pe))*(up?1:.82));pl.material.uniforms.sw.value=((t-2)%L0)/1.1;pl.renderOrder=pe<.5?0:7;S.drawPlate(GLIDE(seg(t,2.15,1)))}}
  scaleNow(){return this.anchor.scale.x}
  // turn a flat effect to the camera, about its own upright axis
  face(m){const v=this._v=this._v||new T.Vector3();v.setFromMatrixPosition(this.cam.matrixWorld);this.body.worldToLocal(v);m.rotation.y=Math.atan2(v.x-m.position.x,v.z-m.position.z)}
}
export {T};
