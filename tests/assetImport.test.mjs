import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAssets, assetTemplate } from "../src/assetImport.mjs";
test("both localized asset templates can be imported", async () => {
  for (const en of [true, false])
    for (const json of [true, false]) {
      const [row] = await parseAssets(
        assetTemplate(en, json),
        json ? "json" : "csv",
        [],
        en,
      );
      assert.equal(row.type, "角色");
      assert.ok(row.name && row.text);
    }
});
test("CSV with quoted multiline descriptions, reordered columns and optional fields", async () => {
  const rows = await parseAssets(
    'Name,Type,Description\r\nJane,Character,"a, b\n""c"""\r\nCity,Scene',
    "csv",
    [],
    true,
  );
  assert.equal(rows[0].text, 'a, b\n"c"');
  assert.equal(rows[1].type, "场景");
  assert.equal(rows[1].text, "");
});
test("duplicates, missing fields and invalid pictures block the whole import", async () => {
  for (const data of [
    [{ name: "City", type: "Scene" }],
    [{ type: "Prop" }],
    [{ type: "Other", name: "other" }],
    [{ name: "A", type: "Prop", images: ["bad"] }],
    Array(2).fill({ type: "角色", name: "A" }),
  ]) {
    await assert.rejects(
      parseAssets(JSON.stringify(data), "json", [{ name: "City" }], false),
      /条资产/,
    );
  }
});
test("preserves picture order and validates each embedded image", async () => {
  const images = ["data:image/png;base64,YQ==", "data:image/png;base64,Yg=="],
    checked = [];
  const [asset] = await parseAssets(
    JSON.stringify([{ name: "Desk", type: "Prop", images }]),
    "json",
    [],
    true,
    (x) => checked.push(x),
  );
  assert.deepEqual(checked, images);
  assert.equal(asset.img, images[0]);
  assert.deepEqual(asset.images, images);
});
