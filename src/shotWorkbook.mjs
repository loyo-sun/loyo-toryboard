import { framesFor, fitFrame, compactWidth, units } from "./shotLayout.mjs";
import { exportFields, standardFields, fieldLabel } from "./exportFields.mjs";
import { guideRows } from "./shotGuide.mjs";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
  rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
  drawing = "http://schemas.openxmlformats.org/drawingml/2006/";
const headers = [
  [
    "镜号",
    "画面",
    "景别",
    "时长（秒）",
    "画面内容",
    "补充提示词",
    "完整提示词（自动）",
  ],
  [
    "Shot",
    "Frame",
    "Scale",
    "Seconds",
    "Description",
    "Additional prompt",
    "Full prompt (auto)",
  ],
];
function column(n) {
  let value = "";
  for (n++; n; n = Math.floor((n - 1) / 26))
    value = String.fromCharCode(65 + ((n - 1) % 26)) + value;
  return value;
}
function escape(s) {
  return String(s)
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
function relationships(items) {
  return (
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    items
      .map(
        ([type, target], i) =>
          `<Relationship Id="rId${i + 1}" Type="${rel}/${type}" Target="${target}"/>`,
      )
      .join("") +
    "</Relationships>"
  );
}
export async function workbook(data, en, photo) {
  const files = {},
    add = (key, text) => (files[key] = strToU8(text));
  const keys = data.fields ?? exportFields(data.cols);
  const base = keys.filter((k) => standardFields.includes(k));
  const imageIndex = keys.indexOf("img");
  const seconds = column(keys.indexOf("sec"));
  const labels = [
    ...keys.map((k) => fieldLabel(k, en)),
    "_loyo:" + base.join(","),
  ];
  const frames = await framesFor(data.shots, keys, photo);
  const compact = new Set(["code", "scale", "sec"]);
  const widths = [
    ...keys.map((k) => {
      if (k === "img") return frames.portrait ? 32 : 48;
      if (compact.has(k)) {
        const [min, max] = {
          code: [6, 18],
          scale: [7, 20],
          sec: [en ? 10 : 12, 12],
        }[k];
        return compactWidth(k, data.shots, en, units, min, max, 3);
      }
      return { text: 44, prompt: 38, fullPrompt: 56 }[k] ?? 30;
    }),
    15,
  ];
  const rows = [],
    anchors = [],
    media = [],
    merges = [];
  function row(cells, n, frame = null) {
    const textHeight = Math.max(
      ...cells.slice(0, -1).map(
        (v, i) =>
          String(v)
            .split("\n")
            .reduce(
              (sum, line) =>
                sum + Math.max(1, Math.ceil(units(line) / (widths[i] - 2))),
              0,
            ) *
            18 +
          8,
      ),
    );
    const height =
      n === 1
        ? 30
        : Math.max(
            data.shots.length ? 32 : 82,
            textHeight,
            frame ? Math.ceil((frame.height + 4) * 0.75) : 0,
          );
    // A single Excel row cannot exceed 409 pt. Merge continuation rows
    // so even very tall references and long descriptions remain one shot.
    const span = Math.ceil(height / 408);
    const part = Math.ceil(height / span);
    rows.push(
      `<row r="${n}" ht="${part}" customHeight="1">` +
        cells
          .map((v, i) => {
            if (String(v).length > 32767)
              throw Error(
                en
                  ? "Cell exceeds Excel's 32,767 character limit. Try JSON."
                  : "单元格超过 Excel 的 32767 字符上限，请使用 JSON。",
              );
            const attrs = `r="${column(i)}${n}" s="${n === 1 ? 1 : compact.has(keys[i]) ? 2 : 0}"`;
            return typeof v === "number"
              ? `<c ${attrs}><v>${v}</v></c>`
              : `<c ${attrs} t="inlineStr"><is><t xml:space="preserve">${escape(v)}</t></is></c>`;
          })
          .join("") +
        "</row>",
    );
    if (span > 1) {
      keys.forEach((_, i) =>
        merges.push(
          '<mergeCell ref="' +
            column(i) +
            n +
            ":" +
            column(i) +
            (n + span - 1) +
            '"/>',
        ),
      );
      for (let i = 1; i < span; i++)
        rows.push(
          '<row r="' + (n + i) + '" ht="' + part + '" customHeight="1"/>',
        );
    }
    return part * span;
  }
  row(labels, 1);
  for (const x of data.shots) {
    const n = rows.length + 1;
    const image = await frames.get(x);
    const frame = image ? fitFrame(image, widths[imageIndex] * 7 - 4) : null;
    const points = row(
      [
        ...keys.map((k) =>
          k === "img"
            ? ""
            : k === "scale" && en
              ? (x.scaleLabel ?? x.scale)
              : (x[k] ?? ""),
        ),
        JSON.stringify({ code: x.code, custom: x.custom, extras: x.extras }),
      ],
      n,
      frame,
    );
    if (!frame) continue;
    const { width: w, height: h } = frame;
    const top = points > 408 ? 2 : Math.round((points / 0.75 - h) / 2);
    let uri = x.img;
    if (!/^data:image\/(png|jpeg);base64,/i.test(uri)) {
      const c = document.createElement("canvas");
      c.width = image.width;
      c.height = image.height;
      c.getContext("2d").drawImage(image, 0, 0);
      uri = c.toDataURL();
    }
    const id = media.length + 1,
      name =
        "image" + id + (/image\/png/i.test(uri.slice(0, 20)) ? ".png" : ".jpg");
    files["xl/media/" + name] = Uint8Array.from(atob(uri.split(",")[1]), (s) =>
      s.charCodeAt(0),
    );
    media.push(["image", "../media/" + name]);
    anchors.push(
      `<xdr:oneCellAnchor><xdr:from><xdr:col>${imageIndex}</xdr:col><xdr:colOff>19050</xdr:colOff><xdr:row>${n - 1}</xdr:row><xdr:rowOff>${top * 9525}</xdr:rowOff></xdr:from><xdr:ext cx="${w * 9525}" cy="${h * 9525}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${id}" name="Frame ${id}"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${id}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`,
    );
  }
  if (!data.shots.length)
    for (let i = 2; i <= 9; i++)
      row(
        labels.map(() => ""),
        i,
      );
  const blank = !data.shots.length;
  if (blank) {
    const rules = guideRows(en, "xlsx", keys)
      .map(
        (row, i) =>
          `<row r="${i + 1}" ht="${i === 0 ? 32 : 72}" customHeight="1">${row.map((v, j) => `<c r="${column(j)}${i + 1}" s="${i === 0 ? 1 : 0}" t="inlineStr"><is><t>${escape(v)}</t></is></c>`).join("")}</row>`,
      )
      .join("");
    add(
      "xl/worksheets/sheet2.xml",
      `<worksheet xmlns="${main}"><cols><col min="1" max="1" width="32" customWidth="1"/><col min="2" max="2" width="72" customWidth="1"/><col min="3" max="3" width="36" customWidth="1"/></cols><sheetData>${rules}</sheetData></worksheet>`,
    );
  }
  const validation =
    blank && seconds
      ? `<dataValidations count="1"><dataValidation type="whole" operator="between" allowBlank="1" showErrorMessage="1" showInputMessage="1" prompt="${en ? "Whole seconds, 1–3600. Blank defaults to 4." : "填写 1–3600 的整数秒，留空默认 4 秒。"}" error="${en ? "Enter an integer from 1 to 3600." : "请输入 1–3600 的整数。"}" sqref="${seconds}2:${seconds}1048576"><formula1>1</formula1><formula2>3600</formula2></dataValidation></dataValidations>`
      : "";
  add("_rels/.rels", relationships([["officeDocument", "xl/workbook.xml"]]));
  add(
    "xl/workbook.xml",
    `<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="${en ? "Shots" : "分镜脚本"}" sheetId="1" r:id="rId1"/>${blank ? `<sheet name="${en ? "Output rules" : "输出规范"}" sheetId="2" r:id="rId3"/>` : ""}</sheets></workbook>`,
  );
  add(
    "xl/_rels/workbook.xml.rels",
    relationships([
      ["worksheet", "worksheets/sheet1.xml"],
      ["styles", "styles.xml"],
      ...(blank ? [["worksheet", "worksheets/sheet2.xml"]] : []),
    ]),
  );
  add(
    "xl/styles.xml",
    `<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF242834"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFD6DAE1"/></left><right style="thin"><color rgb="FFD6DAE1"/></right><top style="thin"><color rgb="FFD6DAE1"/></top><bottom style="thin"><color rgb="FFD6DAE1"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyBorder="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  );
  add(
    "xl/worksheets/sheet1.xml",
    `<worksheet xmlns="${main}" xmlns:r="${rel}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1" hidden="${i === widths.length - 1 ? 1 : 0}"/>`).join("")}</cols><sheetData>${rows.join("")}</sheetData>${merges.length ? '<mergeCells count="' + merges.length + '">' + merges.join("") + "</mergeCells>" : ""}${validation}<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>${media.length ? '<drawing r:id="rId1"/>' : ""}</worksheet>`,
  );
  if (media.length) {
    add(
      "xl/worksheets/_rels/sheet1.xml.rels",
      relationships([["drawing", "../drawings/drawing1.xml"]]),
    );
    add(
      "xl/drawings/drawing1.xml",
      `<xdr:wsDr xmlns:xdr="${drawing}spreadsheetDrawing" xmlns:a="${drawing}main" xmlns:r="${rel}">${anchors.join("")}</xdr:wsDr>`,
    );
    add("xl/drawings/_rels/drawing1.xml.rels", relationships(media));
  }
  add(
    "[Content_Types].xml",
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>${[["workbook", "spreadsheetml.sheet.main"], ["styles", "spreadsheetml.styles"], ["worksheets/sheet1", "spreadsheetml.worksheet"], ...(blank ? [["worksheets/sheet2", "spreadsheetml.worksheet"]] : []), ...(media.length ? [["drawings/drawing1", "drawing"]] : [])].map(([path, type]) => `<Override PartName="/xl/${path}.xml" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`).join("")}</Types>`,
  );
  return zipSync(files, { level: 2 });
}
const tags = (node, name) => Array.from(node.getElementsByTagNameNS("*", name));
export async function readWorkbook(bytes, readImage) {
  let size = 0;
  const files = unzipSync(bytes, {
    filter: (f) => {
      if ((size += f.originalSize) > 256 * 1024 * 1024)
        throw Error("XLSX > 256 MB");
      return /^xl\/(worksheets\/sheet1.xml|sharedStrings.xml|drawings\/|media\/)/.test(
        f.name,
      );
    },
  });
  function xml(path) {
    const raw = strFromU8(files["xl/" + path]);
    if (/<!DOCTYPE/i.test(raw)) throw Error("XML");
    return new DOMParser().parseFromString(raw, "application/xml");
  }
  const pictures = new Map();
  if (files["xl/drawings/drawing1.xml"]) {
    const paths = new Map(
      tags(xml("drawings/_rels/drawing1.xml.rels"), "Relationship").map(
        (el) => [
          el.getAttribute("Id"),
          el.getAttribute("Target").replace(/^(\.\.\/|\/xl\/)/, "xl/"),
        ],
      ),
    );
    for (const pic of tags(xml("drawings/drawing1.xml"), "pic")) {
      const ref = tags(pic, "blip")[0]?.getAttributeNS(rel, "embed"),
        pos = tags(pic.parentNode, "from")[0];
      if (!ref || !pos) continue;
      const path = paths.get(ref),
        bin = files[path];
      if (!bin || !/^xl\/media\/.+\.(png|jpe?g|gif|webp)$/i.test(path))
        throw Error("XLSX image");
      pictures.set(
        Number(tags(pos, "row")[0].textContent) + 1,
        await readImage(
          new Blob([bin], {
            type:
              "image/" +
              path.split(".").pop().toLowerCase().replace(/^jpg$/, "jpeg"),
          }),
        ),
      );
    }
  }
  const shared = files["xl/sharedStrings.xml"]
    ? tags(xml("sharedStrings.xml"), "si").map((x) => x.textContent)
    : [];
  const rows = tags(xml("worksheets/sheet1.xml"), "row").map((el) => {
    const cells = [];
    for (const c of tags(el, "c")) {
      const col = c.getAttribute("r")?.match(/^[A-Z]{1,3}/)?.[0];
      if (!col) continue;
      const idx =
        [...col].reduce((acc, v) => 26 * acc + v.charCodeAt(0) - 64, 0) - 1;
      const val = tags(c, "v")[0]?.textContent || "";
      cells[idx] =
        c.getAttribute("t") === "s"
          ? shared[Number(val)]
          : (tags(c, "is")[0]?.textContent ?? val);
    }
    return { cells, img: pictures.get(Number(el.getAttribute("r"))) };
  });
  const labels = rows.shift()?.cells;
  const marker = labels?.at(-1) ?? "";
  const modern = marker.startsWith("_loyo:");
  const base = modern
    ? marker.slice(6).split(",").filter(Boolean)
    : standardFields;
  if (
    !labels ||
    base.some((k) => !standardFields.includes(k)) ||
    new Set(base).size !== base.length ||
    (!modern && !headers.some((h) => h.every((v, i) => v === labels[i])))
  )
    throw Error("XLSX headers");
  const cols = labels.slice(
    base.length,
    modern || marker === "_loyo" ? -1 : undefined,
  );
  const shots = [];
  if (Array.from(cols).some((c) => !c?.trim())) throw Error("XLSX column");
  for (const { cells, img } of rows) {
    const record = Object.fromEntries(
      base.map((key, i) => [key, cells[i] ?? ""]),
    );
    const {
      code = "",
      scale = "",
      sec = "",
      text = "",
      prompt = record.fullPrompt ?? "",
    } = record;
    if (!img && !cells.slice(0, base.length + cols.length).some(Boolean))
      continue;
    if (!img && record.img) throw Error("XLSX image");
    const meta =
      modern || marker === "_loyo"
        ? JSON.parse(cells[labels.length - 1] || "{}")
        : {};
    shots.push({
      code,
      custom: meta.code === code ? meta.custom : !!code,
      img,
      scale,
      sec,
      text,
      prompt,
      extras:
        meta.extras?.map((e) => e.text).join(" ") === prompt
          ? meta.extras
          : undefined,
      ...Object.fromEntries(
        cols.map((v, i) => ["c_" + v, cells[base.length + i] || ""]),
      ),
    });
  }
  return { shots, cols };
}
