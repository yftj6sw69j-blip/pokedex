/* main.js: "Card comes alive", a preview kept apart from the Pokédex app.
   It READS the collection saved on this phone (so his own cards are ready), and never writes to it.
   Tracking: 8th Wall's engine finds the card's picture in the camera view and holds the 3D in place as he moves round it.
   It normally wants its target files made in advance. A target is only a grey 480 × 640 picture plus its size, so it is made
   here, on the phone, from the card library's own picture: any card can be used, up to 32 at a time (the engine's limit). */
import {Stage,files,picture,TYPES,CH,T} from './stage.js?v=1';
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),DBG=Q.has('debug'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ENGINE='https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1.0.0/dist/xr.js',MAX=32,TDX='https://api.tcgdex.net/v2/en/';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const get=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(u,{signal:c.signal});return r.ok?await r.json():null}catch(e){return null}finally{clearTimeout(t)}};

/* ---------- cards ---------- */
const store=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')||{}}catch(e){return {}}};
const FX=store('pokedex.fx.v1'),EUR=FX.e>.7&&FX.e<1.05?FX.e:.84,USD=FX.u>.55&&FX.u<1?FX.u:.78;
// the same sums as value.js: the middle one of Cardmarket's trend, 7 day and 30 day prices
function gbp(p){const ok=v=>typeof v==='number'&&v>0,cm=p?.cardmarket,tp=p?.tcgplayer,L=cm?[cm.trend,cm.avg7,cm.avg30].filter(ok).sort((a,b)=>a-b):[];const e=L.length===2?(L[0]+L[1])/2:L[L.length>>1];
  const us=tp&&['normal','holofoil','unlimited-holofoil','unlimited','reverse-holofoil'].map(k=>tp[k]).map(x=>x&&[x.marketPrice,x.midPrice].find(ok)).find(ok);
  if(e&&!(us&&e*EUR>5&&e*EUR>us*USD*20))return Math.round(e*EUR*100)/100;return us?Math.round(us*USD*100)/100:null}
const KIND={fire:'Fire',water:'Water',ice:'Water',grass:'Grass',bug:'Grass',electric:'Lightning',psychic:'Psychic',ghost:'Psychic',fighting:'Fighting',rock:'Fighting',ground:'Fighting',dark:'Darkness',poison:'Darkness',steel:'Metal',dragon:'Dragon',fairy:'Fairy',normal:'Colorless',flying:'Colorless'};
let MINE=[];
async function loadMine(){const dex=await fetch('../dex.txt?v=1').then(r=>r.ok?r.text():'').catch(()=>''),D=dex.split('\n').map(l=>l.split('|')[1]?.split('.')[0]),seen=new Set(),out=[];
  for(const pre of['','kid:']){const own=store(pre+'pokedex.v1').own||{},P=store(pre+'pokedex.price.v1'),hide=store(pre+'pokedex.extra.v1').prof?.showPrice===false;
    for(const no in own)for(const c of own[no]||[]){if(!c?.id||seen.has(c.id)||!/^https/.test(c.imgL||c.img||''))continue;seen.add(c.id);const p=P[c.id];
      out.push({id:c.id,name:c.name,rarity:c.rarity,set:c.set,number:c.total?`${c.number}/${c.total}`:c.number,type:KIND[D[no-1]]||'Colorless',img:c.imgL||c.img,small:c.img||c.imgL,g:p?.g??null,est:!!p?.e,hide,mine:1})}}
  MINE=out.sort((a,b)=>(b.g||0)-(a.g||0))}
const full=new Map();
async function tdx(id){if(full.has(id))return full.get(id);const d=await get(TDX+'cards/'+encodeURIComponent(id));if(!d?.image)return null;
  const c={id,name:d.name,rarity:d.rarity&&d.rarity!=='None'?d.rarity:'Promo',set:d.set?.name,number:d.set?.cardCount?.official?`${d.localId}/${d.set.cardCount.official}`:d.localId,type:TYPES[d.types?.[0]]?d.types[0]:'Colorless',img:d.image+'/high.webp',small:d.image+'/low.webp',g:gbp(d.pricing),est:false};full.set(id,c);return c}

