export const projectKeys = { new: "N", load: "O", export: "S", library: "T" };

export function projectShortcut(e) {
  if (
    !(e.ctrlKey || e.metaKey) ||
    e.shiftKey ||
    e.isComposing ||
    e.getModifierState?.("AltGraph")
  )
    return;
  const letter =
    e.altKey && /^Key[NT]$/.test(e.code)
      ? e.code.slice(3)
      : e.key.toUpperCase();
  if (e.altKey && letter !== "N" && letter !== "T") return;
  const match = Object.entries(projectKeys).find(
    ([, value]) => value === letter,
  );
  if (!match) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!e.repeat) return match[0];
}
