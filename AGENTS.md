# AGENTS.md — Universal AI Governance Template (v2.1)

Single source of truth for ALL AI coding agents (Claude Code, Antigravity, Codex, Cursor, ...).
Tool-specific files (`CLAUDE.md`, `.antigravity_rules.md`) only point here. Never duplicate rules.

This template is project-agnostic. Copy it into any repo unchanged; the agent fills in
project specifics by reading the project's own spec documents (see Bootstrap).

## Bootstrap (first session in a new project)

Run once when "Project Facts" below is empty or missing:

1. Locate and read the project spec, in this order:
   `docs/spec*.md` → `docs/requirements*.md` → `README.md` → any file the user names.
2. Fill in the "Project Facts" section of THIS file from the spec and the actual codebase.
   Verify commands by running them where possible; do not guess.
3. If no spec exists or commands cannot be determined, ASK the user — never invent facts.
4. Create `docs/project_status.md`, `docs/change_log.md`, `docs/decision_log.md`
   from `docs/templates.md` if missing, and log the initialization in the change log.

## Project Facts (agent-maintained — keep under 15 lines)

<!-- FILLED BY AGENT DURING BOOTSTRAP. Update whenever it drifts from reality. -->
- Spec source: `專案功能.md` and `修正紀錄.md`
- Stack: HTML/CSS/JS (Single-page offline tool, PWA enabled)
- Build: N/A
- Test: N/A
- Lint / Format: N/A
- Dev server: N/A (Run locally by opening `index.html` or deployed to GitHub Pages)
- Key directories: `playbooks/` (reusable playbooks), `docs/` (status/change/decision logs + templates), `.github/workflows/` (CI/CD)

## Startup (before any task)

1. Read `docs/project_status.md` (current state).
2. Read `docs/decision_log.md` (never undo intentional design decisions).
3. Read the **last 10 entries** of `docs/change_log.md` only — do not load the whole file.
4. If any of these files is missing, create it from `docs/templates.md`.

Never assume project state from memory or conversation history. Documentation in the
repo is the context source; a fresh session must be able to continue without loss.

## While Working

- Prefer incremental changes over large refactors.
- Verify structural changes against `docs/decision_log.md` first.
- Bug fix: identify root cause → fix → verify. Record root cause, affected files,
  verification method, and remaining risks in the change log entry.
- Refactor: confirm behavior is unchanged, assess compatibility/migration impact,
  and document old vs. new design + risks (decision_log + change_log).

## Completion (MANDATORY after any code change)

1. Update `docs/project_status.md` — reflect actual implementation; remove obsolete info.
2. Append ONE entry per task to `docs/change_log.md` (append-only; never rewrite history).
3. Update `docs/decision_log.md` **only** for: architecture / database / API /
   framework selection / security strategy / deployment strategy / major refactoring.
4. If the spec or project understanding changed, update "Project Facts" above.
5. End the session with this report:

```
Task Summary:
Files Modified:
Documents Updated:
Tests Performed:
Known Risks:
Recommended Next Steps:
```

A task is NOT complete until documentation is updated and the report is provided.
Code without documentation is incomplete.

## Source of Truth Priority

1. Actual source code
2. Project spec documents
3. docs/decision_log.md
4. docs/project_status.md
5. docs/change_log.md
6. Conversation context

On conflict: verify source code first, then fix the documentation.

## Hard Rules

- NEVER delete or rewrite change_log / decision_log history.
- NEVER remove documentation silently or modify records without explanation.
- No undocumented shortcuts, hidden dependencies, or magic values.
- Any file created/deleted/renamed, feature added/removed, or API/DB/architecture
  change requires a documentation update. No exceptions.

## Reusable Playbooks

Cross-project, tool-agnostic playbooks live under this template repo's
`playbooks/` folder (same location as this file). Check this list before
solving a problem from scratch — someone may have already worked out the
gotchas. Read the referenced `PLAYBOOK.md` in full before acting on it.

- **Packaging a Python script for distribution to non-technical users,
  or avoiding antivirus false-positives on a compiled exe** (Nuitka,
  PyInstaller, "打包成exe被防毒誤判", Trend Micro/趨勢科技 flagging a
  program) → `playbooks/embeddable-python-packaging/PLAYBOOK.md`

<!-- Add new entries here as playbooks are created. One line + path per playbook. -->