/* ---------- the opening page: the same scene on a dark stage ---------- */
const LOOKS=[['Fire','sv03.5-199'],['Water','sv03.5-200'],['Lightning','sv03.5-173'],['Psychic','sv03.5-205'],['Grass','sv03.5-198'],['Darkness','swsh7-215'],['Dragon','swsh7-218'],['Metal','sm6-125'],['Fairy','sm8-205'],['Fighting','sv04-228'],['Colorless','sm8-227']];
let hero=null;
async function heroOn(id){if(hero){hero.show(id);return}
  const cv=document.createElement('canvas');$('#view').replaceChildren(cv);const f=await files();if(!cv.isConnected)return;const gl=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}),sc=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.05,60);
  // the dark stage it stands on
  const fl=new T.Mesh(new T.PlaneGeometry(16,16),new T.ShaderMaterial({uniforms:{},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}void main(){float r=length(p);vec3 c=mix(vec3(.085,.095,.14),vec3(.0196,.0235,.043),smoothstep(.3,4.2,r));gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)*.012,1.);}'}));fl.position.z=-.002;sc.add(fl);sc.background=new T.Color('#05060b');
  const S=new Stage(gl,sc,cam,f);S.setMode(true,0);let raf=0,last=0,drag=0,vel=0,down=null,cur='',H={};
  const size=()=>{const w=innerWidth,h=innerHeight;gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};size();addEventListener('resize',size);
  H.frame=(t,dt)=>{S.tick(dt);if(!down){drag+=vel*dt;vel*=Math.exp(-dt*2.6);drag+=(0-drag)*(1-Math.exp(-dt*.5))}
    // fit: the card and its value fill 86% of the width in portrait. d = w / (2 tan(fov/2) aspect fill)
    const tn=Math.tan(17*Math.PI/180),wide=cam.aspect>1,free=wide?.9:Math.max(.42,(innerHeight-400)/innerHeight),d=Math.max((wide?2.9:2.05)/(2*tn*cam.aspect*(wide?.62:.9)),(wide?2.1:1.95)/(2*tn*free)),a=Math.sin(t*Math.PI*2/9.6)*.2+drag,el=.30,x=wide?-.35:.24;
    cam.up.set(0,0,1);const tz=(wide?.86:.80)-(wide?0:.055*2*tn*d);cam.position.set(x+Math.sin(a)*d*Math.cos(el),-Math.cos(a)*d*Math.cos(el),tz+Math.sin(el)*d);cam.lookAt(x,0,tz);cam.updateMatrixWorld();S.anchor.updateMatrixWorld(true);gl.render(sc,cam)};
  const loop=n=>{raf=requestAnimationFrame(loop);const dt=Math.min(.05,(n-last)/1000||0);last=n;if(!document.hidden&&$('#pick').hidden)H.frame(n/1000,dt)};raf=requestAnimationFrame(loop);
  const mv=e=>{if(!down)return;const dx=(e.clientX-down.x)/innerWidth*3.2;drag-=dx;vel=-dx/Math.max(.008,(e.timeStamp-down.t)/1000);down.m+=Math.abs(dx);down.x=e.clientX;down.t=e.timeStamp};
  cv.style.touchAction='none';cv.addEventListener('pointerdown',e=>{down={x:e.clientX,t:e.timeStamp,m:0};vel=0});addEventListener('pointermove',mv);const upf=()=>{if(down&&down.m<.03)S.tap();down=null};addEventListener('pointerup',upf);addEventListener('pointercancel',()=>down=null);
  H.S=S;H.show=async id=>{cur=id;const c=await tdx(id);const im=c&&await picture(c.img).catch(()=>null);if(cur!==id||!hero||!im)return;const go=()=>{S.setCard(c,im);S.start();if(RM)S.t=4};if(S.t>=0){S.leave();const w=()=>{if(cur!==id)return;S.done?go():requestAnimationFrame(w)};w()}else go()};
  H.off=()=>{cancelAnimationFrame(raf);removeEventListener('resize',size);removeEventListener('pointermove',mv);removeEventListener('pointerup',upf);gl.dispose();gl.forceContextLoss();cv.remove();hero=null};
  hero=H;window.__ar={S,H,stop:()=>cancelAnimationFrame(raf)};H.show(id)}
