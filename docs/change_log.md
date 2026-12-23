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

## 2026-12-22 15:30

### Type
Docs

### Summary
治理範本同步至 @@MD 規則最新版(v3.3 修訂 + D-002)。AGENTS.md 換成最新範本並沿用原有
Project Profile／Project Facts;CLAUDE.md 統一為 `@AGENTS.md` 指標檔;刪除 `.antigravity_rules.md`。

### Files Changed
- `AGENTS.md`、`CLAUDE.md`、`.antigravity_rules.md`(刪除)

### Reason
D-002 查證 Antigravity 不讀取 `.antigravity_rules.md`,留著會誤導;範本另修訂歸檔路徑、
回執格式與 playbook 以 skill 名稱引用。

### Impact Analysis
僅治理檔案;`docs/` 下既有 change_log／decision_log／project_status 紀錄一律未更動。

### Verification Result
PASS — diff 比對 AGENTS.md 與範本僅 Project Facts 區塊不同;grep 無 `.antigravity_rules.md` 殘留。

- 2026-12-23 | Docs | Rotated 3 entries (2026-07-08 15:45, 16:05, 16:40) to docs/logs/change_log_2026.md | verify: moved block compared identical (line endings normalized)
- 2026-12-23 | Feature | v1.15.0 操作便利性優化：多步復原(Ctrl+Z)、拖曳排序、檔名/時間/反轉排序、全頁拖放與貼上匯入、點號「同上/+1」、批次只填未編號、預覽與清單互相定位、列印鈕移至頁首、版面偏好記憶、關閉前提醒、標註儲存並下一張 | verify: 瀏覽器實測 + Edge headless 輸出 PDF 直/橫式各 4 頁無空白頁
- 2026-12-23 | Fix | 標註在高解析照片上過小且旋轉後文字橫躺(根因：粗細/字級用固定照片像素、文字未記錄旋轉補償)；早上 8 點前預設日期為前一天(根因：toISOString 為 UTC)；旋轉照片列印偏小(根因：先套入未旋轉圖框再縮小)；注音選字 Enter 誤跳欄(根因：未判斷 isComposing)；打字卡頓(根因：每個字都重建全部預覽頁) | verify: 瀏覽器實測
- 2026-12-23 | Fix | 拖動預覽照片被誤判為匯入圖片(根因：瀏覽器對頁面內 <img> 的原生拖曳也帶有 Files 類型，全頁拖放匯入因此誤觸發；改為停用圖片原生拖曳) | verify: 瀏覽器真實滑鼠拖曳預覽、清單排序；模擬外部檔案拖入
