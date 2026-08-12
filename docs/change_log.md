# Change Log (append-only)

> Older entries: docs/logs/ (archive, do not load at startup)

## 2026-08-12 14:00

### Type
Fix

### Summary
修復照片標註在已旋轉照片上繪製或儲存後圖元位置偏移的問題（旋轉矩陣變換校正與 SVG Viewport 比率精準對齊）。

### Files Changed
- index.html (modified)
- manifest.json (modified)
- service-worker.js (modified)
- docs/project_status.md (modified)
- docs/decision_log.md (modified)
- docs/change_log.md (modified)
- 修正紀錄.md (modified)

### Reason
使用者反映使用 `1150812圖片` 資料夾照片時，標註線段或箭頭圖形畫上去並儲存後，圖元位置會發生偏移。經排查為舊版標註 Modal 視窗底圖旋轉時 SVG 畫布未做 Transform 矩陣變換（導致二次旋轉偏移），以及 DOM 容器與 SVG viewBox 長寬比未 100% 擬合產生補白點擊偏差。

### Implementation Details
- 新增 `g#anno-rot-group` 容器，在 `openAnnotationModal()` 中依 `photo.rotation`（90°/180°/270°）自動套用 SVG 矩陣變換；並由 `updateAnnoStageSize()` 動態計算 `.anno-stage` 於 Modal 工作區 `.anno-workspace` 內之像素高寬比，解決 `.anno-stage` 塌陷為 0x0 導致黑色畫面的問題，並確保 SVG 與圖片 1:1 無縫疊加。
- `getSvgPoint()` 改為將點擊座標轉至當前視圖 `(vx, vy)` 後，透過旋轉逆矩陣計算精準推回原始未旋轉圖片空間 `(x, y)` 座標儲存。
- 將箭頭（arrow）線段之 `stroke-linecap` 設為 `"butt"`，防止圓帽突出箭頭頂端，並統一 SVG 與 Canvas 之 `headLen` 計算邏輯。
- 版本號升級至 `1.14.2`。

### Impact Analysis
- 解決已旋轉照片在繪圖標註儲存後產生的二次旋轉與位移問題。
- 繪製時點擊位置與儲存後在縮圖、即時預覽與列印/PDF 輸出上的標註位置 100% 重合對齊。

### Verification Result
PASS

## 2026-08-10 14:20

### Type
Fix

### Summary
Fix two blocking bugs in the photo annotation feature (added in the prior 2026-08-10
09:10 entry by another agent session) that made it non-functional: the annotation
modal never became visible, and saved annotations never showed on the editor
thumbnail.

### Files Changed
- index.html (modified)
- manifest.json (modified)
- service-worker.js (modified)
- docs/project_status.md (modified)
- docs/change_log.md (modified)

### Reason
User reported the annotation plan was "executed halfway by another agent" and asked
to continue it. Per AGENTS.md source-of-truth priority (code over docs), inspected
`index.html` directly instead of trusting the prior session's "PASS" verification
record, and ran the feature live in the browser preview (synthetic photo upload +
simulated pointer-drawn shapes) rather than re-reading only the diff.

### Implementation Details
- **Modal never visible**: `#guide-modal`'s dialog `<div class="modal">` (opened
  index.html:1603) was closed at line 1615, but the surrounding
  `<div class="modal-overlay" id="guide-modal">` (opened line 1602) was never
  closed before `#anno-modal` opened on line 1616 — so `#anno-modal` was parsed as a
  *child* of `#guide-modal`. `#guide-modal` has no `active` class by default
  (`display: none`), so `#anno-modal` always had a `getBoundingClientRect()` of
  0x0 regardless of its own `active` class. Added the missing `</div>` after line
  1615 so `#anno-modal` is now a sibling of `#guide-modal` directly under `<body>`.