let look=0;$('#looks').innerHTML=LOOKS.map(([t],i)=>`<button data-i="${i}" aria-label="${t==='Colorless'?'Colourless':t}" aria-pressed="${i===0}" style="--a2:${TYPES[t].a};--b2:${TYPES[t].b}"></button>`).join('');
$('#looks').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;look=+b.dataset.i;document.querySelectorAll('#looks button').forEach(x=>x.setAttribute('aria-pressed',x===b));heroOn(LOOKS[look][1])});

/* ---------- picking ---------- */
const chosen=new Map();let shown=[],qt=0,qrun=0;
function tiles(L){shown=L;$('#grid').innerHTML=L.map((c,i)=>`<button data-i="${i}" aria-pressed="${chosen.has(c.id)}" aria-label="${esc(c.name)} ${esc(c.number||'')}"><img loading="lazy" src="${esc(c.small)}" alt=""><small>${esc(c.name)}${c.number?` · ${esc(c.number)}`:''}</small></button>`).join('')}
function dock(){const n=chosen.size,b=$('#cam');b.disabled=!n&&!MINE.length;b.textContent=n?`Open the camera (${n} card${n>1?'s':''})`:MINE.length?`Open the camera with ${MINE.length>MAX?`${MAX} of my`:'my'} cards`:'Pick a card first'}
function openPick(){$('#pick').hidden=false;list();dock();loadEngine().catch(()=>{});if(!MINE.length)$('#q').focus()}
async function list(){const run=++qrun,raw=$('#q').value.trim(),n=$('#qn');
  if(raw.length<2){tiles([...chosen.values(),...MINE.filter(c=>!chosen.has(c.id)).slice(0,90)]);n.textContent=MINE.length?'Your collection is ready. Tap the ones you have in front of you, or just open the camera.':'Search for a card you have in front of you.';return}
  const num=raw.match(/(\w*\d\w*)(?:\s*\/\s*\w+)?\s*$/),name=(num?raw.slice(0,num.index):raw).trim(),lo=name.toLowerCase(),nn=num?num[1].replace(/^0+(?=\d)/,'').toLowerCase():'';
  const mine=MINE.filter(c=>c.name.toLowerCase().includes(lo)&&(!nn||String(c.number).toLowerCase().replace(/^0+(?=\d)/,'').startsWith(nn)));n.textContent='Looking…';
  const L=name?await get(`${TDX}cards?name=${encodeURIComponent('like:'+name)}`):null;if(run!==qrun)return;if(!L&&!mine.length){n.textContent=name?'The card library isn\'t answering. Try again in a moment.':'Start with the Pokémon\'s name.';tiles([]);return}
  const ok=(L||[]).filter(c=>c.image&&!/\/tcgp\//.test(c.image)&&(!nn||String(c.localId).replace(/^0+(?=\d)/,'').toLowerCase()===nn)).reverse().slice(0,120).map(c=>({id:c.id,name:c.name,number:c.localId,small:c.image+'/low.webp',look:1}));
  tiles([...mine,...ok]);n.textContent=mine.length+ok.length?'Tap the exact card, with the same picture.':'No card like that. Check the spelling, or leave the number out.'}
$('#q').addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(list,320)});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
$('#grid').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const c=shown[+b.dataset.i];if(chosen.has(c.id)){chosen.delete(c.id);b.setAttribute('aria-pressed',false);dock();return}
  if(chosen.size>=MAX){$('#qn').textContent=`That's the most it can look for at once: ${MAX}.`;return}
  b.setAttribute('aria-pressed',true);chosen.set(c.id,c);dock();if(c.look){const d=await tdx(c.id);if(d&&chosen.has(c.id))chosen.set(c.id,d);else if(!d){chosen.delete(c.id);b.setAttribute('aria-pressed',false);$('#qn').textContent='That card didn\'t load. Try it again.';dock()}}});
