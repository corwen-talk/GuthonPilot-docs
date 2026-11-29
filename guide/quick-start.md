# 五分钟上手（沙箱）

本页用本机沙箱和 WMS（仓储管理）样例走一遍完整流程：启动沙箱 → 安装向导 → 在 Claude Code 中提问 → 修一个缺陷 → 你确认推送 → 验证 → 完成任务。

沙箱不连接任何真实平台，演示账号是公开的固定值（`dev01` / `Dev@12345`，验证码 `8888`），可以放心尝试。

::: tip 关于示例输出
下面的输出都来自真实运行。为了便于阅读，临时目录已替换成 `~/GuthonPilot`；时间、计划号、哈希、端口每次都不同。还没有安装的话，先按 [安装](/guide/install) 装好 `gpilot`。
:::

## 1. 启动沙箱

```bash
gpilot sandbox up
```

默认端口 18080、种子 `wms`。端口被占用时可以用 `--port 0` 让系统选一个空闲端口：

```text
$ gpilot sandbox up --port 0
沙箱已启动：http://127.0.0.1:45055（pid 977）
```

::: details 其他沙箱命令
```bash
gpilot sandbox status      # 沙箱已在运行：http://127.0.0.1:45055
gpilot sandbox reset       # 重置为种子 wms（清空你在沙箱平台上做的修改）
gpilot sandbox down        # 停止
gpilot sandbox up --foreground   # 前台运行（等同 pnpm sandbox）
```
:::

## 2. 运行安装向导（演示项目）

```bash
gpilot setup --yes --clients claude-code,codex --demo
```

不加 `--yes` 时是交互式向导：只问知识库地址与 Key（可跳过）、接入哪些客户端（自动探测并预选）、第一个项目（演示项目或真实平台）。沙箱没启动时，向导会先在 18080 端口启动它。

真实输出：

```text
已跳过知识库：使用内置规则包，之后可执行 gpilot setup 再配置
已创建项目 demo：~/GuthonPilot/projects/demo
系统凭据库不可用：请设置环境变量 GPILOT_CRED_GPILOT_DEMO_DEV01 保存平台密码（不会落盘）
已拉取 59 个对象
已写入 Claude Code 的配置：.claude/commands/guthon-dev.md, .claude/commands/guthon-diagnose.md, .claude/commands/guthon-explain.md, .claude/commands/guthon-fix.md, .claude/settings.json, .claude/skills/guthon-gss/SKILL.md, .claude/skills/guthon-sync/SKILL.md, .claude/skills/guthon-workflow/SKILL.md, .mcp.json, CLAUDE.md
已写入 Codex 的配置：AGENTS.md, .codex/config.toml
Claude Code：项目级 MCP 服务首次使用需要批准。在 Claude 桌面应用的 Code 中打开本项目后，按提示批准 “guthon” 服务（或输入 /mcp 查看并启用）。
Codex：MCP 服务已写入用户级配置 ~/.codex/config.toml（对所有项目生效，按打开的项目目录确定工作区）。请重启 Codex 桌面应用使配置生效。
用 Claude Code 打开 projects/demo，输入 /guthon-dev <你的需求> 开始；解释代码用 /guthon-explain
用 Codex 打开 projects/demo，输入 /guthon-dev <你的需求> 开始；解释代码用 /guthon-explain
```

第三行说明这台机器没有可用的系统凭据库（向导这次直接用演示密码完成了登录与拉取）。设置环境变量后，之后的 `gpilot login` 就能自动取到密码，不必每次输入：

```bash
export GPILOT_CRED_GPILOT_DEMO_DEV01='Dev@12345'
```

会话只在守护进程内存中。守护进程退出（空闲 30 分钟、`gpilot daemon stop`）或沙箱会话过期（30 分钟）后，执行 `gpilot login --captcha 8888` 重新登录。

## 3. 确认一切正常

在项目目录执行：

```bash
cd ~/GuthonPilot/projects/demo
gpilot doctor
```

```text
[OK  ] 引擎: gpilot 0.1.0 (bun 1.4.4, darwin-arm64, single-file) ~/GuthonPilot/gpilot
[OK  ] 内置资源（API 目录、模板、规则）: ~/GuthonPilot/.gpilot/assets-0.1.0-b1d07b58384f/assets
[OK  ] GSS 语法分析器（WASM）: ~/GuthonPilot/.gpilot/assets-0.1.0-b1d07b58384f/assets/gss/tree-sitter-gss.wasm
[OK  ] 守护进程: pid 1064
[OK  ] 项目配置: demo (sandbox, local-dev)
[OK  ] 索引: 59 个对象
[OK  ] 基线完整性: 59
[OK  ] 平台登录: 已登录：dev01
[OK  ] 系统凭据库: keyring
[WARN] 知识库: 未配置，使用内置规则包
       -> 执行 gpilot setup 配置知识库地址与 Key
[OK  ] 客户端 Claude Code: 已安装 2.1.332; 已写入配置
[OK  ] 客户端 Claude Code 的 MCP 握手: 握手成功，发现 14 个工具（894 ms，服务版本 0.1.0）
[OK  ] 客户端 Claude Desktop: 已安装 1.0.211; 已写入配置
[OK  ] 客户端 Claude Desktop 的 MCP 握手: 握手成功，发现 14 个工具（340 ms，服务版本 0.1.0）
[OK  ] 客户端 Codex: 未检测到; 已写入配置
[OK  ] 客户端 Codex 的 MCP 握手: 握手成功，发现 14 个工具（894 ms，服务版本 0.1.0）
[WARN] 客户端 CodeBuddy: 未检测到; 未接入本项目
       -> 执行 gpilot setup 重新写入该客户端的配置
[WARN] 客户端 VS Code: 未检测到; 未接入本项目
       -> 执行 gpilot setup 重新写入该客户端的配置
```

