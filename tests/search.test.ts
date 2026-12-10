import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { normalizeText, tokenizeQuery, buildProductSearchText } from "../src/lib/product-search";

describe("product search", () => {
  it("normalizes accents and case", () => {
    assert.equal(normalizeText("Écouteurs Sans Fil"), "ecouteurs sans fil");
    assert.equal(normalizeText("  Café---Arabica!!!  "), "cafe arabica");
  });

  it("tokenizes a query into unique words", () => {
    assert.deepEqual(tokenizeQuery("Robe  Wax robe"), ["robe", "wax"]);
  });

  it("builds normalized search text", () => {
    const text = buildProductSearchText({
      name: "Robe Wax Élégance",
      brand: "Awa Créations",
      category: "mode-textiles",
    });
    assert.ok(text.includes("robe"));
    assert.ok(text.includes("wax"));
    assert.ok(text.includes("elegance"));
    assert.ok(text.includes("awa"));
    assert.ok(text.includes("mode"));
    assert.ok(text.includes("textiles"));
  });

  it("returns empty for blank input", () => {
    assert.deepEqual(tokenizeQuery("   "), []);
    assert.equal(normalizeText(null), "");
  });
});
