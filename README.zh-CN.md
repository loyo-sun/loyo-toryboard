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
<p align="center"><strong><a href="https://loyotoryboard.vercel.app/">在线体验 ↗</a></strong> · <a href="docs/guide.md">快捷键</a> · <a href="https://github.com/loyo-sun/loyo-toryboard/issues">反馈问题</a></p>

![「海岸列车」故事板，8 个镜头，总时长 32 秒](docs/screenshots/storyboard-zh.jpg)

把零散的画面想法整理成能按时长播放的故事板，为每个镜头准备好可以直接复制的提示词。

第一次打开会进入「海岸列车」示例画板。选中图片，点击「转为分镜」，再到故事板播放，感受每个镜头停留的时间。点击画板右上角的「？」可随时回到新手指南。

## 核心功能

- **画板构思**　粘贴图片和纯文字，用曲线连接卡片，将想法直接转为分镜或资产。
- **资产复用**　为角色、场景和道具保存多张参考图，在画面内容中输入 `@` 引用资产。
- **提示词编排**　根据景别、时长、画幅和画面内容生成提示词，在任意位置补充描述，输入 `/` 检索五级提示词库。
- **节奏预演**　调整分镜顺序，按镜头时长播放故事板，用 Markdown 笔记记录修改过程。
- **项目迁移**　将整张画板导出为 JPG，或将项目和图片一起打包为 JSON。跨项目共用的提示词库可单独导入导出。

适合短片、广告和 AI 视频的前期策划。暂不提供视频渲染、多人实时协作或云端同步。项目保存在当前浏览器和域名下，**更换浏览器、切换域名或清理站点数据前，请先导出项目和提示词库。**

### 在画板上整理想法

![头脑风暴画板中的便签、连接线和参考图](docs/screenshots/canvas-zh.jpg)

### 为每个镜头准备提示词

![分镜脚本中的景别、时长、关联资产和提示词](docs/screenshots/shots-zh.jpg)

### 可选功能 · 生成镜头画面

1. 安装 Node.js 22+ 和 Codex CLI，使用支持图片生成的 ChatGPT 账号。克隆仓库后运行 `node public/loyo-codex.mjs`，或在「AI 设置」下载[本机连接服务](public/loyo-codex.mjs)，按提示登录并保持终端开启。命令末尾加 `--check` 可单独检查 CLI 会话，不发起生图。
2. 进入「AI 设置 → 连接并授权」，按浏览器提示允许本地网络访问，核对本机确认页中的站点地址后授权。授权最长 8 小时，可在当前标签页断开。
3. 在分镜中用 `@` 引用资产，检查完整提示词后点击「生成画面」。连接服务会把提示词、画幅以及引用资产的名称、类型、描述和图片发送至 Codex，消耗账号额度。成功后替换原画面，可撤销。

连接服务仅监听本机 17642 端口，允许两个正式站点和 5173 端口的本地开发站点连接。按 Ctrl+C 停止服务。自定义 CLI 路径可设置 `LOYO_CODEX_BIN`。每次生成一个镜头，请求含编码图片不超过 48 MiB。其他编辑功能无需连接服务。

## 快速开始

准备桌面浏览器、Node.js 22 或更高版本和 npm。无需数据库、API 密钥、Docker 或外部 AI 服务。

```sh
git clone https://github.com/loyo-sun/loyo-toryboard.git
cd loyo-toryboard
npm ci
npm run dev
```

打开 [本地应用](http://127.0.0.1:5173)。修改 JavaScript 后刷新页面，修改静态资源后重启开发服务。

### 试做一个镜头

1. 点击「☰ → 新建项目」，项目名填写「海岸」，保留 16:9 画幅，项目简介留空。
2. 按 **S** 新建便签，输入「列车驶入车站。」后按 **Esc**，选中便签并转为分镜。
3. 将景别设为「远景」，时长设为 5 秒。中文界面下，不添加补充词时，复制得到的提示词如下。

```text
海岸，16:9，远景，5 秒，列车驶入车站。
```

## 配置

| 项目 | 默认值 | 是否必填 | 修改位置 |
| --- | --- | --- | --- |
| 语言 | 浏览器中文时显示中文，其余显示英文 | 否 | 菜单 → 语言 |
| 风格 | 自动跟随系统 | 否 | 菜单 → 风格 |
| 项目画幅 | 16:9 | 否 | 项目设置 |
| 启动页面 | 首次进入画板，之后恢复各项目上次页面 | 否 | 切换工作区 |
| 提示词库 | 空 | 否 | 菜单 → 提示词库 |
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

感谢 [React](https://react.dev/)、[Ant Design](https://ant.design/)、[Lucide](https://lucide.dev/)、[react-markdown](https://github.com/remarkjs/react-markdown) 和 [esbuild](https://esbuild.github.io/)。欢迎通过 [GitHub Issues](https://github.com/loyo-sun/loyo-toryboard/issues) 提交建议。
