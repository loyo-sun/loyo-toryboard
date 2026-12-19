# From a canvas to a portable project

[English overview](../README.md) · [中文首页](../README.zh-CN.md)

## Try it without touching your own work

Click **?** on the canvas to open the example project. Select the photo, convert it to a shot and open the shot list. Double-click the row to change duration and framing. Open the storyboard to play the sequence. Return to your own project through **☰ → Open project**.

点击画板右上角的 **？** 打开示例项目。选中图片，转为分镜。双击分镜行调整时长和景别，在故事板里播放。通过 **☰ → 打开项目** 返回自己的项目。

## Keyboard and trackpad

| Key | English | 中文 |
| --- | --- | --- |
| Ctrl / ⌘ + N | New project | 新建项目 |
| Ctrl / ⌘ + O | Open project | 打开项目 |
| Ctrl / ⌘ + S | Export project JSON | 导出项目 JSON |
| Ctrl / ⌘ + T | Prompt library | 提示词库 |
| V / H | Select / pan | 选择 / 平移 |
| Space + drag | Temporarily pan | 临时平移 |
| S / P | Add a note / image | 便签 / 图片 |
| Q / W / E / R | Square, circle, diamond, trapezoid | 方形、圆形、菱形、梯形 |
| L / Esc | Link cards / exit | 链接卡片 / 退出 |
| Delete / Backspace | Delete selection, or text while editing | 删除选中卡片，编辑时删除文字 |
| Ctrl or ⌘ + Z / Shift + Z with the same modifier | Undo / redo | 撤销 / 重做 |
| Ctrl or ⌘ + 1–5 | Canvas, shots, storyboard, assets, notes | 画板、分镜、故事板、资产、笔记 |

Scroll the mouse wheel up or down to zoom at the pointer. On Mac, use ⌘ with +, = or −, or hold ⌘ while scrolling. On Windows use Ctrl. Use two fingers to pan and pinch to zoom. If the browser intercepts N or T, add Alt (Option on Mac) or use the top-left menu.

鼠标滚轮向上放大、向下缩小，以光标为中心。Mac 可使用 ⌘ 配合 +、= 或 −，也可按住 ⌘ 滚动。Windows 使用 Ctrl。触摸板双指滑动平移，捏合缩放。若浏览器占用 N 或 T 组合键，可同时按住 Alt（Mac 上为 Option），或使用左上角菜单。

## Moving between devices or domains

Export the project on the original site and open its JSON on the destination site. The file contains a project and a dictionary of embedded images. Export the independent prompt library separately. Treat both files as private if they contain confidential work. Verify the imported data before clearing browser storage.

在原站点导出项目，在新站点打开 JSON。文件包含项目及内嵌的图片字典。提示词库独立导入和导出。涉及保密素材时请妥善保管这两份文件。清理浏览器数据前先确认能正常恢复。

## Deployment

Build with `npm ci && npm run build`. Serve the contents of `dist/` over HTTPS. Keep the HTML, stylesheet, sample image and JavaScript together. For Vercel, import the repository at its root. The build and output settings are in [vercel.json](../vercel.json). No server functions or environment variables are required.

运行 `npm ci && npm run build`，通过 HTTPS 托管整个 `dist/` 目录。Vercel 可直接导入仓库根目录，构建和输出配置见 [vercel.json](../vercel.json)，无需服务端函数或环境变量。
