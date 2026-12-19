import test from "node:test";
import assert from "node:assert/strict";
import { strFromU8, unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { workbook } from "../src/shotWorkbook.mjs";
import { readPdf } from "../src/shotPdf.mjs";

test("blank Excel templates retain custom headers without shot data", async () => {
  const file = unzipSync(await workbook({ cols: ["A&B"], shots: [] }, false));
  const xml = strFromU8(file["xl/worksheets/sheet1.xml"]);
  assert.match(xml, /A&amp;B/);
  assert.match(xml, /补充提示词/);
  assert.equal(xml.match(/<row /g).length, 9);
  assert.equal(file["xl/drawings/drawing1.xml"], undefined);
});
test("Excel includes images and keeps user-entered formulas as plain text", async () => {
  const row = {
    code: "01",
    scaleLabel: "Wide",
    sec: 3,
    text: "=2+3",
    prompt: "sun",
    fullPrompt: "sun",
    img: "data:image/png;base64,iVBORw0KGgo=",
  };
  const file = unzipSync(
    await workbook({ cols: [], shots: [row] }, true, async () => ({
      width: 100,
      height: 50,
    })),
  );
  const xml = strFromU8(file["xl/worksheets/sheet1.xml"]);
  assert.match(xml, /r="E2"[^>]*t="inlineStr".*?=2\+3/);
  assert.doesNotMatch(xml, /<f>/);
  assert.equal(file["xl/media/image1.png"].length, 8);
  assert.match(
    strFromU8(file["xl/drawings/drawing1.xml"]),
    /<xdr:row>1<\/xdr:row>/,
  );
});
test("PDF importer requires embedded shot data and preserves Unicode", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage();
  await assert.rejects(readPdf(await pdf.save()));
  const data = { shots: [{ text: "@林夏 进入画面" }], cols: [] };
  await pdf.attach(
    new TextEncoder().encode(JSON.stringify(data)),
    "loyo-shots.json",
  );
  assert.deepEqual(await readPdf(await pdf.save()), data);
});

import { blankShotTemplate } from "../src/shotGuide.mjs";
test("template examples never populate the import array", () => {
  for (const en of [false, true]) {
    const data = {
      format: "loyo-shots",
      version: 1,
      cols: ["音乐"],
      shots: [],
    };
    const template = JSON.parse(JSON.stringify(blankShotTemplate(data, en)));
    assert.equal(template._guide.example.sec, 9);
    assert.match(template._guide.fields.sec, /3600/);
    assert.equal(template.shots.length, 1);
    assert.equal(template.shots[0].c_音乐, "");
    assert(Object.values(template.shots[0]).every((v) => v === ""));
    assert.deepEqual(data.shots, []);
  }
});
test("workbook rules live on a separate sheet with seconds validation on sheet one", async () => {
  for (const en of [false, true]) {
    const file = unzipSync(await workbook({ cols: [], shots: [] }, en));
    assert.match(
      strFromU8(file["xl/workbook.xml"]),
      en ? /Output rules/ : /输出规范/,
    );
    assert.match(strFromU8(file["xl/worksheets/sheet1.xml"]), /<formula2>3600/);
    assert.match(strFromU8(file["xl/worksheets/sheet2.xml"]), /3600/);
    assert.doesNotMatch(
      strFromU8(file["xl/worksheets/sheet1.xml"]),
      /two-shot|双人中景/,
    );
  }
});
