# Change Log Archive — 2026

> Rotated out of docs/change_log.md per AGENTS.md "Log Rotation".
> Entries below are verbatim, in original order. Do not edit.

## 2026-07-06 00:00

### Type
Docs

### Summary
Initialized governance docs (project_status / change_log / decision_log) from
`docs/templates.md`, and filled the "Project Facts" section of `AGENTS.md`.

### Files Changed
- docs/project_status.md (created)
- docs/change_log.md (created)
- docs/decision_log.md (created)
- AGENTS.md (Project Facts filled)

### Reason
AGENTS.md Bootstrap / Startup procedure requires these files; they were missing.

### Implementation Details
Created from the templates in `docs/templates.md`, content derived from the
actual repo contents (docs-only template repo, no build/test commands).

### Impact Analysis
Documentation only; no behavior change.

### Verification Result
PASS

## 2026-07-06 00:10

### Type
Docs

### Summary
Packaging playbook now requires a clean venv to lock dependencies, so only
necessary components are installed into the embeddable Python distribution.

### Files Changed
- playbooks/embeddable-python-packaging/PLAYBOOK.md
  - Step 3 rewritten: create throwaway `venv_pack`, install only the direct
    dependencies actually imported by the shipped source, `pip freeze` to
    `requirements-embed.txt`, and install into `python_embed` exclusively via
    `pip install -r requirements-embed.txt` (never by copying the dev venv or
    global site-packages, never ad-hoc installs).
  - Step 0 folder layout now includes `requirements-embed.txt`.
- playbooks/embeddable-python-packaging/references/compatibility-check.md
  - Step 1 now says to run the dependency/.pyd checks against `venv_pack`
    instead of the day-to-day development venv.

### Reason
User request: packaging must go through a venv so only necessary components
are bundled. Dev venvs and the global environment accumulate unused packages;
copying them bloats the distribution.

### Implementation Details
See PLAYBOOK.md step 3 (sub-steps 3-1 to 3-4).

### Impact Analysis
Affects future packaging sessions in any repo using this playbook; no impact
on already-shipped distributions.

### Verification Result
PASS (document review; no executable code in this repo)

## 2026-07-08 11:15

### Type
Fix

### Summary
Photo fill mode no longer crops images, and the preview layout now adapts better
to screen width with automatic preview zoom.

### Files Changed
- index.html
- docs/project_status.md
- docs/change_log.md
- 修正紀錄.md
- 專案功能.md

### Reason
User reported that photos should not be cropped when using fill mode and asked
whether the page layout could adapt to screen resolution.

### Implementation Details
- Replaced the old crop-style fill behavior by mapping fill mode to CSS
  `object-fit: fill` instead of `cover`.
- Renamed the fill option label to `填滿不裁切`.
- Added automatic preview zoom with a toggle button and resize handling.
- Added responsive desktop grid sizing and moved the single-column breakpoint
  to 1180px for narrower screens.
- Corrected `docs/project_status.md` to describe the actual survey photo app
  instead of the generic governance-template content.

### Impact Analysis
- Print preview and browser print/PDF output no longer crop photo edges in fill
  mode.
- Fill mode may change the displayed photo ratio to occupy the full frame.
- Manual preview zoom remains available; moving the slider disables auto zoom
  until the user clicks the auto button again.
- Narrow screens stack the sidebar, editor, and preview vertically.

### Verification Result
PASS
- Loaded `http://127.0.0.1:8765/index.html` through the in-app browser with no
  console errors or warnings.
- Loaded 6 mock photos and verified 2 preview pages with 6 preview images.
- Switched to `填滿不裁切` and verified preview images use `object-fit: fill`,
  not `cover`.
- Verified auto zoom was active and adjusted the preview to 65% at 1280px width.
- Temporarily tested a 760px viewport and verified the layout stacked to one
  column, toolbar became vertical, and auto zoom remained active.

## 2026-07-08 11:22

### Type
Feature

### Summary
Integrate PWA offline caching and GitHub Pages CD automation.

### Files Changed
- index.html (modified)
- manifest.json (created)
- service-worker.js (created)
- .github/workflows/deploy.yml (created)
- icon-192.png (created)
- icon-512.png (created)
- .gitignore (created)
- AGENTS.md (modified)
- docs/project_status.md (modified)
- docs/decision_log.md (modified)
- docs/change_log.md (modified)

### Reason
User requested an automated way to deploy and update the application. Deploying to GitHub Pages using GitHub Actions CD provides automatic cloud updates, while adding a Service Worker/PWA manifest guarantees that the app works fully offline when surveyors are in remote environments.

### Implementation Details
- Generated a high-quality 512x512 app logo asset using the `generate_image` tool and resized it to 192x192 using PIL.
- Implemented a PWA manifest (`manifest.json`) specifying metadata, theme colors, and icons.
- Programmed a stale-while-revalidate Service Worker (`service-worker.js`) caching all static app files to handle offline access.
- Registered the Service Worker and linked the manifest in `index.html`.
- Created a GitHub Actions workflow (`.github/workflows/deploy.yml`) to deploy root files on push.
- Initialized local git repository and made the initial commit.

### Impact Analysis
No breaking changes. Standard local file usage remains unaffected. The service worker registration only takes effect when served over HTTPS.

### Verification Result
PASS

## 2026-07-08 13:35

### Type
Feature

### Summary
Implement local file version check and Windows BAT updater launcher.

