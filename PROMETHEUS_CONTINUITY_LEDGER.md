# PROMETHEUS Continuity Ledger
**Purpose:** The authoritative, cumulative continuity record for PROMETHEUS. At the start of each new work conversation, read this file before proposing steps. Append new decisions and verified progress; never erase historical entries. This file is a continuity source, not proof that local device files or the SQLite database are accessible.

## 1. Owner instructions and working rules
- Work in Arabic; keep guidance concise, practical, and incremental.
- User works from an Android phone only. Prefer Genesis Code and ChatGPT; do not send the user back to Termux unless explicitly requested.
- Do not repeat successful checks or ask the user to re-collect information already supplied.
- Never claim an operation succeeded without tool/device confirmation.
- Do not modify, delete, reorganize, publish, install, purchase, or change repository contents/settings without explicit user approval.
- Preserve original materials. No destructive changes, overwrites, or moves.
- Default funding policy: zero cost. No paid API credits/subscriptions or paid dependencies without explicit approval.
- Do not ask the user to share API keys or secrets in chat. Keep secrets out of frontend code, GitHub, logs, and continuity records.
- ChatGPT Memory and conversation summaries are not substitutes for this project ledger.

## 2. Authoritative project locations
- Private GitHub repository: https://github.com/mohammadassia993-jpg/PROMETHEUS_core_private
- Local core directory on user's phone (Termux path): `~/PROMETHEUS_CORE`
- Existing SQLite database: `~/PROMETHEUS_CORE/data/prometheus.db`
- Workspace project in Genesis Code: `PROMETHEUS_WORKSPACE`
- Original Arabic source files: 78 files reportedly retained in Google Drive. Do not move, rename, reorganize, or delete them.
- A backup bundle named `prometheus-backup-2026-12-01.bundle` was reported by the user as present in Downloads (about 2 MB); it has not been supplied or inspected in this conversation.

## 3. Core status — historical verification, not re-tested now
Last reported local checks (2026-12-07/08):
- Core directory and database existed; SQLite integrity reported `ok`.
- Tables reported: `sessions, messages, projects, tasks, agents, agent_capabilities, agent_permissions, audit_log, decisions`.
- Modules reported: `kernel.py, memory.py, work.py, agents.py, intelligence.py, policy.py, execution.py, core.py`.
- Python compile/import and CLI checks passed for the principal modules.
- Policy self-test: 6/6 PASS. Execution self-test: 4/4 PASS, including default-deny and audit logging.
- A temporary-database dispatch test passed; the main database was reported untouched.
- Last consolidated row counts: agents=1, agent_capabilities=0, agent_permissions=0, audit_log=11, decisions=1, messages=3, projects=1, sessions=2, tasks=1.
- Agent ID 1: `PROMETHEUS Verification Agent`, specialty `system_testing`, status `inactive`.
- Project ID 1: `PROMETHEUS CORE`, status `active`.
- Task ID 1: `Complete PROMETHEUS CORE foundation`, status `pending`, project=1.
- Decision ID 1: `PROMETHEUS CORE development approach`, approved=0.
These are historical reports and must not be presented as a fresh inspection.

## 4. Approved architecture direction
PROMETHEUS unified connectivity architecture v1.0 is approved as an extensible design:
- Arabic RTL Workspace.
- API Bridge.
- One Unified Intelligence Engine (UIE) shared by agents.
- Provider Registry and Provider Adapters.
- Model Router and Fallback Manager.
- Context Manager.
- Security Gateway.
- Telemetry & Audit.
- Existing PROMETHEUS_CORE and its current database remain the source of truth.
- Provider-independent design; no single-provider lock-in.
- API keys remain server-side/private, never exposed in frontend.
- Incremental tests, backward compatibility, and rollback capability.
- Zero-cost operation is the default; paid providers require explicit owner approval.
- Quality must be evaluated through verifiable tests, not a model's self-rating.
- Do not move the core database to an external server or expose the core directly to the public internet.
- Gemini, OpenRouter, and Cloudflare Workers were discussed as possible candidates; no free provider/service has yet been proven operational for the project.
- Provider Adapter Layer is approved in design, not confirmed implemented.
- Security & Continuity phase is not yet approved as completed or implemented.

