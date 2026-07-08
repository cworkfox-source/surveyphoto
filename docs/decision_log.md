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
