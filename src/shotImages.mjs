export function pastedImage(clip) {
  if (!clip) return;
  for (const item of Array.from(clip.items || [])) {
    if (item.kind === "file" && item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) return file;
    }
  }
  return Array.from(clip.files || []).find((f) => f.type.startsWith("image/"));
}

export const initialFrame = {
  turn: 0,
  flip: false,
  zoom: 1,
  dx: 0,
  dy: 0,
  crop: false,
};

export function frameGeometry(width, height, ratio, state) {
  const swapped = state.turn % 2 !== 0;
  const w = swapped ? height : width,
    h = swapped ? width : height;
  const aspect = state.crop ? ratio : w / h;
  const cw = Math.min(w, h * aspect) / state.zoom,
    ch = cw / aspect;
  const maxX = (w - cw) / 2,
    maxY = (h - ch) / 2;
  const clamp = (v, m) => Math.max(-m, Math.min(v, m));
  return {
    width: Math.max(1, Math.round(cw)),
    height: Math.max(1, Math.round(ch)),
    x: clamp(state.dx, maxX),
    y: clamp(state.dy, maxY),
  };
}

export function renderFrame(canvas, image, ratio, state, preview) {
  const frame = frameGeometry(image.width, image.height, ratio, state);
  const scale = preview
    ? Math.min(1, 1100 / frame.width, 740 / frame.height)
    : 1;
  canvas.width = Math.max(1, Math.round(frame.width * scale));
  canvas.height = Math.max(1, Math.round(frame.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(scale, scale);
  ctx.translate(frame.x, frame.y);
  if (state.flip) ctx.scale(-1, 1);
  ctx.rotate((state.turn * Math.PI) / 2);
  ctx.drawImage(image, -image.width / 2, -image.height / 2);
  return frame;
}
