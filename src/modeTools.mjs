export const defaultFields = ["name", "brief", "ratio", "scale", "sec", "text"];
export const promptFields = [
  ["code", "镜头号", "Shot number"],
  ["name", "项目名称", "Project name"],
  ["brief", "统一上下文", "Shared context"],
  ["ratio", "画幅", "Aspect ratio"],
  ["scale", "景别", "Shot size"],
  ["sec", "时长", "Duration"],
  ["text", "画面内容", "Description"],
];
// Shot edits and reorders replace the array. Reuse one lookup across all rows.
const shotIndices = new WeakMap();
export function shotIndex(p, x) {
  let lookup = shotIndices.get(p.shots);
  if (!lookup) {
    lookup = new Map(p.shots.map((shot, i) => [shot.id, i]));
    shotIndices.set(p.shots, lookup);
  }
  return lookup.get(x.id) ?? p.shots.length;
}
export function promptSlots(p, x, code, scale, seconds, en) {
  const fields = new Set(p.cfg?.promptFields ?? defaultFields);
  const part = (key, value) =>
    fields.has(key) ? String(value ?? "").trim() : "";
  const columns = p.cols
    .filter((c) => fields.has("c_" + c) && String(x["c_" + c] ?? "").trim())
    .map((c) => c + (en ? ": " : "：") + x["c_" + c])
    .join(en ? ", " : "，");
  // Stable slot numbers keep manual text anchored when fields are toggled.
  return [
    [8, part("code", (en ? "Shot " : "镜头 ") + code)],
    [0, part("name", p.name)],
    [1, part("brief", p.brief)],
    [2, part("ratio", p.cfg?.ratio || p.ratio || "16:9")],
    [3, part("scale", scale)],
    [4, part("sec", seconds)],
    [5, part("text", x.text)],
    [6, columns],
    [7, ""],
  ];
}
export function renamePromptColumn(cfg, from, to) {
  if (!from || !cfg?.promptFields) return cfg;
  return {
    ...cfg,
    promptFields: cfg.promptFields.flatMap((k) =>
      k !== "c_" + from ? [k] : to ? ["c_" + to] : [],
    ),
  };
}
export function matches(q, fields) {
  const words = q.trim().toLowerCase().split(/\s+/);
  const text = fields.join(" ").toLowerCase();
  return words.every((word) => text.includes(word));
}
export function linkCard(items, source, kind, id) {
  return items.map((card) =>
    card.id !== source ||
    card.targets?.some((t) => t.kind === kind && t.id === id)
      ? card
      : { ...card, targets: [...(card.targets || []), { kind, id }] },
  );
}

// Numeric input matches padded labels, while alphanumeric codes keep their zeros.
export function shotChoices(shots, custom, query) {
  const key = (v) =>
    String(v)
      .trim()
      .toLowerCase()
      .replace(/^0+(?=\d+$)/, "");
  const term = key(query);
  const rows = shots.map((shot, index) => {
    const code = String(
      (custom && shot.code) || String(index + 1).padStart(2, "0"),
    );
    return { shot, code, key: key(code) };
  });
  const taken = new Set(rows.map((r) => r.key));
  let next = shots.length + 1;
  while (taken.has(String(next))) next++;
  const suggested = String(next).padStart(2, "0");
  const exact = term ? rows.filter((r) => r.key === term) : [];
  const partial = rows.filter(
    (r) =>
      !term ||
      (r.key !== term &&
        (r.key.includes(term) ||
          r.code.toLowerCase().includes(query.trim().toLowerCase()))),
  );
  return {
    exact,
    rows: [...exact, ...partial],
    suggested,
    create: exact.length ? null : query.trim() || suggested,
  };
}
