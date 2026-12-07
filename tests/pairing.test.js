const test = require("node:test");
const assert = require("node:assert/strict");
const products = require("../site/data/products.json");
const pairing = require("../site/js/pairing.js");

const byId = (id) => products.find((p) => p.id === id);
const ids = (list) => list.map((p) => p.id);

test("a product from a photographed look is paired with the rest of that look first", () => {
  const out = pairing.pairFor(byId("p205"), products, 3);
  assert.deepEqual(ids(out).slice(0, 2), ["p010", "p057"]);
  assert.equal(out.length, 3);
  assert.ok(!ids(out).includes("p205"), "never pairs a product with itself");
});

test("outfitFor returns the lookbook chapter that shows the product", () => {
  assert.equal(pairing.outfitFor("p192").href, "lookbook.html#look-2");
  assert.equal(pairing.outfitFor("p999"), null);
});

test("a product outside the looks gets items from complementary categories only", () => {
  const knit = byId("p004");
  const out = pairing.pairFor(knit, products, 3);
  assert.equal(out.length, 3);
  assert.ok(out.every((p) => p.category !== knit.category), "no second cardigan");
  assert.ok(out.every((p) => p.sizes.length > 0), "only items with sizes in stock");
  assert.equal(new Set(ids(out)).size, 3, "no duplicates");
});

test("pairing is stable for the same product", () => {
  const a = ids(pairing.pairFor(byId("p189"), products, 3));
  const b = ids(pairing.pairFor(byId("p189"), products, 3));
  assert.deepEqual(a, b);
});

test("every product in the catalog gets at least two suggestions", () => {
  const short = products.filter((p) => pairing.pairFor(p, products, 3).length < 2).map((p) => p.id);
  assert.deepEqual(short, []);
});
