/* Shared helpers: data access, cart state, product card, header, footer, toast. */
(function (root) {
  "use strict";
  var OM = root.OM;
  var cart = OM.cart;
  var products = root.OM_PRODUCTS || [];
  var listeners = [];

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function groupOf(category) {
    return OM.groups.find(function (g) { return g.cats.indexOf(category) !== -1; });
  }

  function byId(id) {
    return products.find(function (p) { return p.id === id; });
  }

  function storage() {
    try { return root.localStorage; } catch (err) { return null; }
  }

  var memory = [];
  function getCart() {
    var s = storage();
    return s ? cart.loadCart(s) : memory;
  }

  function setCart(next) {
    var s = storage();
    if (!s || !cart.saveCart(s, next)) memory = next;
    listeners.forEach(function (fn) { fn(next); });
    return next;
  }

  function onCartChange(fn) { listeners.push(fn); }

  function priceHtml(p) {
    var old = p.oldPrice ? '<s class="price__old">' + cart.formatPrice(p.oldPrice) + "</s>" : "";
    return '<span class="price"><b class="price__now">' + cart.formatPrice(p.price) + "</b>" + old + "</span>";
  }

  function badgeHtml(p) {
    if (p.discount) return '<span class="badge badge--sale">−' + p.discount + "%</span>";
    if (p.isNew) return '<span class="badge badge--new">Новинка</span>';
    return "";
  }

  var HOVER = root.matchMedia("(hover: hover) and (pointer: fine)");

  function productCard(p) {
    var title = cart.productTitle(p);
    var hover = p.images[1] && HOVER.matches ?
      '<img class="card__img2" src="' + esc(p.images[1]) + '" alt="" loading="lazy" decoding="async">' : "";
    return '<article class="card" data-id="' + esc(p.id) + '">' +
      '<a class="card__link" href="product.html?id=' + esc(p.id) + '">' +
      '<span class="card__media">' + badgeHtml(p) +
      '<img src="' + esc(p.images[0]) + '" alt="' + esc(title + ", " + p.color) + '" loading="lazy" decoding="async">' + hover + "</span>" +
      '<span class="card__body"><span class="card__title">' + esc(title) + "</span>" +
      '<span class="card__meta">' + esc(p.color) + " · " + esc(p.sizes.length ? p.sizes.join(", ") : "размер уточняется") + "</span>" +
      priceHtml(p) + "</span></a></article>";
  }

  function icon(name) {
    var paths = {
      bag: '<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
      menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
      close: '<path d="M6 6l12 12M18 6 6 18"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
      wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20Z"/><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1.2-1.2 1.8.8-.4 1.6c-3.6.4-7.7-3.7-7.3-7.3l1.6-.4.8 1.8L9 9.5Z"/>',
      pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11Z"/><circle cx="12" cy="10" r="2"/>',
      clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
      ig: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".8"/>',
    };
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || "") + "</svg>";
  }

  function headerHtml(active) {
    var links = OM.groups.map(function (g) {
      var cur = active === g.slug ? ' aria-current="page"' : "";
      return '<a href="catalog.html?g=' + g.slug + '"' + cur + ">" + esc(g.title) + "</a>";
    }).join("");
    var lbCur = active === "lookbook" ? ' aria-current="page"' : "";
    var top = '<a href="catalog.html">Каталог</a><a href="catalog.html?new=1">Новинки</a>' +
      '<a href="lookbook.html"' + lbCur + '>Лукбук</a>' +
      '<a href="catalog.html?sale=1">Распродажа</a><a href="index.html#showroom">Шоурум</a>';
    return '<a class="skip" href="#main">Перейти к содержимому</a>' +
      '<div class="announce">Шоурум в Астане, ' + esc(OM.config.address) + ' · <a href="' +
      cart.whatsappUrl(OM.config.whatsapp, "Здравствуйте! Хочу проконсультироваться.") +
      '" target="_blank" rel="noopener">Консультация в WhatsApp</a></div>' +
      '<header class="header"><div class="wrap header__row">' +
      '<div class="header__left">' +
      '<button class="header__burger" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Открыть меню">' +
      icon("menu") + "<span>Меню</span></button>" +
      '<nav class="nav" aria-label="Разделы">' + top + "</nav></div>" +
      '<a class="logo" href="index.html" aria-label="One Million — на главную">One Million</a>' +
      '<div class="header__actions">' +
      '<a class="header__link header__wa" href="' + cart.whatsappUrl(OM.config.whatsapp, "Здравствуйте! Хочу проконсультироваться.") +
      '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a class="header__cart" href="cart.html" aria-label="Корзина">' + icon("bag") +
      '<span class="header__count" data-cart-count>0</span></a></div></div>' +
      '<nav class="mnav" id="mobile-nav" aria-label="Меню" hidden><div class="wrap">' +
      '<a href="catalog.html">Весь каталог</a><a href="catalog.html?new=1">Новинки</a><a href="lookbook.html">Лукбук «За городом»</a><a href="catalog.html?sale=1">Распродажа</a>' +
      links + '<a href="index.html#showroom">Шоурум</a><a href="cart.html">Корзина</a></div></nav></header>';
  }

  function footerHtml() {
    var groups = OM.groups.map(function (g) {
      return '<li><a href="catalog.html?g=' + g.slug + '">' + esc(g.title) + "</a></li>";
    }).join("");
    var c = OM.config;
    return '<footer class="footer"><div class="wrap">' +
      '<div class="footer__perks">' +
      '<div class="perk">' + icon("wa") + "<div><b>Заказ в WhatsApp</b><span>Менеджер подтвердит наличие размера и способ оплаты</span></div></div>" +
      '<div class="perk">' + icon("pin") + "<div><b>Шоурум в Астане</b><span>" + esc(c.address) + "</span></div></div>" +
      '<div class="perk">' + icon("clock") + "<div><b>" + esc(c.hours) + "</b><span>Примерка в шоуруме, консультация по размеру</span></div></div>" +
      "</div>" +
      '<div class="footer__grid">' +
      '<a class="logo logo--big" href="index.html" aria-label="One Million — на главную">One Million</a>' +
      '<div><h2 class="footer__h">Каталог</h2><ul><li><a href="catalog.html">Все товары</a></li>' + groups + "</ul></div>" +
      '<div><h2 class="footer__h">Покупателям</h2><ul><li><a href="cart.html">Корзина</a></li>' +
      '<li><a href="catalog.html?sale=1">Распродажа</a></li><li><a href="catalog.html?new=1">Новинки</a></li><li><a href="lookbook.html">Лукбук</a></li>' +
      '<li><a href="index.html#showroom">Шоурум</a></li></ul></div>' +
      '<div><h2 class="footer__h">Контакты</h2>' +
      '<a class="footer__phone" href="tel:+' + esc(c.whatsapp) + '">' + esc(c.phoneDisplay) + "</a>" +
      '<p>г. ' + esc(c.city) + ", " + esc(c.address) + "<br>" + esc(c.hours) + "</p>" +
      '<p class="footer__social"><a href="' + esc(c.instagram) + '" target="_blank" rel="noopener">' + icon("ig") + esc(c.instagramHandle) + "</a>" +
      '<a href="' + cart.whatsappUrl(c.whatsapp, "Здравствуйте!") + '" target="_blank" rel="noopener">' + icon("wa") + "WhatsApp</a></p></div>" +
      "</div>" +
      '<div class="footer__base"><span>© One Million, 2026</span><span>Цены и размеры — по каталогу SALE 2026–2027. Наличие уточняйте у менеджера.</span></div>' +
      "</div></footer>";
  }

  function updateCount() {
    var n = cart.totals(getCart(), products).count;
    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      el.textContent = n;
      el.classList.toggle("is-empty", n === 0);
    });
  }

  function bindMenu() {
    var btn = document.querySelector(".header__burger");
    var menu = document.getElementById("mobile-nav");
    if (!btn || !menu) return;
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      btn.innerHTML = icon(open ? "close" : "menu") + "<span>" + (open ? "Закрыть" : "Меню") + "</span>";
      menu.hidden = !open;
      document.body.classList.toggle("menu-open", open);
      root.dispatchEvent(new Event("scroll"));
    });
  }

  /* Smart header: clear over the hero, hides on scroll down, returns on scroll up. */
  var HIDE_AFTER = 160;
  function bindHeader() {
    var header = document.querySelector(".header");
    var phone = root.matchMedia("(max-width: 760px)");
    if (!header) return;
    /* A page may ask for the clear header over its opening photo on phones only. */
    function heroEl() {
      return document.querySelector(".hero") || (phone.matches ? document.querySelector("[data-over-hero]") : null);
    }
    var lastY = root.scrollY;
    var ticking = false;
    function update() {
      ticking = false;
      var y = root.scrollY;
      var pinned = document.body.classList.contains("menu-open") || document.body.classList.contains("drawer-open");
      var hero = heroEl();
      var heroEnd = hero ? hero.offsetTop + hero.offsetHeight - header.offsetHeight : 0;
      header.classList.toggle("header--over", Boolean(hero) && y < heroEnd && !pinned);
      if (Math.abs(y - lastY) > 4 || pinned) {
        header.classList.toggle("header--hidden", !pinned && y > lastY && y > HIDE_AFTER);
        lastY = y;
      }
    }
    root.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; root.requestAnimationFrame(update); }
    }, { passive: true });
    header.addEventListener("focusin", function () { header.classList.remove("header--hidden"); });
    phone.addEventListener("change", update);
    update();
  }

  var toastTimer;
  function toast(html) {
    var el = document.querySelector(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.innerHTML = html;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 3500);
  }

  function mountLayout(active) {
    document.body.insertAdjacentHTML("afterbegin", headerHtml(active));
    document.body.insertAdjacentHTML("beforeend", footerHtml());
    bindMenu();
    bindHeader();
    updateCount();
    onCartChange(updateCount);
    root.addEventListener("storage", function (e) { if (e.key === cart.STORAGE_KEY) updateCount(); });
  }

  /* Horizontal rail with prev/next buttons (user-driven only, no autoplay). */
  function bindRail(section) {
    var track = section.querySelector(".rail__track");
    var prev = section.querySelector("[data-rail-prev]");
    var next = section.querySelector("[data-rail-next]");
    if (!track || !prev || !next) return;
    function step(dir) { track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: "smooth" }); }
    var bar = document.createElement("div");
    bar.className = "rail__progress";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = "<span></span>";
    track.insertAdjacentElement("afterend", bar);
    function sync() {
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
      var share = track.scrollWidth ? track.clientWidth / track.scrollWidth : 1;
      var pos = track.scrollWidth > track.clientWidth ? track.scrollLeft / (track.scrollWidth - track.clientWidth) : 0;
      bar.style.setProperty("--share", share.toFixed(3));
      bar.style.setProperty("--pos", pos.toFixed(3));
    }
    prev.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    track.addEventListener("scroll", sync, { passive: true });
    root.addEventListener("resize", sync);
    sync();
  }

  /* Every WhatsApp hand-off goes through here, so demo mode can show the message instead of sending it. */
  function openWhatsApp(url) {
    if (OM.demo && OM.demo.isOn()) { OM.demo.showMessage(url); return; }
    root.open(url, "_blank", "noopener");
  }

  OM.ui = {
    openWhatsApp: openWhatsApp,
    esc: esc, icon: icon, products: products, byId: byId, groupOf: groupOf,
    getCart: getCart, setCart: setCart, onCartChange: onCartChange,
    productCard: productCard, priceHtml: priceHtml, badgeHtml: badgeHtml,
    mountLayout: mountLayout, toast: toast, bindRail: bindRail,
  };
})(this);
