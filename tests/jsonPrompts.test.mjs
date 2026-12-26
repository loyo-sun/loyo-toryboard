import test from "node:test";
import assert from "node:assert/strict";
import { buildInstruction } from "../src/jsonPrompts.mjs";

for (const en of [true, false]) {
  test(
    "Agent rules use standalone project and shot schemas " + (en ? "EN" : "ZH"),
    () => {
      function sample(kind) {
        const text = buildInstruction(kind, en);
        assert.match(text, /3600/);
        assert.match(text, /c_/);
        assert.ok(
          !text.includes("当前项目资料") && !text.includes("Project context"),
        );
        return JSON.parse(text.split("\n\n").at(-1));
      }
      const file = sample("project"),
        list = sample("shots");
      assert.equal(file.format, "framecut");
      assert.equal(file.version, 2);
      assert.deepEqual(file.pictures, {});
      assert.deepEqual(file.project.shots[0].refs, [file.project.assets[0].id]);
      assert.equal(list.format, "loyo-shots");
      assert.equal(list.version, 1);
      assert.ok(!list.project);
      assert.equal(list.shots[0].img, "");
      for (const data of [list, file.project]) {
        assert.ok(data.name);
        assert.ok(data.shots.length);
        for (const shot of data.shots) {
          assert.ok(
            Number.isInteger(shot.sec) && shot.sec >= 1 && shot.sec <= 3600,
          );
          for (const col of data.cols)
            assert.equal(typeof shot["c_" + col], "string");
        }
      }
    },
  );
}
