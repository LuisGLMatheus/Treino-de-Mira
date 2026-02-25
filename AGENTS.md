# AGENTS.md

## Cursor Cloud specific instructions

This is a **static HTML/CSS/JS project** (3D aim trainer game using Three.js via CDN). There is no package manager, no build tool, and no backend.

### Running the app

Start any static HTTP server from the workspace root. Example:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in Chrome.

### Key caveats

- **Three.js is loaded from CDN** (`unpkg.com/three@0.158.0`). Internet access is required on first load; the browser may cache it afterward.
- **No lint/test/build commands exist.** There is no `package.json`, no CI pipeline, and no automated test suite. Validation is done manually in the browser.
- **All persistence uses `localStorage`** (keys: `aimtrainer_records`, `aimtrainer_stats`, `aimtrainer_unlocked`). No database or backend needed.
- **WebGL required.** The game uses Three.js WebGL rendering. Headless environments without GPU/WebGL support will not render the 3D scene.

### Project structure

See `README.md` for details. The entire app is 4 files: `index.html`, `css/style.css`, `js/game.js`, and `README.md`.
