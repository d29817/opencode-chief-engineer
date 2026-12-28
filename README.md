# OpenCode Chief Engineer

**English** | [简体中文](README.zh-CN.md)

v0.1.0 — Public Preview

A lightweight, model-independent Plan/Build workflow and external cross-session memory system for OpenCode — designed for non-programmers and long-running complex engineering projects.

---

## 1. What This Project Does

When using AI across days or weeks on a real engineering project, the hardest part is rarely generating a snippet of code. Projects usually derail because of engineering drift:

- **Cross-window amnesia**: Every fresh session forgets your acceptance floor, environment constraints, and latest priorities.
- **Repeating dead ends**: Previously falsified approaches get retried in new windows because failure lessons were never recorded properly.
- **Context bloat**: Long threads fill up with stale noise, hurting judgment and wasting token budget.
- **Unclear status and blockers**: Lots of scattered edits happen, yet nobody can state how close the project is to its goal or what is actually blocking it.

**OpenCode Chief Engineer** solves this with **zero plugins, zero MCP servers, and zero `npm` dependencies**. It combines one concise global rulebook ([AGENTS.md](AGENTS.md)), three everyday slash commands, one on-demand read-only `red-team` review subagent, and a portable OpenCode V2 permission template ([opencode.example.jsonc](opencode.example.jsonc)):

- **Proactive local investigation**: Anything the AI can inspect safely via read-only checks (files, folders, configs, call paths) is verified directly instead of pushed onto the user.
- **Clear Plan / Build separation**:
  - **Plan (investigation & decision-making)**: Restores project memory, checks local primary evidence, makes routine technical decisions, reviews Build results, and prepares a self-contained English **Build execution frame** whenever implementation or scoped diagnostics are needed — without modifying project files directly.
  - **Build (execution & verification)**: Implements and verifies authorized changes, protects unrelated work, never edits project-memory ledgers, and finishes with a structured four-section handoff (`Result`, `Changed Relative Paths`, `Redacted Verification Commands & Observed Output`, and `Residual Risks or Next Steps`).
- **External, explicit-save project memory**: Project ledgers live outside your repository (`~/.opencode/plan/PROGRESS-<slug>.md`) and are updated **only** when you explicitly save — keeping your project repo clean and preventing unverified chat from polluting long-term memory.
- **Completely model-independent**: No pinned provider, subscription, API key, or model ID. Keep using whichever models you connect and select in OpenCode.

> **Disclaimer**: This is an independent community workflow configuration project, not an official OpenCode product or built-in component.

---

## 2. Three Everyday Commands

You only need three commands to run a project day to day — **`/arch` to move forward, `/progress` to check status, and `/save-progress` to save memory**:

| Command | Arguments | What It Does | Writes Project Memory? |
| :--- | :--- | :--- | :--- |
| `/arch` | Your goal, question, or Build handoff | Restores the matching project ledger, inspects local evidence directly, recommends the next step, and attaches a copyable English Build execution frame when action is needed | No |
| `/progress` | **None (zero arguments)** | Displays a compact, read-only status dashboard (overall state, ultimate goal, verified milestones, top blocker, immediate next action) and stops | No |
| `/save-progress` | Optional (works with zero arguments or a brief focus note) | Curates verified facts, decisions, dead ends, and a fresh `Current Handoff Summary` into the matching external ledger (archiving resolved history safely when needed) | **Yes** (matched ledger & archive only) |

---

## 3. Requirements & Honest Verification Boundaries

### Basic Requirements

- **OpenCode**: Compatible with OpenCode V2 configuration (`"$schema": "https://opencode.ai/config.json"` and ordered `permissions` arrays).
- **Operating system**: **Windows-first Public Preview**. Documentation examples and several destructive-command guards prioritize Windows while keeping cross-platform POSIX path conventions.
- **Model connection**: Sign in to or connect your own model provider in OpenCode and choose your supported model through `/models`.
- **Node.js (optional, for static validation)**: `Node.js >= 18` (uses only the Node.js standard library; no `npm install` and no network access required; statically verified on Node.js v24).
- **Git (optional)**: Needed only to verify the repository allowlist and ignore rules; reading docs or installing the workflow manually does not require Git.

### Honest Verification Boundaries

To help you evaluate fit honestly, distinguish these three layers:

