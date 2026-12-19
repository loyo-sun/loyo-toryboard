export const maxCanvasZoom = 4;
export function evalRatio(r) {
  let [w, h] = r.split(":");
  return +w / +h;
}
export function zoomCamera([x, y, z], factor, cx, cy) {
  const next = Math.max(0.2, Math.min(maxCanvasZoom, z * factor));
  return next === z
    ? [x, y, z]
    : [cx - ((cx - x) * next) / z, cy - ((cy - y) * next) / z, next];
}
