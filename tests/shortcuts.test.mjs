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
test("project commands require Ctrl+Alt or Command+Option", () => {
  for (const flags of [{ ctrlKey: true }, { metaKey: true }]) {
    for (const [k, action] of Object.entries({
      n: "new",
      o: "load",
      s: "export",
      t: "library",
    })) {
      assert.equal(press(k, flags, false), undefined);
      assert.equal(press(k, { ...flags, altKey: true }), action);
      assert.equal(
        press(k, { ...flags, altKey: true, repeat: true }),
        undefined,
      );
    }
    for (const [code, action] of Object.entries({
      KeyN: "new",
      KeyO: "load",
      KeyS: "export",
      KeyT: "library",
    }))
      assert.equal(press("Dead", { ...flags, altKey: true, code }), action);
  }
});
test("leave plain keys, IME, AltGr and other shortcuts alone", () => {
  for (const flags of [
    {},
    { altKey: true },
    { ctrlKey: true, metaKey: true, altKey: true },
    { ctrlKey: true, altKey: true, shiftKey: true },
    { ctrlKey: true, altKey: true, isComposing: true },
    { ctrlKey: true, altKey: true, getModifierState: () => true },
  ])
    assert.equal(press("n", flags, false), undefined);
  for (const k of ["z", "v", "1", "c"])
    assert.equal(press(k, { metaKey: true }, false), undefined);
});
import { zoomKey, wheelZoom } from "../src/shortcuts.mjs";
test("Mac zoom uses Command and handles the unshifted plus key", () => {
  for (const key of ["+", "="])
    assert.equal(zoomKey({ key, metaKey: true }, true), 1.25);
  assert.equal(zoomKey({ key: "-", metaKey: true }, true), 0.8);
  assert.equal(zoomKey({ key: "-", ctrlKey: true }, true), undefined);
  assert.equal(zoomKey({ key: "-", ctrlKey: true }, false), 0.8);
  assert.equal(
    zoomKey({ key: "+", metaKey: true, altKey: true }, true),
    undefined,
  );
});
test("wheel notches zoom, two-finger motion pans, Command and pinch zoom smoothly", () => {
  const zoom = (deltaY, props = {}) =>
    wheelZoom({ deltaY, deltaX: 0, deltaMode: 0, ...props }, true, false);
  for (const [delta, props] of [
    [100, {}],
    [40, { wheelDeltaY: 120 }],
    [3, { deltaMode: 1 }],
    [4, { metaKey: true }],
    [1.2, { ctrlKey: true }],
  ]) {
    assert(zoom(-delta, props) > 1);
    assert(zoom(delta, props) < 1);
  }
  assert.equal(zoom(4), undefined);
  assert.equal(zoom(100, { deltaX: 2 }), undefined);
  assert.equal(zoom(0, { metaKey: true }), undefined);
});
