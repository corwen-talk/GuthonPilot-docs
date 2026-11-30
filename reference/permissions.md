---
outline: [2, 3]
---

# 权限级别与确认

GuthonPilot 用三道机制保证“写平台必须经过人”：项目的**权限级别**决定 Agent 能看到哪些工具；**确认令牌**只能由人产生；Claude Code 中另有 **PreToolUse 钩子**拦截越权的文件写入与命令。本页依据 `packages/mcp/src/tools.ts`、`packages/change/src/`、`packages/adapters/src/hook.ts`。

## 三个权限级别 {#levels}

在 `.pilot/project.json` 中设置 `permission`（默认 `local-dev`）。MCP 服务每次列工具、调用工具时都重新读取，改完不需要重启客户端（但客户端可能缓存工具列表，必要时重新打开会话）。

| `permission` | 级别 | 可用的工具 |
| --- | --- | --- |
| `read-only` | R | `guthon_workspace`、`guthon_search`、`guthon_read`、`guthon_impact`、`guthon_api_ref`、`guthon_kb`、`guthon_task`（只能 get / list） |
| `local-dev`（默认） | L | 以上全部，加 `guthon_stage`、`guthon_validate`、`guthon_diff`、`guthon_sync`（pull / plan / status / rollback）、`guthon_verify`、`guthon_learn`、`guthon_recover`，`guthon_task` 可 create / advance / rollback |
| `full` | F | 以上全部，加 `guthon_sync` 的 **push** 与 `guthon_create` |

以上列表与 `ToolHost.listFor(<级别>)` 的实际输出一致（read-only 7 个、local-dev 14 个、full 15 个工具）。

- 级别不够的工具不出现在工具列表中；即使直接调用也返回 `PERMISSION_DENIED`。
- 动作级要求：`guthon_sync` 的 `push` 需要 F；`guthon_task` 的 `create` / `advance` / `rollback` 需要 L。
- 读不到项目配置时，MCP 服务按 `local-dev` 处理。

### 怎么选 {#choose}

| 场景 | 建议 |
| --- | --- |
| 只让 Agent 读懂代码、做影响分析 | `read-only` |
| 日常开发：Agent 改代码、校验、出计划，**人在终端推送** | `local-dev` |
| 希望在客户端里一键确认推送、允许 Agent 新建对象 | `full`（每次 push / create 都会弹出客户端确认） |

## 确认模型 {#confirmation}

计划（plan）不写平台；push 才写。push 必须带一个只有人能产生的**确认令牌**。

| 途径 | 谁确认 | 怎么做 |
| --- | --- | --- |
| 客户端内（仅 `full`） | 人在客户端的工具确认弹窗中批准 `guthon_sync push` | 客户端对这次工具调用的批准即人确认；引擎在这次调用内签发令牌并推送。Claude Code 中钩子强制该调用必须询问用户（不会被“始终允许”自动放行） |
| 终端（任何级别） | 人执行 `gpilot sync push <计划号>` | 终端中询问确认（或 `--yes`），自动签发令牌并推送；也可以先 `gpilot sync confirm <计划号>` 取令牌，再 `gpilot sync push <计划号> --token <令牌>` |

令牌的性质：

- **一次性**：令牌在第一个写请求发出之前就标记为已用，同一计划不能推送两次（再推为 `TOKEN_EXPIRED`，`data.reason: used`）。
- **15 分钟**：计划自 plan 起 15 分钟有效，令牌随计划过期（`reason: expired`）。
- **绑定内容**：计划记录暂存内容的摘要，plan 之后暂存再变化，令牌失效（`reason: changed`）。
- **只存加盐哈希**：计划文件中只有每计划随机盐 + sha256，明文只在签发时返回一次，并登记到脱敏器；重新签发会让旧令牌作废。
- **不对模型暴露**：签发令牌的 `confirm` 没有对应的 MCP 工具；工具的返回值里也不含令牌。

### 表结构变更（DDL）需要单独授权 {#ddl}

表的改动在计划中是一个 `op: ddl` 步骤（列出将执行的 DDL 语句与高风险项：删列、改类型、缩短长度、改主键）。DDL 有单独的令牌：

- 终端：`gpilot sync push <计划号> --ddl`，未加 `--yes` 时在主确认之后**再询问一次**；或用 `sync confirm` 取到的 `--ddl-token`。
- 客户端（`full`）：只有 push 调用带 `ddl: true` 时才执行 DDL；客户端确认弹窗中能看到这个参数。
- 没有 DDL 授权时，DDL 步骤列入 `skipped`，表保持暂存。因为同一计划只能推送一次，之后要**重新 plan**，再用新计划号授权 DDL 推送。

### 校验阻断 {#blocked}

