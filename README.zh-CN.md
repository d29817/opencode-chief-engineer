# OpenCode Chief Engineer

[English](README.md) | **简体中文**

v0.1.0 — Public Preview

面向非程序员与长周期复杂工程管理者的轻量级、模型无关 OpenCode 工程工作流。

---

## 1. 这个项目解决什么问题

在使用 AI 推进跨天、跨周的真实工程项目时，最常见的痛点往往不是“写不出某一段代码”，而是工程失控：

- **跨窗口失忆**：新开一个会话后，AI 忘了项目的验收底线、环境约束和最新优先级。
- **重复踩坑**：之前已经证伪过的方案，换个窗口又被重新尝试一遍。
- **上下文膨胀**：单次对话越来越长，早期噪声干扰当前判断，既浪费额度又容易跑偏。
- **进度与卡点不清**：做了很多零散改动，却说不清离最终目标还有多远、真正阻塞在哪里。

**OpenCode Chief Engineer** 通过一套精简的全局规则、三个日常斜杠命令和一个按需只读红队审查子代理，把 AI 组织成一位用通俗简体中文沟通的“总工程师”：

- **主动调查本地证据**：能由 AI 直接只读检查的目录、配置、接口和代码，绝不反推给用户手工排查。
- **清晰的 Plan / Build 职责分工**：
  - **Plan（规划与调研）**：负责恢复上下文、只读核查本地事实、做出技术取舍、评估交接结果，并在需要动手时直接生成自包含的英文 **Build 执行框**；不直接修改业务项目文件。
  - **Build（执行与验收）**：在明确授权的范围内修改代码、运行验证命令，并在结束时输出固定四段式中文交接单（`结果` / `改动相对路径` / `脱敏验收命令与实测` / `遗留风险或待办`）；绝不改写项目记忆账本。
- **外部化、显式授权的项目记忆**：项目账本统一保存在代码仓库之外的独立目录中，仅在你主动执行保存时更新，既不污染业务仓库，也不把未经证实的闲聊自动写入长期记忆。
- **完全模型无关**：不绑定任何特定模型供应商（Provider）、订阅或固定模型 ID。你可以继续使用自己在 OpenCode 中连接和选择的模型。

> **说明**：这是一个独立的社区工作流配置项目，并非 OpenCode 官方产品或官方内置组件。

---

## 2. 三个日常命令

日常管理项目只需要记住三个命令——**推进找 `/arch`，看盘找 `/progress`，存档找 `/save-progress`**：

| 命令 | 参数要求 | 核心作用 | 是否写入项目记忆 |
| :--- | :--- | :--- | :--- |
| `/arch` | 附带你的目标、问题或 Build 交接结果 | 恢复匹配的项目账本、主动核查本地证据、给出明确下一步建议，并在需要执行时附上可复制的英文 Build 执行框 | 否 |
| `/progress` | **无需任何参数** | 输出简洁的只读中文进度看板（整体状态、总目标、已验证里程碑、核心卡点与下一步），汇报后即停 | 否 |
| `/save-progress` | 可无参数直接运行（也可附简短重点说明） | 自动从当前会话与已核实事实中提炼并更新项目记忆账本与最新交接摘要，必要时安全归档历史条目 | **是**（仅限匹配账本与归档） |

---

## 3. 环境要求与兼容性说明

### 基本要求

- **OpenCode**：支持 OpenCode V2 配置规范（使用 `"$schema": "https://opencode.ai/config.json"` 及有序 `permissions` 规则数组）。
- **操作系统**：**Windows 优先（Windows-first）公开预览版**。文档示例与部分高危命令拦截规则优先针对 Windows 环境编写，同时保留通用路径约定。
- **模型连接**：需要你在自己的 OpenCode 中完成模型登录或供应商配置，并自行选择受支持的模型。
- **Node.js（可选，用于静态自检）**：`Node.js >= 18`（仅使用 Node.js 标准库，无需 `npm install` 或联网；当前版本已在 Node.js v24 环境完成静态校验）。
- **Git（可选）**：用于校验仓库文件白名单与忽略规则；仅阅读文档或手动复制安装本工作流并不要求安装 Git。

### 验证边界说明

为便于判断是否适合你的环境，请区分以下三层事实：

