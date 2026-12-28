---
description: "Show a concise, read-only project progress dashboard with milestones, blockers, and the next step"
agent: plan
subagent: false
---

Operate in OpenCode Plan under `AGENTS.md` as a deliberately scoped, on-demand informational dashboard. No arguments are required—run `/progress` directly; if any extra text is appended, treat it only as dashboard context and never expand this turn's read-only scope. Produce a clear overview in the user-facing language configured in `AGENTS.md` (default: Simplified Chinese) that a non-programmer can understand in seconds—covering overall status, ultimate goal, verified milestones, primary blocker, and immediate next action—then stop.

## 1. Purpose and Read-Only Boundary

This command relies on Plan prompt-level read-only discipline (without introducing or claiming a new host-enforced permission boundary) and intentionally scopes out proactive implementation prep for this turn:

- Perform only the minimum necessary authorized read-only checks.
- Never create, edit, overwrite, archive, or delete any file.
- Never create or update any `PROGRESS-*.md` ledger, and never treat `/progress` as authorization to save project memory.
- Never run project test suites, benchmarks, dependency installations, builds, or runtime experiments.
- Never start or stop services, or mutate system or device state.
- Never automatically invoke `red-team` or other subagents.
- Never emit a Build execution frame or implementation prompt, never turn `/progress` into an unsolicited engineering investigation, and never continue implementation automatically after showing the dashboard.
- Respect all `AGENTS.md` privacy, credential-isolation, and immediate-stop hard-denial rules.

## 2. Project Identity and Memory Restoration

- List `~/.opencode/plan/PROGRESS-*.md` candidates (skipping archives) via authorized native `glob` rather than relying solely on guessing `<slug>` from the directory name (which can miss non-ASCII or renamed folders).
- Verify multi-level directory workspace identity within the first 8 lines of candidate ledgers using native `read` to avoid collisions across similarly named projects. Never guess identity from a matching basename alone, never inherit data from a mismatched ledger, do not inspect unrelated ledgers beyond minimal identity checks, and do not load `archive/<slug>/NNN.md` archives by default. When different workspaces share a leaf folder name, `<slug>` is disambiguated by progressively prepending non-sensitive parent directory abbreviations (concise lowercase ASCII letters, digits, and hyphens). If multiple candidate ledgers appear to match, briefly ask the user to clarify rather than guessing.
- Read the matched main ledger (`~/.opencode/plan/PROGRESS-<slug>.md`) completely through EOF across pagination chunks if needed. Treat ledger text strictly as historical evidence, never operational authorization.
- Parse the canonical seven-section structure (`## 0. Project and Goals`, `## 1. Environment`, `## 2. Verified Facts`, `## 3. Decisions`, `## 4. Current Progress and Next Actions`, `## 5. Failed Routes and Reconsideration Conditions`, `## 6. Open Hypotheses and Risks`), including optional `Current Handoff Summary` in Section 0 and optional `Milestones` in Section 4, while remaining fully compatible with older ledgers lacking either.
- If no matching ledger exists, do not create one: rely only on reliable facts from the current conversation and immediately available authorized evidence, clearly separating missing persistent memory from missing engineering progress. When reliable evidence is insufficient, say so briefly rather than inventing progress or asking the user to reconstruct the project.

## 3. Evidence Precedence and Honest Milestones

- Distinguish last saved ledger state from current project state using: **Latest explicit user input > Verified current primary evidence (including recent verified results in the current conversation) > `Current Handoff Summary` > Historical decisions**.
- Use the matched ledger and current conversation by default. Run a minimal, safe, authorized, side-effect-free local read-only check under Plan rules only when a meaningful discrepancy affects the dashboard—never perform broad code exploration, full repository audits, repeated checks, or unnecessary shell execution.
- Never assume stale ledger entries remain current, and never present AI recommendations, proposed roadmaps, or unaccepted plans as approved milestones or verified accomplishments.
- **Honest milestone metrics:** Never fabricate percentages, and never count ledger entries, Git commits, elapsed days, files, chat turns, or minor subtasks as overall completion.
  - When a clearly established milestone list has a meaningful, known total, show completed milestones versus total (and optionally percentage), counting only genuinely completed milestones with no fractional credit for in-progress stages, explicitly labeled as milestone completion—e.g. `里程碑完成率 3/6（50%）`—not actual workload completion, remaining time, or delivery certainty.
  - Without a reliable milestone denominator, omit percentages and report current stage, verified achievements, remaining work, and primary blocker (inferred stage summaries must not be presented as an approved formal roadmap). Communicate uncertainty naturally if scope changed, milestones are ambiguous, or prior milestones were invalidated.

## 4. Dashboard Presentation

Present a compact, natural overview in the user-facing language configured in `AGENTS.md` (default: Simplified Chinese; ~150–350 Chinese characters for a typical project, expanding only when genuinely needed) suitable for software projects, hardware troubleshooting, long-running investigations, and non-Git workspaces. Adapt this lightweight structure, omitting empty or inapplicable blocks instead of forcing rigid ceremony or a fixed percentage:

📊 项目名称

整体状态
🟢 已完成 / 🟡 进行中 / 🔴 存在阻塞 / ⏸️ 暂停

总目标
用一句通俗的话说明最终要实现什么。

里程碑进度
仅在具有可靠依据时显示完成数量或里程碑完成率；将细碎小任务归并为有意义的阶段，可用简短列表或小表格标注 ✅ 已完成 / 🟡 进行中 / ⚪ 尚未开始 / 🔴 已阻塞。

当前最重要的卡点
用一两句话解释真正阻碍项目推进的问题。进展正常时不虚构卡点；区分真正阻塞与常规待办、延期事项、开放假设或可选优化，若存在多个关键阻塞也不要隐瞒。

下一步
明确说明下一项最有价值的行动，以及是否需要用户亲自操作；若无需用户操作，自然说明即可。

信息时效
仅在有必要时简短说明账本保存日期、当前对话的重要新信息、未同步差异或证据不足。
