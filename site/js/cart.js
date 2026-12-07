/* Cart: pure, immutable helpers + storage. Works as a browser global (OM.cart) and a Node module. */
(function (root) {
  "use strict";

  var STORAGE_KEY = "om-cart";
  var MAX_QTY = 20;

  /**
   * @typedef {{ id: string, size: string, qty: number }} CartLine
   * @typedef {{ id: string, page: number, name: string, subtitle: string, color: string,
   *             price: number, oldPrice: number|null }} Product
   */

  function clampQty(qty) {
    var n = Math.round(Number(qty) || 1);
    return Math.min(MAX_QTY, Math.max(1, n));
  }

  function sameLine(line, id, size) {
    return line.id === id && line.size === size;
  }

  /** @returns {CartLine[]} */
  function addItem(cart, item, qty) {
    if (!item || !item.id) throw new Error("addItem: product id is required");
    if (!item.size) throw new Error("addItem: size is required");
    var add = clampQty(qty === undefined ? 1 : qty);
    var exists = cart.some(function (l) { return sameLine(l, item.id, item.size); });
    if (!exists) return cart.concat([{ id: item.id, size: String(item.size), qty: add }]);
    return cart.map(function (l) {
      return sameLine(l, item.id, item.size) ? { id: l.id, size: l.size, qty: clampQty(l.qty + add) } : l;
    });
  }

  function setQty(cart, id, size, qty) {
    return cart.map(function (l) {
      return sameLine(l, id, size) ? { id: l.id, size: l.size, qty: clampQty(qty) } : l;
    });
  }

  function removeItem(cart, id, size) {
    return cart.filter(function (l) { return !sameLine(l, id, size); });
  }

  function indexProducts(products) {
    return products.reduce(function (acc, p) { acc[p.id] = p; return acc; }, {});
  }

  /** Lines joined with their product; lines whose product no longer exists are dropped. */
  function resolve(cart, products) {
    var byId = indexProducts(products);
    return cart
      .filter(function (l) { return byId[l.id]; })
      .map(function (l) { return { line: l, product: byId[l.id] }; });
  }

  function totals(cart, products) {
    return resolve(cart, products).reduce(function (acc, r) {
      var old = r.product.oldPrice || r.product.price;
      return {
        count: acc.count + r.line.qty,
        sum: acc.sum + r.product.price * r.line.qty,
        saving: acc.saving + (old - r.product.price) * r.line.qty,
      };
    }, { count: 0, sum: 0, saving: 0 });
  }

  function isValidLine(l) {
    return l && typeof l.id === "string" && typeof l.size === "string" && l.size !== "" &&
      Number.isFinite(l.qty) && l.qty >= 1;
  }

  function loadCart(storage) {
    try {
      var raw = storage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidLine).map(function (l) {
        return { id: l.id, size: l.size, qty: clampQty(l.qty) };
      });
    } catch (err) {
      return [];
    }
  }

  function saveCart(storage, cart) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(cart));
      return true;
    } catch (err) {
      return false; // private mode / quota: the cart still works for this page view
    }
  }

  function formatPrice(value) {
    return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸";
  }

  function productTitle(p) {
    return [p.name, p.subtitle].filter(Boolean).join(" ");
  }

  function buildOrderText(cart, products, customer) {
    var rows = resolve(cart, products).map(function (r, i) {
      var p = r.product;
      var color = p.color ? ", " + p.color : "";
      return (i + 1) + ". " + productTitle(p) + color + " — размер " + r.line.size + " × " + r.line.qty +
        " = " + formatPrice(p.price * r.line.qty) + " (стр. " + p.page + ")";
    });
    var c = customer || {};
    var fields = [
      ["Имя", c.name], ["Телефон", c.phone], ["Получение", c.delivery],
      ["Город", c.city], ["Адрес", c.address], ["Комментарий", c.comment],
    ].filter(function (f) { return f[1] && String(f[1]).trim(); })
      .map(function (f) { return f[0] + ": " + String(f[1]).trim(); });
    return ["Здравствуйте! Новый заказ с сайта One Million:", ""]
      .concat(rows, ["", "Итого: " + formatPrice(totals(cart, products).sum), ""], fields)
      .join("\n");
  }

  /** Request to set items aside in the showroom: no prices or total, just what to bring out. */
  function buildFittingText(cart, products, customer) {
    var rows = resolve(cart, products).map(function (r, i) {
      var p = r.product;
      var color = p.color ? ", " + p.color : "";
      var qty = r.line.qty > 1 ? " × " + r.line.qty : "";
      return (i + 1) + ". " + productTitle(p) + color + " — размер " + r.line.size + qty + " (стр. " + p.page + ")";
    });
    var c = customer || {};
    var when = [c.day, c.time].filter(Boolean).join(", ");
    var fields = [["Когда", when], ["Имя", c.name], ["Телефон", c.phone], ["Комментарий", c.comment]]
      .filter(function (f) { return f[1] && String(f[1]).trim(); })
      .map(function (f) { return f[0] + ": " + String(f[1]).trim(); });
    return ["Здравствуйте! Хочу примерить в шоуруме One Million:", ""]
      .concat(rows, [""], fields, ["", "Пожалуйста, отложите эти вещи к моему приходу."])
      .join("\n");
  }

  var FITTING_LEAD_HOURS = 2;

  /** Whole-hour slots from max(openHour, earliestHour) up to the last hour before closing. */
  function fittingTimes(openHour, closeHour, earliestHour) {
    var out = [];
    for (var h = Math.max(openHour, earliestHour || 0); h < closeHour; h++) out.push((h < 10 ? "0" : "") + h + ":00");
    return out;
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  /** Next `count` days for a fitting; today is skipped when closing is less than the lead time away. */
  function fittingDays(now, count, closeHour) {
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var offset = now.getHours() + FITTING_LEAD_HOURS >= closeHour ? 1 : 0;
    var days = [];
    for (var i = 0; i < count; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset + i);
      var diff = offset + i;
      var date = d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
      var week = d.toLocaleDateString("ru-RU", { weekday: "short" });
      var name = diff === 0 ? "Сегодня" : diff === 1 ? "Завтра" : week.charAt(0).toUpperCase() + week.slice(1);
      days.push({
        value: d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()),
        label: name + ", " + date,
        today: diff === 0,
      });
    }
    return days;
  }

  function whatsappUrl(phone, text) {
    return "https://wa.me/" + String(phone).replace(/\D/g, "") + "?text=" + encodeURIComponent(text);
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY, addItem: addItem, setQty: setQty, removeItem: removeItem,
    resolve: resolve, totals: totals, loadCart: loadCart, saveCart: saveCart,
    formatPrice: formatPrice, productTitle: productTitle, buildOrderText: buildOrderText,
    buildFittingText: buildFittingText, fittingTimes: fittingTimes, fittingDays: fittingDays, FITTING_LEAD_HOURS: FITTING_LEAD_HOURS,
    whatsappUrl: whatsappUrl,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.OM = root.OM || {};
    root.OM.cart = api;
  }
})(this);