1. **既往私有工作流实践**：本工作流的核心机制（主动式 Plan、`/arch`、`/progress`、`/save-progress` 与按需 `red-team` 审查）源自真实工程项目中的日常使用与迭代。
2. **当前公开版已完成的静态验证**：本 `v0.1.0 — Public Preview` 发行包已通过脚本语法检查、12 文件发行清单核验、V2 配置模板与静态权限顺序审计、Frontmatter（含 LF / CRLF 换行兼容）与负向样本拦截测试，以及干净环境与无 `.git` 独立目录移植性校验。
3. **尚未逐一实测的运行时组合**：本公开预览包尚未在真实 OpenCode 宿主中针对所有 OpenCode 版本、模型供应商、操作系统或第三方插件组合完成端到端运行时验收，不承诺跨所有环境的无差别兼容。

---

## 4. 新手零基础安全安装教程

**重要前提**：把本仓库下载到电脑里**不会**自动生效。仓库内的 [opencode.example.jsonc](opencode.example.jsonc) 也只是静态参考模板，在安装或合并进 OpenCode 全局配置目录之前处于未激活状态。

动手前，先花 15 秒认清三个彼此独立的文件夹：

| 目录角色 | Windows 通用路径 | macOS / Linux 通用路径 | 用途说明 |
| :--- | :--- | :--- | :--- |
| **1. 下载目录（源文件）** | 任意普通文件夹，例如 `opencode-chief-engineer\` | `./opencode-chief-engineer/` | 你下载或克隆下来的公开仓库，用于阅读文档、运行自检和提供安装源文件 |
| **2. OpenCode 全局配置目录（运行目录）** | `%USERPROFILE%\.config\opencode\` | `~/.config/opencode/` | OpenCode 启动时真正读取全局 `AGENTS.md`、`commands/`、`agents/` 和 `opencode.jsonc` 的位置 |
| **3. 外部项目记忆目录（自动生成）** | `%USERPROFILE%\.opencode\plan\` | `~/.opencode/plan/` | 独立保存各项目 `PROGRESS-<slug>.md` 账本与 `archive/<slug>/` 历史归档的位置，不会污染你的业务代码仓库 |

> **提示**：全局配置目录中的 `AGENTS.md` 会对你在 OpenCode 中打开的多个项目生效，安装前请先浏览确认符合你的使用习惯。切勿把整个公开仓库（特别是 `.git`、`README.md`、`README.zh-CN.md`、`LICENSE`、`opencode.example.jsonc`、`scripts/` 等仓库文件）直接整包塞进 OpenCode 运行目录。

### 4.1 配置分工总览表：哪些必须你自己做 vs 哪些直接交给 AI 做

完全不懂 JSONC、不懂命令行也没关系。你不需要自己逐行改配置文件，先看清下面这份分工表：

| 事项分类 | 具体要做的内容 | 说明 |
| :--- | :--- | :--- |
| **必须你自己做（共 4 件事）** | **1. 安装基础软件** | 提前装好支持 V2 配置的 OpenCode；如果要跑静态自检脚本，可选装 `Node.js >= 18` |
| | **2. 接入并选择你的模型** | 在 OpenCode 里登录账号或接入自己的供应商，并通过 `/models` 选中常用模型（本项目不绑死任何厂商、不包含任何 API Key） |
| | **3. 改完配置后彻底重启** | 安装或合并完配置文件后，**彻底退出并重新打开** OpenCode 桌面端，新规则和斜杠命令才会生效 |
| | **4. 关键节点亲自把关** | 日常遇到高危操作弹窗（如删文件、推远端、改系统）时亲自确认授权；每完成一个阶段，手动敲 `/save-progress` 存档 |
| **可以直接交给 AI Agent 自动做（共 4 件事）** | **1. 带时间戳完整备份** | 先把你原有的 `%USERPROFILE%\.config\opencode\` 完整备份到一个带时间戳的安全目录，确保随时可还原 |
| | **2. 核对并安装规则与命令** | 自动检查并复制 `AGENTS.md`、`commands/arch.md`、`commands/progress.md`、`commands/save-progress.md`、`agents/red-team.md`；若已有同名自定义文件，先展示差异征得同意再合并，绝不盲目覆盖 |
| | **3. 无损合并安全权限配置** | 把 `opencode.example.jsonc` 里的通用安全权限无损合并到你的 `opencode.jsonc`，完整保留你现有的 Provider、模型与个人偏好，严格遵守 OpenCode V2 后置规则优先顺序，绝不读取或修改 `service.json`、`auth.json`、`.env*` |
| | **4. 检查语法与遗漏项** | 安装后核查文件是否齐全、JSONC 是否有少逗号或括号不匹配等语法错误 |

### 4.2 推荐方式（方式一）：直接用 AI Agent 帮你一键完成配置（小白免手改 JSONC）

如果你不想手动编辑 `opencode.jsonc`，强烈推荐直接让具备本机文件读写能力的 AI 工具替你完成备份、安装与无损合并，全程只需 3 步：

1. **下载仓库到普通文件夹**：在网页上点击下载 ZIP 并解压（或使用 `git clone`）到电脑里任意普通文件夹（例如 `opencode-chief-engineer`），**不要**直接解压到 `%USERPROFILE%\.config\opencode\`。
2. **用 AI 工具打开该文件夹**：用 **OpenCode Build**、**Codex**、**Antigravity** 或 **Claude Code** 等具备本机读写权限的 AI 工具打开刚解压的仓库目录。
3. **复制粘贴下方完整 Prompt 发给 AI**：如实确认 AI 提出的备份与差异合并提示，等待 AI 完成后彻底退出并重启 OpenCode。

可直接整段复制以下「AI 自动安装与无损合并 Prompt」：

```text
请帮我把当前工作目录中的 OpenCode Chief Engineer（v0.1.0 — Public Preview）安全安装到我的 OpenCode 全局配置目录中。你必须严格遵守以下全部安全约束与步骤，绝不跳过任何一项：

