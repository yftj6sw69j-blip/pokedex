'use strict';
/* tablet.js: fits the phone design to a Fire or Android tablet. Loads in the page head, before anything is drawn.
   Upright, the page is laid out as wide as the app itself and the browser enlarges it to fill the screen, so there are no
   empty sides and everything is easy to tap. Sideways on a short screen it is drawn a little smaller so more fits.
   It only changes the viewport tag, so taps, swipes and drags still line up. Phones, iPads and computers are left alone. */
(function(){const m=document.querySelector('meta[name=viewport]');if(!m||!/Android|Silk/.test(navigator.userAgent)||Math.min(screen.width,screen.height)<560)return;
  document.documentElement.classList.add('tablet');
  const APP_W=460,LOW=640; // the app's own width, and the least height a page needs sideways
  let was='';function fit(){const side=screen.width>screen.height,shape=innerWidth?innerHeight/innerWidth:0; // shape stays the same however the page is scaled
    const w=!side?APP_W:Math.min(Math.round(screen.width*1.3),Math.max(screen.width,shape>0&&shape<1?Math.round(LOW/shape):0));
    const c=`width=${w},user-scalable=no,viewport-fit=cover`;if(c!==was)m.content=was=c}
  fit();let t=0;const turned=()=>{clearTimeout(t);t=setTimeout(fit,120)};
  addEventListener('orientationchange',turned);try{screen.orientation.addEventListener('change',turned)}catch(e){}})();