### Files Changed
- index.html (modified)
- manifest.json (modified)
- service-worker.js (modified)
- 啟動並更新.bat (created)
- update.ps1 (created)
- docs/project_status.md (modified)
- docs/decision_log.md (modified)
- docs/change_log.md (modified)

### Reason
User wanted to run the tool locally as a physical HTML file while still having the ability to auto-detect updates and update files. Since browser security prevents local HTML files from directly writing to the disk, this hybrid solution utilizes JavaScript in `index.html` to check the remote version on GitHub Pages, and a Windows batch script (`啟動並更新.bat` + `update.ps1` using native PowerShell) to safely pull updates from the cloud when triggered.

### Implementation Details
- Added version check logic in `index.html` that triggers when `location.protocol === 'file:'`.
- Designed a fixed top warning banner in `index.html` alerting the user to close the page and double-click the BAT file when a new version is found.
- Added version metadata to `manifest.json`.
- Created an ASCII-safe `啟動並更新.bat` that runs the update script.
- Created `update.ps1` to fetch all core files (`index.html`, `manifest.json`, `service-worker.js`, and icons) from GitHub Pages and overwrite the local copy, launching the application afterward.
- Removed immediate takeover `self.skipWaiting()` from the service worker install event in `service-worker.js`.

### Impact Analysis
Zero breaking changes. The update warning only triggers on local `file://` execution. Standard web-based PWA deployment remains fully intact.

### Verification Result
PASS
- Tested running `啟動並更新.bat` locally; successfully checked connection, downloaded all 5 files from GitHub Pages, and launched the browser with exit code 0.

## 2026-07-08 15:10

### Type
Feature

### Summary
Add direct jump-to-position reordering for photos in the editor list, so the user can
type a target position instead of clicking up/down arrows repeatedly.

### Files Changed
- index.html (modified)
- docs/project_status.md (modified)
- docs/change_log.md (modified)
- 修正紀錄.md (modified)
- 專案功能.md (modified)

### Reason
User requested a way to move a photo (e.g. the 10th photo) straight to a specific
position (e.g. position 1) by typing a number, rather than clicking the up/down
arrow buttons one step at a time.

### Implementation Details
- Changed the numeric order badge (`.index-badge`) in each photo card from a static
  `<div>` to an editable `<input type="number" min="1" max="{count}">`, styled to
  keep the original badge look via new `input.index-badge` CSS rules.
- Added `commitIndexJump(input)`, called from a new `focusout` listener on
  `#editor-grid` and from the existing `keydown` handler when Enter is pressed on
  the index input, both routing to a new `movePhotoTo(id, targetIndex)` function.
- `movePhotoTo` clamps the requested position into `[0, photos.length - 1]`, splices
  the photo out and reinserts it at the target index, then calls
  `recalculateNumbering()` / `renderAll()` and flashes/scrolls the moved card into
  view (mirroring the existing `movePhoto` single-step behavior).
- Non-numeric input falls back to `renderEditorList()`, which re-renders the badge
  back to the photo's actual current position.
- Existing single-step `movePhoto` (▲/▼ buttons) is unchanged and still available.

### Impact Analysis
- Only affects the photo editor list ordering UI; numbering recalculation, print
  preview, CSV export, rotation, and delete flows are unaffected since they already
  react to `state.photos` order changes.
- No change to data structures or output formats.

### Verification Result
PASS
- Loaded `http://127.0.0.1:8765/index.html` through the in-app browser (service
  worker cache cleared between reloads to avoid testing a stale cached copy).
- Loaded 10 mock photos via `addFiles`.
- Set the last photo's order input to `1` and pressed Enter: photo moved to position 1,
  full order list confirmed via `state.photos`.
- Triggered `focusout` (click-away) on an order input with value `99` (above the
  9-photo max) and confirmed the photo clamped to the last position.
- Set an order input to `0` and confirmed the photo clamped to the first position.
- Confirmed no console errors during any of the above.

## 2026-07-08 13:58

### Type
Refactor

### Summary
Clean up repository by removing non-essential files.

### Files Changed
- ver/1150626-1.html (deleted)
- ver/1150626-2.html (deleted)
- ver/1150626-3.html (deleted)
- scratch/b90_utf8.txt (deleted)
- scratch/test_syntax.js (deleted)
- docs/project_status.md (modified)
- docs/change_log.md (modified)

### Reason
User requested to delete non-essential files from the GitHub repository. Old manual HTML backup files under `ver/` are redundant now that Git version control is initialized, and temporary developer logs under `scratch/` are no longer needed.

### Implementation Details
- Staged and removed `ver/` and `scratch/` directories using `git rm -r`.
- Committed and pushed deletions to the GitHub repository.

### Impact Analysis
No impact on application logic or deployment pipelines.

### Verification Result
PASS
- Confirmed files are removed from the working tree and the remote GitHub repository is updated successfully.

## 2026-07-08 14:00

### Type
Refactor

### Summary
Delete 1150623.B90 test file.

### Files Changed
- 1150623.B90 (deleted)
- docs/change_log.md (modified)

### Reason
User requested to delete the `1150623.B90` test file to further clean the repository.

### Implementation Details
- Staged and removed `1150623.B90` using `git rm`.
- Committed and pushed deletion to the GitHub repository.

### Impact Analysis
No impact on application logic or deployment pipelines.

### Verification Result
PASS
- Confirmed file is removed from the working tree and the remote GitHub repository is updated successfully.

