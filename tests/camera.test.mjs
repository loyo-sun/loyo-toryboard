import test from "node:test";
import assert from "node:assert/strict";
import { evalRatio, zoomCamera } from "../src/camera.mjs";
test("portrait and landscape ratios", () => {
  assert.equal(evalRatio("9:16"), 9 / 16);
  assert.equal(evalRatio("2.35:1"), 2.35);
});
test("zoom keeps the point under the pointer fixed", () => {
  const camera = [20, 10, 1];
  const zoomed = zoomCamera(camera, 2, 100, 40);
  assert.deepEqual(zoomed, [-60, -20, 2]);
  assert.deepEqual(zoomCamera(zoomed, 0.5, 100, 40), camera);
});
test("zoom limits hold at 20% and 400%", () => {
  assert.equal(zoomCamera([0, 0, 1], 20, 0, 0)[2], 4);
  assert.equal(zoomCamera([0, 0, 1], 0.01, 0, 0)[2], 0.2);
});
