import { clearBrowserKeys, clearProjects } from "./appCache.mjs";
import { buildInstruction } from "./jsonPrompts.mjs";
import { AISettings, GenerateButton, useImages } from "./ShotGeneration.jsx";
import { Sparkles, Github, Globe, ArrowUpRight } from "lucide-react";
import {
  shotChoices,
  promptFields,
  defaultFields,
  promptSlots,
  shotIndex,
  renamePromptColumn,
  matches,
  linkCard,
} from "./modeTools.mjs";
import {
  assetImages,
  exportAssets,
  assetTemplate,
  parseAssets,
} from "./assetImport.mjs";
import {
  exportFields,
  fieldLabel,
  standardFields,
  selectFields,
} from "./exportFields.mjs";
import { ShotImage } from "./ShotImage.jsx";
import { blankShotTemplate } from "./shotGuide.mjs";
import { scaleChoices, scaleFromFile } from "./shotScale.mjs";
import { loadPrompts, savePrompts } from "./promptDefaults.mjs";
import { ArrowLeftRight } from "lucide-react";
import { readWorkbook, workbook } from "./shotWorkbook.mjs";
import { readPdf, shotPdf } from "./shotPdf.mjs";
import { NoteEditor } from "./NoteEditor.jsx";
import {
  boardPixels,
  drawBoardImage,
  encodeBoardImage,
  compactBoardImage,
} from "./boardImages.mjs";
import {
  projectKeys,
  projectShortcut,
  zoomKey,
  wheelZoom,
} from "./shortcuts.mjs";
import { evalRatio, zoomCamera, maxCanvasZoom } from "./camera.mjs";
import React, { useState as S, useEffect as E, useRef as R } from "react";
import { createRoot } from "react-dom/client";
import {
  Button as B,
  AutoComplete,
  Input as I,
  InputNumber,
  ConfigProvider,
  Checkbox as C,
  Select,
  Popover,
  Dropdown,
  Modal,
  Drawer,
  message,
  Empty,
  Segmented,
  Popconfirm,
} from "antd";
import {
  Clapperboard,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Table2,
  LayoutGrid,
  Boxes,
  NotebookPen,
  CheckCircle2,
  Plus,
  Play,
  Pause,
  SlidersHorizontal,
  Pencil,
  MoreHorizontal,
  Copy,
  Trash2,
  X,
  ImagePlus,
  Clock3,
  Hand,
  MousePointer2,
  Minus,
  Undo2,
  StickyNote,
  Maximize2,
  Settings2,
  ScanLine,
  Film,
  Check,
  Search,
  ZoomIn,
} from "lucide-react";
import Markdown from "react-markdown";
import { Switch } from "antd";
import {
  Menu,
  RectangleHorizontal,
  Square,
  Circle,
  Diamond,
  Waypoints,
  Bold,
  Italic,
  Underline,
  PanelTop,
  ArrowUp,
  ArrowDown,
  Settings,
  Workflow,
  AlignLeft,
  Type,
  Scan,
  Image as ImageIcon,
  Hash,
  SquareDashedMousePointer,
} from "lucide-react";
import zhCN from "antd/locale/zh_CN";
import enUS from "antd/locale/en_US";
import { Languages } from "lucide-react";
import translations from "./en.json";
const LanguageContext = React.createContext(null);
const browserLanguage = () =>
  /^zh(?:-|$)/i.test(navigator.language || "") ? "zh" : "en";
let language, english;
const tr = (key) =>
  english && Object.hasOwn(translations, key) ? translations[key] : key;
function applyLanguage(code) {
  language = code;
  english = code === "en";
  document.documentElement.lang = english ? "en" : "zh-CN";
  document.title = "乐悦分镜";
  const summary = tr(
    "AI 视频产前工具｜头脑风暴｜分镜脚本｜资源管理｜提示词管理",
  );
  document
    .querySelectorAll(
      'meta[name="description"],meta[property="og:description"]',
    )
    .forEach((node) => (node.content = summary));
}
const preference = localStorage.getItem("framecut.language");
applyLanguage(
  ["zh", "en"].includes(preference) ? preference : browserLanguage(),
);
const ratios = [
    "1:1",
    "16:9",
    "2:1",
    "1.85:1",
    "2.35:1",
    "2.39:1",
    "1.66:1",
    "4:3",
    "9:16",
    "1:2",
    "3:4",
  ],
  number = (p, x, i) => (p.cfg?.custom && x?.code) || num(i),
  aspect = (r) => (r || "16:9").replace(":", "/");

const uid = () => crypto.randomUUID(),
  shot = () => ({
    id: uid(),
    text: "",
    prompt: "",
    scale: "全景",
    sec: 4,
    refs: [],
  }),
  project = (name) => ({
    id: uid(),
    name,
    ratio: "16:9",
    shots: [],
    assets: [],
    notes: [],
    items: [],
    cols: [],
  }),
  num = (i) => String(i + 1).padStart(2, "0"),
  time = (n) => num(Math.floor(n / 60) - 1) + ":" + num((n % 60) - 1),
  types = ["角色", "场景", "道具"],
  tabs = ["头脑风暴", "分镜脚本", "故事板", "资产", "笔记"],
  icons = [PanelTop, Table2, LayoutGrid, Boxes, NotebookPen],
  opts = (a) => a.map((label) => ({ label: tr(label), value: label }));