plan 时自动执行本地校验：有 error 时计划被阻断；有 warning 且项目没有设置 `validate.allowWarnings: true` 时同样阻断。被阻断的计划不能签发令牌、不能推送（`VALIDATION_FAILED`）。error 永远不能放行。

## Claude Code 的 PreToolUse 钩子 {#hook}

`gpilot setup --clients claude-code` 在 `.claude/settings.json` 中登记钩子，匹配 `Write|Edit|MultiEdit|NotebookEdit|Bash|mcp__guthon__guthon_sync|mcp__guthon__guthon_create`，每次调用这些工具前执行 `gpilot hook pre-tool-use`。

| 工具调用 | 判定 |
| --- | --- |
| `Write` / `Edit` / `MultiEdit` / `NotebookEdit` 的目标在任何 `.pilot/` 目录内 | **拒绝** |
| `Bash` 中出现子命令 `sync confirm`、`sync push`、`task done`、`learn approve`、`learn reject`，不论以什么程序名调用（`gpilot …`、`pnpm gpilot …`、`node …/bin.ts …`，允许中间夹全局选项，如 `gpilot --json -w demo sync push`） | **拒绝**：只能由人在终端执行；拒绝消息列出全部这些子命令 |
| `Bash` 中明显写入 `.pilot/` 的命令：重定向到 `.pilot/`、`rm` / `mv` / `touch` / `mkdir` / `tee` / `chmod` 等的参数在 `.pilot/` 内、`cp` / `rsync` / `ln` 等的目标在 `.pilot/` 内、带 `-i` 的 `sed` / `perl` 等就地修改、`find -delete`、`dd of=…` | **拒绝** |
| `Bash` 中涉及 `.pilot/`（或在 `.pilot/` 内执行）但无法静态判断是否只读的命令（脚本解释器、`sqlite3`、`tar`、`git`、`find -exec` 等） | **询问**用户 |
| `cat`、`ls`、`grep`、`head`、`jq`、`diff` 等只读命令读取 `.pilot/` | 无异议 |
| `mcp__guthon__guthon_sync` 且 `action` 为 `push` | **询问**用户（不能被自动放行） |
| `mcp__guthon__guthon_create` | **询问**用户 |
| 其他 | 无异议，交回客户端正常的权限流程 |

细节：

- 路径判断大小写不敏感，处理 `..`、反斜杠、盘符；Windows 忽略段末的空格与点（`.pilot.` 视为 `.pilot`）；`.pil*`、`.*` 这类能被 shell 展开到 `.pilot` 的通配也算命中。
- `bash -c '…'`、`sh -c`、`cmd /c`、`powershell -Command`、`eval` 的内层命令会递归判断；`sudo`、`env`、`VAR=值` 等前缀会被剥掉。
- “无异议”输出空对象而不是显式 allow，不会替用户自动批准任何写操作。

::: warning 钩子的边界
- 钩子只写给 **Claude Code**。Codex、CodeBuddy、VS Code 以及 Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code 没有这道拦截，相关约束写在入口文件（AGENTS.md、CODEBUDDY.md、copilot-instructions.md、`.trae/rules/project_rules.md`、`.lingma/rules/guthonpilot.md`）中，靠 Agent 遵守，并依靠客户端自己对终端命令的确认：请不要对 shell 命令开“始终允许”。
- 确认令牌本身仍然只能由人产生；但在终端可用的环境中，`gpilot sync push --yes` 对任何能执行命令的进程都有效。

这些都记录在 [已知限制](/qa/known-issues#hook-coverage)。
:::

## Agent 永远做不到的事 {#never}

无论哪个权限级别：

| 事情 | 由什么保证 |
| --- | --- |
| 自己生成或拿到确认令牌 | 签发令牌没有 MCP 工具；令牌不出现在工具返回中 |
| 绕过 stage → validate → plan → 确认 → push 写平台 | 唯一的写入路径在引擎中；Provider 不对工具暴露 |
| 把任务置为 `done`、重新打开已完成的任务 | 引擎中操作者为 Agent 时拒绝（`PERMISSION_DENIED`） |
| 批准或拒绝经验卡 / 规则建议 | 只有人在终端执行 `gpilot learn approve / reject` |
| 推送有 error 的计划 | 校验阻断，error 不可放行 |
| 自动重发写请求 | 写请求从不重试；不确定时只回读判定 |
| 修改范围外的对象 | objects.yaml（`OUT_OF_SCOPE`）与项目 scope（`SCOPE_DENIED`） |
| 修改继承层、只读对象 | INH401 与只读判断（`PERMISSION_DENIED`） |
| 连接生产环境 | 配置不接受 `prod` |
| 读到密码、Key、Cookie | 只在凭据库与守护进程内存中；所有输出经过脱敏 |
| 改写 `.pilot/` 中的基线、暂存、回执（Claude Code） | 钩子拒绝 |
