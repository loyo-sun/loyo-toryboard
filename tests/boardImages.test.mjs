import test from "node:test";
import assert from "node:assert/strict";
import { boardPixels, compactBoardImage } from "../src/boardImages.mjs";
import { maxCanvasZoom } from "../src/camera.mjs";
const pixels = (w, h, d) => boardPixels(w, h, 232, maxCanvasZoom, d);
test("400% uses display pixels without upscaling or changing proportions", () => {
  assert.deepEqual(pixels(4000, 3000, 1), { width: 928, height: 696 });
  assert.deepEqual(pixels(4000, 3000, 2), { width: 1856, height: 1392 });
  assert.deepEqual(pixels(120, 180, 2), { width: 120, height: 180 });
  assert.equal(pixels(100, 30000, 1), null);
});
test("avoid re-encoding small JPEGs, GIFs and vector images", async () => {
  for (const type of ["image/jpeg", "image/gif", "image/svg+xml"]) {
    const f = new Blob(["test"], { type });
    assert.equal(
      await compactBoardImage(f, { naturalWidth: 50 }, pixels(50, 60, 1)),
      f,
    );
  }
});
test("avoid JPEG for transparent formats, reject larger files and skip animations", async (t) => {
  const raw = { naturalWidth: 2000 };
  const dims = pixels(2000, 1000, 1);
  let types = [];
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ drawImage() {} }),
      toBlob: (cb, type) => {
        types.push(type);
        cb(new Blob([new Uint8Array(500000)], { type }));
      },
    }),
  };
  t.after(() => delete globalThis.document);
  for (const [type, header] of [
    ["image/png", "123456789012acTL"],
    ["image/webp", "123456789012ANIM"],
  ]) {
    const a = new Blob([header], { type });
    assert.equal(await compactBoardImage(a, raw, dims), a);
  }
  assert.deepEqual(types, []);
  const file = new Blob(["123456789012IDAT", new Uint8Array(230000)], {
    type: "image/png",
  });
  assert.equal(await compactBoardImage(file, raw, dims), file);
  assert.deepEqual(types, ["image/png", "image/webp"]);
});
test("shrink a large uploaded JPEG and retain the original aspect ratio", async (t) => {
  let draw;
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({
        drawImage(...args) {
          draw = args;
        },
      }),
      toBlob: (cb, type) => cb(new Blob(["compressed"], { type })),
    }),
  };
  t.after(() => delete globalThis.document);
  const original = new Blob([new Uint8Array(4000)], { type: "image/jpeg" });
  const out = await compactBoardImage(
    original,
    { naturalWidth: 4000 },
    pixels(4000, 3000, 2),
  );
  assert.deepEqual(draw.slice(1), [0, 0, 1856, 1392]);
  assert.equal(out.type, "image/webp");
  assert(out.size < original.size);
});
