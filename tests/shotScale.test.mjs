import test from "node:test";
import assert from "node:assert/strict";
import { scaleFromFile, scaleChoices, sizes } from "../src/shotScale.mjs";
import translations from "../src/en.json" with { type: "json" };

test("preserve compound shot descriptions and offer them once in project selectors", () => {
  const names = [
    "双人中景",
    "中近景",
    "俯拍特写",
    "双人近景",
    "大全景",
    "俯拍近景",
    "中远景",
    "特写转近景",
    "Over-the-shoulder two shot",
  ];
  const shots = [...names, "双人中景", "中景"].map((scale) => ({
    scale: scaleFromFile(scale, translations),
  }));
  assert.deepEqual(
    shots.slice(0, names.length).map((s) => s.scale),
    names,
  );
  assert.deepEqual(scaleChoices(shots), [...sizes, ...names]);
  assert.deepEqual(scaleChoices([]), sizes);
});
test("import built-in shot sizes in both languages and default blank values", () => {
  for (const size of sizes) {
    assert.equal(scaleFromFile(" " + size + " ", translations), size);
    assert.equal(
      scaleFromFile(translations[size].toUpperCase(), translations),
      size,
    );
  }
  assert.equal(scaleFromFile(" ", translations), "全景");
  assert.throws(() => scaleFromFile({}, translations));
});
