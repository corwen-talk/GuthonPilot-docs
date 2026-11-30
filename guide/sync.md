# 同步、确认与推送

本页讲清楚三件事：如何把平台上的变化拉下来；变更计划里有什么；以及**确认到底由谁、在哪里给出**。

## 拉取与合并

```bash
gpilot pull           # 增量（按 versionMac 跳过未变对象）
gpilot pull --full    # 全量
```

Agent 用 `guthon_sync`（action: pull）做同样的事。每个对象有三份内容：基线（上次同步时的平台内容）、工作副本（`src/`）、平台当前内容。拉取时：

| 本地 | 平台 | 结果 |
| --- | --- | --- |
| 未改 | 未变 | 不动 |
| 未改 | 有变化 | 直接更新工作副本与基线 |
| 已改 | 有变化 | 三方合并：不重叠的修改自动合并；重叠时**保留本地内容**并生成冲突记录 |

实测：他人（dev02）在平台上改了 `getAvailQty`，本地也有未推送的修改，拉取后自动合并：

```json
{ "mode": "incremental", "added": [], "updated": ["menu:SYS-WMS/MK-WMS", "proc:DS-WMS/PR-WMS-STOCK.getAvailQty"],
  "unchanged": [], "conflicts": [], "removedRemotely": [], "pulledAt": "2026-11-27T19:35:45.662Z" }
```

冲突的处理见 [冲突、恢复与回退](/guide/recovery)。

## 变更计划（plan）

Agent 调用 `guthon_sync`（action: plan, taskId），你也可以在终端执行：

```bash
gpilot sync plan T20261127-03
```

```text
已生成变更计划 P20261127193716-1afbac01（2026-11-27T19:52:16.225Z 前有效）：
  save proc:DS-WMS/PR-WMS-STOCK.getAvailQty
  save page:SYS-WMS/PG-WMS-SKU-EDIT
确认无误后执行：gpilot sync push P20261127193716-1afbac01（表结构变更另加 --ddl）
```

生成计划前，引擎会：

1. 检查暂存与工作副本一致、基线没有在暂存后移动。不一致时返回 `HASH_MISMATCH`，`data.problems` 列出原因（如“暂存与工作副本不一致”“暂存之后基线已变化”），`data.action` 提示“重新执行 guthon_stage 暂存最新内容，或撤销暂存之后对文件的修改”。
2. **重新从平台读取每个对象的版本**。平台上已被他人修改时返回 `BASELINE_STALE`，要求先 pull 合并。
3. 对全部暂存对象再做一次本地校验。

计划的内容（工具返回，节选）：

```json
{ "planId": "P20261127193401-23ca6b17", "taskId": "T20261127-02",
  "createdAt": "2026-11-27T19:34:01…", "expiresAt": "2026-11-27T19:49:01…", "blocked": false,
  "steps": [
    { "index": 1, "id": "table:DS-WMS/~WMS_MOVE", "op": "create", "highRisk": false, "risks": [], … },
    { "index": 2, "id": "table:DS-WMS/~WMS_MOVE", "op": "ddl", "ddl": ["CREATE TABLE WMS_MOVE (…);"], "highRisk": false, … },
    { "index": 3, "id": "proc:DS-WMS/~PR-WMS-STOCK.stockMove", "op": "create", … },
    … ],
  "validation": { "summary": { "error": 0, "warning": 0, "info": 0 }, "diagnostics": [] },
  "contentDigest": "…", "needsDdlToken": true,
  "confirmation": { "how": ["「完整」权限：调用 guthon_sync push（含表结构变更时带 ddl: true），由用户在客户端的确认弹窗中批准",
                            "其他权限：请用户在终端执行 gpilot sync push P20261127193401-23ca6b17（含表结构变更时加 --ddl）"], "needsDdlToken": true } }
```

| 字段 | 含义 |
| --- | --- |
| `steps[].op` | `save`（修改）、`create`（新建）、`ddl`（表结构变更） |
| `steps[].highRisk` / `risks` | 删列、改类型、缩短长度、改主键为高风险 |
| `blocked` | 校验有 error（或有 warning 且未放行）时为 true，不能推送 |
| `expiresAt` | 计划生成后 **15 分钟**内有效 |
| `contentDigest` | 计划内容摘要；推送时内容变了就拒绝 |
| `needsDdlToken` | 计划含 DDL，需要单独确认 |

