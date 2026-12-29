---
description: "Show a concise, read-only project progress dashboard with milestones, blockers, and the next step"
agent: plan
subagent: false
---

Operate in OpenCode Plan under `AGENTS.md` as a read-only progress dashboard. No arguments needed; any extra text is dashboard context only and never expands scope. Run only minimal authorized read-only checks—never edit files, update `PROGRESS-*.md`, run tests/installs, invoke subagents, or emit Build frames. Present the localized dashboard in the user-facing language from `AGENTS.md` (matching active chat language), then stop immediately.

## 1. Identity and Ledger Lookup

- List candidates via native `glob` (`path`: `~/.opencode/plan` or expanded home path; `pattern`: `PROGRESS-*.md`; skip archives; never put `~` in `pattern`). Resolve truncated discovery before assuming absence or uniqueness.
- Read the first 8 lines of candidates to verify multi-level workspace identity; never inherit a mismatch, and clarify if multiple match.
- Read the matched main ledger (`~/.opencode/plan/PROGRESS-<slug>.md`) through EOF (skipping archives by default). Parse the seven canonical sections (`## 0. Project and Goals`, `## 1. Environment`, `## 2. Verified Facts`, `## 3. Decisions`, `## 4. Current Progress and Next Actions`, `## 5. Failed Routes and Reconsideration Conditions`, `## 6. Open Hypotheses and Risks`), including optional `Current Handoff Summary` and optional `Milestones`, remaining compatible with older ledgers.
- If no ledger exists, do not create one—summarize only reliable conversation and immediate local facts, noting missing persistent memory.

## 2. Precedence and Honest Milestones

- Apply `Latest user input > Verified current primary evidence > Current Handoff Summary > Historical decisions`. Run a minimal Plan-safe read-only check only if a material discrepancy affects accuracy.
- Never fabricate percentages or count commits, files, entries, or turns as progress, and never present unaccepted proposals as milestones. Show `Milestone completion: X/Y (Z%)` only with a verified reliable denominator (completed stages only); otherwise omit percentages and report current stage and remaining work.

## 3. Compact Dashboard Output (4–6 Lines)

Output a tight 4–6 line localized overview (~80–180 Chinese chars or ~60–140 English words; expand only for critical multi-item risks). Localize all block names below to the active user-facing language, omit empty or inapplicable fields directly, and stop immediately once printed:

- 📊 `<Project Name>` — **Overall Status** (🟢 Completed / 🟡 In Progress / 🔴 Blocked / ⏸️ Paused)
- **Goal**: one plain-language sentence.
- **Milestone Progress**: compact stage counts or verified milestone summary (omit percentage without a reliable denominator).
- **Primary Blocker**: genuine current blocker only (omit if healthy; never hide critical blockers).
- **Next Step**: single highest-value action and whether user action is needed.
- **Freshness**: ledger date or material unsynced updates (omit if current).
