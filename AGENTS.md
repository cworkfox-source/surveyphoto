# AGENTS.md — Universal AI Governance Template (v3.1)

Single source of truth for ALL AI coding agents (Claude Code, Antigravity, Codex, Cursor, ...).
Tool-specific files (`CLAUDE.md`, `.antigravity_rules.md`) only point here. Never duplicate rules.

This template is project-agnostic. Copy it into any repo unchanged; the agent fills in
project specifics by reading the project's own spec documents (see Bootstrap).

## Project Profile (set once at bootstrap)

- Scale: `solo-small` | `solo-large` | `team`   <!-- controls documentation strictness, see Completion -->
- Spec file: `docs/spec.md`                      <!-- mandatory; created by Bootstrap if missing -->

## Bootstrap (first session in a new project)

Run when "Project Facts" below is empty, or when `docs/spec.md` is missing.

### Step 0 — Requirements Interview (when spec is missing or goals are unclear)

If `docs/spec.md` does not exist, OR the user's stated goal is vague
(e.g. "幫我做一個抓資料的工具" without input/output/acceptance criteria):

**Do NOT start coding. Do NOT invent requirements. Interview the user first.**

Ask in the user's language, ONE ROUND at a time, max 3 questions per round,
prefer multiple-choice options over open questions. Cover, in this order:

1. **目標**:這個專案完成後,你會用它做什麼?一句話描述。
2. **輸入/輸出**:資料從哪裡來(檔案/網站/API)?最終產物是什麼(檔案格式/畫面/報表)?
3. **驗收條件**:怎樣算「做完了」?請給至少 1 個可實際驗證的條件。
4. **明確排除**:有什麼是這個專案「不做」的?(防止過度工程)
5. **環境限制**:執行環境(OS)、不能安裝的東西、機敏資料限制。
6. **規模判定**:單人小工具 / 單人長期專案 / 多人協作?(填入 Project Profile 的 Scale)

Stop asking as soon as items 1–3 are answered clearly; items 4–6 may be filled
with marked assumptions (`[假設]` prefix) that the user can correct later.

Then: create `docs/spec.md` from the template in `docs/templates.md`,
show it to the user for confirmation, and only proceed after confirmation.

### Step 1 — Fill Project Facts

1. Read `docs/spec.md` (now guaranteed to exist).
2. Fill in the "Project Facts" section of THIS file from the spec and the actual codebase.
   **Verify every command by actually running it. Record the full command WITH flags**
   (e.g. `pytest tests/test_scraper.py -v`, not just `pytest`). Never guess.
3. If a command cannot be determined or verified, ASK the user — never invent facts.
4. Create `docs/project_status.md`, `docs/change_log.md`, `docs/decision_log.md`
   from `docs/templates.md` if missing, and log the initialization in the change log.
5. (Optional, recommended for hand-over safety) Create a 5-line `README.md`:
   one-sentence purpose + "See docs/spec.md and AGENTS.md". Nothing more.

## Project Facts (agent-maintained — keep under 15 lines)

<!-- FILLED BY AGENT DURING BOOTSTRAP. Update whenever it drifts from reality. -->
- Spec source: `專案功能.md` and `修正紀錄.md`
- Stack: HTML/CSS/JS (Single-page offline tool, PWA enabled)
- Build: N/A
- Test: N/A
- Lint / Format: N/A
- Dev server: N/A (Run locally by opening `index.html` or deployed to GitHub Pages)
- Key directories: `playbooks/` (reusable playbooks), `docs/` (status/change/decision logs + templates), `.github/workflows/` (CI/CD)

## Boundaries

- **NEVER**: force push; rewrite git history; print, log, or hardcode any API key,
  password, or personal data; run deploy/publish commands inside an agent session;
  delete or rewrite change_log / decision_log history (moving entries verbatim
  to `docs/logs/` per the Log Rotation rule is archiving, NOT deletion, and is
  allowed).
- **ASK FIRST**: delete files; add a third-party dependency; change database schema
  or file formats other tools depend on; any action outside the repo directory.
- **ALWAYS**: after code changes, run the Test command from Project Facts;
  state clearly when a change was NOT verified.

## Startup (before any task)

Progressive loading — do not read everything every session:

1. Read the **"Current State TL;DR"** block (max 5 lines) at the top of
   `docs/project_status.md`. Read the full file only if the task requires it.
