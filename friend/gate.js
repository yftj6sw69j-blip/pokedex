'use strict';
/* A friend's front door. The address is friend/#<code>, with a different code for each friend.
   1. Ask Supabase whether that code is switched on. It answers yes or no and notes that the link was opened. Nothing else is sent.
   2. Yes: load the normal app page into this one. There is no second copy of index.html to keep up to date.
   Each code has its own save ("fr:<code>:" keys), so a friend starts empty and can't mix with the main app, /kid/ or
   another friend's link on the same device. Family sync is off (syncOn in sync.js).
   What this can't do: the app's files are public, so somebody technical could still find the main address.
   They would get an empty Pokédex there. No collection is stored in those files.
   The code sits after the # so it is never sent to the web host. An iPhone gives a home screen app its own empty storage,
   so there the saved address has to carry the code: that is why iPhones get no manifest (its start_url would drop it). */
(()=>{const URL_='https://ypjsenxoegsfiadquwle.supabase.co',KEY='sb_publishable_Sov6Yp2802dT1qNLrIeH5w_64uAL-tU'; // publishable key: made to be public
const box=document.getElementById('fr'),LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const find=s=>(/(?:^|#)([0-9a-f]{16})\/?$/.exec((s||'').trim())||[])[1]||'';
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const home=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
if(!ios){const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.append(l)}
let code=find(location.hash)||find(LS.get('friend.code'));
// true = on, false = off or unknown, null = couldn't ask
async function ask(c){const stop=new AbortController(),t=setTimeout(()=>stop.abort(),10000);
  try{const r=await fetch(URL_+'/rest/v1/rpc/friend_open',{method:'POST',signal:stop.signal,headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify({p_code:c})});
    if(!r.ok)return null;const v=await r.json();return typeof v==='boolean'?v:null}catch(e){return null}finally{clearTimeout(t)}}
function show(html){box.className='fr';box.innerHTML='<div class="fr-lens" aria-hidden="true"></div>'+html}
function askForLink(){show(`<h1>Open this with your own link</h1><p>Tap the link you were sent, or paste it here.</p>
  <form><input aria-label="Your link" placeholder="Paste your link" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="main">Open</button></form><p class="msg" role="status"></p>`);
  box.querySelector('form').onsubmit=e=>{e.preventDefault();const c=find(box.querySelector('input').value);if(!c){box.querySelector('.msg').textContent='That doesn\'t look like the whole link. Copy it again and paste it here.';return}
    code=c;history.replaceState(null,'','#'+c);begin()}}
function off(){show(`<h1>This link is switched off</h1><p>Ask the person who sent it to you. Any cards you added are still saved on this device, and they come back if the link is switched on again.</p><button class="wide" id="again">Try again</button>`);
  box.querySelector('#again').onclick=begin}
function offline(){show(`<h1>Can't check your link</h1><p>The first time, this needs the internet. Check you're connected, then try again.</p><button class="main wide" id="again">Try again</button>`);
  box.querySelector('#again').onclick=begin}
// iPhone: cards added in Safari don't move to the home screen app, so offer the home screen before the first card
function homeFirst(){show(`<h1>Put your Pokédex on your home screen first</h1><p>Then your cards are saved in the right place from the start.</p>
  <ol><li><span>Tap <b>Share</b>, the square with an arrow. If you can't see it, open this link in <b>Safari</b>.</span></li><li><span>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</span></li><li><span>Close this page and open <b>My Pokédex</b> from your home screen.</span></li></ol>
  <button class="wide" id="here">Use it in this browser instead</button><p class="note" style="margin-top:14px">If you use it here, cards you add stay in this browser.</p>`);
  box.querySelector('#here').onclick=()=>{LS.set('friend.here.'+code,'1');run()}}
function wait(){box.className='fr fr-wait';box.innerHTML='<div class="fr-lens" aria-hidden="true"></div><h1>Opening your Pokédex</h1>'}
async function begin(){if(!code){askForLink();return}wait();
  if(LS.get('friend.ok.'+code)==='1'){ // opened before: start now, even offline, and check while it loads
    go();return}
  const a=await ask(code);if(a===null)return offline();if(!a)return off();last=Date.now();LS.set('friend.ok.'+code,'1');go()}
function go(){LS.set('friend.code',code);if(ios&&!home&&LS.get('friend.here.'+code)!=='1')homeFirst();else run()}
let last=0;
async function recheck(){if(Date.now()-last<3600000)return;last=Date.now();const a=await ask(code); // on opening, then at most once an hour
  if(a===null){last=0;return}if(a===false){LS.set('friend.ok.'+code,'0');location.reload()}}
async function run(){wait();let html='';try{const r=await fetch('../index.html');if(r.ok)html=await r.text()}catch(e){}
  if(!html.includes('id="app"'))return offline();
  window.FRIEND={save:'fr:'+code+':',recheck};
  const P=window.FRIEND.save,S=Storage.prototype,g=S.getItem,s=S.setItem,d=S.removeItem,f=k=>{k=String(k);return k.indexOf('pokedex')===0?P+k:k};
  S.getItem=function(k){return g.call(this,f(k))};S.setItem=function(k,v){return s.call(this,f(k),v)};S.removeItem=function(k){return d.call(this,f(k))};
  // document.open() drops listeners, so the hourly check is set up by the page it writes
  html=html.replace(/<link rel="manifest"[^>]*>/,ios?'':'<link rel="manifest" href="friend/manifest.webmanifest">')
    .replace('content="Pokédex">','content="My Pokédex">')
    .replace(/<head>/,'<head><base href="../"><meta name="robots" content="noindex,nofollow"><script>FRIEND.recheck();document.addEventListener("visibilitychange",()=>{if(!document.hidden)FRIEND.recheck()})</'+'script>');
  document.open();document.write(html);document.close()}
addEventListener('hashchange',()=>{const c=find(location.hash);if(c&&c!==code)location.reload()});
begin()})();