Agent 必须把计划原样展示给你：对象清单、操作类型、DDL 与高风险项。

## 确认：由谁、在哪里

确认只能由人产生，模型不能自行生成确认令牌。具体方式取决于项目的权限级别（`.pilot/project.json` 的 `permission`）：

### 「完整」权限（`full`）：在客户端里批准

1. Agent 调用 `guthon_sync`（action: push, planId）。
2. 客户端弹出工具调用确认。**你批准，就是确认**。Claude Code 的钩子对每次 push 都强制弹窗（“推送到谷神平台必须由用户确认：请核对变更计划后再批准。”），不会被自动放行。
3. 计划含 DDL 时：
   - 不带 `ddl: true` 的推送会跳过 DDL 步骤（`skipped`，reason `ddlTokenRequired`），计划随即用掉；
   - 要执行 DDL，Agent 需**重新 plan**，再调用 push 并带 `ddl: true`，你在弹窗中再确认一次；
   - 推荐的做法是第一次推送就带 `ddl: true`：表 / 视图的 DDL 在同一次推送中执行，客户端的确认弹窗会注明这次推送包含 DDL，请看清后再批准。
   - 不要对同一个计划再推送一次，计划推送过就作废（`TOKEN_EXPIRED`，reason `used`）。

::: warning 其他客户端没有钩子
Codex、CodeBuddy、VS Code 以及 Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code 不安装 GuthonPilot 的钩子，「完整」权限下的确认完全依赖客户端自己的工具确认。请确认这些客户端没有被设置为自动批准 guthon 的工具调用；拿不准时保持「本地开发」权限，由你在终端推送。
:::

### 「本地开发」权限（默认）：在终端推送

Agent 没有 push 工具（调用返回 `PERMISSION_DENIED`）。它会请你在终端执行：

```bash
gpilot sync push <计划号>          # 交互确认后推送；DDL 步骤会被跳过
gpilot sync push <计划号> --ddl    # 连同 DDL 一起：先确认推送，再单独确认 DDL
gpilot sync push <计划号> --yes    # 不再询问（你已经核对过计划）
```

没有终端交互（例如在脚本里）又没加 `--yes` 时：

```text
CONFIRM_REQUIRED: 平台写入需要人确认
  把变更计划展示给用户，由用户在客户端确认或执行 gpilot sync confirm <计划号>；模型不能自行生成确认令牌
```

### 手动签发令牌：`gpilot sync confirm`

也可以先签发一次性令牌，再用令牌推送：

```bash
gpilot sync confirm P20261127193046-9e898cb6
```

```text
确认令牌（2026-11-27T19:45:46.433Z 前有效，只能使用一次）：
  confirm: gpc_…
```

命令打印的是真实的一次性令牌（这里用 `…` 省略）。计划含 DDL 时还会给出 `ddl: gpd_…`。然后：

```bash
gpilot sync push P20261127193046-9e898cb6 --token gpc_… [--ddl-token gpd_…]
```

- 令牌只能用一次，随计划在生成后 15 分钟过期；重新签发会让旧令牌失效。
- 引擎只保存令牌的加盐哈希。
- `guthon_sync` 工具**不接受令牌参数**，所以令牌只对 `gpilot sync push --token` 有用。不要把令牌贴给 Agent。

### Agent 不能代你执行这些命令

`gpilot sync confirm`、`gpilot sync push`、`gpilot task done`、`gpilot learn approve`、`gpilot learn reject` 只能由人执行。

- **Claude Code**：项目钩子会直接拒绝 Agent 通过终端执行这些命令（见下方输出）。
- **Codex、CodeBuddy、VS Code，以及 Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code**：没有这样的钩子。保护来自客户端自己对终端命令的批准——Agent 想执行这些命令时，客户端会请你批准，**请拒绝**，自己在终端执行。不要把这些客户端设置为自动批准终端命令。

Claude Code 钩子的拒绝输出：

```json
{ "hookSpecificOutput": { "hookEventName": "PreToolUse", "permissionDecision": "deny",
  "permissionDecisionReason": "gpilot sync confirm / sync push / task done / learn approve / learn reject 只能由人在终端执行：请把计划或结果展示给用户，由用户操作" } }
```

钩子按子命令匹配，不论程序以什么名字调用：`gpilot sync push …`、`pnpm gpilot sync push …`、从源码运行的 `node …/packages/cli/src/bin.ts sync push …` 都会被拒绝。

