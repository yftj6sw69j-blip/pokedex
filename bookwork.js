/* bookwork.js: runs beside the app, not in it. Fetches a card picture, shrinks it to one binder pocket and hands it back,
   so opening pictures never holds up a page that is turning. binder4.js falls back to doing it itself if this can't. */
onmessage=async e=>{const {id,src,k,W,H}=e.data;try{const r=await fetch(src);if(!r.ok)throw 0;const im=await createImageBitmap(await r.blob()),c=new OffscreenCanvas(W,H),x=c.getContext('2d');x.imageSmoothingQuality='high';pgFit(x,im,im.width,im.height,k,W,H);im.close();
  const b=c.transferToImageBitmap();postMessage({id,b},[b])}catch(x){postMessage({id})}};
// k: c = card picture fills the pocket, a = artwork, m = missing (only its shape, in white)
function pgFit(x,im,iw,ih,k,W,H){if(k==='c'){const s=Math.max(W/iw,H/ih);x.drawImage(im,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);return}
  const w=W*.92,h=w*ih/iw;x.drawImage(im,(W-w)/2,H*.42-h/2,w,h);if(k==='m'){x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,W,H)}}
