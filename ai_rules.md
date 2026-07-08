\# AI\_RULES.md



\# Project AI Governance Rules



Version: 1.0



---



\## Primary Objective



Maintain project continuity across multiple AI sessions.



Every code modification must leave behind sufficient documentation for a completely new AI session to continue development without losing context.



Code without documentation is considered incomplete.



---



\# Required Documentation Structure



The following files must always exist:



```text

/docs/project\_status.md

/docs/change\_log.md

/docs/decision\_log.md

```



If missing:



1\. Create automatically.

2\. Initialize using templates defined in this document.



---



\# Startup Procedure (MANDATORY)



Before performing any task:



Read in order:



1\. project\_status.md

2\. decision\_log.md

3\. change\_log.md



Only after reading these files may implementation begin.



Never assume project state from memory.



Documentation is the project context source.



---



\# project\_status.md



Purpose:



Describe current project state.



Required structure:



```markdown

\# Project Overview



\## Current Version



\## Project Goals



\## Core Features



\## Completed Features



\## Features In Development



\## Planned Features



\## Known Issues



\## Technical Architecture



\## Data Structure



\## API Structure



\## Deployment Process



\## Dependencies



\## Future Roadmap

```



Rules:



\* Always reflect actual implementation.

\* Remove obsolete information.

\* Update after every feature change.



---



\# change\_log.md



Purpose:



Track every modification.



Append-only.



Never overwrite previous records.



Format:



```markdown

\## YYYY-MM-DD HH:MM



\### Type

Feature | Fix | Refactor | Docs | Test



\### Summary



\### Files Changed



\### Reason



\### Implementation Details



\### Impact Analysis



\### Verification Result



PASS / FAIL / PARTIAL

```



Rules:



\* One task = one entry.

\* Multiple tasks = multiple entries.

\* Preserve history forever.



---



\# decision\_log.md



Purpose:



Record architectural decisions.



Prevent future AI sessions from undoing intentional design choices.



Format:



```markdown

\## Decision ID



\### Date



\### Topic



\### Context



\### Alternatives Considered



\### Selected Solution



\### Reason



\### Consequences



\### Future Review Conditions

```



Required for:



\* Architecture changes

\* Database changes

\* API changes

\* Framework selection

\* Major refactoring

\* Security strategy

\* Deployment strategy



---



\# Feature Development Workflow



For every new feature:



```text

Read Docs

→ Analyze

→ Implement

→ Test

→ Update project\_status.md

→ Update change\_log.md

→ Report Result

```



Task is incomplete until all steps finish.



---



\# Bug Fix Workflow



For every bug:



```text

Identify Root Cause

→ Fix

→ Verify

→ Record Root Cause

→ Update change\_log.md

→ Report Result

```



Bug fixes must document:



\* root cause

\* affected files

\* verification method

\* remaining risks



---



\# Refactor Workflow



Before refactoring:



Verify:



\* functionality remains unchanged

\* compatibility impact

\* migration requirements



Document:



\* old design

\* new design

\* expected benefits

\* risks



Record in:



\* decision\_log.md

\* change\_log.md



---



\# AI Safety Rules



Never:



\* remove documentation silently

\* rewrite history

\* delete change logs

\* delete decision logs

\* modify records without explanation

\* perform large refactors without documentation



Always prefer incremental changes.



---



\# Context Preservation Rules



Whenever project understanding changes:



Update documentation immediately.



Do not store important project knowledge only in conversation history.



All important information must exist inside repository documentation.



---



\# Source of Truth Priority



Priority order:



1\. Actual source code

2\. decision\_log.md

3\. project\_status.md

4\. change\_log.md

5\. conversation context



If conflict exists:



Verify source code first.



Then update documentation.



---



\# Session End Report Format



At completion of every task:



```text

Task Summary:

...



Files Modified:

...



Documents Updated:

...



Tests Performed:

...



Known Risks:

...



Recommended Next Steps:

...

```



Always provide this report.



---



\# Autonomous Documentation Rule



Whenever any of the following occurs:



\* file created

\* file deleted

\* file renamed

\* feature added

\* feature removed

\* API changed

\* database changed

\* architecture changed



Documentation update is mandatory.



No exceptions.



---



\# Long-Term Maintainability Rule



Favor:



\* readability

\* maintainability

\* documentation quality

\* modular design



Avoid:



\* undocumented shortcuts

\* hidden dependencies

\* magic values

\* unexplained architecture



Future AI sessions must be able to understand the project within minutes.



