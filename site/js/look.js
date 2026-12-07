/* Shop the look: hotspots on a photo select a catalog item; pick a size and add it to the cart. */
(function (root) {
  "use strict";
  var OM = root.OM;
  var ui = OM.ui;
  var cart = OM.cart;

  function itemHtml(p, i) {
    return '<button class="look__item" type="button" role="tab" aria-selected="false" data-pick="' + ui.esc(p.id) + '">' +
      '<span class="look__no">' + (i + 1) + "</span>" +
      '<span class="look__thumb"><img src="' + ui.esc(p.images[0]) + '" alt="" loading="lazy"></span>' +
      '<span class="look__name">' + ui.esc(cart.productTitle(p)) + "<small>" + ui.esc(p.color) + "</small></span>" +
      ui.priceHtml(p) + "</button>";
  }

  function detailHtml(p, group) {
    var sizes = p.sizes.map(function (s, i) {
      var id = group + "-" + p.id + "-" + i;
      return '<input class="visually-hidden" type="radio" name="' + group + '" id="' + id + '" value="' + ui.esc(s) + '">' +
        '<label class="look__size" for="' + id + '">' + ui.esc(s) + "</label>";
    }).join("");
    return '<fieldset class="look__sizes"><legend class="label">Размер</legend><div>' + sizes + "</div></fieldset>" +
      '<p class="look__error" data-look-error hidden>Выберите размер</p>' +
      '<div class="look__actions"><button class="btn" type="button" data-look-add>' + ui.icon("bag") + "В корзину</button>" +
      '<a class="link label" href="product.html?id=' + ui.esc(p.id) + '">Подробнее о вещи</a></div>';
  }

  var PHONE = root.matchMedia("(max-width: 760px)");

  /* Phone: the chosen item opens in a sheet from the bottom instead of below the photo. */
  function sheetHtml() {
    return '<div class="look-sheet" hidden><div class="look-sheet__scrim" data-sheet-close></div>' +
      '<div class="look-sheet__panel" role="dialog" aria-modal="true" aria-label="Вещь из образа" tabindex="-1">' +
      '<span class="look-sheet__grip" aria-hidden="true"></span>' +
      '<button class="look-sheet__close" type="button" data-sheet-close aria-label="Закрыть">' + ui.icon("close") + "</button>" +
      '<div class="look-sheet__body" data-sheet-body></div></div></div>';
  }

  function sheetHead(p) {
    return '<a class="look-sheet__item" href="product.html?id=' + ui.esc(p.id) + '">' +
      '<span class="look__thumb"><img src="' + ui.esc(p.images[0]) + '" alt=""></span>' +
      '<span class="look__name">' + ui.esc(cart.productTitle(p)) + "<small>" + ui.esc(p.color) + "</small></span>" +
      ui.priceHtml(p) + "</a>";
  }

  function bind(section, index) {
    var group = "look-size-" + index;
    section.insertAdjacentHTML("beforeend", sheetHtml());
    var sheet = section.querySelector(".look-sheet");
    var sheetBody = sheet.querySelector("[data-sheet-body]");
    var lastFocus = null;
    var sheetWanted = false;

    function openSheet(p) {
      sheetBody.innerHTML = sheetHead(p) + '<div data-look-detail>' + detailHtml(p, group + "-s") + "</div>";
      lastFocus = document.activeElement;
      sheet.hidden = false;
      sheetWanted = true;
      document.body.classList.add("sheet-open");
      root.requestAnimationFrame(function () {
        if (!sheetWanted) return;
        sheet.classList.add("is-open");
        sheet.querySelector(".look-sheet__panel").focus();
      });
    }

    function closeSheet() {
      if (sheet.hidden) return;
      sheetWanted = false;
      sheet.classList.remove("is-open");
      document.body.classList.remove("sheet-open");
      root.setTimeout(function () { if (!sheetWanted) sheet.hidden = true; }, 420);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    sheet.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
    var spots = Array.prototype.slice.call(section.querySelectorAll("[data-spot]"));
    var items = spots.map(function (s) { return ui.byId(s.dataset.spot); }).filter(Boolean);
    if (!items.length) { section.hidden = true; return; }
    var list = section.querySelector("[data-look-items]");
    var detail = section.querySelector("[data-look-detail]");
    var current = null;
    list.innerHTML = items.map(itemHtml).join("");

    spots.forEach(function (s, i) { s.dataset.no = String(i + 1); s.style.setProperty("--n", i); });

    function select(id) {
      var p = ui.byId(id);
      if (!p) return;
      current = p;
      spots.forEach(function (s) { s.classList.toggle("is-on", s.dataset.spot === id); });
      list.querySelectorAll("[data-pick]").forEach(function (b) {
        b.setAttribute("aria-selected", String(b.dataset.pick === id));
      });
      detail.innerHTML = detailHtml(p, group);
      detail.classList.remove("is-swap");
      void detail.offsetWidth;
      detail.classList.add("is-swap");
    }

    section.addEventListener("click", function (e) {
      var pick = e.target.closest("[data-spot], [data-pick]");
      if (e.target.closest("[data-sheet-close]")) { closeSheet(); return; }
      if (pick) {
        select(pick.dataset.spot || pick.dataset.pick);
        if (PHONE.matches) openSheet(current);
        return;
      }
      if (!e.target.closest("[data-look-add]") || !current) return;
      var box = e.target.closest("[data-look-detail]");
      var chosen = box.querySelector("input[type=radio]:checked");
      box.querySelector("[data-look-error]").hidden = Boolean(chosen);
      if (!chosen) return;
      ui.setCart(cart.addItem(ui.getCart(), { id: current.id, size: chosen.value }));
      var photo = sheet.hidden ? list.querySelector('[aria-selected="true"] img') : sheet.querySelector(".look-sheet__item img");
      closeSheet();
      var fly = OM.fx ? OM.fx.flyToBag(photo) : Promise.resolve();
      if (OM.drawer) fly.then(OM.drawer.open);
    });

    select(items[0].id);
  }

  document.querySelectorAll("[data-look]").forEach(bind);
})(this);