1. **Prior private workflow usage**: The core workflow mechanics (proactive Plan, `/arch`, `/progress`, `/save-progress`, and selective `red-team` review) evolved from daily use on real engineering projects.
2. **Completed static validation for this public release**: This `v0.1.0 — Public Preview` distribution has passed syntax checks, 12-file manifest verification, OpenCode V2 config schema and static permission-order audits, Frontmatter (LF / CRLF compatibility) and negative-sample rejection tests, plus clean-environment and Git-less standalone portability checks.
3. **Runtime combinations not yet exhaustively tested**: This public preview has **not** been end-to-end runtime-verified across every combination of OpenCode versions, model providers, operating systems, or third-party plugins, and makes no blanket cross-environment guarantee.

---

## 4. Beginner-Friendly Safe Installation Guide

**Important**: Downloading or cloning this repository does **not** activate anything automatically. [opencode.example.jsonc](opencode.example.jsonc) is an inactive reference template until you install or merge it into your OpenCode global configuration directory.

Before starting, keep these three separate directories straight:

| Directory Role | Windows Path | macOS / Linux Path | Purpose |
| :--- | :--- | :--- | :--- |
| **1. Download folder (source)** | Any ordinary folder, e.g. `opencode-chief-engineer\` | `./opencode-chief-engineer/` | Where you unpack or clone this public repository to read docs, run validation, and copy source files |
| **2. OpenCode global config (runtime)** | `%USERPROFILE%\.config\opencode\` | `~/.config/opencode/` | Where OpenCode actually loads global `AGENTS.md`, `commands/`, `agents/`, and `opencode.jsonc` |
| **3. External project memory (auto-created)** | `%USERPROFILE%\.opencode\plan\` | `~/.opencode/plan/` | Independent folder storing per-project `PROGRESS-<slug>.md` ledgers and `archive/<slug>/` history without polluting your repos |

> **Tip**: Global `AGENTS.md` applies across projects opened in OpenCode — skim it before installing to make sure it fits your habits. Never copy the entire repository (especially `.git`, `README.md`, `README.zh-CN.md`, `LICENSE`, `opencode.example.jsonc`, or `scripts/`) into your OpenCode runtime directory.

### 4.1 Who Does What (You vs. AI Agent)

You do **not** need to hand-edit JSONC files or memorize terminal commands. Here is the exact split of responsibilities:

| Owner | 4 Responsibilities | Details |
| :--- | :--- | :--- |
| **You Do Yourself (4 items)** | **1. Install prerequisite software** | Install an OpenCode V2-compatible release; optionally install `Node.js >= 18` if you want to run the static self-check |
| | **2. Connect and pick your model** | Sign in or configure your provider in OpenCode and select your model via `/models` (no vendor lock-in, no API keys included) |
| | **3. Fully quit and restart OpenCode** | After config changes are saved, **completely quit and reopen** OpenCode so the new rules and slash commands load |
| | **4. Approve risky steps & save milestones** | Confirm high-impact permission prompts yourself, and run `/save-progress` manually when a milestone wraps up |
| **AI Agent Automates for You (4 items)** | **1. Timestamped full backup** | Backs up your existing `%USERPROFILE%\.config\opencode\` (or `~/.config/opencode/`) into a timestamped sibling directory before touching anything |
| | **2. Install workflow files safely** | Copies `AGENTS.md`, `commands/arch.md`, `commands/progress.md`, `commands/save-progress.md`, and `agents/red-team.md` — showing diffs and asking first if any file already exists |
| | **3. Non-destructive V2 config merge** | Merges the safety permissions from `opencode.example.jsonc` into your `opencode.jsonc` in V2 `last-match-wins` order while preserving your providers, models, and personal settings, without ever reading or modifying `service.json`, `auth.json`, or `.env*` |
| | **4. Syntax & completeness check** | Verifies all 5 workflow files, Frontmatter headers, and valid JSONC syntax with zero missing commas or brackets |

### 4.2 Recommended Setup: Let an AI Agent Configure It for You

If you prefer not to edit `opencode.jsonc` by hand, let an AI coding agent with local file access handle the backup, installation, and lossless merge in 3 steps:

1. **Download this repository into an ordinary folder**: Download the ZIP and extract it (or `git clone` it) into any normal folder (for example `opencode-chief-engineer`). Do **not** extract it directly into `%USERPROFILE%\.config\opencode\`.
2. **Open that folder in your AI tool**: Open the extracted folder with **OpenCode Build**, **Codex**, **Antigravity**, or **Claude Code** (any agent with local read/write access).
3. **Copy and paste the complete prompt below**: Review any backup or diff prompts the AI shows you, then fully quit and restart OpenCode once it finishes.

Copy the entire **AI Auto-Setup & Non-Destructive Merge Prompt** below:

```text
Please safely install OpenCode Chief Engineer (v0.1.0 — Public Preview) from the current working directory into my OpenCode global configuration directory. You MUST strictly follow every rule and step below without skipping any item:

