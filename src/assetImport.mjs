const types = ["角色", "场景", "道具"];
const names = ["Character", "Scene", "Prop"];
export function assetTemplate(en, json) {
  const type = en ? names[0] : types[0],
    name = en ? "Sample character" : "示例角色",
    text = en ? "Replace this example" : "请替换为实际描述";
  return json
    ? JSON.stringify({ assets: [{ type, name, text, images: [] }] }, null, 2)
    : "\uFEFF" +
        (en ? "Type,Name,Description" : "类型,名称,描述") +
        "\r\n" +
        [type, name, text].join(",") +
        "\r\n";
}
function csv(source, error) {
  const rows = [];
  let row = [],
    field = "",
    quoted = false,
    closed = false;
  for (let i = 0; i <= source.length; i++) {
    const c = source[i] ?? "\n";
    if (quoted) {
      if (c !== '"') field += c;
      else if (source[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === "," || c === "\r" || c === "\n") {
      row.push(field.trim());
      field = "";
      closed = false;
      if (c !== ",") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else if (c === '"' && !field && !closed) quoted = true;
    else if (closed || c === '"') throw Error(error);
    else field += c;
  }
  if (quoted) throw Error(error);
  const head = (rows.shift() || []).map((v) => v.toLowerCase());
  const indices = [
    ["类型", "type"],
    ["名称", "name"],
    ["描述", "description", "text"],
  ].map((keys) => head.findIndex((v) => keys.includes(v)));
  if (indices[0] < 0 || indices[1] < 0) throw Error(error);
  return rows.map((r) => {
    if (r.length > head.length) throw Error(error);
    return { type: r[indices[0]], name: r[indices[1]], text: r[indices[2]] };
  });
}
export async function parseAssets(source, format, existing, en, decode) {
  const t = (cn, eng) => (en ? eng : cn);
  source = source.replace(/^\uFEFF/, "");
  let rows;
  if (format === "csv")
    rows = csv(
      source,
      t(
        "CSV 格式有误，请按模板填写，含逗号的描述需用双引号包裹。",
        "Invalid CSV. Use the template and quote descriptions containing commas.",
      ),
    );
  else if (format === "json") {
    let data;
    try {
      data = JSON.parse(source);
    } catch {
      throw Error(
        t("JSON 格式有误，请检查模板。", "Invalid JSON. Check the template."),
      );
    }
    rows = Array.isArray(data) ? data : data?.assets;
  } else
    throw Error(t("请选择 CSV 或 JSON 文件。", "Choose a CSV or JSON file."));
  if (!Array.isArray(rows) || !rows.length)
    throw Error(
      t(
        "未找到资产，请先填写模板。",
        "No assets found. Fill in the template first.",
      ),
    );
  const seen = new Set(existing.map((a) => a.name.trim()));
  const result = [];
  for (const [i, r] of rows.entries()) {
    const fail = (zh, eng) => {
      throw Error(
        t("第 " + (i + 1) + " 条资产：" + zh, "Asset " + (i + 1) + ": " + eng),
      );
    };
    const raw = String(r?.type ?? r?.类型 ?? "").trim();
    const type = types.includes(raw)
      ? raw
      : types[names.findIndex((n) => n.toLowerCase() === raw.toLowerCase())];
    if (!type)
      fail("类型须为角色、场景或道具。", "Choose Character, Scene or Prop.");
    const name = r.name ?? r.名称,
      text = r.text ?? r.description ?? r.描述 ?? "";
    if (typeof name !== "string" || !name.trim())
      fail("名称不能为空。", "Name is required.");
    if (seen.has(name.trim()))
      fail(
        "名称重复「" + name.trim() + "」。",
        "Duplicate name: " + name.trim(),
      );
    seen.add(name.trim());
    if (typeof text !== "string")
      fail("描述须为文字。", "Description must be text.");
    const images = r.images ?? [];
    if (!Array.isArray(images))
      fail("images 应为图片数组。", "Expected an images array.");
    if (r.img && !images.includes(r.img)) images.unshift(r.img);
    for (const uri of images) {
      try {
        if (
          typeof uri !== "string" ||
          !/^data:image\/[a-z0-9.+-]+;base64,/i.test(uri)
        )
          throw Error();
        await decode(uri);
      } catch {
        fail(
          "请使用有效的 Base64 图片数据地址。",
          "Expected valid Base64 image data URLs.",
        );
      }
    }
    result.push({
      type,
      name: name.trim(),
      text,
      images,
      img: images[0] ?? null,
    });
  }
  return result;
}

export async function exportAssets(rows, format, en, embed) {
  if (format === "csv") {
    const cell = (value) => {
      let text = String(value ?? "");
      if (/^\s*[=+@-]/.test(text)) text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    };
    return (
      "\uFEFF" +
      (en ? "Type,Name,Description" : "类型,名称,描述") +
      "\r\n" +
      rows
        .map(({ type, name, text }) =>
          [en ? (names[types.indexOf(type)] ?? type) : type, name, text]
            .map(cell)
            .join(","),
        )
        .join("\r\n") +
      "\r\n"
    );
  }
  const assets = [];
  for (const row of rows) {
    const images = [];
    for (const v of assetImages(row)) {
      try {
        const uri = await embed(v);
        if (!/^data:image\/[a-z0-9.+-]+;base64,/i.test(uri)) throw Error();
        images.push(uri);
      } catch {
        throw Error(
          en
            ? "Cannot embed image " +
                (images.length + 1) +
                " for " +
                row.name +
                ". Check the image or export CSV."
            : "「" +
                row.name +
                "」第 " +
                (images.length + 1) +
                " 张图片无法嵌入，请检查图片或改用 CSV。",
        );
      }
    }
    assets.push({
      type: row.type,
      name: row.name,
      text: row.text ?? "",
      images,
    });
  }
  return JSON.stringify({ assets }, null, 2);
}
export function assetImages(d) {
  const has = (v) => v !== null && v !== undefined && v !== "";
  const images = Array.isArray(d.images) ? d.images.filter(has) : [];
  if (!has(d.img) || images[0] === d.img) return images;
  const index = images.indexOf(d.img);
  if (index >= 0) images.splice(index, 1);
  return [d.img, ...images];
}
