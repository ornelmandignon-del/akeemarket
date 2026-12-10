import test from "node:test";
import assert from "node:assert/strict";
import { slugify, parseImages, parseJson, orderProgress, formatPrice, initials, orderNumber } from "../src/lib/utils";

test("slugify removes accents and spaces", () => {
  assert.equal(slugify("Robe Wax Élégance"), "robe-wax-elegance");
  assert.equal(slugify("  Tapis Berbère 160x230  "), "tapis-berbere-160x230");
  assert.equal(slugify("Beurre de Karité Brut 250g"), "beurre-de-karite-brut-250g");
});

test("parseImages returns a safe array", () => {
  assert.deepEqual(parseImages('["a.jpg","b.jpg"]'), ["a.jpg", "b.jpg"]);
  assert.deepEqual(parseImages(null), []);
  assert.deepEqual(parseImages("not-json"), []);
  assert.deepEqual(parseImages('{"a":1}'), []);
});

test("parseJson falls back on broken input", () => {
  assert.deepEqual(parseJson('{"city":"Paris"}', {}), { city: "Paris" });
  assert.deepEqual(parseJson("broken", { x: 1 }), { x: 1 });
  assert.deepEqual(parseJson(null, []), []);
});

test("orderProgress maps status to a percentage", () => {
  assert.equal(orderProgress("PENDING"), 20);
  assert.equal(orderProgress("DELIVERED"), 100);
  assert.equal(orderProgress("UNKNOWN"), 0);
});

test("formatPrice renders EUR with two decimals", () => {
  const out = formatPrice(89.9);
  assert.match(out, /89,90/);
});

test("initials keeps at most two letters", () => {
  assert.equal(initials("Koffi Mensah"), "KM");
  assert.equal(initials("Awa"), "A");
});

test("orderNumber follows AK-YYYY-XXXXXX", () => {
  assert.match(orderNumber(), /^AK-\d{4}-\d{6}$/);
});
