<p align="center"><img src="public/icon.svg" width="84" height="84" alt="LOYO Storyboard"></p>
<h1 align="center">乐悦分镜 · LOYO Storyboard</h1>
<p align="center"><strong>AI 视频产前工具｜头脑风暴｜分镜脚本｜资源管理｜提示词管理</strong></p>
<p align="center"><a href="README.md">English</a> · 简体中文</p>
<p align="center">
  <a href="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml"><img alt="Build" src="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Version" src="https://img.shields.io/github/package-json/v/loyo-sun/loyo-toryboard">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="Node.js 22+" src="https://img.shields.io/badge/Node.js-22%2B-43853d">
  <img alt="GitHub release asset downloads" src="https://img.shields.io/github/downloads/loyo-sun/loyo-toryboard/total?label=release%20downloads">
</p>
<p align="center"><strong><a href="https://lyfj.vercel.app/">打开乐悦分镜 ↗</a></strong> · <a href="https://loyo.work/">我的主页</a> · <a href="#常用快捷键">快捷键</a> · <a href="https://github.com/loyo-sun/loyo-toryboard/issues">反馈问题</a></p>

![「海岸列车」故事板，8 个镜头，总时长 32 秒](docs/screenshots/storyboard-zh.jpg)

**第一次使用**　打开[乐悦分镜](https://lyfj.vercel.app/)，在左上角的黄色场记板菜单中选择「故事板」。点击「海岸列车」任意卡片左下角的 ▶，从这一镜开始看。点击画面内容、景别或时长即可暂停修改，修改会同步到分镜脚本。体验示例无需 API Key。

## 从构思到放映

- **头脑风暴**　把图片或纯文本粘贴到画板上，用曲线连接便签。将卡片转为分镜或资产，也能关联已有条目。
- **分镜脚本**　按镜头整理画面、景别、时长和自定义列。选择哪些字段参与自动生成提示词，或关闭自动生成。输入 `/` 可检索五级提示词库中的动作、效果和节奏。
- **资产**　为角色、场景和道具保存多张参考图。在画面内容中输入 `@` 引用资产，生成镜头画面时可一并使用。
- **故事板**　用网格卡片查看全片，拖动调整顺序。放映时横幅采用上图下文，竖幅和正方形采用左图右文。可按项目选择显示字段，也可隐藏全部文字。
- **制作笔记**　在单栏 Markdown 编辑器里记录修改意见，用 `@` 关联角色或镜头，在列表和瀑布流之间切换。

适合短片、广告和 AI 视频的前期策划。当前不提供视频渲染、多人实时协作或云端同步。

**换浏览器、换域名或清除站点数据前，请分别导出项目和提示词库。** 项目保存在当前浏览器和站点下，访问另一个域名时不会自动带过去。

### 在画板上整理想法

![头脑风暴画板中的便签、连接线和参考图](docs/screenshots/canvas-zh.jpg)

### 为每个镜头准备提示词

![分镜脚本中的景别、时长、关联资产和提示词](docs/screenshots/shots-zh.jpg)

## 导出与交接

| 用途 | 格式 | 使用说明 |
| --- | --- | --- |
| 迁移整个项目 | JSON | 内嵌图片，在「打开项目」中导入 |
| 与 AI 或其他工具交换分镜 | JSON | 先导出空模板，按模板规范填写。导入时追加到现有镜头之后 |
| 审阅、打印或交给团队编辑 | PDF、Excel | 可选导出字段，画面按比例缩放。只有本工具导出的原始 PDF 可回导，批注不会导入 |
| 复用角色与场景 | JSON、CSV | 多图资产请选 JSON，导入页可下载模板 |
| 迁移跨项目提示词库 | JSON | 从「提示词库」单独导出和导入 |
| 分享整张画板 | JPG | 包含当前视口以外的画板内容 |

在「设置 → 提示词」中可分别编辑、预览和复制项目生成提示词与分镜生成提示词。模板自动保存在当前浏览器。复制时附加项目名称、画幅、创作简述和对应的 JSON 格式，分镜提示词还会附加资产名称。

## 常用快捷键

| 操作 | Windows / Linux | macOS |
| --- | --- | --- |
| 新建项目 | `Ctrl + Alt + N` | `⌘ + ⌥ + N` |
| 打开项目 | `Ctrl + Alt + O` | `⌘ + ⌥ + O` |
| 导出项目 | `Ctrl + Alt + S` | `⌘ + ⌥ + S` |
| 提示词库 | `Ctrl + Alt + T` | `⌘ + ⌥ + T` |
| 切换五个工作区 | `Ctrl + 1–5` | `⌘ + 1–5` |

如果浏览器或系统占用了组合键，可通过左上角的项目菜单操作。

## 可选功能 · 生成镜头画面

1. 在「设置 → AI 设置」中填写可信的 OpenAI Images 兼容接口 URL（如 `https://api.openai.com/v1`）、API Key 和模型名称，保存配置。服务需支持浏览器跨域请求。
2. 在分镜中用 `@` 引用资产，点击「生成画面」。浏览器直接向服务商发送提示词、画幅和引用资产信息。有参考图时通过 `/images/edits` 上传 `image[]`，无图时调用 `/images/generations`。成功后替换画面，可撤销。
3. URL 和模型名保存在本地。密钥只保存在当前标签页会话中，不随项目导出。同源网页脚本可以读取密钥，请使用可信设备和限额密钥，用完可清除配置。服务商可能收取费用。

## 本地开发快速开始

准备桌面浏览器、Node.js 22 或更高版本和 npm。本地编辑无需数据库、Docker 或 API 密钥，仅生图需要 API 密钥。

```sh
git clone https://github.com/loyo-sun/loyo-toryboard.git
cd loyo-toryboard
npm ci
npm run dev
```

打开 [本地应用](http://127.0.0.1:5173)。修改 JavaScript 后刷新页面，修改静态资源后重启开发服务。

### 试做一个镜头

1. 点击「项目菜单 → 新建项目」，项目名填写「海岸」，保留 16:9 画幅，项目简介留空。
2. 按 **S** 新建便签，输入「列车驶入车站。」后按 **Esc**，选中便签并转为分镜。
3. 将景别设为「远景」，时长设为 5 秒。中文界面下，不添加补充词时，复制得到的提示词如下。

```text
海岸，16:9，远景，5 秒，列车驶入车站。
```

## 配置

| 项目 | 默认值 | 是否必填 | 修改位置 |
| --- | --- | --- | --- |
| 语言 | 浏览器中文时显示中文，其余显示英文 | 否 | 设置 → 偏好设置 → 语言 |
| 风格 | 自动跟随系统 | 否 | 设置 → 偏好设置 → 风格 |
| 项目画幅 | 16:9 | 否 | 设置 → 项目设置 |
| 启动页面 | 首次进入画板，之后恢复各项目上次页面 | 否 | 切换工作区 |
| 提示词库 | 内置动作、效果、节奏 | 否 | 菜单 → 提示词库 |
| 构建目录 | dist/ | 是，已配置 | scripts/build.mjs 和 vercel.json |

无需配置环境变量。详见[操作、迁移与部署指南](docs/guide.md)。

## 项目结构

画板、分镜脚本、故事板、资产和笔记共享同一份项目数据。React 负责界面交互，IndexedDB 在本地保存项目，偏好设置和独立提示词库由浏览器保存。esbuild 将应用打包成可静态托管的文件。

| 目录 | 内容 |
| --- | --- |
| `src/` | 工作区界面、画板缩放逻辑和翻译 |
| `public/` | HTML、样式与示例图片 |
| `scripts/` | 生产构建脚本 |
| `tests/` | Node.js 回归测试 |

## 开发与贡献

```sh
npm run lint
npm test
npm run build
```

依次执行格式检查、单元测试和生产构建。分支、提交和合并请求规范见[贡献指南](CONTRIBUTING.md)，版本记录见[更新日志](CHANGELOG.md)。

## 协议与致谢

采用 [MIT 协议](LICENSE)，允许商用、修改和再分发，复制或分发软件的重要部分时请保留版权和许可声明。第三方依赖遵循各自的协议。

感谢 [React](https://react.dev/)、[Ant Design](https://ant.design/)、[Lucide](https://lucide.dev/)、[Tiptap](https://tiptap.dev/)、[pdf-lib](https://pdf-lib.js.org/) 和 [esbuild](https://esbuild.github.io/)。欢迎通过 [GitHub Issues](https://github.com/loyo-sun/loyo-toryboard/issues) 提交建议。
