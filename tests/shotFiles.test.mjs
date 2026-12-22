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

import { selectFields } from "../src/exportFields.mjs";
test("partial exports omit unselected image data, fields and private metadata", async () => {
  const data = {
    cols: ["音效", "备注"],
    shots: [
      {
        code: "hidden1",
        custom: true,
        img: "hidden2",
        text: "Hello",
        prompt: "hidden3",
        extras: [{ text: "hidden3" }],
        fullPrompt: "hidden4",
        c_音效: "bell",
        c_备注: "hidden5",
      },
    ],
  };
  const subset = selectFields(data, ["text", "c_音效"]);
  assert.deepEqual(subset.shots, [{ text: "Hello", c_音效: "bell" }]);
  assert.deepEqual(subset.cols, ["音效"]);
  assert.throws(() => selectFields(data, []));
  const file = unzipSync(await workbook(subset, false, () => assert.fail()));
  const xml = strFromU8(file["xl/worksheets/sheet1.xml"]);
  assert.doesNotMatch(xml, /hidden[1-5]|备注|镜号|补充提示词/);
  assert.match(xml, /bell/);
  assert.equal(file["xl/drawings/drawing1.xml"], undefined);
});
test("image anchors and duration rules follow selected column positions", async () => {
  const data = {
    cols: [],
    shots: [{ code: "01", img: "data:image/png;base64,iVBORw0KGgo=", sec: 6 }],
  };
  const images = unzipSync(
    await workbook(selectFields(data, ["img"]), true, async () => ({
      width: 160,
      height: 90,
    })),
  );
  assert.match(
    strFromU8(images["xl/drawings/drawing1.xml"]),
    /<xdr:col>0<\/xdr:col>/,
  );
  const blank = unzipSync(
    await workbook(selectFields({ ...data, shots: [] }, ["sec"]), false),
  );
  assert.match(
    strFromU8(blank["xl/worksheets/sheet1.xml"]),
    /sqref="A2:A1048576"/,
  );
});

test("Excel fits each frame to its column and grows rows for mixed ratios", async () => {
  const img = "data:image/png;base64,iVBORw0KGgo=";
  const shots = [
    { code: "A-010203", img },
    { code: "02", img },
    { code: "03", img },
  ];
  const sizes = [
    [1600, 900],
    [900, 1600],
    [200, 1400],
  ];
  const file = unzipSync(
    await workbook({ cols: [], shots }, false, async () => {
      const [width, height] = sizes.shift();
      return { width, height };
    }),
  );
  const sheet = strFromU8(file["xl/worksheets/sheet1.xml"]);
  assert.match(sheet, /min="1" max="1" width="11"/);
  assert.match(sheet, /min="2" max="2" width="48"/);
  const rows = [...sheet.matchAll(/<row r="(\d+)" ht="(\d+)"/g)].map((m) =>
    Number(m[2]),
  );
  assert(rows.every((h) => h <= 408));
  assert(rows[1] < rows[2]);
  const a = strFromU8(file["xl/drawings/drawing1.xml"]);
  const frames = [...a.matchAll(/<xdr:ext cx="(\d+)" cy="(\d+)"/g)];
  assert.equal(frames.length, 3);
  for (const [i, ratio] of [9 / 16, 16 / 9, 7].entries()) {
    assert.equal(+frames[i][1] / 9525, 332);
    assert.equal(+frames[i][2] / 9525, Math.round(332 * ratio));
  }
  assert.match(sheet, /<mergeCell ref="B3:B4"/);
  assert.match(sheet, /<mergeCell ref="B5:B9"/);
});
