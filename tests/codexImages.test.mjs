import { test } from "node:test";
import assert from "node:assert/strict";
import { request } from "node:http";
import { connector, inputFor, outputFor } from "../public/loyo-codex.mjs";
const png =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const image = "data:image/png;base64," + png;
const data = {
  prompt: "@Lin climbs",
  ratio: "9:16",
  assets: [
    { name: "Lin", type: "角色", text: "blue shirt", images: [image, image] },
  ],
};
test("ordered multimodal input uses the prompt and all asset views", () => {
  const parts = inputFor(data);
  assert.match(parts[0].text, /9:16.*@Lin climbs/);
  assert.match(parts[1].text, /blue shirt/);
  assert.deepEqual(
    parts.slice(2).map((x) => x.url),
    [image, image],
  );
  assert.throws(() => inputFor({ ...data, prompt: " " }));
  assert.throws(() =>
    inputFor({
      ...data,
      assets: [{ ...data.assets[0], images: ["file:///tmp/path"] }],
    }),
  );
});
test("rejects invalid, empty and quota-limited generations", async () => {
  await assert.rejects(outputFor({ result: "not-an-image" }), /NO_IMAGE/);
  await assert.rejects(
    outputFor({ failure: { type: "usageLimitExceeded" } }),
    /LIMIT/,
  );
  await assert.rejects(outputFor({ fileId: "file" }), /NO_IMAGE/);
  assert.equal(await outputFor({ result: png }), image);
});
test("localhost authorization requires explicit confirmation and is origin-bound and revocable", async (t) => {
  const site = "https://loyotoryboard.vercel.app",
    local = "http://127.0.0.1:17642";
  let calls = 0;
  const server = connector(async (input) => {
    calls++;
    assert.deepEqual(input, inputFor(data));
    return { result: png };
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  function post(path, origin = site, method = "POST") {
    return new Promise((ok, fail) => {
      const req = request(
        {
          host: "127.0.0.1",
          port: server.address().port,
          method,
          path: "/" + path,
          headers: {
            host: "127.0.0.1:17642",
            origin,
            authorization: "Bearer " + "e".repeat(64),
          },
        },
        (res) => {
          let raw = "";
          res.on("data", (b) => (raw += b));
          res.on("end", () =>
            ok({
              code: res.statusCode,
              raw,
              allow: res.headers["access-control-allow-origin"],
            }),
          );
        },
      );
      req.on("error", fail);
      req.end(method === "OPTIONS" ? undefined : JSON.stringify(data));
    });
  }
  assert.equal((await post("pair", "https://untrusted.invalid")).code, 403);
  const alias = "https://lyfj.vercel.app";
  for (const origin of [site, alias]) {
    const preflight = await post("pair", origin, "OPTIONS");
    assert.equal(preflight.code, 204);
    assert.equal(preflight.allow, origin);
  }
  assert.equal((await post("pair", alias + ".invalid", "OPTIONS")).code, 403);
  const { nonce: challenge } = JSON.parse((await post("pair", alias)).raw);
  assert.equal((await post("status", alias)).code, 401);
  assert.equal((await post(challenge, local)).code, 200);
  assert.equal((await post("status", alias)).code, 200);
  assert.equal((await post("status", site)).code, 401);
  assert.equal((await post("disconnect", alias)).code, 200);
  const { nonce } = JSON.parse((await post("pair")).raw);
  assert.equal((await post("generate")).code, 401);
  assert.equal((await post(nonce)).code, 403);
  assert.equal((await post(nonce, local)).code, 200);
  assert.equal((await post("status")).code, 200);
  assert.equal(
    (await post("generate", "https://fenjing.loyosun.chatgpt.site")).code,
    401,
  );
  assert.equal(JSON.parse((await post("generate")).raw).image, image);
  assert.equal((await post("disconnect")).code, 200);
  assert.equal((await post("generate")).code, 401);
  assert.equal(calls, 1);
});
test("the connector uses an ephemeral read-only thread and consumes the image event", async (t) => {
  const { mkdtemp, writeFile, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  if (process.platform === "win32") return t.skip("POSIX CLI fixture");
  const temp = await mkdtemp(join(tmpdir(), "loyo-test-"));
  t.after(() => rm(temp, { force: true, recursive: true }));
  const file = join(temp, "codex");
  await writeFile(
    file,
    `#!/usr/bin/env node
const send=x=>console.log(JSON.stringify(x));
require("node:readline").createInterface({input:process.stdin}).on("line",line=>{
 const {method,id,params}=JSON.parse(line);
 if(method==="initialize")send({id,result:{}});
 if(method==="account/read")send({id,result:{account:{type:"chatgpt"}}});
 if(method==="thread/start"){
 if(!params.ephemeral||params.sandbox!=="read-only"||params.approvalPolicy!=="never")process.exit(2);
 send({id,result:{thread:{id:"one"},sandbox:{type:"readOnly"}}});
 }
 if(method==="turn/start"){
 if(params.input.length!==4||params.threadId!=="one")process.exit(3);
 send({id,result:{turn:{id:"two"}}});
 send({method:"item/completed",params:{threadId:"one",item:{type:"imageGeneration",result:"${png}"}}});
 send({method:"turn/completed",params:{threadId:"one",turn:{status:"completed",items:[]}}});
 }
});
`,
    { mode: 0o700 },
  );
  const prior = process.env.LOYO_CODEX_BIN;
  process.env.LOYO_CODEX_BIN = file;
  try {
    const instance = await import("../public/loyo-codex.mjs?fixture");
    assert.equal(await instance.codex(null, null, true), true);
    assert.equal(await outputFor(await instance.codex(inputFor(data))), image);
  } finally {
    if (prior) process.env.LOYO_CODEX_BIN = prior;
    else delete process.env.LOYO_CODEX_BIN;
  }
});