const oldIntro = [
  "01  从左上角菜单开始\n打开 ☰ 新建、打开或导出项目。提示词库、语言和项目设置也在这里。\n\n双指滑动平移，捏合缩放。也可以按住空格拖动画板。",
  "01  Start with the ☰ menu\nCreate, open or export a project. Find prompts, language and settings here.\n\nSlide two fingers to pan, pinch to zoom or hold Space and drag.",
  "01  菜单与帮助\n点击左上角 ☰ 新建、打开或导出项目。点击右上角 ？ 随时回到新手指南。\n双指滑动平移，捏合缩放。也可以按住空格拖动画板。",
  "01  Menu and help\nUse ☰ at top left to create, open or export a project. Click ? at top right to return to this guide.\nSlide two fingers to pan, pinch to zoom or hold Space and drag.",
  "01  菜单与帮助\n点击左上角的黄色场记板图标 新建、打开或导出项目。点击右上角 ？ 随时回到新手指南。\n双指滑动平移，捏合缩放。也可以按住空格拖动画板。",
  "01  Menu and help\nClick the yellow clapperboard at top left to create, open or export a project. Click ? at top right to return to this guide.\nSlide two fingers to pan, pinch to zoom or hold Space and drag.",
];
const guideIntro = {
  zh: "01  项目菜单\n点击左上角的黄色场记板，新建、打开或导出项目。在设置中调整项目、偏好和 AI，复制 Agent 输出规则。\n双指滑动平移，捏合缩放。也可按住空格拖动画板。",
  en: "01  Project menu\nClick the yellow clapperboard to create, open or export a project. Open Settings for project options, preferences, AI and prompts.\nSlide two fingers to pan, pinch to zoom or hold Space and drag.",
};
function demo() {
  let p = project(
    (english ? "Quick start · " : "新手指南 · ") + tr("海岸列车"),
  );
  p.assets = [
    [
      tr("林夏"),
      "角色",
      4,
      tr("独自返乡的旅人，黑色长发，白色亚麻衬衫，棕色双肩包。"),
    ],
    [tr("海边站台"), "场景", 1, tr("沿海小站，木质雨棚、旧长椅与蓝色绣球花。")],
    [tr("列车车厢"), "场景", 5, tr("深绿座椅，黄铜窗框，窗外可见大海。")],
    [tr("旧车票"), "道具", 2, tr("泛黄的硬纸票，绿色边框，右侧剪票缺口。")],
    [tr("海角灯塔"), "场景", 7, tr("白色塔身，岩石海岬，远处的灯光穿过暮色。")],
  ].map(([name, type, img, text], i) => ({
    name,
    type,
    img,
    text,
    id: "a" + i,
    prompt: text + tr(" 写实电影质感，35mm 胶片。"),
  }));
  p.shots = [
    [
      "远景",
      5,
      tr("列车沿着蜿蜒的海岸线驶来。"),
      tr("高空俯拍，缓慢跟随，海面闪烁细碎银光。"),
      [],
    ],
    [
      "中景",
      4,
      tr("林夏站在月台上，海风吹起长发。"),
      tr("背面平视，缓慢推近，白衬衫随风轻摆。"),
      [0, 1],
    ],
    [
      "特写",
      3,
      tr("她轻轻捏着一张泛黄的旧车票。"),
      tr("微距浅景深，手指摩挲纸边，树影晃动。"),
      [0, 3],
    ],
    [
      "全景",
      4,
      tr("汽笛响起，绿皮列车缓缓进站。"),
      tr("低机位固定镜头，逆光，车灯穿过薄雾。"),
      [1],
    ],
    [
      "近景",
      5,
      tr("林夏望向窗外，倒影与海面重叠。"),
      tr("侧脸近拍，焦点由眼睛转向玻璃倒影。"),
      [0, 2],
    ],
    [
      "远景",
      4,
      tr("夕阳沉入海面，车窗染成金色。"),
      tr("车内固定机位，前景电线杆快速掠过。"),
      [2],
    ],
    [
      "全景",
      4,
      tr("暮色中，她沿着石阶走向渔村。"),
      tr("背后跟拍，蓝调时刻，暖色街灯逐盏亮起。"),
      [0],
    ],
    [
      "远景",
      3,
      tr("海角的灯塔亮起，浪花拍打礁石。"),
      tr("静止长镜头，紫红晚霞渐暗，灯光扫过海面。"),
      [4],
    ],
  ].map(([scale, sec, text, a, refs], img) => ({
    ...shot(),
    scale,
    sec,
    text,
    img,
    prompt: a + tr(" 35mm 胶片，自然光。"),
    refs: refs.map((x) => "a" + x),
  }));
  p.notes = [
    {
      id: uid(),
      sid: p.shots[1].id,
      text: tr("保留风吹动发丝的细节。第二版风速太快，下次把动作幅度调低。"),
      date: tr("12月17日 16:20"),
    },
    {
      id: uid(),
      sid: p.shots[4].id,
      text: tr("窗户倒影过亮，降低反射强度，保留眼睛的高光。"),
      date: tr("12月17日 17:10"),
    },
  ];
  const mod = /mac/i.test(navigator.platform) ? "⌘" : "Ctrl + ";
  const note = (x, y, color, zh, en) => ({
    id: uid(),
    x,
    y,
    color,
    width: 282,
    height: 202,
    size: 15,
    guideCard: true,
    text: english ? en : zh,
  });
  p.guideLanguage = language;
  p.items = [
    note(0, 0, "#ffed9f", guideIntro.zh, guideIntro.en),
    note(
      342,
      0,
      "#d3e8ff",
      "02  写下一个镜头\n按 S 新建便签，试着写下「海边小站，列车缓缓驶来」。按 Esc 结束输入，双击文字可修改。\n\nQ 方形  W 圆形  E 菱形  R 梯形",
      "02  Sketch a shot\nPress S and type “A train rolls into a seaside station.” Press Esc to finish. Double-click to edit.\n\nQ square · W circle · E diamond · R trapezoid",
    ),
    note(
      684,
      0,
      "#e9dfff",
      "03  把想法连起来\n按 L，依次点击两张卡片，再按 Esc 退出。也可以从卡片边缘的圆点拖到空白处，新建相连的便签。\n\nV 选择　H 平移　" +
        mod +
        "Z 撤销",
      "03  Connect ideas\nPress L, click two cards, then press Esc. Drag a dot from a card to empty space to create a linked note.\n\nV select · H pan · " +
        mod +
        "Z undo",
    ),
    note(
      0,
      262,
      "#d5f3df",
      "04  试试右边的图片 →\n按 V，选中图片，在底部点「转为分镜」或「转为资产」。双击图片可以预览和下载。\n\n按 P 添加图片，也能直接粘贴。",
      "04  Try the photo →\nPress V and select the photo. Use the bottom bar to turn it into a shot or asset. Double-click to preview or download.\n\nPress P to add an image or paste it.",
    ),
    {
      id: uid(),
      x: 367,
      y: 272,
      img: 4,
      size: 14,
      text: english
        ? "Lin Xia waits for the coastal train."
        : "林夏在海边小站等一趟归乡的列车。",
    },
    note(
      684,
      262,
      "#ffdbcd",
      "05  切换工作区\n" +
        mod +
        "1  画板　　　" +
        mod +
        "2  分镜脚本\n" +
        mod +
        "3  故事板　　" +
        mod +
        "4  资产\n" +
        mod +
        "5  笔记\n\n分镜内容输入 @ 引用资产，补充提示词时输入 / 打开提示词库。",
      "05  Switch workspaces\n" +
        mod +
        "1  Canvas     " +
        mod +
        "2  Shots\n" +
        mod +
        "3  Storyboard     " +
        mod +
        "4  Assets\n" +
        mod +
        "5  Notes\n\nIn a shot, use @ to mention assets and / to browse extra prompts.",
    ),
  ];
  p.links = [
    [0, 1, 1, 3],
    [1, 2, 1, 3],
    [3, 4, 1, 3],
    [4, 5, 1, 3],
    [1, 4, 2, 0],
  ].map(([i, j, a, b]) => [p.items[i].id, p.items[j].id, a, b]);
  p.camera = guideCamera();
  return p;
}
const has = (x) => x !== undefined && x !== null && x !== "";
function Pic({ v, ratio = "16:9", fit = "缩放" }) {
  return (
    <div className="pic" style={{ aspectRatio: aspect(ratio) }}>
      {typeof v === "number" ? (
        <div
          style={{
            width:
              fit === "适应"
                ? "min(100%, " + (16 / 9 / evalRatio(ratio)) * 100 + "%)"
                : "max(100%, " + (16 / 9 / evalRatio(ratio)) * 100 + "%)",
            height: "auto",
            aspectRatio: "16/9",
            inset: "auto",
            backgroundImage: "url(film.png)",
            backgroundSize: "200% 400%",
            backgroundPosition:
              (v % 2) * 100 + "% " + (Math.floor(v / 2) * 100) / 3 + "%",
          }}
        />
      ) : v ? (
        <img
          style={{ objectFit: fit === "适应" ? "contain" : "cover" }}
          src={v}
        />
      ) : (
        <ImagePlus size={26} />
      )}
    </div>
  );
}
function upload(cb) {
  let f = document.createElement("input");
  f.type = "file";
  f.accept = "image/*";
  f.onchange = () => {
    let r = new FileReader();
    r.onload = () => cb(r.result);
    if (f.files[0]) r.readAsDataURL(f.files[0]);
  };
  f.click();
}
function field(label, node) {
  return (
    <label className="field">
      {label}
      {node}
    </label>
  );
}
function btn(title, Icon, onClick) {
  return (
    <B
      title={title}
      aria-label={title}
      type="text"
      icon={<Icon />}
      onClick={onClick}
    />
  );
}
function lastPage(id) {
  const tab = localStorage.getItem("framecut.page." + id);
  return /^[0-4]$/.test(tab) ? Number(tab) : 0;
}
function ModeSearch({ tab, q, change, count, step, current }) {
  const [opened, setOpen] = S(false);
  const input = R();
  const title = (english ? "Search " : "搜索") + tr(tabs[tab]);
  const focus = () => {
    setOpen(true);
    requestAnimationFrame(() => input.current?.focus({ cursor: "all" }));
  };
  E(() => {
    function key(e) {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "f" &&
        !document.querySelector(
          '.ant-drawer-open,.show,.ant-modal-wrap:not([style*="display: none"]),.ant-dropdown:not(.ant-dropdown-hidden)',
        )
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        focus();
      }
    }
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);
  const close = () => {
    change("");
    setOpen(false);
  };
  return (
    <div
      className={"modeSearch" + (tab === 0 ? " boardSearch" : "")}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {opened || q ? (
        <div className="row findBox">
          <I
            ref={input}
            prefix={<Search size={15} />}
            aria-label={title}
            placeholder={title}
            value={q}
            allowClear
            onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Escape") {
                e.stopPropagation();
                close();
              }
              if (e.key === "Enter" && step) {
                e.preventDefault();
                step(e.shiftKey ? -1 : 1);
              }
            }}
          />
          {q.trim() && (
            <span className="no">
              {step && count ? current + 1 + "/" : ""}
              {count}
            </span>
          )}
          {step && count > 1 && (
            <>
              <B
                size="small"
                type="text"
                icon={<ChevronLeft />}
                aria-label={english ? "Previous result" : "上一条"}
                onClick={() => step(-1)}
              />
              <B
                size="small"
                type="text"
                icon={<ChevronRight />}
                aria-label={english ? "Next result" : "下一条"}
                onClick={() => step(1)}
              />
            </>
          )}
          <B
            type="text"
            size="small"
            icon={<X />}
            aria-label={english ? "Close search" : "关闭搜索"}
            onClick={close}
          />
        </div>
      ) : (
        <B
          icon={<Search size={16} />}
          title={title + " (⌘/Ctrl F)"}
          aria-label={title}
          onClick={focus}
        />
      )}
    </div>
  );
}
function Main({ initial, style, Style }) {
  const timelines = R(new Map()),
    original = R(null),
    [epoch, refresh] = S(0);
  const [saveModal, saveContext] = Modal.useModal();

  let [all, set] = S(initial),
    [id, go] = S(
      () =>
        initial.find((x) => x.id === localStorage.lastFrame)?.id ||
        initial[0].id,
    ),
    [tab, T] = S(() => lastPage(id)),
    [panel, Panel] = S(""),
    [draft, D] = S(),
    [readingAsset, ReadingAsset] = S(false),
    [sel, L] = S([]),
    [view, V] = S({ cols: 4, text: true, meta: true }),
    [play, P] = S(-1),
    [filter, F] = S("全部"),
    [sid, N] = S(""),
    [q, Q] = S(""),
    [saved, H] = S(true),
    drag = R();
  let [layout, Layout] = S("瀑布"),
    [menu, MenuOpen] = S(false);
  E(() => {
    function key(e) {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        ["z", "y"].includes(e.key.toLowerCase()) &&
        !draft &&
        !panel &&
        play < 0 &&
        !document.querySelector(
          '.ant-modal-wrap:not([style*="display: none"])',
        ) &&
        (!e.target.closest("input,textarea,[contenteditable=true]") ||
          e.target.closest(".card"))
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        travel(e.shiftKey || e.key.toLowerCase() === "y");
        return;
      }
      if (tab >= 0 && (e.ctrlKey || e.metaKey) && /^[1-5]$/.test(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (
          !panel &&
          !draft &&
          play < 0 &&
          !document.querySelector(
            '.ant-modal-wrap:not([style*="display: none"])',
          )
        ) {
          MenuOpen(false);
          nav(+e.key - 1);
        }
      }
    }
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });
  E(() => {
    let current = true;
    H(false);
    persist(all)
      .then(() => {
        if (current) H(true);
      })
      .catch(() => {
        if (current) {
          H(false);
          message.error(tr("本地存储失败，请导出项目备份"));
        }
      });
    return () => {
      current = false;
    };
  }, [all]);

  E(() => {
    localStorage.lastFrame = id;
    localStorage.setItem("framecut.page." + id, String(tab));
    window.scrollTo(0, 0);
  }, [id, tab]);

  let p = all.find((x) => x.id === id) || all[0] || project(""),
    { shots: s, assets: a, notes: n } = p,
    total = s.reduce((b, x) => b + x.sec, 0),
    timeline = timelines.current.get(p.id) || {
      past: [],
      future: [],
      group: null,
    },
    patch = (data, group = null) => {
      if (Object.keys(data).every((k) => Object.is(p[k], data[k]))) return;
      if (!("camera" in data && Object.keys(data).length === 1)) {
        if (!group || timeline.group !== group) {
          timeline.past.push(p);
          if (timeline.past.length > 60) timeline.past.shift();
        }
        timeline.group = group;
        timeline.future = [];
        data = { ...data, needsSave: true };
      }
      set((prev) => prev.map((o) => (o.id === p.id ? { ...o, ...data } : o)));
    },
    change = (shots) => patch({ shots }),
    edit = (x, v) => change(s.map((y) => (y === x ? { ...x, ...v } : y))),
    open = (kind, x) => {
      original.current = { kind, ...x };
      D(original.current);
    },
    newShot = (o = {}) => open("shots", { ...shot(), ...o }),
    newAsset = (o = {}) =>
      open("assets", {
        id: uid(),
        type: types.includes(filter) ? filter : "角色",
        text: "",
        ...o,
      }),
    newNote = (i) => open("notes", { id: uid(), sid: i || sid || undefined }),
    nav = (t, key = p.id) => {
      timeline.group = null;
      go(key);
      T(t);
      MenuOpen(false);
      L([]);
      Q("");
      F("全部");
      N("");
      D(null);
    },
    index = (x) => s.findIndex((y) => y.id === x),
    order = (i, j) => {
      let b = s.slice();
      b.splice(j, 0, ...b.splice(i, 1));
      change(b);
    },
    moving = (i) => ({
      draggable: true,
      onDragStart: () => (drag.current = i),
      onDragEnd: () => (drag.current = null),
    }),
    drop = (i) => ({
      onDragOver: (e) => e.preventDefault(),
      onDrop: (e) => {
        e.preventDefault();
        if (drag.current != null) order(drag.current, i);
      },
    });
  timelines.current.set(p.id, timeline);
  function travel(forward) {
    let src = forward ? timeline.future : timeline.past,
      dst = forward ? timeline.past : timeline.future;
    if (!src.length) return;
    let prior = src.pop();
    dst.push(p);
    timeline.group = null;
    set((prev) =>
      prev.map((x) =>
        x.id === p.id ? { ...prior, camera: p.camera, needsSave: true } : x,
      ),
    );
    L([]);
    N("");
    MenuOpen(false);
    refresh((v) => v + 1);
  }
  function closeEditor() {
    if (readingAsset)
      return message.info(english ? "Adding images…" : "正在追加图片，请稍候");
    if (!draft || JSON.stringify(original.current) === JSON.stringify(draft)) {
      D(null);
      return;
    }
    save();
  }
  function beginProject() {
    const begin = () => open("projects", project(""));
    if (saved && !p.needsSave) {
      begin();
      return;
    }
    saveModal.confirm({
      title: tr("保存当前项目后新建？"),
      content:
        tr("「") +
        p.name +
        tr("」有尚未确认保存的修改。保存后可从“打开项目”继续编辑。"),
      okText: tr("保存并新建"),
      cancelText: tr("返回编辑"),
      onOk: async () => {
        const data = all.map((y) =>
          y.id === p.id ? { ...y, needsSave: false } : y,
        );
        try {
          await persist(data);
          set(data);
          begin();
        } catch (e) {
          message.error(tr("保存失败，已保留当前项目。请先导出 JSON 备份。"));
          throw e;
        }
      },
    });
  }
  function linkExisting(target) {
    patch({ items: linkCard(p.items, draft.sourceCard, draft.kind, target) });
    D(null);
    message.success(english ? "Linked to card" : "已关联到卡片");
  }
  function save() {
    let { kind, sourceCard, ...x } = draft;
    if (shotPicker?.exact.length) {
      if (shotPicker.exact.length !== 1)
        return message.warning(
          english
            ? "Select a matching shot."
            : "有多个同号分镜，请从列表选择。",
        );
      return linkExisting(shotPicker.exact[0].shot.id);
    }
    if (kind === "projects") {
      if (!x.name?.trim()) return message.warning(tr("请输入项目名称"));
      let old = all.some((y) => x.id === y.id);
      if (old) patch(x);
      else set([{ ...x, needsSave: false }, ...all]);
      nav(old ? tab : 0, x.id);
      return;
    }
    if (kind === "assets" && !x.name?.trim())
      return message.warning(tr("请输入资产名称"));
    if (kind === "notes") {
      x.text = x.text || "";
      if (!x.text?.trim() && !x.title?.trim())
        return message.warning(tr("请输入笔记"));
      x.date = new Date().toLocaleString(english ? "en-US" : "zh-CN");
    }
    if (kind === "assets" && a.some((t) => t.id !== x.id && t.name === x.name))
      return message.warning(tr("此名称已被占用，请换一个名称以便 @ 引用"));
    let b = p[kind],
      old = b.some((y) => y.id === x.id);
    if (
      kind === "shots" &&
      !old &&
      (shotPicker || p.cfg?.custom) &&
      !x.code?.trim()
    ) {
      const next = shotPicker?.suggested ?? shotChoices(s, true, "").suggested;
      if (next !== num(s.length)) x.code = next;
    }
    if (shotPicker && x.code) x.code = x.code.trim();
    let delta = {
      [kind]: old ? b.map((y) => (y.id === x.id ? x : y)) : [...b, x],
    };
    if (shotPicker && !p.cfg?.custom && x.code) {
      if (x.code === num(s.length)) delete x.code;
      else delta.cfg = { ...p.cfg, custom: true };
    }
    if (kind === "assets" && old) {
      let prev = b.find((y) => y.id === x.id);
      if (prev.name !== x.name)
        delta.shots = s.map((y) =>
          y.refs.includes(x.id)
            ? { ...y, text: y.text.replaceAll("@" + prev.name, "@" + x.name) }
            : y,
        );
    }
    if (sourceCard && !old)
      delta.items = linkCard(p.items, sourceCard, kind, x.id);
    patch(delta);
    D(null);
    message.success(
      old
        ? tr("修改已保存")
        : tr("已添加到") +
            {
              shots: tr("分镜脚本"),
              assets: tr("资产管理"),
              notes: tr("制作笔记"),
            }[kind],
    );
  }
  function remove(ids) {
    patch({
      shots: s.filter((x) => !ids.includes(x.id)),
      notes: n.map((x) => (ids.includes(x.sid) ? { ...x, sid: null } : x)),
    });
    L([]);
    D(null);
  }
  let d = draft || {},
    k = d.kind,
    shotPicker =
      k === "shots" && d.sourceCard
        ? shotChoices(s, p.cfg?.custom, d.code || "")
        : null,
    isLinked = (target) =>
      p.items
        .find((card) => card.id === d.sourceCard)
        ?.targets?.some((v) => v.kind === k && v.id === target),
    put = (v) => D({ ...d, ...v }),
    input = (l, f, m = false) =>
      field(
        l,
        m ? (
          <I.TextArea
            autoSize={{ minRows: k === "notes" ? 12 : 2 }}
            value={d[f]}
            onChange={(e) => put({ [f]: e.target.value })}
          />
        ) : (
          <I value={d[f]} onChange={(e) => put({ [f]: e.target.value })} />
        ),
      ),
    choose = (l, f, b) =>
      field(
        l,
        <Select
          value={d[f]}
          options={opts(b)}
          onChange={(v) => put({ [f]: v })}
        />,
      ),
    existing =
      k === "projects"
        ? all.some((x) => x.id === d.id)
        : p[k]?.some((x) => x.id === d.id),
    title = english
      ? (existing ? "Edit " : "New ") +
        ({ projects: "project", shots: "shot", assets: "asset", notes: "note" }[
          k
        ] || "")
      : (existing ? tr("编辑") : tr("新建")) +
        ({
          projects: tr("项目"),
          shots: tr("镜头"),
          assets: tr("资产"),
          notes: tr("笔记"),
        }[k] || ""),
    list =
      tab === 3
        ? a.filter((x) => filter === "全部" || x.type === filter)
        : tab === 4
          ? n.filter(
              (x) =>
                !sid ||
                x.sid === sid ||
                ["@镜头", "@Shot"].some((prefix) =>
                  x.text.includes(
                    prefix + number(p, s[index(sid)], index(sid)),
                  ),
                ),
            )
          : s,
    visible =
      !q.trim() || tab === 0
        ? list
        : list.filter((x) => {
            if (tab === 3) return matches(q, [x.name, tr(x.type), x.text]);
            if (tab === 4)
              return matches(q, [
                x.title,
                x.text?.replace(/!\[[^\]]*\]\([^)]*\)/g, ""),
                x.date,
                x.sid && index(x.sid) >= 0
                  ? tr("镜头 ") + number(p, s[index(x.sid)], index(x.sid))
                  : tr("项目笔记"),
              ]);
            return matches(q, [
              tr("镜头 ") + number(p, x, shotIndex(p, x)),
              tr(x.scale),
              x.sec + tr(" 秒"),
              x.text,
              full(p, x),
              ...p.cols.map((c) => x["c_" + c]),
            ]);
          }),
    choices = s.map((x, i) => ({
      label: tr("镜头 ") + number(p, x, i) + "　" + x.text,
      value: x.id,
    })),
    empty = <Empty description={tr("暂无内容")} />,
    act = [
      () => open("projects", project("")),
      null,
      () => newShot(),
      () => newShot(),
      () => newAsset(),
      () => newNote(),
    ][tab + 1];
  React.useLayoutEffect(() => {
    let bar = document.querySelector(".inside .bar");
    if (!bar) return;
    const resize = () => {
      const root = document.documentElement;
      root.style.setProperty("--sheet-viewport", root.clientWidth + "px");
      root.style.setProperty("--sticky", bar.offsetHeight + "px");
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(bar);
    ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, [tab]);
  E(() => {
    if (tab === 1 && q.trim() && sel.length) {
      const ids = new Set(visible.map((row) => row.id));
      const remaining = sel.filter((id) => ids.has(id));
      if (remaining.length !== sel.length) L(remaining);
    }
  }, [tab, q, visible, sel]);
  let grid = { "--cols": view.cols };
  // Keep the controls at fixed widths. Only description and prompt share spare room.
  const widths =
    tab === 1
      ? [
          52,
          46,
          100,
          204,
          english ? 156 : 124,
          96,
          null,
          null,
          ...p.cols.map((column) => {
            const longest = s.reduce(
              (max, row) => Math.max(max, row["c_" + column]?.length || 0),
              column.length,
            );
            return longest > 100 ? 336 : longest > 30 ? 248 : 172;
          }),
        ]
      : null;
  const ai = useImages({
    en: english,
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
  });
  return (
    <>
      {(panel === "settings" || ai.settings) && (
        <SettingsDialog
          key={p.id}
          {...{ p, all, set, nav, patch, style, Style }}
          initial={ai.settings ? "ai" : "project"}
          close={() => {
            Panel("");
            ai.show(false);
          }}
        />
      )}
      {saveContext}{" "}
      <ProjectMenu
        editing={!!draft || play >= 0}
        {...{
          p,
          all,
          set,
          nav,
          tab,
          menu,
          MenuOpen,
          panel,
          Panel,
          saved,
          beginProject,
        }}
      />
      <main
        className={widths ? "inside scriptPage" : tab >= 0 ? "inside" : ""}
        style={
          widths
            ? {
                "--sheet-min":
                  widths.reduce(
                    (sum, w) => sum + (w ?? (p.cols.length ? 320 : 240)),
                    2,
                  ) + "px",
                "--ops": widths[0] + "px",
                "--pick": widths[1] + "px",
              }
            : undefined
        }
      >
        {tab !== 0 && (
          <div className="bar">
            <h1>{tr(tabs[tab])}</h1>
            <ModeSearch
              key={tab}
              tab={tab}
              q={q}
              count={visible.length}
              change={(value) => {
                Q(value);
                L([]);
                window.scrollTo(0, 0);
              }}
            />
            {[1, 2].includes(tab) && (
              <span className="stats">
                {s.length}
                {english
                  ? " shot" + (s.length === 1 ? "" : "s")
                  : " 个镜头"}{" "}
                <i /> <Clock3 />
                {time(total)}
              </span>
            )}
            <div className="grow" />
            {tab === 2 && (
              <Popover
                trigger="click"
                content={
                  <div className="settings">
                    {tr("每行镜头数")}
                    <Segmented
                      options={[2, 3, 4, 5]}
                      value={view.cols}
                      onChange={(cols) => V({ ...view, cols })}
                    />
                    {[
                      ["meta", tr("景别和时长")],
                      ["text", tr("画面内容")],
                      ["prompt", tr("提示词")],
                    ].map(([key, label]) => (
                      <C
                        key={key}
                        checked={!!view[key]}
                        onChange={(e) =>
                          V({ ...view, [key]: e.target.checked })
                        }
                      >
                        {label}
                      </C>
                    ))}
                    <ShowFields p={p} patch={patch} />
                  </div>
                }
              >
                <B icon={<SlidersHorizontal />}>{tr("显示设置")}</B>
              </Popover>
            )}
            {tab === 2 && (
              <B
                icon={<Play />}
                disabled={!visible.length}
                onClick={() => P(0)}
              >
                {tr("放映模式")}
              </B>
            )}
            {tab === 1 && (
              <>
                <ShotTransfer key={p.id} p={p} patch={patch} />
                <SheetOptions {...{ p, patch, sel, L, visible }} />
              </>
            )}
            {tab === 3 && (
              <Segmented
                options={opts(["全部", ...types])}
                value={filter}
                onChange={F}
              />
            )}
            {tab === 4 && (
              <Segmented
                options={opts(["列表", "瀑布"])}
                value={layout}
                onChange={Layout}
              />
            )}
            {tab === 4 && (
              <Select
                style={{ width: 230 }}
                options={[{ label: tr("全部镜头"), value: "" }, ...choices]}
                value={sid}
                onChange={N}
              />
            )}

            {tab === 3 && (
              <AssetImport
                key={p.id}
                p={p}
                patch={patch}
                resetFilters={() => {
                  F("全部");
                  Q("");
                }}
              />
            )}
            {tab === 3 && (
              <AssetExport key={"export-" + p.id} p={p} visible={visible} />
            )}
            {act && (
              <B type="primary" icon={<Plus />} onClick={act}>
                {english
                  ? [
                      "New project",
                      "",
                      "New shot",
                      "New shot",
                      "New asset",
                      "New note",
                    ][tab + 1]
                  : "新建" +
                    ["项目", "", "镜头", "镜头", "资产", "笔记"][tab + 1]}
              </B>
            )}
          </div>
        )}
        {tab === 0 ? (
          <Canvas
            q={q}
            setQuery={Q}
            key={p.id + ":" + epoch}
            {...{
              p,
              patch,
              open,
              newShot,
              newAsset,
              travel,
              timeline,
              MenuOpen,
            }}
            blocked={!!draft || !!panel || menu}
          />
        ) : tab === 1 ? (
          <Sheet
            ai={ai}
            visible={visible}
            clearSearch={() => Q("")}
            widths={widths}
            {...{
              s,
              p,
              patch,
              open,
              change,
              edit,
              sel,
              L,
              remove,
            }}
          />
        ) : (
          <div
            className={
              "grid t" +
              tab +
              (tab === 3
                ? " masonry"
                : tab === 4
                  ? layout === "列表"
                    ? " list"
                    : " masonry"
                  : "")
            }
            style={grid}
          >
            {visible.map((x, position) => {
              const i = tab === 2 ? shotIndex(p, x) : position;
              let board = tab === 2,
                notes = tab === 4,
                images = !notes && !board ? assetImages(x) : [],
                j = notes ? index(x.sid) : i,
                kind = notes ? "notes" : board ? "shots" : "assets",
                click = () => open(kind, x);

              return (
                <article
                  key={x.id}
                  {...(board ? { ...moving(i), ...drop(i) } : {})}
                  onClick={click}
                >
                  {!notes && (
                    <div className="still">
                      {board ? (
                        <Pic ratio={p.ratio} v={x.img} />
                      ) : typeof images[0] === "string" ? (
                        <img
                          className="assetCover"
                          src={images[0]}
                          alt={x.name || ""}
                        />
                      ) : (
                        <Pic v={images[0]} />
                      )}
                      {images.length > 0 && <CopyFrame value={images[0]} />}
                      {board && (
                        <>
                          <strong>{number(p, x, i)}</strong>
                          <B
                            className="playFromShot"
                            shape="circle"
                            type="text"
                            title={
                              english ? "Play from this shot" : "从此镜头放映"
                            }
                            aria-label={
                              (english ? "Play from shot " : "从镜头 ") +
                              number(p, x, i) +
                              (english ? "" : " 开始放映")
                            }
                            icon={<Play size={15} fill="currentColor" />}
                            onClick={(e) => {
                              e.stopPropagation();
                              e.currentTarget.blur();
                              P(position);
                            }}
                          />
                          {view.meta && <small>{time(x.sec)}</small>}
                        </>
                      )}
                    </div>
                  )}
                  <section>
                    <div className="row">
                      {board ? (
                        <>
                          {view.meta && (
                            <span className="chip">{tr(x.scale)}</span>
                          )}
                          <span className="no">
                            {tr("镜头 ")}
                            {number(p, x, i)}
                          </span>
                        </>
                      ) : notes ? (
                        <>
                          <b>
                            {j >= 0
                              ? tr("镜头 ") + number(p, s[j], j)
                              : tr("项目笔记")}
                          </b>
                          <span className="no">{x.date}</span>
                        </>
                      ) : (
                        <>
                          <b>{x.name}</b>
                          <span className="chip">{tr(x.type)}</span>
                          {images.length > 1 && (
                            <span className="no">
                              {images.length}
                              {tr(" 张")}
                            </span>
                          )}
                        </>
                      )}
                      <div className="grow" />
                      {btn(tr("编辑"), Pencil, (e) => {
                        e.stopPropagation();
                        open(kind, x);
                      })}
                    </div>
                    {notes ? (
                      <Doc d={x} />
                    ) : (
                      (!board || view.text) && (
                        <p>{x.text || tr("未填写内容")}</p>
                      )
                    )}
                    {board && view.prompt && <aside>{full(p, x)}</aside>}
                  </section>
                </article>
              );
            })}
          </div>
        )}
        {tab !== 0 && !visible.length && empty}
      </main>
      <Drawer
        rootClassName={k === "shots" ? "shotEdit" : ""}
        title={k === "projects" && existing ? tr("项目设置") : title}
        open={!!draft}
        size={
          k === "notes"
            ? "min(820px,100vw)"
            : k === "shots"
              ? "max(50vw,min(100vw,440px))"
              : 480
        }
        onClose={closeEditor}
        destroyOnHidden
        footer={
          <div className="row">
            {existing && (
              <Popconfirm
                title={
                  k === "projects"
                    ? tr("删除项目及全部内容？")
                    : k === "shots"
                      ? tr("删除镜头并保留笔记？")
                      : tr("确认删除？")
                }
                okText={tr("删除")}
                cancelText={tr("取消")}
                onConfirm={() => {
                  if (k === "projects") {
                    let left = all.filter((y) => y.id !== d.id);
                    if (!left.length) left = [project(tr("未命名项目"))];
                    set(left);
                    nav(lastPage(left[0].id), left[0].id);
                  } else if (k === "shots") remove([d.id]);
                  else
                    patch({
                      [k]: p[k].filter((y) => y.id !== d.id),
                      ...(k === "assets"
                        ? {
                            shots: s.map((y) => ({
                              ...y,
                              refs: y.refs.filter((z) => z !== d.id),
                            })),
                          }
                        : {}),
                    });
                  D(null);
                }}
              >
                <B danger type="text" icon={<Trash2 />}>
                  {tr("删除")}
                </B>
              </Popconfirm>
            )}
            <div className="grow" />
            <B onClick={() => D(null)}>{tr("放弃修改")}</B>
            <B type="primary" loading={readingAsset} onClick={save}>
              {shotPicker
                ? shotPicker.exact.length
                  ? english
                    ? "Link"
                    : "关联"
                  : english
                    ? "Add"
                    : "新增"
                : tr("保存")}
            </B>
          </div>
        }
      >
        {shotPicker && (
          <div className="existingLink">
            <b>{tr("镜号")}</b>
            <AutoComplete
              aria-label={tr("镜号")}
              style={{ width: "100%" }}
              allowClear
              value={d.code || ""}
              placeholder={
                english
                  ? "Enter a shot number to link or add"
                  : "输入镜号，关联或新增分镜"
              }
              defaultActiveFirstOption
              filterOption={false}
              options={[
                ...(shotPicker.create
                  ? [
                      {
                        value: "new",
                        label:
                          (english ? "＋ Add shot " : "＋ 新增分镜 ") +
                          shotPicker.create,
                      },
                    ]
                  : []),
                ...shotPicker.rows.map(({ shot, code }) => ({
                  value: "shot:" + shot.id,
                  label:
                    code +
                    " · " +
                    (shot.text || tr("未填写内容")) +
                    (isLinked(shot.id)
                      ? english
                        ? " (linked)"
                        : "（已关联）"
                      : ""),
                  disabled: !!isLinked(shot.id),
                })),
              ]}
              onChange={(value, option) => {
                if (!option?.value) put({ code: value || "" });
              }}
              onSelect={(value) => {
                if (value === "new") put({ code: shotPicker.create });
                else linkExisting(value.slice(5));
              }}
            />
            <small>
              {shotPicker.create &&
              !p.cfg?.custom &&
              shotPicker.create !== num(s.length)
                ? english
                  ? "Adding this number enables custom shot numbers for this project."
                  : "新增此镜号将启用项目的自定义镜号。"
                : english
                  ? "Select an existing shot to link it, or add a new shot using this card."
                  : "选择已有镜号直接关联，选择新增后可继续编辑分镜。"}
            </small>
          </div>
        )}
        {d.sourceCard && k === "assets" && (
          <div className="existingLink">
            <b>{english ? "Link existing asset" : "关联已有资产"}</b>
            <Select
              showSearch
              optionFilterProp="label"
              style={{ width: "100%" }}
              placeholder={
                english
                  ? "Search and link to this card"
                  : "搜索并关联到当前卡片"
              }
              options={a.map((obj) => ({
                value: obj.id,
                label: tr(obj.type) + " · " + obj.name,
                disabled: isLinked(obj.id),
              }))}
              onChange={linkExisting}
            />
            <small>
              {english
                ? "Selecting an item links it without creating a copy or changing its content."
                : "选择后直接关联，不会新建或更改已有内容。"}
            </small>
          </div>
        )}
        {k === "projects" ? (
          <>
            {input(tr("项目名称"), "name")}
            <ProjectCover {...{ d, put }} />
            {input(tr("统一上下文"), "brief", true)}
          </>
        ) : k === "notes" ? (
          <Note {...{ d, put, p }} />
        ) : (
          draft && (
            <>
              {k !== "assets" && (
                <ShotImage
                  key={d.id}
                  value={d.img}
                  ratio={p.cfg?.ratio || p.ratio || "16:9"}
                  english={english}
                  photo={photo}
                  readImage={readImage}
                  onChange={(img) => put({ img })}
                >
                  {({ edit, editTitle }) => (
                    <div className="shotPic">
                      <div
                        onClick={() =>
                          has(d.img) ? edit() : upload((img) => put({ img }))
                        }
                      >
                        <Pic v={d.img} fit="适应" />
                      </div>
                      <div className="shotRefInfo">
                        {!shotPicker && (
                          <GenerateButton shot={d} ai={ai} drawer />
                        )}
                        <div className="row">
                          {has(d.img) && (
                            <B type="link" icon={<Pencil />} onClick={edit}>
                              {editTitle}
                            </B>
                          )}
                          <B
                            type="link"
                            onClick={() => upload((img) => put({ img }))}
                          >
                            {has(d.img) ? tr("替换") : tr("上传")}
                            {english ? " reference image" : "参考图"}
                          </B>
                          {has(d.img) && (
                            <B type="text" onClick={() => put({ img: null })}>
                              {tr("移除")}
                            </B>
                          )}
                        </div>
                        <small>
                          {english
                            ? "Paste an image with "
                            : "粘贴图片作为参考图 "}
                          {/Mac|iPad|iPhone/.test(navigator.platform)
                            ? "⌘V"
                            : "Ctrl+V"}
                        </small>
                      </div>
                    </div>
                  )}
                </ShotImage>
              )}
              {k === "assets" ? (
                <>
                  <div className="field">
                    {tr("类型")}
                    <Segmented
                      block
                      options={opts(types)}
                      value={d.type}
                      onChange={(type) => put({ type })}
                    />
                  </div>
                  <AssetPictures
                    setDraft={D}
                    setReading={ReadingAsset}
                    reading={readingAsset}
                    key={d.id}
                    d={d}
                    put={put}
                    ratio={p.ratio || "16:9"}
                  />

                  {input(tr("名称"), "name")}
                  {input(tr("描述"), "text", true)}
                </>
              ) : (
                <>
                  {!shotPicker && p.cfg?.custom && input(tr("镜号"), "code")}
                  <div className="row">
                    {choose(tr("景别"), "scale", scaleChoices(p.shots))}
                    {field(
                      tr("时长（秒）"),
                      <InputNumber
                        precision={0}
                        min={1}
                        max={3600}
                        value={d.sec}
                        onChange={(sec) => put({ sec: sec || 1 })}
                      />,
                    )}
                  </div>
                  <Scene p={p} x={d} update={put} />
                  <div className="field">
                    {tr("提示词")}
                    <Prompt
                      p={
                        shotPicker && d.code
                          ? { ...p, cfg: { ...p.cfg, custom: true } }
                          : p
                      }
                      x={d}
                      update={put}
                    />
                  </div>

                  {p.cols.map((c) => (
                    <div key={c}>{input(c, "c_" + c, true)}</div>
                  ))}
                </>
              )}
            </>
          )
        )}
      </Drawer>
      {play >= 0 && (
        <Show key={p.id} s={visible} {...{ play, P, p, patch, edit }} />
      )}
    </>
  );
}
const defaultShowFields = ["code", "scale", "sec", "text"];
function ShowFields({ p, patch }) {
  const fields = p.showFields ?? defaultShowFields;
  return (
    <div className="showFields">
      <b>{english ? "Presentation fields" : "放映显示内容"}</b>
      {exportFields(p.cols)
        .filter((k) => k !== "img")
        .map((k) => (
          <C
            key={k}
            checked={fields.includes(k)}
            onChange={(e) =>
              patch({
                showFields: e.target.checked
                  ? [...fields, k]
                  : fields.filter((v) => v !== k),
              })
            }
          >
            {k === "sec"
              ? english
                ? "Duration"
                : "时长"
              : fieldLabel(k, english)}
          </C>
        ))}
    </div>
  );
}
function ShowText({ label, value, save, pause, heading }) {
  const [editing, setEditing] = S(false);
  const hint = english ? "Click to edit" : "点击编辑";
  const Tag = heading ? "h3" : "div";
  const begin = () => {
    pause();
    setEditing(true);
  };
  return (
    <div className={heading ? "showBlock showDescription" : "showBlock"}>
      {!heading && <small>{label}</small>}
      {editing ? (
        <I.TextArea
          autoFocus
          aria-label={label}
          defaultValue={value}
          autoSize
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape") {
              e.preventDefault();
              e.currentTarget.value = value;
              e.currentTarget.blur();
            }
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          onBlur={(e) => {
            setEditing(false);
            if (e.target.value !== value) save(e.target.value);
          }}
        />
      ) : (
        <Tag
          {...(save
            ? {
                tabIndex: 0,
                role: "button",
                title: hint,
                onClick: begin,
                onKeyDown: (e) => {
                  if (["Enter", " "].includes(e.key)) {
                    e.preventDefault();
                    e.stopPropagation();
                    begin();
                  }
                },
              }
            : {})}
        >
          {value || (save ? hint : "—")}
        </Tag>
      )}
    </div>
  );
}
function ShowSeconds({ seconds, save, pause }) {
  const [editing, setEditing] = S(false);
  const label = tr("时长（秒）");
  if (!editing)
    return (
      <button
        type="button"
        className="showMetaButton showSeconds"
        title={label}
        aria-label={label + " " + seconds}
        onClick={() => {
          pause();
          setEditing(true);
        }}
      >
        {seconds}
        {tr(" 秒")}
      </button>
    );
  return (
    <span className="showSeconds">
      <I
        autoFocus
        aria-label={label}
        inputMode="numeric"
        defaultValue={seconds}
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") {
            e.preventDefault();
            e.currentTarget.value = String(seconds);
            e.currentTarget.blur();
          }
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
        onBlur={(e) => {
          const value = e.target.value.trim();
          setEditing(false);
          if (!/^\d+$/.test(value) || +value < 1 || +value > 3600) {
            message.warning(
              english
                ? "Enter 1–3600 whole seconds. Previous duration kept."
                : "请输入 1–3600 的整数秒，已保留原时长。",
            );
            return;
          }
          if (+value !== seconds) save(+value);
        }}
      />
      {tr(" 秒")}
    </span>
  );
}
function Show({ s, play, P, p, patch, edit }) {
  // Keep the original filtered sequence even when an edit removes a search match.
  const [ids] = S(() => s.map((row) => row.id));
  const startIndex = R(play);
  const [options, setOptions] = S(false);
  const fields = p.showFields ?? defaultShowFields;
  const captions = exportFields(p.cols).filter(
    (k) => !["code", "scale", "sec", "img"].includes(k) && fields.includes(k),
  );
  const [selecting, setSelecting] = S(false);
  const ended = R(false);
  const pause = () => {
    ended.current = false;
    A(false);
  };
  let [run, A] = S(true),
    x = p.shots.find((row) => row.id === ids[play]),
    step = (i) => {
      ended.current = false;
      P(Math.max(0, Math.min(ids.length - 1, play + i)));
    };
  function togglePlay() {
    if (!run && ended.current) P(startIndex.current);
    ended.current = false;
    A(!run);
  }
  E(() => {
    let t =
        run &&
        setTimeout(() => {
          if (play === ids.length - 1) {
            ended.current = true;
            A(false);
          } else step(1);
        }, x.sec * 1000),
      key = (e) => {
        if (
          options ||
          selecting ||
          e.target.closest?.("textarea,input,[contenteditable=true]")
        )
          return;
        if (e.key === "Escape") P(-1);
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
        if (e.key === " ") {
          e.preventDefault();
          togglePlay();
        }
      };
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", key);
    };
  }, [play, run, options, selecting, x.sec]);
  const ratio = p.ratio || "16:9";
  const frameRatio = evalRatio(ratio);
  return (
    <div className="show">
      <div className="row">
        {fields.includes("code") && (
          <span>
            {tr("镜头 ")}
            {number(p, x, shotIndex(p, x))} / {p.shots.length}
          </span>
        )}
        {fields.includes("scale") && (
          <Dropdown
            trigger={["click"]}
            open={selecting}
            onOpenChange={(open) => {
              if (open) pause();
              setSelecting(open);
            }}
            menu={{
              selectable: true,
              selectedKeys: [x.scale],
              items: scaleChoices(p.shots).map((scale) => ({
                key: scale,
                label: tr(scale),
              })),
              onClick: ({ key }) => {
                setSelecting(false);
                if (key !== x.scale) edit(x, { scale: key });
              },
            }}
          >
            <button
              type="button"
              className="showMetaButton showScale"
              title={tr("景别")}
              onKeyDown={(e) => e.stopPropagation()}
            >
              {tr(x.scale)} <ChevronDown size={14} />
            </button>
          </Dropdown>
        )}
        {fields.includes("sec") && (
          <ShowSeconds
            key={x.id}
            seconds={x.sec}
            pause={pause}
            save={(sec) => edit(x, { sec })}
          />
        )}
        <div className="grow" />
        <Popover
          trigger="click"
          open={options}
          onOpenChange={(open) => {
            if (open) pause();
            setOptions(open);
          }}
          content={<ShowFields p={p} patch={patch} />}
        >
          <B
            type="text"
            icon={<SlidersHorizontal />}
            title={tr("显示设置")}
            aria-label={tr("显示设置")}
          />
        </Popover>
        {btn(tr("退出"), X, () => P(-1))}
      </div>
      <div
        className={frameRatio <= 1 ? "showStage alongside" : "showStage"}
        style={{ "--frameRatio": frameRatio }}
        data-captions={Math.min(2, captions.length)}
      >
        <Pic ratio={ratio} fit="适应" v={x.img} />
        {captions.length > 0 && (
          <div className="showCaptions" key={x.id}>
            {captions.map((k) => {
              const label = fieldLabel(k, english);
              if (k === "prompt") {
                const parts = extras(x);
                return (
                  parts.length ? parts : [{ id: "new", i: 7, at: 0, text: "" }]
                ).map((part, index) => (
                  <ShowText
                    key={k + part.id}
                    label={label + (parts.length > 1 ? " " + (index + 1) : "")}
                    value={part.text}
                    pause={pause}
                    save={(text) =>
                      edit(x, {
                        prompt: "",
                        extras: (parts.length
                          ? parts.map((e, i) =>
                              i === index ? { ...e, text } : e,
                            )
                          : [{ ...part, id: uid(), text }]
                        ).filter((e) => e.text),
                      })
                    }
                  />
                ));
              }
              return (
                <ShowText
                  key={k}
                  label={label}
                  heading={k === "text"}
                  value={k === "fullPrompt" ? full(p, x) : (x[k] ?? "")}
                  pause={pause}
                  save={
                    k === "fullPrompt"
                      ? null
                      : (text) =>
                          edit(
                            x,
                            k === "text"
                              ? { text, refs: matchAssets(p, text) }
                              : { [k]: text },
                          )
                  }
                />
              );
            })}
          </div>
        )}
      </div>
      <div className="row">
        {btn(tr("上一个"), ChevronLeft, () => step(-1))}
        {btn(run ? tr("暂停") : tr("播放"), run ? Pause : Play, togglePlay)}
        {btn(tr("下一个"), ChevronRight, () => step(1))}
      </div>
    </div>
  );
}
function Root({ initial }) {
  const [locale, Locale] = S(language);
  function setLanguage(code) {
    localStorage.setItem("framecut.language", code);
    applyLanguage(code);
    Locale(code);
  }
  E(() => {
    const follow = () => {
      if (!localStorage.getItem("framecut.language")) {
        applyLanguage(browserLanguage());
        Locale(language);
      }
    };
    window.addEventListener("languagechange", follow);
    return () => window.removeEventListener("languagechange", follow);
  }, []);

  let [style, Style] = S(localStorage.frameStyle || "自动"),
    mq = matchMedia("(prefers-color-scheme:dark)"),
    [night, Night] = S(mq.matches),
    dark = style === "黑暗" || (style === "自动" && night);
  E(() => {
    let cb = (e) => Night(e.matches);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  }, []);
  React.useLayoutEffect(() => {
    document.documentElement.classList.toggle("night", dark);
    localStorage.frameStyle = style;
  }, [style, dark]);
  return (
    <ConfigProvider
      locale={locale === "zh" ? zhCN : enUS}
      theme={{
        algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: "#ffce43",
          colorText: dark ? "#e4e6ec" : "#24262b",
          colorPrimaryHover: "#ffd966",
          colorPrimaryActive: "#efbc26",
          colorLink: dark ? "#ffd766" : "#725700",
          borderRadius: 9,
          controlHeight: 36,
          fontFamily:
            '-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif',
        },
        components: {
          Button: {
            primaryColor: "#191919",
            primaryShadow: "none",
            fontWeight: 500,
          },
        },
      }}
    >
      <LanguageContext.Provider value={setLanguage}>
        <Main {...{ initial, style, Style }} />
      </LanguageContext.Provider>
    </ConfigProvider>
  );
}

