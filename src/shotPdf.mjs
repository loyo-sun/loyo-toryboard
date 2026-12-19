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
      'px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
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
        if (width + add > max && row) {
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
  // Group related text fields to keep long notes readable on a landscape page.
  const groups = [
    ["code"],
    ["img"],
    ["scale", "sec"],
    ["text", ...data.cols.map((c) => "c_" + c)],
    ["prompt", "fullPrompt"],
  ]
    .map((group) => group.filter((k) => keys.includes(k)))
    .filter((group) => group.length);
  const headings = groups.map((group) => {
    const labels = group
      .filter((k) => !k.startsWith("c_"))
      .map((k) => fieldLabel(k, en));
    if (group.some((k) => k.startsWith("c_")))
      labels.push(en ? "Custom fields" : "自定义列");
    return labels.join(" / ");
  });
  const weights = groups.map(
    ([key]) =>
      ({
        code: 80,
        img: 244,
        scale: 145,
        sec: 115,
        prompt: 360,
        fullPrompt: 360,
      })[key] ?? 300,
  );
  const total = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map((w) => (1119 * w) / total);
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
    g.fillRect(36, 78, 1119, 39);
    font(14, true);
    let x = 36;
    headings.forEach((h, i) => {
      label(h, x + 12, 103, widths[i] - 20, "#fff");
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
        const v =
          k === "img"
            ? ""
            : k === "scale" && en
              ? (x?.scaleLabel ?? x?.scale)
              : k === "sec" && x
                ? x.sec + " s"
                : x?.[k];
        const prefix =
          k.startsWith("c_") ||
          (group.length > 1 && ["prompt", "fullPrompt"].includes(k))
            ? fieldLabel(k, en) + "  "
            : "";
        return wrap(prefix + (v ?? ""), widths[i] - 28);
      }),
    );
    const image = x?.img ? await photo(x.img) : null;
    let remaining = Math.max(...columns.map((a) => a.length));
    while (remaining > 0) {
      if (
        y + 134 > 790 ||
        (remaining <= 29 && y + remaining * 22 + 24 > 790 && y > 117)
      ) {
        await end();
        start();
      }
      const count = Math.min(remaining, Math.floor((790 - y - 24) / 22));
      const height = Math.max(134, count * 22 + 24);
      let left = 36;
      for (const [i, col] of columns.entries()) {
        g.strokeStyle = "#d6dae1";
        g.strokeRect(left, y, widths[i], height);
        font(15, i === 0);
        col
          .splice(0, count)
          .forEach((v, j) =>
            label(v, left + 12, y + 26 + j * 22, widths[i] - 22),
          );
        if (groups[i][0] === "img" && image) {
          const factor = Math.min(
              (widths[i] - 24) / image.width,
              116 / image.height,
            ),
            w = image.width * factor,
            h = image.height * factor;
          g.drawImage(image, left + (widths[i] - w) / 2, y + 9, w, h);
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
