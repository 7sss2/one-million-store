(function (root) {
  "use strict";
  var OM = root.OM;
  var ui = OM.ui;
  var cart = OM.cart;
  var NO_SIZE = "уточнить у менеджера";

  var id = new URLSearchParams(root.location.search).get("id");
  var p = ui.byId(id);
  var group = p ? ui.groupOf(p.category) : null;
  ui.mountLayout(group ? group.slug : "");
  var mount = document.querySelector("[data-product]");

  if (!p) {
    mount.innerHTML = '<div class="empty"><h1>Товар не найден</h1><p>Возможно, его уже нет в каталоге.</p>' +
      '<a class="btn" href="catalog.html">Перейти в каталог</a></div>';
    return;
  }

  var title = cart.productTitle(p);
  document.title = title + " — " + cart.formatPrice(p.price) + " | One Million";

  function galleryHtml() {
    var thumbs = p.images.length > 1 ? '<div class="gallery__thumbs">' + p.images.map(function (src, i) {
      return '<button type="button" class="gallery__thumb' + (i === 0 ? " is-on" : "") + '" data-img="' + ui.esc(src) +
        '" aria-label="Фото ' + (i + 1) + '" aria-pressed="' + (i === 0) + '"><img src="' + ui.esc(src) + '" alt=""></button>';
    }).join("") + "</div>" : "";
    var swipe = '<div class="gallery__swipe" data-swipe>' + p.images.map(function (src, i) {
      return '<div class="gallery__slide"><img src="' + ui.esc(src) + '" alt="' + ui.esc(title + ", " + p.color + ", фото " + (i + 1)) + '"' +
        (i ? ' loading="lazy"' : "") + "></div>";
    }).join("") + "</div>" + (p.images.length > 1 ? '<div class="gallery__dots" aria-hidden="true">' +
      p.images.map(function (_, i) { return "<span" + (i === 0 ? ' class="is-on"' : "") + "></span>"; }).join("") + "</div>" : "");
    return '<div class="gallery">' + swipe + '<div class="gallery__main">' + ui.badgeHtml(p) +
      '<img data-main src="' + ui.esc(p.images[0]) + '" alt="' + ui.esc(title + ", " + p.color) + '" fetchpriority="high"></div>' + thumbs + "</div>";
  }

  function sizesHtml() {
    var sizes = p.sizes.length ? p.sizes : [NO_SIZE];
    return '<fieldset class="sizes"><legend>Размер' + (p.category === "shoes" ? " обуви" : "") + "</legend>" +
      '<div class="sizes__list">' + sizes.map(function (s) {
        return '<label class="size"><input type="radio" name="size" value="' + ui.esc(s) + '"' + (sizes.length === 1 ? " checked" : "") +
          "><span>" + ui.esc(s) + "</span></label>";
      }).join("") + "</div>" +
      '<p class="sizes__error" data-size-error hidden>Выберите размер</p></fieldset>';
  }

  function infoHtml() {
    var saving = p.oldPrice ? '<span class="pinfo__save">Экономия ' + cart.formatPrice(p.oldPrice - p.price) + "</span>" : "";
    var crumbs = '<nav class="crumbs" aria-label="Навигация"><a class="link" href="index.html">Главная</a><span aria-hidden="true">/</span>' +
      (group ? '<a class="link" href="catalog.html?g=' + group.slug + '">' + ui.esc(group.title) + '</a><span aria-hidden="true">/</span>' : "") +
      "<span>" + ui.esc(p.name) + "</span></nav>";
    return '<div class="pinfo">' + crumbs +
      '<h1 class="pinfo__title">' + ui.esc(p.name) + "</h1>" +
      (p.subtitle ? '<p class="pinfo__sub">' + ui.esc(p.subtitle) + "</p>" : "") +
      '<p class="pinfo__color">Цвет: <b>' + ui.esc(p.color) + "</b></p>" +
      '<div class="pinfo__price">' + ui.priceHtml(p) + saving + "</div>" +
      sizesHtml() +
      '<div class="pinfo__actions">' +
      '<button class="btn btn--block" type="button" data-add>' + ui.icon("bag") + "Добавить в корзину</button>" +
      '<button class="btn btn--wa btn--block" type="button" data-buy>' + ui.icon("wa") + "Купить в WhatsApp</button>" +
      '<button class="pinfo__fit link label" type="button" data-fit>Отложить к примерке в шоуруме</button></div>' +
      '<ul class="pinfo__notes">' +
      "<li>Наличие размера менеджер подтвердит в WhatsApp перед оплатой.</li>" +
      "<li>Отложим к примерке в шоуруме: г. " + ui.esc(OM.config.city) + ", " + ui.esc(OM.config.address) + ". Платить заранее не нужно.</li>" +
      "<li>Страница в каталоге SALE 2026–2027: " + p.page + ".</li></ul></div>";
  }

  /* "С чем носить": the photographed look this item is in, then items to complete it. */
  function pairHtml() {
    var items = OM.pairing ? OM.pairing.pairFor(p, ui.products, 3) : [];
    if (!items.length) return "";
    var look = OM.pairing.outfitFor(p.id);
    var lookTile = look ? '<a class="pw-look" href="' + ui.esc(look.href) + '">' +
      '<span class="pw-look__media"><img src="' + ui.esc(look.photo) + '" alt="' + ui.esc(look.title) + '" loading="lazy"></span>' +
      '<span class="pw-look__label">Смотреть образ целиком</span></a>' : "";
    return '<section class="pair-with" aria-labelledby="pair-title"><div class="shead"><h2 id="pair-title">С чем носить</h2></div>' +
      '<div class="pair-with__grid' + (look ? " has-look" : "") + '">' + lookTile + items.map(ui.productCard).join("") + "</div></section>";
  }

  mount.innerHTML = '<div class="pgrid">' + galleryHtml() + infoHtml() + "</div>" + pairHtml();
  OM.fx.nameProductPhoto(mount.querySelector("[data-main]"), mount.querySelector(".gallery__slide img"));
  OM.fx.staggerCards(mount.querySelector(".pair-with__grid"));

  /** The photo on screen now: the main one on desktop, the swiped-to slide on phones. */
  function shownPhoto() {
    var track = mount.querySelector("[data-swipe]");
    if (track && track.offsetParent) {
      var slides = track.querySelectorAll(".gallery__slide img");
      return slides[Math.round(track.scrollLeft / (track.clientWidth || 1))] || slides[0];
    }
    return mount.querySelector("[data-main]");
  }

  function chosenSize() {
    var el = mount.querySelector('input[name="size"]:checked');
    var error = mount.querySelector("[data-size-error]");
    error.hidden = Boolean(el);
    if (!el) mount.querySelector('input[name="size"]').focus();
    return el ? el.value : "";
  }

  mount.addEventListener("change", function (e) {
    if (e.target.name === "size") mount.querySelector("[data-size-error]").hidden = true;
  });

  mount.querySelector("[data-add]").addEventListener("click", function () {
    var size = chosenSize();
    if (!size) return;
    ui.setCart(cart.addItem(ui.getCart(), { id: p.id, size: size }));
    var triggers = [mount.querySelector("[data-add]"), buybar && buybar.querySelector("button")];
    if (OM.drawer) OM.fx.flyToBag(shownPhoto(), triggers).then(OM.drawer.open);
    else ui.toast("<span>" + ui.esc(p.name) + ", размер " + ui.esc(size) + ' — в корзине</span><a href="cart.html">Оформить</a>');
  });

  mount.querySelector("[data-fit]").addEventListener("click", function () {
    var size = chosenSize();
    if (!size) return;
    ui.setCart(cart.addItem(ui.getCart(), { id: p.id, size: size }));
    root.location.href = "cart.html#fitting";
  });

  mount.querySelector("[data-buy]").addEventListener("click", function () {
    var size = chosenSize();
    if (!size) return;
    var text = cart.buildOrderText([{ id: p.id, size: size, qty: 1 }], ui.products, {});
    ui.openWhatsApp(cart.whatsappUrl(OM.config.whatsapp, text));
  });

  mount.addEventListener("click", function (e) {
    var t = e.target.closest("[data-img]");
    if (!t) return;
    mount.querySelector("[data-main]").src = t.dataset.img;
    mount.querySelectorAll("[data-img]").forEach(function (b) {
      b.classList.toggle("is-on", b === t);
      b.setAttribute("aria-pressed", String(b === t));
    });
  });

  /* Phone: dots follow the swipe gallery; a buy bar sticks to the bottom once the main buttons scroll away. */
  var swipeTrack = mount.querySelector("[data-swipe]");
  var dots = mount.querySelectorAll(".gallery__dots span");
  if (swipeTrack && dots.length) {
    swipeTrack.addEventListener("scroll", function () {
      var i = Math.round(swipeTrack.scrollLeft / swipeTrack.clientWidth);
      dots.forEach(function (d, n) { d.classList.toggle("is-on", n === i); });
    }, { passive: true });
  }

  var buybar = document.createElement("div");
  buybar.className = "buybar";
  buybar.innerHTML = '<div class="buybar__info"><span class="buybar__name">' + ui.esc(p.name) + "</span>" + ui.priceHtml(p) + "</div>" +
    '<button class="btn" type="button">' + ui.icon("bag") + "В корзину</button>";
  document.body.appendChild(buybar);
  buybar.querySelector("button").addEventListener("click", function () {
    if (!mount.querySelector('input[name="size"]:checked')) {
      mount.querySelector(".sizes").scrollIntoView({ behavior: "smooth", block: "center" });
    }
    mount.querySelector("[data-add]").click();
  });
  if ("IntersectionObserver" in root) {
    new IntersectionObserver(function (entries) {
      var e = entries[0];
      buybar.classList.toggle("is-on", !e.isIntersecting && e.boundingClientRect.top < 0);
    }).observe(mount.querySelector(".pinfo__actions"));
  }

  var related = ui.products.filter(function (x) {
    return x.id !== p.id && group && group.cats.indexOf(x.category) !== -1;
  }).slice(0, 12);
  if (related.length) {
    var section = document.querySelector(".related");
    section.hidden = false;
    section.querySelector("[data-related]").innerHTML = related.map(ui.productCard).join("");
    OM.fx.staggerCards(section.querySelector("[data-related]"));
    ui.bindRail(section);
  }
})(this);
