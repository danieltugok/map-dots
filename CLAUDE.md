# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static site with no build step, no framework and no npm dependencies: a decorative dot-grid world map (`index.html`) plus "find the state/country" quiz games on the same dot style. The only server-side code is a small PHP + MySQL scoreboard API. The site auto-deploys from GitHub (public repo) to Hostinger.

## Commands

```bash
php -S localhost:8000          # run locally; open http://localhost:8000
php -l api/scores.php          # syntax-check the API
node --check states.js         # syntax-check a script
```

- Use `php -S`, not `python3 -m http.server` or VS Code Live Server. Those can't run PHP, so the scoreboard shows as offline, and they serve `api/config.php` (DB credentials) as plain text.
- Opening the HTML files directly from disk works for the map and the games, but not the scoreboard.
- There is no test suite or linter in the repo. Changes have been verified by driving headless Chromium over the DevTools protocol and playing full games through the `QUIZ.inspect` hook (see below).

Release: `node tools/bump-version.mjs patch|minor|major`, then `git push --follow-tags`. The version lives only in `version.js` (`window.APP_VERSION`), which every page loads; it shows in the bottom-left footer and the console. The script also rewrites the `?v=X.Y.Z` cache-buster on the CSS/JS links in every `*.html` (a phone kept a stale `style.css` through the browser cache, service worker and CDN until this), and commits only `version.js` plus the pages, tagged `vX.Y.Z`, so commit other work first. Release after any CSS/JS change.

Regenerate map data (dependency-free Node scripts; the exact `curl` source URLs are in each script's header comment and in README.md):

```bash
node tools/build-us-states.mjs states-albers-10m.json data/us-states.js
node tools/build-br-states.mjs br-uf.json estados.json data/br-states.js
node tools/build-world.mjs countries-50m.json data   # writes all data/world-*.js and prints country counts
```

## Architecture

**Two independent canvas engines, each an IIFE with no modules:**
- `script.js`: the world map on `index.html`. It holds the land mask (base64 bitmap) and the reveal animation, plus city pins with info cards. It also looks up the visitor's location: ipwho.is first, then a time-zone fallback table.
- `states.js`: one generic quiz engine shared by every game. It knows nothing about any specific map. Each page sets `window.QUIZ` before loading it:
  - `game`: the scoreboard id.
  - `states`: `[{name, path, cx, cy, bb?}]`, where `path` is an SVG path string in the map's own coordinate space.
  - `width`, `height`: that coordinate space.
  - `small` / `smallLeft`: states that get an offshore click disc to the right or left of the map.
  - `context`: land drawn for orientation but never asked.
  - `zoom`: turns on zoom and pan.
  - `targetShift`: nudges the disc column.

**Quiz pages:**
- `states.html` (US) and `brasil.html` (Brazil) set `QUIZ` inline from their data file.
- `world.html` reads `?r=<region>`, loads `data/world-<region>.js` (which sets `window.WORLD_QUIZ`), builds `QUIZ`, then loads `states.js`. Changing the region reloads the page.

**Map data is generated, never hand-edited:**
- `data/*.js` comes from the `tools/build-*.mjs` scripts.
- World regions have their own projection and framing, built by `tools/build-world.mjs`:
  - Continents use Lambert azimuthal equal-area centred on the continent; "world" uses Equal Earth, cut at 169°W.
  - Paths use relative SVG commands, so each record carries a precomputed `bb` (bounding box). The engine computes the box itself only for absolute M/L paths.
- Region membership, display names, merges (e.g. Somaliland into Somalia) and small-country disc lists live in `CONT`, `RENAME`, `MERGE` and `MODES` in that script. Tuvalu is embedded there because the 1:50m source data lacks it.

**Scoreboard (`api/scores.php`):**
- `GET ?game=<id>` returns the top 10. `POST` saves a score after validation and a per-IP rate limit; IPs are stored only as a salted hash.
- **`GAMES` maps each game id to its exact number of questions.** A new game, or a change in a region's country count, must update it, or saves are rejected.
- Credentials live only in the git-ignored `api/config.php` (template: `api/config.sample.php`). The real file exists only on the server and locally. Never commit or print it; the repo is public.
- `api/.htaccess` blocks web access to the config and SQL files. `api/schema.sql` is the table definition.

## Engine details that span several pieces of states.js

**Rendering and memory:**
- The map is a dot grid covering the whole screen. Each dot is assigned to a state, or to context land, by `isPointInPath` on that state's `Path2D`.
- Border dots are drawn at half size.
- The canvas is redrawn only when `dirty` is set or an animation is running (`busyUntil`).
- Draw through `ctx.beginPath()` and `arc()`. **Don't create `Path2D` objects per frame.** That filled Chrome's native memory and crashed the tab with "Out of Memory". `script.js` follows the same rule.

**Coordinate spaces:**
- Map units: the data's own coordinates.
- Built/dot space: screen coordinates as of the last `build()`, kept in `bsc`/`box`/`boy`.
- The live view: `sc`/`ox`/`oy`.
- During a zoom or pan gesture, the built dots are only transformed. `build()` reruns 140 ms after the gesture pauses.
- Pointer input goes through `toBuilt()` before `stateAt()`.
- Pills are anchored in map units, so they survive a rebuild.

**Offshore discs:** they live in screen space, are drawn on an untransformed layer with a white backing, and are hit-tested in screen coordinates. Their leader lines follow the states as the map moves.

**Hit-test order (`stateAt`):**
1. The offshore disc.
2. A tiny state's own dot, within about `gap * 0.6`. Microstates sit on top of their neighbour.
3. The exact shape.
4. The nearest label dot within 14 px.

**Pointer behaviour:**
- An answer registers on `pointerup`, and only if the pointer didn't drag.
- With `zoom` on, drags pan and two-finger pinches zoom.

**Test hook:** `QUIZ.inspect.at(x, y)` returns the name under a screen point. `QUIZ.inspect.states()` returns each state's label dot (`lx`, `ly`) and disc position, for automated play-throughs. Headless Chrome drops wheel events on its very first page load, so warm it up with one navigation before testing zoom.
