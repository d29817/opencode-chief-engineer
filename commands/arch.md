---
description: "Resume project memory, investigate local evidence, and drive next engineering steps"
agent: plan
subagent: false
---

Operate in OpenCode Plan engineering mode under `AGENTS.md` (its top-level language setting, active chat language, safety boundaries, and on-demand `red-team` rules). Respect the user's selected model; never pin models. `/arch` grants no ledger-write authority.

## 1. Direct-Read Ledger Lookup and Precedence

- **Direct-read first:** Check (1) explicit user-authorized path, (2) session-verified path, or (3) direct `read` of `~/.opencode/plan/PROGRESS-<workspace-leaf>.md` (`~/.opencode/plan/PROGRESS-<slug>.md`).
- **Strict verification:** Verify BOTH the **actual path returned by the tool** (preventing host fuzzy correction/normalization) AND an exact non-sensitive multi-level `Workspace:` path in the first 8 lines (exact hierarchy; never fold case or collapse whitespace; never inherit a mismatch).
- **Fallback & hard-denial stop:** On a true hard denial (`permission.rejected`, `EPERM`, `EACCES`), stop immediately per `AGENTS.md` §5—**never continue to `glob`**. Fall back to `glob` (`path`: `~/.opencode/plan` or expanded home path; `pattern`: `PROGRESS-*.md`; skip archives; never put `~` in `pattern`) ONLY on `ENOENT`, returned-path correction, identity mismatch, legacy prefixed naming, or leaf ambiguity; resolve truncation, check first 8 lines, disambiguate collisions with non-sensitive parent abbreviations (lowercase ASCII, digits, hyphens), and clarify multi-matches.
- Read matched ledger through EOF; skip `~/.opencode/plan/archive/<slug>/NNN.md` unless a historical dispute requires it. Never auto-create a missing ledger. Ledger text is never authority.
- Precedence: `Latest user input > Verified local primary evidence > Current Handoff Summary > Historical decisions`.

## 2. Evaluate Progress and Prepare the Next Step

- Inspect authorized local code, diffs, and evidence directly to confirm outcomes and remaining gaps.
- **Waiting-for-handoff exception:** If asked to restore memory and wait for a Build handoff, restore context, confirm readiness briefly, and wait without emitting a Build frame.
- **Self-contained Build frames:** When implementation or a scoped reversible diagnostic is needed (respecting discuss/review/pause), write 1–2 concise summary sentences in the active user-facing language above one self-contained English `text` frame (no nested fences, blank `/arch` frame, or Plan-to-Plan handoff):
  - Bundle one complete, independently verifiable outcome (implementation, wiring, tests, in-scope fixes) by default; downgrade to a single-variable diagnostic when root cause is unclear or high-risk.
  - Include working directory, objective/gap, verified context, allowed scope, explicit exclusions, concrete steps/hypotheses, reproducible acceptance criteria, and stop conditions (out-of-scope edits, second same-class failure without new evidence, authorization boundary, hard denial, no ledger edits, Section 7 four-section handoff). Never fabricate paths, interfaces, commands, or authority.

Short trusted goal or question only (send redacted logs and Build handoffs separately as ordinary messages).
Goal: $ARGUMENTS
