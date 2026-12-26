import test from "node:test";
import assert from "node:assert/strict";
import { buildInstruction, defaultInstruction } from "../src/jsonPrompts.mjs";

const p = {
  name: "Test",
  ratio: "9:16",
  cols: ["音效"],
  brief: "test brief",
  assets: [{ name: "Train", img: "private-image" }],
};
for (const en of [true, false]) {
  test(
    "JSON prompts preserve project context and separate file formats " +
      (en ? "EN" : "ZH"),
    () => {
      function sample(kind) {
        const text = buildInstruction(
          kind,
          defaultInstruction(kind, en),
          p,
          en,
        );
        assert.ok(text.includes(p.brief));
        assert.equal(text.includes("Train"), kind === "shots");
        assert.ok(!text.includes("private-image"));
        return JSON.parse(text.split("\n\n").at(-1));
      }
      const file = sample("project"),
        list = sample("shots");
      assert.equal(file.format, "framecut");
      assert.equal(file.version, 2);
      assert.equal(file.project.ratio, p.ratio);
      assert.deepEqual(file.project.shots[0].refs, [file.project.assets[0].id]);
      assert.equal(list.format, "loyo-shots");
      assert.equal(list.version, 1);
      assert.ok(!list.project);
      for (const data of [list, file.project]) {
        assert.deepEqual(data.cols, p.cols);
        assert.equal(data.shots[0].c_音效, "");
      }
    },
  );
}