$('#go').addEventListener('click',openPick);$('#pickX').addEventListener('click',()=>{$('#pick').hidden=true;if(!hero)heroOn(LOOKS[look][1])});

/* ---------- the camera ---------- */
let _eng=null;
function loadEngine(){return _eng=_eng||new Promise((ok,no)=>{const s=document.createElement('script');s.src=ENGINE;s.async=true;s.crossOrigin='anonymous';s.dataset.preloadChunks='slam';s.onerror=()=>{_eng=null;no(new Error('engine'))};
  const r=()=>ok(window.XR8);window.XR8?r():addEventListener('xrloaded',r,{once:true});document.head.append(s)})}
// one card → what the engine looks for: the middle 3:4 of its picture, grey, 480 × 640
async function target(c){const im=await picture(c.img),w=im.naturalWidth,h=im.naturalHeight,ch=Math.min(h,Math.round(w*4/3)),top=Math.round((h-ch)/2),cv=document.createElement('canvas');cv.width=480;cv.height=640;const g=cv.getContext('2d',{willReadFrequently:true});g.fillStyle='#888';g.fillRect(0,0,480,640);g.drawImage(im,0,top,w,ch,0,0,480,640);
  const d=g.getImageData(0,0,480,640),p=d.data;for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=p[i]*.299+p[i+1]*.587+p[i+2]*.114;g.putImageData(d,0,0);
  return {name:c.id,type:'PLANAR',imagePath:cv.toDataURL('image/jpeg',.9),metadata:null,properties:{left:0,top,width:w,height:ch,originalWidth:w,originalHeight:h,isRotated:false}}}
const say=s=>{$('#msg').innerHTML=s?`<span>${esc(s)}</span>`:''};
let A=null;
async function openAR(){const L=[...chosen.values(),...(chosen.size?[]:MINE)].filter(c=>c.img).slice(0,MAX);if(!L.length)return;const b=$('#cam');b.disabled=true;b.textContent='Getting ready…';
  // iPhone only gives out the motion sensors when asked during a tap, so this comes first
  let motion=true;try{const D=window.DeviceMotionEvent;if(D?.requestPermission)motion=await D.requestPermission()==='granted'}catch(e){motion=false}
  let XR8,f,tg;try{[XR8,f,tg]=await Promise.all([loadEngine(),files(),(async()=>{const o=[];for(let i=0;i<L.length;i+=6)o.push(...await Promise.all(L.slice(i,i+6).map(c=>target(c).catch(()=>null))));return o.filter(Boolean)})()]);await XR8.loadChunk?.('slam')}
  catch(e){$('#qn').textContent='It couldn\'t load everything it needs. Check the internet connection, then try again.';dock();return}
  if(!tg.length){$('#qn').textContent='Those card pictures didn\'t load. Try another card.';dock();return}
  const world=Q.has('world')||motion&&!Q.has('noworld')&&/iPhone|iPad|Android|Macintosh.*Mobile/.test(navigator.userAgent+(navigator.maxTouchPoints>1?'Macintosh Mobile':''));
  hero?.off();$('#pick').hidden=true;$('#home').hidden=true;$('#ar').hidden=false;const byId=new Map(L.map(c=>[c.id,c]));A=begin(XR8,f,tg,byId,world);dock()}
$('#cam').addEventListener('click',openAR);

