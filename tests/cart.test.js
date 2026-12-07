const test = require("node:test");
const assert = require("node:assert/strict");
const cart = require("../site/js/cart.js");

const products = [
  { id: "p004", page: 4, name: "Кардиган zip", subtitle: "кашемировый", color: "серый", price: 38000, oldPrice: 85000 },
  { id: "p164", page: 164, name: "Джерси", subtitle: "Шелк+шерсть", color: "чёрный", price: 75000, oldPrice: null },
];

function memoryStorage(initial) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
  };
}

test("adding the same product and size twice increments quantity", () => {
  const once = cart.addItem([], { id: "p004", size: "52" });
  const twice = cart.addItem(once, { id: "p004", size: "52" });
  assert.deepEqual(twice, [{ id: "p004", size: "52", qty: 2 }]);
  assert.deepEqual(once, [{ id: "p004", size: "52", qty: 1 }], "original cart is not mutated");
});

test("same product in another size is a separate line", () => {
  const c = cart.addItem(cart.addItem([], { id: "p004", size: "52" }), { id: "p004", size: "54" });
  assert.equal(c.length, 2);
});

test("addItem refuses a line without a size", () => {
  assert.throws(() => cart.addItem([], { id: "p004", size: "" }), /size/);
});

test("setQty clamps to 1..20 and removeItem drops the line", () => {
  const c = cart.addItem([], { id: "p004", size: "52" });
  assert.equal(cart.setQty(c, "p004", "52", 0)[0].qty, 1);
  assert.equal(cart.setQty(c, "p004", "52", 99)[0].qty, 20);
  assert.deepEqual(cart.removeItem(c, "p004", "52"), []);
});

test("totals sums price, old price saving and count; unknown ids are skipped", () => {
  let c = cart.addItem([], { id: "p004", size: "52" }, 2);
  c = cart.addItem(c, { id: "p164", size: "50" });
  c = cart.addItem(c, { id: "gone", size: "50" });
  assert.deepEqual(cart.totals(c, products), { count: 3, sum: 151000, saving: 94000 });
});

test("loadCart returns [] for missing or corrupt storage and drops bad lines", () => {
  assert.deepEqual(cart.loadCart(memoryStorage({})), []);
  assert.deepEqual(cart.loadCart(memoryStorage({ "om-cart": "{oops" })), []);
  const s = memoryStorage({ "om-cart": JSON.stringify([{ id: "p004", size: "52", qty: 2 }, { id: 5 }]) });
  assert.deepEqual(cart.loadCart(s), [{ id: "p004", size: "52", qty: 2 }]);
});

test("saveCart round-trips through storage", () => {
  const s = memoryStorage({});
  cart.saveCart(s, [{ id: "p004", size: "52", qty: 1 }]);
  assert.deepEqual(cart.loadCart(s), [{ id: "p004", size: "52", qty: 1 }]);
});

test("buildOrderText lists lines with catalog page, sizes, sums and customer", () => {
  const c = cart.addItem(cart.addItem([], { id: "p004", size: "52" }, 2), { id: "p164", size: "50" });
  const text = cart.buildOrderText(c, products, {
    name: "Арман", phone: "+7 701 000 00 00", delivery: "Самовывоз из шоурума", city: "Астана", address: "", comment: "",
  });
  assert.match(text, /Новый заказ с сайта/);
  assert.match(text, /1\. Кардиган zip кашемировый, серый — размер 52 × 2 = 76 000 ₸ \(стр\. 4\)/);
  assert.match(text, /2\. Джерси Шелк\+шерсть, чёрный — размер 50 × 1 = 75 000 ₸ \(стр\. 164\)/);
  assert.match(text, /Итого: 151 000 ₸/);
  assert.match(text, /Имя: Арман/);
  assert.match(text, /Телефон: \+7 701 000 00 00/);
  assert.doesNotMatch(text, /Адрес:/, "empty fields are omitted");
});

test("whatsappUrl encodes the text for wa.me", () => {
  assert.equal(cart.whatsappUrl("77778999949", "Привет & 1"), "https://wa.me/77778999949?text=%D0%9F%D1%80%D0%B8%D0%B2%D0%B5%D1%82%20%26%201");
});

test("formatPrice groups thousands with a space and adds ₸", () => {
  assert.equal(cart.formatPrice(151000), "151 000 ₸");
  assert.equal(cart.formatPrice(1250000), "1 250 000 ₸");
});

test("buildFittingText asks to set lines aside with day, time and customer", () => {
  const c = cart.addItem(cart.addItem([], { id: "p004", size: "52" }), { id: "p164", size: "50" });
  const text = cart.buildFittingText(c, products, {
    name: "Арман", phone: "+7 701 000 00 00", day: "Сегодня, 6 декабря", time: "15:00", comment: "",
  });
  assert.match(text, /^Здравствуйте! Хочу примерить в шоуруме One Million:/);
  assert.match(text, /1\. Кардиган zip кашемировый, серый — размер 52 \(стр\. 4\)/);
  assert.match(text, /2\. Джерси Шелк\+шерсть, чёрный — размер 50 \(стр\. 164\)/);
  assert.match(text, /Когда: Сегодня, 6 декабря, 15:00/);
  assert.match(text, /Имя: Арман/);
  assert.match(text, /отложите эти вещи/);
  assert.doesNotMatch(text, /Итого/, "a fitting request has no total");
  assert.doesNotMatch(text, /Комментарий:/, "empty fields are omitted");
});

test("fittingTimes lists whole-hour slots before closing, from the earliest allowed hour", () => {
  assert.deepEqual(cart.fittingTimes(10, 21, 0), ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"]);
  assert.deepEqual(cart.fittingTimes(10, 21, 19), ["19:00", "20:00"]);
  assert.deepEqual(cart.fittingTimes(10, 21, 22), []);
});

test("fittingDays starts today, labels today and tomorrow, skips today when it is too late", () => {
  const morning = new Date(2026, 11, 6, 9, 30);
  const days = cart.fittingDays(morning, 7, 21);
  assert.equal(days.length, 7);
  assert.equal(days[0].value, "2026-12-06");
  assert.match(days[0].label, /^Сегодня, 6 декабря$/);
  assert.match(days[1].label, /^Завтра, 7 декабря$/);
  assert.equal(days[6].value, "2026-12-12");
  assert.equal(days[0].today, true);
  const evening = new Date(2026, 11, 6, 19, 30);
  assert.equal(cart.fittingDays(evening, 7, 21)[0].value, "2026-12-07", "less than two hours before closing: start tomorrow");
});
