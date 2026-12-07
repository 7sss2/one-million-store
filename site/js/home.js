/* Home: product rails, contacts from config; motion comes from motion.js. */
(function (root) {
  "use strict";
  var OM = root.OM;
  var ui = OM.ui;
  var RAIL_SIZE = 12;
  var SALE_MIN_DISCOUNT = 40;

  function renderRails() {
    var fresh = ui.products.filter(function (p) { return p.isNew; }).slice(0, RAIL_SIZE);
    var sale = ui.products
      .filter(function (p) { return (p.discount || 0) >= SALE_MIN_DISCOUNT; })
      .sort(function (a, b) { return b.discount - a.discount; })
      .slice(0, RAIL_SIZE);
    document.querySelector("[data-new]").innerHTML = fresh.map(ui.productCard).join("");
    document.querySelector("[data-sale]").innerHTML = sale.map(ui.productCard).join("");
    document.querySelectorAll("[data-rail]").forEach(ui.bindRail);
  }

  function fillContacts() {
    var c = OM.config;
    var set = function (key, fn) { document.querySelectorAll('[data-cfg="' + key + '"]').forEach(fn); };
    set("address-full", function (el) { el.textContent = "г. " + c.city + ", " + c.address; });
    set("hours", function (el) { el.textContent = c.hours; });
    set("phone", function (el) {
      el.innerHTML = '<a class="link" href="tel:+' + ui.esc(c.whatsapp) + '">' + ui.esc(c.phoneDisplay) + "</a>";
    });
    set("map", function (el) { el.href = c.mapUrl; });
    set("instagram", function (el) { el.href = c.instagram; });
  }

  ui.mountLayout("");
  OM.fx.bindSplits();
  renderRails();
  OM.fx.staggerCards(document.querySelector("[data-new]"));
  OM.fx.staggerCards(document.querySelector("[data-sale]"));
  fillContacts();
  OM.motion.bindReveal();
  OM.motion.bindParallax();
  OM.motion.bindSlides(document.querySelector(".hero"), ".hero__img", ".hero__bars span");
})(this);
