---
description: "Curate verified project memory, active handoff intent, and non-sensitive archives"
agent: plan
subagent: false
---

Curate concise, verified cross-session memory in OpenCode Plan under `AGENTS.md`. With zero arguments, update the matched ledger directly from this conversation and verified local facts without asking the user to summarize.

## 1. Save Authorization, Direct-Read Lookup, and Write Discipline

- `/save-progress` (or an explicit Plan save request) authorizes native edits ONLY to the matched `~/.opencode/plan/PROGRESS-<slug>.md` and `~/.opencode/plan/archive/<slug>/NNN.md`—never workspace files, other ledgers, or shell/subagent/wrapper writes.
- **Direct-read lookup & strict identity:** Check (1) explicit user-authorized path, (2) session-verified path (workspace unchanged), or (3) direct `read` of `~/.opencode/plan/PROGRESS-<workspace-leaf>.md`. Verify BOTH the **actual path returned by the tool** (preventing host fuzzy correction/normalization) AND an exact non-sensitive multi-level `Workspace:` in the first 8 lines (exact hierarchy; never fold case/whitespace). If `parent/leaf` could collide across roots (e.g., `src/app`), extend more non-sensitive parent segments or clarify before writing; never overwrite a mismatch.
- **Fallback & hard-denial stop:** On a true hard denial (`permission.rejected`, `EPERM`, `EACCES`), stop immediately per `AGENTS.md` §5—**never continue to `glob`**. Fall back to `glob` (`path`: `~/.opencode/plan` or expanded home path; `pattern`: `PROGRESS-*.md`; skip archives; never put `~` in `pattern`) ONLY on `ENOENT`, returned-path correction, identity mismatch, legacy prefixed naming, or leaf ambiguity; resolve truncation, verify first 8 lines, disambiguate collisions with non-sensitive parent abbreviations (lowercase ASCII, digits, hyphens), and clarify multi-matches.
- **Single-writer full read before write:** Assume one active writer; never edit from compaction summaries or stale memory. Always read the matched disk ledger in full (EOF) right before writing, merging any external disk edits, or prepare a new `~/.opencode/plan/PROGRESS-<slug>.md`. Re-verify only new/changed local facts—do not rescan the repo. If unchanged, skip writing and report unchanged.
- **Tool-agnostic native writes & tiered read-back:** Use the current model's available native file tool (`edit` / `patch` / `write`): prefer single-file localized incremental `edit`/`patch` for 1–2 small updates, and one cohesive write for new ledgers, broad rewrites, or archive compaction; never assume a failed multi-file `patch` auto-rolled back. Hot/cold split: routine saves mainly update `## 0` and `## 4` (touch other sections only on verified changes).
  - **Skip extra read-back** when a single-file localized `edit`/`patch` returns clear success—emit the 2–3 line receipt directly.
  - **Mandatory 1 read-back** after creating a new ledger, whole-file `write`, archive compaction, or error recovery, confirming `Workspace:` (first 8 lines), `Current Handoff Summary`, §4, and all modified sections.

## 2. Canonical 7-Section Telegraphic English Format

Use telegraphic technical English with these exact seven `##` headings, fixed tags (`[FACT]`, `[DEC-XX]`, `[DEAD-XX]`, `[HYP]`), and one standalone conclusion per line (keeping evidence level, rationale, applicability/reconsideration conditions, and uncertainty):

- `## 0. Project and Goals`: Title; new ledgers put a non-sensitive multi-level `Workspace: <parent-dir>/<project-dir>` on line 2 (within first 8 lines, no home path; add more non-sensitive parent segments if `parent/leaf` like `src/app` could collide); goal and acceptance floor; followed inside §0 by **`Current Handoff Summary`** (rewritten fresh in 2–4 crisp sentences: top user priority, active target, judgment shifts, deferred/rejected routes, next entry point, open boundaries; never add §7 or extra files; separate user intent from AI advice). Update `Current Handoff Summary` and §4 when new feedback supersedes older plans. Precedence: `Latest user input > Current local primary facts > Current Handoff Summary > Historical decisions`.
- `## 1. Environment`: Verified OS, hardware, tool versions, active constraints.
- `## 2. Verified Facts`: `[FACT]` lines with evidence level (disk, static, host-merged, live runtime).
- `## 3. Decisions`: `[DEC-XX]` active decisions, rationale, applicability conditions (never authority).
- `## 4. Current Progress and Next Actions`: Completions, remaining gaps, top next action, plus optional AI-maintained **`Milestones`** (`- [x]` / `- [~]` / `- [ ]` / blocked) when meaningful stages exist.
- `## 5. Failed Routes and Reconsideration Conditions`: `[DEAD-XX]` lines with env, trigger, method, outcome, falsified scope, reconsideration condition.
- `## 6. Open Hypotheses and Risks`: `[HYP]` unverified hypotheses, key risks, needed evidence.

## 3. Size Budget, Hygiene, and Safe Archiving

- Revise stale claims, merge duplicates, prune obsolete todos; exclude secrets (`service.json`, `auth.json`, `opencode.db`, `.env*`, tokens, keys, browser data), raw logs, model catalogs, permission tables, and noise.
- **Size tiers:** Soft target **<= 80 lines / <= 4,000 chars**; evaluate compacting/archiving resolved history once over **120 lines / 6,500 chars**. Never drop active constraints, acceptance floors, valid `[DEC-XX]`, recurring `[DEAD-XX]` triggers, or open risks to hit a cap.
- Archive resolved, redacted items with historical value to `~/.opencode/plan/archive/<slug>/NNN.md` (next unused 3-digit number; never overwrite). Write and verify the archive before compacting the main ledger.

## 4. Minimal Post-Save Receipt (2–3 Lines)

Reply in 2–3 lines in active user-facing language: save status (or skipped-unchanged), key changes/archive, and next entry point. Never echo the ledger or emit a blank `/arch` frame. Expand only for hard denials, conflicts, or failures.

Optional short trusted save focus only (no logs, handoffs, or additional execution authority): $ARGUMENTS
