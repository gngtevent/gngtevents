(() => {
  "use strict";
  const $ = (s,root=document) => root.querySelector(s);
  const $$ = (s,root=document) => [...root.querySelectorAll(s)];
  const header=$(".site-header"), brand=$(".brand"), dockLogo=$(".brand img"), heroLogo=$(".hero-mark"), nav=$("#site-nav"), toggle=$(".nav-toggle"), progress=$(".scroll-progress");
  const motion=matchMedia("(prefers-reduced-motion: reduce)"), mobile=matchMedia("(max-width:780px)");
  let geometry, frame=0, navOpen=false;
  const cinema=$(".cinema"), stage=$(".cinema-stage"), projects=$$(".project"), chapters=$$("[data-chapter]"), chapterNav=$(".chapter-nav");
  let currentChapter=-1;
  const cinemaMedia=matchMedia("(min-width: 781px) and (min-height: 610px) and (prefers-reduced-motion: no-preference)");
  function syncCinema(){
    const enabled=cinemaMedia.matches&&projects.length>0;
    document.documentElement.classList.toggle("cinema-ready",enabled);
    chapterNav.hidden=!enabled;
    currentChapter=-1;
    if(!enabled){projects.forEach(p=>{p.removeAttribute("aria-hidden");p.classList.remove("is-current")});projects[0]?.classList.add("is-current")}
    schedule();
  }
  function renderCinema(){
    if(!cinemaMedia.matches||!cinema)return;
    const rect=cinema.getBoundingClientRect(), span=cinema.offsetHeight-stage.offsetHeight;
    const t=Math.min(1,Math.max(0,(header.offsetHeight-rect.top)/Math.max(1,span)));
    const index=Math.min(projects.length-1,Math.round(t*(projects.length-1)));
    if(index===currentChapter)return;
    currentChapter=index;
    projects.forEach((p,i)=>{p.classList.toggle("is-current",i===index);p.setAttribute("aria-hidden",String(i!==index))});
    chapters.forEach((b,i)=>{if(i===index)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current")});
  }
  cinemaMedia.addEventListener("change",syncCinema);
  chapters.forEach((b,i)=>b.addEventListener("click",()=>{
    const start=cinema.getBoundingClientRect().top+scrollY-header.offsetHeight;
    window.scrollTo({top:start+(cinema.offsetHeight-stage.offsetHeight)*i/(projects.length-1),behavior:"smooth"});
  }));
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
    renderCinema();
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
  mobile.addEventListener("change",()=>{if(!mobile.matches)setNav(false);measureBrand()});
  function targetFor(hash){try{return hash&&document.getElementById(decodeURIComponent(hash.slice(1)))}catch{return null}}
  function clearHash(){if(location.hash)history.replaceState(history.state,"",location.pathname+location.search)}
  document.addEventListener("click",e=>{
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const a=e.target.closest("a[href^='#']"),target=a&&targetFor(a.hash);
    if(!target)return;
    e.preventDefault();setNav(false);clearHash();
    if(!target.hasAttribute("tabindex"))target.setAttribute("tabindex","-1");
    target.focus({preventScroll:true});target.scrollIntoView({behavior:motion.matches?"instant":"smooth",block:"start"});
  });
  const initial=targetFor(location.hash);
  if(initial){clearHash();requestAnimationFrame(()=>initial.scrollIntoView({behavior:"instant",block:"start"}))}
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",()=>requestAnimationFrame(measureBrand),{passive:true});
  addEventListener("pageshow",measureBrand);
  if(document.fonts?.ready)document.fonts.ready.then(measureBrand);
  syncCinema();
  measureBrand();

  // Progressive enhancement: content remains visible without JavaScript, and
  // visitors requesting reduced motion see the complete layout immediately.
  const reveals=$$(".reveal");
  if(!motion.matches&&"IntersectionObserver" in window){
    const mobileProjectObserver=new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting){e.target.classList.add("project-seen");mobileProjectObserver.unobserve(e.target)}
    },{threshold:.08});
    for(const p of projects)mobileProjectObserver.observe(p);
    document.documentElement.classList.add("project-motion");
  }
  for(const grid of $$(".services-grid,.insights-grid")){
    [...grid.children].forEach((node,index)=>node.style.setProperty("--delay",Math.min(index%3,2)*85+"ms"));
  }
  if(!motion.matches&&"IntersectionObserver" in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add("is-in");observer.unobserve(entry.target)}
    },{rootMargin:"0px 0px -4% 0px",threshold:0});
    document.documentElement.classList.add("motion-ready");
    reveals.forEach(node=>observer.observe(node));
    motion.addEventListener("change",()=>{if(motion.matches){document.documentElement.classList.remove("motion-ready");observer.disconnect();reveals.forEach(n=>n.classList.add("is-in"))}});
  }else reveals.forEach(n=>n.classList.add("is-in"));

  const clients=$(".clients"),original=$(".client-list",clients);
  if(original&&!motion.matches){
    const logos=[...original.children],reels=document.createElement("div");
    reels.className="partner-reels";reels.setAttribute("aria-label","Our partner brands");
    [logos.slice(0,12),logos.slice(12)].forEach((group,index)=>{
      const row=document.createElement("div"),track=document.createElement("div"),list=document.createElement("ul");
      row.className="partner-row partner-row-"+(index+1);track.className="partner-track";list.className="partner-group";
      group.forEach(logo=>{const img=$("img",logo);if(img)img.loading="eager";list.append(logo)});
      const clone=list.cloneNode(true);clone.setAttribute("aria-hidden","true");track.append(list,clone);row.append(track);reels.append(row);
    });
    clients.replaceChildren(reels);
    if("IntersectionObserver" in window){
      new IntersectionObserver(entries=>{for(const e of entries)$$(".partner-track",e.target).forEach(t=>t.style.animationPlayState=e.isIntersecting?"running":"paused")}).observe(reels);
    }
    motion.addEventListener("change",()=>{if(motion.matches){for(const item of $$(".partner-group:not([aria-hidden]) .client",reels))original.append(item);clients.replaceChildren(original)}});
  }

  // Compact still-photo gallery: only show decoded, available images.
  const finale=$(".finale-gallery"), finalePhotos=finale?$$(".finale-photo",finale):[];
  let finaleIndex=0, finaleVisible=false, finaleTimer=0;
  const readyPhoto=i=>finalePhotos[i]?.complete&&finalePhotos[i].naturalWidth>0;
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
    if("IntersectionObserver" in window){
      new IntersectionObserver(entries=>{
        finaleVisible=entries[0].isIntersecting&&entries[0].intersectionRatio>=.2;
        updateFinale();
      },{threshold:[0,.2]}).observe(finale);
    }else{finaleVisible=true;updateFinale()}
    motion.addEventListener("change",updateFinale);
    document.addEventListener("visibilitychange",updateFinale);
  }

  // Muted playback follows the viewport. A single film plays at a time to keep
  // scrolling smooth and to prevent competing motion. Posters remain on failure.
  const films=$$(".scroll-film"), ratios=new Map(), nearby=new Set(), failed=new Set();
  const saveData=!!navigator.connection?.saveData;
  let paused=motion.matches||saveData, activeFilm=null;
  function load(f){
    if(f.getAttribute("src")||failed.has(f))return;
    f.muted=true;f.defaultMuted=true;f.playsInline=true;f.src=f.dataset.src;f.preload="auto";f.load();
  }
  function updatePlayback(){
    const chosen=films.filter(f=>!failed.has(f)&&(ratios.get(f)||0)>.14).sort((a,b)=>ratios.get(b)-ratios.get(a))[0];
    const next=paused||document.hidden?null:chosen;
    for(const f of films){
      if(!paused&&!document.hidden&&nearby.has(f))load(f);
      if(f!==next)f.pause();
    }
    if(next){
      load(next);
      if(next.paused&&next!==activeFilm){next.play().catch(()=>{if(activeFilm===next)activeFilm=null})}
    }
    activeFilm=next||null;
  }
  for(const f of films){
    f.addEventListener("error",()=>{failed.add(f);f.removeAttribute("src");f.load();updatePlayback()});
    f.addEventListener("playing",()=>f.classList.add("is-playing"));
  }
  if("IntersectionObserver" in window){
    const prefetch=new IntersectionObserver(entries=>{for(const e of entries)e.isIntersecting?nearby.add(e.target):nearby.delete(e.target);updatePlayback()},{rootMargin:"500px 0px"});
    const observer=new IntersectionObserver(entries=>{for(const e of entries)ratios.set(e.target,e.intersectionRatio);updatePlayback()},{threshold:[0,.15,.3,.5,.75,1]});
    for(const f of films){prefetch.observe(f);observer.observe(f)}
  }else{
    const inspect=()=>{for(const f of films){const r=f.getBoundingClientRect();ratios.set(f,Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(0,r.top))/r.height);if(r.top<innerHeight+500&&r.bottom>-500)nearby.add(f);else nearby.delete(f)}updatePlayback()};
    addEventListener("scroll",inspect,{passive:true});inspect();
  }
  document.addEventListener("visibilitychange",()=>{activeFilm=null;updatePlayback()});
  motion.addEventListener("change",()=>{paused=motion.matches||saveData;activeFilm=null;updatePlayback()});
  updatePlayback();
})();