## 5. Governance decisions
- Graduated permissions: safe actions may run automatically; limited operational actions require bounded authorization; sensitive actions require owner approval.
- Keep owner identity separate from agent identity.
- Sensitive actions include permissions/governance changes, private repository access, deletion, and other high-impact operations.
- Audit events should include rejected, denied, authorized, completed, and failed actions.
- Do not grant agents unrestricted authority.

## 6. Continuity ledger requirements
The continuity system must preserve, cumulatively:
- Every user-approved decision and its rationale.
- Requirements, agreements, milestones, tasks, and status.
- Clear distinction between proposed/designed, owner-approved, implemented, and independently verified.
- Actual execution evidence, test results, related files/versions, pending approvals, errors and repair attempts.
- Last stopping point and the exact next step.
- Source references and dates for imported conversation material.
- Full original conversation content when imported, without altering or replacing the original source.
- New decisions supersede only by explicit linkage; old decisions remain preserved.
- Session checkpoints, reliable context restoration in new conversations, backup/restore, and integrity verification.
- Do not store API secrets or unnecessary sensitive personal data.

## 7. GitHub documentation already inspected (read-only)
Repository branches previously observed:
- `main`
- `document/verbatim-collection-2026-11-22`
- `audit/architecture-review-2026-11-25`
- `recovery/archive-import-2026-11-22`
Files previously read:
- `DOCUMENTATION_PROGRESS.md` on `main`: records documentation progress; states content is not considered saved until committed and re-read; last noted continuation point was section 11.53; section 11.40 was noted as not confirmed saved.
- `MASTER_ARCHITECTURE_BLUEPRINT.md` on `main`: working master document; the 82 source sections had not yet all been transferred into it.
- `docs/audit/architecture-audit-register-2026-11-25.md` on branch `audit/architecture-review-2026-11-25`.
- A README lookup on main returned 404; this did not establish that the repository was empty.
- Initial code searches for `kernel.py`, `prometheus.db`, and `CREATE TABLE sessions` did not find them. This was not a complete repository-tree audit.
No GitHub changes were made before creation of this ledger.

## 8. Genesis Code / PROMETHEUS_WORKSPACE
- User created `PROMETHEUS_WORKSPACE` in Genesis Code, initially React + TypeScript with files `package.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/style.css`, `tsconfig.json`, `vite.config.ts`.
- Intended role: Arabic RTL front-end shell/chat workspace with agents and project status; it must communicate through a controlled API bridge to the existing core, not create a competing source-of-truth database.
- A previous Genesis report described a local simulated Todo app with no backend/API integration. Treat as a prior report, not current verification.
- A previous build failed because dependencies were unavailable; npm install timed out due to network. Do not repeat this work without a reason.
- Having a Gemini key configured for Genesis's own assistant does not prove that the PROMETHEUS app itself uses that provider.

## 9. Current stopping point — 2026-12-11
- User clarified the central need: a durable continuity record that the assistant can revisit at the start of every new conversation, containing every accepted decision, idea, fact, project status, and next step, so the user does not have to repeat or re-gather information.
- User stated they have no more information to upload. Do not burden them with requests for additional files or repeated history.
- Local core path and database path are known, but the assistant does not have direct filesystem access to the phone's Termux directory through those path strings.
- The private GitHub repository is connected and selected documents were successfully read through the GitHub connector.
- This GitHub ledger has now been created as a persistent accessible continuity record. It is not yet imported into the local SQLite database. Do not claim that local database persistence or automatic cross-chat retrieval from the core has been implemented.
- No local core files or SQLite tables have been changed by creating this GitHub document.

## 10. Next actions
1. At the beginning of each new PROMETHEUS conversation, retrieve and read this ledger before giving project instructions.
2. Continue appending dated, cumulative entries for new owner decisions, implementation evidence, test outcomes, and the next stopping point. Re-read after each committed update.
3. When practical access to the local core becomes available, inspect the existing database schema and backup/rollback options before proposing any schema change.
4. Only after inspection and explicit owner approval, implement the continuity ledger inside the existing `data/prometheus.db` if that remains the chosen target; do not create a second database or drop/alter existing core tables.
5. Do not start bulk conversation import until the continuity mechanism is safely created and verified.
6. Do not ask the user to repeat already supplied project history.
