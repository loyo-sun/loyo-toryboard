import test from "node:test";
import assert from "node:assert/strict";
import {
  frameGeometry,
  initialFrame,
  pastedImage,
  renderFrame,
} from "../src/shotImages.mjs";
test("image paste accepts both clipboard APIs and leaves text to the editor", () => {
  const file = { type: "image/png" };
  assert.equal(
    pastedImage({ items: [{ kind: "string", type: "text/plain" }] }),
    undefined,
  );
  assert.equal(
    pastedImage({
      items: [{ kind: "file", type: file.type, getAsFile: () => file }],
    }),
    file,
  );
  assert.equal(pastedImage({ files: [file] }), file);
});
test("rotation swaps dimensions and panning cannot leave the image bounds", () => {
  assert.deepEqual(frameGeometry(1920, 1080, 1, { ...initialFrame, turn: 1 }), {
    width: 1080,
    height: 1920,
    x: 0,
    y: 0,
  });
  assert.deepEqual(
    frameGeometry(1920, 1080, 1, {
      ...initialFrame,
      crop: true,
      zoom: 2,
      dx: 3000,
      dy: -3000,
    }),
    { width: 540, height: 540, x: 690, y: -270 },
  );
});
test("preview scales down without reducing the applied image resolution", () => {
  const calls = [],
    ctx = {
      translate() {},
      scale(...a) {
        calls.push(a);
      },
      rotate() {},
      drawImage() {},
    };
  const canvas = { getContext: () => ctx },
    image = { width: 2400, height: 1600 },
    state = { ...initialFrame, flip: true };
  renderFrame(canvas, image, 1, state, true);
  assert.equal(canvas.width, 1100);
  assert.deepEqual(calls[1], [-1, 1]);
  renderFrame(canvas, image, 1, state, false);
  assert.equal(canvas.width, 2400);
});