1. 先识别目标运行目录并做完整备份：
   - Windows 目标目录：%USERPROFILE%\.config\opencode\
   - macOS / Linux 目标目录：~/.config/opencode/
   - 如果目标目录已存在，先把它完整备份到一个同级且带时间戳的安全备份目录（例如 opencode-backup-YYYYMMDD-HHMMSS），并告诉我备份目录路径；备份完成后再进行任何改动。

2. 绝对隐私与凭据红线：
   - 严禁读取、打印、复制、修改、总结或输出目标目录或本机任何位置的 service.json、auth.json、.env*、密钥、Token、Cookie 或个人项目账本（PROGRESS-*.md）。
   - 如果遇到权限拒绝，立即停止并如实报告，绝不尝试绕过。

3. 严禁把仓库杂项塞进运行目录：
   - 严禁把当前仓库中的 .git、README.md、README.zh-CN.md、LICENSE、.gitignore、.gitattributes、scripts/、opencode.example.jsonc 原样复制进运行目录。

4. 仅安装 5 个工作流文件（遇同名文件先对比再合并）：
   - AGENTS.md -> 目标目录/AGENTS.md
   - commands/arch.md -> 目标目录/commands/arch.md
   - commands/progress.md -> 目标目录/commands/progress.md
   - commands/save-progress.md -> 目标目录/commands/save-progress.md
   - agents/red-team.md -> 目标目录/agents/red-team.md
   - 如果目标目录中已经存在自定义 AGENTS.md 或任何同名命令/子代理文件，必须先向我展示核心差异并征得我明确同意后再合并，绝不盲目覆盖。

5. 无损合并或初始化 opencode.jsonc（严禁覆盖我的模型配置）：
   - 情况 A（目标目录已有 opencode.jsonc）：完整保留我原有的 providers / provider、模型选择、插件与个人偏好设置；仅把当前仓库 opencode.example.jsonc 中的 $schema、share、policies、permissions、agents.plan、agents.explore 规则无损合并进去，并严格保持 OpenCode V2 的 last-match-wins（后置规则优先生效）顺序：宽泛默认规则在前，只读例外居中，敏感文件与高危命令的 ask / deny 规则在后，确保后面的 allow 不会意外重新放开前面的 deny。
   - 情况 B（目标目录尚无 opencode.jsonc 且无 opencode.json）：基于 opencode.example.jsonc 生成一份干净的初始 opencode.jsonc，不要填入任何假 API Key 或占位密钥。
   - 注意：如果目标目录原本使用的是 opencode.json 而非 opencode.jsonc，请先说明情况并征求我意见，避免同时存在两份冲突配置。

