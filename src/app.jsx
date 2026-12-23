import { AISettings, GenerateButton, useImages } from "./ShotGeneration.jsx";
import { Sparkles } from "lucide-react";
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
];
const guideIntro = {
  zh: "01  菜单与帮助\n点击左上角 ☰ 新建、打开或导出项目。点击右上角 ？ 随时回到新手指南。\n双指滑动平移，捏合缩放。也可以按住空格拖动画板。",
  en: "01  Menu and help\nUse ☰ at top left to create, open or export a project. Click ? at top right to return to this guide.\nSlide two fingers to pan, pinch to zoom or hold Space and drag.",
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
      {(panel === "ai" || ai.settings) && (
        <AISettings
          english={english}
          close={() => {
            if (panel === "ai") Panel("");
            ai.show(false);
          }}
        />
      )}
      {saveContext}{" "}
      <ProjectMenu
        editing={!!draft || play >= 0}
        showGuide={() => {
          const prior = all.find(
            (item) =>
              item.guideLanguage === language &&
              item.items.some((card) => card.guideCard),
          );
          const example = prior ? { ...prior, camera: guideCamera() } : demo();
          set(
            prior
              ? all.map((item) => (item === prior ? example : item))
              : [example, ...all],
          );
          nav(0, example.id);
          refresh((v) => v + 1);
        }}
        {...{
          p,
          all,
          set,
          nav,
          open,
          tab,
          menu,
          MenuOpen,
          panel,
          Panel,
          style,
          Style,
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
       