'use strict';
/* Matt's link maker, at links/#k=<private key>. The page is public but does nothing without the key.
   The key is never in this repository: links/setup.sql makes it, and Supabase keeps only a hash of it. */
(()=>{const URL_='https://ypjsenxoegsfiadquwle.supabase.co',KEY='sb_publishable_Sov6Yp2802dT1qNLrIeH5w_64uAL-tU'; // publishable key: made to be public
const box=document.getElementById('lk'),$=s=>box.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const find=s=>(/(?:^|#k=)([0-9a-f]{32})$/.exec((s||'').trim())||[])[1]||'';
let key=find(location.hash),rows=[],fresh='',sure='';try{key=key||find(localStorage.getItem('links.key'))}catch(e){}
const linkOf=c=>new URL('../friend/#'+c,location.href).href;
async function rpc(fn,body){const r=await fetch(`${URL_}/rest/v1/rpc/${fn}`,{method:'POST',headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify({p_key:key,...body})});
  const t=await r.text();if(!r.ok)throw new Error(t.includes('wrong key')?'key':'net');return t?JSON.parse(t):null}
const say=t=>{const m=$('.msg');if(m)m.textContent=t};
function locked(t){box.innerHTML=`<div class="fr-lens" aria-hidden="true"></div><h1>This page is private</h1><p>Open it with your full private address, or paste that here.</p>
  <form><input aria-label="Private address" placeholder="Paste your private address" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="main">Open</button></form><p class="msg" role="status">${t||''}</p>`;
  $('form').onsubmit=e=>{e.preventDefault();const k=find($('input').value);if(!k){say('That isn\'t the full address.');return}key=k;history.replaceState(null,'','#k='+k);load()}}
function page(){box.innerHTML=`<h1>Friend links</h1><p>One link for each friend. Each one opens its own empty Pokédex.</p>
  <form><input id="nm" maxlength="20" aria-label="First name or nickname" placeholder="First name or nickname" autocomplete="off"><button class="main">Make link</button></form>
  <p class="msg" role="status"></p><ul class="rows"></ul>
  <p class="note">Anyone holding a friend's link can use it, so ask them not to pass it on. Switching a link off stops it the next time that app checks, which needs the internet. Their cards stay on their own device.</p>
  <p class="note">Keep this page's address to yourself: it controls every link.</p>`;
  $('form').onsubmit=async e=>{e.preventDefault();const n=$('#nm').value.trim(),b=$('form button');if(!n){say('Type a first name or nickname.');return}
    b.disabled=true;try{fresh=await rpc('friend_new',{p_name:n});rows=[{code:fresh,name:n,live:true,opened:false},...rows];$('#nm').value='';$('#nm').blur();draw();say(`${n}'s link is ready. Tap Send link.`)}catch(x){fail(x)}b.disabled=false};
  draw()}
function draw(){const u=$('.rows');if(!u)return;u.innerHTML=rows.map(r=>`<li class="row ${r.live?(r.opened?'open':''):'off'} ${r.code===fresh?'new':''}" data-c="${esc(r.code)}">
   <div class="r1"><div><b>${esc(r.name)}</b><small>${r.live?(r.opened?'Opened':'Not opened yet'):'Switched off'}</small></div><button class="sw" role="switch" aria-checked="${!!r.live}" aria-label="${esc(r.name)}'s link"></button></div>
   <div class="r2"><button class="send" ${r.live?'':'disabled'}>Send link</button><button class="copy" ${r.live?'':'disabled'}>Copy</button><button class="del">${sure===r.code?'Tap to delete':'Delete'}</button></div></li>`).join('')||'<li><p>No links yet. Type a name above to make the first one.</p></li>';fresh=''}
function fail(x){if(x.message==='key'){try{localStorage.removeItem('links.key')}catch(e){}locked('That address doesn\'t work any more.')}else say('That didn\'t work. Check the internet and try again.')}
async function copy(r){try{await navigator.clipboard.writeText(linkOf(r.code));say(`${r.name}'s link is copied.`)}catch(e){say(linkOf(r.code))}}
box.addEventListener('click',async e=>{const li=e.target.closest('.row'),b=e.target.closest('button');if(!li||!b)return;const r=rows.find(x=>x.code===li.dataset.c);if(!r)return;
  if(b.matches('.copy'))return copy(r);
  if(b.matches('.send')){if(!navigator.share)return copy(r);
    try{await navigator.share({text:`Here's ${r.name}'s own link to the card collecting app. It's just for ${r.name}, so please don't pass it on. On an iPhone, open it in Safari.\n${linkOf(r.code)}`})}catch(x){if(x.name!=='AbortError')copy(r)}return}
  if(b.matches('.del')&&sure!==r.code){sure=r.code;draw();say(`Delete ${r.name}? The link stops for good. To stop it for now, use the switch.`);return}
  const act=b.matches('.del')?'delete':r.live?'off':'on';b.disabled=true;
  try{await rpc('friend_set',{p_code:r.code,p_do:act});sure='';if(act==='delete')rows=rows.filter(x=>x!==r);else r.live=act==='on';
    if(act==='delete')draw();else{b.setAttribute('aria-checked',r.live);setTimeout(draw,340)} // let the switch finish its slide
    say(act==='delete'?`${r.name}'s link is deleted.`:`${r.name}'s link is ${act}.`)}catch(x){fail(x)}b.disabled=false});
async function load(){if(!key){locked();return}if(!$('.rows'))box.innerHTML='<h1>Friend links</h1><p>Getting your links…</p>';
  try{rows=await rpc('friend_list');try{localStorage.setItem('links.key',key)}catch(e){}if(!$('.rows'))page();else draw()}
  catch(x){if(x.message==='key')fail(x);else if(!$('.rows')){box.innerHTML='<h1>Friend links</h1><p>Can\'t get your links. Check the internet and try again.</p><button class="main wide">Try again</button>';$('button').onclick=load}}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&key&&!sure)load()});
load()})();
