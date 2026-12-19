import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { Button, Modal, Slider, message } from "antd";
import { RotateCw, FlipHorizontal2, Crop, RotateCcw } from "lucide-react";
import { pastedImage, initialFrame, renderFrame } from "./shotImages.mjs";
import { compactBoardImage, encodeBoardImage } from "./boardImages.mjs";

export function ShotImage({
  value,
  ratio,
  english,
  photo,
  readImage,
  onChange,
  editOnly = false,
  onClose,
  children,
}) {
  const t = (cn, en) => (english ? en : cn);
  const hasImage = value !== null && value !== undefined && value !== "";
  const [mode, setMode] = useState(editOnly ? "edit" : null);
  const [source, setSource] = useState(null),
    [pending, setPending] = useState(null),
    [state, setState] = useState(initialFrame),
    [busy, setBusy] = useState(false);
  const canvas = useRef(null),
    drag = useRef(null),
    version = useRef(0);
  const [w, h] = ratio.split(":").map(Number),
    aspect = w / h;
  const error = t(
    "图片读取或处理失败，请换一张图片重试。",
    "Unable to process this image. Try another file.",
  );
  const editTitle = t("编辑参考图", "Edit reference image");
  function close() {
    version.current++;
    setMode(null);
    setSource(null);
    setPending(null);
    setBusy(false);
    setState(initialFrame);
    drag.current = null;
    onClose?.();
  }
  useEffect(
    () => () => {
      version.current++;
    },
    [],
  );
  useEffect(() => {
    if (mode !== "edit") return;
    let live = true;
    photo(value)
      .then((img) => {
        if (live) setSource(img);
      })
      .catch(() => {
        if (live) {
          message.error(error);
          close();
        }
      });
    return () => {
      live = false;
    };
  }, [mode, value]);
  useEffect(() => {
    if (editOnly) return;
    async function paste(event) {
      if (event.defaultPrevented) return;
      const file = pastedImage(event.clipboardData);
      if (!file) return;
      event.preventDefault();
      event.stopPropagation();
      if (mode) return;
      const token = ++version.current;
      setMode("paste");
      try {
        const uri = await readImage(file);
        const img = await photo(uri);
        if (token !== version.current) return;
        setPending({ file, uri, img });
      } catch {
        if (token === version.current) {
          message.error(error);
          close();
        }
      }
    }
    window.addEventListener("paste", paste, true);
    return () => window.removeEventListener("paste", paste, true);
  }, [mode, editOnly]);
  useLayoutEffect(() => {
    if (source && canvas.current)
      renderFrame(canvas.current, source, aspect, state, true);
  }, [source, state, aspect]);
  const ready = mode === "edit" ? !!source : !!pending;
  async function confirm() {
    if (!ready || busy) return;
    const token = version.current;
    setBusy(true);
    try {
      let uri;
      if (mode === "paste") {
        const { file, img } = pending;
        const pixels = { width: img.naturalWidth, height: img.naturalHeight };
        const best = await compactBoardImage(
          file,
          img,
          pixels.width * pixels.height <= 32000000 ? pixels : null,
        );
        uri = best === file ? pending.uri : await readImage(best);
      } else {
        if (state.zoom === 1 && !state.turn && !state.flip && !state.crop) {
          close();
          return;
        }
        const output = document.createElement("canvas");
        renderFrame(output, source, aspect, state, false);
        const blob = await encodeBoardImage(output, "image/png");
        const optimized = await compactBoardImage(blob, output, {
          width: output.width,
          height: output.height,
        });
        uri = await readImage(optimized);
      }
      if (token !== version.current) return;
      onChange(uri);
      close();
    } catch {
      if (token === version.current) {
        message.error(error);
        setBusy(false);
      }
    }
  }
  const title =
    mode === "edit"
      ? editTitle
      : hasImage
        ? t(
            "是否用粘贴的图片替换该分镜的参考图？",
            "Replace this shot’s reference image with the pasted image?",
          )
        : t(
            "是否将粘贴的图片作为该分镜的参考图？",
            "Use the pasted image as this shot’s reference?",
          );
  return (
    <>
      {children?.({ edit: () => setMode("edit"), editTitle })}
      {mode && (
        <Modal
          open
          centered
          width={mode === "edit" ? 620 : 480}
          zIndex={1500}
          title={title}
          onCancel={close}
          onOk={confirm}
          okText={
            mode === "edit"
              ? t("应用修改", "Apply")
              : hasImage
                ? t("确认替换", "Replace")
                : t("确认使用", "Use image")
          }
          cancelText={t("取消", "Cancel")}
          okButtonProps={{ disabled: !ready }}
          confirmLoading={busy}
        >
          <div className="shotPreview">
            {!ready ? (
              t("正在读取图片…", "Loading image…")
            ) : mode === "paste" ? (
              <img src={pending.uri} alt={t("粘贴预览", "Pasted image")} />
            ) : (
              <canvas
                ref={canvas}
                onPointerDown={(e) => {
                  const el = e.currentTarget;
                  el.setPointerCapture(e.pointerId);
                  const frame = renderFrame(el, source, aspect, state, true);
                  drag.current = {
                    x: e.clientX,
                    y: e.clientY,
                    frame,
                    scale: frame.width / el.getBoundingClientRect().width,
                  };
                }}
                onPointerMove={(e) => {
                  const start = drag.current;
                  if (!start) return;
                  setState((s) => ({
                    ...s,
                    dx: start.frame.x + (e.clientX - start.x) * start.scale,
                    dy: start.frame.y + (e.clientY - start.y) * start.scale,
                  }));
                }}
                onLostPointerCapture={() => (drag.current = null)}
              />
            )}
          </div>
          {mode === "edit" && source && (
            <>
              <div className="shotImageActions">
                <Button
                  icon={<RotateCw />}
                  onClick={() =>
                    setState({
                      ...state,
                      turn: (state.turn + 1) % 4,
                      dx: 0,
                      dy: 0,
                    })
                  }
                >
                  {t("旋转", "Rotate")}
                </Button>
                <Button
                  icon={<FlipHorizontal2 />}
                  onClick={() =>
                    setState({ ...state, flip: !state.flip, dx: -state.dx })
                  }
                >
                  {t("水平翻转", "Flip")}
                </Button>
                <Button
                  icon={<Crop />}
                  type={state.crop ? "primary" : "default"}
                  onClick={() =>
                    setState({ ...state, crop: !state.crop, dx: 0, dy: 0 })
                  }
                >
                  {t("裁剪", "Crop")} {ratio}
                </Button>
                <Button
                  type="text"
                  icon={<RotateCcw />}
                  onClick={() => setState(initialFrame)}
                >
                  {t("重置", "Reset")}
                </Button>
              </div>
              <Slider
                min={1}
                max={4}
                step={0.01}
                value={state.zoom}
                onChange={(zoom) => setState({ ...state, zoom })}
                tooltip={{ formatter: (n) => Math.round(n * 100) + "%" }}
              />
              <small>
                {t(
                  "放大后拖动图片调整裁剪范围。",
                  "Zoom in and drag to frame the crop.",
                )}
              </small>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
