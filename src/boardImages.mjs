// Keep the original aspect ratio and enough device pixels at maximum board zoom.
export function boardPixels(w, h, cardWidth, zoom, density) {
  const width = Math.min(
    w,
    Math.ceil(cardWidth * zoom * Math.max(1, density || 1)),
  );
  const height = Math.ceil((h * width) / w);
  if (Math.max(width, height) > 16384 || width * height > 32000000) return null;
  return { width, height };
}

export function drawBoardImage(image, pixels) {
  const canvas = document.createElement("canvas");
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function encodeBoardImage(canvas, type, quality) {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob?.size ? resolve(blob) : reject(new Error("Image encoding failed")),
      type,
      quality,
    ),
  );
}

// Inspect container chunks without decoding an animation into a single frame.
async function animated(file) {
  const png = file.type === "image/png";
  if (!png && file.type !== "image/webp") return false;
  const bytes = new DataView(await file.slice(0, 65536).arrayBuffer());
  for (let i = png ? 8 : 12; i + 8 <= bytes.byteLength;) {
    const name = bytes.getUint32(i + (png ? 4 : 0));
    if (png) {
      if (name === 0x6163544c) return true; // acTL
      if (name === 0x49444154) return false; // IDAT
      i += 12 + bytes.getUint32(i);
    } else {
      if (name === 0x414e494d) return true; // ANIM
      if (name === 0x56503858 && i + 8 < bytes.byteLength)
        return !!(bytes.getUint8(i + 8) & 2); // VP8X
      if (name === 0x56503820 || name === 0x5650384c) return false;
      const n = bytes.getUint32(i + 4, true);
      i += 8 + n + (n % 2);
    }
  }
  return true;
}

export async function compactBoardImage(file, image, pixels) {
  if (!pixels || !/^image\/(png|jpeg|webp|bmp)$/i.test(file.type)) return file;
  const resized = pixels.width < image.naturalWidth;
  const lossless = /png|bmp/.test(file.type);
  // Do not repeatedly re-encode already sized photographs.
  if (!resized && (!lossless || file.size < 32768)) return file;
  let canvas,
    best = file;
  try {
    if (await animated(file)) return file;
    canvas = drawBoardImage(image, pixels);
    async function tryFormat(type, quality) {
      const result = await encodeBoardImage(canvas, type, quality);
      if (result.size < best.size) best = result;
      return result.type === type;
    }
    if (lossless && resized) await tryFormat("image/png");
    // Prefer the lossless version of flat graphics, diagrams and text.
    if (lossless && best.size < pixels.width * pixels.height * 0.18)
      return best;
    const webp = await tryFormat("image/webp", lossless ? 0.93 : 0.9);
    if (!webp && file.type === "image/jpeg")
      await tryFormat("image/jpeg", 0.92);
  } catch {
    // Preserve the smallest valid file if this browser cannot encode the format.
  } finally {
    if (canvas) canvas.width = canvas.height = 0;
  }
  return best;
}