1. Identify my global OpenCode config directory and back it up first:
   - Windows target directory: %USERPROFILE%\.config\opencode\
   - macOS / Linux target directory: ~/.config/opencode/
   - If the target directory already exists, make a complete backup into a timestamped sibling directory (for example opencode-backup-YYYYMMDD-HHMMSS) and report the backup path before modifying anything.

2. Strict privacy and credential red lines:
   - NEVER read, print, copy, modify, summarize, or log service.json, auth.json, .env*, API keys, tokens, cookies, or personal project ledgers (PROGRESS-*.md) anywhere on this machine.
   - If you encounter a permission denial, stop immediately and report it honestly — never attempt workarounds.

3. Never pollute the runtime directory with repository metadata:
   - NEVER copy .git, README.md, README.zh-CN.md, LICENSE, .gitignore, .gitattributes, scripts/, or opencode.example.jsonc verbatim into the runtime directory.

4. Install ONLY the 5 workflow files (diff before merging existing files):
   - AGENTS.md -> <target>/AGENTS.md
   - commands/arch.md -> <target>/commands/arch.md
   - commands/progress.md -> <target>/commands/progress.md
   - commands/save-progress.md -> <target>/commands/save-progress.md
   - agents/red-team.md -> <target>/agents/red-team.md
   - If any of these files already exists in the target directory (such as a custom AGENTS.md), show me the key differences and wait for my explicit approval before merging. Never overwrite blindly.

5. Non-destructively merge or initialize opencode.jsonc (never overwrite my model setup):
   - Case A (opencode.jsonc already exists): Keep all of my existing providers / provider, model selection, plugins, and personal preferences intact. Non-destructively merge only $schema, share, policies, permissions, agents.plan, and agents.explore from this repo's opencode.example.jsonc, strictly preserving OpenCode V2 last-match-wins array order: broad defaults first, read-only exceptions in the middle, and sensitive-file / high-risk shell ask & deny rules last so later allow rules never reopen earlier denies.
   - Case B (neither opencode.jsonc nor opencode.json exists): Create a clean initial opencode.jsonc based on opencode.example.jsonc with NO fake API keys or secret placeholders.
   - Note: If the target directory currently uses opencode.json instead of opencode.jsonc, explain that and ask me before creating a second config file.

6. Optional output-language customization (installed copies only):
   - By default, AGENTS.md and commands/progress.md instruct OpenCode to reply and format Build's 4-section handoff in Simplified Chinese. If I want English (or another preferred language) instead, update ONLY the installed copies inside my global config directory after copying — do NOT edit the source repository files. (Leave the default unchanged if I do not ask to switch.)

