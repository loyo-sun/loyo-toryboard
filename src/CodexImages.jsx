import React, { useState, useEffect, useRef } from "react";
import { Button, Modal, message } from "antd";
import { Sparkles, Download } from "lucide-react";
import { assetImages } from "./assetImport.mjs";

const address = "http://127.0.0.1:17642/";
const key = "loyo.image.session";
const token = () => sessionStorage.getItem(key);
const errors = {
  PAIR: ["请在 AI 设置中授权连接。", "Connect in AI settings."],
  CLI: [
    "Codex CLI 启动失败，请在终端运行连接检查。",
    "Codex CLI failed. Run the connector check.",
  ],
  LOGIN: [
    "请在本机运行 codex login 并使用 ChatGPT 登录。",
    "Run codex login and sign in with ChatGPT.",
  ],
  THREAD: [
    "无法启动 Codex 会话，请更新 CLI。",
    "Cannot start a Codex session. Update the CLI.",
  ],
  TURN: [
    "生成失败，请检查 Codex 网络或账号权限。",
    "Generation failed. Check Codex connectivity and access.",
  ],
  NO_IMAGE: [
    "未收到可用图片，请检查模型能力或调整提示词。",
    "No image returned. Check model access or revise the prompt.",
  ],
  BUSY: ["已有生成任务，请稍候。", "Another generation is in progress."],
  TIMEOUT: [
    "生成超时，原画面已保留。",
    "Generation timed out. The previous frame was kept.",
  ],
  LIMIT: ["图片生成额度不足。", "Image generation limit reached."],
  SIZE: ["参考图过大，请减小图片后重试。", "Reference images are too large."],
  INVALID: [
    "请检查提示词、画幅和参考图格式。",
    "Check the prompt, ratio and reference formats.",
  ],
  OFFLINE: [
    "无法连接。请允许本站访问本地网络。若旧服务仍在运行，请按 Ctrl+C 停止，下载新版并按上方命令启动。",
    "Allow local network access. Stop any old connector with Ctrl+C, download the latest version and run the command above.",
  ],
  EMPTY: ["当前分镜提示词为空。", "The shot prompt is empty."],
  REF: [
    "无法读取引用图片，请检查 @ 资产。",
    "Unable to read an @ asset image.",
  ],
  STALE: [
    "镜头已删除或画面已被修改，未覆盖。",
    "Shot removed or image changed. Nothing was overwritten.",
  ],
};
function describe(e, en) {
  return (errors[e.message] || errors.OFFLINE)[en ? 1 : 0];
}
async function post(path, auth, body, signal) {
  if (!auth) throw Error("PAIR");
  const response = await fetch(address + path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + auth,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body || {}),
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: signal || AbortSignal.timeout(path === "pair" ? 90000 : 6000),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || "OFFLINE");
  return data;
}
export function AISettings({ english, close }) {
  const t = (a, b) => (english ? b : a);
  const [state, setState] = useState("idle"),
    [error, report] = useState(""),
    [url, setUrl] = useState("");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    if (token())
      post("status", token())
        .then(() => {
          if (active.current) setState("connected");
        })
        .catch((e) => {
          if (active.current) report(describe(e, english));
        });
    return () => {
      active.current = false;
    };
  }, []);
  async function connect() {
    report("");
    setState("waiting");
    const auth = Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
    setUrl("");
    try {
      const { nonce } = await post("pair", auth);
      if (!/^[a-f0-9]{64}$/.test(nonce)) throw Error("PAIR");
      const link = address + nonce;
      setUrl(link);
      if (!active.current) return;
      if (navigator.userActivation?.isActive)
        window.open(link, "_blank", "noopener,noreferrer");
      const limit = Date.now() + 120000;
      while (active.current && Date.now() < limit) {
        await new Promise((resolve) => setTimeout(resolve, 900));
        if (!active.current) return;
        try {
          await post("status", auth);
          if (!active.current) return;
          sessionStorage.setItem(key, auth);
          setState("connected");
          return;
        } catch (e) {
          if (e.message !== "PAIR") throw e;
        }
      }
      throw Error("PAIR");
    } catch (e) {
      if (active.current) {
        setState("idle");
        report(describe(e, english));
      }
    }
  }
  async function disconnect() {
    const auth = token();
    sessionStorage.removeItem(key);
    setState("idle");
    report("");
    try {
      await post("disconnect", auth);
    } catch {
      report(
        t(
          "已移除本页授权。关闭终端服务可撤销全部授权。",
          "Local session removed. Stop the connector to revoke all sessions.",
        ),
      );
    }
  }
  const connected = state === "connected";
  return (
    <Modal
      open
      zIndex={1600}
      title={t("AI 设置 · 镜头画面", "AI settings · Shot images")}
      onCancel={close}
      footer={null}
    >
      <div className="loyoAi">
        <div className="row">
          <b>Codex CLI</b>
          <span className="grow" />
          <span className="chip">
            {connected
              ? t("已连接", "Connected")
              : state === "waiting"
                ? t("等待授权", "Awaiting approval")
                : t("未连接", "Disconnected")}
          </span>
        </div>
        <p>
          {t(
            "生成时，仅发送当前分镜完整提示词、画幅和 @ 资产的名称、类型、描述及图片到本机 Codex，由其调用图片生成服务。将消耗账号额度。",
            "Generation sends the full shot prompt, aspect ratio and mentioned asset details and images to local Codex for image generation. Account usage applies.",
          )}
        </p>
        {!connected && (
          <>
            <a href="./loyo-codex.mjs?v=2" download="loyo-codex-v2.mjs">
              <Download size={15} />{" "}
              {t("下载本机连接服务", "Download local connector")}
            </a>
            <p>
              {t(
                "需要 Node.js 22+ 和 Codex CLI。下载后在终端运行以下命令，按提示登录 ChatGPT，并保持终端开启。",
                "Requires Node.js 22+ and Codex CLI. Run in Terminal, sign in with ChatGPT if prompted and keep the terminal open.",
              )}
            </p>
            <code>node ~/Downloads/loyo-codex-v2.mjs</code>
            <small>
              {t(
                "授权仅在当前标签页有效，最长 8 小时。若出现问题，可在命令末尾加 --check 检查连接。",
                "Authorization lasts up to 8 hours in this tab. Append --check to test the connection.",
              )}
            </small>
            {state === "waiting" && !url && (
              <p>
                {t(
                  "请在浏览器中允许本站访问本地网络。",
                  "Allow local network access in your browser.",
                )}
              </p>
            )}
            {state === "waiting" && url && (
              <a target="_blank" rel="noreferrer" href={url}>
                {t(
                  "打开本机授权确认页（2 分钟内确认）",
                  "Open local approval page within 2 minutes",
                )}
              </a>
            )}
          </>
        )}
        {error && <div role="alert">{error}</div>}
        <Button
          type={connected ? "default" : "primary"}
          loading={state === "waiting"}
          onClick={connected ? disconnect : connect}
        >
          {connected
            ? t("断开连接", "Disconnect")
            : t("连接并授权", "Connect and authorize")}
        </Button>
      </div>
    </Modal>
  );
}
export function GenerateButton({ shot, ai, drawer = false }) {
  const label = ai.en
    ? drawer
      ? "Save and generate frame"
      : "Generate frame"
    : drawer
      ? "保存并生成画面"
      : "生成镜头画面";
  const pending = ai.generating === shot.id;
  return (
    <Button
      className={"generateFrame" + (pending ? " running" : "")}
      type={drawer ? "link" : "default"}
      size="small"
      title={label}
      aria-label={label}
      loading={pending}
      disabled={!!ai.generating}
      icon={<Sparkles size={16} />}
      onDoubleClick={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        ai.generate(shot, drawer);
      }}
    >
      {pending
        ? ai.en
          ? "Generating…"
          : "生成中…"
        : drawer
          ? label
          : ai.en
            ? "Generate"
            : "生成画面"}
    </Button>
  );
}
export function useImages({
  en,
  p,
  all,
  set,
  draft,
  D,
  patch,
  save,
  timelines,
  full,
  matchAssets,
  embedPicture,
  photo,
}) {
  const [generating, setGenerating] = useState(null),
    [settings, show] = useState(false);
  const current = useRef(),
    lock = useRef(false);
  current.current = { all, p, draft, patch };
  async function generate(shot, drawer) {
    if (lock.current) return;
    if (!token()) {
      show(true);
      return;
    }
    const prompt = full(p, shot).trim();
    if (!prompt) return message.warning(describe(Error("EMPTY"), en));
    const ids = matchAssets(p, shot.text + "\n" + prompt);
    const refs = ids
      .map((id) => p.assets.find((a) => a.id === id))
      .filter(Boolean);
    if (drawer) save();
    lock.current = true;
    setGenerating(shot.id);
    try {
      await post("status", token());
      const assets = [];
      for (const a of refs) {
        const images = [];
        for (const v of assetImages(a)) {
          try {
            images.push(await embedPicture(v));
          } catch {
            throw Error("REF");
          }
        }
        assets.push({ name: a.name, type: a.type, text: a.text || "", images });
      }
      const data = await post(
        "generate",
        token(),
        { prompt, ratio: p.cfg?.ratio || p.ratio || "16:9", assets },
        AbortSignal.timeout(500000),
      );
      if (!/^data:image\/(png|jpeg|webp);base64,/.test(data.image))
        throw Error("NO_IMAGE");
      try {
        await photo(data.image);
      } catch {
        throw Error("NO_IMAGE");
      }
      const live = current.current,
        project = live.all.find((y) => y.id === p.id);
      const row = project?.shots.find((x) => x.id === shot.id);
      if (!row || row.img !== shot.img) throw Error("STALE");
      const shots = project.shots.map((x) =>
        x.id === shot.id ? { ...x, img: data.image } : x,
      );
      if (live.p.id === p.id) {
        if (live.draft?.kind === "shots" && live.draft.id === shot.id) {
          if (live.draft.img !== shot.img) throw Error("STALE");
          D((old) => ({ ...old, img: data.image }));
        }
        live.patch({ shots });
      } else {
        const timeline = timelines.current.get(project.id);
        if (timeline) {
          timeline.past.push(project);
          timeline.future = [];
          timeline.group = null;
        }
        set((prev) =>
          prev.map((y) =>
            y.id === project.id ? { ...y, shots, needsSave: true } : y,
          ),
        );
      }
      message.success(en ? "Frame saved to shot" : "画面已保存到分镜");
    } catch (e) {
      if (e.message === "PAIR" || e instanceof TypeError) show(true);
      message.error(describe(e, en));
    } finally {
      lock.current = false;
      setGenerating(null);
    }
  }
  return { generating, generate, en, settings, show };
}
