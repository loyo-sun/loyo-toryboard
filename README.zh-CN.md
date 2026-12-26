<p align="center"><img src="public/icon.svg" width="76" alt="乐悦分镜"></p>
<h1 align="center">乐悦分镜 · LOYO Storyboard</h1>
<p align="center">在浏览器里整理参考图、拆解剧本，按镜头时长预演整支片子。</p>
<p align="center"><a href="README.md">English</a> · <strong>简体中文</strong></p>
<p align="center"><a href="https://lyfj.vercel.app/"><strong>打开乐悦分镜 ↗</strong></a> · <a href="#用-agent-生成可导入的-json">Agent 规则</a> · <a href="#备份与清除本地数据">数据备份</a> · <a href="#本地运行">本地运行</a> · <a href="https://github.com/loyo-sun/loyo-toryboard/issues">反馈问题</a></p>
<p align="center"><a href="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml"><img src="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml/badge.svg" alt="持续集成"></a> <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a></p>

![海岸列车故事板，8 个镜头共 32 秒](docs/screenshots/storyboard-zh.jpg)

乐悦分镜是面向短片、广告和 AI 视频的开源前期制作工具。画板、分镜、资产和笔记共用一个项目。调整镜头顺序或时长后，可以立即放映，检查节奏和转场。日常编辑无需 API Key。

## 先看一遍「海岸列车」

1. [打开应用](https://lyfj.vercel.app/)，点击左上角的黄色场记板，选择 **故事板**。
2. 点击任意卡片左下角的 ▶，从这一镜开始放映。点击时长暂停，把这一镜改为 5 秒，再试着读一遍旁白，看看时间是否足够。
3. 切到 **分镜脚本**，找到刚才的镜头。时长已同步，可以继续修改画面描述或补充运镜要求。

准备自己的项目时，从场记板菜单选择 **新建项目**。新项目默认使用 16:9 画幅。

## 从参考图到分镜脚本

| 工作区 | 可以做什么 |
| --- | --- |
| 头脑风暴 | 粘贴图片和文字，用连线梳理顺序。把卡片转为分镜或资产，也可以关联已有条目。 |
| 分镜脚本 | 设置镜号、景别、时长和自定义列。选择哪些字段参与提示词生成，输入 `/` 查找动作、效果和节奏。 |
| 故事板 | 拖动卡片调整顺序，选择放映时显示的字段，或隐藏文字只看画面。 |
| 资产 | 为角色、场景和道具保存多张参考图。在画面描述中输入 `@` 引用已有资产。 |
| 笔记 | 编辑 Markdown 制作笔记，用 `@` 关联角色或镜头，按列表或瀑布流浏览。 |

<details>
<summary>查看画板和分镜脚本截图</summary>

![画板上的便签、连线与参考图](docs/screenshots/canvas-zh.jpg)

![分镜脚本中的画面、时长与提示词](docs/screenshots/shots-zh.jpg)

</details>

## 用 Agent 生成可导入的 JSON

进入 **场记板 → 设置 → 提示词**，选择 **查看规则** 或 **复制规则**。这里提供两套只读的输出规范，包含字段、类型和 JSON 示例。复制时不附带当前项目内容。

| 目标 | 复制哪套规则 | 拿到 JSON 后 |
| --- | --- | --- |
| 从剧本创建完整项目 | 项目生成提示词 · `framecut` v2 | 在 **打开项目** 中导入，包含项目信息、资产、分镜和笔记。 |
| 给现有项目增加镜头 | 分镜生成提示词 · `loyo-shots` v1 | 在 **分镜脚本 → 导入 / 导出 → 导入分镜** 中预览并确认追加。保留已有镜头。 |

将规则和剧本一起发给你使用的 Agent。比如，复制分镜规则后，附上这段需求：

> 把清晨列车进站、乘客抬头、车门打开拆成三个镜头，总时长 12 秒。已有角色叫林夏，请在画面描述中用 @林夏 引用她。增加「环境音」一列。只输出符合规则的 JSON。

将返回的 JSON 对象保存为 UTF-8 编码的 `.json` 文件，按上表导入。若需要关联现有资产，请在需求中提供准确名称。**提示词库** 则用于整理每个镜头可复用的词条，可从场记板菜单单独打开。

## 设置与可选生图

点击 **场记板 → 设置**，默认打开 **项目设置**。这里可以修改名称、封面和 **统一上下文**。把贯穿全片的时代背景、光线或风格要求写在这里，默认会加入每个镜头的自动提示词。**偏好设置** 提供语言、明暗风格和本地数据管理。

要生成单张镜头画面，在 **AI 设置** 填入可信的 OpenAI Images 兼容接口地址、模型名和 API Key。服务需允许浏览器跨域请求。在分镜中选择 **生成画面**，有参考图时使用 `/images/edits`，无参考图时使用 `/images/generations`。

浏览器会直接向所选服务商发送密钥、提示词、画幅和引用的资产信息，可能产生费用。接口地址和模型保存在本地，密钥仅保存在当前标签页会话中，不随项目导出。请使用限额密钥，用完后可在 **AI 设置** 中单独清除配置。

## 备份与清除本地数据

项目保存在当前浏览器、当前站点的 IndexedDB 中。换设备、浏览器或域名时需要手动迁移。应用不提供云同步、多人实时协作或视频渲染。

> [!WARNING]
> **删除应用缓存会永久删除全部本地项目。** 请先逐个执行 **导出项目**，再单独导出 **提示词库**。确认备份可用后，进入 **设置 → 偏好设置 → 删除应用缓存**。选择取消会保留数据。确认删除会清空本站的项目、素材、笔记、自定义提示词库、偏好与 AI 配置，并重新加载已打开的乐悦分镜标签页，恢复示例项目。已导出的文件不受影响。

| 交接内容 | 推荐格式 |
| --- | --- |
| 完整项目备份 | 项目 JSON，内嵌图片。恢复时从「打开项目」导入。 |
| 跨项目提示词库 | 独立 JSON，从「提示词库」导入。 |
| 分镜审阅与交付 | PDF 或 Excel，可选择字段。回导 PDF 需使用本工具导出的原文件。 |
| 角色、场景和道具 | JSON 或 CSV，保留多张图片请选择 JSON。 |
| 整张画板 | JPG，包含视口外的内容。 |

## 常用快捷键

| 操作 | Windows / Linux | macOS |
| --- | --- | --- |
| 新建、打开、导出项目 | `Ctrl + Alt + N / O / S` | `⌘ + ⌥ + N / O / S` |
| 打开提示词库 | `Ctrl + Alt + T` | `⌘ + ⌥ + T` |
| 按上表顺序切换五个工作区 | `Ctrl + 1–5` | `⌘ + 1–5` |

如果快捷键被系统或浏览器占用，请用场记板菜单。

## 本地运行

需要 Node.js 22 或更高版本及 npm。推荐使用桌面浏览器。

```sh
git clone https://github.com/loyo-sun/loyo-toryboard.git
cd loyo-toryboard
npm ci
npm run dev
```

访问 [本地应用](http://127.0.0.1:5173/)。修改静态资源后重启开发服务。发布前依次执行格式检查、测试和构建。

```sh
npm run lint
npm test
npm run build
```

将生成的 `dist/` 目录部署到静态托管服务即可。仓库包含 [Vercel 配置](vercel.json)。应用使用 React、Ant Design 和 esbuild，日常编辑无需自建数据库或后端服务。

[贡献指南](CONTRIBUTING.md) · [更新日志](CHANGELOG.md) · [MIT 许可](LICENSE) · [作者主页](https://loyo.work/)