“发现 14 个工具”是因为演示项目默认是「本地开发」权限，不含 `guthon_create`。没接入的客户端报 WARN 是正常的。逐项解读见 [诊断问题](/guide/diagnose)。

## 4. 在 Claude Code 中打开项目

1. 打开 Claude 桌面应用，切到 **Code**，打开文件夹 `~/GuthonPilot/projects/demo`。
2. 按提示批准项目级 MCP 服务 **guthon**（或输入 `/mcp` 查看并启用）。
3. 输入 `/` 应能看到 `/guthon-dev`、`/guthon-fix`、`/guthon-explain`、`/guthon-diagnose`。

::: warning 桌面应用尚未实测（A-07）
“Claude 桌面应用中的 Code 与 Claude Code 引擎读同一套项目配置”是一个假设，还没有在真实的桌面应用中核实。如果看不到 guthon 服务或斜杠命令，请按 [接入客户端](/guide/clients) 排查，并 [提交问题](/qa/report)。
:::

## 5. 先问一个问题：/guthon-explain

```text
/guthon-explain 入库过账（stockIn）这个过程函数是被谁调用的？从哪个页面的哪个按钮触发？
```

这个命令只读，Agent 只会用查询类工具。它通常这样工作（以下是这些工具调用的真实返回，已删减）：

1. `guthon_workspace`：确认项目、登录与索引状态。
2. `guthon_search`（query: 入库过账）：

   ```json
   { "items": [
     { "id": "proc:DS-WMS/PR-WMS-STOCK.stockIn", "name": "入库过账", "type": "proc", "snippet": "// 入库过账：按 仓库 + …" },
     { "id": "svc:SYS-WMS/PG-WMS-SVC-INBOUND-AUDIT", "name": "入库单审核", "type": "svc", "snippet": "… → 逐行入库过账 → 回写 …" } ] }
   ```

3. `guthon_impact`（id: `proc:DS-WMS/PR-WMS-STOCK.stockIn`，direction: in，depth: 2）。工具只认完整的对象标识（ObjectId），所以 Agent 先用 `guthon_search` 找到它：

   ```json
   { "id": "proc:DS-WMS/PR-WMS-STOCK.stockIn",
     "items": [
       { "direction": "in", "kind": "invoke", "depth": 1, "target": "svc:SYS-WMS/PG-WMS-SVC-INBOUND-AUDIT", "name": "入库单审核", "line": 32, … },
       { "direction": "in", "kind": "request", "depth": 2, "target": "page:SYS-WMS/PG-WMS-INBOUND-LIST#audit.onClickScript", "name": "入库单列表", "line": 10, … } ],
     "hasDynamic": false }
   ```

结论应当是：`stockIn` 只被服务组件“入库单审核”调用，由“入库单列表”页面的“审核”按钮触发。更多提问技巧见 [读懂代码](/guide/explain)。

## 6. 修一个缺陷：/guthon-fix

沙箱里埋了 5 个缺陷（见仓库 `packages/sandbox/seeds/wms/BUGS.md`）。我们修 BUG-2：查询可用数量时漏了仓库条件。

```text
/guthon-fix WH01 仓库里明明没有 SKU001 的货，出库审核却提示库存够、审核也能过，好像别的仓库的数量也被算进来了。
```

Agent 会按任务工作流推进。下面是每一步实际发生的事情。

### 6.1 定位

Agent 用 `guthon_read`（mode: source）读出 `proc:DS-WMS/PR-WMS-STOCK.getAvailQty`，看到第 7 行：

```text
7	#set($sql = "select sum(QTY - LOCK_QTY) as AVAIL_QTY from WMS_STOCK where SKU_CODE = #{skuCode}");
```

参数表里有 `whCode`，SQL 里却没有用到。

### 6.2 建任务并回答问题

`guthon_task create` 创建 `tasks/T20261127-01/`，Agent 填写 `spec.md`，并把拿不准的点列在“待确认问题”里问你。例如：

```markdown
## 待确认问题

- 是否需要同时按库位过滤？
```

问题没有答案时任务不能前进：

