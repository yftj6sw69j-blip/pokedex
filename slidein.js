/* slidein.js: pictures slide down into their tile each time the tile comes on screen, on the way down or back up.
   siWatch(box, tiles) is all a page needs: it marks every matching tile, slides its pictures in once a third of the
   tile is showing, and quietly puts them back once the tile has fully left the screen.
   The movement is in slidein.css (class si on the tile, si-on when its pictures are in).
   Battery: one transform-only move per tile, no loops, nothing runs while the page is still. */
const SI=RM||!('IntersectionObserver' in window)?null:new IntersectionObserver(es=>es.forEach(({target:t,isIntersecting:on,intersectionRatio:r})=>{
  if(!t.isConnected){SI.unobserve(t);return}if(!on)t.classList.remove('si-on');else if(r>=.33)t.classList.add('si-on')}),{threshold:[0,.33]});
function siWatch(box,sel){if(!SI||!box)return;box.querySelectorAll(sel).forEach(t=>{if(t.classList.contains('si'))return;t.classList.add('si');SI.observe(t)})}
if(typeof renderAlbums==='function'){const _raSi=renderAlbums;renderAlbums=function(A){_raSi(A);siWatch($('#abBody'),'.bk,.rg,.ob,.dc')};siWatch($('#abBody'),'.bk,.rg,.ob,.dc')}
