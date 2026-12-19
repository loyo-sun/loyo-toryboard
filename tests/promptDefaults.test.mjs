import test from "node:test";
import assert from "node:assert/strict";
import {
  withDefaults,
  loadPrompts,
  savePrompts,
} from "../src/promptDefaults.mjs";

test("the bilingual catalog fits five columns with unique siblings and usable leaves", () => {
  for (const english of [false, true]) {
    const rows = withDefaults([], english);
    const nodes = new Map(rows.map((n) => [n.id, n]));
    assert.equal(nodes.size, rows.length);
    const groups = new Set(rows.map((n) => n.parent));
    const names = new Set();
    const leaves = rows.filter((n) => !groups.has(n.id));
    assert.ok(leaves.length >= 168);
    for (const n of rows) {
      const key = JSON.stringify([n.parent, n.name]);
      assert(!names.has(key), key);
      names.add(key);
      let depth = 1;
      for (let p = n.parent; p !== null; p = nodes.get(p).parent) {
        assert(nodes.has(p));
        assert(++depth <= 5);
      }
      if (!groups.has(n.id)) assert(n.text.length > 15, n.name);
    }
    assert.deepEqual(
      rows.filter((n) => n.parent === null).map((n) => n.name),
      english ? ["Action", "Effects", "Rhythm"] : ["动作", "效果", "节奏"],
    );
  }
});
test("sound hierarchy covers music, effects and voice", () => {
  const rows = withDefaults([], false);
  const children = (path) =>
    rows.filter((n) => n.parent === "loyo:效果/声音" + path).map((n) => n.name);
  assert.deepEqual(children(""), ["音乐", "音效", "人声"]);
  assert.deepEqual(children("/音乐"), ["曲风", "情绪", "节奏", "乐器", "变化"]);
  assert.deepEqual(children("/音效"), ["声源", "动作", "材质", "空间", "质感"]);
  assert(children("/人声").length >= 3);
});
test("reuse custom paths without overwriting user content", () => {
  const legacy = [
    { id: "1", parent: null, name: "效果", text: "自定义" },
    { id: "2", parent: "1", name: "声音", text: "保留" },
    { id: "3", parent: "2", name: "私有", text: "内容" },
  ];
  const rows = withDefaults(legacy, false);
  assert.deepEqual(rows.slice(0, 3), legacy);
  assert.equal(rows.filter((n) => n.name === "声音").length, 1);
  assert(rows.some((n) => n.name === "音乐" && n.parent === "2"));
});
test("saved edits, deletions and explicit empty imports survive reload and language changes", () => {
  const memory = new Map(),
    storage = {
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => memory.set(k, v),
    };
  const rows = loadPrompts(storage, () => [], false).filter(
    (n) => n.name !== "急停回身",
  );
  const custom = rows.find((n) => n.name === "缓步靠近");
  custom.text = "保留文本";
  savePrompts(storage, rows);
  const en = loadPrompts(storage, () => assert.fail(), true);
  assert.equal(en.find((n) => n.id === custom.id).text, "保留文本");
  assert(en.some((n) => n.name === "Music"));
  assert(!en.some((n) => n.name === "Stop and turn"));
  savePrompts(storage, []);
  assert.deepEqual(
    loadPrompts(storage, () => assert.fail(), false),
    [],
  );
});