function begin(XR8,f,tg,byId,world){
  const cv=document.createElement('canvas');$('#view').replaceChildren(cv);let q=1;const size=()=>{const r=Math.min(devicePixelRatio,2)*q;cv.width=Math.round(innerWidth*r);cv.height=Math.round(innerHeight*r)};size();
  let S,gl,sc,cam,cur=null,seenAt=0,first=true,tp=new T.Vector3(),tq=new T.Quaternion(),NN=new T.Vector3(),MM=new T.Vector3(),VV=new T.Vector3(),QQ=new T.Quaternion(),ts=1,wait=null,shot=null,last=0,start=performance.now(),slow=0,nF=0,sum=0,fps=0,loaded=false,alive=true,err=0;
  say('Getting the camera ready…');addEventListener('resize',size);
  const nameOf=()=>byId.size===1?[...byId.values()][0].name:'one of your cards';
  const pose=d=>{tp.set(d.position.x,d.position.y,d.position.z);tq.set(d.rotation.x,d.rotation.y,d.rotation.z,d.rotation.w);ts=d.scale*.75;
    // a flat picture seen small has two possible tilts, mirrored about the line of sight, and the wrong one can win (seen in testing: the stand
    // hung upside down). With the motion sensors we know which way is up, so if the other tilt is the one lying level, use that
    if(world){NN.set(0,0,1).applyQuaternion(tq);VV.copy(cam.position).sub(tp).normalize();MM.copy(VV).multiplyScalar(2*NN.dot(VV)).sub(NN);if(MM.y>.93&&MM.y>NN.y+.08)tq.premultiply(QQ.setFromUnitVectors(NN,MM))}}; // scale = the height of the 3:4 crop, so the card's width is three quarters of it
  const snapTo=()=>{const a=S.anchor;a.position.copy(tp);a.quaternion.copy(tq);a.scale.setScalar(ts);a.updateMatrixWorld(true)};
  // lying flat (a stand grows out of it), or held up / in a binder (it floats out)? The engine's "up" is real up when it has the motion sensors
  const modeNow=()=>{snapTo();const n=new T.Vector3(0,0,1).applyQuaternion(tq),v=cam.position.clone().sub(tp).normalize(),up=world?n.y>.72:n.dot(v)<.9;
    const l=S.anchor.worldToLocal(cam.position.clone()),dn=new T.Vector3(0,-1,0).applyQuaternion(cam.quaternion).applyQuaternion(tq.clone().invert()),h=l.length()||1;S.setMode(up,Math.atan2(l.x/h+dn.x*.4,-(l.y/h+dn.y*.4)))};
  async function found(d){if(DBG)(window.__log=window.__log||[]).push(d);pose(d);seenAt=performance.now();if(cur===d.name||wait===d.name)return;wait=d.name;const c=byId.get(d.name),im=await picture(c.img).catch(()=>null);
    if(c.g==null&&!c.asked){c.asked=1}if(!alive||wait!==d.name||!im)return;const go=()=>{if(!alive||wait!==c.id)return;if(!S.done){requestAnimationFrame(go);return}wait=null;cur=c.id;S.setCard(c,im);modeNow();S.start();if(RM)S.t=2.6;say('');navigator.vibrate?.(30)};if(!S.done)S.leave();go()}
  const mod={name:'alive',
    onStart:({canvas,GLctx,canvasWidth,canvasHeight})=>{gl=new T.WebGLRenderer({canvas,context:GLctx,alpha:false,antialias:true});gl.autoClear=false;gl.setPixelRatio(1);gl.setSize(canvasWidth,canvasHeight,false);sc=new T.Scene();cam=new T.PerspectiveCamera(60,canvasWidth/canvasHeight,.01,1000);cam.position.set(0,2,0);S=new Stage(gl,sc,cam,f);gl.resetState();
      XR8.XrController.updateCameraProjectionMatrix({origin:cam.position,facing:cam.quaternion});window.__ar={S,cam,gl,get cur(){return cur},get fps(){return fps}}},
    onCanvasSizeChange:({canvasWidth,canvasHeight})=>gl?.setSize(canvasWidth,canvasHeight,false),
    onUpdate:({processCpuResult})=>{const r=processCpuResult.reality;if(!r||!cam)return;const {rotation:o,position:p,intrinsics:m}=r;if(m){for(let i=0;i<16;i++)cam.projectionMatrix.elements[i]=m[i];cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}if(o)cam.quaternion.set(o.x,o.y,o.z,o.w);if(p)cam.position.set(p.x,p.y,p.z);cam.updateMatrixWorld(true);
      const n=performance.now(),dt=Math.min(.05,(n-last)/1000||0);last=n;if(S.t>=0){const a=S.anchor,e=a.position.distanceTo(tp)/ts+a.quaternion.angleTo(tq);
        // tiny wobbles are ironed out, real moves are followed at once
        const k=1-Math.exp(-dt*(4+Math.min(26,e*110)));a.position.lerp(tp,k);a.quaternion.slerp(tq,k);a.scale.setScalar(a.scale.x+(ts-a.scale.x)*k);a.updateMatrixWorld(true);
        if(cur&&n-seenAt>900&&!(world&&S.up)){S.leave();cur=null;say(`Point at ${nameOf()}`)}}
      S.tick(dt);nF++;sum+=dt;if(sum>=1){fps=Math.round(nF/sum);nF=sum=0;
        if(!Q.has('hq')&&n-start>5000&&fps<26&&q>.55&&++slow>=3){q*=.78;slow=0;size()} // a phone that is struggling draws fewer dots
        if(DBG){$('#dbg').hidden=false;$('#dbg').textContent=`${fps} fps  ${cv.width}×${cv.height}\n${world?'world':'card only'} ${r.trackingStatus||''} ${r.trackingReason||''}\n${cur||'-'}  up ${S.up}  size ${ts.toFixed(3)}\ncalls ${gl.info.render.calls} tris ${gl.info.render.triangles}`}}
      if(!cur&&!wait&&loaded&&n-Math.max(start,seenAt)>90000)close()}, // nothing to look at for a minute and a half: rest the battery
    onRender:()=>{if(!gl)return;gl.resetState();gl.clearDepth();gl.render(sc,cam);gl.resetState();if(shot){const s=shot;shot=null;cv.toBlob(s,'image/jpeg',.92)}},
    onCameraStatusChange:({status})=>{if(status==='failed'){say('');close();$('#pick').hidden=false;$('#qn').textContent='The camera is switched off for this page. Allow it in Safari: tap the button by the address, then Website Settings, Camera, Allow.'}},
    onException:e=>{console.error('xr',e);if(!err++)say('Something went wrong with the camera. Close this and try again.')},
    listeners:[{event:'reality.imagescanning',process:()=>{loaded=true;if(!cur)say(`Point at ${nameOf()}`)}},{event:'reality.imagefound',process:({detail})=>found(detail)},{event:'reality.imageupdated',process:({detail})=>{if(DBG)(window.__log=window.__log||[]).push(detail);if(detail.name===cur){pose(detail);seenAt=performance.now()}else if(!cur||performance.now()-seenAt>400)found(detail)}}]};
  XR8.XrController.configure({disableWorldTracking:!world,imageTargetData:tg});
  XR8.addCameraPipelineModules([XR8.GlTextureRenderer.pipelineModule(),XR8.XrController.pipelineModule(),mod]);
  XR8.run({canvas:cv,allowedDevices:XR8.XrConfig.device().ANY,cameraConfig:{direction:XR8.XrConfig.camera().BACK},glContextConfig:{alpha:false,antialias:true}});
  cv.style.touchAction='none';cv.addEventListener('pointerdown',()=>S?.tap());
  function close(){if(!alive)return;alive=false;removeEventListener('resize',size);try{XR8.stop();XR8.clearCameraPipelineModules()}catch(e){}gl?.dispose();cv.remove();$('#ar').hidden=true;$('#home').hidden=false;A=null;heroOn(LOOKS[look][1])}
  return {close,again(){if(cur&&S.t>0){S.leave();const c=cur;const w=()=>{if(cur!==c||!alive)return;if(S.done){modeNow();S.start()}else requestAnimationFrame(w)};w()}},photo:()=>new Promise(r=>shot=r)}}
$('#arX').addEventListener('click',()=>A?.close());$('#again').addEventListener('click',()=>A?.again());$('#other').addEventListener('click',()=>{A?.close();openPick()});
$('#snap').addEventListener('click',async()=>{const b=await A?.photo();if(!b)return;const f=new File([b],'card-comes-alive.jpg',{type:'image/jpeg'});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}}else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}});

heroOn(LOOKS[0][1]).catch(()=>{});loadMine().then(()=>{if(!$('#pick').hidden){list();dock()}});
