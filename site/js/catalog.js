(function (root) {
  "use strict";
  var OM = root.OM;
  var ui = OM.ui;

  /** Filter state lives in the URL so a filtered list can be shared. */
  function readState() {
    var q = new URLSearchParams(root.location.search);
    var g = OM.groups.find(function (x) { return x.slug === q.get("g"); });
    return {
      group: g ? g.slug : "",
      cat: q.get("c") || "",
      size: q.get("size") || "",
      sale: q.get("sale") === "1",
      fresh: q.get("new") === "1",
      sort: q.get("sort") || "",
    };
  }

  function writeState(state) {
    var q = new URLSearchParams();
    if (state.group) q.set("g", state.group);
    if (state.cat) q.set("c", state.cat);
    if (state.size) q.set("size", state.size);
    if (state.sale) q.set("sale", "1");
    if (state.fresh) q.set("new", "1");
    if (state.sort) q.set("sort", state.sort);
    var qs = q.toString();
    root.history.replaceState(null, "", "catalog.html" + (qs ? "?" + qs : ""));
  }

  function groupBySlug(slug) {
    return OM.groups.find(function (g) { return g.slug === slug; });
  }

  function inScope(state) {
    var g = groupBySlug(state.group);
    return ui.products.filter(function (p) {
      if (g && g.cats.indexOf(p.category) === -1) return false;
      if (state.cat && p.category !== state.cat) return false;
      if (state.sale && !p.discount) return false;
      if (state.fresh && !p.isNew) return false;
      return true;
    });
  }

  var SORTS = {
    "price-asc": function (a, b) { return a.price - b.price; },
    "price-desc": function (a, b) { return b.price - a.price; },
    discount: function (a, b) { return (b.discount || 0) - (a.discount || 0); },
  };

  function visible(state) {
    var list = inScope(state).filter(function (p) { return !state.size || p.sizes.indexOf(state.size) !== -1; });
    return SORTS[state.sort] ? list.slice().sort(SORTS[state.sort]) : list;
  }

  function sizeOrder(a, b) { return Number(a) - Number(b); }

  function chip(label, active, data) {
    return '<button type="button" class="chip' + (active ? " is-on" : "") + '" aria-pressed="' + active + '" ' + data + ">" +
      ui.esc(label) + "</button>";
  }

  function titleFor(state) {
    var g = groupBySlug(state.group);
    if (state.cat) return OM.categoryTitles[state.cat];
    if (g) return g.title;
    if (state.fresh) return "Новинки";
    if (state.sale) return "Скидки";
    return "Каталог";
  }

  function render(state) {
    var g = groupBySlug(state.group);
    var groupChips = chip("Все", !state.group, 'data-group=""') + OM.groups.map(function (x) {
      return chip(x.title, state.group === x.slug, 'data-group="' + x.slug + '"');
    }).join("");
    if (g && g.cats.length > 1) {
      groupChips += '<span class="chips__sep" aria-hidden="true"></span>' + chip("Все " + g.title.toLowerCase(), !state.cat, 'data-cat=""') +
        g.cats.filter(function (c) { return ui.products.some(function (p) { return p.category === c; }); })
          .map(function (c) { return chip(OM.categoryTitles[c], state.cat === c, 'data-cat="' + c + '"'); }).join("");
    }
    document.querySelector("[data-groups]").innerHTML = groupChips;

    var sizes = inScope(state).reduce(function (acc, p) {
      p.sizes.forEach(function (s) { if (acc.indexOf(s) === -1) acc.push(s); });
      return acc;
    }, []).sort(sizeOrder);
    document.querySelector("[data-sizes]").innerHTML = chip("Любой", !state.size, 'data-size=""') +
      sizes.map(function (s) { return chip(s, state.size === s, 'data-size="' + s + '"'); }).join("");

    var list = visible(state);
    var title = titleFor(state);
    document.querySelector("[data-title]").textContent = title;
    document.querySelector("[data-crumb]").textContent = title;
    document.title = title + " — One Million, Астана";
    document.querySelector("[data-count]").textContent = list.length + " " + plural(list.length);
    document.querySelector("[data-grid]").innerHTML = list.map(ui.productCard).join("");
    document.querySelector("[data-empty]").hidden = list.length > 0;
    document.querySelector("[data-sale]").checked = state.sale;
    document.querySelector("[data-sort]").value = state.sort;
  }

  function plural(n) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return "товар";
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "товара";
    return "товаров";
  }

  function update(patch) {
    state = Object.assign({}, state, patch);
    writeState(state);
    OM.fx.reflow(document.querySelector("[data-grid]"), function () { render(state); });
  }

  var state = readState();
  ui.mountLayout(state.group);
  render(state);
  OM.fx.staggerCards(document.querySelector("[data-grid]"));

  document.querySelector(".filters").addEventListener("click", function (e) {
    var b = e.target.closest("button.chip");
    if (!b) return;
    if (b.hasAttribute("data-group")) update({ group: b.dataset.group, cat: "", size: "" });
    else if (b.hasAttribute("data-cat")) update({ cat: b.dataset.cat, size: "" });
    else if (b.hasAttribute("data-size")) update({ size: b.dataset.size });
  });
  document.querySelector("[data-sale]").addEventListener("change", function (e) { update({ sale: e.target.checked }); });
  document.querySelector("[data-sort]").addEventListener("change", function (e) { update({ sort: e.target.value }); });
})(this);
