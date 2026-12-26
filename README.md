<p align="center"><img src="public/icon.svg" width="84" height="84" alt="LOYO Storyboard"></p>
<h1 align="center">LOYO Storyboard · 乐悦分镜</h1>
<p align="center"><strong>Plan shots, build prompts and play through your story before generating video.</strong></p>
<p align="center">English · <a href="README.zh-CN.md">简体中文</a></p>
<p align="center">
  <a href="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml"><img alt="Build" src="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Version" src="https://img.shields.io/github/package-json/v/loyo-sun/loyo-toryboard">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="Node.js 22+" src="https://img.shields.io/badge/Node.js-22%2B-43853d">
  <img alt="GitHub release asset downloads" src="https://img.shields.io/github/downloads/loyo-sun/loyo-toryboard/total?label=release%20downloads">
</p>
<p align="center"><strong><a href="https://lyfj.vercel.app/">Open LOYO Storyboard ↗</a></strong> · <a href="https://loyo.work/">My homepage</a> · <a href="#keyboard-shortcuts">Keyboard shortcuts</a> · <a href="https://github.com/loyo-sun/loyo-toryboard/issues">Report an issue</a></p>

![Coastal Train storyboard with eight shots and a 32-second runtime](docs/screenshots/storyboard.jpg)

**Try it in your browser.** [Open the app](https://lyfj.vercel.app/), click the yellow clapperboard at the top left and choose **Storyboard**. Press ▶ on any *Coastal Train* card to start there. Click the description, shot size or duration to pause and edit the shot. Changes carry over to the shot list. The example needs no API key.

## From idea to playback

- **Canvas.** Paste images or plain text, connect notes with curves and turn a card into a shot or asset. You can also link it to an existing item.
- **Shot list.** Plan framing, timing and custom fields. Choose which fields build the prompt or turn automatic composition off. Type `/` to search a five-level library of actions, effects and pacing.
- **Assets.** Keep multiple references for each character, scene or prop. Type `@` in a description to link the asset and include it in optional image generation.
- **Storyboard.** Drag cards to reorder the grid. During playback, captions appear below landscape frames and beside portrait or square frames. Choose which fields to display per project, or hide all text.
- **Production notes.** Write in a single Markdown editor, mention characters or shots with `@` and browse summaries in a list or masonry layout.

Use LOYO Storyboard to plan short films, ads and AI video sequences. Video rendering, live collaboration and cloud sync are outside its scope.

**Export the project and prompt library separately before changing browsers, switching domains or clearing site data.** Projects stay in the current browser profile and site origin.

### Connect ideas on the canvas

![Connected notes and a reference photo on the brainstorming canvas](docs/screenshots/canvas.jpg)

### Prepare a prompt for each shot

![Shot list showing framing, duration, linked assets and prompts](docs/screenshots/shots.jpg)

## Export and handoff

| Goal | Format | What to know |
| --- | --- | --- |
| Move the whole project | JSON | Images are embedded. Import the file from **Open project** |
| Exchange shots with an AI assistant or another tool | JSON | Start with the blank template and follow its field rules. Imports append shots in file order |
| Review, print or edit a shot list | PDF, Excel | Select columns and preserve image proportions. Only original PDFs exported by the app can be re-imported. Annotations are excluded |
| Reuse characters and scenes | JSON, CSV | Choose JSON for multiple images. Templates are available in the import dialog |
| Move the shared prompt library | JSON | Export and import it separately from **Prompt library** |
| Share a canvas snapshot | JPG | Includes content outside the viewport |

In **Settings → Prompts**, edit, preview or copy a full project JSON prompt or a shot list JSON prompt. Templates are saved in this browser. Copying adds the current brief, project name, aspect ratio and file format. Shot prompts also include asset names.

## Keyboard shortcuts

| Action | Windows / Linux | macOS |
| --- | --- | --- |
| New project | `Ctrl + Alt + N` | `⌘ + ⌥ + N` |
| Open project | `Ctrl + Alt + O` | `⌘ + ⌥ + O` |
| Export project | `Ctrl + Alt + S` | `⌘ + ⌥ + S` |
| Prompt library | `Ctrl + Alt + T` | `⌘ + ⌥ + T` |
| Switch workspaces | `Ctrl + 1–5` | `⌘ + 1–5` |

If the browser or OS reserves a shortcut, use the clapperboard menu at the top left.

## Optional shot image generation

1. In **Settings → AI settings**, enter a trusted OpenAI Images compatible base URL (for example `https://api.openai.com/v1`), API key and model name. Save settings. The endpoint must support browser CORS.
2. Mention assets with `@` and click **Generate** on a shot. The browser sends the prompt, aspect ratio and mentioned asset details directly to the provider. Shots with reference images use `/images/edits` and multipart `image[]`. Other shots use `/images/generations`. The result replaces the shot image and can be undone.
3. URL and model are stored locally. The key stays in tab session storage and is excluded from project exports. Browser scripts on this origin can access it. Use a limited key on a trusted device and clear settings after use. Provider fees may apply.

## Quick start for local development

Use a desktop browser and Node.js 22+ with npm. Editing requires no database, Docker or API key. Only image generation requires an API key.

```sh
git clone https://github.com/loyo-sun/loyo-toryboard.git
cd loyo-toryboard
npm ci
npm run dev
```

Open [localhost:5173](http://127.0.0.1:5173). Refresh after editing JavaScript. Restart the development server after changing static files.

### Make one shot

1. Choose **Project menu → New project**. Name it `Coast`, keep `16:9` and leave the brief empty.
2. Press **S**, type `A train enters the station.` and press **Esc**. Select the note and convert it to a shot.
3. Set the shot size to **Wide** and the duration to **5** seconds. With the English UI and no extra phrases, the copied prompt reads

```text
Coast, 16:9, Wide, 5 s, A train enters the station.
```

## Configuration

| Setting | Default | Required | Where to change it |
| --- | --- | --- | --- |
| Language | Chinese for zh locales, English otherwise | No | Settings → Preferences → Language |
| Theme | System | No | Settings → Preferences → Theme |
| Project aspect ratio | 16:9 | No | Settings → Project settings |
| Startup view | Canvas, then last view per project | No | Switch workspaces |
| Prompt library | Built-in actions, effects and pacing | No | Menu → Prompt library |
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

Built with [React](https://react.dev/), [Ant Design](https://ant.design/), [Lucide](https://lucide.dev/), [Tiptap](https://tiptap.dev/), [pdf-lib](https://pdf-lib.js.org/) and [esbuild](https://esbuild.github.io/). Questions and feedback are welcome in [GitHub Issues](https://github.com/loyo-sun/loyo-toryboard/issues).
