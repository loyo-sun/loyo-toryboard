import test from "node:test";
import assert from "node:assert/strict";
import { projectShortcut } from "../src/shortcuts.mjs";
function press(key, flags = {}, blocked = true) {
  let cancelled = false,
    stopped = false;
  let action = projectShortcut({
    key,
    ...flags,
    preventDefault() {
      cancelled = true;
    },
    stopImmediatePropagation() {
      stopped = true;
    },
  });
  assert.equal(cancelled, blocked);
  assert.equal(stopped, blocked);
  return action;
}
test("project commands consume both Ctrl and Command events", () => {
  for (const flags of [{ ctrlKey: true }, { metaKey: true }]) {
    for (const [k, action] of Object.entries({
      n: "new",
      o: "load",
      s: "export",
      t: "library",
    })) {
      assert.equal(press(k, flags), action);
      assert.equal(press(k, { ...flags, repeat: true }), undefined);
    }
    for (const k of ["n", "t"])
      assert.equal(
        press("Dead", {
          ...flags,
          altKey: true,
          code: "Key" + k.toUpperCase(),
        }),
        k === "n" ? "new" : "library",
      );
  }
});
test("leave plain keys, IME, AltGr and other shortcuts alone", () => {
  for (const flags of [
    {},
    { ctrlKey: true, shiftKey: true },
    { ctrlKey: true, isComposing: true },
    { ctrlKey: true, altKey: true, getModifierState: () => true },
  ])
    assert.equal(press("n", flags, false), undefined);
  for (const k of ["z", "v", "1", "c"])
    assert.equal(press(k, { metaKey: true }, false), undefined);
});