7. Post-install verification and handoff:
   - Verify all 5 workflow files are in place with intact Frontmatter, confirm the resulting opencode.jsonc parses as valid JSONC with no embedded secrets, and confirm agents.plan retains external_directory allow access to ~/.opencode/plan/*.
   - Give me a concise summary covering the backup location, changed paths, and preserved personal settings.
   - Remind me to completely quit and restart OpenCode desktop, then run the 30-second verification (open any project in Plan mode and run /progress with no arguments to confirm the read-only dashboard responds).
```

#### 30-Second Verification

Once the AI finishes setup, complete these final 2 checks yourself:

1. **Completely quit and restart OpenCode**: Close OpenCode fully (including any system-tray background process), reopen it, and confirm your preferred model is selected via `/models`.
2. **Run `/progress` in any project**: Open any local test folder in OpenCode, switch to **Plan** mode, type `/` to confirm `/arch`, `/progress`, and `/save-progress` appear, and run `/progress` with no arguments. Getting a concise read-only dashboard back (which will honestly note that no ledger exists yet on a brand-new project) confirms the installation is live.

### 4.3 Language Customization Note

Please be aware of one honest default before installing:

- **Why the prompt files are in English while outputs default to Simplified Chinese**: All rule and command files in this repository ([AGENTS.md](AGENTS.md), [commands/arch.md](commands/arch.md), [commands/progress.md](commands/progress.md), [commands/save-progress.md](commands/save-progress.md), and [agents/red-team.md](agents/red-team.md)) are written in clear English, while `AGENTS.md` and `commands/progress.md` currently ask OpenCode to write user-facing explanations, the `/progress` dashboard, and Build's four-section handoff (`结果`, `改动相对路径`, `脱敏验收命令与实测`, `遗留风险或待办`) in **Simplified Chinese** to match the author's everyday workflow.
- **How to switch to English (or any other language)**: After installing the files into your global OpenCode config directory (`%USERPROFILE%\.config\opencode\` or `~/.config/opencode/`), either tell your setup AI to switch the installed output language to English (already supported in Step 6 of the auto-setup prompt above), or edit your installed global copies of `AGENTS.md` (Sections 2 and 7) and `commands/progress.md` (Section 4) to request English or your preferred language.

### 4.4 Manual Setup & Config Merge Guide

If you prefer installing everything step by step yourself:

#### 1. Source-to-Target File Copy Table

First copy your existing `%USERPROFILE%\.config\opencode\` (or `~/.config/opencode/`) folder to a dated backup folder, then copy or merge only these 5 files:

| Source (in this repository) | Destination (OpenCode global config directory) | If a File Already Exists |
| :--- | :--- | :--- |
| [AGENTS.md](AGENTS.md) | `%USERPROFILE%\.config\opencode\AGENTS.md` | **Diff and merge manually** — never blindly overwrite your own global rules |
| [commands/arch.md](commands/arch.md) | `%USERPROFILE%\.config\opencode\commands\arch.md` | Back up your existing command first, then merge or rename |
| [commands/progress.md](commands/progress.md) | `%USERPROFILE%\.config\opencode\commands\progress.md` | Back up your existing command first, then merge or rename |
| [commands/save-progress.md](commands/save-progress.md) | `%USERPROFILE%\.config\opencode\commands\save-progress.md` | Back up your existing command first, then merge or rename |
| [agents/red-team.md](agents/red-team.md) | `%USERPROFILE%\.config\opencode\agents\red-team.md` | Compare permissions before merging |

> Do **not** copy these repository files into your runtime directory: `.git`, `README.md`, `README.zh-CN.md`, `LICENSE`, `.gitignore`, `.gitattributes`, `scripts/`, or an unrenamed `opencode.example.jsonc`.

#### 2. What to Merge from `opencode.example.jsonc` (and What to Leave Alone)

Open [opencode.example.jsonc](opencode.example.jsonc) and review its inline comments. **Golden rule: if you already have a working `opencode.jsonc`, NEVER replace it with the template**, or you will wipe out your existing `providers`, model selections, and personal preferences.

| Config Block | Merge It? | Plain-English Purpose |
| :--- | :--- | :--- |
| Your existing `providers` / `model` / preferences | **Keep untouched** | Your own model connections and settings; intentionally omitted from the template |
| `share` | **Recommended** | Sets `"disabled"` by default so engineering threads are not shared externally by accident |
| `policies` | **Recommended** | Denies experimental remote server pairing (`experimental.server.pair`) by default |
| `permissions` | **Essential** | Sets workspace read/search baseline, blocks sensitive files (`.env`, keys, `auth.json`, `service.json`, browser profiles), and guards risky shell commands with `ask` / `deny` |
| `agents.plan` | **Essential** | Grants Plan `external_directory` access to `~/.opencode/plan/*`, blocks package-install/test shell commands in Plan, and limits Plan subagents to `explore` and `red-team` |
| `agents.explore` | **Recommended** | Bounds the `explore` helper to `steps: 10` and read-only discovery (`read`, `grep`, `glob`) while denying sensitive credential reads |

#### 3. Manual Merge & Activation Steps

1. **If you have no active config yet**: When neither `opencode.jsonc` nor `opencode.json` exists in `%USERPROFILE%\.config\opencode\` (or `~/.config/opencode/`), copy [opencode.example.jsonc](opencode.example.jsonc) there and rename it to `opencode.jsonc` (never write plaintext API keys into files you plan to share).
2. **If you already have `opencode.jsonc`**: Open it in any editor, keep your existing `providers`, models, and preferences, and merge `$schema`, `share`, `policies`, `permissions`, `agents.plan`, and `agents.explore` from the template.
3. **Preserve V2 rule order (`last-match-wins`)**: OpenCode V2 evaluates `permissions` top to bottom and **later matching rules override earlier ones**. Keep broad defaults first → narrow read-only exceptions in the middle → sensitive-file and catastrophic-command `ask` / `deny` rules last so a trailing `allow` never reopens an earlier `deny`.
4. **Select your model**: Sign in / connect your provider as usual and select your model via `/models`.
5. **Completely quit and restart OpenCode**.
6. **Run the 30-second check**: Open any test project in **Plan** mode, type `/` to verify `/arch`, `/progress`, and `/save-progress`, and run bare `/progress`.

### 4.5 1-Minute Safe Uninstall & Rollback

You can revert completely in under a minute at any time:

1. **Completely quit OpenCode**.
2. **Restore your config directory**:
   - **From backup (fastest)**: Move or delete the current `%USERPROFILE%\.config\opencode\` (or `~/.config/opencode/`) and rename your timestamped backup directory back to `opencode`.
   - **Without a backup**: Remove `commands/arch.md`, `commands/progress.md`, `commands/save-progress.md`, `agents/red-team.md` (and `AGENTS.md` if newly copied), and revert the merged `agents.plan`, `agents.explore`, and permission blocks in `opencode.jsonc`.
3. **External project ledgers**: Files in `%USERPROFILE%\.opencode\plan\` (or `~/.opencode/plan/`) are plain Markdown notes (`PROGRESS-<slug>.md`) and are not deleted automatically on uninstall — keep or delete them whenever you like.
4. **Reopen OpenCode** to return to your pre-install setup.

---

## 5. Daily 4-Step Workflow Loop & First Walkthrough

### 5.1 The 4-Step Golden Loop (No Rule Memorization Needed)

Once installed, you never need to memorize `AGENTS.md`. Just repeat this 4-step loop:

1. **Step 1 — Plan with `/arch`**: Open a fresh **Plan** window and run `/arch <your goal or issue>`. Plan restores project memory, inspects local files directly, makes concrete recommendations, and appends a copyable English **Build execution frame** whenever hands-on execution is needed.
2. **Step 2 — Execute in Build**: Open a fresh **Build** window, paste that execution frame, confirm any prompted shell commands after reviewing them, and collect Build's structured 4-section handoff.
3. **Step 3 — Review & Golden Save Point**: Paste Build's handoff back into **Plan**. Plan verifies what actually passed, checks for regressions or gaps, and prepares the next Build frame — **this exact moment is the Golden Save Point**. Run a bare `/save-progress` in Plan to update your external ledger, then safely close both windows to prevent context bloat.
4. **Step 4 — Check status anytime with `/progress`**: Coming back days later or losing track of what is blocked? Run `/progress` with zero arguments in Plan for a 3-second read-only dashboard.

### 5.2 First Walkthrough Example (`csv-expense-summary`)

Here is a complete loop using a generic example project — a local monthly CSV expense merger (`csv-expense-summary`):

1. **Open the project in Plan mode**: Launch OpenCode in your project folder and switch to **Plan**.
2. **Kick off with `/arch`**:
   ```text
   /arch I want a local script that merges multiple monthly CSV expense statements into one clean summary table. Please inspect the sample CSV files in this directory first and plan step 1.
   ```
3. **Plan investigates and emits a Build frame**: Plan reads the sample CSV headers and encoding directly, explains design trade-offs in plain language, and appends a self-contained English `text` **Build execution frame**.
4. **Run the task in Build**: Open a fresh **Build** window, paste the frame, approve prompted verification commands as needed, and receive Build's 4-section handoff.
5. **Paste Build's handoff back into Plan**: Plan verifies the observed output and diffs, then prepares the next Build frame.
6. **Hit the Golden Save Point and run `/save-progress`**: Right after Plan finishes reviewing the round, send bare `/save-progress`. Plan writes verified facts, decisions, dead ends, and a fresh `Current Handoff Summary` into your external ledger, and you can close the old windows cleanly.
7. **Check global progress anytime with `/progress`** (zero arguments; example output below illustrates the compact structure — shown in English here for readability; see [Section 4.3](#43-language-customization-note) for default Chinese vs. English customization):
   ```text
   📊 Monthly CSV Expense Summary Tool

   Overall Status
   🟡 In Progress

   Ultimate Goal
   Deduplicate, validate amounts, and merge monthly CSV statements into one summary table.

   Milestone Progress
   Milestone completion 2/4 (50%)
   - ✅ Sample schema and encoding inspection
   - ✅ Core merge and amount validation script
   - 🟡 Blank trailing rows and mixed date formats
   - ⚪ CLI export and final acceptance

   Top Blocker
   Some exported CSVs contain blank trailing lines and mixed date formats (YYYY/MM/DD and YYYY-MM-DD) that must be normalized during parsing.

   Next Step
   Add date normalization in Build and run regression checks against two edge-case samples (paste the Build frame and approve script execution).
   ```
   *Note: Any percentage strictly represents **milestone completion** over clearly established stages — never code volume, remaining hours, or delivery certainty. When no reliable milestone denominator exists, the dashboard omits percentages entirely.*
8. **Resume seamlessly the next day**: Open a blank **Plan** window and run `/arch Continue with the remaining mixed-date normalization and prepare final acceptance` to pick up immediately where you left off.

---

## 6. How the External Project Memory Ledger Works

- **Dedicated external location**: Active ledgers live at `~/.opencode/plan/PROGRESS-<slug>.md` (`%USERPROFILE%\.opencode\plan\PROGRESS-<slug>.md` on Windows), with historical archives at `~/.opencode/plan/archive/<slug>/NNN.md`.
- **Anti-collision workspace identity**: The first 8 lines of every ledger record a **multi-level directory workspace identity** (never just the leaf folder name). `/arch`, `/progress`, and `/save-progress` verify those first 8 lines before inheriting or writing, preventing collisions across similarly named folders.
- **Canonical 7-section English structure**: Every ledger uses seven standard sections (`## 0. Project and Goals` through `## 6. Open Hypotheses and Risks`) with crisp `[FACT]`, `[DEC-XX]`, `[DEAD-XX]`, and `[HYP]` markers.
- **`Current Handoff Summary`**: Lives inside Section 0 and is rewritten fresh on every explicit save to capture current user priorities, top engineering target, invalidated or deferred directions, and the immediate entry point for the next session.
- **Optional `Milestones`**: Maintained inside Section 4 only when meaningful project stages exist; omitted for open-ended troubleshooting so percentages are never fabricated.
- **Failed routes & reconsideration conditions**: Section 5 records what failed, under what environment and triggers, what was falsified, and what changed condition would justify revisiting it — preventing both blind repetition and permanent bans.
- **Explicit-save only**: Only `/save-progress` or an explicit save request in Plan writes to ledgers; ordinary chat, `/arch`, `/progress`, and all Build sessions never mutate project memory.
- **Why excluded from Git**: Project ledgers contain local paths and private engineering history, so they stay outside both your business repos and this public configuration repo.
- **Precedence when memory lags behind reality**: The workflow always resolves conflicts via **`Latest user input > Current local primary facts > Current Handoff Summary > Historical decisions`** — stale ledgers never override fresh user intent or current code reality.

---

## 7. Safety Boundaries & Known Limitations

Please review these real engineering boundaries before using the workflow:

- **Prompt rules are behavioral guardrails**: Constraints in [AGENTS.md](AGENTS.md) and command files (verify locally, report `Not run` honestly, do not edit without authority) guide model behavior and are not OS-level enforcement.
- **OpenCode permissions are a tool-layer boundary, not an OS sandbox**: [opencode.example.jsonc](opencode.example.jsonc) restricts `read`, `edit`, `shell`, `external_directory`, and `subagent` in OpenCode V2, which lowers accident risk but **does not replace an OS sandbox, VM, or container**.
- **`/progress` relies on Plan's prompt-level read-only discipline**: `/progress` runs under the `plan` agent and does not claim a separate host-enforced read-only isolation layer; to support explicit `/save-progress`, `plan` legitimately retains `external_directory` access to `~/.opencode/plan/*`.
- **Cross-tool isolation requires care**: `read` path denies alone do not automatically restrict every `grep`, `glob`, or `shell` invocation, and shell wildcard patterns are prefix/pattern guards rather than a full shell parser.
- **Audit `external_directory` and `shell` rules before merging**: Review all permission entries and their relative order against your own security posture.
- **Project-level and global configs interact**: A project-local `opencode.jsonc` or `AGENTS.md` inside a specific repository can merge with or override global settings at runtime.
- **Static validation is not runtime acceptance**: [scripts/check-config.mjs](scripts/check-config.mjs) verifies static files, syntax, manifest hygiene, and declared rule order — it cannot prove live runtime behavior for a specific OpenCode version or model.
- **High-impact actions require explicit current-session approval**: Firmware flashing, partitioning/formatting, production data mutation, destructive deletion, remote `git push`, and public releases always require explicit user authorization in the current session.

---

## 8. Static Validation & Troubleshooting

### Run the Static Distribution Self-Check

Open a terminal in the **root directory** of your downloaded `opencode-chief-engineer` repository and run:

```powershell
node --check scripts/check-config.mjs
node scripts/check-config.mjs
```

- **Zero private dependencies**: This script validates only the public distribution itself. It does **not** require any `PROGRESS-*.md` ledger, active `opencode.jsonc`, provider, API key, `npm install`, or internet access.
- **Status meanings**:
  - `PASS`: All static checks in that group succeeded.
  - `FAIL`: Missing/unexpected files, invalid config, malformed Frontmatter, rule-ordering risk, or sensitive pattern found; exits non-zero.
  - `SKIP`: When run in a plain extracted folder without `.git`, only Git-metadata allowlist/ignore checks are honestly reported as `SKIP`, while all standalone static checks still run in full.

### Common Troubleshooting

- **Typing `/` does not show `/arch`, `/progress`, or `/save-progress`**:
  Confirm the `.md` files were copied into `%USERPROFILE%\.config\opencode\commands\` (or `~/.config/opencode/commands/`) — not left only in your download folder — that their `---` Frontmatter headers are intact, and that you completely quit and restarted OpenCode.
- **Existing `opencode.jsonc` errors out or models disappear after merging**:
  Check for missing commas/braces or an accidentally overwritten `providers` block; restore your provider settings from your timestamped backup and merge only `share`, `policies`, `permissions`, and `agents`.
- **External directory permission denied when reading/saving project memory**:
  Verify `agents.plan.permissions` in your active `opencode.jsonc` allows `external_directory` for `~/.opencode/plan/*` without a later broad rule overriding it. If a real host denial occurs, adjust configuration legitimately rather than asking the AI to bypass permissions.
- **No project ledger found on `/arch` or `/progress`**:
  Normal for a newly onboarded project before its first `/save-progress`. Plan will work directly from the current session and local files until you explicitly save.
- **No percentage shown in `/progress`**:
  Intentional whenever no reliable milestone denominator exists or during exploratory troubleshooting, so progress is never fabricated.
- **`node scripts/check-config.mjs` reports `FAIL`**:
  Check the failing group message — common causes include accidentally placing an active `opencode.jsonc` or unapproved file in the repo root, broken Frontmatter, or placing a broad `allow` after sensitive `deny` rules. Fix the root issue instead of weakening checks.
- **Windows CRLF / LF line endings**:
  [.gitattributes](.gitattributes) enforces LF for distribution files, and the Frontmatter parser in [scripts/check-config.mjs](scripts/check-config.mjs) natively handles both LF and CRLF.

---

## 9. Feedback & Contributing

When reporting an issue or suggesting an improvement, please include redacted details:

- OpenCode version and OS version
- Command involved (`/arch`, `/progress`, `/save-progress`, or the static validation command)
- Expected behavior vs. observed behavior
- Minimal redacted reproduction steps

**Privacy & security reminder**: Never attach API keys, auth files (`auth.json`, `service.json`, `.env*`), personal project ledgers (`PROGRESS-*.md`), raw sensitive logs, full personal `opencode.jsonc` files, or private source code to public issues or pull requests.

For maintainers and contributors: this repository enforces a strict default-deny allowlist. Adding any distribution file requires reviewing and updating **both** [.gitignore](.gitignore) and `RELEASE_MANIFEST` in [scripts/check-config.mjs](scripts/check-config.mjs) — never rely on ignore rules as a substitute for reviewing staged files.

---

## How This Project Was Built

This project was developed through a **human-directed, AI-implemented** collaboration. As a non-programmer maintainer, the author defined the real-world engineering pain points, established the workflow boundaries, ran hands-on acceptance checks, and made all final product decisions, while multiple AI agents collaborated to draft and refine most of the rulebook prose, static validation scripts, independent cross-reviews, and bilingual documentation. In practice, this repository itself is an end-to-end demonstration of the workflow operating on a real project. As with any open-source configuration or script, all rules and checks should ultimately be judged by real-world testing and community review.

---

## 10. License

Released under the **MIT License**. See [LICENSE](LICENSE) for full license text and warranty disclaimer.