## 推送做了什么

推送前依次检查：计划存在 → 未被使用 → 未被校验阻断 → 未过期 → 令牌匹配 → 内容摘要未变。任一不满足即拒绝：

| 情况 | 错误 |
| --- | --- |
| 计划已推送过 | `TOKEN_EXPIRED`（reason `used`）：“该计划的确认令牌已使用，计划不能再次推送” |
| 超过 15 分钟 | `TOKEN_EXPIRED`（reason `expired`） |
| 计划生成后暂存内容变了 | `TOKEN_EXPIRED`（reason `changed`） |
| 计划被校验阻断 | `VALIDATION_FAILED` |
| 没有确认 | `CONFIRM_REQUIRED` |
| 会话不在 | `NOT_LOGGED_IN` |

然后按顺序写入：**先表、再过程、再服务组件、再页面、最后菜单**。每一步：

1. 写入前先写**预写记录**（`.pilot/wal/<计划号>.log`：幂等键、对象、目标哈希；回退用的推送前快照也记在这里）。
2. Provider 先读一次对象，范围、签出人、基线版本不符时直接 failed（`VERSION_CONFLICT` / `CHECKED_OUT_BY_OTHER`），不发送写请求。
3. 发送写请求。**写请求从不自动重试。**
4. 由独立请求**回读**，按内容比较（页面按原生模型语义比较，忽略平台的格式规范化与 guid）。
5. 回读一致才更新基线；工作副本仍等于暂存快照时用回读内容覆盖，暂存后的再编辑保留为新的本地修改。

遇到 `failed` 或 `unknown` 立即停止，后面的步骤列入 `notAttempted`；遇到 `mismatch` 继续（已知已落地，但基线不前移、对象保持暂存）。

推送结果（终端）：

```text
推送结果：ok
  ok       save proc:DS-WMS/PR-WMS-STOCK.getAvailQty
  ok       save page:SYS-WMS/PG-WMS-SKU-EDIT
```

整体状态 `ok` / `partial`（有跳过的 DDL）/ `unknown` / `failed`；非 ok 时 `gpilot sync push` 以非 0 退出。

::: tip 应答丢失也能判定
实测中我们让沙箱“写成功但应答丢失”，push 当场回读，判定为 ok，并在该项上附带 `WRITE_UNKNOWN` 的原始错误。只有回读也做不了（例如会话同时过期）时，结果才会停在 `unknown`，需要 `guthon_recover`，见 [冲突、恢复与回退](/guide/recovery)。
:::

## 回执与审计

每次推送生成回执：`.pilot/receipts/<计划号>.json`，并复制到任务的 `sync-receipt.json`（只保留最近一次推送）：

```json
{ "planId": "P20261127193046-9e898cb6", "at": "2026-11-27T19:31:27.024Z",
  "items": [ { "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "op": "save",
               "idem": "P20261127193046-9e898cb6:1:8a772ac43944b8b1", "status": "ok",
               "beforeVersion": "2CC127EAF400BF404C40AB65ED57256A", "afterVersion": "54FC45F23F42B041B66C2749EBE7283C",
               "hash": "8a772ac43944b8b1" } ] }
```

任务进入 synced 要求 `sync-receipt.json` 的每一项都是 ok。

每一次写入都追加到 `.pilot/audit.log`（只追加，不含会话与密码）：

```json
{"at":"2026-11-27T19:31:27.022Z","task":"T20261127-01","plan":"P20261127193046-9e898cb6","object":"proc:DS-WMS/PR-WMS-STOCK.getAvailQty","op":"save","idem":"P20261127193046-9e898cb6:1:8a772ac43944b8b1","targetHash":"8a772ac43944b8b1","status":"ok","beforeVersion":"2CC127EAF400BF404C40AB65ED57256A","afterVersion":"54FC45F23F42B041B66C2749EBE7283C","via":"push"}
```

## 查看同步状态

```bash
gpilot sync status --task T20261127-03
```

返回 JSON：登录状态、本地修改、各任务的暂存、计划列表（`planned` / `pushed`、是否过期、是否已确认、是否需要 DDL 确认）、未完成的推送、冲突。Agent 用 `guthon_sync`（action: status）得到同样的内容。

命令参考见 [CLI 命令](/reference/cli)，权限细节见 [权限级别与确认](/reference/permissions)。
