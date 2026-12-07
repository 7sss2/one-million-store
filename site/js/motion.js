/* Shared scroll motion: reveals, curtain photos, parallax. */
(function (root) {
  "use strict";
  /* Fade sections in once as they enter the viewport. A curtain photo is clipped to nothing,
     which Chrome's IntersectionObserver treats as not visible, so its parent is watched instead. */
  function bindReveal() {
    var items = document.querySelectorAll("[data-reveal], [data-curtain]");
    if (!("IntersectionObserver" in root)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target;
        if (t.matches("[data-reveal]")) t.classList.add("is-in");
        t.querySelectorAll(":scope > [data-curtain]").forEach(function (c) { c.classList.add("is-in"); });
        io.unobserve(t);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    var watched = new Set();
    items.forEach(function (el) {
      watched.add(el.matches("[data-curtain]") ? el.parentElement : el);
    });
    watched.forEach(function (el) { io.observe(el); });
  }

  /* Slow drift of wide photos against the scroll (transform only, paused when off-screen). */
  function bindParallax() {
    if (root.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
    if (!els.length) return;
    var ticking = false;
    function update() {
      ticking = false;
      var vh = root.innerHeight;
      els.forEach(function (el) {
        var box = el.parentElement.getBoundingClientRect();
        if (box.bottom < 0 || box.top > vh) return;
        var k = Number(el.dataset.parallax) || 0.15;
        var shift = (box.top + box.height / 2 - vh / 2) * -k;
        el.style.transform = "translate3d(0," + shift.toFixed(1) + "px,0) scale(" + (1 + k) + ")";
      });
    }
    function request() { if (!ticking) { ticking = true; root.requestAnimationFrame(update); } }
    root.addEventListener("scroll", request, { passive: true });
    root.addEventListener("resize", request);
    update();
  }

  /* Phone opening screen: frames cross-fade with a slow push-in and story-style bars.
     Desktop keeps its still layout; reduced motion keeps the first frame. */
  var SLIDE_MS = 5200;
  function bindSlides(box, imgSelector, barSelector) {
    if (!box || root.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var phone = root.matchMedia("(max-width: 760px)");
    var imgs = box.querySelectorAll(imgSelector);
    var bars = box.querySelectorAll(barSelector);
    if (imgs.length < 2) return;
    var current = 0;
    var timer = null;
    function show(i) {
      current = i % imgs.length;
      imgs.forEach(function (img, n) { img.classList.toggle("is-on", n === current); });
      bars.forEach(function (b, n) {
        b.classList.toggle("is-done", n < current);
        b.classList.remove("is-on");
        if (n === current) { void b.offsetWidth; b.classList.add("is-on"); }
      });
    }
    function start() {
      if (timer || !phone.matches) return;
      imgs.forEach(function (img) { img.loading = "eager"; });
      box.classList.add("is-slides");
      show(current);
      timer = root.setInterval(function () { show(current + 1); }, SLIDE_MS);
    }
    function stop() {
      root.clearInterval(timer);
      timer = null;
    }
    function sync() {
      if (phone.matches && !document.hidden) start(); else stop();
      if (!phone.matches) box.classList.remove("is-slides");
    }
    phone.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
  }

  root.OM.motion = { bindReveal: bindReveal, bindParallax: bindParallax, bindSlides: bindSlides };
})(this);
