import React, { useState, useRef } from "react";
import { Button, Modal, Input, message } from "antd";
import { Sparkles } from "lucide-react";
import { assetImages } from "./assetImport.mjs";
import { endpoint, generateImage } from "./imageApi.mjs";

const pref = "loyo.image.api",
  secret = "loyo.image.key";
function settingsConfig() {
  try {
    const { url, model } = JSON.parse(localStorage.getItem(pref) || "{}");
    const auth = JSON.parse(sessionStorage.getItem(secret) || "{}");
    return {
      url: url || "",
      model: model || "",
      key: auth.url === url ? auth.key || "" : "",
    };
  } catch {
    return { url: "", model: "", key: "" };
  }
}
const errors = {
  URL: [
    "请填写 HTTPS 接口地址或本机 HTTP 地址，不含密钥、查询参数或锚点。",
    "Use HTTPS or localhost HTTP without credentials, query or fragment.",
  ],
  CONFIG: ["请填写 URL、API Key 和模型名称。", "Enter URL, API key and model."],
  STORAGE: [
    "无法保存设置，请允许浏览器存储。",
    "Enable browser storage to save.",
  ],
  AUTH: ["请检查 API Key 和模型访问权限。", "Check API key and model access."],
  PATH: [
    "请检查 API 地址和模型是否支持该图片接口。",
    "Check the URL and model support for the image endpoint.",
  ],
  INPUT: [
    "请求被拒绝，请检查模型、尺寸、提示词及参考图支持。",
    "Check model, size, prompt and reference support.",
  ],
  SERVICE: [
    "图片服务返回错误，请稍后重试。",
    "Image service error. Try again later.",
  ],
  LIMIT: ["请求过于频繁或额度不足。", "Rate limit or quota exceeded."],
  NO_IMAGE: ["接口未返回可用图片。", "No valid image returned."],
  DOWNLOAD: [
    "无法下载结果图片，请检查图片地址的跨域权限或使用 Base64 返回。",
    "Check image URL CORS or request Base64 results.",
  ],
  TIMEOUT: ["生成超时，原画面已保留。", "Timed out. Original frame kept."],
  SIZE: ["参考图过大，请减少图片。", "Reduce reference image size."],
  EMPTY: ["当前分镜提示词为空。", "The shot prompt is empty."],
  REF: [
    "无法读取 @ 资产参考图，请使用 PNG、JPEG 或 WebP。",
    "Check @ references. Use PNG, JPEG or WebP.",
  ],
  STALE: [
    "镜头已删除或画面已被修改，未覆盖。",
    "Shot removed or image changed. Nothing was overwritten.",
  ],
  OFFLINE: [
    "连接失败，请检查接口地址、网络及跨域权限（CORS）。",
    "Check API URL, network and CORS permissions.",
  ],
};
function describe(e, en) {
  return (errors[e.name === "TimeoutError" ? "TIMEOUT" : e.message] ||
    errors.OFFLINE)[en ? 1 : 0];
}
export function AISettings({ english, close }) {
  const t = (a, b) => (english ? b : a);
  const [initial] = useState(settingsConfig),
    [form, update] = useState(initial),
    [error, report] = useState("");
  function change(field, value) {
    report("");
    update({
      ...form,
      [field]: value,
      ...(field === "url" && form.key && form.key === initial.key
        ? { key: "" }
        : {}),
    });
  }
  function save() {
    const url = form.url.trim(),
      model = form.model.trim(),
      key = form.key.trim();
    try {
      if (!url || !model || !key || /\s/.test(key)) throw Error("CONFIG");
      endpoint(url);
      sessionStorage.removeItem(secret);
      localStorage.setItem(pref, JSON.stringify({ url, model }));
      sessionStorage.setItem(secret, JSON.stringify({ url, key }));
      message.success(t("已保存图片接口设置", "Image settings saved"));
      close();
    } catch (e) {
      report(describe(errors[e.message] ? e : Error("STORAGE"), english));
    }
  }
  return (
    <Modal
      open
      zIndex={1600}
      title={t("AI 设置 · 镜头画面", "AI settings · Shot images")}
      onCancel={close}
      footer={null}
    >
      <div className="loyoAi">
        <p>
          {t(
            "使用兼容 OpenAI Images 的接口，需允许浏览器跨域请求。",
            "Use an OpenAI Images compatible endpoint with browser CORS enabled.",
          )}
        </p>
        <div>
          <label htmlFor="image-url">API URL</label>
          <Input
            id="image-url"
            placeholder="https://api.openai.com/v1"
            value={form.url}
            autoComplete="off"
            onChange={(e) => change("url", e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="image-key">API Key</label>
          <Input.Password
            id="image-key"
            autoComplete="new-password"
            placeholder={t(
              "仅保存在当前标签页会话",
              "Current tab session only",
            )}
            value={form.key}
            onChange={(e) => change("key", e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="image-model">{t("模型名称", "Model name")}</label>
          <Input
            id="image-model"
            placeholder="gpt-image-1"
            value={form.model}
            onChange={(e) => change("model", e.target.value)}
          />
        </div>
        <small>
          {t(
            "地址和模型保存在此浏览器，密钥仅在当前标签页会话保存。仅使用可信接口和限额密钥。生成时将直接发送密钥、提示词、画幅和 @ 资产描述及图片，可能产生费用。",
            "URL and model stay in this browser. The key stays in this tab session. Use a trusted endpoint and a limited key. Generation sends the key, prompt, ratio and mentioned assets directly to the endpoint and may incur charges.",
          )}
        </small>
        {error && <div role="alert">{error}</div>}
        <div className="row">
          <Button
            type="text"
            danger
            onClick={() => {
              sessionStorage.removeItem(secret);
              localStorage.removeItem(pref);
              close();
            }}
          >
            {t("清除配置", "Clear settings")}
          </Button>
          <span className="grow" />
          <Button onClick={close}>{t("取消", "Cancel")}</Button>
          <Button type="primary" onClick={save}>
            {t("保存配置", "Save settings")}
          </Button>
        </div>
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
    const config = settingsConfig();
    if (!config.key || !config.url || !config.model) {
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
      const data = await generateImage(config, {
        prompt,
        ratio: p.cfg?.ratio || p.ratio || "16:9",
        assets,
      });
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
      if (["AUTH", "PATH", "CONFIG", "URL"].includes(e.message)) show(true);
      message.error(describe(e, en));
    } finally {
      lock.current = false;
      setGenerating(null);
    }
  }
  return { generating, generate, en, settings, show };
}