6. 安装后检查与收尾交付：
   - 核对 5 个工作流文件是否就位且 Frontmatter 完好，验证最终 opencode.jsonc 的 JSONC 语法无报错、无敏感凭据写入，且保留了 agents.plan 对 ~/.opencode/plan/* 的 external_directory 访问规则。
   - 用通俗简体中文向我汇报：备份位置、实际改动的路径清单、合并前后保留了哪些个人设置。
   - 最后明确提醒我：彻底退出并重新打开 OpenCode 桌面端，然后按 30 秒验证步骤（在任意项目打开 Plan 窗口输入 /progress 确认返回只读看板）检查生效情况。
```

#### 30 秒验证是否安装成功

AI 汇报安装完成后，请亲自做完最后这 2 步：

1. **彻底退出并重启 OpenCode**：完全关闭 OpenCode 窗口（含系统托盘驻留进程，如有），再重新打开；确认你在 `/models` 中已选中自己平时使用的模型。
2. **在任意项目里敲 `/progress`**：打开任意一个本地测试项目文件夹，切换到 **Plan** 模式，在输入框输入 `/` 查看是否出现 `/arch`、`/progress`、`/save-progress`，然后直接发送一次无参数的 `/progress`。只要正常返回简洁的中文只读看板（首次尚无账本时会如实提示暂无账本），即说明安装生效。

### 4.3 方式二：纯手工安装与配置文件合并说明

如果你更习惯自己一步步操作，可以完全手工完成安装。

#### 1. 源目录 → 目标目录一一对应复制清单

先将原有的 `%USERPROFILE%\.config\opencode\`（macOS / Linux 为 `~/.config/opencode/`）整个文件夹复制一份重命名为带日期的备份，然后仅核对并放入以下 5 个文件：

| 源目录（下载的本仓库内） | 目标目录（OpenCode 全局配置目录） | 已有同名文件时怎么办 |
| :--- | :--- | :--- |
| [AGENTS.md](AGENTS.md) | `%USERPROFILE%\.config\opencode\AGENTS.md` | **先对比再手工合并**，不要直接覆盖你原有的全局规则 |
| [commands/arch.md](commands/arch.md) | `%USERPROFILE%\.config\opencode\commands\arch.md` | 若已有同名命令，先备份原文件再合并或改名 |
| [commands/progress.md](commands/progress.md) | `%USERPROFILE%\.config\opencode\commands\progress.md` | 若已有同名命令，先备份原文件再合并或改名 |
| [commands/save-progress.md](commands/save-progress.md) | `%USERPROFILE%\.config\opencode\commands\save-progress.md` | 若已有同名命令，先备份原文件再合并或改名 |
| [agents/red-team.md](agents/red-team.md) | `%USERPROFILE%\.config\opencode\agents\red-team.md` | 若已有同名子代理，先对比权限再决定合并 |

> 以下仓库文件**不要**复制到运行目录：`.git`、`README.md`、`README.zh-CN.md`、`LICENSE`、`.gitignore`、`.gitattributes`、`scripts/` 以及原样命名的 `opencode.example.jsonc`。

#### 2. 怎么合并 `opencode.example.jsonc`（用大白话讲清哪些要动、哪些别动）

打开本仓库里的 [opencode.example.jsonc](opencode.example.jsonc)，里面每一段都有详细注释。请记住最核心的原则：**如果你已经有一个正在用的 `opencode.jsonc`，绝对不要直接用模板文件覆盖它！** 因为你的现有文件里保存着你连接好的模型供应商（`providers`）、常用模型和个人习惯设置，直接覆盖会导致你的模型配置全部丢失。

| 配置块 | 要不要合并？ | 用大白话解释它的作用 |
| :--- | :--- | :--- |
| `providers` / `model` 等你原有的个人配置 | **原样保留，不要动** | 这是你自己的模型连接与偏好，本模板故意留空，防止绑死厂商或冲掉你的设置 |
| `share` | **建议合并** | 默认设为 `"disabled"`，防止误操作把工程对话外链分享出去 |
| `policies` | **建议合并** | 默认禁用实验性远程配对（`experimental.server.pair`），收紧外部暴露面 |
| `permissions` | **核心必合并** | 定义全局读写范围、敏感文件拦截（`.env`、密钥、`auth.json`、`service.json`、浏览器数据等）与高危 Shell 命令询问/拦截 |
| `agents.plan` | **核心必合并** | 专门放行 Plan 访问外部项目记忆目录 `~/.opencode/plan/*`，并限制 Plan 的高危命令与子代理白名单（仅放行 `explore` 与 `red-team`） |
| `agents.explore` | **建议合并** | 把辅助探索子代理限制在有限步数（`steps: 10`）和只读检索（`read` / `grep` / `glob`）范围内，同时屏蔽敏感凭据读取 |

#### 3. 手工合并与生效步骤

1. **尚无激活配置时**：如果 `%USERPROFILE%\.config\opencode\` 下还没有 `opencode.jsonc`（也没有 `opencode.json`），可以直接把 [opencode.example.jsonc](opencode.example.jsonc) 复制过去并重命名为 `opencode.jsonc`（不要把任何明文 API Key 写进准备公开分享的文件）。
2. **已有激活配置时**：用任意文本编辑器打开现有的 `opencode.jsonc`，保留你原有的 `providers`、模型与个人偏好，将模板中的 `$schema`、`share`、`policies`、`permissions` 以及 `agents.plan`、`agents.explore` 合并进去。
3. **严格遵守 V2 权限顺序（后置规则优先）**：OpenCode V2 从上到下匹配 `permissions` 数组，**排在后面的匹配规则会覆盖前面的规则**。合并时务必保持：**宽泛默认规则在前 → 只读例外居中 → 敏感文件与高危命令的 `ask` / `deny` 规则放在最后**，防止后面误放一条宽泛 `allow` 把前面的 `deny` 重新打开。
4. **连接并选好模型**：在 OpenCode 中按常规流程登录账号或接入供应商，并用 `/models` 选好模型。
5. **彻底退出并重启 OpenCode**：保存所有修改后完全退出再重新启动 OpenCode。
6. **30 秒验证**：打开任意本地测试目录，切到 **Plan**，输入 `/` 确认能看到 `/arch`、`/progress`、`/save-progress`，并发送无参数的 `/progress` 确认正常返回只读看板。

### 4.4 1 分钟安全卸载与回退到安装前备份

如果你试用后想恢复原状，随时可以在 1 分钟内安全回退：

1. **彻底退出 OpenCode**。
2. **恢复配置目录**：
   - **有备份时（最快）**：把当前的 `%USERPROFILE%\.config\opencode\` 移走或删除，然后将安装前保存的带时间戳备份文件夹改回 `opencode` 放回原位即可。
   - **无备份时（逐项撤回）**：删除你放入的 `commands\arch.md`、`commands\progress.md`、`commands\save-progress.md`、`agents\red-team.md`（以及若为全新复制的 `AGENTS.md`），并在 `opencode.jsonc` 中移除你手动合入的 `agents.plan`、`agents.explore` 等规则块。
3. **关于外部项目账本**：`%USERPROFILE%\.opencode\plan\`（或 `~/.opencode/plan/`）里的 `PROGRESS-<slug>.md` 是纯 Markdown 笔记，卸载工作流不会自动删除它们；你可以随时打开查阅，不需要时直接手工删除即可。
4. **重新打开 OpenCode**，即可恢复至安装前状态。

---

## 5. 小白日常怎么用：不用背规则的 4 步黄金闭环与上手示例

### 5.1 不用背规则的 4 步黄金闭环

安装好以后，你完全不需要背诵 `AGENTS.md` 里的任何条款，日常推进项目只要循环下面这 4 步：

1. **第 1 步（Plan 规划）**：新开一个空白的 **Plan** 窗口，敲 `/arch 加上你今天的目标或问题`。Plan 会自己去接上项目记忆账本、主动检查本地文件并和你确认方案，需要动手时会自动在回复末尾附上一份可直接复制的英文 **Build 执行框**。
2. **第 2 步（Build 执行）**：新开一个空白的 **Build** 窗口，把刚才那段英文执行框原样贴进去让它干活（遇到需要授权的命令弹窗，你看清内容确认安全后放行）。干完活后，Build 会交回一份固定的**四段中文交接单**（`结果` / `改动相对路径` / `脱敏验收命令与实测` / `遗留风险或待办`）。
3. **第 3 步（复盘 + 黄金存档点）**：把 Build 给的四段中文交接单原样贴回 **Plan** 窗口。Plan 会帮你核对到底做没做成、有没有遗漏，并给出下一轮的 Build 执行框——**就在这一刻，就是最佳“黄金存档点”**！顺手在 Plan 里敲一个不带任何参数的 `/save-progress` 把最新结论存进外部账本，存完就可以放心关掉这两个旧窗口，防止对话越来越长导致上下文膨胀和跑偏。
4. **第 4 步（随时看全局）**：隔了几天回来，或者随时忘了整体做到哪一步、现在卡在哪儿，不用翻旧聊天记录，直接在任意 Plan 窗口敲一个无参数的 `/progress`，三秒看懂全局进度看板。

### 5.2 第一次上手示例（CSV 账单汇总小项目）

下面以一个虚构的通用小项目——“本地月度费用 CSV 汇总工具（`csv-expense-summary`）”为例，完整演示上面这 4 步闭环：

1. **在 Plan 中打开项目**：进入你的项目文件夹启动 OpenCode，确认当前处于 **Plan** 模式。
2. **用 `/arch` 发起目标**：
   ```text
   /arch 我想做一个把每月多份 CSV 账单合并成汇总表的本地脚本，请先帮我看看目录里现有的样例文件结构并规划第一步。
   ```
3. **由 Plan 主动调查并生成 Build 执行框**：Plan 会自动只读检查目录中的样例 CSV 表头与编码情况，用通俗中文说明方案取舍，并在回复末尾直接附上一份自包含的英文 `text` **Build 执行框**。
4. **交由 Build 实施与实测**：新开 **Build** 会话，粘贴刚才的英文执行框。Build 在授权范围内编写脚本并运行验证命令（期间若触发 `shell` 询问提示，确认无误后放行），最后输出四段式中文交接单。
5. **把 Build 交接单贴回 Plan 复盘**：将 Build 的中文交接单复制回 **Plan**（可直接粘贴或配合 `/arch`），Plan 会核对实测输出与代码改动，并准备好下一阶段的 Build 执行框。
6. **到达“黄金存档点”，顺手敲 `/save-progress`**：当 Plan 复盘确认本轮结果无误、并给出下一轮方向时，直接在 Plan 输入无参数的 `/save-progress`。AI 会自动提炼已核实事实、决策、踩坑记录和最新交接摘要写入外部账本，随后即可放心关闭旧窗口。
7. **随时用 `/progress` 查看全局状态**：无需参数，直接输入 `/progress`，三秒获得紧凑的中文进度看板：
   ```text
   📊 本地月度费用 CSV 汇总工具

   整体状态
   🟡 进行中

   总目标
   将多份月度 CSV 账单自动去重、校验金额并合并生成汇总表。

   里程碑进度
   里程碑完成率 2/4（50%）
   - ✅ 样例字段与编码核查
   - ✅ 基础合并与金额校验脚本
   - 🟡 异常空行与日期格式兼容
   - ⚪ 命令行导出与最终验收

   当前最重要的卡点
   部分导出文件包含空尾行与混合日期格式（YYYY/MM/DD 与 YYYY-MM-DD），需在解析层统一归一化。

   下一步
   在 Build 中补充日期归一化逻辑并用两份边界样例完成回归测试（需你在切换至 Build 时粘贴执行框并确认运行脚本）。
   ```
   *注：看板中的百分比严格代表已明确阶段的**里程碑完成率**，不等同于代码量、剩余工时或交付承诺；若项目尚无可靠里程碑分母，看板会自动省略百分比。*
8. **下次打开新窗口无缝续接**：隔天新开空白 Plan 窗口，输入 `/arch 继续处理昨天剩下的日期格式兼容并准备验收`，即可立即恢复上下文继续推进。

---

## 6. 项目记忆账本如何工作

- **独立外部存储路径**：主账本位于 `~/.opencode/plan/PROGRESS-<slug>.md`（Windows 下为 `%USERPROFILE%\.opencode\plan\PROGRESS-<slug>.md`），历史归档位于 `~/.opencode/plan/archive/<slug>/NNN.md`。
- **单项目单账本与防撞名校验**：每个账本前 8 行内必须记录**多级目录工作区标识**（而非仅看最后一级文件夹名）。`/arch`、`/progress` 与 `/save-progress` 都会先核对前 8 行，防止两个同名子目录串联或误覆盖。
- **固定七段式英文结构**：账本采用清晰的七个标准章节（`## 0. Project and Goals` 至 `## 6. Open Hypotheses and Risks`），统一区分已核实事实 `[FACT]`、当前决策 `[DEC-XX]`、失败路径 `[DEAD-XX]` 与待验证假设 `[HYP]`。
- **`Current Handoff Summary`（当前交接摘要）**：位于第 0 节内部，每次显式保存时由 AI 自动重写，浓缩当前最核心诉求、优先目标、已推翻或暂缓的方向以及下一窗口的直接切入点，防止新窗口机械执行过期的旧计划。
- **可选的 `Milestones`（里程碑列表）**：位于第 4 节内部，仅当项目具备清晰阶段划分时由 AI 自动维护；对于开放式排障等不适合硬拆阶段的任务会自动省略，绝不强凑百分比。
- **失败路径与重审条件**：第 5 节专门记录某条技术路线在什么环境、因何失败、证伪范围是什么，以及未来在什么条件变化时才值得重新评估，避免无新证据时反复踩同一处坑。
- **仅限显式保存**：只有运行 `/save-progress` 或在 Plan 中明确要求保存记忆时才会写入账本；普通聊天、`/arch`、`/progress` 审计以及任何 Build 会话都不会自动改写记忆。
- **为什么不包含在 Git 仓库中**：项目账本可能包含本地工作区路径与具体业务演进细节，因此既不放入你的业务代码仓库，也严格排除在本公开配置仓库之外。
- **账本滞后与优先级裁决**：如果你在保存账本后又做了新改动或改变了主意，已保存账本自然会滞后于现状。因此工作流严格执行 **`最新用户输入 > 当前本地一手事实 > Current Handoff Summary > 历史决策`** 的优先级，绝不拿旧账本压制你的最新意图或当前真实代码状态。

---

## 7. 安全边界与已知限制

请在安装和使用前了解以下真实工程边界：

- **提示词规则属于行为护栏**：[AGENTS.md](AGENTS.md) 与命令文件中的约束（如先查证据、诚实汇报 `未运行`、不擅自改文件）属于模型行为规范，本身不是操作系统级强制隔离。
- **OpenCode 权限提供工具层防线，但不是操作系统沙箱**：[opencode.example.jsonc](opencode.example.jsonc) 通过 OpenCode V2 权限规则限制 `read`、`edit`、`shell`、`external_directory` 与 `subagent`，能有效降低误操作风险，但**不能替代操作系统沙箱、虚拟机或容器隔离**。
- **`/progress` 基于 Plan 提示词级只读纪律**：`/progress` 复用 `plan` Agent 运行，并未声称新增宿主强制只读隔离层；为了支持显式 `/save-progress`，`plan` 在配置中合法拥有对 `~/.opencode/plan/*` 的外部目录访问能力。
- **跨工具隔离需综合看待**：单独的 `read` 路径拒绝规则并不能自动阻断所有 `grep`、`glob` 或 `shell` 访问；同时 `shell` 通配符匹配只是命令前缀/模式护栏，并非完整的 Shell 语法解析器。
- **安装前请审阅外部目录与命令权限**：请结合自身安全需求审阅 `external_directory` 与 `shell` 规则，尤其是合并到已有全局配置时的先后顺序。
- **项目级与全局配置会叠加交互**：如果某个具体工程仓库内自带项目级 `opencode.jsonc` 或项目级 `AGENTS.md`，运行时会与全局配置发生合并或覆盖。
- **静态检查不等同于运行时验收**：仓库自带的 `check-config.mjs` 仅能验证静态文件完整性、语法与声明规则，不能证明具体 OpenCode 版本或具体模型在实时会话中的行为表现。
- **高危操作与对外发布必须由用户显式授权**：AI 给出的工程结论始终需要一手证据与实测支撑；涉及刷写固件、磁盘分区格式化、生产数据变更、破坏性删除、向远端 `git push` 或公开发布等高影响操作，均须由你在当前会话中明确授权。

---

## 8. 静态校验与常见问题排查

### 运行静态发行包自检

在下载后的 `opencode-chief-engineer` **仓库根目录**下打开终端（PowerShell 或命令行），依次运行：

```powershell
node --check scripts/check-config.mjs
node scripts/check-config.mjs
```

- **无需任何私人依赖**：该校验脚本仅校验当前公开发行包本身，**不需要**你预先创建任何 `PROGRESS-*.md` 项目账本，**不需要**配置 `opencode.jsonc`、模型供应商或 API Key，也**不需要**联网或执行 `npm install`。
- **输出状态说明**：
  - `PASS`：该逻辑分组静态检查全部通过。
  - `FAIL`：发现缺失文件、非法配置、Frontmatter 错误、权限顺序风险或潜在敏感模式，脚本将以非零退出码终止。
  - `SKIP`：当你在不含 `.git` 目录的纯解压文件夹中运行自检时，仅依赖 Git 元数据的白名单与忽略规则检查会如实标记为 `SKIP`，其余独立静态检查仍会完整执行。

### 常见问题排查

- **输入 `/` 看不到 `/arch`、`/progress` 或 `/save-progress`**：
  确认 `.md` 命令文件已复制到 `%USERPROFILE%\.config\opencode\commands\`（而非仅留在下载目录），文件顶部的 `---` Frontmatter 未被破坏，并已彻底退出重启 OpenCode。
- **合并后现有 `opencode.jsonc` 报错或模型不可用**：
  检查合并时是否遗漏了逗号、花括号，或误删了你原有的 `providers` 配置块；对照带时间戳的备份目录恢复供应商设置后，仅合并 `share`、`policies`、`permissions` 与 `agents`。
- **保存或读取项目记忆时提示外部目录权限不足**：
  检查激活的 `opencode.jsonc` 中 `agents.plan.permissions` 是否包含针对 `~/.opencode/plan/*` 的 `external_directory` `allow` 规则，且未被排在后面的宽泛规则覆盖。若遇到宿主真实权限拒绝，请在配置中正当调整授权，不要尝试让 AI 绕过权限控制。
- **运行 `/arch` 或 `/progress` 时发现尚无项目账本**：
  新接入的项目在首次执行 `/save-progress` 之前本来就没有账本，属于正常现象。Plan 会直接基于当前对话和本地代码开展工作，待阶段性核实后再运行 `/save-progress` 创建即可。
- **`/progress` 看板没有显示完成百分比**：
  当项目还没有建立可靠的里程碑总分母，或正处于探索性排障阶段时，工作流会故意省略百分比以防虚构进度，只展示当前阶段、已核实进展与核心卡点。
- **`node scripts/check-config.mjs` 报告 `FAIL`**：
  阅读报错所在分组提示——常见原因包括在发行目录内误放了激活态 `opencode.jsonc` 或未授权额外文件、Frontmatter 被改坏，或权限规则中在敏感 `deny` 之后又添加了宽泛 `allow`。按提示修正问题后重跑，不要通过删减安全检查来换取通过。
- **Windows 下的 CRLF / LF 换行符差异**：
  本仓库通过 [.gitattributes](.gitattributes) 将发行文件统一约束为 LF 换行，同时 [scripts/check-config.mjs](scripts/check-config.mjs) 的 Frontmatter 解析器原生兼容 LF 与 CRLF 两种换行格式。

---

## 9. 反馈与参与贡献

如果你在使用过程中发现配置问题或希望提出改进建议，欢迎在反馈时附上以下脱敏信息：

- OpenCode 版本号与操作系统版本
- 触发问题的具体命令（如 `/arch`、`/progress`、`/save-progress` 或静态自检命令）
- 预期行为与实际观察到的现象
- 最小化的脱敏复现步骤

**隐私与安全提醒**：请**切勿**在任何公开反馈、讨论或代码提交中附带 API 密钥、认证文件（`auth.json`、`service.json`、`.env*`）、个人项目记忆账本（`PROGRESS-*.md`）、原始敏感日志、完整私人 `opencode.jsonc` 或私有业务项目源码。

对于维护者与贡献者：本仓库采用严格的默认拒绝白名单策略。若确需新增发行文件，必须同时审阅并同步更新 [.gitignore](.gitignore) 的显式放行列表与 [scripts/check-config.mjs](scripts/check-config.mjs) 中的 `RELEASE_MANIFEST`，绝不能仅靠忽略规则替代对拟提交文件内容的逐一审查。

---

## 项目构建方式说明（AI 协作透明声明）

本项目采用**人类主导、AI 协作实现（Human-directed, AI-implemented）**的方式完成。作为非专业开发者的项目维护者，作者负责提出真实工程痛点、划定工作流与安全边界、开展实际使用验收并做出全部最终决策；大部分规则文本、静态校验脚本、多轮独立交叉审查以及双语文档，则由多个 AI Agent 协作起草与迭代完善。这个仓库本身就是该工作流在真实项目中的一次完整落地实践。与任何开源配置或脚本一样，本仓库中的所有规则与检查逻辑最终仍应以实际环境测试与开源社区审阅为准。

---

## 10. 许可证

本项目基于 **MIT License** 开源发布，完整授权与免责声明条款请参阅本地 [LICENSE](LICENSE) 文件。
