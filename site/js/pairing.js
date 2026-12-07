/* "С чем носить": what to wear a product with. Photographed looks come first, then category rules. */
(function (root) {
  "use strict";

  /* Looks from the home page and the lookbook. Draft mapping: the manager should confirm the items. */
  var OUTFITS = [
    { ids: ["p205", "p010", "p057"], photo: "img/ig/ig-46.webp", href: "index.html#look", title: "Двубортный пиджак и водолазка" },
    { ids: ["p072", "p205", "p057"], photo: "img/ig/ig-06.webp", href: "lookbook.html#look-1", title: "Стёганая куртка и твид" },
    { ids: ["p192", "p052"], photo: "img/ig/ig-39.webp", href: "lookbook.html#look-2", title: "Вельвет и полевая куртка" },
    { ids: ["p200", "p051"], photo: "img/ig/ig-45.webp", href: "lookbook.html#look-3", title: "Шерстяной пиджак" },
  ];

  var KNIT = ["turtlenecks", "cardigans", "jersey", "pullovers"];
  var TOPS = ["polo", "tshirts", "longsleeves"];
  /* For each category: ordered slots, each a list of categories that can fill it. */
  var RULES = {
    jackets: [["trousers"], ["turtlenecks", "shirts"], ["shoes"]],
    suits: [["shirts", "turtlenecks"], ["shoes"], ["cardigans"]],
    outerwear: [["trousers"], KNIT, ["shoes"]],
    coats: [["trousers"], KNIT, ["shoes"]],
    vests: [["shirts"], ["trousers"], ["shoes"]],
    trousers: [["jackets"], ["turtlenecks", "shirts", "polo"], ["shoes"]],
    cardigans: [["trousers"], ["jackets", "outerwear"], ["shoes"]],
    turtlenecks: [["jackets"], ["trousers"], ["shoes"]],
    jersey: [["trousers"], ["jackets", "outerwear"], ["shoes"]],
    pullovers: [["trousers"], ["jackets", "outerwear"], ["shoes"]],
    polo: [["trousers"], ["cardigans", "jackets"], ["shoes"]],
    tshirts: [["trousers"], ["cardigans", "outerwear"], ["shoes"]],
    longsleeves: [["trousers"], ["cardigans", "outerwear"], ["shoes"]],
    shirts: [["jackets"], ["trousers"], ["shoes"]],
    shoes: [["trousers"], ["jackets"], ["turtlenecks"].concat(TOPS)],
  };
  var NEUTRAL = ["бежевый", "песочный", "молочный", "белый", "серый", "светло-серый", "графитовый",
    "тёмно-синий", "коричневый", "тёмно-коричневый", "чёрный"];

  function outfitFor(id) {
    return OUTFITS.find(function (o) { return o.ids.indexOf(id) !== -1; }) || null;
  }

  /* Stable index from the id, so a product always shows the same suggestions. */
  function seed(id) {
    return String(id).split("").reduce(function (acc, ch) { return (acc * 31 + ch.charCodeAt(0)) % 9973; }, 7);
  }

  function pickFrom(cats, product, products, taken, salt) {
    var pool = products.filter(function (p) {
      return cats.indexOf(p.category) !== -1 && p.sizes && p.sizes.length && p.id !== product.id && taken.indexOf(p.id) === -1;
    });
    var neutral = pool.filter(function (p) { return NEUTRAL.indexOf(p.color) !== -1; });
    var list = neutral.length ? neutral : pool;
    return list.length ? list[(seed(product.id) + salt) % list.length] : null;
  }

  /** Up to `count` products to wear with `product`. */
  function pairFor(product, products, count) {
    var limit = count || 3;
    var byId = {};
    products.forEach(function (p) { byId[p.id] = p; });
    var taken = [];
    OUTFITS.forEach(function (o) {
      if (o.ids.indexOf(product.id) === -1) return;
      o.ids.forEach(function (id) {
        if (id !== product.id && byId[id] && taken.indexOf(id) === -1) taken.push(id);
      });
    });
    var slots = RULES[product.category] || [];
    var round = 0;
    while (taken.length < limit && round < 2) {
      slots.forEach(function (cats, i) {
        if (taken.length >= limit) return;
        var hit = pickFrom(cats, product, products, taken, i + round * 7);
        if (hit) taken.push(hit.id);
      });
      round++;
    }
    return taken.slice(0, limit).map(function (id) { return byId[id]; });
  }

  var api = { OUTFITS: OUTFITS, outfitFor: outfitFor, pairFor: pairFor };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.OM = root.OM || {}; root.OM.pairing = api; }
})(this);
