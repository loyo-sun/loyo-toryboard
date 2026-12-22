import { test } from "node:test";
import assert from "node:assert/strict";
import { endpoint, generateImage } from "../src/imageApi.mjs";
const config = {
  url: "https://images.example/v1",
  model: "demo",
  key: "fixture-key",
};
const shot = { prompt: "Moon", ratio: "9:16", assets: [] };
const img = "data:image/png;base64,iVBORw==";
test("accepts base and full paths, rejects insecure remote URLs and embedded credentials", () => {
  assert.equal(
    endpoint("https://images.example"),
    config.url + "/images/generations",
  );
  assert.equal(
    endpoint(config.url + "/images/generations/", true),
    config.url + "/images/edits",
  );
  assert.equal(
    endpoint("http://localhost:1234/custom"),
    "http://localhost:1234/custom/images/generations",
  );
  for (const bad of [
    "http://images.example",
    "https://user@images.example",
    "https://images.example?key=123",
    "file:///tmp/a",
  ])
    assert.throws(() => endpoint(bad), /URL/);
});
test("generation uses JSON, bearer header and portrait size", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, req) => {
    assert.equal(url, config.url + "/images/generations");
    assert.equal(req.headers.Authorization, "Bearer fixture-key");
    assert.equal(req.redirect, "error");
    assert.deepEqual(JSON.parse(req.body), {
      model: "demo",
      prompt: "Moon\nAspect ratio: 9:16",
      size: "1024x1536",
    });
    return Response.json({ data: [{ b64_json: img.split(",")[1] }] });
  });
  assert.equal((await generateImage(config, shot)).image, img);
});
test("all references are sent as files and the output URL receives no credentials", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, req) => {
    if (url === "https://cdn.example/render") {
      assert.equal(req.headers, undefined);
      assert.equal(req.credentials, "omit");
      return new Response(Buffer.from("iVBORw==", "base64"), {
        headers: { "content-type": "image/png" },
      });
    }
    assert.equal(url, config.url + "/images/edits");
    assert.equal(req.body.getAll("image[]").length, 2);
    assert.match(req.body.get("prompt"), /pilot/);
    assert.equal(req.body.get("size"), "1536x1024");
    return Response.json({ data: [{ url: "https://cdn.example/render" }] });
  });
  assert.equal(
    (
      await generateImage(config, {
        ...shot,
        ratio: "16:9",
        assets: [
          { name: "Lin", type: "character", text: "pilot", images: [img, img] },
        ],
      })
    ).image,
    img,
  );
});
test("errors do not echo provider secrets or silently drop invalid references", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("fixture-key", { status: 401 }),
  );
  await assert.rejects(generateImage(config, shot), { message: "AUTH" });
  await assert.rejects(
    generateImage(config, { ...shot, assets: [{ images: ["bad"] }] }),
    { message: "REF" },
  );
});
