<h1 align="center">LOYO Storyboard · 乐悦分镜</h1>
<p align="center"><strong>Turn scattered ideas into a timed storyboard and copy-ready prompts for AI video.</strong></p>
<p align="center">English · <a href="README.zh-CN.md">简体中文</a></p>
<p align="center">
  <a href="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml"><img alt="Build" src="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Version" src="https://img.shields.io/github/package-json/v/loyo-sun/loyo-toryboard">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="Node.js 22+" src="https://img.shields.io/badge/Node.js-22%2B-43853d">
  <img alt="GitHub release asset downloads" src="https://img.shields.io/github/downloads/loyo-sun/loyo-toryboard/total?label=release%20downloads">
</p>
<p align="center"><strong><a href="https://loyotoryboard.vercel.app/">Open the live demo ↗</a></strong> · <a href="docs/guide.md">Keyboard shortcuts</a> · <a href="https://github.com/loyo-sun/loyo-toryboard/issues">Report an issue</a></p>

![Coastal Train storyboard with eight shots and a 32-second runtime](docs/screenshots/storyboard.jpg)

Your first visit opens the **Coastal Train** example on the canvas. Select the photo and turn it into a shot. Switch to **Storyboard** and press play to see how long each image stays on screen. Click **?** on the canvas to return to the guide.

## What you can do

- **Sketch a story.** Paste images or plain text, connect cards and convert a card into a shot or an asset without retyping it.
- **Keep references close.** Attach several images to a character, location or prop. Type `@` in the shot description to link it.
- **Compose prompts.** Shot size, duration, aspect ratio and description feed the generated text. Insert your own phrases between generated parts or use `/` to search a reusable five-level library.
- **Check pacing.** Reorder shots, play the storyboard and use Markdown notes to record changes against specific shots.
- **Take the work with you.** Export the entire canvas as JPG or a project as JSON with embedded images. Export the shared prompt library separately.

Use this for planning short films, ads and AI video sequences before generation. Rendering video, multi-user editing and cloud sync are outside its scope. Projects live in the current browser profile and site origin. **Export before switching browsers, changing domains or clearing site data.**

### Connect ideas on the canvas

![Connected notes and a reference photo on the brainstorming canvas](docs/screenshots/canvas.jpg)

### Prepare a prompt for each shot

![Shot list showing framing, duration, linked assets and prompts](docs/screenshots/shots.jpg)

### Optional shot image generation

1. In **AI settings**, enter a trusted OpenAI Images compatible base URL (for example `https://api.openai.com/v1`), API key and model name. Save settings. The endpoint must support browser CORS.
2. Mention assets with `@` and click **Generate** on a shot. The browser sends the prompt, aspect ratio and mentioned asset details directly to the provider. Shots with reference images use `/images/edits` and multipart `image[]`. Other shots use `/images/generations`. The result replaces the shot image and can be undone.
3. URL and model are stored locally. The key stays in tab session storage and is excluded from project exports. Browser scripts on this origin can access it. Use a limited key on a trusted device and clear settings after use. Provider fees may apply.

## Quick start

Use a desktop browser and Node.js 22+ with npm. Editing requires no database, Docker or API key. Only image generation requires an API key.

```sh
git clone https://github.com/loyo-sun/loyo-toryboard.git
cd loyo-toryboard
npm ci
npm run dev
```

Open [localhost:5173](http://127.0.0.1:5173). Refresh after editing JavaScript. Restart the development server after changing static files.

### Make one shot

1. Choose **☰ → New project**. Name it `Coast`, keep `16:9` and leave the brief empty.
2. Press **S**, type `A train enters the station.` and press **Esc**. Select the note and convert it to a shot.
3. Set the shot size to **Wide** and the duration to **5** seconds. With the English UI and no extra phrases, the copied prompt reads

```text
Coast, 16:9, Wide, 5 s, A train enters the station.
```

## Configuration

| Setting | Default | Required | Where to change it |
| --- | --- | --- | --- |
| Language | Chinese for zh locales, English otherwise | No | ☰ → Language |
| Theme | System | No | ☰ → Theme |
| Project aspect ratio | 16:9 | No | Project settings |
| Startup view | Canvas, then last view per project | No | Switch workspaces |
| Prompt library | Empty | No | ☰ → Prompt library |
| Build output | dist/ | Yes, supplied | scripts/build.mjs and vercel.json |

There are no required environment variables. See the [workflow, migration and deployment guide](docs/guide.md).

## Architecture

The React app edits a single project shared across the canvas, shot list, storyboard, assets and notes. IndexedDB stores projects locally. Browser storage also holds preferences and the independent prompt library. esbuild bundles the UI for static hosting.

| Path | Purpose |
| --- | --- |
| `src/` | React workspaces, camera math and translations |
| `public/` | HTML, styles and the example image sheet |
| `scripts/` | Static production build |
| `tests/` | Node.js regression tests |

## Development

```sh
npm run lint
npm test
npm run build
```

These commands check formatting, run the unit tests and build `dist/`. See [Contributing](CONTRIBUTING.md) for branch, commit and pull request conventions and [Changelog](CHANGELOG.md) for release notes.

## License and credits

[MIT](LICENSE) permits commercial use, modification and redistribution. Keep the copyright and permission notices with copies or substantial portions. Third-party dependencies retain their own licenses.

Built with [React](https://react.dev/), [Ant Design](https://ant.design/), [Lucide](https://lucide.dev/), [react-markdown](https://github.com/remarkjs/react-markdown) and [esbuild](https://esbuild.github.io/). Questions and feedback are welcome in [GitHub Issues](https://github.com/loyo-sun/loyo-toryboard/issues).
