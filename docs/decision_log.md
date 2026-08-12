# Decision Log

Required for: architecture, database, API, framework selection, major refactoring,
security strategy, deployment strategy. Append entries using the template in
`docs/templates.md`.

## DEC-001

### Date
2026-07-08

### Topic
PWA Offline Support and GitHub Pages CD Automation

### Context
The application is a single-file offline survey photo layout tool. Users currently double-click `index.html` locally. Version management is manual, and distributing updates is manual.

### Alternatives Considered
1. **Manual File Distribution**: Continue distributing HTML files (e.g. via zip files or email). This has high friction and leads to users running outdated versions with bugs.
2. **Standard Web App**: Host the page on a server. Requires paid hosting and internet access, which fails when surveyors work offline in remote locations.

### Selected Solution
Deploy the app as a Progressive Web App (PWA) hosted on GitHub Pages via GitHub Actions CD.

### Reason
- **GitHub Pages**: Free, automated hosting directly tied to our Git repository branch.
- **PWA (Service Worker + Manifest)**: Once the user opens the page once, it is cached locally. The app works fully offline in remote areas without internet, but automatically checks for and downloads updates in the background when connected to the internet.

### Consequences
- Added `manifest.json`, `service-worker.js`, and PWA icons.
- Added `.github/workflows/deploy.yml` to automate deployment on git push.
- Git version control becomes the primary source of truth, removing the need for manual `ver/` backup copy-pastes.

### Future Review Conditions
Evaluate if background cache updates lead to delay in users seeing critical updates (if so, we can implement an on-update reload prompt).

## DEC-002

### Date
2026-07-08

### Topic
Hybrid Local File Version Check and BAT Updater Launcher

### Context
Surveyors still need to launch the HTML tool by opening files directly from their local directories. However, browsers strictly block local files (`file:///` protocol) from registering Service Workers or altering local files on the hard drive due to sandbox security.

### Alternatives Considered
1. **Desktop App Compilation (Tauri/Electron)**: Heavy, requires users to install an executable and manage updates, which is too complex for this single-file tool.
2. **Standard Web App Only**: Requires internet access to open, which fails remote field workers.

### Selected Solution
A hybrid solution combining:
1. **Client-Side Version Checking**: Local JS in `index.html` queries the deployed `manifest.json` on GitHub Pages to check for updates. If a new version exists, it displays a warning banner.
2. **PowerShell-based Windows BAT script (`啟動並更新.bat` + `update.ps1`)**: Downloads the latest files from the Pages site using Windows' built-in PowerShell and overwrites local files, then launches the browser.

### Reason
- **No Dependencies**: Works out-of-the-box on any Windows machine using built-in PowerShell (no Python required).
- **Safety**: Browser sandboxing is respected; JS only alerts, while the user-triggered BAT file safely updates files.
- **Convenience**: Users are notified when an update exists and can update with a single double-click.

### Consequences
- Created `啟動並更新.bat` and `update.ps1` in the root folder.
- Configured version check in `index.html` and version field in `manifest.json`.

### Future Review Conditions
Monitor if users encounter folder write permission errors when running the BAT file to overwrite the local files.

## DEC-003

### Date
2026-07-08

