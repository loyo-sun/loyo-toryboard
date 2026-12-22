import { framesFor, fitFrame, compactWidth, scaleText } from "./shotLayout.mjs";
import { exportFields, fieldLabel } from "./exportFields.mjs";
import { guideRows } from "./shotGuide.mjs";
import {
  PDFDocument,
  PDFName,
  PDFArray,
  PDFDict,
  PDFRawStream,
  decodePDFRawStream,
} from "pdf-lib";
const attachment = "loyo-shots.json";
export async function readPdf(bytes) {
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  const files = pdf.catalog
    .lookup(PDFName.of("Names"), PDFDict)
    .lookup(PDFName.of("EmbeddedFiles"), PDFDict)
    .lookup(PDFName.of("Names"), PDFArray);
  for (let i = 0; i < files.size(); i += 2) {
    if (files.lookup(i).decodeText() !== attachment) continue;
    const stream = files
      .lookup(i + 1, PDFDict)
      .lookup(PDFName.of("EF"), PDFDict)
      .lookup(PDFName.of("F"), PDFRawStream);
    return JSON.parse(
      new TextDecoder().decode(decodePDFRawStream(stream).decode()),
    );
  }
  throw Error("PDF");
}
export async function shotPdf(data, en, photo) {
  const pdf = await PDFDocument.create();
  const title = en ? "Shot list" : "分镜脚本";
  pdf.setTitle(data.name || title);
  await pdf.attach(new TextEncoder().encode(JSON.stringify(data)), attachment, {
    mimeType: "application/json",
  });
  const c = document.createElement("canvas");
  c.width = 2382;
  c.height = 1684;
  const g = c.getContext("2d");
  g.scale(2, 2);
  function font(size, bold = false) {
    g.font =
      (bold ? "600 " : "") +
      size +
      'px -apple-system, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Heiti TC", "Songti SC", sans-serif';
  }
  function label(text, x, y, max, color = "#232631") {
    g.fillStyle = color;
    g.fillText(text, x, y, max);
  }
  function wrap(text, max) {
    const lines = [];
    for (const line of String(text).split("\n")) {
      let row = "",
        width = 0;
      for (const ch of line) {
        const add = g.measureText(ch).width;
        if (width + add > max && row && !"，。！？、；：）】".includes(ch)) {
          lines.push(row);
          width = 0;
          row = "";
        }
        row += ch;
        width += add;
      }
      lines.push(row);
    }
    return lines;
  }
  const keys = data.fields ?? exportFields(data.cols);
  const frames = await framesFor(data.shots, keys, photo);
  // Keep standard fields distinct. Group numerous custom fields on paper.
  const custom = keys.filter((k) => k.startsWith("c_"));
  const groups = keys.filter((k) => !k.startsWith("c_")).map((k) => [k]);
  if (custom.length > 2) groups.push(custom);
  else groups.push(...custom.map((k) => [k]));
  const headings = groups.map((group) =>
    group.length > 1
      ? en
        ? "Custom fields"
        : "自定义列"
      : fieldLabel(group[0], en),
  );
  const compact = new Set(["code", "scale", "sec"]);
  font(15, true);
  const widths = groups.map(([k]) => {
    if (k === "img") return frames.portrait ? 188 : 292;
    if (!compact.has(k)) return 0;
    const [min, max] = {
      code: [52, 108],
      scale: [en ? 66 : 56, en ? 124 : 88],
      sec: [en ? 78 : 88, 92],
    }[k];
    return compactWidth(
      k,
      data.shots,
      en,
      (v) => g.measureText(v).width,
      min,
      max,
      18,
    );
  });
  const weights = groups.map(([k], i) =>
    widths[i] ? 0 : k === "fullPrompt" ? 1.35 : k === "text" ? 1.2 : 1,
  );
  const fixed = widths.reduce((a, b) => a + b, 0);
  const total = weights.reduce((a, b) => a + b, 0);
  if (total)
    weights.forEach((weight, i) => {
      widths[i] += (weight * (1119 - fixed)) / total;
    });
  const tableWidth = widths.reduce((a, b) => a + b, 0);
  const origin = (1191 - tableWidth) / 2;
  let y,
    page = 0;
  function start() {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 1191, 842);
    g.fillStyle = "#ffcf49";
    g.fillRect(36, 32, 7, 27);
    font(23, true);
    label(data.name || title, 56, 54, 850);
    font(14);
    label(
      data.shots.length ? title : en ? "Blank template" : "空白模板",
      996,
      52,
      150,
    );
    g.fillStyle = "#262933";
    g.fillRect(origin, 78, tableWidth, 39);
    font(14, true);
    let x = origin;
    headings.forEach((h, i) => {
      const center = compact.has(groups[i][0]) || groups[i][0] === "img";
      g.textAlign = center ? "center" : "left";
      label(h, x + (center ? widths[i] / 2 : 8), 103, widths[i] - 12, "#fff");
      g.textAlign = "left";
      x += widths[i];
    });
    y = 117;
    page++;
  }
  async function end() {
    font(12);
    label("LOYO   /   STORYBOARD", 36, 816, 300, "#727783");
    label(String(page).padStart(2, "0"), 1110, 816, 44);
    const jpg = await pdf.embedJpg(c.toDataURL("image/jpeg", 0.94));
    pdf
      .addPage([842, 595])
      .drawImage(jpg, { x: 0, y: 0, width: 842, height: 595 });
  }
  start();
  for (const x of data.shots.length ? data.shots : Array(5).fill(null)) {
    font(15);
    const columns = groups.map((group, i) =>
      group.flatMap((k) => {
        const v = k === "img" ? "" : k === "scale" ? scaleText(x, en) : x?.[k];
        const prefix = group.length > 1 ? fieldLabel(k, en) + "  " : "";
        return wrap(prefix + (v ?? ""), widths[i] - 16);
      }),
    );
    const image = await frames.get(x);
    const frame = image
      ? fitFrame(image, widths[groups.findIndex(([k]) => k === "img")] - 4)
      : null;
    const minHeight = frame ? Math.min(673, frame.height + 4) : x ? 46 : 134;
    let remaining = Math.max(...columns.map((a) => a.length));
    while (remaining > 0) {
      if (
        y > 117 &&
        y + Math.max(minHeight, Math.min(remaining, 29) * 22 + 24) > 790
      ) {
        await end();
        start();
      }
      const count = Math.min(remaining, Math.floor((790 - y - 24) / 22));
      const height = Math.max(minHeight, count * 22 + 24);
      let left = origin;
      for (const [i, col] of columns.entries()) {
        g.strokeStyle = "#d6dae1";
        g.strokeRect(left, y, widths[i], height);
        const key = groups[i][0],
          center = compact.has(key);
        font(15, key === "code");
        const lines = col.splice(0, count);
        if (key === "code" && !lines.length && x)
          lines.push(String(x.code ?? ""));
        g.textAlign = center ? "center" : "left";
        const baseline = center ? height / 2 + 5 - (lines.length - 1) * 11 : 26;
        lines.forEach((v, j) =>
          label(
            v,
            left + (center ? widths[i] / 2 : 8),
            y + baseline + j * 22,
            widths[i] - 14,
          ),
        );
        g.textAlign = "left";
        if (key === "img" && frame) {
          const scale = Math.min(1, (height - 4) / frame.height);
          const w = frame.width * scale,
            h = frame.height * scale;
          g.drawImage(
            image,
            left + (widths[i] - w) / 2,
            y + (height - h) / 2,
            w,
            h,
          );
        }
        left += widths[i];
      }
      remaining -= count;
      y += height;
      if (remaining > 0) {
        await end();
        start();
      }
    }
  }
  await end();
  if (!data.shots.length) {
    page++;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 1191, 842);
    g.fillStyle = "#ffcf49";
    g.fillRect(36, 32, 7, 27);
    font(23, true);
    label(
      en ? "Shot list · Output rules" : "分镜脚本 · 输出规范",
      56,
      54,
      1000,
    );
    const cols = [36, 276, 915, 1155];
    let top = 78;
    for (const [i, row] of guideRows(en, "pdf", keys).entries()) {
      const h = i === 0 ? 40 : 66;
      g.fillStyle = i === 0 ? "#262933" : i % 2 ? "#f2f4f7" : "#fff";
      g.fillRect(36, top, 1119, h);
      row.forEach((v, j) => {
        const w = cols[j + 1] - cols[j] - 28;
        font(15, !i || !j);
        const lines = wrap(v, w);
        const lineHeight = Math.min(20, (h - 8) / lines.length);
        lines.forEach((line, k) =>
          label(
            line,
            cols[j] + 14,
            top + h / 2 + 5 + (k - (lines.length - 1) / 2) * lineHeight,
            w,
            i ? "#232631" : "#fff",
          ),
        );
      });
      top += h;
    }
    await end();
  }
  return pdf.save();
}
