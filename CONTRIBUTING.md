# Contributing to LOYO Storyboard

Start from the latest `main` and use a short branch name such as `fix/canvas-zoom` or `feat/shot-filter`. For a large change, open an [issue](https://github.com/loyo-sun/loyo-toryboard/issues) to discuss the workflow first.

1. Install Node.js 22 or newer and run `npm ci`.
2. Run `npm run dev`. The development server rebuilds the JS bundle when you refresh. Restart it after changing files under `public/`.
3. Keep English and Chinese UI labels in sync. Add a regression test when changing behavior.
4. Run `npm run lint`, `npm test` and `npm run build`.
5. For changes to storage, export and reopen a disposable project with a note, linked shot and local image. Check that the image still loads. Never attach real customer projects or credentials.

Use a short imperative commit subject with a prefix such as `fix:`, `feat:` or `docs:`. In the pull request, describe the user-facing change, list the checks you ran and include before/after screenshots for visual changes. Call out any changes to saved data or JSON compatibility.

Issues and pull requests in English or Chinese are welcome.