### Topic
Actually Implementing Update Notification (Correcting DEC-002's Consequences Record)

### Context
DEC-002 recorded "Configured version check in `index.html`" as a consequence, and
`docs/project_status.md` / `docs/change_log.md` described local version detection as
already implemented. On user inquiry, code inspection showed this was never actually
added — `index.html` had no version-comparison or update-banner logic, only the
BAT/PS1 downloader existed (which unconditionally overwrites with no version check),
and the PWA Service Worker updated its cache silently with no user-facing prompt.
This entry does not rewrite DEC-002's history; it records the correction and the
actual design now implemented.

### Alternatives Considered
1. **Leave as-is and only fix the docs**: Would resolve the documentation inaccuracy
   but leave users with no real update notice, contradicting the original intent
   behind DEC-002.
2. **Auto-reload on new Service Worker without prompting**: Simpler, but risks
   discarding in-progress unsaved edits (photos/notes only live in memory per
   `docs/project_status.md`'s Known Issues), so a silent forced reload is unsafe.

### Selected Solution
Implement real version detection and user-prompted updates on both paths:
- `file://`: compare local `APP_VERSION` against the deployed `manifest.json`
  `version` field; show a banner prompting the BAT updater only if the remote
  version is newer.
- Hosted PWA: detect an installed-but-waiting Service Worker (a genuine update, not
  first install) and show a banner with an explicit "立即更新" action that triggers
  `SKIP_WAITING` and reloads only after the user opts in.

### Reason
- **No data loss risk**: Since photos live only in memory, any update path must not
  reload/replace the page without the user's explicit action.
- **Consistency with DEC-002's intent**: DEC-002 already committed to notifying users
  of updates; this closes the gap between that intent and the actual code.

### Consequences
- `index.html`, `service-worker.js`, and `manifest.json` now contain the actual
  version-check/update-banner logic; `manifest.json` gained a `"version"` field.
- `service-worker.js` no longer calls `self.skipWaiting()` on install; it only skips
  waiting when the page explicitly requests it via `postMessage('SKIP_WAITING')`.

### Future Review Conditions
None currently; revisit if users report missing the update banner (e.g. it renders
behind other fixed-position UI) or if GitHub Pages CORS/caching ever blocks the
cross-origin `manifest.json` fetch used for the `file://` check.

## DEC-004

### Date
2026-07-08

### Topic
Scope GitHub Pages Deployment to Web-App Files Only

### Context
The deploy workflow uploaded the entire repository root (`path: '.'`) to GitHub Pages.
Because Pages is public, this served every governance/dev file (AGENTS.md, docs/,
修正紀錄.md, playbooks/, AI config, etc.) at the public site URL, not just the web app.

### Alternatives Considered
1. **Keep `path: '.'` and just delete a few files**: Reduces clutter but still
   publishes all remaining governance docs publicly, and re-clutters as new docs are
   added.
2. **Move the app into a `docs/` or `public/` subfolder and publish that**: Cleaner
   long-term, but a larger restructure that would change local `file://` usage and
   break the existing flat-folder distribution (`啟動並更新.bat` sits beside
   `index.html`).

### Selected Solution
Add a "Stage site files" step in `deploy.yml` that copies only the five web-app files
(`index.html`, `manifest.json`, `service-worker.js`, `icon-192.png`, `icon-512.png`)
into `_site/`, and upload `_site` instead of the repo root.

### Reason
- Keeps the repo's flat layout (local double-click use and the BAT updater unchanged).
- Publishes the minimum public surface; governance docs stay in the repo but off the
  public site.
- The published file URLs are identical, so `update.ps1` and the `file://` version
  check keep working without changes.

### Consequences
- Governance docs / playbooks / AI config are no longer reachable via the Pages URL.
- Any new file that must be web-served has to be added to the `cp` list in
  `deploy.yml` explicitly.

### Future Review Conditions
Revisit if the web app grows more static assets (add them to the staging step), or if
a future need arises to publish docs (e.g. a project site) — then a dedicated docs
path or branch would be preferable to widening this list.

## DEC-005

### Date
2026-08-10

### Topic
照片向量標註資料結構與 Canvas 繪製輸出架構設計 (Photo Vector Annotation Data Structure and Canvas Baking Pipeline)

### Context
需要為測量照片新增簡易繪圖標註功能（包含直線、箭頭、自由繪筆/連續線、橢圓、文字標註與顏色/粗細/透明度調整），且結果必須能在編輯卡片縮圖、即時列印預覽與 PDF 輸出中正確無損呈現。

### Alternatives Considered
1. **直接將標註繪製並破壞性覆蓋於原始照片 Image Blob**: 簡單但會破壞原始照片，且無法重設、修改或個別刪除圖形。
2. **使用第三方 Web 繪圖庫 (如 Fabric.js)**: 功能豐富但增加額外庫依賴與檔案大小，違反專案無外加依賴純離線工具之設計原則。

### Selected Solution
採用基於照片原始解析度 (Natural Resolution) 的純 JSON 向量資料結構儲存於 `photo.annotations`：
1. **向量 JSON 資料**：圖形與文字座標均相對於照片原始長寬，無損儲存且支援任意倍率縮放與繪出。
2. **SVG 互動編輯 Modal**：Modal 內以照片原始解析度為 `viewBox` 開啟 SVG 畫布，透過 Pointer Events 實作高階圖形拖曳繪製、選取移動、屬性調整與 Undo/Redo 棧佇列。
3. **Canvas Baking 動態烘焙輸出**：在 `getOutputImageUrl` 產生輸出品質快照時，依目標寬高自動將 `photo.annotations` 繪製至 Canvas 上，使縮圖、列印與 PDF 匯出無縫呈現高清晰標註。

### Reason
- **無損非破壞性**：不修改原始照片檔案，隨時可復原、編輯或清空標註。
- **純 Vanilla JS 零依賴**：完全無需任何外加第三方庫，保持 single-page 離線工具極簡架構。
- **清晰高解析輸出**：向量座標繪繪至各式輸出尺寸品質無偏位與點陣失真。

### Consequences
- `photo` 物件結構新增 `annotations` 陣列。
- `getOutputImageUrl` 在有標註時會進行 Canvas 動態繪製與快取。

### Future Review Conditions
觀察大批次照片 (100+ 張) 同時包含高密度手繪連續線標註時之 Canvas 繪製效能。

## DEC-006

### Date
2026-08-12

### Topic
照片旋轉座標映射與 SVG 畫布對齊校正 (Photo Annotation Coordinate & Rotation Transform Refactor)

### Context
在已旋轉（如 90°、180°、270°）的照片上進行標註繪製時，舊實作中 SVG 畫布未同步旋轉且 viewBox 與 Stage 外框未 100% 精準對齊，導致儲存後標註圖元與旋轉輸出圖片產生二次旋轉偏移或補白落差。

### Alternatives Considered
1. **直接將標註座標在寫入時轉為旋轉後空間**: 複雜且當使用者再次點擊「旋轉照片」按鈕時，需全面重新換算歷史所有已儲存標註圖元座標。
2. **SVG 畫布 transform 逆矩陣映射 + Unrotated 像素空間統一儲存**: 保持 `photo.annotations` 永久儲存為照片原始未旋轉空間 `(x, y)` 座標。Modal 中 SVG viewBox 依旋轉後的視覺寬高開立，並以 `<g transform="...">` 自動進行矩陣旋轉顯示；`getSvgPoint` 透過逆矩陣還原至原始像素空間。

### Selected Solution
選擇 Option 2。
- Modal 視窗內以 `.anno-stage` 之 `aspect-ratio` 與 `preserveAspectRatio="none"` 確保 SVG 與圖片 1:1 無補白覆蓋。
- SVG 內部增加 `<g id="anno-rot-group">` 容器，套用對應角度之 `rotate(deg) translate(...)` Transform，並於 `getSvgPoint()` 以逆矩陣反推回未旋轉原始座標。
- Canvas Baking 保持在未旋轉像素空間繪製標註，最終由 CSS / 列印旋轉統一驅動。

### Reason
- **單一事實來源**: `photo.annotations` 永遠為照片原始空間座標，照片任意旋轉都不需要改動已有標註資料。
- **繪與看 100% 一致**: 使用者在 Modal 視窗畫在哪裡，儲存後在縮圖、預覽與列印輸出中即完全精準重合。

### Consequences
- 修復標註圖元儲存後位置偏移與二次旋轉問題。
- 升級版本號至 1.14.2。

### Future Review Conditions
無。


