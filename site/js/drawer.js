/* Side cart drawer: opens from the header bag and after "add to cart". */
(function (root) {
  "use strict";
  var OM = root.OM;
  var ui = OM.ui;
  var cart = OM.cart;
  var el, panel, lastFocus;
  var wanted = false;

  function lineHtml(r) {
    var p = r.product, l = r.line;
    var key = ui.esc(p.id) + "|" + ui.esc(l.size);
    return '<li class="dline" data-key="' + key + '">' +
      '<a class="dline__media" href="product.html?id=' + ui.esc(p.id) + '"><img src="' + ui.esc(p.images[0]) + '" alt=""></a>' +
      '<div class="dline__body">' +
      '<a class="dline__title" href="product.html?id=' + ui.esc(p.id) + '">' + ui.esc(cart.productTitle(p)) + "</a>" +
      '<span class="dline__meta">' + ui.esc(p.color) + " · размер " + ui.esc(l.size) + "</span>" +
      '<div class="dline__row"><div class="qty" role="group" aria-label="Количество">' +
      '<button type="button" data-qty="-1" aria-label="Меньше">−</button><span>' + l.qty + "</span>" +
      '<button type="button" data-qty="1" aria-label="Больше">+</button></div>' +
      '<b class="dline__sum">' + cart.formatPrice(p.price * l.qty) + "</b></div>" +
      '<button class="dline__remove" type="button" data-remove>Удалить</button></div></li>';
  }

  function render() {
    var rows = cart.resolve(ui.getCart(), ui.products);
    var t = cart.totals(ui.getCart(), ui.products);
    el.querySelector("[data-drawer-count]").textContent = t.count ? "(" + t.count + ")" : "";
    var body = el.querySelector("[data-drawer-body]");
    var foot = el.querySelector("[data-drawer-foot]");
    if (!rows.length) {
      body.innerHTML = '<div class="drawer__empty"><p>В корзине пока пусто.</p>' +
        '<a class="btn" href="catalog.html">Перейти в каталог</a></div>';
      foot.hidden = true;
      return;
    }
    body.innerHTML = '<ul class="drawer__list">' + rows.map(lineHtml).join("") + "</ul>";
    foot.hidden = false;
    el.querySelector("[data-drawer-total]").textContent = cart.formatPrice(t.sum);
  }

  function build() {
    el = document.createElement("div");
    el.className = "drawer";
    el.hidden = true;
    el.innerHTML = '<div class="drawer__scrim" data-close></div>' +
      '<aside class="drawer__panel" role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabindex="-1">' +
      '<div class="drawer__head"><h2 id="drawer-title">Корзина <span data-drawer-count></span></h2>' +
      '<button class="drawer__close" type="button" data-close aria-label="Закрыть корзину">' + ui.icon("close") + "</button></div>" +
      '<div class="drawer__body" data-drawer-body></div>' +
      '<div class="drawer__foot" data-drawer-foot><dl class="drawer__total"><dt>Итого</dt><dd data-drawer-total></dd></dl>' +
      '<p class="drawer__note">Менеджер подтвердит наличие размера в WhatsApp. Можно не заказывать сразу, а отложить вещи к примерке в шоуруме.</p>' +
      '<a class="btn btn--block" href="cart.html">Оформить заказ</a>' +
      '<a class="btn btn--ghost btn--block" href="cart.html#fitting">Отложить к примерке</a>' +
      '<button class="link label drawer__more" type="button" data-close>Продолжить покупки</button></div></aside>';
    document.body.appendChild(el);
    panel = el.querySelector(".drawer__panel");

    el.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) { close(); return; }
      var line = e.target.closest("[data-key]");
      if (!line) return;
      var parts = line.dataset.key.split("|");
      var current = ui.getCart().find(function (l) { return l.id === parts[0] && l.size === parts[1]; });
      if (!current) return;
      var step = e.target.closest("[data-qty]");
      if (step) ui.setCart(cart.setQty(ui.getCart(), parts[0], parts[1], current.qty + Number(step.dataset.qty)));
      if (e.target.closest("[data-remove]")) ui.setCart(cart.removeItem(ui.getCart(), parts[0], parts[1]));
    });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
      if (e.key === "Tab") trapFocus(e);
    });
    ui.onCartChange(function () { if (!el.hidden) render(); });
  }

  function trapFocus(e) {
    var items = panel.querySelectorAll("a[href], button:not([disabled])");
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function open() {
    if (!el) build();
    render();
    lastFocus = document.activeElement;
    el.hidden = false;
    wanted = true;
    document.body.classList.add("drawer-open");
    requestAnimationFrame(function () {
      if (!wanted) return;
      el.classList.add("is-open");
      panel.focus();
    });
  }

  function close() {
    if (!el || el.hidden) return;
    wanted = false;
    el.classList.remove("is-open");
    document.body.classList.remove("drawer-open");
    setTimeout(function () { if (!wanted) el.hidden = true; }, 450);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* Header bag opens the drawer instead of leaving the page. */
  document.addEventListener("click", function (e) {
    var bag = e.target.closest(".header__cart");
    if (!bag || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open();
  });

  OM.drawer = { open: open, close: close };
})(this);
