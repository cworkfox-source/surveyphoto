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
