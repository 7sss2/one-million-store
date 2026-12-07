/* Editorial motion layer: headings rise line by line, cards arrive in order, filters re-flow,
   items fly to the bag, and links to a product hand its photo over to the next page.
   Everything here stays off when the visitor asks for reduced motion. */
(function (root) {
  "use strict";
  var OM = root.OM;
  var reduced = root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LINE_STEP_MS = 220;
  var LINE_RISE_MS = 1700;
  var CARD_STEP_MS = 120;
  var CARD_STEP_CAP = 6;
  var FLIP_MS = 850;
  var FLY_MS = 1000;

  /* ---- Headings by line ---------------------------------------------------------------- */

  function wordSpans(node, out) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3) {
        child.textContent.split(/([ \t\n\r]+)/).forEach(function (part) {
          if (!part) return;
          if (/^[ \t\n\r]+$/.test(part)) { out.push(document.createTextNode(" ")); return; }
          var w = document.createElement("span");
          w.className = "fx-word";
          w.textContent = part;
          out.push(w);
        });
      } else if (child.nodeType === 1) {
        var inner = [];
        wordSpans(child, inner);
        inner.forEach(function (n) {
          if (n.nodeType !== 1) { out.push(n); return; }
          var wrap = child.cloneNode(false);
          wrap.appendChild(n.firstChild);
          n.appendChild(wrap);
          out.push(n);
        });
      }
    });
  }

  /** Wraps each rendered line of el in a mask; returns the line count. Restored once played. */
  function splitLines(el) {
    if (el.dataset.fxSource) return 0;
    el.dataset.fxSource = el.innerHTML;
    var nodes = [];
    wordSpans(el, nodes);
    el.textContent = "";
    nodes.forEach(function (n) { el.appendChild(n); });
    var lines = [];
    var top = null;
    nodes.forEach(function (n) {
      if (n.nodeType !== 1) { if (lines.length) lines[lines.length - 1].push(n); return; }
      if (top === null || Math.abs(n.offsetTop - top) > 4) { lines.push([]); top = n.offsetTop; }
      lines[lines.length - 1].push(n);
    });
    el.textContent = "";
    lines.forEach(function (words, i) {
      var line = document.createElement("span");
      line.className = "fx-line";
      var inner = document.createElement("span");
      inner.className = "fx-line__in";
      inner.style.setProperty("--i", i);
      words.forEach(function (w) { inner.appendChild(w); });
      line.appendChild(inner);
      el.appendChild(line);
    });
    el.classList.add("is-split");
    return lines.length;
  }

  function restoreLater(el, lines, delay) {
    root.setTimeout(function () {
      el.innerHTML = el.dataset.fxSource;
      delete el.dataset.fxSource;
      el.classList.remove("is-split", "is-play");
      el.classList.add("is-done");
    }, delay + LINE_RISE_MS + lines * LINE_STEP_MS + 200);
  }

  /** data-split="load": plays on page load after data-split-delay ms.
      data-split="reveal": plays when its [data-reveal] ancestor scrolls in. */
  function bindSplits() {
    var els = document.querySelectorAll("[data-split]");
    if (reduced) { els.forEach(function (el) { el.classList.add("is-done"); }); return; }
    els.forEach(function (el) {
      var lines = splitLines(el);
      if (el.dataset.split === "load") {
        var delay = Number(el.dataset.splitDelay) || 0;
        el.style.setProperty("--fx-delay", delay + "ms");
        root.requestAnimationFrame(function () { root.requestAnimationFrame(function () { el.classList.add("is-play"); }); });
        restoreLater(el, lines, delay);
        return;
      }
      var host = el.closest("[data-reveal]");
      if (!host || !("MutationObserver" in root)) { el.classList.add("is-play"); restoreLater(el, lines, 0); return; }
      var mo = new MutationObserver(function () {
        if (!host.classList.contains("is-in")) return;
        mo.disconnect();
        el.classList.add("is-play");
        restoreLater(el, lines, 150);
      });
      mo.observe(host, { attributes: true, attributeFilter: ["class"] });
    });
  }

  /* ---- Cards in order -------------------------------------------------------------------- */

  var cardIo = null;
  function cardObserver() {
    if (cardIo || !("IntersectionObserver" in root)) return cardIo;
    cardIo = new IntersectionObserver(function (entries) {
      var shown = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      shown.sort(function (a, b) {
        var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return (ra.top - rb.top) || (ra.left - rb.left);
      });
      shown.forEach(function (card, i) {
        card.style.transitionDelay = Math.min(i, CARD_STEP_CAP) * CARD_STEP_MS + "ms";
        card.classList.add("is-in");
        cardIo.unobserve(card);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    return cardIo;
  }

  /** Cards inside container fade up in reading order as they enter the screen. */
  function staggerCards(container) {
    if (!container || reduced) return;
    var io = cardObserver();
    if (!io) return;
    container.querySelectorAll(".card:not(.fx-wait)").forEach(function (card) {
      card.classList.add("fx-wait");
      io.observe(card);
    });
  }

  /* ---- Filter re-flow (FLIP) ------------------------------------------------------------- */

  function onScreen(r) { return r.bottom > -200 && r.top < root.innerHeight + 200; }

  /** Runs render(), then moves cards that stayed from their old place and fades new ones in. */
  function reflow(container, render) {
    if (reduced || !container || !container.animate) { render(); return; }
    var before = {};
    container.querySelectorAll(".card[data-id]").forEach(function (c) {
      var r = c.getBoundingClientRect();
      if (onScreen(r)) before[c.dataset.id] = r;
    });
    render();
    var fresh = 0;
    container.querySelectorAll(".card[data-id]").forEach(function (c) {
      c.classList.add("fx-wait", "is-in");
      var now = c.getBoundingClientRect();
      if (!onScreen(now)) return;
      var old = before[c.dataset.id];
      if (old) {
        var dx = old.left - now.left, dy = old.top - now.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        c.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }],
          { duration: FLIP_MS, easing: "cubic-bezier(.3,.7,.2,1)" });
        return;
      }
      c.animate([{ opacity: 0, transform: "translateY(18px) scale(.98)" }, { opacity: 1, transform: "none" }],
        { duration: FLIP_MS, delay: Math.min(fresh++, CARD_STEP_CAP) * 80, easing: "cubic-bezier(.3,.7,.2,1)", fill: "backwards" });
    });
  }

  /* ---- Fly to the bag ---------------------------------------------------------------------- */

  function headerShift(header) {
    var m = getComputedStyle(header).transform;
    if (!m || m === "none") return 0;
    var v = m.match(/matrix.*\((.+)\)/);
    if (!v) return 0;
    var parts = v[1].split(",");
    return Number(parts.length === 6 ? parts[5] : parts[13]) || 0;
  }

  function bumpCount() {
    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      el.classList.remove("is-bump");
      void el.offsetWidth;
      el.classList.add("is-bump");
    });
  }

  var FALLBACK_SIZE = 72;
  function onViewport(r) { return r.width > 0 && r.bottom > 0 && r.top < root.innerHeight; }

  /** Where the flight starts: the photo if it is on screen, else a small tile over the pressed button. */
  function startRect(img, trigger) {
    var r = img.getBoundingClientRect();
    if (onViewport(r) || !trigger) return r;
    var pressed = [].concat(trigger).filter(function (t) { return t && onViewport(t.getBoundingClientRect()); })[0];
    if (!pressed) return r;
    var b = pressed.getBoundingClientRect();
    var x = b.left + b.width / 2 - FALLBACK_SIZE / 2, y = b.top + b.height / 2 - FALLBACK_SIZE / 2;
    return { left: x, top: y, width: FALLBACK_SIZE, height: FALLBACK_SIZE };
  }

  /** A copy of img flies to the header bag; resolves when it lands (at once with reduced motion).
      trigger: the button (or buttons) pressed, the first one on screen is the start when the photo is scrolled away. */
  function flyToBag(img, trigger) {
    var header = document.querySelector(".header");
    var bag = document.querySelector(".header__cart");
    if (reduced || !img || !bag || !header || !img.animate) { bumpCount(); return Promise.resolve(); }
    var from = startRect(img, trigger);
    if (!from.width) { bumpCount(); return Promise.resolve(); }
    header.classList.remove("header--hidden");
    var shift = headerShift(header);
    var to = bag.getBoundingClientRect();
    var ghost = img.cloneNode(false);
    ghost.removeAttribute("loading");
    ghost.removeAttribute("fetchpriority");
    ghost.alt = "";
    ghost.className = "fx-ghost";
    ghost.style.left = from.left + "px";
    ghost.style.top = from.top + "px";
    ghost.style.width = from.width + "px";
    ghost.style.height = from.height + "px";
    document.body.appendChild(ghost);
    var dx = to.left + to.width / 2 - (from.left + from.width / 2);
    var dy = to.top - shift + to.height / 2 - (from.top + from.height / 2);
    var s = Math.max(28 / from.width, 0.06);
    var anim = ghost.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: "translate(" + dx * 0.35 + "px," + (dy * 0.35 - 60) + "px) scale(" + (0.55 + s) + ")", opacity: 1, offset: 0.4 },
      { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")", opacity: 0.2 },
    ], { duration: FLY_MS, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
    return new Promise(function (resolve) {
      function done() { ghost.remove(); bumpCount(); resolve(); }
      anim.onfinish = done;
      anim.oncancel = done;
    });
  }

  /* ---- Photo hand-over between pages (cross-document view transitions) -------------------- */

  var PHOTO_NAME = "om-photo";

  function bindPhotoHandover() {
    document.addEventListener("click", function (e) {
      var link = e.target.closest('a[href*="product.html?id="]');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      document.querySelectorAll(".fx-named").forEach(function (el) {
        el.style.viewTransitionName = "";
        el.classList.remove("fx-named");
      });
      var img = link.querySelector("img");
      if (!img) return;
      img.style.viewTransitionName = PHOTO_NAME;
      img.classList.add("fx-named");
    });
    /* Coming back with the browser button restores a page whose photo still carries the name. */
    root.addEventListener("pageshow", function () {
      document.querySelectorAll(".fx-named").forEach(function (el) {
        el.style.viewTransitionName = "";
        el.classList.remove("fx-named");
      });
    });
  }

  /** The product page names its visible main photo so the clicked card photo grows into it. */
  function nameProductPhoto(desktopImg, phoneImg) {
    var phone = root.matchMedia("(max-width: 760px)").matches;
    var img = phone ? phoneImg : desktopImg;
    if (img) img.style.viewTransitionName = PHOTO_NAME;
  }

  bindPhotoHandover();

  OM.fx = {
    reduced: reduced,
    bindSplits: bindSplits,
    staggerCards: staggerCards,
    reflow: reflow,
    flyToBag: flyToBag,
    nameProductPhoto: nameProductPhoto,
  };
})(this);
