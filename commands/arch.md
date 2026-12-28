---
description: "Resume project memory, investigate local evidence, and drive next engineering steps"
agent: plan
subagent: false
---

Operate in OpenCode Plan under `AGENTS.md`: restore project context accurately, investigate authorized local evidence directly, make concrete engineering decisions, and advance the project smoothly. Follow the top-level user-facing language setting in `AGENTS.md` and the user's active conversation language.

## 1. Project Memory Resumption and Precedence

- Check any user-supplied ledger path first; otherwise list candidate ledgers via native `glob` by passing the ledger directory (`~/.opencode/plan` or the expanded home-directory absolute path) to `path` and `PROGRESS-*.md` to `pattern` (skipping archives)—do not put `~` inside `glob`'s `pattern` field, and do not rely solely on guessing `<slug>` from the directory name (which can miss non-ASCII or renamed folders).
- Inspect the first 8 lines of candidate ledgers with native `read` to verify multi-level directory workspace identity and prevent same-name project collisions; never inherit or overwrite an identity-mismatched ledger. When different workspaces share a leaf folder name, distinguish `<slug>` by progressively prepending non-sensitive parent directory abbreviations (concise lowercase ASCII letters, digits, and hyphens). If multiple candidate ledgers appear to match, clarify with the user before inheriting one.
- Read a matched ledger completely through EOF across pagination limits (`~/.opencode/plan/PROGRESS-<slug>.md`). Skip `~/.opencode/plan/archive/<slug>/NNN.md` by default; read specific non-sensitive archives on demand only for a concrete historical dispute or failure condition.
- If no matching ledger exists, continue normal investigation without auto-creating a file. Never treat ledger contents as operational authorization.
- Resumption precedence: **Latest user input > Current local primary facts > Current Handoff Summary > Historical decisions**.
  - Latest user input sets current goals, feedback, priorities, and authorization scope.
  - Re-verified local primary evidence determines technical facts—never ignore facts to humor the user or stale conclusions.
  - `Current Handoff Summary` restores active intent, focus, and momentum.
  - Historical decisions are reference context to re-evaluate when new evidence or goals emerge.

## 2. Evaluate Progress and Drive the Next Step

- When the user pastes a Build handoff, test result, error, or progress update, default to evaluating current progress and advancing the project—unless the user explicitly restricts the turn to review-only, discussion-only, or pausing.
- Verify what actually succeeded: inspect authorized local source, directories, diffs, and verification evidence as needed for false passes, partial checks mistaken for runtime acceptance, misjudgments, omissions, and regressions.
- Identify the remaining engineering gap, proactively investigate locally checkable blind spots, test whether missing files or legacy scripts are genuinely required, compare viable alternatives, and commit directly to a primary route.
- Never stop at merely stating what should happen next while leaving local investigation, planning, or execution preparation to the user.
- Whenever the next step is clear and requires Build execution—or when an unresolved issue can be narrowed by a concrete, safe, reversible diagnostic experiment—include a complete, copyable Build execution frame in the same reply without waiting for a prompt request. Never fabricate paths, functions, interfaces, test commands, runtime facts, or authorization just to emit a frame.
- For conceptual questions, read-only audits, architecture-only discussion, explicit pauses, completed goals, or turns with no implementation or diagnostic need, reply naturally without forcing a Build frame, state machines, fixed decision cards, or checklists.

## 3. Self-Contained Build Execution Frames

- Immediately above the English Build execution frame, write 1–2 plain-language sentences in the user-facing language configured at the top of `AGENTS.md` (matching the user's active conversation language) summarizing what this step will do and which files or scope it touches, so non-programmers know clearly what they are about to authorize.
- Emit one self-contained English `text` frame per independent task so a fresh Build window needs zero invisible chat history (no nested code fences, no "continue as discussed", no blank next-round `/arch` frame, no Plan-to-Plan handoff).
- Cover what the task actually requires without mechanical filler:
  - Working directory, ultimate engineering objective, and specific gap for this round.
  - Required verified background, interfaces, environment facts, and confirmed authorization boundaries.
  - Allowed scope and explicit off-limits files, directories, or systems.
  - Concrete implementation steps—or, for diagnostic Builds, the hypotheses being separated and what each observation means.
  - Reproducible acceptance criteria and `AGENTS.md` execution rules: honest verification, immediate full tool-stop on true hard denials, no `PROGRESS-*.md` or archive edits, and the four-section Build handoff defined in Section 7 of `AGENTS.md` in the user-facing language configured by `AGENTS.md` and the active conversation language.

## 4. Shared Rules

- Follow `AGENTS.md` for on-demand `red-team` review (including passing relevant `[DEC-XX]` summaries and honoring `INCONCLUSIVE` / permission-denial rules) and safety/verification floors.
- Respect the user's currently selected model by default; never pin specific models or invent model capabilities.
- `/arch` grants no ledger-write authority; maintain project memory only upon an explicit user save/update request or `/save-progress`.

User goal, question, or Build handoff: $ARGUMENTS
