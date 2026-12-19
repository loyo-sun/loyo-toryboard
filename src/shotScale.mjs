export const sizes = [
  "大远景",
  "远景",
  "全景",
  "中景",
  "近景",
  "特写",
  "大特写",
];

export function scaleFromFile(value, translations) {
  if (typeof value !== "string") throw new TypeError("Invalid shot scale");
  const name = value.trim();
  if (!name) return "全景";
  return (
    sizes.find((k) => translations[k]?.toLowerCase() === name.toLowerCase()) ??
    name
  );
}

export function scaleChoices(shots) {
  return [...new Set([...sizes, ...shots.map((s) => s.scale).filter(Boolean)])];
}