```json
{ "code": "GATE_NOT_MET", "message": "任务未满足进入 specified 的条件",
  "data": { "missing": ["待确认问题未回答：是否需要同时按库位过滤？（请用户回答并写上“答：…”，或由用户标注“按假设继续”）"] } }
```

你回答后，Agent 写上 `答：不需要，按整个仓库汇总。`，任务进入 specified。接着写 `design.md` 的设计方案、在 `objects.yaml` 列出要修改的对象，进入 designed；在 `tasks.md` 列步骤，进入 implementing。

### 6.3 修改、暂存、校验

Agent 把 SQL 改成 `where WH_CODE = #{whCode} and SKU_CODE = #{skuCode}`，然后：

- `guthon_stage` 暂存（修改要带读取时拿到的 `hash`，过期的 hash 会得到 `HASH_MISMATCH`）。
- `guthon_diff` 自查：

  ```diff
  -#set($sql = "select sum(QTY - LOCK_QTY) as AVAIL_QTY from WMS_STOCK where SKU_CODE = #{skuCode}");
  +#set($sql = "select sum(QTY - LOCK_QTY) as AVAIL_QTY from WMS_STOCK where WH_CODE = #{whCode} and SKU_CODE = #{skuCode}");
  ```

- `guthon_validate`：`{ "summary": { "error": 0, "warning": 0, "info": 0 }, "file": "tasks/T20261127-01/validate.json" }`，任务进入 validated。

### 6.4 生成计划，由你确认

Agent 调用 `guthon_sync plan`，把计划展示给你：

```json
{ "planId": "P20261127193046-9e898cb6", "expiresAt": "2026-11-27T19:45:46.433Z", "blocked": false,
  "steps": [ { "index": 1, "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "name": "查询可用数量", "op": "save", "highRisk": false, … } ],
  "confirmation": { "how": ["「完整」权限：调用 guthon_sync push（含表结构变更时带 ddl: true），由用户在客户端的确认弹窗中批准",
                            "其他权限：请用户在终端执行 gpilot sync push P20261127193046-9e898cb6（含表结构变更时加 --ddl）"], … } }
```

演示项目是「本地开发」权限，Agent 没有 push 工具（调用会得到 `PERMISSION_DENIED`），它会请你在终端推送。你核对计划后执行：

```bash
gpilot sync push P20261127193046-9e898cb6
```

命令会先问你“确认把计划 P20261127193046-9e898cb6 写入平台？”，回答 y 后：

```text
推送结果：ok
  ok       save proc:DS-WMS/PR-WMS-STOCK.getAvailQty
```

::: tip 为什么不让 Agent 自己推送
确认只能由人产生。Claude Code 的项目钩子会直接拒绝 Agent 通过终端执行 `gpilot sync confirm`、`gpilot sync push`、`gpilot task done` 等命令（不论以什么程序名调用）；其他客户端靠它们自己对终端命令的确认，请拒绝这类请求、自己执行。想让 Agent 在对话里发起推送，可以把项目改成「完整」权限，见 [同步、确认与推送](/guide/sync)。
:::

推送后，Agent 推进到 synced。

### 6.5 验证

Agent 调用 `guthon_verify`，生成 `tasks/T20261127-01/verify.md`：

```markdown
## 检查项

- [ ] WH01 / SKU001 库存 2、WH02 / SKU001 库存 100 时，查询 WH01 的 SKU001 可用数量返回 2。
  - 入口：打开菜单 仓储管理 / 出库管理 / 出库单
  - 操作：（由 Agent 按本次修改补充具体输入）
  - 期望：WH01 / SKU001 库存 2、WH02 / SKU001 库存 100 时，查询 WH01 的 SKU001 可用数量返回 2。
  - 结果：

## 回读比对

| 对象 | 回读结果 | 说明 |
| --- | --- | --- |
| proc:DS-WMS/PR-WMS-STOCK.getAvailQty 查询可用数量 | 一致 | version 54FC45F23F42B041B66C2749EBE7283C |
```

你按清单验证，把检查项改成 `- [x]` 并在“结果：”后写实际结果。之后 Agent 才能推进到 verified。

### 6.6 你来完成任务

Agent 不能把任务置为 done（会得到 `PERMISSION_DENIED`：“任务只能由用户确认验证结果后亲自置为 done”）。由你执行：

```bash
gpilot task done T20261127-01
```

```text
任务 T20261127-01 已完成
任务已完成。如有值得沉淀的经验，可用 guthon_learn（kind: card）总结一条经验卡：问题 / 原因 / 做法 / 涉及对象；没有可跳过。
```

## 7. 收尾

```bash
gpilot task list
# T20261127-01  done         修复：可用数量把其他仓库的库存也算进来

gpilot daemon stop      # 守护进程已停止
gpilot sandbox down     # 沙箱已停止
```

## 接下来

- 完整的状态与门槛：[任务工作流](/guide/workflow)
- 换成真实开发环境：[连接真实平台](/guide/real-platform)
- 用其他客户端：[接入客户端](/guide/clients)
