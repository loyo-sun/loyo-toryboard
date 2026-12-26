<p align="center"><img src="public/icon.svg" width="76" alt="LOYO Storyboard"></p>
<h1 align="center">LOYO Storyboard · 乐悦分镜</h1>
<p align="center">Gather references, break a script into shots and play through the timing in your browser.</p>
<p align="center"><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a></p>
<p align="center"><a href="https://lyfj.vercel.app/"><strong>Open LOYO Storyboard ↗</strong></a> · <a href="#generate-importable-json-with-an-agent">Agent rules</a> · <a href="#back-up-or-reset-local-data">Backups</a> · <a href="#run-locally">Run locally</a> · <a href="https://github.com/loyo-sun/loyo-toryboard/issues">Report an issue</a></p>
<p align="center"><a href="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml"><img src="https://github.com/loyo-sun/loyo-toryboard/actions/workflows/ci.yml/badge.svg" alt="CI"></a> <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a></p>

![Eight shots from Coastal Train with a total runtime of 32 seconds](docs/screenshots/storyboard.jpg)

LOYO Storyboard is an open-source pre-production tool for short films, ads and AI video. The canvas, shot list, storyboard, assets and notes share one project. Change the order or duration of a shot, then play the sequence to check the pacing. Editing works without an API key.

## Try Coastal Train

1. [Open the app](https://lyfj.vercel.app/), click the yellow clapperboard in the upper left and choose **Storyboard**.
2. Press ▶ on any card to start playback there. Click the duration to pause, set the shot to five seconds and read a line of narration aloud. Does it fit?
3. Switch to **Shot list**. The new duration is already there. Refine the action or add camera directions.

When you are ready to start your own sequence, choose **New project** from the clapperboard menu. New projects default to 16:9.

## From references to a shot list

| Workspace | What you can do |
| --- | --- |
| Canvas | Paste images and text, connect ideas, then convert cards into shots or assets. You can also link cards to existing entries. |
| Shot list | Set shot numbers, framing, duration and custom columns. Choose which fields build a prompt. Type `/` to search actions, effects and pacing cues. |
| Storyboard | Drag cards to reorder shots. Choose which fields appear during playback or hide the text to focus on the frames. |
| Assets | Keep multiple references for each character, location or prop. Type `@` in a shot description to link an asset. |
| Notes | Write production notes in Markdown, mention characters or shots with `@` and browse a list or masonry layout. |

<details>
<summary>See the canvas and shot list</summary>

![Connected notes and reference images on the canvas](docs/screenshots/canvas.jpg)

![Shot list with frames, durations and prompts](docs/screenshots/shots.jpg)

</details>

## Generate importable JSON with an agent

Open **Clapperboard → Settings → Prompts**. Choose **View rules** or **Copy rules**. Each read-only set of instructions specifies the fields, types and an example JSON object. The copied rules contain no data from your current project.

| Goal | Rules to copy | Where to import |
| --- | --- | --- |
| Start a complete project from a script | Project generation prompt · `framecut` v2 | Use **Open project** to load project details, assets, shots and notes. |
| Add shots to an existing sequence | Shot generation prompt · `loyo-shots` v1 | Use **Shot list → Import / Export → Import shots**. Preview and append the shots after the existing sequence. |

Send the rules to your agent along with your script. For example, after copying the shot rules, add this brief:

> Create three shots lasting 12 seconds in total. A train arrives at dawn, a passenger looks up, then the doors open. Use @Lin in the description to reference my existing character Lin. Add a Sound column. Return only JSON that follows the supplied rules.

Save the returned object as a UTF-8 `.json` file and import it using the table above. Include exact asset names in your brief when you want to reference existing assets. The separate **Prompt library** in the clapperboard menu stores reusable phrases for individual shots.

## Settings and optional image generation

**Clapperboard → Settings** opens **Project settings** first. Edit the title, cover and **Shared context**. Use this field for setting, lighting or style directions that apply across shots. Each automatically generated prompt includes this context by default. **Preferences** controls the language, theme and local data.

To generate a still frame, enter a trusted OpenAI Images compatible base URL, model name and API key in **AI settings**. The endpoint must allow browser requests via CORS. Generate a frame from a shot. The app uses `/images/edits` with reference images and `/images/generations` without them.

Your browser sends the key, prompt, aspect ratio and referenced asset details directly to the provider. Charges may apply. The URL and model stay in local storage. The key stays in the current tab session and is excluded from project exports. Use a limited key and clear it separately in **AI settings** when finished.

## Back up or reset local data

Projects live in IndexedDB for the current browser profile and site origin. Moving to a different device, browser or domain requires a manual transfer. The app does not provide cloud sync, real-time collaboration or video rendering.

> [!WARNING]
> **Deleting the app cache permanently removes all local projects.** Use **Export project** for each project and export the **Prompt library** separately. Verify your backups before opening **Settings → Preferences → Delete app cache**. Cancel keeps your data. Confirming removes projects, assets, notes, custom prompts, preferences and AI settings for this site. Open storyboard tabs reload with the demo project. Files you already exported are unaffected.

| What to share or preserve | Format |
| --- | --- |
| Full project backup | Project JSON with embedded images. Restore via **Open project**. |
| Shared prompt library | Separate JSON file. Restore from **Prompt library**. |
| Shot list for review | PDF or Excel with selected fields. PDF re-import requires the original file exported by this app. |
| Characters, locations and props | JSON or CSV. Choose JSON to preserve multiple images. |
| Entire canvas | JPG including content outside the viewport. |

## Keyboard shortcuts

| Action | Windows / Linux | macOS |
| --- | --- | --- |
| New, open or export project | `Ctrl + Alt + N / O / S` | `⌘ + ⌥ + N / O / S` |
| Open prompt library | `Ctrl + Alt + T` | `⌘ + ⌥ + T` |
| Switch workspaces in the order listed above | `Ctrl + 1–5` | `⌘ + 1–5` |

Use the clapperboard menu if your browser or operating system captures a shortcut.

## Run locally

Use Node.js 22 or later and npm. A desktop browser is recommended.

```sh
git clone https://github.com/loyo-sun/loyo-toryboard.git
cd loyo-toryboard
npm ci
npm run dev
```

Visit [the local app](http://127.0.0.1:5173/). Restart the development server after editing static assets. Before publishing, check formatting, run the tests and build the app.

```sh
npm run lint
npm test
npm run build
```

Publish the generated `dist/` directory to a static host. The repository includes a [Vercel configuration](vercel.json). The app uses React, Ant Design and esbuild. Editing requires no separate database server or backend.

[Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [MIT license](LICENSE) · [Author](https://loyo.work/)
