function parseUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw Error("URL");
  }
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
    url.username ||
    url.password ||
    url.hash
  )
    throw Error("URL");
  return url;
}
export function endpoint(value, edit = false) {
  const url = parseUrl(value);
  if (url.search) throw Error("URL");
  const base = url.pathname
    .replace(/\/+$/, "")
    .replace(/\/images(?:\/(?:generations|edits))?$/, "");
  url.pathname =
    (base || "/v1") + "/images/" + (edit ? "edits" : "generations");
  return url.href;
}
function decodeImage(uri) {
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(
    uri,
  );
  if (!match) throw Error("REF");
  try {
    return new Blob([Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0))], {
      type: "image/" + match[1],
    });
  } catch {
    throw Error("REF");
  }
}
async function imageResult(item, signal) {
  let value = item?.b64_json || item?.url;
  if (typeof value !== "string" || !value) throw Error("NO_IMAGE");
  if (item.b64_json && !value.startsWith("data:")) {
    value = value.replace(/\s/g, "");
    const type = value.startsWith("/9j/")
      ? "jpeg"
      : value.startsWith("UklGR")
        ? "webp"
        : "png";
    value = "data:image/" + type + ";base64," + value;
  }
  if (/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value))
    return value;
  try {
    const url = parseUrl(value);
    const res = await fetch(url.href, {
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal,
    });
    if (!res.ok) throw Error();
    const blob = await res.blob();
    if (!/^image\/(png|jpeg|webp)$/i.test(blob.type)) throw Error();
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 32768)
      binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return "data:" + blob.type + ";base64," + btoa(binary);
  } catch {
    throw Error("DOWNLOAD");
  }
}
export async function generateImage(
  { url, key, model },
  { prompt, ratio, assets },
) {
  if (!key || !model) throw Error("CONFIG");
  const files = [];
  const context = assets.map((a) => {
    const start = files.length + 1;
    for (const image of a.images) files.push(decodeImage(image));
    return JSON.stringify({
      name: a.name,
      type: a.type,
      description: a.text,
      referenceImages: a.images.map((_, i) => start + i),
    });
  });
  const [w, h] = ratio.split(":").map(Number);
  const fields = {
    model,
    prompt: [prompt, "Aspect ratio: " + ratio, ...context].join("\n"),
    size: w === h ? "1024x1024" : w > h ? "1536x1024" : "1024x1536",
  };
  const headers = { Authorization: "Bearer " + key };
  let body;
  if (files.length) {
    body = new FormData();
    for (const [k, v] of Object.entries(fields)) body.append(k, v);
    files.forEach((file, i) =>
      body.append(
        "image[]",
        file,
        "ref-" + (i + 1) + "." + file.type.split("/")[1],
      ),
    );
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(fields);
  }
  const signal = AbortSignal.timeout(480000);
  const res = await fetch(endpoint(url, !!files.length), {
    method: "POST",
    headers,
    body,
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
  });
  if (!res.ok)
    throw Error(
      {
        401: "AUTH",
        403: "AUTH",
        404: "PATH",
        413: "SIZE",
        429: "LIMIT",
        400: "INPUT",
        422: "INPUT",
      }[res.status] || "SERVICE",
    );
  const result = await res.json().catch(() => null);
  return { image: await imageResult(result?.data?.[0], signal) };
}
