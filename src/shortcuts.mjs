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

export function zoomKey(e, mac) {
  if (e.isComposing || e.altKey || !(mac ? e.metaKey : e.ctrlKey)) return;
  if (e.key === "+" || e.key === "=" || e.code === "NumpadAdd") return 1.25;
  if (e.key === "-" || e.key === "−" || e.code === "NumpadSubtract") return 0.8;
}

// Pixel scrolling is shared by mice and trackpads. Use wheel notches when
// available, and let Command explicitly zoom even on smooth-scroll hardware.
export function wheelZoom(e, mac, recentPan) {
  const { deltaY: y, deltaX: x, deltaMode: mode } = e;
  if (!y) return;
  const step = Math.abs(y),
    legacy = Math.abs(e.wheelDeltaY || 0);
  const fixedStep =
    Number.isInteger(step) && (step % 100 === 0 || step % 120 === 0);
  const notch =
    legacy > 0 && legacy % 120 === 0 && (legacy !== step * 3 || step >= 40);
  const mouse =
    mode !== 0 ||
    (!x && (fixedStep || notch) && (!recentPan || legacy !== step * 3));
  if (!mouse && !e.ctrlKey && !(mac && e.metaKey)) return;
  const amount = mode === 1 ? y * 32 : mode === 2 ? Math.sign(y) * 120 : y;
  const speed = e.ctrlKey && !mode ? 0.01 : mouse ? 0.0015 : 0.006;
  return Math.exp(-Math.max(-0.65, Math.min(0.65, amount * speed)));
}
