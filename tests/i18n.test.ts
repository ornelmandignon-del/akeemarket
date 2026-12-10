import test from "node:test";
import assert from "node:assert/strict";
import { LOCALES } from "../src/lib/i18n-shared";
import { dict } from "../src/lib/i18n-dict";

test("chaque langue a les mêmes clés que le français", () => {
  const frKeys = Object.keys(dict.fr).sort();
  for (const { code } of LOCALES) {
    const keys = Object.keys((dict as any)[code]).sort();
    assert.deepEqual(keys, frKeys, `clés manquantes ou en trop pour ${code}`);
  }
});