import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseAssets,
  assetTemplate,
  exportAssets,
} from "../src/assetImport.mjs";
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
test("JSON exports portable images in cover order without project metadata", async () => {
  const uri = "data:image/png;base64,YQ==",
    cover = "data:image/png;base64,Yg==";
  const source = [
    {
      id: "a",
      name: "Kit",
      type: "道具",
      text: "long\ntext",
      img: 0,
      images: [uri, 0],
    },
    { type: "角色", name: "A", img: uri },
    { name: "B", type: "场景" },
  ];
  const raw = await exportAssets(source, "json", false, async (v) =>
    v === 0 ? cover : v,
  );
  const result = await parseAssets(raw, "json", [], true, async () => {});
  assert.deepEqual(result[0].images, [cover, uri]);
  assert.equal(result[0].img, cover);
  assert.equal(result[0].text, source[0].text);
  assert.deepEqual(result[1].images, [uri]);
  assert.deepEqual(result[2].images, []);
  assert.equal(JSON.parse(raw).assets[0].id, undefined);
  assert.deepEqual(source[0].images, [uri, 0]);
  await assert.rejects(
    exportAssets(source, "json", false, async () => ""),
    /Kit/,
  );
});
test("CSV exports localized text, quotes and line breaks without fetching images", async () => {
  for (const en of [true, false]) {
    const a = {
      type: "角色",
      name: 'Jane, "JJ"',
      text: "line 1\nline 2\nline 3\nline 4",
      img: "unavailable",
    };
    const raw = await exportAssets([a], "csv", en);
    const [b] = await parseAssets(raw, "csv", [], en);
    assert.equal(b.type, a.type);
    assert.equal(b.name, a.name);
    assert.equal(b.text, a.text);
    assert.deepEqual(b.images, []);
    assert.ok(!raw.includes("unavailable"));
  }
});