2. Read `docs/decision_log.md` **titles only** — extract them mechanically
   (`grep -E '^## ' docs/decision_log.md`), do NOT load the whole file into
   context. Open a full entry only when the current task touches that area.
   Never undo intentional design decisions.
3. Read the **active** `docs/change_log.md` in full. This is cheap because
   the Log Rotation rule below keeps the active file bounded (≤ ~400 lines).
   **NEVER read the archive files under `docs/logs/`** unless the task
   explicitly requires history older than the active log; when it does,
   locate the relevant archive by filename year and read only that file.
4. **Rotation check**: if `wc -l < docs/change_log.md` exceeds 400, run the
   Log Rotation procedure below BEFORE starting the task.
5. If any of these files is missing, create it from `docs/templates.md`.

Never assume project state from memory or conversation history. Documentation in the
repo is the context source; a fresh session must be able to continue without loss.

## Log Rotation (archive ≠ delete)

Keeps the active `docs/change_log.md` small enough to read in full every
session, while preserving history forever in archive files.

- **Trigger**: active `docs/change_log.md` exceeds **400 lines**
  (verify with `wc -l < docs/change_log.md`; checked at Startup step 4).
- **Action**: move ALL entries except the **newest 10** into
  `docs/logs/change_log_<YYYY>.md`, where `<YYYY>` is the year of the moved
  entries (create the folder/file if missing; if moved entries span years,
  split them into one archive file per year). Append to the end of the
  archive, keeping original order.
- **Mechanical move only**: archived entries must remain **byte-identical** —
  no editing, summarizing, merging, or reordering. Rotation relocates
  history; it never rewrites it.
- **Pointer line**: the active file's header must contain
  `> Older entries: docs/logs/ (archive, do not load at startup)`.
- **Record it**: log the rotation itself as a 1-line change_log entry
  (e.g. `YYYY-MM-DD | Docs | Rotated N entries to docs/logs/change_log_2026.md | wc -l verified`).
- **Scope**: applies to `change_log.md` ONLY. `decision_log.md` is never
  rotated — its titles are the permanent index and must stay in one file.
  `project_status.md` does not accumulate (obsolete content is removed, not
  appended), so it needs no rotation.

## While Working

- Prefer incremental changes over large refactors.
- Verify structural changes against `docs/decision_log.md` first.
- Bug fix: identify root cause → fix → verify. Record root cause, affected files,
  verification method, and remaining risks in the change log entry.
- Refactor: confirm behavior is unchanged, assess compatibility/migration impact,
  and document old vs. new design + risks (decision_log + change_log).
- If the task conflicts with `docs/spec.md` (scope creep or contradiction),
  STOP and ask the user whether to update the spec first.

## Completion (tiered by Project Profile → Scale)

| Scale | change_log | project_status | decision_log | End-of-task report |
|---|---|---|---|---|
| solo-small | 1-line entry per task | update TL;DR block only | only for architecture/API/DB/security/deploy changes | 2 lines: what changed + how verified |
| solo-large | full entry per task | update affected sections | same trigger list | short report (see below) |
| team | full entry per task | full update | same trigger list | full report (see below) |

Full report format (solo-large / team):

```
Task Summary:
Files Modified:
Documents Updated:
Tests Performed:
Known Risks:
Recommended Next Steps:
```

If the spec or project understanding changed, update `docs/spec.md` and
"Project Facts" above. A task is NOT complete until the required documentation
tier is done. Code without documentation is incomplete.

## Source of Truth Priority

1. Actual source code
2. docs/spec.md
3. docs/decision_log.md
4. docs/project_status.md
5. docs/change_log.md
6. Conversation context

On conflict: verify source code first, then fix the documentation.

## Hard Rules

- Every project MUST have a `docs/spec.md`, even if only 10 lines.
- NEVER delete or rewrite change_log / decision_log history. Archiving via the
  Log Rotation rule (verbatim move to `docs/logs/`) is the ONLY permitted way
  to move entries out of the active change_log.
- NEVER remove documentation silently or modify records without explanation.
- No undocumented shortcuts, hidden dependencies, or magic values.
- Any file created/deleted/renamed, feature added/removed, or API/DB/architecture
  change requires a documentation update at the current Scale tier. No exceptions.
- Each change_log field: max 3 lines. Logs are indexes, not essays.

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