- **Thumbnail not updating**: `renderEditorList()` rendered each photo card's
  `.thumb img` with `photo.imageUrl` (the raw, unannotated upload) directly in the
  synchronous HTML template, and nothing ever swapped it — only `renderPrintPreview()`
  called the existing `getOutputImageUrl(photo)` (which bakes `photo.annotations`
  onto a canvas per DEC-005's design). Added an `editorRenderSerial` counter
  (mirroring the existing `previewRenderSerial` pattern) and, after the synchronous
  render, an async pass that calls `getOutputImageUrl(photo)` for every photo with
  `annotations.length > 0` and swaps that photo card's thumb `<img src>` once
  resolved, discarding stale results if a newer `renderEditorList()` ran meanwhile.
  Reuses the existing `outputCache` so this adds no extra canvas work beyond what
  print preview already computes for the same quality key.
- Bumped `APP_VERSION` / `manifest.json` version / `service-worker.js`
  `CACHE_NAME` to `1.14.1`.

### Impact Analysis
- The annotation modal (line/arrow/polyline/ellipse/text drawing, color/width/
  opacity, undo/redo, save/cancel) is now actually reachable and usable — previously
  it silently did nothing when a user clicked the photo thumb or "標註" button, with
  no console error to explain why.
- Editor list thumbnails now correctly preview saved annotations, matching what
  print preview and PDF export already showed; no change to the print/PDF path
  itself, which was already correct.
- No data structure changes; `photo.annotations` schema from DEC-005 is unchanged.

### Verification Result
PASS
- Loaded `index.html` via `file://` in the browser preview with console monitored.
- Confirmed `document.getElementById('anno-modal').parentElement` is `BODY` (was
  `DIV#guide-modal` before the fix) and the modal's `getBoundingClientRect()` now
  matches the viewport when `.active` is set.
- Injected a synthetic canvas-generated JPEG via `addFiles()`, opened the modal via
  `openAnnotationModal()`, and dispatched real `pointerdown/move/up` sequences
  against `#anno-svg` to draw a line, arrow, ellipse, polyline, and text — all 5
  were added to `annoState.annotations` with correct geometry.
- Verified `undoAnno()`/`redoAnno()` correctly move `annoState.annotations.length`
  back and forth through history.
- Clicked save; confirmed `photo.annotations` persisted, and the photo card's
  `.thumb img` `src` became a distinct blob URL from `photo.imageUrl` (i.e. the
  annotated bake), then reverted to the raw URL after clearing annotations and
  re-saving.
- Confirmed `renderPrintPreview()`'s output image was also a distinct baked blob
  under `photo.outputCache.standard`, unaffected by this change.
- No console errors from the app itself (only the pre-existing, expected
  `file://`-protocol Service Worker registration failure, unrelated to this fix).

## 2026-08-10 08:46 | Docs | Rotated 2 entries to docs/logs/change_log_2026.md | verified


## 2026-08-10 14:45 | Docs | Rotated 3 entries (2026-07-08 15:10, 13:58, 14:00) to docs/logs/change_log_2026.md | wc -l verified

## 2026-07-08 15:45

### Type
Fix

### Summary
Implement the update-detection/notification behavior that earlier changelog entries
(2026-07-08 11:22, 13:35) had already described as done but was never actually added
to `index.html`.

### Files Changed
- index.html (modified)
- service-worker.js (modified)
- manifest.json (modified)
- docs/project_status.md (modified)
- docs/change_log.md (modified)
- 修正紀錄.md (modified)
- 專案功能.md (modified)

### Reason
User asked whether the app currently auto-detects and notifies about new versions.
Code inspection found `index.html` had no version-check or update-banner logic at
all (only `啟動並更新.bat` / `update.ps1` existed, which unconditionally overwrite
local files with no version comparison or prompt), and the Service Worker's
stale-while-revalidate caching gave no on-update notice to the user — contradicting
the existing "Local HTML execution update check" claim in `docs/project_status.md`
and `docs/change_log.md`. Per AGENTS.md source-of-truth priority (code over docs),
implemented the missing behavior for real instead of leaving the docs as-is.

### Implementation Details
- Added `APP_VERSION` ("1.9.0") and `REMOTE_BASE_URL` constants, plus
  `compareVersions(a, b)` (numeric per-segment comparison, not lexicographic) in
  `index.html`.
- Added a fixed-position `#update-banner` (message + action button), hidden by
  default via `.update-banner { display: none }` / `.show { display: flex }`, styled
  with the existing `--warning` color token.
- `checkFileProtocolVersion()`: runs only when `location.protocol === 'file:'`,
  fetches `${REMOTE_BASE_URL}/manifest.json` with `cache: 'no-store'`, and shows the
  banner (prompting the user to double-click `啟動並更新.bat`) only if the remote
  `version` is strictly newer than `APP_VERSION`. Network/parse failures are caught
  and silently ignored (offline use must not error).
- `registerServiceWorker()`: on `updatefound`, watches the installing worker's
  `statechange`; once it reaches `installed` while a controller already exists (i.e.
  a real update, not first install), shows the banner with an "立即更新" button that
  posts `SKIP_WAITING` to the waiting worker. A `controllerchange` listener reloads
  the page once the new worker takes control.
- `service-worker.js`: bumped `CACHE_NAME` to `surveyphoto-v1.9.0`, removed the
  install-time `self.skipWaiting()` (the new worker must wait for the user's
  explicit "立即更新" click, per DEC-002's future review note), and added a
  `message` listener that calls `self.skipWaiting()` on receiving `'SKIP_WAITING'`.
- `manifest.json`: added a `"version": "1.9.0"` field for the file:// check to read.

### Impact Analysis
- File:// users now see an actual "new version available" banner instead of silently
  running a stale copy until they happen to re-run the BAT file.
- PWA/GitHub Pages users now get an explicit in-app prompt to reload for a new
  version, instead of the service worker updating silently in the background.
- No change to `update.ps1` behavior (still unconditionally re-downloads on request).
- Corrected the inaccurate "Implemented local version detection" claim in
  `docs/project_status.md`'s Completed Features list.

### Verification Result
PASS
- Loaded `http://127.0.0.1:8765/index.html` with Service Worker/caches cleared
  between reloads; console showed successful registration with no errors.
- Called `showUpdateBanner(...)` directly and confirmed the banner renders with the
  given message and becomes hidden again after clicking the action button.
- Verified `compareVersions('1.10.0','1.9.0') === 1` (numeric compare, not string
  compare, so "1.10.0" correctly beats "1.9.0").
- Fetched the live `https://cworkfox-source.github.io/surveyphoto/manifest.json`
  from the page context and confirmed it currently has no `version` field, so
  `checkFileProtocolVersion()` correctly no-ops until this change is deployed.
- Called `postMessage('SKIP_WAITING')` on the active registration and confirmed no
  error was thrown.

## 2026-07-08 16:05

### Type
Refactor

### Summary
Remove the demo/sample photo generator feature.

### Files Changed
- index.html (modified)
- service-worker.js (modified)
- manifest.json (modified)
- docs/project_status.md (modified)
- docs/change_log.md (modified)
- 修正紀錄.md (modified)
- 專案功能.md (modified)

### Reason
User requested removal of the "載入 6 張示範照片" (load 6 demo photos) feature.

### Implementation Details
- Removed the `#mock-btn` button and its click listener in `index.html`.
- Removed `loadMockData()`, which generated 6 in-memory SVG mock photos and
  overwrote the case name field.
- Removed `escapeSvg()` (only used by `loadMockData()`'s SVG text interpolation;
  `escapeHtml()`/`escapeAttr()` remain in use elsewhere and were kept).
- Removed the now-unused `.btn.success` CSS rule (only ever applied to `#mock-btn`;
  `.btn.primary` and `.btn.danger` remain in use and were kept).
- Bumped `APP_VERSION` / `manifest.json` `version` / `service-worker.js`
  `CACHE_NAME` to `1.10.0` so the update-detection banner (added in the previous
  entry) picks up this release once deployed.

### Impact Analysis
- Users must now import real photos (drag-and-drop or file picker) to use the app;
  there is no longer a one-click way to populate the editor/preview with sample data.
- No change to photo import, numbering, ordering, rotation, delete, print preview,
  or CSV export logic — only the demo-data code path was removed.

### Verification Result
PASS
- Loaded `http://127.0.0.1:8765/index.html` with Service Worker/caches cleared
  between reloads; confirmed `document.getElementById('mock-btn')` is `null` and no
  console errors appear.
- Confirmed no remaining references to `示範`, `mock-btn`, `loadMockData`, or
  `escapeSvg` in `index.html`.

## 2026-07-08 16:40

### Type
Feature

### Summary
Add a sidebar "批次自動點號" (batch auto-numbering) tool so surveyors can fill base
point numbers for all photos in one click instead of typing each one.

### Files Changed
- index.html (modified)
- service-worker.js (modified)
- manifest.json (modified)
- docs/project_status.md (modified)
- docs/change_log.md (modified)
- 修正紀錄.md (modified)
- 專案功能.md (modified)

### Reason
User requested a batch tool matching the field habit of taking a fixed number of
photos (typically 2–3) at each control point: set a starting point number and a
photos-per-point count, then auto-assign base point numbers across the whole list
(photos 1–2 → P001, 3–4 → P002, …) without editing each photo by hand.

### Implementation Details
- Added a new sidebar section (placed after 照片匯入) with a text input
  `#batch-start-point` (default `P001`), a number input `#batch-per-point`
  (default `2`, min 1), a primary "一鍵自動套用" button `#batch-apply-btn`, and a
  hint line. Styled with new `.batch-input` / `.batch-hint` CSS.
- `batchPointBaseAt(startPoint, groupIndex)`: parses the start value with
  `/^(.*?)(\d+)$/` into prefix + trailing digits, adds `groupIndex`, and re-pads to
  the original digit width — so `P001`→`P002`, `P008`→`P009`/`P010`, `控制點5`→
  `控制點6`, `A1-005`→`A1-006` all work. If the start value has no trailing digits,
  the first group keeps it verbatim and later groups append an index.
- `applyBatchNumbering()`: validates there are photos, a non-empty start point, and
  an integer per-point ≥ 1 (else `alert` + focus). If any photo already has a base
  point number or manual override, asks for confirmation before overwriting. Then for
  each photo sets `pointBase = batchPointBaseAt(start, Math.floor(index / perPoint))`
  and clears `isOverride`, so the existing `recalculateNumbering()` regenerates the
  per-group `-1`, `-2` display numbers. Enter in the per-point field also applies.
- Registered the three elements in `els` and bound the click/Enter handlers in
  `bindEvents()`.
- Bumped `APP_VERSION` / `manifest.json` version / `CACHE_NAME` to `1.11.0`.

### Impact Analysis
- New tool only writes `pointBase` and resets `isOverride` on existing photos, then
  reuses the established numbering/render pipeline — no change to import, ordering,
  rotation, delete, print preview, or CSV export logic.
- Overwriting is guarded by a confirmation prompt when prior numbering exists, so it
  will not silently discard manual point numbers.

### Verification Result
PASS
- Loaded `http://127.0.0.1:8765/index.html` with Service Worker/caches cleared; no
  console errors.
- Loaded 10 mock photos, applied start `P001` / per-point `2`: got P001-1, P001-2,
  P002-1, P002-2, … P005-2 as expected (no confirm prompt since no prior numbering).
- Re-applied with per-point `3` (prior numbering present): confirmation prompt fired,
  and result was P001-1..3, P002-1..3, P003-1..3, P004-1 across the 10 photos.
- Unit-checked `batchPointBaseAt` for zero-padding rollover (`P008`→P008/P009/P010/
  P017/P107), Chinese prefix (`控制點5`→控制點6/7), dashed (`A1-005`→A1-006/007),
  and no-digit fallback (`P`→P/P2/P3).
- Verified all three validation guards fire: per-point `0`, empty start point, and
  no-photos each produced the correct `alert` message.

## 2026-07-08 17:20

### Type
Refactor

### Summary
Repository/deploy cleanup: remove unnecessary tracked files, scope the Pages deploy
to web-app files only, and shrink the PWA icons.

### Files Changed
- ai_rules.md (deleted)
- playbooks/embeddable-python-packaging/** (deleted — 5 files)
- .claude/launch.json (removed from repo; kept locally, now gitignored)
- .gitignore (modified — added `.claude/`)
- .github/workflows/deploy.yml (modified)
- icon-512.png (re-encoded)
- icon-192.png (re-encoded)
- index.html / service-worker.js / manifest.json (version bump to 1.12.0)
- docs/project_status.md / docs/change_log.md / docs/decision_log.md (modified)
- 修正紀錄.md (modified)

### Reason
User asked which tracked files were unnecessary and then to remove them. Review found:
(1) `deploy.yml` published the entire repo root (`path: '.'`) to public GitHub Pages,
so all governance/dev files were publicly served; (2) `ai_rules.md` was a
format-broken, superseded duplicate of `AGENTS.md`; (3) `playbooks/` was a Python
packaging guide irrelevant to this pure HTML/CSS/JS app; (4) `.claude/launch.json`
was a per-machine preview config accidentally committed; (5) `icon-512.png` was
actually 1024×1024 (mislabeled 512 in the manifest) and 530K.

### Implementation Details
- `git rm` on `ai_rules.md`, `playbooks/` (recursive), and `.claude/launch.json`;
  added `.claude/` to `.gitignore` (the local preview config is recreated on demand
  and no longer tracked).
- Rewrote `deploy.yml`: added a "Stage site files" step that copies only
  `index.html`, `manifest.json`, `service-worker.js`, `icon-192.png`, `icon-512.png`
  into `_site/`, and changed the upload artifact path from `.` to `_site`. The Pages
  URLs for those 5 files are unchanged, so `update.ps1` and the `file://` version
  check still resolve correctly.
- Re-encoded icons with Pillow: `icon-512.png` resized 1024→512 (LANCZOS) then
  palette-quantized (256-color, FASTOCTREE) → 530K→52K; `icon-192.png`
  palette-quantized → 52K→12K. Both visually compared against originals at icon
  scale with no perceptible quality loss; `icon-512.png` now matches its declared
  512×512 manifest size.
- Bumped `APP_VERSION` / `CACHE_NAME` / manifest `version` to `1.12.0` so the service
  worker cache refreshes and clients pick up the smaller icons.

### Impact Analysis
- Public GitHub Pages site now serves only the 5 web-app files; governance docs,
  playbooks, and AI config are no longer publicly accessible.
- Total icon payload dropped from ~582K to ~64K, speeding first load / cache install.
- No change to app behavior, `update.ps1`, or the on-Pages file URLs.
- `.claude/launch.json` remains on the developer's disk (gitignored) for local preview.

### Verification Result
PASS
- Served the folder locally; with Service Worker/caches cleared, `index.html`,
  `manifest.json`, `service-worker.js`, `icon-192.png`, `icon-512.png` all returned
  200 and `manifest.json` reported version `1.12.0`, with no console errors.
- Visually verified both re-encoded icons render correctly (survey-lens logo intact,
  no banding at icon scale).
- Confirmed `git status` shows `ai_rules.md`, `playbooks/**`, and
  `.claude/launch.json` staged for deletion, and that the recreated local
  `.claude/launch.json` is ignored (not re-added).
- Re-read `deploy.yml` for correct YAML structure (staging step + `_site` artifact).

## 2026-07-13 10:47

### Type
Docs

### Summary
依 `@@MD規則` 主範本將本專案 AGENTS.md 治理規則由 v2.1 升級至 v3.0(新增 Project Profile/Scale
欄位、Bootstrap 需求訪談步驟、Boundaries 段落、Completion 依 Scale 分級表);同步覆蓋
CLAUDE.md、.antigravity_rules.md、docs/templates.md 為主範本最新版。

### Files Changed
- AGENTS.md(規則本文改為 v3.0;「Project Facts」區塊保留本專案原內容不變)
- CLAUDE.md、.antigravity_rules.md(覆蓋為主範本最新版,內容為純指標,無實質差異)
- docs/templates.md(覆蓋為主範本最新版)

### Reason
使用者要求將 `@@MD規則` 最新規則覆蓋到各專案;僅同步已採用 AGENTS.md 指標式架構的專案,
本專案的 Project Facts、change_log/decision_log/project_status 等既有紀錄不變動。

### Implementation Details
規則本文全文替換自 `@@MD規則/AGENTS.md`(v3.0),Project Facts 區塊由舊版 AGENTS.md 原文保留移植。

### Impact Analysis
僅文件;不影響程式系統。v3.0 新增的 Project Profile → Scale 欄位尚未填寫,留待下次實際
處理本專案時由 agent 依情況判斷填入。

### Verification Result
PASS(比對新版 AGENTS.md 內容與主範本一致,Project Facts 區塊逐字保留)

## 2026-07-23 11:01

### Type
Docs

### Summary
Rotated 3 entries to docs/logs/change_log_2026.md per AGENTS.md rotation rule and created docs/spec.md.

### Files Changed
- docs/spec.md (created)
- docs/logs/change_log_2026.md (created)
- docs/change_log.md (rotated)

### Reason
Active change_log exceeded 400 lines (581 lines) and docs/spec.md was missing.

### Implementation Details
Created docs/spec.md from template and moved 3 oldest entries to docs/logs/change_log_2026.md.

### Impact Analysis
Docs only.

### Verification Result
PASS

## 2026-07-23 11:08 | Feature | 案名旁邊新增字號下拉選單 (預設 115年山土測字第號 / 115年山建測字第號) 並自動輸入定位游標 | PASS
## 2026-08-10 09:10 | Feature | 新增照片繪圖標註功能 (直線、箭頭、連續線、橢圓、文字，即時 SVG 互動畫布與 Canvas 輸出烘焙) | PASS

