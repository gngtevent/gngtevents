/* GNGT: independent portfolio media controller. */
(function(){
  "use strict";
  var motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  var mobile=window.matchMedia("(max-width:780px)"),touch=window.matchMedia("(pointer: coarse)");
  function isMobile(){return mobile.matches||touch.matches}
  function enabled(){return isMobile()||!motion.matches}
  function isVisible(node){
    var r=node.getBoundingClientRect(),vh=window.innerHeight||document.documentElement.clientHeight;
    return r.bottom>0&&r.top<vh&&r.height>0;
  }
  var photos=Array.prototype.slice.call(document.querySelectorAll(".finale-photo"));
  var gallery=document.querySelector(".finale-gallery"),photoIndex=0,photoTimer=0;
  function ready(p){return p&&p.complete&&p.naturalWidth>0}
  function showPhoto(i){
    if(!ready(photos[i]))return;
    photos.forEach(function(p,n){
      if(n===i){p.classList.add("is-active");p.removeAttribute("aria-hidden")}
      else{p.classList.remove("is-active");p.setAttribute("aria-hidden","true")}
    });
    photoIndex=i;
  }
  function recoverPhoto(){
    if(!ready(photos[photoIndex]))for(var i=0;i<photos.length;i++)if(ready(photos[i])){showPhoto(i);break}
  }
  function rotate(){
    if(document.hidden||!enabled()||!gallery||(!isMobile()&&!isVisible(gallery)))return;
    for(var n=1;n<photos.length;n++){var next=(photoIndex+n)%photos.length;if(ready(photos[next])){showPhoto(next);break}}
  }
  photos.forEach(function(p){p.addEventListener("load",recoverPhoto);p.addEventListener("error",recoverPhoto)});
  recoverPhoto();if(photos.length>1)photoTimer=setInterval(rotate,5500);

  var film=document.querySelector(".scroll-film");
  if(!film)return;
  var windowEl=film.parentElement, pending=false,lastAttempt=0, failed=false, fallbackTimer=0,lastTime=0;
  film.muted=true;film.defaultMuted=true;film.playsInline=true;
  film.setAttribute("playsinline","");film.setAttribute("webkit-playsinline","");
  function setFallback(on){
    if(on)windowEl.classList.add("film-unavailable");else windowEl.classList.remove("film-unavailable");
  }
  function clearFallbackTimer(){clearTimeout(fallbackTimer);fallbackTimer=0}
  function startFallbackTimer(){
    if(fallbackTimer)return;
    fallbackTimer=setTimeout(function(){fallbackTimer=0;if(isVisible(film)&&enabled()&&(film.paused||film.currentTime===lastTime))setFallback(true)},3000);
  }
  function attempt(force){
    if(document.hidden||!enabled()){film.pause();clearFallbackTimer();setFallback(false);return}
    if(!isVisible(film)){clearFallbackTimer();if(!isMobile())film.pause();return}
    if(failed){setFallback(true);return}
    if(!film.paused){if(film.currentTime!==lastTime){clearFallbackTimer();setFallback(false)}lastTime=film.currentTime;startFallbackTimer();return}
    if(!force&&(pending||Date.now()-lastAttempt<1500))return;
    film.muted=true;film.setAttribute("autoplay","");lastAttempt=Date.now();pending=true;
    startFallbackTimer();
    try{
      var request=film.play();
      if(request&&typeof request.then==="function")request.then(function(){pending=false},function(){pending=false;if(isVisible(film))setFallback(true)});
      else pending=false;
    }catch(e){pending=false;setFallback(true)}
  }
  film.addEventListener("playing",function(){pending=false;clearFallbackTimer();setFallback(false)});
  film.addEventListener("timeupdate",function(){if(film.currentTime!==lastTime){lastTime=film.currentTime;clearFallbackTimer();setFallback(false)}});
  film.addEventListener("error",function(){failed=true;pending=false;setFallback(true)});
  film.addEventListener("canplay",function(){attempt(false)});
  // Safari may require a real touch before allowing muted playback in Low Power Mode.
  function gesture(){attempt(true)}
  ["touchend","pointerup","click","keydown"].forEach(function(name){document.addEventListener(name,gesture,{passive:true})});
  var queued=false;
  function check(){queued=false;attempt(false)}
  function schedule(){if(!queued){queued=true;requestAnimationFrame(check)}}
  ["scroll","resize","orientationchange","pageshow","load"].forEach(function(name){window.addEventListener(name,schedule,{passive:true})});
  function changed(){pending=false;lastAttempt=0;attempt(true)}
  document.addEventListener("visibilitychange",changed);
  [motion,mobile,touch].forEach(function(q){if(typeof q.addEventListener==="function")q.addEventListener("change",changed);else if(typeof q.addListener==="function")q.addListener(changed)});
  window.addEventListener("online",function(){if(failed){failed=false;film.load()}changed()});
  // Timed check also covers browser address-bar resize, load races and stalled autoplay.
  setInterval(function(){attempt(false)},1250);
  attempt(false);
})();
(() => {
  "use strict";
  const $ = (s,root=document) => root.querySelector(s);
  const $$ = (s,root=document) => Array.from(root.querySelectorAll(s));
  const onMediaChange=(query,fn)=>{if(typeof query.addEventListener==="function")query.addEventListener("change",fn);else if(typeof query.addListener==="function")query.addListener(fn)};
  const replaceContent=(parent,node)=>{while(parent.firstChild)parent.removeChild(parent.firstChild);parent.appendChild(node)};
  const viewportChecks=[];
  let viewportFrame=0;
  function checkViewport(){viewportFrame=0;viewportChecks.forEach(fn=>fn())}
  function scheduleViewport(){if(!viewportFrame)viewportFrame=requestAnimationFrame(checkViewport)}
  function watchViewport(fn){viewportChecks.push(fn);fn()}
  ["scroll","resize","orientationchange","pageshow","load"].forEach(event=>window.addEventListener(event,scheduleViewport,{passive:true}));
  document.addEventListener("visibilitychange",scheduleViewport);
  function visibleRatio(node){const r=node.getBoundingClientRect();return r.height?Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(0,r.top))/r.height:0}
  const header=$(".site-header"), brand=$(".brand"), dockLogo=$(".brand img"), heroLogo=$(".hero-mark"), nav=$("#site-nav"), toggle=$(".nav-toggle"), progress=$(".scroll-progress");
  const motion=matchMedia("(prefers-reduced-motion: reduce)"), mobile=matchMedia("(max-width:780px)");
  const touch=matchMedia("(pointer: coarse)");
  const rotating=()=>mobile.matches||touch.matches||!motion.matches;
  let geometry, frame=0, navOpen=false;
  const cinema=$(".cinema"), stage=$(".cinema-stage"), projects=$$(".project"), chapters=$$("[data-chapter]"), chapterNav=$(".chapter-nav");
  let currentChapter=-1;
  const arrows=$$(".chapter-arrow",cinema);
  let chapterTimer=0, cinemaVisible=false;
  function showChapter(index){
    if(!projects.length)return;
    currentChapter=(index+projects.length)%projects.length;
    projects.forEach((p,i)=>{
      p.classList.toggle("is-current",i===currentChapter);
      p.setAttribute("aria-hidden",String(i!==currentChapter));
    });
    chapters.forEach((b,i)=>{
      if(i===currentChapter)b.setAttribute("aria-current","true");
      else b.removeAttribute("aria-current");
    });
  }
  function restartChapterTimer(){
    clearInterval(chapterTimer);
    if((cinemaVisible||mobile.matches||touch.matches)&&!document.hidden&&rotating()&&projects.length>1){
      chapterTimer=setInterval(()=>showChapter(currentChapter+1),3000);
    }
  }
  if(cinema&&projects.length){
    document.documentElement.classList.add("carousel-ready");
    chapterNav.hidden=false;
    arrows.forEach(arrow=>arrow.hidden=false);
    showChapter(0);
    chapters.forEach((b,i)=>b.addEventListener("click",()=>{showChapter(i);restartChapterTimer()}));
    arrows.forEach(b=>b.addEventListener("click",()=>{
      showChapter(currentChapter+(b.classList.contains("chapter-prev")?-1:1));restartChapterTimer();
    }));
    watchViewport(()=>{const visible=visibleRatio(stage)>0;if(visible!==cinemaVisible){cinemaVisible=visible;if(!mobile.matches&&!touch.matches)restartChapterTimer()}});
    document.addEventListener("visibilitychange",restartChapterTimer);
    onMediaChange(motion,restartChapterTimer);
    onMediaChange(mobile,restartChapterTimer);onMediaChange(touch,restartChapterTimer);
    restartChapterTimer();
  }
  function measureBrand(){
    const from=heroLogo.getBoundingClientRect(), to=brand.getBoundingClientRect();
    if(!from.width||!to.width)return;
    geometry={x:from.left-to.left,y:from.top+scrollY-to.top,scale:to.width/from.width,distance:mobile.matches?150:235};
    dockLogo.style.setProperty("--hero-logo-width",from.width+"px");
    document.documentElement.classList.add("logo-motion");
    render();
  }
  function render(){
    frame=0;
    const y=Math.max(0,scrollY);
    header.classList.toggle("is-scrolled",y>12);
    if(geometry){
      const g=geometry;
      let p=navOpen?1:Math.min(1,y/g.distance);
      if(motion.matches)p=p>.5?1:0;
      const eased=p*p*(3-2*p), rest=1-eased;
      dockLogo.style.transform=`translate3d(${g.x*rest}px,${(g.y-Math.min(y,g.distance)*.28)*rest}px,0) scale(${g.scale+(1-g.scale)*rest})`;
    }
    progress.style.transform=`scaleX(${Math.min(1,y/Math.max(1,document.documentElement.scrollHeight-innerHeight))})`;
    let active=null;
    for(const section of sections) if(section.getBoundingClientRect().top<innerHeight*.4) active=section.id;
    for(const link of navLinks){if(link.hash==="#"+active)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current");}
    if(!motion.matches&&!mobile.matches){
      for(const image of parallaxImages){
        const r=image.parentElement.getBoundingClientRect();
        if(r.bottom<0||r.top>innerHeight)continue;
        const delta=Math.max(-13,Math.min(13,(innerHeight/2-r.top-r.height/2)*.025));
        image.style.setProperty("--parallax",delta.toFixed(1)+"px");
      }
    }else for(const image of parallaxImages)image.style.removeProperty("--parallax");
  }
  const sections=$$("main section[id]"),navLinks=$$("a[href^='#']",nav),parallaxImages=$$("[data-parallax]");
  function schedule(){if(!frame)frame=requestAnimationFrame(render)}
  function setNav(open){
    navOpen=open;nav.classList.toggle("is-open",open);document.body.classList.toggle("nav-open",open);toggle.setAttribute("aria-expanded",String(open));toggle.textContent=open?"Close":"Menu";schedule();
  }
  toggle.addEventListener("click",()=>setNav(!navOpen));
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&navOpen){setNav(false);toggle.focus()}});
  onMediaChange(mobile,()=>{if(!mobile.matches)setNav(false);measureBrand()});
  function targetFor(hash){try{return hash&&document.getElementById(decodeURIComponent(hash.slice(1)))}catch(e){return null}}
  function clearHash(){if(location.hash)history.replaceState(history.state,"",location.pathname+location.search)}
  document.addEventListener("click",e=>{
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const element=e.target.nodeType===1?e.target:e.target.parentElement;
    const a=element&&element.closest?element.closest("a[href^='#']"):null,target=a&&targetFor(a.hash);
    if(!target)return;
    e.preventDefault();setNav(false);clearHash();
    if(!target.hasAttribute("tabindex"))target.setAttribute("tabindex","-1");
    try{target.focus({preventScroll:true});target.scrollIntoView({behavior:motion.matches?"auto":"smooth",block:"start"})}catch(e){target.scrollIntoView(true)}
  });
  const initial=targetFor(location.hash);
  if(initial){clearHash();requestAnimationFrame(()=>initial.scrollIntoView({behavior:"auto",block:"start"}))}
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",()=>requestAnimationFrame(measureBrand),{passive:true});
  addEventListener("pageshow",measureBrand);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(measureBrand);
  measureBrand();

  // Progressive enhancement: content remains visible without JavaScript, and
  // visitors requesting reduced motion see the complete layout immediately.
  const reveals=$$(".reveal");
  for(const grid of $$(".services-grid,.insights-grid")){
    Array.from(grid.children).forEach((node,index)=>node.style.setProperty("--delay",Math.min(index%3,2)*85+"ms"));
  }
  if(!motion.matches){
    let pending=reveals.slice();
    function revealVisible(){
      pending=pending.filter(node=>{
        const rect=node.getBoundingClientRect();
        if(rect.top<innerHeight*.96&&rect.bottom>0){node.classList.add("is-in");return false}
        return true;
      });
    }
    watchViewport(revealVisible);
    document.documentElement.classList.add("motion-ready");
    onMediaChange(motion,()=>{if(motion.matches){document.documentElement.classList.remove("motion-ready");reveals.forEach(n=>n.classList.add("is-in"));pending=[]}});
  }else reveals.forEach(n=>n.classList.add("is-in"));

})();
