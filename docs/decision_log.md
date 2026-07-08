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
