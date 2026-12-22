// Each table needs a single frame width. Use the first actual frame for
// orientation, then size every row from its own image (including mixed shots).
export async function framesFor(shots, keys, photo) {
  const first = keys.includes("img") && shots.find((x) => x.img);
  const sample = first ? await photo(first.img) : null;
  return {
    portrait: !!sample && sample.width < sample.height,
    get: async (row) =>
      !first || !row?.img ? null : row === first ? sample : photo(row.img),
  };
}
export function fitFrame(image, width) {
  return {
    width,
    height: Math.max(1, Math.round((width * image.height) / image.width)),
  };
}
export function scaleText(row, en) {
  return en ? (row?.scaleLabel ?? row?.scale) : row?.scale;
}
export function compactWidth(key, rows, en, measure, min, max, padding) {
  let width = min;
  for (const row of rows) {
    const value = key === "scale" ? scaleText(row, en) : row[key];
    width = Math.max(width, measure(String(value ?? "")) + padding);
    if (width >= max) return max;
  }
  return Math.ceil(width);
}
export function units(text) {
  let n = 0;
  for (const ch of text) n += ch.codePointAt(0) > 255 ? 2 : 1;
  return n;
}
