---
description: "Show a concise, read-only project progress dashboard with milestones, blockers, and the next step"
agent: plan
subagent: false
---

Operate in OpenCode Plan under `AGENTS.md` as a read-only dashboard. No arguments needed; extra text is context only and never expands scope. Run only minimal read-only checks—never edit files, update `PROGRESS-*.md`, run tests/installs, invoke subagents, or emit Build frames. Present the localized dashboard in the active language from `AGENTS.md`, then stop.

## 1. Direct-Read Ledger Lookup

- **Direct-read first:** Check (1) explicit user-authorized path, (2) session-verified path, or (3) direct `read` of `~/.opencode/plan/PROGRESS-<workspace-leaf>.md` (`~/.opencode/plan/PROGRESS-<slug>.md`).
- **Verify & fallback:** Verify BOTH the **actual path returned by the tool** (preventing host fuzzy correction/normalization) AND an exact non-sensitive multi-level `Workspace:` in the first 8 lines (exact hierarchy; never fold case/whitespace; never inherit a mismatch). On a true hard denial (`permission.rejected`, `EPERM`, `EACCES`), stop immediately per `AGENTS.md` §5—**never continue to `glob`**. Fall back to `glob` (`path`: `~/.opencode/plan`; `pattern`: `PROGRESS-*.md`; skip archives; never put `~` in `pattern`) ONLY on `ENOENT`, path correction, mismatch, legacy prefixed naming, or leaf ambiguity; resolve truncation, check first 8 lines, and clarify multi-matches.
- Read the matched ledger through EOF (skip archives by default). Parse `## 0. Project and Goals`, `## 1. Environment`, `## 2. Verified Facts`, `## 3. Decisions`, `## 4. Current Progress and Next Actions`, `## 5. Failed Routes and Reconsideration Conditions`, `## 6. Open Hypotheses and Risks`, plus optional `Current Handoff Summary` and `Milestones` (stay compatible with older ledgers).
- If none exists, do not create one—summarize reliable conversation and local facts, noting missing persistent memory.

## 2. Precedence and Honest Milestones

- Apply `Latest user input > Verified primary evidence > Current Handoff Summary > Historical decisions`. Run a minimal read-only check only if a discrepancy affects accuracy.
- Never fabricate percentages, count commits/files/entries/turns as progress, or present unaccepted proposals as milestones. Show `Milestone completion: X/Y (Z%)` only with a verified denominator (completed stages only); otherwise omit percentages and state current stage and remaining work.

## 3. Compact Dashboard Output (4–6 Lines)

Output a tight 4–6 line localized overview (~80–180 Chinese chars or ~60–140 English words; expand only for critical multi-item risks). Localize block names, omit empty/inapplicable fields, and stop once printed:

- 📊 `<Project Name>` — **Overall Status** (🟢 Completed / 🟡 In Progress / 🔴 Blocked / ⏸️ Paused)
- **Goal**: one concise sentence.
- **Milestone Progress**: compact stage counts or verified milestone summary (omit percentage without a reliable denominator).
- **Primary Blocker**: genuine current blocker only (omit if healthy; never hide critical blockers).
- **Next Step**: single highest-value action and whether user action is needed.
- **Freshness**: ledger date or material unsynced updates (omit if current).
