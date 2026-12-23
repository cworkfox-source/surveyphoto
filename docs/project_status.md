# Project Overview

## Current Version
1.15.0 (2026-12-23)

## Project Goals
Provide a single-file, offline browser tool for arranging survey photos,
editing point numbers and notes, previewing print pages, and exporting through
the browser print/PDF workflow.

## Core Features
- Batch import JPG, PNG, and WebP photos.
- Photo drawing & annotation tool: interactive SVG drawing modal for drawing lines, arrows, polylines, ellipses, and text with custom color, stroke width, and opacity controls, plus undo/redo history.
- Vector annotations are automatically baked onto output images for live preview, print, and PDF export.
- Drag-and-drop photo import with page-navigation prevention.
- Case name and survey date metadata for page headers and footers.
- Automatic point numbering from a base point number, with manual override and reset.
- Batch auto-numbering tool: given a starting point number and photos-per-point count,
  one click fills every photo's base point number in list order, auto-incrementing per
  group while preserving the prefix and zero-padding width.
- Multi-step undo (Ctrl+Z) for list, numbering, text, rotation, and saved annotations.
- Per-photo note editing, ordering (drag handle, up/down, direct jump-to-position via
  the numbered order badge, or sort by file name / file time / reverse), 90-degree rotation, single delete, and clear all.
- A4/A3 paper size, portrait/landscape orientation, and 2/4/6 photos per page.
- Photo display modes: original ratio and fill without cropping.
- Output quality modes: original, clear, and standard, backed by browser-local JPEG cache for converted modes.
- Live print preview with auto zoom, manual zoom slider, scroll, and drag-pan.
- Browser print/PDF export.
- CSV export.
- Single-page application (`index.html`) using HTML5, CSS, and Vanilla JS.
- PWA offline caching via Service Worker.
- Dynamic layout presets (A4/A3, portrait/landscape, 2/4/6 photos per page).
- B90 survey data helper layout parser.
- Automatic CD deployment to GitHub Pages via GitHub Actions.
- Local HTML execution update check: compares the local `APP_VERSION` against the
  deployed `manifest.json` version on GitHub Pages when run via `file://`, and shows
  a fixed top banner prompting the user to run the BAT updater if a newer version exists.
- PWA in-browser update prompt: when served over http(s), detects an updated Service
  Worker install and shows a banner with an "立即更新" button that activates the new
  worker and reloads the page.
- Windows batch updater launcher (`啟動並更新.bat` + `update.ps1` using native PowerShell).

## Completed Features
- Fixed two blocking bugs left from the half-finished photo annotation feature: a
  missing closing `</div>` had nested `#anno-modal` inside the hidden `#guide-modal`,
  making the annotation modal permanently invisible; and the editor list thumbnail
  used the raw photo image instead of the annotation-baked output, so saved
  annotations never appeared on the photo card (2026-08-10).
- Added manifest configuration, service worker caching, and meta links to enable fully offline PWA operations (2026-07-08).
- Set up local git repository and initialized GitHub Actions `.github/workflows/deploy.yml` deployment script (2026-07-08).
- Created `啟動並更新.bat` and `update.ps1` for local folder auto-updates (2026-07-08).
- Cleaned up the repository by removing redundant `ver/` (historical backups) and `scratch/` (temporary development files) directories (2026-07-08).
- Added direct jump-to-position reordering: the photo order badge is now an editable
  number input; typing a target position and pressing Enter (or moving focus away)
  moves the photo straight to that position instead of stepping one slot at a time (2026-07-08).
- Implemented actual local (`file://`) version detection against the deployed
  `manifest.json`, and a Service-Worker update-available banner for the hosted PWA;
  the earlier changelog entries describing this as already done were inaccurate —
  only the BAT/PS1 downloader existed in `index.html` until now (2026-07-08).
- Removed the demo/sample photo generator (the "載入 6 張示範照片" button and its
  mock-SVG-photo data) per user request (2026-07-08).
- Added a sidebar "批次自動點號" (batch auto-numbering) tool that fills base point
  numbers across all photos from a start value and photos-per-point count, matching
  the field habit of taking a fixed 2–3 photos per control point (2026-07-08).
- Repository/deploy cleanup: removed the unrelated Python packaging playbook
  (`playbooks/`), the superseded `ai_rules.md`, and the per-machine `.claude/`
  preview config (now gitignored); scoped `deploy.yml` to publish only the web-app
  files so governance docs no longer go public; and re-encoded the PWA icons
  (icon-512 was mislabeled 1024px → resized to 512px + palette-quantized 530K→52K,
  icon-192 52K→12K) (2026-07-08).

## Features In Development
(none)

## Planned Features
(none)

## Known Issues
- Photos and case data live only in memory; reloading loses them (a leave-page warning is shown).
  Only layout preferences are kept, in `localStorage`.

## Technical Architecture
- Single offline `index.html` file containing HTML, CSS, and JavaScript.
- No build step, package manager, or external runtime dependency for normal use.
- Browser Object URLs are used for imported images and generated output-quality cache.
- Canvas is used only for local JPEG conversion in non-original output modes.
- B90 import uses `TextDecoder` with UTF-8 first and Big5 fallback.

## Data Structure
- Runtime `state.projectSettings`: paper size, orientation, photos per page, image fit mode, output quality.
- Runtime `state.projectMeta`: case name and survey date.
- Runtime `state.photos`: imported photo records with source URL, original file, point fields, note, rotation, and output cache.
- Runtime `state.b90Text`: imported or manually edited B90 text.

## API Structure
N/A. The app is a browser-only local tool and does not expose a network API.

## Deployment Process
Open `index.html` directly in a modern browser, or serve the folder through a local HTTP server for verification.
For the hosted PWA, pushing to `main` triggers `.github/workflows/deploy.yml`, which
stages only the web-app files (`index.html`, `manifest.json`, `service-worker.js`,
`icon-192.png`, `icon-512.png`) into `_site/` and publishes that to GitHub Pages —
governance docs and dev tooling are intentionally excluded from the public site.

## Dependencies
No application dependencies. Verification may use a local Python HTTP server and browser automation.

## Future Roadmap
- Add persistent local save/load for work sessions.
- Consider direct PDF generation only if browser print settings become a recurring blocker.
