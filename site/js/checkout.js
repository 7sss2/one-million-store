(function (root) {
  "use strict";
  var OM = root.OM;
  var ui = OM.ui;
  var cart = OM.cart;
  var PICKUP = OM.config.deliveryOptions[0];
  var CITY_DELIVERY = OM.config.deliveryOptions[1];
  var PHONE_RE = /^7\d{10}$/;

  ui.mountLayout("");
  var $ = function (sel) { return document.querySelector(sel); };
  var form = $("[data-form]");
  var nameInput = document.getElementById("f-name"); // form.name would be the form attribute, not the field

  function lineHtml(r) {
    var p = r.product, l = r.line;
    var key = 'data-id="' + ui.esc(l.id) + '" data-size="' + ui.esc(l.size) + '"';
    return '<article class="line">' +
      '<a class="line__img" href="product.html?id=' + ui.esc(p.id) + '"><img src="' + ui.esc(p.images[0]) + '" alt="' + ui.esc(p.name) + '"></a>' +
      '<div class="line__info"><a class="line__name link" href="product.html?id=' + ui.esc(p.id) + '">' + ui.esc(cart.productTitle(p)) + "</a>" +
      '<span class="line__meta">' + ui.esc(p.color) + " · размер " + ui.esc(l.size) + "</span>" + ui.priceHtml(p) + "</div>" +
      '<div class="qty" role="group" aria-label="Количество">' +
      '<button type="button" ' + key + ' data-step="-1" aria-label="Уменьшить"' + (l.qty <= 1 ? " disabled" : "") + ">−</button>" +
      '<output aria-live="polite">' + l.qty + "</output>" +
      '<button type="button" ' + key + ' data-step="1" aria-label="Увеличить">+</button></div>' +
      '<b class="line__sum">' + cart.formatPrice(p.price * l.qty) + "</b>" +
      '<button class="line__remove" type="button" ' + key + ' data-remove aria-label="Удалить ' + ui.esc(p.name) + '">' + ui.icon("close") + "</button>" +
      "</article>";
  }

  function render() {
    var current = ui.getCart();
    var rows = cart.resolve(current, ui.products);
    var t = cart.totals(current, ui.products);
    var empty = rows.length === 0;
    $("[data-empty]").hidden = !empty || !$("[data-done]").hidden;
    $("[data-checkout]").hidden = empty;
    $("[data-count]").textContent = empty ? "" : t.count + " шт. на " + cart.formatPrice(t.sum);
    $("[data-lines]").innerHTML = rows.map(lineHtml).join("");
    $("[data-sum-count]").textContent = t.count;
    $("[data-sum-saving]").textContent = "−" + cart.formatPrice(t.saving);
    $("[data-saving-row]").hidden = t.saving === 0;
    $("[data-sum-total]").textContent = cart.formatPrice(t.sum);
  }

  function renderDelivery() {
    $("[data-delivery]").innerHTML = OM.config.deliveryOptions.map(function (opt, i) {
      return '<label class="radio"><input type="radio" name="delivery" value="' + ui.esc(opt) + '"' + (i === 0 ? " checked" : "") +
        "><span>" + ui.esc(opt) + "</span></label>";
    }).join("");
  }

  function syncDeliveryFields() {
    var mode = form.delivery.value;
    var fitting = isFitting();
    $("[data-address-field]").hidden = fitting || mode === PICKUP;
    $("[data-city-field]").hidden = fitting || mode === PICKUP || mode === CITY_DELIVERY;
  }

  /* Fitting mode: the same lines are set aside in the showroom instead of being ordered. */
  var MODE_TEXT = {
    order: { title: "Оформление", submit: "Отправить заказ в WhatsApp", done: "Заказ готов к отправке",
      note: "Откроется WhatsApp с готовым сообщением. Менеджер подтвердит наличие размеров, оплату и сроки доставки." },
    fitting: { title: "Примерка в шоуруме", submit: "Отложить к примерке", done: "Заявка на примерку готова к отправке",
      note: "Откроется WhatsApp с готовым сообщением. Менеджер подтвердит, что вещи отложены, и будет ждать вас." },
  };
  var days = [];

  function isFitting() { return form.mode.value === "fitting"; }

  function renderDays() {
    days = cart.fittingDays(new Date(), 7, OM.config.closeHour);
    form.day.innerHTML = days.map(function (d, i) {
      return '<option value="' + i + '">' + ui.esc(d.label) + "</option>";
    }).join("");
    renderTimes();
  }

  function renderTimes() {
    var day = days[Number(form.day.value)] || days[0];
    var earliest = day && day.today ? new Date().getHours() + cart.FITTING_LEAD_HOURS : 0;
    var keep = form.time.value;
    var slots = cart.fittingTimes(OM.config.openHour, OM.config.closeHour, earliest);
    form.time.innerHTML = slots.map(function (t) {
      return '<option' + (t === keep ? " selected" : "") + ">" + t + "</option>";
    }).join("");
  }

  function syncMode() {
    var fitting = isFitting();
    var text = MODE_TEXT[fitting ? "fitting" : "order"];
    document.querySelectorAll("[data-fitting-only]").forEach(function (el) { el.hidden = !fitting; });
    document.querySelectorAll("[data-order-only]").forEach(function (el) { el.hidden = fitting; });
    $("[data-order-title]").textContent = text.title;
    $("[data-submit-label]").textContent = text.submit;
    $("[data-order-note]").textContent = text.note;
    $("[data-done-title]").textContent = text.done;
    syncDeliveryFields();
  }

  function normalizePhone(value) {
    var digits = String(value).replace(/\D/g, "");
    if (digits.length === 11 && digits[0] === "8") digits = "7" + digits.slice(1);
    if (digits.length === 10) digits = "7" + digits;
    return digits;
  }

  function prettyPhone(d) {
    return "+" + d[0] + " " + d.slice(1, 4) + " " + d.slice(4, 7) + " " + d.slice(7, 9) + " " + d.slice(9, 11);
  }

  function setError(input, message) {
    var err = document.getElementById(input.id + "-err");
    input.setAttribute("aria-invalid", message ? "true" : "false");
    if (message) input.setAttribute("aria-describedby", err.id); else input.removeAttribute("aria-describedby");
    err.hidden = !message;
    return !message;
  }

  function validate() {
    var mode = form.delivery.value;
    var checks = [
      setError(nameInput, nameInput.value.trim().length < 2 ? "Укажите имя" : ""),
      setError(form.phone, PHONE_RE.test(normalizePhone(form.phone.value)) ? "" : "Номер в формате +7 7XX XXX XX XX"),
      setError(form.city, !$("[data-city-field]").hidden && !form.city.value.trim() ? "Укажите город" : ""),
      setError(form.address, !$("[data-address-field]").hidden && form.address.value.trim().length < 5 ? "Укажите улицу и дом" : ""),
    ];
    var firstBad = [nameInput, form.phone, form.city, form.address].find(function (el, i) { return !checks[i]; });
    if (firstBad) firstBad.focus();
    return !firstBad && mode;
  }

  function customer() {
    var mode = form.delivery.value;
    return {
      name: nameInput.value, phone: prettyPhone(normalizePhone(form.phone.value)), delivery: mode,
      city: mode === PICKUP ? "" : (mode === CITY_DELIVERY ? OM.config.city : form.city.value),
      address: mode === PICKUP ? "" : form.address.value, comment: form.comment.value,
    };
  }

  $("[data-lines]").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-id]");
    if (!b) return;
    var current = ui.getCart();
    var line = current.find(function (l) { return l.id === b.dataset.id && l.size === b.dataset.size; });
    if (!line) return;
    var next = b.hasAttribute("data-remove")
      ? cart.removeItem(current, line.id, line.size)
      : cart.setQty(current, line.id, line.size, line.qty + Number(b.dataset.step));
    ui.setCart(next);
    render();
  });

  form.addEventListener("change", function (e) {
    if (e.target.name === "delivery") syncDeliveryFields();
    if (e.target.name === "mode") syncMode();
    if (e.target.name === "day") renderTimes();
  });
  form.addEventListener("input", function (e) {
    if (e.target.getAttribute("aria-invalid") === "true") setError(e.target, "");
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) return;
    var c = customer();
    var text = isFitting()
      ? cart.buildFittingText(ui.getCart(), ui.products, {
          name: c.name, phone: c.phone, comment: c.comment,
          day: (days[Number(form.day.value)] || {}).label, time: form.time.value,
        })
      : cart.buildOrderText(ui.getCart(), ui.products, c);
    var url = cart.whatsappUrl(OM.config.whatsapp, text);
    ui.openWhatsApp(url);
    $("[data-done-link]").href = url;
    $("[data-done-text]").textContent = text;
    if (OM.demo && OM.demo.isOn()) {
      $("[data-done-note]").textContent = "Демо-версия: сообщение не отправлено. Ниже текст, который в рабочей версии ушёл бы менеджеру в WhatsApp.";
    }
    $("[data-checkout]").hidden = true;
    $("[data-done]").hidden = false;
    $("[data-done]").scrollIntoView({ block: "start" });
  });

  $("[data-clear]").addEventListener("click", function () {
    ui.setCart([]);
    $("[data-done]").hidden = true;
    render();
  });

  renderDelivery();
  renderDays();
  if (root.location.hash === "#fitting") form.mode.value = "fitting";
  syncMode();
  render();
  if (root.location.hash === "#fitting" && !$("[data-checkout]").hidden) form.scrollIntoView({ block: "start" });
  root.addEventListener("storage", function (e) { if (e.key === cart.STORAGE_KEY) render(); });
})(this);
