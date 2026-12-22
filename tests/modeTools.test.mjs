import { test } from "node:test";
import assert from "node:assert/strict";
import {
  promptSlots,
  renamePromptColumn,
  shotIndex,
  shotChoices,
  linkCard,
  matches,
} from "../src/modeTools.mjs";
const shot = { id: "b", text: "里巷", c_对白: "晚上好", c_音效: "风声" };
const p = {
  name: "夜行",
  ratio: "9:16",
  brief: "雨夜",
  cols: ["对白", "音效"],
  shots: [{ id: "a" }, shot],
};
function generated(project) {
  return promptSlots(project, shot, "02", "中景", "3 秒", false).filter(
    ([, s]) => s,
  );
}
test("old prompts keep their fields and manual anchor indices", () => {
  assert.deepEqual(generated(p), [
    [0, "夜行"],
    [1, "雨夜"],
    [2, "9:16"],
    [3, "中景"],
    [4, "3 秒"],
    [5, "里巷"],
  ]);
});
test("selection includes shot number and individual columns, including after reorder", () => {
  const cfg = { promptFields: ["code", "text", "c_对白"] };
  assert.deepEqual(generated({ ...p, cfg, cols: ["音效", "对白"] }), [
    [8, "镜头 02"],
    [5, "里巷"],
    [6, "对白：晚上好"],
  ]);
  assert.deepEqual(generated({ ...p, cfg: { promptFields: [] } }), []);
  assert.deepEqual(renamePromptColumn(cfg, "对白", "台词").promptFields, [
    "code",
    "text",
    "c_台词",
  ]);
  assert.deepEqual(renamePromptColumn(cfg, "对白").promptFields, [
    "code",
    "text",
  ]);
});
test("shot numbering follows source order, including draft and moved shots", () => {
  assert.equal(shotIndex(p, { ...shot }), 1);
  assert.equal(shotIndex(p, { id: "new" }), 2);
  assert.equal(shotIndex({ ...p, shots: [shot, p.shots[0]] }, shot), 0);
});
test("linking cards is additive, scoped and idempotent", () => {
  const old = [{ id: 1 }, { id: 2 }];
  const linked = linkCard(linkCard(old, 1, "shots", "a"), 1, "assets", "b");
  assert.deepEqual(linkCard(linked, 1, "shots", "a")[0].targets, [
    { kind: "shots", id: "a" },
    { kind: "assets", id: "b" },
  ]);
  assert.equal(old[0].targets, undefined);
  assert.equal(linked[1], old[1]);
});
test("search can span fields, ignoring case and excess whitespace", () => {
  assert(matches("  hello  雨 ", ["Hello", "雨夜"]));
  assert(!matches("hello 天", ["HELLO", "雨夜"]));
});
test("the shot picker prioritizes exact numeric matches and hides Add", () => {
  const shots = Array.from({ length: 12 }, (_, i) => ({ id: i + 1 }));
  const matches = shotChoices(shots, false, " 1 ");
  assert.deepEqual(
    matches.rows.map((r) => r.code),
    ["01", "10", "11", "12"],
  );
  assert.equal(matches.create, null);
  assert.equal(shotChoices(shots, false, "002").exact[0].shot.id, 2);
  assert.equal(shotChoices(shots, false, "99").create, "99");
});
test("picker handles empty projects, custom codes and occupied suggestions", () => {
  assert.equal(shotChoices([], false, "").create, "01");
  const rows = [{ code: "03" }, { code: "A-02" }];
  assert.equal(shotChoices(rows, true, "").suggested, "04");
  assert.equal(shotChoices(rows, true, "a-02").create, null);
  assert.equal(shotChoices(rows, true, "a-2").create, "a-2");
  assert.equal(shotChoices(rows, false, "2").exact[0].code, "02");
  assert.equal(shotChoices(rows, true, "3").exact.length, 1);
});