function ProjectCover({ d, put }) {
  return (
    <>
      {field(
        tr("项目封面"),
        <div
          onClick={(e) => {
            e.preventDefault();
            upload((cover) => put({ cover }));
          }}
        >
          <Pic v={d.cover ?? d.shots.find((x) => has(x.img))?.img} />
        </div>,
      )}
      <div className="row">
        <B onClick={() => upload((cover) => put({ cover }))}>
          {tr("上传封面")}
        </B>
        {has(d.cover) && (
          <B onClick={() => put({ cover: null })}>{tr("使用首张分镜")}</B>
        )}
      </div>
    </>
  );
}
async function shotData(p, blank, fields) {
  const rows = blank ? [] : p.shots;
  const { pictures, project: copy } = await bundle({
    shots:
      fields && !fields.includes("img")
        ? rows.map((x) => ({ ...x, img: null }))
        : rows,
    items: [],
    assets: [],
    notes: [],
  });
  return {
    format: "loyo-shots",
    version: 1,
    name: blank ? "" : p.name,
    cols: p.cols,
    shots: copy.shots.map((x, i) => ({
      code: number(p, x, i),
      custom: Boolean(p.cfg?.custom && x.code),
      img: pictures[x.img] || "",
      scale: x.scale,
      scaleLabel: Object.hasOwn(translations, x.scale)
        ? translations[x.scale]
        : x.scale,
      sec: x.sec,
      text: x.text,
      prompt: extras(x)
        .map((v) => v.text)
        .join(" "),
      fullPrompt: full(p, x),
      extras: extras(x),
      ...Object.fromEntries(p.cols.map((c) => ["c_" + c, x["c_" + c] || ""])),
    })),
  };
}
async function importShots(data, p) {
  const { cols = [], shots } = data;
  if (
    (data.format != null &&
      (data.format !== "loyo-shots" || data.version !== 1)) ||
    !Array.isArray(cols) ||
    new Set(cols).size !== cols.length ||
    !cols.every((c) => typeof c === "string" && c.trim()) ||
    !Array.isArray(shots)
  )
    throw Error();
  const imported = [];
  let custom = false;
  for (const [i, row] of shots.entries()) {
    if (!row || typeof row !== "object" || Array.isArray(row)) throw Error();
    const {
      code = "",
      img = "",
      scale = "",
      text = "",
      prompt = Array.isArray(data.fields) &&
      data.fields.includes("fullPrompt") &&
      !data.fields.includes("prompt")
        ? (row.fullPrompt ?? "")
        : "",
    } = row;
    if (
      ![
        code,
        img,
        scale,
        text,
        prompt,
        ...cols.map((c) => row["c_" + c] ?? ""),
      ].every((v) => typeof v === "string")
    )
      throw Error();
    if (
      !code &&
      !text &&
      !img &&
      !scale &&
      !prompt &&
      (row.sec == null || row.sec === "") &&
      !cols.some((c) => row["c_" + c])
    )
      continue;
    const sec = row.sec == null || row.sec === "" ? 4 : Number(row.sec);
    const size = scaleFromFile(scale, translations);
    if (!Number.isInteger(sec) || sec < 1 || sec > 3600)
      throw Error(
        english
          ? "Check shot " +
              (i + 1) +
              " duration. Enter a whole number from 1 to 3600 seconds."
          : "请检查第 " + (i + 1) + " 条分镜的时长，应为 1–3600 的整数秒",
      );
    if (img) {
      if (!/^data:image\/[\w.+-]+;base64,/i.test(img)) throw Error();
      await photo(img);
    }
    let additions = row.extras;
    if (
      additions != null &&
      (!Array.isArray(additions) ||
        !additions.every(
          (v) =>
            v &&
            Number.isInteger(v.i) &&
            v.i >= 0 &&
            v.i <= 8 &&
            Number.isInteger(v.at) &&
            v.at >= 0 &&
            typeof v.text === "string",
        ))
    )
      throw Error();
    if (additions?.map((v) => v.text).join(" ") !== prompt)
      additions = prompt ? [{ i: 7, at: 0, text: prompt }] : [];
    const useCode = code && (row.custom !== false || code !== num(i));
    if (useCode) custom = true;
    imported.push({
      ...shot(),
      text,
      img,
      code: useCode ? code : "",
      scale: size,
      sec,
      refs: matchAssets(p, text),
      extras: additions.map(({ i, at, text }) => ({ id: uid(), i, at, text })),
      ...Object.fromEntries(cols.map((c) => ["c_" + c, row["c_" + c] || ""])),
    });
  }
  if (!imported.length)
    throw Error(
      english
        ? "No shots found. Fill in the template first."
        : "没有可导入的镜头，请先填写模板。",
    );
  return { shots: imported, cols, custom };
}
function AssetExport({ p, visible }) {
  const t = (cn, en) => (english ? en : cn);
  const [open, show] = S(false),
    [format, setFormat] = S("json"),
    [scope, setScope] = S("all"),
    [busy, setBusy] = S(false),
    [error, report] = S("");
  const rows = scope === "all" ? p.assets : visible;
  const title = t("导出资产", "Export assets");
  async function save() {
    if (!rows.length || busy) return;
    setBusy(true);
    report("");
    try {
      const text = await exportAssets(rows, format, english, embedPicture);
      download(
        new Blob([text], {
          type:
            format === "json" ? "application/json" : "text/csv;charset=utf-8",
        }),
        p.name + t("-资产", "-assets") + "." + format,
      );
      show(false);
    } catch (err) {
      report(err.message || t("导出失败", "Export failed"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <B
        disabled={!p.assets.length}
        onClick={() => {
          report("");
          setScope(
            visible.length && visible.length < p.assets.length
              ? "visible"
              : "all",
          );
          setFormat("json");
          show(true);
        }}
      >
        {title}
      </B>
      <Modal
        open={open}
        title={title}
        onCancel={() => show(false)}
        onOk={save}
        okText={t("导出", "Export") + " (" + rows.length + ")"}
        cancelText={tr("取消")}
        confirmLoading={busy}
        okButtonProps={{ disabled: !rows.length }}
        cancelButtonProps={{ disabled: busy }}
        closable={!busy}
        keyboard={!busy}
        maskClosable={!busy}
      >
        <div className="assetImport">
          <div>{t("导出范围", "Scope")}</div>
          <Segmented
            block
            disabled={busy}
            value={scope}
            options={[
              {
                label: t("全部资产", "All assets") + " · " + p.assets.length,
                value: "all",
              },
              {
                label: t("当前筛选", "Filtered") + " · " + visible.length,
                value: "visible",
                disabled: !visible.length || visible.length === p.assets.length,
              },
            ]}
            onChange={(v) => {
              report("");
              setScope(v);
            }}
          />
          <div>{t("文件格式", "Format")}</div>
          <Segmented
            block
            disabled={busy}
            value={format}
            options={[
              { label: "JSON", value: "json" },
              { label: "CSV", value: "csv" },
            ]}
            onChange={(v) => {
              report("");
              setFormat(v);
            }}
          />
          <p>
            {format === "json"
              ? t(
                  "包含类型、名称、完整描述和全部图片，可通过「导入资产」在其他项目中复用。",
                  "Includes types, names, full descriptions and all images. Use Import assets to reuse them in another project.",
                )
              : t(
                  "仅导出类型、名称和完整描述，不含图片。",
                  "Includes types, names and full descriptions only. Images are excluded.",
                )}
          </p>
          {error && <div role="alert">{error}</div>}
        </div>
      </Modal>
    </>
  );
}
function AssetImport({ p, patch, resetFilters }) {
  const t = (cn, en) => (english ? en : cn);
  const [open, show] = S(false),
    [rows, setRows] = S([]),
    [error, report] = S(""),
    [busy, wait] = S(false),
    [fileName, setName] = S("");
  const input = R(null);
  function close() {
    show(false);
    setRows([]);
    report("");
    setName("");
  }
  async function read(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setRows([]);
    report("");
    setName(file.name);
    wait(true);
    try {
      setRows(
        await parseAssets(
          await file.text(),
          file.name.split(".").pop().toLowerCase(),
          p.assets,
          english,
          photo,
        ),
      );
    } catch (err) {
      report(err.message || tr("导入失败。"));
    } finally {
      wait(false);
    }
  }
  function append() {
    if (!rows.length || busy) return;
    patch({ assets: [...p.assets, ...rows.map((a) => ({ ...a, id: uid() }))] });
    resetFilters();
    close();
    message.success(tr("导入成功"));
  }
  const title = t("导入资产", "Import assets");
  return (
    <>
      <B onClick={() => show(true)}>{title}</B>
      <Modal
        title={title}
        open={open}
        onCancel={close}
        closable={!busy}
        maskClosable={!busy}
        keyboard={!busy}
        cancelButtonProps={{ disabled: busy }}
        okButtonProps={{ disabled: !rows.length || busy }}
        onOk={append}
        okText={t("确认追加", "Append")}
        cancelText={tr("取消")}
      >
        <div className="assetImport">
          <div>
            {t("下载模板", "Download template")}　
            {["csv", "json"].map((ext) => (
              <a
                key={ext}
                download={t("资产导入模板", "Asset-template") + "." + ext}
                href={
                  "data:" +
                  (ext === "csv" ? "text/csv" : "application/json") +
                  ";charset=utf-8," +
                  encodeURIComponent(assetTemplate(english, ext === "json"))
                }
              >
                {ext.toUpperCase()}
              </a>
            ))}
          </div>
          <p>
            {t(
              "请替换模板中的示例。类型（角色、场景、道具）和名称必填，描述选填。名称不可重复。",
              "Replace the example. Type (Character, Scene or Prop) and a unique name are required. Description is optional.",
            )}
          </p>
          <p>
            {t(
              "JSON 可在 images 数组中附带多张 Base64 图片（data:image/…）。导入仅追加，保留已有资产。",
              "JSON accepts Base64 image data URLs in the images array. Existing assets are kept.",
            )}
          </p>
          <input
            ref={input}
            hidden
            type="file"
            accept=".csv,.json"
            onChange={read}
          />
          <B
            type="dashed"
            block
            loading={busy}
            onClick={() => input.current.click()}
          >
            {t("选择文件", "Choose file")} · CSV / JSON
          </B>
          {fileName && <small>{fileName}</small>}
          {error && <div role="alert">{error}</div>}
          {!!rows.length && (
            <>
              <b>
                {t("待追加资产", "Assets to append")} · {rows.length}
              </b>
              <div className="assetSample">
                {rows.map((a) => (
                  <div key={a.name}>
                    <span className="chip">{tr(a.type)}</span> {a.name}
                    {a.images.length > 0
                      ? " · " + a.images.length + t(" 张图片", " images")
                      : ""}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
function ShotTransfer({ p, patch }) {
  const t = (zh, en) => (english ? en : zh);
  const keys = exportFields(p.cols);
  const [excluded, exclude] = S([]);
  const selected = keys.filter((k) => !excluded.includes(k));
  const [open, show] = S(false),
    [mode, setMode] = S("export"),
    [blank, setBlank] = S(false),
    [format, setFormat] = S("json"),
    [busy, setBusy] = S(false),
    [pending, prepare] = S(null),
    [error, report] = S("");
  const input = R(null);
  function reset() {
    prepare(null);
    report("");
  }
  const title = t("导入 / 导出", "Import / Export");
  async function save() {
    setBusy(true);
    report("");
    try {
      const fields = format === "json" ? null : selected;
      const data = selectFields(await shotData(p, blank, fields), fields);
      let output;
      if (format === "json") {
        output = JSON.stringify(
          blank ? blankShotTemplate(data, english) : data,
          null,
          2,
        );
      } else if (format === "pdf") output = await shotPdf(data, english, photo);
      else output = await workbook(data, english, photo);
      const mime = {
        json: "application/json",
        pdf: "application/pdf",
        xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      };
      download(
        new Blob([output], { type: mime[format] }),
        (blank
          ? t("分镜空模板", "Shot template")
          : p.name + "-" + t("分镜脚本", "Shots")) +
          "." +
          format,
      );
      show(false);
    } catch (e) {
      report(e.message || t("导出失败", "Export failed"));
    } finally {
      setBusy(false);
    }
  }
  async function load(file) {
    if (!file) return;
    reset();
    setBusy(true);
    try {
      const ext = file.name.split(".").pop().toLowerCase();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const data =
        ext === "xlsx"
          ? await readWorkbook(bytes, readImage)
          : ext === "pdf"
            ? await readPdf(bytes)
            : JSON.parse(
                new TextDecoder().decode(bytes).replace(/^\uFEFF/, ""),
              );
      const result = await importShots(data, p);
      prepare({ ...result, name: file.name });
    } catch (e) {
      report(
        /^(请检查第|没有可导入|No shots|Check shot)/.test(e.message)
          ? e.message
          : t(
              "无法读取分镜，请使用本工具导出的 JSON、Excel 或原始 PDF。",
              "Use a valid shot JSON, Excel template or original PDF exported here.",
            ),
      );
    } finally {
      setBusy(false);
    }
  }
  function append() {
    if (!pending) return;
    patch({
      shots: [...p.shots, ...pending.shots],
      cols: [...new Set([...p.cols, ...pending.cols])],
      ...(pending.custom ? { cfg: { ...p.cfg, custom: true } } : {}),
    });
    message.success(
      t("已追加 ", "Appended ") + pending.shots.length + t(" 个镜头", " shots"),
    );
    show(false);
    reset();
  }
  const exporting = mode === "export";
  const choosing = exporting && format !== "json";
  function choices(list) {
    return (
      <div className="exportChecks">
        {list.map((key) => (
          <C
            key={key}
            disabled={busy}
            checked={selected.includes(key)}
            onChange={(e) =>
              exclude((old) =>
                e.target.checked ? old.filter((k) => k !== key) : [...old, key],
              )
            }
          >
            {fieldLabel(key, english)}
          </C>
        ))}
      </div>
    );
  }
  return (
    <>
      <B
        icon={<ArrowLeftRight size={16} />}
        onClick={() => {
          reset();
          setMode("export");
          setBlank(!p.shots.length);
          show(true);
        }}
      >
        {title}
      </B>
      <Modal
        title={t("分镜脚本", "Shots") + " · " + title}
        open={open}
        width={460}
        closable={!busy}
        maskClosable={!busy}
        keyboard={!busy}
        onCancel={() => {
          show(false);
          reset();
        }}
        cancelButtonProps={{ disabled: busy }}
        confirmLoading={busy}
        okButtonProps={{
          disabled: exporting ? choosing && !selected.length : !pending,
        }}
        okText={exporting ? t("导出", "Export") : t("确认追加", "Append shots")}
        onOk={exporting ? save : append}
      >
        <div style={{ display: "grid", gap: 18, marginBlock: "20px 24px" }}>
          <Segmented
            block
            disabled={busy}
            options={[
              { label: t("导出分镜", "Export shots"), value: "export" },
              { label: t("导入分镜", "Import shots"), value: "import" },
            ]}
            value={mode}
            onChange={(v) => {
              reset();
              setMode(v);
            }}
          />
          {exporting ? (
            <>
              <div>
                {t("导出范围", "Content")}
                <Segmented
                  block
                  style={{ marginTop: 8 }}
                  disabled={busy}
                  value={blank ? "blank" : "all"}
                  onChange={(v) => setBlank(v === "blank")}
                  options={[
                    {
                      label:
                        t("当前分镜", "Current shots") +
                        " (" +
                        p.shots.length +
                        ")",
                      value: "all",
                      disabled: !p.shots.length,
                    },
                    { label: t("空模板", "Blank template"), value: "blank" },
                  ]}
                />
              </div>
              <div>
                {t("文件格式", "File format")}
                <Segmented
                  block
                  style={{ marginTop: 8 }}
                  value={format}
                  disabled={busy}
                  onChange={setFormat}
                  options={[
                    { value: "json", label: "JSON" },
                    { value: "pdf", label: "PDF" },
                    { value: "xlsx", label: "Excel" },
                  ]}
                />
              </div>
              {choosing && (
                <section className="exportFields">
                  <div className="row">
                    <strong>{t("导出字段", "Export fields")}</strong>
                    <small>
                      {selected.length} / {keys.length}
                    </small>
                    <div className="grow" />
                    <C
                      checked={selected.length === keys.length}
                      indeterminate={
                        selected.length > 0 && selected.length < keys.length
                      }
                      disabled={busy}
                      onChange={(e) => exclude(e.target.checked ? [] : keys)}
                    >
                      {t("全选", "Select all")}
                    </C>
                  </div>
                  <div className="exportFieldList">
                    {choices(standardFields)}
                    {!!p.cols.length && (
                      <>
                        <small>{tr("自定义列")}</small>
                        {choices(keys.slice(standardFields.length))}
                      </>
                    )}
                  </div>
                  {!selected.length ? (
                    <small role="alert">
                      {t("请至少选择一个字段", "Select at least one field")}
                    </small>
                  ) : (
                    !blank &&
                    selected.includes("fullPrompt") && (
                      <small>
                        {t(
                          "完整提示词保留全文，可能包含其他未勾选字段的内容。",
                          "The full prompt may repeat details from unchecked fields.",
                        )}
                      </small>
                    )
                  )}
                </section>
              )}
              <span style={{ color: "var(--muted)" }}>
                {blank ? (
                  {
                    json: t(
                      "含 _guide 输出规范和示例。请在 shots 中填写实际镜头。",
                      "See _guide for rules and an example. Fill shots with your own shots.",
                    ),
                    xlsx: t(
                      "请查看「输出规范」工作表，在第一张表填写镜头。",
                      "See the Output rules sheet. Enter shots on the first sheet.",
                    ),
                    pdf: t(
                      "末页附输出规范。PDF 供打印，批注无法回导。",
                      "See the last page for rules. Handwritten notes cannot be imported.",
                    ),
                  }[format]
                ) : (
                  <>
                    {!choosing &&
                      t(
                        "导出全部镜头、画面、提示词和自定义列。",
                        "Includes all shots, frames, prompts and custom columns.",
                      )}{" "}
                    {format === "pdf"
                      ? t(
                          "PDF 内嵌分镜数据，可直接回导原文件。",
                          "PDF includes embedded shot data for re-import.",
                        )
                      : format === "xlsx" && selected.includes("prompt")
                        ? t(
                            "编辑「补充提示词」列即可修改提示词。",
                            "Edit the Additional prompt column to change prompts.",
                          )
                        : ""}
                  </>
                )}
              </span>
            </>
          ) : (
            <>
              <input
                hidden
                type="file"
                ref={input}
                accept=".json,.xlsx,.pdf"
                onChange={(e) => {
                  load(e.target.files[0]);
                  e.target.value = "";
                }}
              />
              <B
                type="dashed"
                size="large"
                loading={busy}
                onClick={() => input.current.click()}
              >
                {t("选择文件", "Choose file")} · JSON / PDF / Excel
              </B>
              {pending && (
                <strong style={{ overflowWrap: "anywhere" }}>
                  {pending.name} · {pending.shots.length}
                  {t(" 个镜头", " shots")}
                </strong>
              )}
              <span style={{ color: "var(--muted)" }}>
                {t(
                  "按文件顺序追加到末尾，保留已有镜头。PDF 仅支持本工具导出的原文件。",
                  "Shots are appended in file order. Only original PDFs exported here can be imported.",
                )}
              </span>
            </>
          )}
          {error && (
            <span role="alert" style={{ color: "#da4848" }}>
              {error}
            </span>
          )}
        </div>
      </Modal>
    </>
  );
}

function PromptSettings({ p, patch, close }) {
  const t = (zh, en) => (english ? en : zh);
  const [enabled, toggle] = S(p.cfg?.autoPrompt !== false);
  const [fields, setFields] = S(p.cfg?.promptFields ?? defaultFields);
  const options = promptFields.map(([value, zh, en]) => ({
    value,
    label: t(zh, en),
  }));
  const cols = p.cols.map((c) => ({ value: "c_" + c, label: c }));
  const preview = p.shots[0];
  const cfg = { ...p.cfg, autoPrompt: enabled, promptFields: fields };
  function checks(items) {
    return (
      <div className="fieldChecks">
        {items.map(({ value, label }) => (
          <C
            key={value}
            disabled={!enabled}
            checked={fields.includes(value)}
            onChange={(e) =>
              setFields(
                e.target.checked
                  ? [...fields, value]
                  : fields.filter((k) => k !== value),
              )
            }
          >
            {label}
          </C>
        ))}
      </div>
    );
  }
  return (
    <Modal
      open
      title={t("提示词配置", "Prompt settings")}
      onCancel={close}
      okText={tr("保存")}
      cancelText={tr("取消")}
      onOk={() => {
        patch({ cfg });
        close();
      }}
    >
      <div className="promptSettings">
        <div className="row">
          <b>{t("自动生成提示词", "Auto-generate prompts")}</b>
          <Switch checked={enabled} onChange={toggle} />
          <span className="grow" />
          <B
            type="link"
            onClick={() => {
              toggle(true);
              setFields(defaultFields);
            }}
          >
            {t("恢复默认", "Restore defaults")}
          </B>
        </div>
        {checks(options)}
        {cols.length > 0 && (
          <>
            <b>{tr("自定义列")}</b>
            {checks(cols)}
          </>
        )}
        <small>
          {t(
            "配置应用于本项目全部分镜，手动补充的提示词始终保留。",
            "Applies to all shots in this project. Manual prompts are preserved.",
          )}
        </small>
        {preview && (
          <>
            <b>{t("首镜预览", "First shot preview")}</b>
            <aside>{full({ ...p, cfg }, preview) || "—"}</aside>
          </>
        )}
      </div>
    </Modal>
  );
}
function SheetOptions({ p, patch, sel, L, visible }) {
  const [configure, Configure] = S(false);
  let [name, Name] = S(""),
    [old, Old] = S(""),
    cfg = {
      font: "小",
      ratio: p.ratio || "16:9",
      fit: "适应",
      align: "居左上",
      ...p.cfg,
    },
    set = (key, v) => patch({ cfg: { ...p.cfg, [key]: v } });
  function update(from, to) {
    let c = to?.trim();
    if (to != null && (!c || p.cols.some((x) => x === c && x !== from)))
      return message.warning(tr("请输入不重复的列名"));
    patch({
      cfg: renamePromptColumn(p.cfg, from, c),
      ...(from && p.showFields
        ? {
            showFields: p.showFields.flatMap((k) =>
              k !== "c_" + from ? [k] : c ? ["c_" + c] : [],
            ),
          }
        : {}),
      cols: !from
        ? [...p.cols, c]
        : c
          ? p.cols.map((s) => (s === from ? c : s))
          : p.cols.filter((s) => s !== from),
      shots: p.shots.map((x) => {
        if (!from) return x;
        let y = { ...x },
          val = y["c_" + from];
        delete y["c_" + from];
        if (c) y["c_" + c] = val;
        return y;
      }),
    });
    Old("");
    Name("");
  }
  return (
    <>
      {configure && (
        <PromptSettings p={p} patch={patch} close={() => Configure(false)} />
      )}
      <Popover
        trigger="click"
        content={
          <div className="settings">
            {p.cols.map((c) => (
              <div className="row" key={c}>
                {c}
                <span className="grow" />
                {btn(tr("重命名"), Pencil, () => {
                  Old(c);
                  Name(c);
                })}
                <Popconfirm
                  title={tr("删除此列及列内内容？")}
                  okText={tr("删除")}
                  cancelText={tr("取消")}
                  onConfirm={() => update(c, null)}
                >
                  <B type="text" icon={<Trash2 />} />
                </Popconfirm>
              </div>
            ))}
            <div className="row">
              <I
                placeholder={tr("自定义列名")}
                value={name}
                onChange={(e) => Name(e.target.value)}
                onPressEnter={() => update(old, name)}
              />
              <B onClick={() => update(old, name)}>
                {old ? tr("重命名") : tr("添加")}
              </B>
              {old &&
                btn(tr("取消"), X, () => {
                  Old("");
                  Name("");
                })}
            </div>
          </div>
        }
      >
        <B icon={<Plus />}>{tr("自定义列")}</B>
      </Popover>
      <Dropdown
        trigger={["click"]}
        menu={{
          items: [tr("全选"), tr("反选"), tr("取消选择")].map((label, i) => ({
            label,
            key: String(i),
          })),
          onClick: ({ key }) =>
            L(
              key === "2"
                ? []
                : visible
                    .filter((x) => key === "0" || !sel.includes(x.id))
                    .map((x) => x.id),
            ),
        }}
      >
        <B icon={<SquareDashedMousePointer />}>
          {tr("选择")} <ChevronDown />
        </B>
      </Dropdown>
      <Dropdown
        trigger={["click"]}
        placement="bottomRight"
        menu={{
          className: "opts",
          items: [
            ["文字大小", "font", ["小", "大"], Type],
            ["图片比例", "ratio", ratios, Scan],
            ["图片适配", "fit", ["适应", "缩放"], ImageIcon],
            ["文字对齐", "align", ["居中", "居左", "居左上"], AlignLeft],
            ["镜号设置", "custom", [], Hash],
            [
              english ? "Prompt settings" : "提示词设置",
              "autoPrompt",
              [],
              NotebookPen,
            ],
          ].map(([label, key, arr, Icon]) => ({
            label: (
              <span className="row">
                {tr(label)}
                <span className="grow" />
                <span className="no">
                  {key === "autoPrompt"
                    ? cfg.autoPrompt === false
                      ? english
                        ? "Off"
                        : "关闭"
                      : english
                        ? "On"
                        : "开启"
                    : key === "custom"
                      ? cfg.custom
                        ? tr("自定义")
                        : tr("自动")
                      : tr(cfg[key])}
                </span>
              </span>
            ),
            key,
            popupClassName: "sub-" + key,
            icon: <Icon />,
            children:
              key === "autoPrompt"
                ? [
                    {
                      key: "configure",
                      label: english ? "Configure fields" : "提示词配置",
                      onClick: () => Configure(true),
                    },
                    {
                      key: "autoPromptSwitch",
                      label: (
                        <span className="row">
                          {english ? "Auto-generate prompts" : "自动生成提示词"}
                          <Switch
                            checked={cfg.autoPrompt !== false}
                            aria-label={
                              english
                                ? "Auto-generate prompts"
                                : "自动生成提示词"
                            }
                          />
                        </span>
                      ),
                      onClick: () => set(key, cfg.autoPrompt === false),
                    },
                  ]
                : key === "custom"
                  ? [
                      {
                        key: "switch",
                        label: (
                          <span>
                            {tr("使用自定义镜号")}　
                            <Switch checked={!!cfg.custom} />
                          </span>
                        ),
                        onClick: () => set(key, !cfg.custom),
                      },
                    ]
                  : arr.map((v) => ({
                      key: key + v,
                      label: (
                        <div className="row">
                          {key === "ratio" && (
                            <b
                              style={{
                                border: "1px solid #bbb",
                                height: Math.min(40, 58 / evalRatio(v)),
                                aspectRatio: aspect(v),
                              }}
                            />
                          )}
                          {tr(v)}
                          {cfg[key] === v && <Check />}
                        </div>
                      ),
                      onClick: () => set(key, v),
                    })),
          })),
        }}
      >
        <B icon={<Menu />}>{tr("分镜设置")}</B>
      </Dropdown>
    </>
  );
}
function CustomColumnHeaders({ cols, patch }) {
  const [source, start] = S(null);
  const [target, hover] = S(null);
  function clear() {
    start(null);
    hover(null);
  }
  const from = cols.indexOf(source);
  const enabled = cols.length > 1;
  return cols.map((name, index) => (
    <th
      key={name}
      draggable={enabled}
      title={
        enabled
          ? english
            ? "Drag to reorder columns"
            : "拖动列标题调整顺序"
          : name
      }
      style={{
        cursor: enabled ? "grab" : undefined,
        userSelect: enabled ? "none" : undefined,
        opacity: source === name ? 0.55 : 1,
        boxShadow:
          target === name && from >= 0 && from !== index
            ? `inset ${from < index ? -3 : 3}px 0 #1677ff`
            : undefined,
      }}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("application/x-loyo-column", name);
        start(name);
      }}
      onDragOver={(e) => {
        if (from < 0) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        hover(name);
      }}
      onDragLeave={() => hover((prev) => (prev === name ? null : prev))}
      onDragEnd={clear}
      onDrop={(e) => {
        if (from < 0) return;
        e.preventDefault();
        clear();
        if (from === index) return;
        const next = [...cols];
        next.splice(from, 1);
        next.splice(index, 0, source);
        patch({ cols: next });
      }}
    >
      {name}
      {enabled && (
        <ArrowLeftRight
          aria-hidden="true"
          size={13}
          style={{
            marginLeft: 6,
            opacity: 0.55,
            verticalAlign: "middle",
            pointerEvents: "none",
          }}
        />
      )}
    </th>
  ));
}

function Sheet({
  ai,
  visible,
  clearSearch,
  widths,
  s,
  p,
  patch,
  open,
  change,
  edit,
  sel,
  L,
  remove,
}) {
  const [previewShot, setPreviewShot] = S(null);
  const [editingImage, setEditingImage] = S(null);
  const imageShot = s.find((x) => x.id === editingImage);
  const scaleOptions = opts(scaleChoices(s));
  let cfg = { ratio: p.ratio, fit: "适应", align: "居左上", ...p.cfg },
    [pos, Pos] = S(-1),
    [flash, Flash] = S([]),
    drag = R(),
    wrap = R(),
    [modal, node] = Modal.useModal();
  function focus(ids) {
    Flash(ids);
    requestAnimationFrame(() =>
      wrap.current
        ?.querySelector("tr.flash")
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
    );
  }
  E(() => {
    if (flash.length) {
      let t = setTimeout(() => Flash([]), 1400);
      return () => clearTimeout(t);
    }
  }, [flash]);
  function insert(i) {
    let a = shot(),
      b = s.slice();
    b.splice(i, 0, a);
    clearSearch();
    change(b);
    L([]);
    focus([a.id]);
  }
  function duplicate(ids) {
    let copies = s
        .filter((x) => ids.includes(x.id))
        .map((x) => ({ ...x, id: uid(), code: "" })),
      b = s.slice();
    b.splice(s.findLastIndex((x) => ids.includes(x.id)) + 1, 0, ...copies);
    change(b);
    L([]);
    focus(copies.map((x) => x.id));
  }
  function move(ids, target) {
    let b = s.filter((x) => !ids.includes(x.id));
    b.splice(target, 0, ...s.filter((x) => ids.includes(x.id)));
    change(b);
    focus(ids);
    L([]);
  }
  function del(ids) {
    modal.confirm({
      title: tr("删除 ") + ids.length + tr(" 个镜头？"),
      content: tr("制作笔记会保留并解除关联。"),
      okText: tr("删除"),
      cancelText: tr("取消"),
      onOk: () => remove(ids),
    });
  }
  function over(e, i) {
    let r = e.currentTarget.getBoundingClientRect();
    return i + (e.clientY > r.top + r.height / 2 ? 1 : 0);
  }
  function ctx(x) {
    let ids = sel.includes(x.id) ? sel : [x.id];
    return {
      items: (ids.length === 1
        ? ["编辑分镜", "复制提示词", "删除", "复制"]
        : ["上移", "下移", "复制", "删除", "取消选择"]
      ).map((label) => ({
        label: tr(label),
        key: label,
        danger: label === "删除",
      })),
      onClick: async ({ key }) => {
        if (key === "编辑分镜") open("shots", x);
        if (key === "复制") duplicate(ids);
        if (key === "删除") del(ids);
        if (key === "取消选择") L([]);
        if (key === "上移" || key === "下移")
          move(
            ids,
            Math.max(
              0,
              s.findIndex((y) => ids.includes(y.id)) +
                (key === "上移" ? -1 : 1),
            ),
          );
        if (key === "复制提示词")
          try {
            await navigator.clipboard.writeText(full(p, x));
            message.success(tr("已复制提示词"));
          } catch {
            message.error(tr("剪贴板不可用，请在提示词栏手动复制"));
          }
      },
    };
  }
  return (
    <div
      ref={wrap}
      className={
        "sheet " +
        (cfg.font === "大" ? "large " : "") +
        (cfg.align === "居中" ? "center" : cfg.align === "居左上" ? "top" : "")
      }
    >
      {node}
      {previewShot && (
        <CardViewer
          card={previewShot}
          shotPreview
          close={() => setPreviewShot(null)}
        />
      )}
      {imageShot && (
        <ShotImage
          editOnly
          key={imageShot.id}
          value={imageShot.img}
          ratio={cfg.ratio || "16:9"}
          photo={photo}
          readImage={readImage}
          english={english}
          onChange={(img) => edit(imageShot, { img })}
          onClose={() => setEditingImage(null)}
        />
      )}
      <table>
        <colgroup>
          {widths.map((width, i) => (
            <col key={i} style={width ? { width } : undefined} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th colSpan={2} />

            {[
              tr("镜号"),
              tr("画面"),
              tr("景别"),
              tr("时长 (秒)"),
              tr("画面内容"),
              tr("提示词"),
            ].map((x, i) => (
              <th key={i}>{x}</th>
            ))}
            <CustomColumnHeaders cols={p.cols} patch={patch} />
          </tr>
        </thead>
        <tbody>
          {visible.map((x) => {
            const i = shotIndex(p, x);
            return (
              <Dropdown
                key={x.id}
                trigger={["contextMenu"]}
                menu={ctx(x)}
                onOpenChange={(v) => {
                  if (v && !sel.includes(x.id)) L([x.id]);
                }}
              >
                <tr
                  onDoubleClick={(e) => {
                    if (
                      !e.target.closest(
                        "button,.ant-checkbox-wrapper,.ant-select",
                      )
                    )
                      open("shots", x);
                  }}
                  className={[
                    sel.includes(x.id) ? "selected" : "",
                    pos === i
                      ? "before"
                      : pos === s.length && i === s.length - 1
                        ? "after"
                        : "",
                    flash.includes(x.id) ? "flash" : "",
                  ].join(" ")}
                  onDragOver={(e) => {
                    if (drag.current) {
                      e.preventDefault();
                      Pos(over(e, i));
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (drag.current) {
                      move(
                        drag.current,
                        s
                          .slice(0, over(e, i))
                          .filter((y) => !drag.current.includes(y.id)).length,
                      );
                      Pos(-1);
                      drag.current = null;
                    }
                  }}
                >
                  <td>
                    <div className="rowOps">
                      {btn(tr("编辑分镜"), Pencil, () => open("shots", x))}
                      <button
                        className="handle"
                        title={tr("拖动排序")}
                        draggable
                        onDragStart={(e) => {
                          drag.current = sel.includes(x.id) ? sel : [x.id];
                          e.dataTransfer.setData("text/plain", x.id);
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setDragImage(
                            e.currentTarget.closest("tr"),
                            40,
                            36,
                          );
                        }}
                        onDragEnd={() => {
                          Pos(-1);
                          drag.current = null;
                        }}
                      >
                        <Menu />
                      </button>
                      {btn(tr("删除分镜"), Trash2, () => del([x.id]))}
                    </div>
                  </td>
                  <td className="pick">
                    {sel.length < 2 &&
                      [0, 1].map((j) => (
                        <button
                          key={j}
                          className={"adder a" + j}
                          title={j ? tr("向下插入") : tr("向上插入")}
                          onClick={() => insert(i + j)}
                        >
                          <Plus />
                        </button>
                      ))}
                    <C
                      checked={sel.includes(x.id)}
                      onChange={(e) =>
                        L(
                          e.target.checked
                            ? [...sel, x.id]
                            : sel.filter((y) => y !== x.id),
                        )
                      }
                    />
                  </td>
                  <td>
                    {cfg.custom ? (
                      <I
                        variant="borderless"
                        style={{ width: 80 }}
                        placeholder={num(i)}
                        value={x.code || ""}
                        onChange={(e) => edit(x, { code: e.target.value })}
                      />
                    ) : (
                      num(i)
                    )}
                  </td>
                  <td>
                    <div className="cellpic">
                      <Pic v={x.img} ratio={cfg.ratio} fit={cfg.fit} />
                      <GenerateButton shot={x} ai={ai} />
                      {has(x.img) && <CopyFrame value={x.img} />}
                      {has(x.img) && (
                        <button
                          className="editFrame"
                          title={
                            english ? "Edit reference image" : "编辑参考图"
                          }
                          onClick={() => setEditingImage(x.id)}
                        >
                          <Pencil />
                        </button>
                      )}
                      {has(x.img) && (
                        <FrameZoom
                          onPreview={() => setPreviewShot(x)}
                          onEdit={() => open("shots", x)}
                        />
                      )}
                      <button
                        type="button"
                        className={has(x.img) ? "replaceFrame" : "centerFrame"}
                        title={tr("添加或替换画面")}
                        onClick={() => upload((img) => edit(x, { img }))}
                      >
                        {has(x.img) ? <ImagePlus /> : <Plus />}
                      </button>
                    </div>
                  </td>
                  <td>
                    <Select
                      variant="borderless"
                      value={x.scale}
                      options={scaleOptions}
                      onChange={(scale) => edit(x, { scale })}
                    />
                  </td>
                  <td>
                    <InputNumber
                      min={1}
                      precision={0}
                      max={3600}
                      variant="borderless"
                      value={x.sec}
                      onChange={(sec) => edit(x, { sec: sec || 1 })}
                    />
                  </td>
                  <td className="words">
                    <Scene compact p={p} x={x} update={(v) => edit(x, v)} />
                  </td>
                  <td className="words">
                    <Prompt compact p={p} x={x} update={(v) => edit(x, v)} />
                  </td>
                  {[...p.cols.map((z) => "c_" + z)].map((f) => (
                    <td className="words" key={f}>
                      <I.TextArea
                        variant="borderless"
                        placeholder={tr("输入内容")}
                        autoSize
                        value={x[f] || ""}
                        onChange={(e) => edit(x, { [f]: e.target.value })}
                      />
                    </td>
                  ))}
                </tr>
              </Dropdown>
            );
          })}
        </tbody>
      </table>
      {!!sel.length && (
        <div className="batch row">
          {english ? sel.length + " selected" : "已选 " + sel.length + " 项"}
          {sel.length === 1 && (
            <>
              <B
                icon={<ArrowUp />}
                onClick={() => insert(s.findIndex((x) => x.id === sel[0]))}
              >
                {tr("向上插入")}
              </B>
              <B
                icon={<ArrowDown />}
                onClick={() => insert(s.findIndex((x) => x.id === sel[0]) + 1)}
              >
                {tr("向下插入")}
              </B>
            </>
          )}
          <Select
            placeholder={tr("移动至")}
            style={{ width: 120 }}
            value={null}
            options={s.slice(0, s.length - sel.length + 1).map((x, i) => ({
              label: tr("第 ") + (i + 1) + tr(" 位"),
              value: i,
            }))}
            onChange={(i) => move(sel, i)}
          />
          {sel.length === 1 && (
            <B
              icon={<Pencil />}
              onClick={() =>
                open(
                  "shots",
                  s.find((y) => y.id === sel[0]),
                )
              }
            >
              {tr("编辑")}
            </B>
          )}{" "}
          <B onClick={() => duplicate(sel)}>{tr("复制")}</B>
          <B danger onClick={() => del(sel)}>
            {tr("删除")}
          </B>
          <B onClick={() => L([])}>{tr("取消选择")}</B>
        </div>
      )}
    </div>
  );
}
function Trapezoid() {
  return (
    <svg width="17" height="17" viewBox="0 0 20 20">
      <path d="M5 4 H15 L19 16 H1 Z" stroke="currentColor" fill="none" />
    </svg>
  );
}
const shapes = ["方形", "圆形", "菱形", "梯形"],
  shapeIcons = [Square, Circle, Diamond, Trapezoid],
  emptyLinks = [];

const photoCardWidth = 232;

function boardSize(image) {
  return boardPixels(
    image.naturalWidth,
    image.naturalHeight,
    photoCardWidth,
    maxCanvasZoom,
    window.devicePixelRatio,
  );
}

async function boardPicture(input) {
  const file =
    typeof input === "string" ? await (await fetch(input)).blob() : input;
  const url = URL.createObjectURL(file);
  try {
    const image = await photo(url);
    const result = await compactBoardImage(file, image, boardSize(image));
    return {
      img: await readImage(result),
      ratio: image.naturalWidth + ":" + image.naturalHeight,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function cardPng(value) {
  const source = await photo(value);
  const pixels = typeof value === "number" ? null : boardSize(source);
  const canvas =
    typeof value === "number"
      ? source
      : drawBoardImage(
          source,
          pixels || {
            width: source.naturalWidth,
            height: source.naturalHeight,
          },
        );
  try {
    return await encodeBoardImage(canvas, "image/png");
  } finally {
    canvas.width = canvas.height = 0;
  }
}

async function copyCardImage(value, canDownload = true) {
  if (!navigator.clipboard?.write || !window.ClipboardItem) {
    message.warning(
      !canDownload
        ? english
          ? "Image copying is unavailable in this browser."
          : "当前浏览器不支持复制图片。"
        : english
          ? "Image copying is unavailable. Double-click the image to download it."
          : "当前浏览器不支持复制图片，请双击图片下载。",
    );
    return;
  }
  try {
    // Start the clipboard write during the click, before image decoding completes.
    const png = cardPng(value);
    png.catch(() => {});
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
    message.success(english ? "Image copied" : "图片已复制");
  } catch {
    message.error(
      !canDownload
        ? english
          ? "Could not copy. Check clipboard access."
          : "复制失败，请检查剪贴板权限。"
        : english
          ? "Could not copy. Check clipboard access or double-click to download."
          : "复制失败，请检查剪贴板权限或双击图片下载。",
    );
  }
}

function FrameZoom({ onPreview, onEdit }) {
  const pending = R(null);
  E(() => () => clearTimeout(pending.current), []);
  const label = english ? "View full image" : "查看大图";
  return (
    <button
      type="button"
      className="centerFrame zoomFrame"
      aria-label={label}
      title={label}
      onClick={(e) => {
        clearTimeout(pending.current);
        // Let a double-click on the central control open the shot editor too.
        if (e.detail === 0) onPreview();
        else if (e.detail === 1) pending.current = setTimeout(onPreview, 320);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        clearTimeout(pending.current);
        onEdit();
      }}
    >
      <ZoomIn />
    </button>
  );
}
function limitView([x, y, zoom], size, rect) {
  if (Math.abs(zoom - 1) < 1e-8) return [0, 0, 1];
  const fit = Math.min(rect.width / size.width, rect.height / size.height);
  function clamp(offset, extent) {
    const bound = Math.max(0, extent / 2);
    return Math.max(-bound, Math.min(bound, offset));
  }
  return [
    clamp(x, size.width * fit * zoom - rect.width),
    clamp(y, size.height * fit * zoom - rect.height),
    zoom,
  ];
}
function CardViewer({ card, close, shotPreview = false }) {
  const [url, Url] = S(""),
    [size, Size] = S(null),
    [camera, move] = S([0, 0, 1]);
  const stage = R(null),
    drag = R(null);
  const [x, y, zoom] = camera;
  const copyLabel = english ? "Copy image" : "复制图片";
  const closeLabel = english ? "Close" : "关闭";
  const fitLabel = tr("适应窗口");
  const actualLabel = tr("原始尺寸");
  const fit = () => move([0, 0, 1]);
  E(() => {
    const el = stage.current;
    if (!el || !size) return;
    function wheel(e) {
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const delta =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1);
      const factor = Math.exp(Math.max(-0.45, Math.min(0.45, -delta * 0.0025)));
      move((prev) =>
        limitView(
          zoomCamera(
            prev,
            factor,
            e.clientX - rect.left - rect.width / 2,
            e.clientY - rect.top - rect.height / 2,
          ),
          size,
          rect,
        ),
      );
    }
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("resize", fit);
    return () => {
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", fit);
    };
  }, [size]);
  E(() => {
    let live = true;
    if (typeof card.img === "number")
      photo(card.img)
        .then((c) => {
          if (live) Url(c.toDataURL());
        })
        .catch(() => message.error(tr("图片读取失败")));
    else Url(card.img);
    return () => {
      live = false;
    };
  }, [card.img]);
  async function saveImage() {
    try {
      const blob = await (await fetch(url, { credentials: "omit" })).blob();
      if (!blob.type.startsWith("image/")) throw Error();
      const ext = blob.type.split("/")[1].split("+")[0].replace("jpeg", "jpg");
      download(
        blob,
        (shotPreview
          ? english
            ? "Shot-"
            : "乐悦分镜-分镜-"
          : tr("乐悦分镜-画板-")) +
          card.id +
          "." +
          ext,
      );
    } catch {
      message.error(tr("无法下载图片，请检查图片来源"));
    }
  }
  function actualSize() {
    if (!size) return;
    const rect = stage.current.getBoundingClientRect();
    const scale = Math.max(size.width / rect.width, size.height / rect.height);
    move([0, 0, scale]);
  }
  function pointerDown(e) {
    if (e.button !== 0 || !size) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: x, oy: y, moved: false };
  }
  function pointerMove(e) {
    const start = drag.current;
    if (!start || !size) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 4) return;
    start.moved = true;
    move(
      limitView(
        [start.ox + dx, start.oy + dy, zoom],
        size,
        stage.current.getBoundingClientRect(),
      ),
    );
  }
  return (
    <Modal
      open
      centered
      className="imageViewer"
      width="96vw"
      styles={{
        container: { padding: 0, background: "transparent", boxShadow: "none" },
        mask: { background: "rgba(12,14,18,.82)" },
      }}
      title={<span className="viewerTitle">{tr("图片预览  ")}</span>}
      closable={false}
      onCancel={close}
      footer={null}
    >
      <div
        className="photoStage"
        ref={stage}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {url && (
          <img
            alt={card.text || (shotPreview ? tr("画面") : tr("画板图片"))}
            src={url}
            draggable={false}
            style={{
              "--frame-ratio": size ? size.width / size.height : 1,
              transform: `translate(${x}px, ${y}px) scale(${zoom})`,
              cursor: zoom > 1 ? "grab" : zoom === 1 ? "zoom-in" : "zoom-out",
            }}
            onLoad={(e) =>
              Size({
                width: e.target.naturalWidth,
                height: e.target.naturalHeight,
              })
            }
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={(e) => {
              if (drag.current && !drag.current.moved) {
                if (zoom === 1) actualSize();
                else fit();
              }
              drag.current = null;
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          />
        )}
      </div>
      <div className="frameViewerActions">
        <button
          type="button"
          title={zoom === 1 ? actualLabel : fitLabel}
          aria-label={zoom === 1 ? actualLabel : fitLabel}
          disabled={!size}
          onClick={zoom === 1 ? actualSize : fit}
        >
          <Maximize2 />
        </button>
        <button
          type="button"
          title={copyLabel}
          aria-label={copyLabel}
          disabled={!size}
          onClick={() => copyCardImage(card.img, false)}
        >
          <Copy />
        </button>
        <button
          type="button"
          title={tr("下载大图")}
          aria-label={tr("下载大图")}
          disabled={!size}
          onClick={saveImage}
        >
          <Download />
        </button>
        <button
          type="button"
          title={closeLabel}
          aria-label={closeLabel}
          onClick={close}
        >
          <X />
        </button>
      </div>
    </Modal>
  );
}
const macCanvas = /mac/i.test(navigator.platform);
const zoomModifier = macCanvas ? "⌘" : "Ctrl + ";
function bindCanvasGestures(el, cam) {
  let lastPan = -Infinity,
    gesture = null,
    pointer = null;
  const track = (e) => {
    pointer = [e.clientX, e.clientY];
  };
  const anchor = (e) =>
    e.clientX || e.clientY
      ? [e.clientX, e.clientY]
      : pointer || [innerWidth / 2, innerHeight / 2];
  function wheel(e) {
    e.preventDefault();
    if (gesture) return;
    const { deltaX: x, deltaY: y, deltaMode: mode, timeStamp: now } = e;
    if (!x && !y) return;
    const factor = wheelZoom(e, macCanvas, now - lastPan < 200);
    if (factor !== undefined) {
      cam((prev) => zoomCamera(prev, factor, e.clientX, e.clientY));
    } else {
      const unit = mode === 1 ? 32 : mode === 2 ? innerHeight : 1;
      lastPan = now;
      cam(([dx, dy, z]) => [dx - x * unit, dy - y * unit, z]);
    }
  }
  // WebKit reports an absolute scale relative to gesturestart.
  function start(e) {
    e.preventDefault();
    gesture = { scale: e.scale || 1, origin: anchor(e) };
  }
  function change(e) {
    e.preventDefault();
    if (!gesture || !Number.isFinite(e.scale) || e.scale <= 0) return;
    const { origin, scale } = gesture,
      factor = e.scale / scale;
    gesture.scale = e.scale;
    cam((prev) => zoomCamera(prev, factor, ...origin));
  }
  function end(e) {
    if (e.cancelable) e.preventDefault();
    gesture = null;
  }
  const events = {
    wheel,
    gesturestart: start,
    gesturechange: change,
    gestureend: end,
    gesturecancel: end,
    pointermove: track,
  };
  for (const [name, fn] of Object.entries(events))
    el.addEventListener(name, fn, { passive: name === "pointermove" });
  window.addEventListener("blur", end);
  return () => {
    for (const [name, fn] of Object.entries(events))
      el.removeEventListener(name, fn);
    window.removeEventListener("blur", end);
  };
}

function guideCamera() {
  const scale = Math.min(
    1.22,
    (innerWidth - 40) / 966,
    Math.max(0.35, (innerHeight - 180) / 490),
  );
  return [
    (innerWidth - 966 * scale) / 2,
    Math.max(86, (innerHeight - 490 * scale) / 2),
    scale,
  ];
}

function Canvas({
  q,
  setQuery,
  open,
  p,
  patch,
  newShot,
  newAsset,
  blocked,
  travel,
  timeline,
  MenuOpen,
}) {
  const [viewer, Viewer] = S(null);
  const [shapesOpen, ShapesOpen] = S(false),
    [hover, Hover] = S(null),
    editGroup = R(null);
  E(() => {
    const dismiss = (e) => {
      if (!e.target.closest(".ant-dropdown,.focus,.shapePicker")) {
        ShapesOpen(false);
        MenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", dismiss, true);
    return () => document.removeEventListener("pointerdown", dismiss, true);
  }, []);

  let items = p.items,
    links = p.links || emptyLinks,
    [space, Space] = S(false),
    [port, Port] = S(null),
    [mode, M] = S(0),
    [ids, U] = S([]),
    [typing, T] = S(null),
    [shape, Shape] = S(0),
    [from, From] = S(null),
    [camera, cam] = S(p.camera || [0, 0, 1]),
    [dx, dy, z] = camera,
    [box, Box] = S(null),
    [cursor, Cursor] = S(),
    [dims, Dim] = S({}),
    ref = R(),
    stage = R(),
    op = R(),
    x = items.find((y) => ids.includes(y.id)),
    source = items.find((y) => y.id === from);
  const [hit, setHit] = S(0);
  const hits = q.trim()
    ? items.filter(
        (card) =>
          !card.points &&
          matches(q, [
            card.text,
            ...(card.targets || []).map(({ kind, id }) => {
              if (kind !== "shots" && kind !== "assets") return "";
              const entry = p[kind].find((item) => item.id === id);
              return entry
                ? kind === "assets"
                  ? entry.name
                  : tr("镜头 ") +
                    number(p, entry, shotIndex(p, entry)) +
                    " " +
                    entry.text
                : "";
            }),
          ]),
      )
    : [];
  const activeHit = hits[hit] || hits[0];
  E(() => {
    if (!activeHit || !ref.current) return;
    const [w, h] = dims[activeHit.id] || [232, 100];
    const view = ref.current.getBoundingClientRect();
    cam(([, , scale]) => [
      view.width / 2 - (activeHit.x + w / 2) * scale,
      view.height / 2 -
        (activeHit.y + Math.min(h / 2, view.height / (3 * scale))) * scale,
      scale,
    ]);
  }, [q, activeHit?.id]);
  let reset = (m = 0) => {
      M(m);
      U([]);
      T(null);
      From(null);
      Hover(null);
      Port(null);
      ShapesOpen(false);
      Box(null);
      Cursor(null);
      op.current = null;
    },
    change = (v, record = true) => {
      patch(
        {
          items: items.map((a) => (ids.includes(a.id) ? { ...a, ...v } : a)),
        },
        record ? null : editGroup.current,
      );
    },
    del = () => {
      patch({
        items: items.filter((a) => !ids.includes(a.id)),
        links: links.filter(([a, b]) => !ids.includes(a) && !ids.includes(b)),
      });
      reset();
    },
    point = (e) => [(e.clientX - dx) / z, (e.clientY - dy) / z],
    zoom = (k, cx = innerWidth / 2, cy = innerHeight / 2) => {
      cam((prev) => zoomCamera(prev, k, cx, cy));
    };
  function add(v = {}) {
    let id = uid(),
      a = {
        id,
        x: (innerWidth / 2 - dx) / z - 116 + (items.length % 5) * 12,
        y: (innerHeight * 0.42 - dy) / z - 40 + (items.length % 5) * 12,
        text: "",
        shape,
        color: "#fff0a7",
        ...v,
      };
    patch({ items: [...items, a] });
    reset();
    U([id]);
    if (!has(a.img)) T(id);
  }
  const liveBoard = R(),
    pasteQueue = R(Promise.resolve());
  liveBoard.current = { items, patch, reset, add };
  function uploadBoardPicture() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      pasteQueue.current = pasteQueue.current
        .then(async () => {
          const picture = await boardPicture(file);
          if (ref.current) liveBoard.current.add(picture);
        })
        .catch(() => message.error(tr("图片读取失败")));
    };
    input.click();
  }
  E(() => {
    function paste(e) {
      if (blocked || viewer || !ref.current || e.defaultPrevented) return;
      let el = e.target,
        editing = el.closest(".card textarea");
      if (
        !editing &&
        el.closest(
          "input,textarea,[contenteditable=true],.ant-modal,.ant-drawer,.ant-popover,.ant-dropdown",
        )
      )
        return;
      const clip = e.clipboardData;
      if (!clip) return;
      const files = clipboardImages(clip);
      let plain = clip.getData("text/plain"),
        html = clip.getData("text/html"),
        uris = [];
      if (!files.length && html) {
        let tpl = document.createElement("template");
        tpl.innerHTML = html;
        let root = tpl.content;
        root
          .querySelectorAll("script,style,template,noscript")
          .forEach((el) => el.remove());
        root.querySelectorAll("br").forEach((b) => b.replaceWith("\n"));
        root
          .querySelectorAll("p,div,li,h1,h2,h3,h4,tr")
          .forEach((x) => x.append("\n"));
        let body = root.textContent.trim();
        if (!body)
          uris = [...root.querySelectorAll("img")]
            .map((a) => a.getAttribute("src"))
            .filter((x) => /^data:image\//i.test(x));
        if (!plain) plain = body;
      }
      const pictures = files.length || uris.length;
      if (!pictures && !plain) return;
      e.preventDefault();
      plain = plain.replace(/\r\n?/g, "\n");
      if (!pictures && editing) {
        let start = editing.selectionStart,
          end = editing.selectionEnd;
        editGroup.current = uid();
        change(
          {
            text:
              editing.value.slice(0, start) + plain + editing.value.slice(end),
          },
          false,
        );
        editGroup.current = uid();
        requestAnimationFrame(() =>
          editing.setSelectionRange(start + plain.length, start + plain.length),
        );
        return;
      }
      let cx = (innerWidth / 2 - dx) / z,
        cy = (innerHeight * 0.44 - dy) / z;
      function mount(data) {
        if (!ref.current) return;
        const b = liveBoard.current;
        let cols = Math.min(3, data.length);
        const cards = data.map((v, i) => {
          let x = cx - 116 + ((i % cols) - (cols - 1) / 2) * 252,
            y = cy - 116 + Math.floor(i / cols) * 268;
          while (
            b.items.some(
              (a) => Math.abs(a.x - x) < 20 && Math.abs(a.y - y) < 20,
            )
          ) {
            x += 28;
            y += 28;
          }
          return {
            id: uid(),
            x,
            y,
            text: "",
            color: "#fff0a7",
            shape: 0,
            ...v,
          };
        });
        b.patch({ items: [...b.items, ...cards] });
        b.reset();
        U(cards.map((y) => y.id));
      }
      if (!pictures) {
        mount([{ text: plain }]);
        return;
      }
      pasteQueue.current = pasteQueue.current
        .then(async () => {
          const ready = [];
          for (const source of [...files, ...uris])
            ready.push(await boardPicture(source));
          mount(ready);
        })
        .catch(() =>
          message.error(tr("无法读取剪贴板图片，请复制图片本身或使用图片上传")),
        );
    }
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  });

  function switchShape(j) {
    Shape(j);
    if (x && !has(x.img)) change({ shape: j });
    else add({ shape: j });
  }
  E(() => {
    function keyboardZoom(e) {
      const factor = zoomKey(e, macCanvas);
      if (
        !factor ||
        blocked ||
        viewer ||
        document.querySelector('.ant-modal-wrap:not([style*="display: none"])')
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      zoom(factor);
    }
    window.addEventListener("keydown", keyboardZoom, true);
    return () => window.removeEventListener("keydown", keyboardZoom, true);
  }, [blocked, viewer]);
  E(() => bindCanvasGestures(ref.current, cam), []);
  E(() => {
    if (camera.every((v, i) => v === (p.camera || [0, 0, 1])[i])) return;
    let t = setTimeout(() => patch({ camera }), 180);
    return () => clearTimeout(t);
  }, [camera]);

  React.useLayoutEffect(() => {
    let observer = new ResizeObserver((records) =>
      Dim((old) => {
        let d = { ...old };
        for (let r of records)
          d[r.target.dataset.id] = [
            r.target.offsetWidth,
            r.target.offsetHeight,
          ];
        return d;
      }),
    );
    for (let el of stage.current.querySelectorAll("[data-id]"))
      observer.observe(el);
    return () => observer.disconnect();
  }, [items.length, typing]);
  E(() => {
    function key(e) {
      if (
        blocked ||
        viewer ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('.ant-modal-wrap:not([style*="display: none"])')
      )
        return;
      let k = e.key.toLowerCase();
      if (k === "escape") {
        if (typing) {
          T(null);
          ref.current.focus({ preventScroll: true });
          return;
        }
        reset();
        return;
      }

      if (
        e.isComposing ||
        e.target.closest("input,textarea,[contenteditable=true]")
      )
        return;
      if (["delete", "backspace"].includes(k)) {
        if (!typing && ids.length) {
          e.preventDefault();
          if (!e.repeat) del();
        }
        return;
      }
      if (k === "l" && !e.repeat) {
        e.preventDefault();
        reset(mode === 2 ? 0 : 2);
        return;
      }
      if (k === " ") {
        e.preventDefault();
        Space(true);
        return;
      }
      if ("qwer".split("").includes(k)) {
        e.preventDefault();
        if (!e.repeat) {
          let j = "qwer".indexOf(k);
          Shape(j);
          add({ shape: j });
        }
        return;
      }
      if (["v", "h", "p", "s"].includes(k)) {
        e.preventDefault();
        if (k === "v") reset();
        if (k === "h") reset(1);
        if (k === "s" && !e.repeat) add();

        if (k === "p") uploadBoardPicture();
      }
    }
    window.addEventListener("keydown", key);
    let release = (e) => {
      if (e.type === "blur" || e.code === "Space") Space(false);
    };
    window.addEventListener("keyup", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", release);
    };
  });
  function connect(a) {
    if (!source) {
      From(a.id);
      U([a.id]);
      return;
    }
    if (source === a) {
      From(null);
      U([]);
      return;
    }

    let exists = links.find((l) => l.includes(from) && l.includes(a.id));
    patch({
      links: exists
        ? links.filter((l) => l !== exists)
        : [...links, [from, a.id]],
    });
  }
  function down(e, a) {
    if (e.button === 0 && e.target.closest("textarea") && mode === 0) return;
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    ref.current.focus({ preventScroll: true });
    T(null);
    let pt = point(e);
    if (space || e.button === 2 || mode === 1) {
      op.current = { pan: [e.clientX - dx, e.clientY - dy] };
    } else if (mode === 2) {
      if (a) connect(a);
      else {
        From(null);
        U([]);
      }
      return;
    } else if (a) {
      let group = e.shiftKey
        ? ids.includes(a.id)
          ? ids.filter((i) => i !== a.id)
          : [...ids, a.id]
        : ids.includes(a.id)
          ? ids
          : [a.id];
      U(group);
      op.current = {
        pt,
        a,
        group,
        items,
        shift: e.shiftKey,
        caption: !!e.target.closest(".copy"),
      };
    } else {
      op.current = { pt, range: true };
      U([]);
    }
    ref.current.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (from)
      Hover(
        document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-id]")
          ?.dataset.id || null,
      );
    let o = op.current,
      pt = point(e);
    if (o?.wire) {
      Cursor(pt);
      return;
    }
    if (!o) {
      if (source) Cursor(pt);
      return;
    }
    if (o.pan) {
      cam([e.clientX - o.pan[0], e.clientY - o.pan[1], z]);
      return;
    }
    let [u, v] = pt,
      [l, t] = o.pt;
    if (!o.moved && Math.hypot(u - l, v - t) * z < 4) return;
    if (!o.moved && !o.range) o.groupKey = uid();
    o.moved = true;
    if (o.corner) {
      const { corner, card, el, w, h } = o,
        left = corner.endsWith("w"),
        top = corner.startsWith("n");
      const width = Math.max(
          80,
          (card.size || 12) * 2.3,
          w + (u - l) * (left ? -1 : 1),
        ),
        height = Math.max(40, h + (v - t) * (top ? -1 : 1));
      const next = {
        ...card,
        width,
        height,
        x: left ? card.x + w - width : card.x,
      };
      if (top) {
        const prev = el.style.cssText;
        el.style.width = width + "px";
        el.style.minHeight = height + "px";
        next.y = card.y + h - el.offsetHeight;
        el.style.cssText = prev;
      }
      patch(
        { items: items.map((item) => (item.id === card.id ? next : item)) },
        o.groupKey,
      );
      return;
    }
    if (o.range) {
      let left = Math.min(l, u),
        top = Math.min(t, v),
        right = Math.max(l, u),
        bottom = Math.max(t, v);
      Box({ left, top, width: right - left, height: bottom - top });
      U(
        items
          .filter((a) => {
            let [w, h] = dims[a.id] || [230, 90];
            return (
              !a.points &&
              a.x + w >= left &&
              a.x <= right &&
              a.y + h >= top &&
              a.y <= bottom
            );
          })
          .map((a) => a.id),
      );
    } else
      patch(
        {
          items: o.items.map((a) =>
            o.group.includes(a.id)
              ? { ...a, x: a.x + u - l, y: a.y + v - t }
              : a,
          ),
        },
        o.groupKey,
      );
  }
  function up(e) {
    let o = op.current;
    if (o?.wire) {
      let target = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest("[data-id]")?.dataset.id,
        [u, v] = point(e),
        a = o.wire;
      op.current = null;
      From(null);
      Hover(null);
      Cursor(null);
      Port(null);
      if (target === a.id || Math.hypot(u - o.pt[0], v - o.pt[1]) < 4) return;
      if (
        target &&
        links.some(
          (l) =>
            (l[0] === a.id && l[1] === target) ||
            (l[1] === a.id && l[0] === target),
        )
      )
        return;

      let y = items.find((t) => t.id === target),
        side = y ? nearest(y, ...anchors(a)[o.side]) : [2, 3, 0, 1][o.side],
        fresh = !y;
      if (fresh)
        y = {
          id: uid(),
          x: u - 116,
          y: v - 55,
          text: "",
          shape,
          color: "#fff0a7",
        };
      patch({
        items: fresh ? [...items, y] : items,
        links: [...links, [a.id, y.id, o.side, side]],
      });
      U([y.id]);
      if (fresh) T(y.id);
      return;
    }
    if (o?.a && !o.moved && !o.shift) {
      U([o.a.id]);
      let board = ref.current;
      if (
        board.lastId === o.a.id &&
        e.timeStamp - board.lastTap < 450 &&
        board.lastCaption === o.caption
      ) {
        board.lastId = null;
        if (has(o.a.img) && !o.caption) Viewer(o.a);
        else T(o.a.id);
      } else {
        board.lastTap = e.timeStamp;
        board.lastId = o.a.id;
        board.lastCaption = o.caption;
      }
    } else if (ref.current) {
      ref.current.lastId = null;
    }
    op.current = null;
    Box(null);
  }
  function anchors(a) {
    let [w, h] = dims[a.id] || [232, 100];
    let inset = a.shape === 3 && !has(a.img) ? w * 0.085 : 0;
    return [
      [a.x + w / 2, a.y],
      [a.x + w - inset, a.y + h / 2],
      [a.x + w / 2, a.y + h],
      [a.x + inset, a.y + h / 2],
    ];
  }
  function nearest(a, x, y) {
    let ds = anchors(a).map(([u, v]) => Math.hypot(u - x, v - y));
    return ds.indexOf(Math.min(...ds));
  }
  function curve(a, b, i, j) {
    let center = (y) => {
        let [w, h] = dims[y.id] || [232, 100];
        return [y.x + w / 2, y.y + h / 2];
      },
      [l, t] = anchors(a)[i] || center(a),
      [r, h] = Array.isArray(b) ? b : anchors(b)[j] || center(b),
      mid = (l + r) / 2,
      k = (t + h) / 2;
    if (i != null) {
      let d = Math.min(180, Math.hypot(l - r, t - h) * 0.42),
        dirs = [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ],
        u = dirs[i],
        v = dirs[j] || [0, 0];
      return (
        "M" +
        [l, t] +
        " C" +
        [l + u[0] * d, t + u[1] * d, r + v[0] * d, h + v[1] * d, r, h]
      );
    }
    return Math.abs(l - r) > Math.abs(h - t)
      ? "M" +
          l +
          " " +
          t +
          " C" +
          mid +
          " " +
          t +
          " " +
          mid +
          " " +
          h +
          " " +
          r +
          " " +
          h
      : "M" +
          l +
          " " +
          t +
          " C" +
          l +
          " " +
          k +
          " " +
          r +
          " " +
          k +
          " " +
          r +
          " " +
          h;
  }
  let stop = (e) => e.stopPropagation(),
    colors = ["#fff0a7", "#ffd4c5", "#d5ecff", "#d4f4df", "#e7ddff", "#ffffff"],
    Icon = shapeIcons[shape];
  return (
    <>
      <ModeSearch
        tab={0}
        q={q}
        change={(v) => {
          setHit(0);
          setQuery(v);
        }}
        count={hits.length}
        current={Math.max(0, hits.indexOf(activeHit))}
        step={(delta) => {
          if (hits.length)
            setHit(
              (hits.indexOf(activeHit) + delta + hits.length) % hits.length,
            );
        }}
      />
      {viewer && <CardViewer card={viewer} close={() => Viewer(null)} />}
      <div
        tabIndex={-1}
        className="canvas"
        ref={ref}
        style={{
          backgroundPosition: dx + "px " + dy + "px",
          backgroundSize: 24 * z + "px " + 24 * z + "px",
          cursor: space ? "grab" : ["default", "grab", "crosshair"][mode],
        }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => down(e)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          op.current = null;
          From(null);
          Cursor(null);
          Port(null);
          Box(null);
        }}
      >
        <div className="tools row" onPointerDown={stop}>
          {[MousePointer2, Hand].map((Ic, i) => (
            <B
              key={i}
              title={[tr("选择 V"), tr("平移 H")][i]}
              type={mode === i ? "primary" : "text"}
              icon={<Ic />}
              onClick={() => reset(i)}
            />
          ))}
          <i />

          <Dropdown
            open={shapesOpen}
            onOpenChange={ShapesOpen}
            trigger={["click"]}
            menu={{
              items: shapes.map((label, i) => ({
                key: String(i),
                label: tr(label) + "　" + "QWER"[i],
                icon: React.createElement(shapeIcons[i]),
              })),
              selectedKeys: [String(shape)],
              onClick: ({ key }) => {
                ShapesOpen(false);
                Shape(+key);
                add({ shape: +key });
              },
            }}
          >
            <B
              className="shapePicker"
              type="text"
              aria-label={tr("便签")}
              title={tr("便签 Q / W / E / R")}
            >
              <Icon />
              <ChevronDown />
            </B>
          </Dropdown>
          {btn(tr("图片 P"), ImagePlus, uploadBoardPicture)}
          <B
            type={mode === 2 ? "primary" : "text"}
            title={tr("链接 L")}
            aria-label={tr("链接")}
            icon={<Waypoints />}
            onClick={() => reset(mode === 2 ? 0 : 2)}
          />
          <i />
          <B
            type="text"
            icon={<Undo2 />}
            title={tr("撤销 ⌘/Ctrl Z")}
            aria-label={tr("撤销")}
            disabled={!timeline.past.length}
            onClick={() => travel(false)}
          />
          <B
            type="text"
            icon={<Redo2 />}
            title={tr("重做 ⌘/Ctrl Shift Z")}
            aria-label={tr("重做")}
            disabled={!timeline.future.length}
            onClick={() => travel(true)}
          />
          <B
            type="text"
            icon={<Download />}
            title={tr("导出完整画布 JPG")}
            aria-label={tr("导出画布")}
            onClick={() => {
              T(null);
              requestAnimationFrame(() =>
                exportBoard(p, stage.current).catch(() =>
                  message.error(tr("导出失败，请检查图片或画布尺寸")),
                ),
              );
            }}
          ></B>
        </div>
        <div
          ref={stage}
          style={{
            transform: "translate(" + dx + "px," + dy + "px) scale(" + z + ")",
            transformOrigin: "0 0",
          }}
        >
          <svg
            width="1"
            height="1"
            style={{ overflow: "visible", position: "absolute" }}
          >
            {items
              .filter((a) => a.points)
              .map((a) => (
                <polyline
                  key={a.id}
                  points={a.points.join(" ")}
                  fill="none"
                  stroke="#32353a"
                  strokeWidth={3}
                />
              ))}
            {links.map(([a, b, u, v], i) => {
              let start = items.find((q) => q.id === a),
                end = items.find((q) => q.id === b);
              return (
                start &&
                end && (
                  <path
                    className="wire"
                    onPointerDown={(e) => {
                      if (e.button === 0 && !space) e.stopPropagation();
                    }}
                    key={a + b}
                    d={curve(start, end, u, v)}
                    onDoubleClick={() => {
                      patch({ links: links.filter((_, j) => j !== i) });
                    }}
                  >
                    <title>{tr("双击删除连线")}</title>
                  </path>
                )
              );
            })}
            {source && cursor && (
              <path className="wire guide" d={curve(source, cursor, port)} />
            )}
          </svg>
          {items
            .filter((a) => !a.points)
            .map((a) => {
              let image = has(a.img),
                active = ids.includes(a.id),
                writing = typing === a.id,
                style = {
                  color: a.ink || "#22262d",
                  fontWeight: a.bold ? 700 : 400,
                  fontSize: a.size || 12,
                  fontStyle: a.italic ? "italic" : "normal",
                  textDecoration: a.underline ? "underline" : "none",
                };
              return (
                <div
                  title={image ? tr("双击预览和下载图片") : tr("双击编辑文字")}
                  data-id={a.id}
                  key={a.id}
                  className={
                    "card " +
                    (a === activeHit ? "searchHit " : "") +
                    (a.guideCard ? "guideNote " : "") +
                    (image ? "photo" : "shape" + [0, 2, 3, 4][a.shape || 0]) +
                    (active || a.id === from
                      ? " active"
                      : source && hover === a.id
                        ? " linked"
                        : "")
                  }
                  style={{
                    ...(image
                      ? { width: photoCardWidth }
                      : a.width
                        ? {
                            width: Math.max(a.width, (a.size || 12) * 2.3),
                            minHeight: a.height,
                          }
                        : {}),
                    left: a.x,
                    top: a.y,
                    "--paper": image ? "#fff" : a.color || colors[0],
                  }}
                  onPointerDown={(e) => {
                    stop(e);
                    down(e, a);
                  }}
                >
                  <span className="pad" />
                  {!image &&
                    active &&
                    !space &&
                    mode === 0 &&
                    ["nw", "ne", "sw", "se"].map((corner, i) => (
                      <button
                        key={corner}
                        aria-label={
                          [tr("左上"), tr("右上"), tr("左下"), tr("右下")][i] +
                          (english ? " resize" : "缩放")
                        }
                        className={"corner " + corner}
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          e.preventDefault();
                          stop(e);
                          T(null);
                          const el = e.currentTarget.parentElement;
                          op.current = {
                            corner,
                            card: a,
                            el,
                            w: el.offsetWidth,
                            h: el.offsetHeight,
                            pt: point(e),
                          };
                          ref.current.setPointerCapture(e.pointerId);
                        }}
                      />
                    ))}

                  {a.targets?.length > 0 && (
                    <div className="targetLinks" onPointerDown={stop}>
                      {a.targets.map(({ kind, id }) => {
                        if (!["shots", "assets"].includes(kind)) return null;
                        const index = p[kind].findIndex((n) => n.id === id);
                        if (index < 0) return null;
                        const item = p[kind][index],
                          label =
                            kind === "shots"
                              ? tr("分镜 ") +
                                ((p.cfg?.custom && item.code) ||
                                  String(index + 1).padStart(2, "0"))
                              : tr("资产 · ") + item.name;
                        return (
                          <button
                            key={kind + id}
                            title={tr("打开") + label}
                            onClick={() => open(kind, item)}
                          >
                            {kind === "shots" ? <Table2 /> : <Boxes />}
                            <span>{label}</span>↗
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {!space &&
                    mode === 0 &&
                    [tr("上"), tr("右"), tr("下"), tr("左")].map((title, i) => (
                      <button
                        key={i}
                        aria-label={title + tr("连接点")}
                        className={"port port" + i}
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          e.preventDefault();
                          stop(e);
                          T(null);
                          From(a.id);
                          Port(i);
                          Cursor(point(e));
                          op.current = { wire: a, side: i, pt: point(e) };
                          ref.current.setPointerCapture(e.pointerId);
                        }}
                      />
                    ))}
                  {image && !space && !from && (
                    <button
                      type="button"
                      className="copyCardImage"
                      title={english ? "Copy image" : "复制图片"}
                      aria-label={english ? "Copy image" : "复制图片"}
                      onPointerDown={(e) => {
                        if (e.button === 0) {
                          e.preventDefault();
                          stop(e);
                        }
                      }}
                      onDoubleClick={stop}
                      onClick={(e) => {
                        stop(e);
                        if (e.detail < 2) copyCardImage(a.img);
                      }}
                    >
                      <Copy size={16} aria-hidden="true" />
                    </button>
                  )}
                  {image && (
                    <Pic
                      v={a.img}
                      ratio={a.ratio}
                      fit={a.ratio ? "适应" : "缩放"}
                    />
                  )}
                  {writing ? (
                    <I.TextArea
                      autoFocus
                      autoSize={{ minRows: 1 }}
                      variant="borderless"
                      style={style}
                      placeholder={tr("输入文字…")}
                      value={a.text}
                      onFocus={() => {
                        editGroup.current = uid();
                      }}
                      onBlur={() => T(null)}
                      onChange={(e) => change({ text: e.target.value }, false)}
                    />
                  ) : (
                    (!image || a.text) && (
                      <div style={style} className="copy">
                        {a.text || tr("双击输入文字")}
                      </div>
                    )
                  )}
                </div>
              );
            })}
          {box && <div className="marquee" style={box} />}
        </div>
        <div className="zoom row" onPointerDown={stop}>
          {btn(tr("缩小") + " · " + zoomModifier + "−", Minus, () => zoom(0.8))}
          {Math.round(z * 100)}%
          {btn(tr("放大") + " · " + zoomModifier + "+", Plus, () => zoom(1.25))}
          {btn(tr("复位"), Maximize2, () => cam([0, 0, 1]))}
        </div>
        {mode === 2 && (
          <div className="tools convert row" onPointerDown={stop}>
            {btn(tr("完成"), Check, () => reset())}
          </div>
        )}
        {x && mode === 0 && (
          <div className="tools convert row" onPointerDown={stop}>
            {!has(x.img) && (
              <>
                <input
                  type="color"
                  title={tr("便签颜色")}
                  value={x.color || colors[0]}
                  onChange={(e) => change({ color: e.target.value })}
                />
                {colors.slice(0, 5).map((c) => (
                  <button
                    key={c}
                    className="swatch"
                    title={c}
                    style={{ background: c }}
                    onClick={() => change({ color: c })}
                  />
                ))}
              </>
            )}
            <input
              type="color"
              title={tr("文字颜色")}
              value={x.ink || "#22262d"}
              onChange={(e) => change({ ink: e.target.value })}
            />
            <InputNumber
              title={tr("文字字号")}
              min={8}
              max={96}
              style={{ width: 64 }}
              value={x.size || 12}
              onChange={(size) => change({ size })}
            />
            {[
              [Bold, "bold", tr("加粗")],
              [Italic, "italic", tr("斜体")],
              [Underline, "underline", tr("下划线")],
            ].map(([Ic, key, title]) => (
              <B
                key={key}
                type={x[key] ? "primary" : "text"}
                title={title}
                icon={<Ic />}
                onClick={() => change({ [key]: !x[key] })}
              />
            ))}
            {ids.length === 1 ? (
              <>
                {btn(tr("编辑文字"), Pencil, () => T(x.id))}
                <B
                  type="text"
                  icon={<Table2 />}
                  title={tr("转为分镜")}
                  aria-label={tr("转为分镜")}
                  onClick={() =>
                    newShot({
                      sourceCard: x.id,
                      text: x.text,
                      img: x.img,
                      prompt: "",
                    })
                  }
                ></B>
                <B
                  type="text"
                  icon={<Boxes />}
                  title={tr("转为资产")}
                  aria-label={tr("转为资产")}
                  onClick={() =>
                    newAsset({
                      sourceCard: x.id,
                      name: (x.text || "").split("\n")[0],
                      text: x.text,
                      img: x.img,
                    })
                  }
                ></B>
              </>
            ) : (
              <span>
                {english
                  ? ids.length + " selected"
                  : "已选 " + ids.length + " 项"}
              </span>
            )}
            {btn(tr("删除 · Backspace / Delete"), Trash2, del)}
          </div>
        )}
      </div>
    </>
  );
}
import { theme } from "antd";
import {
  Download,
  Redo2,
  SunMoon,
  Info,
  FilePlus2,
  LockKeyhole,
  BookOpen,
} from "lucide-react";
const schema = {
  图片提示词: {
    时间: {
      年代: "现代 近代 古代 朝代 年份",
      季节: "春 夏 秋 冬",
      时刻: "凌晨 清晨 早上 中午 下午 傍晚 晚上 深夜",
    },
    主体: {
      人物: {
        性别: "男性 女性",
        年龄: "少年 青年 中年 老年",
        种族: "人种",
        国籍: "国籍",
        职业: "摄影师 工程师 学生",
        脸部: {
          发型: { 头发长度: "短发 长发", 头发颜色: "黑发 棕发" },
          眼睛: "眼睛",
          胡子: "胡子",
          皮肤细节: { 肤色: "肤色", 斑点: "红斑 青春痘 雀斑", 皱纹: "皱纹" },
          脸型: "脸型",
          五官: "五官",
        },
        身体: { 身高: "身高", 身材: "身材", 特殊特征: "机械义肢 伤疤" },
        服装: {
          风格: "休闲 正装",
          颜色: "白色 黑色",
          材质纹饰: "亚麻 丝绸 印花",
          饰品: "饰品",
        },
        表情: "微笑 沉思",
        气质: "气质",
        姿势动作: "站立 奔跑 回眸",
      },
      生物: {
        物种: "物种",
        品种: "品种",
        大小: "大小",
        年龄: "年龄",
        性别: "性别",
        体型: "体型",
        特殊结构: "翅膀 角",
        毛发: { 长度: "短毛 长毛", 颜色: "毛色" },
        姿势动作: "飞翔 俯冲",
      },
      物品: {
        类型: "手机 汽车 电脑",
        形状: "形状",
        大小: "大小",
        颜色: "颜色",
        材质: "金属 木材 玻璃",
        表面细节: "磨损程度 水渍 灰尘",
        风格: "赛博朋克 工业风 科幻感 复古",
      },
    },
    场景: {
      自然: { 环境: "山地 河流 森林 地面 天空", 植被: "植被" },
      建筑: {
        朝代: "年代",
        状态: "新 旧 废弃 破败",
        外部结构: "外墙 屋顶",
        内部结构: "内部空间",
        内部设施: { 建筑风格: "中式 欧式 现代 未来", 家具: "款式 陈设排列" },
      },
      天气: "晴天 阴天 雨天 雪天 沙尘暴",
    },
    风格: {
      画面风格: {
        写实: "文艺片 悬疑片 科幻片 恐怖片 武侠片 纪录片",
        动画: "三维动画 二维动画 黏土动画 定格动画 手绘动画",
      },
      氛围: "温馨 悬疑 宁静 孤独",
      参考: "电影",
      色调: { 冷暖: "冷色调 暖色调", 色调颜色: "蓝色调 金色调" },
      光源类型: {
        来源: "自然光 人工光",
        光源位置: "侧光 顶光 背光 顺光 平光 逆光 轮廓光",
        光源类型: "霓虹灯 烛光 屏幕光",
        光质: "柔光 硬光",
      },
      景别: "大远景 远景 全景 中景 近景 特写 超大特写",
      拍摄角度: "仰视 俯视 平视",
      构图: "主体居中 主体靠左 主体靠右 主体靠后",
      摄影机: {
        摄影机品牌: "拍立得 DV ARRI_ALEXA_35",
        焦段: "超广角 广角 标准 中长焦 长焦 14mm 24mm 35mm 50mm 85mm 135mm 200mm",
        焦点: {
          景深: "浅景深 深景深",
          虚化效果: "背景虚化",
          对焦位置: "焦点在主体上",
        },
        透视关系: "一点透视 两点透视",
      },
    },
  },
  视频提示词: { 主体: "主体", 动作: "动作", 效果: "效果", 节奏: "节奏" },
  声音提示词: { 音乐: "音乐", 音效: "音效", 人声: "人声" },
};
function flatten(obj, path = []) {
  return typeof obj === "string"
    ? obj
        .split(" ")
        .map((v) => ({ path: path.join(" / "), value: v.replaceAll("_", " ") }))
    : Object.entries(obj).flatMap(([k, v]) => flatten(v, [...path, k]));
}
const wordKey = "framecut.promptBank.v2";
function migrate(rows) {
  const result = [];
  for (const { path, value } of rows) {
    const parts = [
      ...path.slice(0, 3),
      ...(path.length > 3 ? [path.slice(3).join(" · ")] : []),
      value,
    ];
    let parent = null;
    for (const name of parts) {
      if (typeof name !== "string" || !name.trim()) throw Error();
      let node = result.find((n) => n.parent === parent && n.name === name);
      if (!node) {
        node = { id: uid(), parent, name, text: "" };
        result.push(node);
      }
      parent = node.id;
    }
  }
  return result;
}
function readBank() {
  return loadPrompts(localStorage, readLegacyBank, english);
}
function readLegacyBank() {
  const saved = localStorage.getItem(wordKey);
  if (saved) return JSON.parse(saved);
  const old = JSON.parse(
    localStorage.getItem("framecut.promptBank.v1") || "[]",
  );
  if (!old.length) return [];
  const presets = new Set(
    flatten(schema).map((x) => JSON.stringify([x.path, x.value])),
  );
  return migrate(
    old
      .filter((x) => !presets.has(JSON.stringify([x.path, x.value])))
      .map((x) => ({ ...x, path: x.path.split(" / ").slice(1) })),
  );
}
function decodeBank(data) {
  if (data.format !== "framecut-prompt-library") throw Error();
  if (data.version === 1)
    return migrate(data.categories.flatMap((c) => c.entries));
  if (data.version !== 2 || !Array.isArray(data.nodes)) throw Error();
  const out = [],
    seen = new Set();
  function visit(list, parent = null, depth = 1) {
    if (!Array.isArray(list) || (depth > 5 && list.length)) throw Error();
    for (const { name, text = "", children = [] } of list) {
      if (typeof name !== "string" || !name.trim() || typeof text !== "string")
        throw Error();
      const key = JSON.stringify([parent, name.trim()]);
      if (seen.has(key)) throw Error();
      seen.add(key);
      let id = uid();
      out.push({ id, parent, name: name.trim(), text });
      visit(children, id, depth + 1);
    }
  }
  visit(data.nodes);
  return out;
}
function encodeBank(rows) {
  const build = (parent) =>
    rows
      .filter((n) => n.parent === parent)
      .map(({ name, text, id }) => ({ name, text, children: build(id) }));
  return { format: "framecut-prompt-library", version: 2, nodes: build(null) };
}
function Library({ close }) {
  const [bank, Bank] = S(readBank),
    [path, Path] = S([]),
    [draft, Edit] = S(null),
    [term, Term] = S(""),
    [deleting, Deleting] = S(null),
    [incoming, Import] = S(null),
    file = R();
  const map = new Map(bank.map((x) => [x.id, x])),
    selected = map.get(path.at(-1));
  function chain(n) {
    let ids = [];
    while (n) {
      ids.unshift(n.id);
      n = map.get(n.parent);
    }
    return ids;
  }
  const remaining = deleting
    ? bank.filter((n) => !chain(n).includes(deleting.id))
    : bank;
  const results = term.trim()
    ? bank.filter((n) =>
        (n.name + " " + n.text)
          .toLowerCase()
          .includes(term.trim().toLowerCase()),
      )
    : [];
  function removeWord() {
    if (commit(remaining)) {
      if (path.includes(deleting.id))
        Path(path.slice(0, path.indexOf(deleting.id)));
      Edit(null);
      Deleting(null);
      message.success(tr("词条已删除"));
    }
  }
  function commit(next) {
    try {
      savePrompts(localStorage, next);
      Bank(next);
      return true;
    } catch {
      message.error(tr("无法保存，请检查浏览器存储空间"));
      return false;
    }
  }
  function save() {
    const x = { ...draft, name: draft.name.trim(), text: draft.text.trim() };
    if (!x.name) return message.warning(tr("请填写名称"));
    if (
      bank.some(
        (n) => n.parent === x.parent && n.id !== x.id && n.name === x.name,
      )
    )
      return message.warning(tr("同级已有该名称"));
    if (
      commit(
        map.has(x.id) ? bank.map((n) => (n.id === x.id ? x : n)) : [...bank, x],
      )
    ) {
      Edit(null);
      Term("");
      Path(chain(x));
    }
  }
  function send(x) {
    const text = x.text || x.name;
    navigator.clipboard.writeText(text).then(
      () => message.success(tr("已复制提示词")),
      () => message.error(tr("无法访问剪贴板")),
    );
  }
  return (
    <Modal
      open
      width="min(1120px,96vw)"
      centered
      title={
        <div className="row">
          <BookOpen />
          {tr("提示词库")}
        </div>
      }
      zIndex={1250}
      onCancel={close}
      footer={null}
    >
      <div className="treeHead">
        <I
          allowClear
          prefix={<Search size={16} />}
          placeholder={tr("搜索名称或提示词")}
          value={term}
          onChange={(e) => {
            Term(e.target.value);
          }}
          onPressEnter={(e) => {
            if (!e.nativeEvent.isComposing && results.length) {
              Path(chain(results[0]));
              Term("");
            }
          }}
        />
        <span className="no">
          {term.trim()
            ? results.length + tr(" 个结果")
            : bank.length + tr(" 个词条")}
        </span>
        <input
          hidden
          type="file"
          ref={file}
          accept=".json,application/json"
          onChange={async (e) => {
            const f = e.target.files[0];
            e.target.value = "";
            if (!f) return;
            try {
              Import(decodeBank(JSON.parse(await f.text())));
            } catch {
              message.error(
                tr("请导入有效的乐悦分镜提示词库 JSON，最多五级且同级名称唯一"),
              );
            }
          }}
        />
        <B icon={<FolderOpen />} onClick={() => file.current.click()}>
          {tr("导入")}
        </B>
        <B
          icon={<Download />}
          onClick={() =>
            download(
              new Blob([JSON.stringify(encodeBank(bank), null, 2)], {
                type: "application/json",
              }),
              tr("乐悦分镜-提示词库.json"),
            )
          }
        >
          {tr("导出 JSON")}
        </B>
      </div>
      {term.trim() ? (
        <div className="bankHits">
          {results.map((x) => (
            <div className="treeItem" key={x.id}>
              <button
                onClick={() => {
                  Path(chain(x));
                  Term("");
                }}
              >
                <strong>{x.name}</strong>
                <small>
                  {chain(x)
                    .map((id) => map.get(id).name)
                    .join(" / ")}
                </small>
              </button>
              {btn(tr("复制") + (english ? " " : "") + x.name, Copy, () =>
                send(x),
              )}
              {btn(tr("编辑") + (english ? " " : "") + x.name, Pencil, () =>
                Edit(x),
              )}
              {btn(tr("删除") + (english ? " " : "") + x.name, Trash2, () =>
                Deleting(x),
              )}
            </div>
          ))}
          {!results.length && <Empty description={tr("没有匹配的词条")} />}
        </div>
      ) : (
        <div className="treeGrid">
          {[tr("一级"), tr("二级"), tr("三级"), tr("四级"), tr("五级")].map(
            (label, i) => {
              const parent = i ? path[i - 1] : null,
                locked = parent === undefined,
                rows = bank.filter((x) => x.parent === parent);
              return (
                <section key={i}>
                  <header>
                    <span className="levelName" title={map.get(parent)?.name}>
                      {label}
                      {parent && " · " + map.get(parent).name}
                    </span>
                    <B
                      size="small"
                      type="text"
                      title={locked ? tr("请先选择上一级") : tr("新增") + label}
                      aria-label={tr("新增") + label}
                      disabled={locked}
                      icon={<Plus />}
                      onClick={() =>
                        Edit({ id: uid(), name: "", text: "", parent })
                      }
                    />
                  </header>
                  <div>
                    {rows.map((x) => (
                      <div
                        key={x.id}
                        className={
                          "treeItem " + (path[i] === x.id ? "chosen" : "")
                        }
                      >
                        <button
                          title={x.text || x.name}
                          onClick={() => Path(chain(x))}
                          onDoubleClick={() => send(x)}
                        >
                          {x.name}
                        </button>
                        {btn(
                          tr("编辑") + (english ? " " : "") + x.name,
                          Pencil,
                          () => Edit(x),
                        )}
                        {btn(
                          tr("删除") + (english ? " " : "") + x.name,
                          Trash2,
                          () => Deleting(x),
                        )}
                        {bank.some((n) => n.parent === x.id) && (
                          <ChevronRight size={14} />
                        )}
                      </div>
                    ))}
                    {!rows.length && (
                      <p>
                        {locked
                          ? tr("选择上一级")
                          : i
                            ? tr("暂无内容")
                            : tr("点击 + 新增")}
                      </p>
                    )}
                  </div>
                </section>
              );
            },
          )}
        </div>
      )}
      {!term.trim() && (
        <div className="treeFoot">
          <div>
            {selected ? (
              <>
                <small>
                  {path.map((id) => map.get(id).name).join("  /  ")}
                </small>
                <div>{selected.text || selected.name}</div>
              </>
            ) : (
              tr("选择上一级后，在下一栏添加子项。双击词条可复制。")
            )}
          </div>
          <B type="primary" disabled={!selected} onClick={() => send(selected)}>
            {tr("复制提示词")}
          </B>
        </div>
      )}
      {deleting && (
        <Modal
          open
          centered
          zIndex={1600}
          title={tr("删除「") + deleting.name + tr("」？")}
          onCancel={() => Deleting(null)}
          onOk={removeWord}
          okButtonProps={{ danger: true }}
          okText={tr("删除")}
          cancelText={tr("取消")}
        >
          {bank.length - remaining.length > 1
            ? tr("将同时删除其下的 ") +
              (bank.length - remaining.length - 1) +
              tr(" 个子词条。")
            : ""}
          {tr("已插入分镜的文字会保留。")}
        </Modal>
      )}
      {draft && (
        <Modal
          open
          centered
          zIndex={1400}
          title={
            map.has(draft.id)
              ? tr("编辑词条")
              : draft.parent
                ? tr("在「") + map.get(draft.parent).name + tr("」下新增")
                : tr("新增一级词条")
          }
          onCancel={() => Edit(null)}
          onOk={save}
          okText={tr("保存")}
          cancelText={tr("取消")}
        >
          {field(
            tr("名称"),
            <I
              autoFocus
              value={draft.name}
              onChange={(e) => Edit({ ...draft, name: e.target.value })}
              onPressEnter={(e) => {
                if (!e.nativeEvent.isComposing) save();
              }}
            />,
          )}
          {field(
            tr("提示词内容"),
            <I.TextArea
              autoSize={{ minRows: 3 }}
              placeholder={tr("留空时使用名称")}
              value={draft.text}
              onChange={(e) => Edit({ ...draft, text: e.target.value })}
            />,
          )}
          {map.has(draft.id) && (
            <B
              danger
              type="text"
              icon={<Trash2 />}
              onClick={() => Deleting(draft)}
            >
              {tr("删除")}
            </B>
          )}
        </Modal>
      )}
      {incoming && (
        <Modal
          open
          centered
          zIndex={1400}
          title={tr("导入提示词库")}
          onCancel={() => Import(null)}
          okText={tr("确认导入")}
          cancelText={tr("取消")}
          onOk={() => {
            if (commit(incoming)) {
              Path([]);
              Term("");
              Import(null);
              message.success(tr("导入成功"));
            }
          }}
        >
          {english ? "" : "共 "}
          {incoming.length}{" "}
          {english
            ? "entries. Import replaces the shared library in this browser. Export a backup first."
            : "个词条。导入将替换当前浏览器中所有项目共用的提示词库。建议先导出备份。"}
        </Modal>
      )}
    </Modal>
  );
}
function PromptMenu({ term = "", select, commands, close, manual }) {
  const [filter, Filter] = S(term),
    input = R();
  E(() => {
    if (manual) input.current?.focus();
  }, []);
  const [bank] = S(readBank),
    [path, Path] = S([]),
    [index, Index] = S(0),
    active = R();
  const current = path.at(-1),
    children = new Set(bank.map((n) => n.parent)),
    map = new Map(bank.map((n) => [n.id, n]));
  function parents(n) {
    const a = [];
    while (n.parent) {
      n = map.get(n.parent);
      a.unshift(n.name);
    }
    return a.join(" / ");
  }
  const search = filter.trim().toLowerCase();
  const rows = bank.filter((n) => {
    if (!search) return n.parent === (current?.id ?? null);
    if (!n.name.toLowerCase().includes(search)) return false;
    if (!current) return true;
    let parent = n.parent;
    while (parent) {
      if (parent === current.id) return true;
      parent = map.get(parent)?.parent;
    }
    return false;
  });
  const insert = (n) => select({ value: n.text || n.name });
  function go(next) {
    Path(next);
    Filter("");
    Index(0);
  }
  function click(n) {
    if (children.has(n.id)) {
      const branch = [n];
      while (branch[0].parent) branch.unshift(map.get(branch[0].parent));
      go(branch);
    } else insert(n);
  }
  React.useLayoutEffect(() => {
    commands.current = (e) => {
      if (e.key === "ArrowLeft" && current) {
        go(path.slice(0, -1));
        return true;
      }
      if (!rows.length) return false;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        Index(
          (index + rows.length + (e.key === "ArrowUp" ? -1 : 1)) % rows.length,
        );
        return true;
      }
      if (
        e.key === "Enter" ||
        (e.key === "ArrowRight" && children.has(rows[index].id))
      ) {
        click(rows[index]);
        return true;
      }
      return false;
    };
    active.current?.scrollIntoView({ block: "nearest" });
    return () => {
      commands.current = null;
    };
  });
  return (
    <div
      className="wordMenu"
      onMouseDown={(e) => {
        if (!e.target.closest(".wordSearch")) e.preventDefault();
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <I
        ref={input}
        className="wordSearch"
        prefix={<Search />}
        allowClear
        aria-label={tr("搜索提示词标题")}
        placeholder={
          current
            ? tr("搜索「") + current.name + tr("」下的标题")
            : tr("搜索提示词标题")
        }
        value={filter}
        onChange={(e) => {
          Filter(e.target.value);
          Index(0);
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") {
            e.preventDefault();
            close();
            return;
          }
          if (filter && ["ArrowLeft", "ArrowRight"].includes(e.key)) return;
          if (commands.current?.(e)) e.preventDefault();
        }}
      />

      <div className="wordPath">
        {current ? (
          <>
            <button
              onClick={() => go(path.slice(0, -1))}
              aria-label={tr("返回上一级")}
            >
              <ChevronLeft />
            </button>
            <span>
              {[parents(current), current.name].filter(Boolean).join(" / ")}
            </span>
            <button onClick={() => insert(current)}>{tr("插入此项")}</button>
          </>
        ) : (
          <span>
            {search ? tr("匹配标题 · ") + rows.length : tr("一级菜单")}
          </span>
        )}
      </div>
      <div className="wordList" role="menu">
        {rows.map((n, i) => (
          <button
            type="button"
            role="menuitem"
            key={n.id}
            ref={i === index ? active : null}
            className={i === index ? "current" : ""}
            title={n.text || n.name}
            onClick={() => click(n)}
          >
            <span>
              {n.name}
              {search && n.parent && <small>{parents(n)}</small>}
            </span>
            {children.has(n.id) && <ChevronRight />}
          </button>
        ))}
        {!rows.length && (
          <p>
            {bank.length ? tr("没有匹配项") : tr("请先在提示词库新增一级词条")}
          </p>
        )}
      </div>
      {manual && (
        <button className="wordManual" onClick={() => manual(filter)}>
          <Pencil />
          {tr("手动输入")}
          {filter.trim() ? tr("「") + filter + tr("」") : ""}
        </button>
      )}
    </div>
  );
}
function Smart({
  value = "",
  onChange,
  mentions,
  placeholder,
  autoFocus = false,
  lines = 1,
  plain = false,
}) {
  let [query, Q] = S(
      autoFocus && value === "/" ? { i: 1, start: 0, term: "" } : null,
    ),
    [idx, Idx] = S(0),
    ref = R(),
    trigger = mentions ? "@" : "/",
    rows =
      query && mentions
        ? mentions.filter((x) =>
            (x.value + x.path + (x.searchText || ""))
              .toLowerCase()
              .includes(query.term.toLowerCase()),
          )
        : [],
    active = R(),
    commands = R();
  function update(e) {
    let el = e.target,
      v = el.value,
      i = el.selectionStart,
      start = v.lastIndexOf(trigger, i - 1),
      term = v.slice(start + 1, i);
    onChange(v);
    Idx(0);
    Q(
      start >= 0 && !/[\s/＠@]/.test(term) && !e.nativeEvent.isComposing
        ? { start, i, term }
        : null,
    );
  }
  function cancelPicker() {
    Q(null);
    onChange(value.slice(0, query.start) + value.slice(query.i));
    const el = ref.current?.resizableTextArea?.textArea;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(query.start, query.start);
    });
  }
  E(() => {
    if (!query || mentions) return;
    const dismiss = (e) => {
      if (!e.target.closest(".wordMenu,.supp textarea")) Q(null);
    };
    document.addEventListener("pointerdown", dismiss, true);
    return () => document.removeEventListener("pointerdown", dismiss, true);
  }, [query, mentions]);
  function pick(row) {
    if (!row) return;
    let t =
      value.slice(0, query.start) + (mentions ? "@" : "") + row.value + " ";
    onChange(t + value.slice(query.i));
    Q(null);
    requestAnimationFrame(() => {
      let el = ref.current?.resizableTextArea?.textArea;
      el?.focus();
      el?.setSelectionRange(t.length, t.length);
    });
  }
  E(() => {
    active.current?.scrollIntoView({ block: "nearest" });
  }, [idx]);
  return (
    <>
      <Popover
        trigger={[]}
        open={!!query}
        placement="bottomLeft"
        destroyOnHidden
        zIndex={1300}
        content={
          query && !mentions ? (
            <PromptMenu
              key={query.term}
              commands={commands}
              term={query.term}
              select={pick}
              close={cancelPicker}
            />
          ) : (
            <div className="suggest" onMouseDown={(e) => e.preventDefault()}>
              {rows.length
                ? rows.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      className={idx === i ? "current" : ""}
                      ref={idx === i ? active : null}
                      onClick={() => pick(r)}
                    >
                      {has(r.img) && <Pic v={r.img} />}
                      <b>{r.value}</b>
                      <small>{r.path}</small>
                    </button>
                  ))
                : tr("没有匹配项")}
            </div>
          )
        }
      >
        <I.TextArea
          ref={ref}
          autoFocus={autoFocus}
          variant={plain ? "borderless" : "outlined"}
          value={value || ""}
          placeholder={placeholder}
          autoSize={{ minRows: lines }}
          onChange={update}
          onCompositionEnd={update}
          onClick={() => {
            if (!mentions) Q(null);
          }}
          onBlur={(e) => {
            if (mentions || !e.relatedTarget?.closest(".wordMenu")) Q(null);
          }}
          onKeyDown={(e) => {
            if (!query || e.nativeEvent.isComposing) return;
            if (!mentions) {
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                Q(null);
                onChange(value.slice(0, query.start) + value.slice(query.i));
                const el = e.currentTarget;
                requestAnimationFrame(() =>
                  el.setSelectionRange(query.start, query.start),
                );
              } else if (commands.current?.(e)) {
                e.preventDefault();
                e.stopPropagation();
              } else if (
                ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
              )
                Q(null);
              return;
            }
            if (["ArrowDown", "ArrowUp", "Escape", "Enter"].includes(e.key)) {
              e.stopPropagation();
              if (e.key === "Escape") {
                Q(null);
                return;
              }
              if (!rows.length) return;
              e.preventDefault();
              if (e.key === "Enter") pick(rows[idx]);
              else
                Idx(
                  (idx + rows.length + (e.key === "ArrowUp" ? -1 : 1)) %
                    rows.length,
                );
            }
          }}
        />
      </Popover>
    </>
  );
}
function matchAssets(p, text) {
  let sorted = p.assets.slice().sort((a, b) => b.name.length - a.name.length);
  return [
    ...new Set(
      text
        .split("@")
        .slice(1)
        .map((t) => sorted.find((a) => t.startsWith(a.name))?.id)
        .filter(Boolean),
    ),
  ];
}
function Scene({ p, x, update, compact }) {
  let found = p.assets.filter((a) => x.refs.includes(a.id));
  return (
    <div className="scene">
      {!compact && <div>{tr("画面内容")}</div>}
      <Smart
        plain={compact}
        lines={compact ? 1 : 2}
        value={x.text}
        mentions={p.assets.map((a) => ({
          path: tr(a.type),
          searchText: a.text,
          value: a.name,
          img: a.img,
        }))}
        placeholder={tr("输入 @ 选择资产")}
        onChange={(text) => update({ text, refs: matchAssets(p, text) })}
      />
      {found.length > 0 && (
        <div className="refs">
          {found.map((a) => (
            <span key={a.id} title={tr(a.type)}>
              {has(a.img) && <Pic v={a.img} />}
              {a.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
function extras(x) {
  return (
    x.extras ??
    (x.prompt ? [{ i: 7, at: 0, text: x.prompt, id: "legacy" }] : [])
  );
}
function pieces(p, x) {
  if (p.cfg?.autoPrompt === false)
    return [...extras(x)].sort(
      (a, b) => (a.i === 8 ? -1 : a.i) - (b.i === 8 ? -1 : b.i) || a.at - b.at,
    );
  let out = [],
    ex = extras(x);
  promptSlots(
    p,
    x,
    number(p, x, shotIndex(p, x)),
    tr(x.scale),
    x.sec + tr(" 秒"),
    english,
  ).forEach(([i, v]) => {
    let start = 0,
      group = ex.filter((a) => a.i === i).sort((a, b) => a.at - b.at);
    if (!v && !group.length) return;
    if (
      out.length &&
      !/[。！？，、；,.!?]$/.test(out.at(-1).label || out.at(-1).text || "")
    )
      out.push({ label: english ? ", " : "，", i, at: 0 });
    for (let e of group) {
      let end = Math.min(v.length, e.at);
      if (end > start) out.push({ label: v.slice(start, end), i, at: start });
      out.push(e);
      start = end;
    }
    if (v.length > start) out.push({ label: v.slice(start), i, at: start });
  });
  return out;
}
function full(p, x) {
  if (p.cfg?.autoPrompt === false)
    return pieces(p, x)
      .map((a) => a.text)
      .filter(Boolean)
      .join(" ");
  return pieces(p, x)
    .map((a) => a.label ?? a.text)
    .join("")
    .replace(/，+$/, "");
}
function Prompt({ p, x, update, compact }) {
  const [picker, Picker] = S(false),
    menuCommands = R();

  let [active, A] = S(null),
    ex = extras(x);
  E(() => {
    if (compact) return;
    let key = (e) => {
      if (
        e.key === "/" &&
        !document.querySelector(".treeGrid,.bankHits") &&
        !e.target.closest("input,textarea,[contenteditable=true]")
      ) {
        e.preventDefault();
        Picker(true);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function insert(i, at = 0, text = "") {
    let id = uid();
    update({
      extras: [...ex.filter((a) => a.text), { id, i, at, text }],
      prompt: "",
    });
    A(id);
  }
  return (
    <div className="promptBlock" onDoubleClick={(e) => e.stopPropagation()}>
      <div className="tokens">
        {pieces(p, x).map((a, j) =>
          a.id ? (
            <span className="manualWrap" key={a.id}>
              <button className="manual" onClick={() => A(a.id)}>
                {a.text || tr("补充")}
              </button>
              <button
                className="removeWord"
                title={tr("删除补充提示词")}
                aria-label={tr("删除补充提示词")}
                onClick={() => {
                  if (active === a.id) A(null);
                  update({
                    extras: ex.filter((n) => n.id !== a.id),
                    prompt: "",
                  });
                }}
              >
                <X />
              </button>
            </span>
          ) : (
            <span
              key={j}
              title={tr("自动生成 · 点击此处插入补充词")}
              onClick={(e) => {
                let n = e.currentTarget.firstChild,
                  r =
                    document.caretPositionFromPoint?.(e.clientX, e.clientY) ||
                    document.caretRangeFromPoint?.(e.clientX, e.clientY);
                let off =
                  (r?.offsetNode || r?.startContainer) === n
                    ? (r.offset ?? r.startOffset)
                    : 0;
                insert(a.i, ["，", ", "].includes(a.label) ? 0 : a.at + off);
              }}
            >
              {a.label}
            </span>
          ),
        )}
      </div>
      {active && ex.some((a) => a.id === active) ? (
        <div className="supp">
          <Smart
            key={active}
            autoFocus
            value={ex.find((a) => a.id === active).text}
            placeholder={tr("输入 / 逐级选择提示词，或在 / 后输入关键词")}
            onChange={(text) =>
              update({
                extras: ex.map((a) => (a.id === active ? { ...a, text } : a)),
                prompt: "",
              })
            }
          />
          <div className="row">
            <B
              size="small"
              onClick={() => {
                update({
                  extras: ex.filter((a) => a.id !== active),
                  prompt: "",
                });
                A(null);
              }}
            >
              {tr("移除")}
            </B>
            <B
              size="small"
              onClick={() => {
                update({ extras: ex.filter((a) => a.text), prompt: "" });
                A(null);
              }}
            >
              {tr("完成")}
            </B>
          </div>
        </div>
      ) : (
        <div className="row">
          <Popover
            trigger="click"
            open={picker}
            onOpenChange={Picker}
            placement="bottomLeft"
            zIndex={1300}
            destroyOnHidden
            content={
              <PromptMenu
                commands={menuCommands}
                close={() => Picker(false)}
                manual={(text) => {
                  Picker(false);
                  insert(7, 0, text);
                }}
                select={({ value }) => {
                  Picker(false);
                  update({
                    extras: [
                      ...ex.filter((a) => a.text),
                      { id: uid(), i: 7, at: 0, text: value },
                    ],
                    prompt: "",
                  });
                }}
              />
            }
          >
            <button className="addWord">{tr("＋ 补充提示词 /")}</button>
          </Popover>
          {btn(tr("复制完整提示词"), Copy, () =>
            navigator.clipboard
              .writeText(full(p, x))
              .then(() => message.success(tr("已复制"))),
          )}
        </div>
      )}
      {!compact && p.cfg?.autoPrompt !== false && (
        <small>
          <LockKeyhole />{" "}
          {tr("自动内容随分镜更新，点击文字任意位置可插入补充。")}
        </small>
      )}
    </div>
  );
}

function readImage(file) {
  return new Promise((ok, fail) => {
    let r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = fail;
    r.readAsDataURL(file);
  });
}
function summaryPlugin() {
  return (tree) => {
    const parts = [];
    function visit(node) {
      if (["text", "inlineCode", "code"].includes(node.type))
        parts.push(node.value);
      else if (node.type === "break") parts.push(" ");
      else if (node.children) {
        node.children.forEach(visit);
        if (
          ["paragraph", "heading", "listItem", "blockquote"].includes(node.type)
        )
          parts.push(" ");
      }
    }
    visit(tree);
    const chars = Array.from(
      parts
        .join("")
        .replace(/(^| )\[[ xX]\]\s+/g, "$1")
        .replace(/\s+/g, " ")
        .trim(),
    );
    tree.children = [
      {
        type: "paragraph",
        children: [
          {
            type: "text",
            value:
              chars.slice(0, 120).join("") + (chars.length > 120 ? "…" : ""),
          },
        ],
      },
    ];
  };
}
function Doc({ d }) {
  return (
    <div className="noteSummary">
      {d.title && <h3>{d.title}</h3>}
      <Markdown remarkPlugins={[summaryPlugin]}>{d.text || ""}</Markdown>
    </div>
  );
}
function CopyFrame({ value }) {
  const title = english ? "Copy image" : "复制图片";
  return (
    <button
      type="button"
      className="copyFrame"
      title={title}
      aria-label={title}
      onDoubleClick={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (e.detail < 2) copyCardImage(value, false);
      }}
    >
      <Copy size={17} />
    </button>
  );
}
function clipboardImages(clip) {
  const files = Array.from(clip.items || [])
    .filter((it) => it.kind === "file" && it.type.startsWith("image/"))
    .map((it) => it.getAsFile())
    .filter(Boolean);
  if (!files.length)
    files.push(
      ...Array.from(clip.files || []).filter((f) =>
        f.type.startsWith("image/"),
      ),
    );
  return files;
}
function AssetPictures({ d, put, ratio, setDraft, setReading, reading }) {
  const [editing, setEditing] = S(null);
  const queue = R(Promise.resolve());
  const pending = R(0);
  const id = d.id;
  E(
    () => () => {
      pending.current = 0;
      setReading(false);
    },
    [setReading],
  );
  E(() => {
    if (editing !== null) return;
    function paste(event) {
      if (event.defaultPrevented || !event.clipboardData) return;
      const files = clipboardImages(event.clipboardData);
      if (!files.length) return;
      event.preventDefault();
      event.stopPropagation();
      ++pending.current;
      setReading(true);
      queue.current = queue.current
        .then(async () => {
          const added = [];
          for (const file of files) {
            if (!pending.current) return;
            try {
              const uri = await readImage(file);
              const img = await photo(uri);
              const best = await compactBoardImage(file, img, {
                width: img.naturalWidth,
                height: img.naturalHeight,
              });
              added.push(best === file ? uri : await readImage(best));
            } catch {
              message.error(tr("图片读取失败"));
            }
          }
          if (!pending.current || !added.length) return;
          setDraft((current) => {
            if (current?.kind !== "assets" || current.id !== id) return current;
            const images = [...assetImages(current), ...added];
            return { ...current, img: images[0], images };
          });
        })
        .finally(() => {
          if (!pending.current) return;
          pending.current -= 1;
          if (!pending.current) setReading(false);
        });
    }
    window.addEventListener("paste", paste, true);
    return () => window.removeEventListener("paste", paste, true);
  }, [editing, id, setDraft, setReading]);
  const images = assetImages(d);
  function update(next) {
    put({ img: next[0] ?? null, images: next });
  }
  function replace(i, img) {
    update(images.map((v, j) => (i === j ? img : v)));
  }
  return (
    <div className="assetPictures">
      <div className="row">
        <b>{english ? "Images" : "资产图片"}</b>
        <div className="grow" />
        <B
          size="small"
          disabled={reading}
          icon={<Plus />}
          onClick={() => upload((img) => update([...images, img]))}
        >
          {english ? "Add image" : "添加图片"}
        </B>
      </div>
      <small>
        {reading
          ? english
            ? "Adding images…"
            : "正在追加图片…"
          : english
            ? "Paste to append images"
            : "粘贴图片将追加到末尾"}{" "}
        · {/Mac|iPad|iPhone/.test(navigator.platform) ? "⌘V" : "Ctrl+V"}
      </small>
      {images.map((v, i) => (
        <div className="assetRow" key={i}>
          <div className="assetPreview">
            <Pic v={v} fit="适应" />
            <CopyFrame value={v} />
          </div>
          <B size="small" type="link" onClick={() => setEditing(i)}>
            {tr("编辑")}
          </B>
          <B
            size="small"
            type="link"
            onClick={() => upload((img) => replace(i, img))}
          >
            {tr("替换")}
          </B>
          <B
            size="small"
            type="text"
            danger
            onClick={() => update(images.filter((_, j) => i !== j))}
          >
            {tr("删除")}
          </B>
        </div>
      ))}
      {editing !== null && (
        <ShotImage
          editOnly
          value={images[editing]}
          ratio={ratio}
          photo={photo}
          readImage={readImage}
          english={english}
          onChange={(img) => replace(editing, img)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
function Note({ d, put, p }) {
  const groups = [
    tr("全部"),
    tr("角色"),
    english ? "Shots" : "分镜",
    tr("资产"),
  ];
  const assets = p.assets.map((a) => ({
    group: a.type === "角色" ? 1 : 3,
    value: a.name || tr(a.type),
    path: tr(a.type),
    prompt: a.text?.trim() || a.name || tr(a.type),
  }));
  const resources = [
    ...assets.filter((a) => a.group === 1),
    ...p.shots.map((x, i) => ({
      group: 2,
      value: tr("镜头") + number(p, x, i),
      path: x.text,
      prompt: full(p, x),
    })),
    ...assets.filter((a) => a.group === 3),
  ];
  return (
    <NoteEditor
      note={d}
      onChange={put}
      resources={resources}
      groups={groups}
      noMatch={tr("没有匹配项")}
      titleLabel={tr("笔记标题")}
      bodyLabel={
        english
          ? "Markdown · / for prompts · @ to mention"
          : "输入 Markdown，/ 插入提示词，@ 引用角色或镜头"
      }
    />
  );
}

let db;
let resetting = false;
const resetNotice = "framecut.reset";
function reloadAfterReset() {
  resetting = true;
  db?.close();
  try {
    clearBrowserKeys(sessionStorage);
  } finally {
    window.location.reload();
  }
}
window.addEventListener("storage", (event) => {
  if (event.key === resetNotice && event.newValue && !resetting)
    reloadAfterReset();
});

async function resetApp() {
  if (resetting) return;
  resetting = true;
  try {
    await clearProjects(db);
    clearBrowserKeys(localStorage);
    clearBrowserKeys(sessionStorage);
    // Notify other tabs without leaving a reset flag in browser storage.
    localStorage.setItem(resetNotice, "1");
    localStorage.removeItem(resetNotice);
    reloadAfterReset();
  } catch (error) {
    resetting = false;
    throw error;
  }
}
async function boot() {
  let data;
  try {
    db = await new Promise((ok, no) => {
      let req = indexedDB.open("framecut-local", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("projects");
      req.onsuccess = () => ok(req.result);
      req.onerror = no;
    });
    data = await new Promise((ok, no) => {
      let r = db.transaction("projects").objectStore("projects").get("all");
      r.onsuccess = () => ok(r.result);
      r.onerror = no;
    });
  } catch {}
  if (!data)
    try {
      data = JSON.parse(localStorage.framecut);
      for (let p of data || []) {
        for (let s of p.shots) {
          if (s.text && s.prompt?.startsWith(s.text))
            s.prompt = s.prompt.slice(s.text.length).trim();
          if (s.remark) {
            p.notes.push({
              id: uid(),
              text: s.remark,
              sid: s.id,
              title: tr("镜头备注"),
            });
            delete s.remark;
          }
        }
        for (let a of p.items)
          if (!has(a.img)) a.shape = [0, 0, 1, 2][a.shape] || 0;
      }
    } catch {}
  for (const project of data || []) {
    const first = project.items?.find(
      (card) => card.guideCard && oldIntro.includes(card.text),
    );
    if (first && ["zh", "en"].includes(project.guideLanguage))
      first.text = guideIntro[project.guideLanguage];
  }
  createRoot(document.getElementById("root")).render(
    <Root initial={data?.length ? data : [demo()]} />,
  );
}
async function persist(all) {
  if (resetting) return;
  if (!db) {
    localStorage.framecut = JSON.stringify(all);
    return;
  }
  return new Promise((ok, no) => {
    let tx = db.transaction("projects", "readwrite");
    tx.oncomplete = ok;
    tx.onabort = no;
    tx.objectStore("projects").put(all, "all");
  });
}
function download(file, name) {
  let url = URL.createObjectURL(file),
    a = document.createElement("a");
  a.download = name;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function photo(v) {
  let img = new Image();
  img.src = typeof v === "number" ? "film.png" : v;
  await img.decode();
  if (typeof v !== "number") return img;
  let c = document.createElement("canvas");
  c.width = Math.floor(img.width / 2) - 6;
  c.height = Math.floor(img.height / 4) - 6;
  c.getContext("2d").drawImage(
    img,
    ((v % 2) * img.width) / 2 + 3,
    (Math.floor(v / 2) * img.height) / 4 + 3,
    c.width,
    c.height,
    0,
    0,
    c.width,
    c.height,
  );
  return c;
}
async function mapPictures(o, fn) {
  for (let x of [o, ...o.shots, ...o.assets, ...o.items]) {
    for (let k of ["img", "cover"]) if (has(x[k])) x[k] = await fn(x[k]);
    if (x.images)
      for (let i = 0; i < x.images.length; i++)
        x.images[i] = await fn(x.images[i]);
  }
  for (let note of o.notes) {
    for (let m of [...note.text.matchAll(/!\[[^\]]*\]\(([^\s)]+)\)/g)])
      note.text = note.text.replace(m[0], m[0].replace(m[1], await fn(m[1])));
  }
}
async function embedPicture(v) {
  let uri = v;
  if (typeof v === "number") uri = (await photo(v)).toDataURL("image/png");
  else if (!/^data:image\//i.test(v)) {
    if (!/^https?:/.test(v)) throw Error(tr("有图片不是本地数据"));
    let r = await fetch(v, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) throw Error(tr("无法读取图片"));
    uri = await readImage(await r.blob());
  }
  if (!/^data:image\//i.test(uri)) throw Error(tr("无效图片"));
  let img = await photo(uri);
  if (/^data:image\/svg/i.test(uri)) {
    let canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d").drawImage(img, 0, 0);
    uri = canvas.toDataURL();
  }
  return uri;
}
async function bundle(p) {
  let copy = structuredClone(p),
    pictures = {},
    lookup = new Map();
  await mapPictures(copy, async (v) => {
    if (lookup.has(v)) return lookup.get(v);
    const uri = await embedPicture(v);
    let key = "pic-" + lookup.size;
    pictures[key] = uri;
    lookup.set(v, key);
    return key;
  });
  return { format: "framecut", version: 2, project: copy, pictures };
}
async function unpack(data) {
  if (
    data.format !== "framecut" ||
    data.version !== 2 ||
    !data.project?.name ||
    !data.pictures
  )
    throw Error(tr("无法识别项目文件"));
  let p = data.project,
    seen = new Set();
  for (let key of ["items", "shots", "notes", "assets", "cols"])
    if (!Array.isArray(p[key])) throw Error(tr("项目结构不完整"));
  await mapPictures(p, async (key) => {
    let uri = data.pictures[key];
    if (typeof uri !== "string" || !/^data:image\//i.test(uri))
      throw Error(tr("缺少图片 ") + key);
    if (!seen.has(key)) {
      await photo(uri);
      seen.add(key);
    }
    return uri;
  });
  for (let x of p.shots)
    if (!Array.isArray(x.refs) || typeof x.text !== "string")
      throw Error(tr("分镜数据有误"));
  p.id = uid();
  return p;
}
async function exportProject(p) {
  let close = message.loading(tr("正在嵌入并校验项目图片…"), 0);
  try {
    let data = await bundle(p);
    delete data.project.needsSave;
    let json = JSON.stringify(data);
    await unpack(JSON.parse(json));
    download(new Blob([json], { type: "application/json" }), p.name + ".json");
    message.success(
      tr("图片已内嵌并通过导入校验，共 ") +
        Object.keys(data.pictures).length +
        tr(" 张"),
    );
    return true;
  } catch (e) {
    message.error(tr("项目未导出，请检查图片或外链可用性。") + e.message);
  } finally {
    close();
  }
}
function JsonRules() {
  const t = (zh, en) => (english ? en : zh);
  const [preview, show] = S("");
  return (
    <div className="jsonRules">
      <p>
        {t(
          "把对应的规则和你的剧本或需求一起发给 Agent。规则只规定 JSON 输出格式，不包含当前项目内容。",
          "Send the rules and your script or brief to the agent. These rules specify the JSON format without including current project data.",
        )}
      </p>
      {["project", "shots"].map((kind) => {
        const project = kind === "project";
        const label = project
          ? t("项目生成提示词", "Project generation prompt")
          : t("分镜生成提示词", "Shot generation prompt");
        const output = buildInstruction(kind, english);
        return (
          <div className="jsonBlock" key={kind}>
            <div className="row">
              <strong>{label}</strong>
              <code>{project ? "framecut v2" : "loyo-shots v1"}</code>
            </div>
            <p>
              {project
                ? t(
                    "生成含项目信息、资产、分镜和笔记的完整 JSON，通过「打开项目」导入。",
                    "Generate a complete JSON file with project details, assets, shots and notes. Import via Open project.",
                  )
                : t(
                    "仅生成分镜列表 JSON，通过「分镜脚本 → 导入 / 导出」导入。",
                    "Generate only the shot list JSON. Import via Shot list → Import / Export.",
                  )}
            </p>
            <div className="jsonActions">
              <B
                type="text"
                aria-expanded={preview === kind}
                onClick={() => show(preview === kind ? "" : kind)}
              >
                {preview === kind
                  ? t("收起规则", "Hide rules")
                  : t("查看规则", "View rules")}
              </B>
              <B
                icon={<Copy />}
                aria-label={t("复制", "Copy ") + label}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(output);
                    message.success(
                      t("已复制 Agent 输出规则", "Agent rules copied"),
                    );
                  } catch {
                    show(kind);
                    message.warning(
                      t(
                        "请选中下方规则手动复制",
                        "Select and copy the rules below.",
                      ),
                    );
                  }
                }}
              >
                {t("复制规则", "Copy rules")}
              </B>
            </div>
            {preview === kind && <pre>{output}</pre>}
          </div>
        );
      })}
    </div>
  );
}
function ClearAppCache() {
  const t = (zh, en) => (english ? en : zh);
  const [dialog, holder] = Modal.useModal();
  function confirmReset() {
    dialog.confirm({
      centered: true,
      zIndex: 1800,
      title: t(
        "删除应用缓存及全部本地项目？",
        "Delete app cache and all local projects?",
      ),
      content: (
        <div>
          <p>
            {t(
              "此操作会永久删除当前浏览器中本站的所有项目、分镜、画板、素材、笔记、自定义提示词库、偏好设置和 AI 配置（含会话密钥）。",
              "This permanently removes all projects, shots, canvases, assets, notes, custom prompts, preferences and AI settings, including session keys, for this site in this browser.",
            )}
          </p>
          <p>
            {t(
              "请先分别导出项目和提示词库。删除后无法撤销，已导出的文件不受影响。打开的乐悦分镜标签页将重新加载并恢复示例项目。",
              "Export your projects and prompt library separately first. This cannot be undone. Exported files are unaffected. Open storyboard tabs will reload with the demo project.",
            )}
          </p>
        </div>
      ),
      okText: t("确认删除", "Delete all data"),
      cancelText: tr("取消"),
      okButtonProps: { danger: true },
      focusable: { autoFocusButton: "cancel" },
      onOk: async () => {
        try {
          await resetApp();
        } catch (err) {
          message.error(
            t(
              "未能完整清除应用数据，请检查浏览器存储权限后重试。",
              "Could not clear all app data. Check browser storage permissions and retry.",
            ),
          );
          throw err;
        }
      },
    });
  }
  return (
    <div>
      <span>
        <Trash2 />
        {t("本地数据", "Local data")}
      </span>
      <B danger onClick={confirmReset}>
        {t("删除应用缓存", "Delete app cache")}
      </B>
      <small style={{ flexBasis: "100%", opacity: 0.75 }}>
        {t(
          "将同时删除所有本地项目和设置，请先导出备份。",
          "This also deletes all local projects and settings. Export a backup first.",
        )}
      </small>
      {holder}
    </div>
  );
}

function SettingsDialog({
  p,
  all,
  set,
  nav,
  patch,
  style,
  Style,
  close,
  initial,
}) {
  const [page, select] = S(initial),
    [changes, update] = S({});
  const pane = R(null);
  E(() => {
    if (pane.current) pane.current.scrollTop = 0;
  }, [page]);
  const setLanguage = React.useContext(LanguageContext);
  const t = (zh, en) => (english ? en : zh);
  const d = { ...p, ...changes };
  const put = (values) => update((prev) => ({ ...prev, ...values }));
  const pages = [
    ["project", tr("项目设置"), Clapperboard],
    ["preferences", t("偏好设置", "Preferences"), SlidersHorizontal],
    ["ai", t("AI 设置", "AI settings"), Sparkles],
    ["prompts", t("提示词", "Prompts"), BookOpen],
  ];
  const dirty = Object.keys(changes).some((k) => changes[k] !== p[k]);
  const cancel = () => {
    if (
      !dirty ||
      window.confirm(
        t("放弃尚未保存的项目修改？", "Discard unsaved project changes?"),
      )
    )
      close();
  };
  function saveProject() {
    if (!d.name?.trim()) return message.warning(tr("请输入项目名称"));
    patch({ ...changes, name: d.name.trim() });
    update({});
    message.success(t("项目设置已保存", "Project settings saved"));
  }
  return (
    <Modal
      open
      centered
      zIndex={1600}
      width={860}
      title={
        <span className="row">
          <Settings />
          {t("设置", "Settings")}
        </span>
      }
      className="fcSettings"
      onCancel={cancel}
      footer={null}
    >
      <div className="fcSplit">
        <div
          className="fcMenu"
          role="navigation"
          aria-label={t("设置", "Settings")}
        >
          {pages.map(([id, label, Icon]) => (
            <button
              key={id}
              aria-current={page === id ? "page" : undefined}
              onClick={() => select(id)}
            >
              <Icon />
              <span>{label}</span>
              {id === "project" && dirty && <i />}
            </button>
          ))}
        </div>
        <div className="fcPane" ref={pane}>
          <h3>{pages.find(([key]) => key === page)[1]}</h3>
          <div className="fcForm" hidden={page !== "project"}>
            <div className="fcScroll">
              {field(
                tr("项目名称"),
                <I
                  value={d.name}
                  onChange={(e) => put({ name: e.target.value })}
                />,
              )}
              <ProjectCover {...{ d, put }} />
              {field(
                tr("统一上下文"),
                <I.TextArea
                  rows={3}
                  value={d.brief || ""}
                  onChange={(e) => put({ brief: e.target.value })}
                />,
              )}
            </div>
            <div className="fcFooter">
              <Popconfirm
                title={tr("删除项目及全部内容？")}
                okText={tr("删除")}
                cancelText={tr("取消")}
                onConfirm={() => {
                  let left = all.filter((x) => x.id !== p.id);
                  if (!left.length) left = [project(tr("未命名项目"))];
                  set(left);
                  nav(lastPage(left[0].id), left[0].id);
                  close();
                }}
              >
                <B danger type="text" icon={<Trash2 />}>
                  {t("删除项目", "Delete project")}
                </B>
              </Popconfirm>
              <div className="fcButtons">
                <B onClick={cancel}>{tr("取消")}</B>
                <B type="primary" onClick={saveProject}>
                  {tr("保存")}
                </B>
              </div>
            </div>
          </div>
          <div hidden={page !== "preferences"}>
            <div className="projectPreferences">
              <div>
                <span>
                  <Languages />
                  {tr("语言")}
                </span>
                <Segmented
                  value={language}
                  options={[
                    { label: "中文", value: "zh" },
                    { label: "English", value: "en" },
                  ]}
                  onChange={setLanguage}
                />
              </div>
              <div>
                <span>
                  <SunMoon />
                  {tr("风格")}
                </span>
                <Segmented
                  value={style}
                  options={opts(["自动", "明亮", "黑暗"])}
                  onChange={Style}
                />
              </div>
              <ClearAppCache />
            </div>
          </div>
          <div className="fcForm" hidden={page !== "ai"}>
            <AISettings english={english} close={cancel} />
          </div>
          {page === "prompts" && <JsonRules />}
        </div>
      </div>
    </Modal>
  );
}

function ProjectMenu({
  editing,
  p,
  all,
  set,
  nav,
  tab,
  menu,
  MenuOpen,
  panel,
  Panel,
  saved,
  beginProject,
}) {
  let [q, Q] = S(""),
    close = () => {
      Panel("");
      Q("");
    },
    divider = { type: "divider" };
  E(() => {
    function projects(e) {
      const key = projectShortcut(e);
      if (!key) return;
      if (
        editing ||
        panel ||
        document.querySelector('.ant-modal-wrap:not([style*="display: none"])')
      ) {
        message.info(
          english
            ? "Close the current panel or presentation first."
            : "请先关闭当前面板或退出演示",
        );
        return;
      }
      action({ key });
    }
    window.addEventListener("keydown", projects, true);
    return () => window.removeEventListener("keydown", projects, true);
  });
  const mac = /mac/i.test(navigator.platform);
  function shortcutLabel(name, letter) {
    const modifier =
      typeof letter === "number"
        ? mac
          ? "⌘"
          : "Ctrl + "
        : mac
          ? "⌘⌥"
          : "Ctrl + Alt + ";
    return (
      <span className="row">
        {tr(name)}
        <span className="grow" />
        <kbd>
          {modifier}
          {letter}
        </kbd>
      </span>
    );
  }
  let items = [
    { key: "title", disabled: true, label: <strong>{p.name}</strong> },
    divider,
    {
      label: shortcutLabel("新建项目", projectKeys.new),
      key: "new",
      icon: <FilePlus2 />,
    },
    {
      label: shortcutLabel("打开项目", projectKeys.load),
      key: "load",
      icon: <FolderOpen />,
    },
    {
      label: shortcutLabel("导出项目", projectKeys.export),
      key: "export",
      icon: <Download />,
    },
    {
      label: shortcutLabel("提示词库", projectKeys.library),
      key: "library",
      icon: <BookOpen />,
    },
    divider,
    ...tabs.map((t, i) => ({
      key: String(i),
      icon: React.createElement(icons[i]),
      label: shortcutLabel(t, i + 1),
    })),
    divider,
    {
      key: "settings",
      label: english ? "Settings" : "设置",
      icon: <Settings />,
    },
    { key: "about", label: tr("关于"), icon: <Info /> },
  ];
  function action({ key }) {
    MenuOpen(false);
    if (key === "new") beginProject();
    else if (key === "export")
      exportProject(p).then((ok) => {
        if (ok)
          set((prev) =>
            prev.map((y) => (y === p ? { ...y, needsSave: false } : y)),
          );
      });
    else if (isNaN(+key)) Panel(key);
    else nav(+key);
  }
  function load() {
    let f = document.createElement("input");
    f.type = "file";
    f.accept = ".json";
    f.onchange = async () => {
      try {
        let y = await unpack(JSON.parse(await f.files[0].text()));
        if (all.some((x) => x.name === y.name)) y.name += tr(" · 导入副本");
        set([y, ...all]);
        nav(0, y.id);
        close();
        message.success(tr("已导入，图片校验通过"));
      } catch (e) {
        message.error(tr("导入失败。") + e.message);
      }
    };
    f.click();
  }
  return (
    <>
      <Dropdown
        open={menu}
        onOpenChange={MenuOpen}
        placement="bottomLeft"
        trigger={["click"]}
        menu={{
          className: "focusMenu",
          items,
          selectedKeys: [String(tab)],
          onClick: action,
        }}
      >
        <B
          className="focus"
          title={tr("项目菜单")}
          aria-label={tr("项目菜单")}
          icon={
            <img
              src="./icon.svg"
              width="36"
              height="36"
              draggable={false}
              alt=""
            />
          }
        />
      </Dropdown>
      {panel === "library" && <Library close={close} />}
      <Modal
        open={panel === "load"}
        title={tr("打开项目")}
        footer={null}
        onCancel={close}
      >
        <div className="row">
          <I
            value={q}
            placeholder={tr("搜索本地项目")}
            onChange={(e) => Q(e.target.value)}
          />
          <B onClick={load} icon={<FolderOpen />}>
            {tr("导入 JSON")}
          </B>
        </div>
        {all
          .filter((a) => a.name.includes(q))
          .map((a) => (
            <button
              className="recent row"
              key={a.id}
              onClick={() => {
                nav(lastPage(a.id), a.id);
                close();
              }}
            >
              <Pic v={a.cover ?? a.shots.find((x) => has(x.img))?.img} />
              <b>{a.name}</b>
              <span className="grow" />
              {a.shots.length}
              {english
                ? " shot" + (a.shots.length === 1 ? "" : "s")
                : " 个镜头"}{" "}
              {p.id === a.id && <Check />}
            </button>
          ))}
      </Modal>
      <Modal
        open={panel === "about"}
        title={
          <div className="aboutBrand">
            <img src="./icon.svg" alt="" width="60" height="60" />
            <div>
              {english ? "LOYO Storyboard" : "乐悦分镜"}
              <small>
                {english ? "AI video pre-production" : "AI 视频产前工具"}
              </small>
            </div>
          </div>
        }
        onCancel={close}
        footer={null}
      >
        <p className="aboutIntro">
          {english
            ? "Sketch ideas on the canvas, turn them into shots and rehearse the sequence. Keep assets and prompts close as you refine each frame."
            : "从画板上的灵感开始，把想法转成分镜，关联角色与场景，整理提示词，再用故事板放映检查节奏。"}
        </p>
        <div className="aboutLinks">
          <B
            href="https://github.com/loyo-sun/loyo-toryboard"
            target="_blank"
            rel="noopener noreferrer"
            icon={<Github size={17} />}
          >
            GitHub <ArrowUpRight size={14} />
          </B>
          <B
            href="https://loyo.work/"
            target="_blank"
            rel="noopener noreferrer"
            icon={<Globe size={17} />}
          >
            {english ? "My homepage" : "我的主页"} <ArrowUpRight size={14} />
          </B>
        </div>
        <p className="aboutStorage">
          {saved
            ? tr("数据保存在当前浏览器，请导出 JSON 备份。")
            : tr("当前数据未保存，请立即导出。")}
        </p>
      </Modal>
    </>
  );
}
async function exportBoard(p, stage) {
  let cards = [...stage.querySelectorAll("[data-id]")],
    bounds = cards.map((el) => [
      el.offsetLeft,
      el.offsetTop,
      el.offsetWidth,
      el.offsetHeight,
    ]),
    paths = [...stage.querySelectorAll("path:not(.guide),polyline")];
  for (let el of paths) {
    let b = el.getBBox();
    bounds.push([b.x, b.y, b.width, b.height]);
  }
  if (!bounds.length) return message.info(tr("画布为空"));
  let left = Math.min(...bounds.map((b) => b[0])) - 42,
    top = Math.min(...bounds.map((b) => b[1])) - 42,
    w = Math.ceil(Math.max(...bounds.map((b) => b[0] + b[2])) - left + 42),
    h = Math.ceil(Math.max(...bounds.map((b) => b[1] + b[3])) - top + 42),
    scale = Math.min(2, 14000 / w, 14000 / h, Math.sqrt(28000000 / w / h)),
    c = document.createElement("canvas");
  c.width = Math.ceil(w * scale);
  c.height = Math.ceil(h * scale);
  let g = c.getContext("2d");
  g.fillStyle = document.documentElement.classList.contains("night")
    ? "#191c23"
    : "#fbfcfd";
  g.fillRect(0, 0, c.width, c.height);
  g.scale(scale, scale);
  g.translate(-left, -top);
  g.strokeStyle = "#93a0b4";
  g.lineWidth = 2.5;
  for (let el of paths)
    g.stroke(
      new Path2D(el.getAttribute("d") || "M" + el.getAttribute("points")),
    );
  for (let [i, el] of cards.entries()) {
    let [x, y, w, h] = bounds[i],
      a = p.items.find((o) => o.id === el.dataset.id),
      image = has(a.img);
    g.save();
    g.translate(x, y);
    g.fillStyle = image ? "white" : a.color || "#fff0a7";
    g.beginPath();
    if (image || !a.shape) g.roundRect(0, 0, w, h, image ? 8 : 3);
    else if (a.shape === 1)
      g.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    else {
      let points =
        a.shape === 2
          ? [
              [w / 2, 0],
              [w, h / 2],
              [w / 2, h],
              [0, h / 2],
            ]
          : [
              [w * 0.17, 0],
              [w * 0.83, 0],
              [w, h],
              [0, h],
            ];
      points.forEach(([u, v]) => g.lineTo(u, v));
      g.closePath();
    }
    g.fill();
    if (image) {
      let m = await photo(a.img),
        hh = a.ratio ? w / evalRatio(a.ratio) : (w * 9) / 16,
        r = Math.max(w / m.width, hh / m.height);
      g.save();
      g.beginPath();
      g.rect(0, 0, w, hh);
      g.clip();
      g.drawImage(
        m,
        (w - m.width * r) / 2,
        (hh - m.height * r) / 2,
        m.width * r,
        m.height * r,
      );
      g.restore();
    }
    let t = el.querySelector(".copy");
    if (t && a.text) {
      let cs = getComputedStyle(t),
        font = a.size || 12;
      g.font =
        cs.fontStyle + " " + cs.fontWeight + " " + font + "px " + cs.fontFamily;
      g.fillStyle = a.ink || "#22262d";
      g.textBaseline = "middle";
      let r = document.createRange(),
        node = t.firstChild,
        rect = el.getBoundingClientRect(),
        ratio = rect.width / w,
        offset = 0;
      for (let ch of a.text) {
        r.setStart(node, offset);
        offset += ch.length;
        r.setEnd(node, offset);
        let b = r.getBoundingClientRect(),
          u = (b.x - rect.x) / ratio,
          v = (b.y + b.height / 2 - rect.y) / ratio;
        if (ch !== "\n") {
          g.fillText(ch, u, v);
          if (a.underline) g.fillRect(u, v + font * 0.55, b.width / ratio, 1);
        }
      }
    }
    g.restore();
  }
  c.toBlob(
    (blob) =>
      blob
        ? download(blob, p.name + tr("-白板.jpg"))
        : message.error(tr("图片生成失败")),
    "image/jpeg",
    0.95,
  );
}
boot();
