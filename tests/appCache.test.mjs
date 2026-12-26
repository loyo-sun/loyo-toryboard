import { test } from "node:test";
import assert from "node:assert/strict";
import { clearBrowserKeys, clearProjects } from "../src/appCache.mjs";

test("remove only storyboard keys, including legacy projects, page history and session credentials", () => {
  const keep = ["unrelated", "loyo.other", "framecutting"];
  const keys = [
    ...keep,
    "framecut",
    "frameStyle",
    "lastFrame",
    "framecut.language",
    "framecut.page.p1",
    "framecut.page.p2",
    "framecut.promptBank.v1",
    "framecut.promptBank.v2",
    "framecut.promptBank.v3",
    "framecut.jsonInstructions.v1",
    "loyo.image.api",
    "loyo.image.key",
  ];
  const storage = {
    get length() {
      return keys.length;
    },
    key: (i) => keys[i],
    removeItem: (k) => keys.splice(keys.indexOf(k), 1),
  };
  clearBrowserKeys(storage);
  clearBrowserKeys(storage);
  assert.deepEqual(keys, keep);
});
test("clear all projects and wait for transaction commit", async () => {
  let cleared = false;
  const tx = {
    objectStore(name) {
      assert.equal(name, "projects");
      return {
        clear() {
          cleared = true;
        },
      };
    },
  };
  const db = {
    transaction(name, mode) {
      assert.equal(name, "projects");
      assert.equal(mode, "readwrite");
      return tx;
    },
  };
  const pending = clearProjects(db);
  assert.ok(cleared);
  tx.oncomplete();
  await pending;
  const rejected = clearProjects(db);
  tx.onabort();
  await assert.rejects(rejected, /aborted/);
  await clearProjects(undefined);
});
