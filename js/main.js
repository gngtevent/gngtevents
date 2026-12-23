(function () {
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector("#site-nav");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var smallScreen = window.matchMedia("(max-width: 820px)");

  var heroLogo = document.querySelector(".hero-mark");
  var brand = document.querySelector(".site-header .brand");
  var dockLogo = brand && brand.querySelector("img");

  // Render the SVG at hero size, scaling it down instead of enlarging a
  // navigation-sized bitmap. Cache layout measurements outside scroll events.
  var brandGeometry = null;
  var docked = null;
  function measureBrand() {
    if (!heroLogo || !brand || !dockLogo) return;
    document.documentElement.classList.add("logo-motion");
    var source = heroLogo.getBoundingClientRect();
    var dest = brand.getBoundingClientRect();
    if (!dest.width || !source.width) return;
    brandGeometry = {
      width: source.width,
      left: source.left - dest.left,
      top: source.top + window.scrollY - dest.top,
      scale: dest.width / source.width,
      distance: window.matchMedia("(max-width: 800px)").matches ? 155 : 205
    };
    dockLogo.style.setProperty("--hero-logo-width", source.width + "px");
    docked = null;
    updateBrand();
  }
  function updateBrand() {
    if (!brandGeometry) return;
    var g = brandGeometry;
    var scroll = Math.max(0, window.scrollY);
    var progress = Math.min(1, scroll / g.distance);
    if (document.body.classList.contains("nav-open")) progress = 1;
    if (reduced) progress = progress > .5 ? 1 : 0;
    if (progress === 1 && docked === true) return;
    var eased = progress * progress * (3 - 2 * progress);
    var remaining = 1 - eased;
    // The initial scrolling motion follows the page; the easing then settles
    // the logo in the fixed header without repeated layout or blur filters.
    var x = g.left * remaining;
    var y = (g.top - Math.min(scroll,g.distance) * .35) * remaining;
    var scale = g.scale + (1 - g.scale) * remaining;
    dockLogo.style.transform = "translate3d(" + x.toFixed(3) + "px," + y.toFixed(3) + "px,0) scale(" + scale.toFixed(5) + ")";
    docked = progress === 1;
  }

  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
    updateBrand();
  }

  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.textContent = "Menu";
    document.body.classList.remove("nav-open");
    updateBrand();
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
      document.body.classList.toggle("nav-open", open);
      updateBrand();
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        closeNav();
        toggle.focus();
      }
    });
  }

  // Keep native section-link destinations for accessibility and no-JS fallback,
  // but scroll in place without adding a visible hash to the address bar.
  function sectionTarget(hash) {
    if (!hash || hash.charAt(0) !== "#" || hash.length < 2) return null;
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch (error) { return null; }
  }

  function clearSectionHash() {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
  }

  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest("a[href^='#']");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    var target = sectionTarget(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    closeNav();
    clearSectionHash();
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
  });

  // Existing bookmarks such as /#work still open the right section, then
  // normalize to the clean homepage URL without losing the visitor's position.
  var initialTarget = sectionTarget(window.location.hash);
  if (initialTarget) {
    clearSectionHash();
    window.requestAnimationFrame(function () {
      initialTarget.scrollIntoView({ behavior: "instant", block: "start" });
    });
  }

  // Two seamless, right-to-left partner reels. Retain the original list for
  // users who prefer reduced motion or browse without JavaScript.
  var clients = document.querySelector(".clients");
  var originalList = clients && clients.querySelector(".client-list");
  if (originalList && !reduced) {
    var logos = Array.from(originalList.children);
    var fragment = document.createDocumentFragment();
    var reel = document.createElement("div");
    reel.className = "partner-reels";
    reel.setAttribute("aria-label", "Our partner brands");
    [logos.slice(0, 12), logos.slice(12)].forEach(function (group, index) {
      var row = document.createElement("div");
      row.className = "partner-row partner-row-" + (index + 1);
      var track = document.createElement("div");
      track.className = "partner-track";
      var list = document.createElement("ul");
      list.className = "partner-group";
      group.forEach(function (logo) {
        var img = logo.querySelector("img");
        if (img) img.loading = "eager";
        list.appendChild(logo);
      });
      var duplicate = list.cloneNode(true);
      duplicate.setAttribute("aria-hidden", "true");
      track.appendChild(list);
      track.appendChild(duplicate);
      row.appendChild(track);
      reel.appendChild(row);
    });
    fragment.appendChild(reel);
    clients.replaceChildren(fragment);
    clients.classList.add("has-reels");
  }

  var revealNodes = document.querySelectorAll(".reveal");
  if (!reduced && "IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0, rootMargin: "0px 0px -6% 0px" });
    revealNodes.forEach(function (node) { revealObserver.observe(node); });
  } else {
    revealNodes.forEach(function (node) { node.classList.add("is-in"); });
  }

  function parallax() {
    if (reduced || smallScreen.matches) return;
    var height = window.innerHeight || 1;
    document.querySelectorAll("[data-parallax]").forEach(function (img) {
      var frame = img.parentElement;
      if (!frame) return;
      var rect = frame.getBoundingClientRect();
      if (rect.bottom < -40 || rect.top > height + 40) return;
      var amount = parseFloat(img.getAttribute("data-parallax")) || 14;
      var progress = (rect.top + rect.height / 2 - height / 2) / height;
      var y = Math.max(-amount, Math.min(amount, -progress * amount));
      img.style.transform = "translate3d(0," + y.toFixed(1) + "px,0)";
    });
  }

  var scrollTicking = false;
  window.addEventListener("scroll", function () {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(function () {
      onScroll();
      parallax();
      scrollTicking = false;
    });
  }, { passive: true });
  window.addEventListener("resize", function () { window.requestAnimationFrame(measureBrand); }, { passive: true });
  window.addEventListener("pageshow", measureBrand);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureBrand);
  measureBrand();
  onScroll();
  parallax();

  var cfg = window.GNGT_FILM || {};
  var root = document.querySelector("[data-film]");
  var modal = document.querySelector("[data-film-modal]");
  if (!root || !modal || !cfg.provider) return;

  var poster = root.querySelector("[data-film-poster]");
  var mount = root.querySelector("[data-film-bg]");
  var openButton = root.querySelector("[data-film-open]");
  var stage = modal.querySelector("[data-film-stage]");
  var closeButton = modal.querySelector(".film-close");
  var bgPlayer = null;
  var playing = false;
  var lastFocus = null;

  if (poster && cfg.poster) poster.src = cfg.poster;

  function youtubeBackgroundUrl(id) {
    var params = new URLSearchParams({
      autoplay: "1",
      mute: "1",
      controls: "0",
      loop: "1",
      playlist: id,
      playsinline: "1",
      rel: "0",
      modestbranding: "1",
      iv_load_policy: "3",
      disablekb: "1",
      fs: "0"
    });
    return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?" + params.toString();
  }

  function youtubeLightboxUrl(id) {
    var params = new URLSearchParams({
      autoplay: "1",
      playsinline: "1",
      rel: "0",
      modestbranding: "1"
    });
    return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?" + params.toString();
  }

  function markPlaying() {
    playing = true;
    root.classList.add("is-playing");
  }

  function coverElement(node) {
    node.setAttribute("tabindex", "-1");
    node.setAttribute("aria-hidden", "true");
    mount.appendChild(node);
  }

  function mountFile() {
    var video = document.createElement("video");
    video.src = cfg.file;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    if (cfg.poster) video.poster = cfg.poster;
    coverElement(video);
    video.addEventListener("playing", markPlaying);
    var attempt = video.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(function () {});
    bgPlayer = video;
  }

  function mountYoutube() {
    var holder = document.createElement("div");
    holder.id = "gngt-film-bg";
    mount.appendChild(holder);

    function createPlayer() {
      if (!window.YT || !window.YT.Player) return;
      bgPlayer = new window.YT.Player("gngt-film-bg", {
        videoId: cfg.youtubeId,
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          loop: 1,
          playlist: cfg.youtubeId,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3,
          disablekb: 1,
          fs: 0,
          cc_load_policy: 0
        },
        events: {
          onReady: function (event) {
            event.target.mute();
            event.target.playVideo();
          },
          onStateChange: function (event) {
            if (event.data === window.YT.PlayerState.PLAYING) markPlaying();
          }
        }
      });
    }

    if (window.YT && window.YT.Player) {
      createPlayer();
      return;
    }

    var previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof previous === "function") previous();
      createPlayer();
    };
    var script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = function () {
      mount.innerHTML = "";
      var frame = document.createElement("iframe");
      frame.src = youtubeBackgroundUrl(cfg.youtubeId);
      frame.title = "";
      frame.allow = "autoplay; encrypted-media";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      coverElement(frame);
      window.setTimeout(markPlaying, 1200);
    };
    document.head.appendChild(script);

    window.setTimeout(function () {
      if (!playing) root.classList.add("is-poster");
    }, 4500);
  }

  function mountBackground() {
    var saveData = navigator.connection && navigator.connection.saveData;
    if (reduced || smallScreen.matches || saveData) return;
    if (cfg.provider === "file" && cfg.file) {
      mountFile();
      return;
    }
    if (cfg.provider === "youtube" && cfg.youtubeId) mountYoutube();
  }

  function pauseBackground() {
    if (!bgPlayer) return;
    try {
      if (typeof bgPlayer.pauseVideo === "function") bgPlayer.pauseVideo();
      else if (typeof bgPlayer.pause === "function") bgPlayer.pause();
    } catch (error) { /* player may not be ready */ }
  }

  function resumeBackground() {
    if (!bgPlayer || reduced || smallScreen.matches) return;
    try {
      if (typeof bgPlayer.playVideo === "function") {
        bgPlayer.mute();
        bgPlayer.playVideo();
      } else if (typeof bgPlayer.play === "function") {
        bgPlayer.play();
      }
    } catch (error) { /* ignore */ }
  }

  function focusable() {
    return modal.querySelectorAll("button, iframe, video, a[href]");
  }

  function openModal() {
    lastFocus = document.activeElement;
    stage.innerHTML = "";
    if (cfg.provider === "file" && cfg.file) {
      var video = document.createElement("video");
      video.src = cfg.file;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      if (cfg.poster) video.poster = cfg.poster;
      video.setAttribute("controls", "");
      stage.appendChild(video);
    } else if (cfg.youtubeId) {
      var frame = document.createElement("iframe");
      frame.src = youtubeLightboxUrl(cfg.youtubeId);
      frame.title = "GNGT event film";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      stage.appendChild(frame);
    }
    pauseBackground();
    modal.hidden = false;
    document.body.classList.add("modal-open");
    closeButton.focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    stage.innerHTML = "";
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    resumeBackground();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  if (openButton) openButton.addEventListener("click", openModal);
  modal.addEventListener("click", function (event) {
    if (event.target.closest("[data-film-close]")) closeModal();
  });
  document.addEventListener("keydown", function (event) {
    if (modal.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key !== "Tab") return;
    var nodes = focusable();
    if (!nodes.length) return;
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  mountBackground();
})();

(function () {
  var section = document.querySelector(".reel-section");
  if (!section) return;
  var films = Array.from(section.querySelectorAll(".scroll-film"));
  var toggle = section.querySelector(".reel-motion-toggle");
  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var dataSaver = navigator.connection && navigator.connection.saveData;
  var stopped = motion.matches || !!dataSaver;
  var visible = new Set();
  var nearby = new Set();
  var manuallyChanged = false;
  function load(film) {
    if (film.getAttribute("src")) return;
    film.muted = true;
    film.defaultMuted = true;
    film.src = film.dataset.src;
    film.preload = "auto";
    film.load();
  }
  function update() {
    films.forEach(function (film) {
      if (!stopped && !document.hidden && nearby.has(film)) load(film);
      if (!stopped && !document.hidden && visible.has(film)) {
        load(film);
        if (film.paused) {
          var promise = film.play();
          if (promise && promise.catch) promise.catch(function () {});
        }
      } else {
        film.pause();
      }
    });
    toggle.innerHTML = stopped ? '<span aria-hidden="true">▶</span> Resume motion' : '<span aria-hidden="true">Ⅱ</span> Pause motion';
    toggle.setAttribute("aria-label", stopped ? "Resume portfolio motion" : "Pause portfolio motion");
  }
  toggle.hidden = false;
  toggle.addEventListener("click", function () {
    stopped = !stopped; manuallyChanged = true; update();
  });
  if ("IntersectionObserver" in window) {
    var prefetch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) nearby.add(entry.target);
        else nearby.delete(entry.target);
      });
      update();
    }, {rootMargin:"450px 0px", threshold:0});
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && entry.intersectionRatio >= .20) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      update();
    },{threshold:[0,.20]});
    films.forEach(function (film) { prefetch.observe(film); watch.observe(film); });
  } else {
    var inspect = function () {
      films.forEach(function (film) {
        var r = film.getBoundingClientRect();
        if (r.top < innerHeight+450 && r.bottom > -450) nearby.add(film); else nearby.delete(film);
        if (r.top < innerHeight && r.bottom > 0) visible.add(film); else visible.delete(film);
      });
      update();
    };
    window.addEventListener("scroll",inspect,{passive:true});
    window.addEventListener("resize",inspect);
    inspect();
  }
  document.addEventListener("visibilitychange",update);
  if (motion.addEventListener) motion.addEventListener("change", function(e) { if(!manuallyChanged) { stopped=e.matches || !!dataSaver; update(); } });
  update();
})();
