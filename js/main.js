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
    if(cinemaVisible&&!document.hidden&&!motion.matches&&projects.length>1){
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
    watchViewport(()=>{const visible=visibleRatio(stage)>0;if(visible!==cinemaVisible){cinemaVisible=visible;restartChapterTimer()}});
    document.addEventListener("visibilitychange",restartChapterTimer);
    onMediaChange(motion,restartChapterTimer);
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

  const clients=$(".clients"),original=$(".client-list",clients);
  if(original&&!motion.matches){
    const logos=Array.from(original.children),reels=document.createElement("div");
    reels.className="partner-reels";reels.setAttribute("aria-label","Our partner brands");
    [logos.slice(0,12),logos.slice(12)].forEach((group,index)=>{
      const row=document.createElement("div"),track=document.createElement("div"),list=document.createElement("ul");
      row.className="partner-row partner-row-"+(index+1);track.className="partner-track";list.className="partner-group";
      group.forEach(logo=>{const img=$("img",logo);if(img)img.loading="eager";list.appendChild(logo)});
      const clone=list.cloneNode(true);clone.setAttribute("aria-hidden","true");track.appendChild(list);track.appendChild(clone);row.appendChild(track);reels.appendChild(row);
    });
    replaceContent(clients,reels);
    let reelsVisible=null;
    watchViewport(()=>{const visible=visibleRatio(reels)>0;if(visible!==reelsVisible){reelsVisible=visible;$$(".partner-track",reels).forEach(t=>t.style.animationPlayState=visible?"running":"paused")}});
    onMediaChange(motion,()=>{if(motion.matches){for(const item of $$(".partner-group:not([aria-hidden]) .client",reels))original.appendChild(item);replaceContent(clients,original)}});
  }

  // Compact still-photo gallery: only show decoded, available images.
  const finale=$(".finale-gallery"), finalePhotos=finale?$$(".finale-photo",finale):[];
  let finaleIndex=0, finaleVisible=false, finaleTimer=0;
  const readyPhoto=i=>finalePhotos[i]&&finalePhotos[i].complete&&finalePhotos[i].naturalWidth>0;
  function showFinale(index){
    if(!readyPhoto(index))return;
    finalePhotos.forEach((photo,i)=>{
      photo.classList.toggle("is-active",i===index);
      if(i===index)photo.removeAttribute("aria-hidden");
      else photo.setAttribute("aria-hidden","true");
    });
    finaleIndex=index;
  }
  function recoverFinale(){
    if(!readyPhoto(finaleIndex)){
      const first=finalePhotos.findIndex((_,i)=>readyPhoto(i));
      if(first>=0)showFinale(first);
    }
  }
  function updateFinale(){
    clearInterval(finaleTimer);finaleTimer=0;
    recoverFinale();
    if(!finaleVisible||motion.matches||document.hidden||finalePhotos.length<2)return;
    finaleTimer=setInterval(()=>{
      for(let offset=1;offset<finalePhotos.length;offset++){
        const next=(finaleIndex+offset)%finalePhotos.length;
        if(readyPhoto(next)){showFinale(next);break}
      }
    },5500);
  }
  if(finale){
    for(const photo of finalePhotos){
      photo.addEventListener("load",recoverFinale);
      photo.addEventListener("error",recoverFinale);
    }
    recoverFinale();
    watchViewport(()=>{const visible=visibleRatio(finale)>=.2;if(visible!==finaleVisible){finaleVisible=visible;updateFinale()}});
    onMediaChange(motion,updateFinale);
    document.addEventListener("visibilitychange",updateFinale);
  }

  // Muted playback follows the viewport. A single film plays at a time to keep
  // scrolling smooth and to prevent competing motion. Posters remain on failure.
  const films=$$(".scroll-film"), ratios=new Map(), nearby=new Set(), failed=new Set();
  const saveData=!!(navigator.connection&&navigator.connection.saveData);
  let paused=motion.matches||saveData, activeFilm=null, lastAttempt=0, playbackPending=false;
  function load(f){
    if(f.getAttribute("src")||failed.has(f))return;
    f.muted=true;f.defaultMuted=true;f.playsInline=true;f.setAttribute("playsinline","");f.setAttribute("webkit-playsinline","");f.src=f.dataset.src;f.preload="auto";f.load();
  }
  function updatePlayback(){
    const chosen=films.filter(f=>!failed.has(f)&&(ratios.get(f)||0)>.14).sort((a,b)=>ratios.get(b)-ratios.get(a))[0];
    const next=paused||document.hidden?null:chosen;
    for(const f of films){
      if(f!==next)f.removeAttribute("autoplay");
      if(!paused&&!document.hidden&&nearby.has(f))load(f);
      if(f!==next)f.pause();
    }
    if(next){
      next.setAttribute("autoplay","");
      load(next);
      if(next!==activeFilm){playbackPending=false;lastAttempt=0}
      if(next.paused&&!playbackPending&&Date.now()-lastAttempt>1200){
        lastAttempt=Date.now();playbackPending=true;
        try{const attempt=next.play();if(attempt&&typeof attempt.then==="function")attempt.then(()=>{playbackPending=false},()=>{playbackPending=false});else playbackPending=false}catch(e){playbackPending=false}
      }
    }
    activeFilm=next||null;
  }
  for(const f of films){
    f.addEventListener("error",()=>{if(!failed.has(f)){failed.add(f);f.removeAttribute("src");f.load();updatePlayback()}});
    f.addEventListener("playing",()=>f.classList.add("is-playing"));
  }
  function inspectFilms(){
    for(const f of films){const r=f.getBoundingClientRect();ratios.set(f,visibleRatio(f));if(r.top<innerHeight+500&&r.bottom>-500)nearby.add(f);else nearby.delete(f)}
    updatePlayback();
  }
  watchViewport(inspectFilms);
  // A browser may initially reject autoplay (e.g. power-saving mode). Retry
  // after a natural interaction, without interrupting scrolling or showing controls.
  function retryFilms(){lastAttempt=0;playbackPending=false;inspectFilms()}
  ["touchend","pointerup","click","keydown"].forEach(event=>document.addEventListener(event,retryFilms,{passive:true}));
  window.addEventListener("online",()=>{failed.clear();retryFilms()});
  document.addEventListener("visibilitychange",()=>{activeFilm=null;retryFilms()});
  onMediaChange(motion,()=>{paused=motion.matches||saveData;activeFilm=null;retryFilms()});
  updatePlayback();
})();
