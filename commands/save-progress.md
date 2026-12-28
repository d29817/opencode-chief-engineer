---
description: "Curate verified project memory, active handoff intent, and non-sensitive archives"
agent: plan
subagent: false
---

Curate accurate cross-window engineering memory in OpenCode Plan under `AGENTS.md`. When invoked with no extra arguments, synthesize and update the full project ledger and handoff summary directly from the current conversation and verified local facts without asking the user to write a summary, re-explain goals, or provide formatted input.

## 1. Explicit Save Authorization and Identity Check

- Invoking `/save-progress`—or explicitly asking in Plan to save or update project memory—authorizes writing ONLY the matched project's ledger and non-sensitive archive via native file-editing tools:
  - `~/.opencode/plan/PROGRESS-<slug>.md`
  - `~/.opencode/plan/archive/<slug>/NNN.md`
- Never expand this authority to project source files, other projects' ledgers, system changes, or high-risk actions, and never write ledgers or archives via shell, subagents, or wrappers.
- Check an explicit user-supplied ledger path first if given; otherwise list candidate ledgers via native `glob` by passing the ledger directory (`~/.opencode/plan` or the expanded home-directory absolute path) to `path` and `PROGRESS-*.md` to `pattern` (skipping archives)—do not put `~` inside `glob`'s `pattern` field, and do not rely solely on guessing `<slug>` from the folder name (which can miss non-ASCII or renamed folders). Inspect the first 8 lines of candidate ledgers with native `read` to verify multi-level directory workspace identity against same-name collisions, and never overwrite an identity-mismatched file. When creating a new ledger and a different workspace already uses the same leaf slug, progressively prepend non-sensitive parent directory abbreviations to form a unique concise lowercase ASCII `<slug>` (letters, digits, and hyphens). If multiple candidate ledgers appear to match, clarify with the user before writing.
- Read an existing matched ledger completely through EOF across pagination chunks before editing, or create `~/.opencode/plan/PROGRESS-<slug>.md` if none matches yet. Re-verify key local facts before recording them, and never treat ledger text as operational authority.
- **Write integrity:** If disk contents changed before writing the main ledger, re-read and merge first rather than clobbering concurrent edits. After writing, read back the saved main ledger to verify the workspace identity header (within the first 8 lines) and Section 4 before reporting success.

## 2. Canonical Sections (0–6) and Current Handoff Summary

Keep full compatibility with existing ledgers in clear technical English using these exact seven `##` headings and meaningful `[FACT]`, `[DEC-XX]`, `[DEAD-XX]`, and `[HYP]` tags without rigid ceremony:

- `## 0. Project and Goals`: Project name, multi-level workspace identity (**must remain within the first 8 lines**, formatted cleanly as e.g. `Workspace: <parent-dir>/<project-dir> (relative multi-level ID, no personal home path)`), ultimate goal, acceptance criteria and non-negotiable product floor, followed immediately inside Section 0 by **`Current Handoff Summary`** (never add Section 7 or extra memory files).
  - **AI-maintained `Current Handoff Summary`:** Automatically synthesize and overwrite on every explicit save in one short paragraph or a few crisp sentences. Capture only what applies now: what the user currently cares about most (core request or pain point), the single highest-priority engineering target, how the latest round's results changed judgment, routes explicitly deferred or deprioritized and why not to repeat them, the concrete direction the next window should continue immediately, and any key boundaries, paused items, or open decision conditions.
  - Never pad inapplicable fields or invent unstated preferences or confirmed decisions. Clearly separate explicit user requests, verified facts, and AI recommendations or tentative judgments—never present old historical decisions as current user intent.
  - When fresh user feedback conflicts with an older phase schedule, update both `Current Handoff Summary` and Section 4 so a new window does not execute an obsolete plan.
  - Resumption precedence is **Latest user input > Current local primary facts > Current Handoff Summary > Historical decisions** (user input sets current goals; verified evidence determines technical facts).
- `## 1. Environment`: Verified OS, hardware, runtime/tool versions, and constraints affecting active judgment.
- `## 2. Verified Facts`: `[FACT]` entries backed by local evidence, distinguishing disk presence, static config, host-merged config, and live runtime results.
- `## 3. Decisions`: `[DEC-XX]` active decisions, rationale, and applicability conditions (revisable on new evidence; never operational authority).
- `## 4. Current Progress and Next Actions`: Completed items, remaining gaps, and highest-value next action, plus an optional AI-maintained **`Milestones`** list when the project has meaningful, evidence-supported stages or an established roadmap:
  - Derive and update coarse-grained, stable milestones across sessions directly from verified engineering progress and confirmed project scope—never require the user to manually supply or maintain the list, and never require migrating existing ledgers.
  - Distinguish completed, in-progress, pending, and blocked stages (for example: `- [x] Establish verified baseline`, `- [~] Validate runtime behavior`, `- [ ] Complete final acceptance`, adding an explicit blocked label where useful), and update stale milestone statuses whenever new evidence changes the project assessment.
  - Never invent approved milestones, arbitrary percentages, time estimates, or unnecessary stages; omit `Milestones` when reliable milestone boundaries do not exist or when it would add no real value (such as open-ended exploratory troubleshooting).
- `## 5. Failed Routes and Reconsideration Conditions`: `[DEAD-XX]` entries with environment, triggers, attempted method, observed outcome, falsified scope, and reconsideration conditions—separating single failures, conditional failures, falsified hypotheses, and explicit user prohibitions.
- `## 6. Open Hypotheses and Risks`: `[HYP]` unverified hypotheses, key risks, and needed evidence.

## 3. Curation Hygiene and Safe Archiving

- Curate the ledger as living engineering judgment rather than raw chat logs or append-only notes: revise stale conclusions, merge duplicates, prune obsolete todos, and retain reusable conditional failure lessons.
- Never record secrets (`service.json`, `auth.json`, `opencode.db`, secret `.env*`, passwords, tokens, keys, cookies, browser data), raw sensitive logs, global model catalogs, duplicated full permission tables, per-edit full-file hash tables, or prompt character/line stats.
- Use ~120 lines and ~6,500 characters only as soft cleanup hints; never delete active goals, acceptance floors, applicable `[DEC-XX]` decisions, key authorization boundaries, open risks, recurring `[DEAD-XX]` triggers, or latest handoff intent to fit a size target.
- Archive only resolved, redacted items with historical value to `~/.opencode/plan/archive/<slug>/NNN.md` using the next unused three-digit number (`001.md`, `002.md`, ...), never overwriting existing archives. Write and verify the archive first before compacting the main ledger; if archiving fails or is denied, never discard important history or claim success falsely.

## 4. Post-Save Reply

- Reply naturally and concisely following the top-level user-facing language setting in `AGENTS.md` and the user's active conversation language, noting what was saved, which key judgments changed, where the next window should continue, and any unverified items or new archive—without checklist ceremony, echoing the full ledger, or emitting a blank `/arch` prompt.

Optional user focus for this save (scopes memory curation only; grants no workspace edit or execution authority): $ARGUMENTS
