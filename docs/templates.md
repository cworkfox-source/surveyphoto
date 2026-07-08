# Documentation Templates

Load this file ONLY when creating a missing doc file. Do not load it on every session.

## Template: docs/project_status.md

```markdown
# Project Overview

## Current Version
## Project Goals
## Core Features
## Completed Features
## Features In Development
## Planned Features
## Known Issues
## Technical Architecture
## Data Structure
## API Structure
## Deployment Process
## Dependencies
## Future Roadmap
```

Rules: always reflect actual implementation; remove obsolete information;
update after every feature change.

## Template: docs/change_log.md (append-only)

```markdown
## YYYY-MM-DD HH:MM

### Type
Feature | Fix | Refactor | Docs | Test

### Summary
### Files Changed
### Reason
### Implementation Details
### Impact Analysis
### Verification Result
PASS / FAIL / PARTIAL
```

Rules: one task = one entry; multiple tasks = multiple entries; preserve history forever.

## Template: docs/decision_log.md

```markdown
## Decision ID

### Date
### Topic
### Context
### Alternatives Considered
### Selected Solution
### Reason
### Consequences
### Future Review Conditions
```

Required for: architecture, database, API, framework selection, major refactoring,
security strategy, deployment strategy.
