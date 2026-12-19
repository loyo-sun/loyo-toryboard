export const standardFields = [
  "code",
  "img",
  "scale",
  "sec",
  "text",
  "prompt",
  "fullPrompt",
];
export const fieldNames = {
  code: ["镜号", "Shot"],
  img: ["画面", "Frame"],
  scale: ["景别", "Scale"],
  sec: ["时长（秒）", "Seconds"],
  text: ["画面内容", "Description"],
  prompt: ["补充提示词", "Additional prompt"],
  fullPrompt: ["完整提示词", "Full prompt"],
};
export function exportFields(cols) {
  return [...standardFields, ...cols.map((c) => "c_" + c)];
}
export function fieldLabel(key, en) {
  return key.startsWith("c_") ? key.slice(2) : fieldNames[key][Number(en)];
}
export function selectFields(data, keys) {
  if (!keys) return data;
  const fields = exportFields(data.cols).filter((key) => keys.includes(key));
  if (!fields.length) throw Error("No fields selected");
  const keep = new Set(fields);
  if (keep.has("code")) keep.add("custom");
  if (keep.has("scale")) keep.add("scaleLabel");
  if (keep.has("prompt")) keep.add("extras");
  return {
    ...data,
    fields,
    cols: data.cols.filter((c) => keep.has("c_" + c)),
    shots: data.shots.map((row) =>
      Object.fromEntries(Object.entries(row).filter(([key]) => keep.has(key))),
    ),
  };
}
