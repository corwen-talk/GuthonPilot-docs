# 五分钟上手（沙箱）

本页用本机沙箱和 WMS（仓储管理）样例完整走一遍：在 VS Code 侧边栏打开演示项目 → 接入 Copilot Chat → 让 AI 解释代码 → 修一个缺陷 → 你确认推送 → 验证 → 完成任务。

沙箱是 GuthonPilot 自带的**模拟开发平台**，不连接任何真实平台；演示账号是公开的固定值（`dev01` / `Dev@12345`，验证码 `8888`），可以放心尝试。

::: tip 开始之前
- 已按 [安装](/guide/install) 装好 GuthonPilot，安装时“第一个项目”选了 **演示项目**（VS Code 扩展的“一键安装”也会自动创建它）。
- 已装好 [VS Code 扩展](/guide/vscode)，并且 VS Code 里能用 Copilot Chat。
- 用 Claude 桌面版的 Code 页签也可以，流程相同，只是第 3、4 步换成 [Claude Code 桌面版](/guide/clients#claude-code) 的打开方式。

下面“命令行方式”折叠块里的输出都来自真实运行。为便于阅读，临时目录已替换成 `~/GuthonPilot`；时间、计划号、哈希、端口每次都不同。
:::

## 1. 在侧边栏找到演示项目

打开 VS Code，点左侧活动栏的 **GuthonPilot** 图标。在“开始”面板的 **项目** 下应能看到：

- **demo**，后面标着“平台接口”，下面是它所在的目录（如 `~/GuthonPilot/projects/demo`）。

点 demo 下的 **拉取源码**。右下角会显示“正在拉取 demo 的源码…”，完成后提示类似：

```text
拉取完成：新增 0，更新 0，未变 59，冲突 0
```

安装时已经拉取过一次全部 59 个对象，所以这里都是“未变”。

::: tip 列表里没有 demo？
安装程序不再自动创建演示项目。在“开始”面板的“还没有项目”卡片里点 **建一个演示项目** 即可（本机模拟平台，不需要账号）。
:::

::: details 用命令行创建 demo
安装时选了“真实平台”，或者用一行命令无人值守安装时没有建演示项目。在 VS Code 菜单 **终端 → 新建终端**，执行：

```bash
gpilot sandbox up
gpilot new demo --demo
```

再点面板底部的 **刷新**。
:::

::: details 拉取失败、提示连不上？先启动沙箱
沙箱由安装向导在后台启动，重启电脑后就不在运行了。侧边栏目前没有启动沙箱的按钮，请在 VS Code 菜单 **终端 → 新建终端** 里执行一条命令：

```bash
gpilot sandbox up
```

默认端口 18080、种子 `wms`。端口被占用时可以用 `--port 0` 让系统选一个空闲端口：

```text
$ gpilot sandbox up --port 0
沙箱已启动：http://127.0.0.1:45055（pid 977）
```

其他沙箱命令：

```bash
gpilot sandbox status      # 沙箱已在运行：http://127.0.0.1:45055
gpilot sandbox reset       # 重置为种子 wms（清空你在沙箱平台上做的修改）
gpilot sandbox down        # 停止
gpilot sandbox up --foreground   # 前台运行（等同 pnpm sandbox）
```
:::

::: details 提示“还没有登录平台”？
会话只保存在后台进程的内存中：后台进程退出（空闲 30 分钟）或沙箱会话过期（30 分钟）后需要重新登录。点提示里的 **在终端登录**，VS Code 会打开终端运行 `gpilot login`：演示密码已保存时不会再问密码，只问验证码，输入 **8888** 回车即可，然后再点一次“拉取源码”。

也可以直接在终端执行 `gpilot login --captcha 8888`。
:::

## 2. 接入 VS Code 的 Copilot Chat

在 demo 下点 **接入 AI 客户端**。弹出的列表“为 demo 接入哪些 AI 客户端？”中，确认 **VS Code（Copilot Chat）** 已勾选（本机检测到的客户端标有“已检测到”），按回车或点“确定”。右下角提示“已接入：VS Code（Copilot Chat）…”。

## 3. 打开项目

在 demo 下点 **打开**。VS Code 会打开 `projects/demo` 文件夹，左侧资源管理器里能看到 `src/`（平台对象的源码）、`tasks/`（任务记录）、`AGENTS.md`（给 AI 的规则）等。

## 4. 启动 guthon 服务

打开 Copilot Chat，把模式切换到 **Agent**。第一次使用时，按提示启动并信任 **guthon** 服务（它就是 GuthonPilot 提供给 AI 的工具集）。

::: details 命令行方式：确认一切正常
在项目目录执行（VS Code 菜单 **终端 → 新建终端**，打开项目后终端默认就在项目目录）：

```bash
cd ~/GuthonPilot/projects/demo
gpilot doctor
```

下面是在一台接入了 Claude Code、Claude Desktop、Codex 的电脑上的输出：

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
:::

::: details 命令行方式：用安装向导创建演示项目并接入客户端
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
:::

## 5. 先问一个问题：/guthon-explain

在 Copilot Chat 里输入：

```text
/guthon-explain 入库过账（stockIn）这个过程函数是被谁调用的？从哪个页面的哪个按钮触发？
```

这个命令只读，AI 只会用查询类工具。结论应当是：`stockIn` 只被服务组件“入库单审核”调用，由“入库单列表”页面的“审核”按钮触发。更多提问技巧见 [读懂代码](/guide/explain)。

::: details AI 在背后做了什么
以下是这些工具调用的真实返回，已删减：

1. `guthon_workspace`：确认项目、登录与索引状态。
2. `guthon_search`（query: 入库过账）：

   ```json
   { "items": [
     { "id": "proc:DS-WMS/PR-WMS-STOCK.stockIn", "name": "入库过账", "type": "proc", "snippet": "// 入库过账：按 仓库 + …" },
     { "id": "svc:SYS-WMS/PG-WMS-SVC-INBOUND-AUDIT", "name": "入库单审核", "type": "svc", "snippet": "… → 逐行入库过账 → 回写 …" } ] }
   ```

3. `guthon_impact`（id: `proc:DS-WMS/PR-WMS-STOCK.stockIn`，direction: in，depth: 2）。工具只认完整的对象标识（ObjectId），所以 AI 先用 `guthon_search` 找到它：

   ```json
   { "id": "proc:DS-WMS/PR-WMS-STOCK.stockIn",
     "items": [
       { "direction": "in", "kind": "invoke", "depth": 1, "target": "svc:SYS-WMS/PG-WMS-SVC-INBOUND-AUDIT", "name": "入库单审核", "line": 32, … },
       { "direction": "in", "kind": "request", "depth": 2, "target": "page:SYS-WMS/PG-WMS-INBOUND-LIST#audit.onClickScript", "name": "入库单列表", "line": 10, … } ],
     "hasDynamic": false }
   ```
:::

## 6. 修一个缺陷：/guthon-fix

沙箱里埋了 5 个缺陷（见仓库 `packages/sandbox/seeds/wms/BUGS.md`）。我们修 BUG-2：查询可用数量时漏了仓库条件。输入：

```text
/guthon-fix WH01 仓库里明明没有 SKU001 的货，出库审核却提示库存够、审核也能过，好像别的仓库的数量也被算进来了。
```

AI 会按任务工作流一步步推进。你需要参与的只有三处：**回答它的问题**、**确认推送**、**验证后完成任务**。

### 6.1 定位

AI 读出过程函数“查询可用数量”（`proc:DS-WMS/PR-WMS-STOCK.getAvailQty`），看到第 7 行：

```text
7	#set($sql = "select sum(QTY - LOCK_QTY) as AVAIL_QTY from WMS_STOCK where SKU_CODE = #{skuCode}");
```

参数表里有 `whCode`，SQL 里却没有用到。

### 6.2 回答 AI 的问题（你参与）

AI 会创建任务 `tasks/T20261127-01/`，在 `spec.md` 的“待确认问题”里列出拿不准的点，并在对话里问你，例如：

```markdown
## 待确认问题

- 是否需要同时按库位过滤？
```

问题没有答案时任务不能前进。直接在对话里回答，例如“不需要，按整个仓库汇总”。AI 写上 `答：不需要，按整个仓库汇总。` 后继续：写设计方案、列出要修改的对象和步骤。

::: details 问题没回答时 AI 会得到什么
```json
{ "code": "GATE_NOT_MET", "message": "任务未满足进入 specified 的条件",
  "data": { "missing": ["待确认问题未回答：是否需要同时按库位过滤？（请用户回答并写上“答：…”，或由用户标注“按假设继续”）"] } }
```

回答后任务进入 specified；接着写 `design.md` 的设计方案、在 `objects.yaml` 列出要修改的对象，进入 designed；在 `tasks.md` 列步骤，进入 implementing。
:::

### 6.3 修改与本地校验

AI 把 SQL 改成 `where WH_CODE = #{whCode} and SKU_CODE = #{skuCode}`，暂存后自查差异：

```diff
-#set($sql = "select sum(QTY - LOCK_QTY) as AVAIL_QTY from WMS_STOCK where SKU_CODE = #{skuCode}");
+#set($sql = "select sum(QTY - LOCK_QTY) as AVAIL_QTY from WMS_STOCK where WH_CODE = #{whCode} and SKU_CODE = #{skuCode}");
```

再做本地校验，结果是 0 个错误、0 个警告，任务进入 validated。

::: details 用到的工具
- `guthon_stage` 暂存（修改要带读取时拿到的 `hash`，过期的 hash 会得到 `HASH_MISMATCH`）。
- `guthon_diff` 自查差异。
- `guthon_validate`：`{ "summary": { "error": 0, "warning": 0, "info": 0 }, "file": "tasks/T20261127-01/validate.json" }`。
:::

### 6.4 你来确认推送（你参与）

AI 生成变更计划并展示给你：要保存的对象只有一个——过程函数“查询可用数量”，计划号形如 `P20261127193046-9e898cb6`，15 分钟内有效。

演示项目是「本地开发」权限，AI **没有推送工具**，它会请你自己推送。这是 GuthonPilot 的安全设计：写平台的确认只能由人做出。

1. 看清计划里要改的对象没问题。
2. 在 VS Code 菜单 **终端 → 新建终端**，输入 AI 给出的命令（计划号换成你看到的），回车：

   ```bash
   gpilot sync push P20261127193046-9e898cb6
   ```

3. 命令会问你“确认把计划 P20261127193046-9e898cb6 写入平台？”，输入 `y` 回车。看到下面的结果就推送成功了：

   ```text
   推送结果：ok
     ok       save proc:DS-WMS/PR-WMS-STOCK.getAvailQty
   ```

回到对话告诉 AI 已推送，它会推进到 synced。

::: warning AI 请求“替你执行”推送命令时，请拒绝
VS Code 中没有 GuthonPilot 的钩子来拦截这类命令。如果 AI 请求在终端执行 `gpilot sync push`、`gpilot sync confirm`、`gpilot task done`，请点拒绝，由你自己执行。想让 AI 在对话里发起推送（由你在弹窗中批准），可以把项目改成「完整」权限，见 [同步、确认与推送](/guide/sync)。
:::

::: details 计划的原始内容
```json
{ "planId": "P20261127193046-9e898cb6", "expiresAt": "2026-11-27T19:45:46.433Z", "blocked": false,
  "steps": [ { "index": 1, "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "name": "查询可用数量", "op": "save", "highRisk": false, … } ],
  "confirmation": { "how": ["「完整」权限：调用 guthon_sync push（含表结构变更时带 ddl: true），由用户在客户端的确认弹窗中批准",
                            "其他权限：请用户在终端执行 gpilot sync push P20261127193046-9e898cb6（含表结构变更时加 --ddl）"], … } }
```

在「本地开发」权限下 AI 调用推送会得到 `PERMISSION_DENIED`。Claude Code 的项目钩子会直接拒绝 AI 通过终端执行 `gpilot sync confirm`、`gpilot sync push`、`gpilot task done` 等命令（不论以什么程序名调用）。
:::

### 6.5 按清单验证（你参与）

AI 生成验证清单 `tasks/T20261127-01/verify.md`，在 VS Code 左侧资源管理器中打开它：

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

“回读比对”显示“一致”，说明平台上的内容就是刚推送的内容。你按检查项验证后，把 `- [ ]` 改成 `- [x]`，在“结果：”后写上实际结果并保存。之后 AI 才能推进到 verified。

### 6.6 你来完成任务（你参与）

任务只能由你置为完成（AI 尝试时会得到 `PERMISSION_DENIED`：“任务只能由用户确认验证结果后亲自置为 done”）。在终端执行：

```bash
gpilot task done T20261127-01
```

```text
任务 T20261127-01 已完成
任务已完成。如有值得沉淀的经验，可用 guthon_learn（kind: card）总结一条经验卡：问题 / 原因 / 做法 / 涉及对象；没有可跳过。
```

## 7. 收尾

练习完可以不做任何事：后台进程空闲 30 分钟后自动退出。想立即停掉沙箱，见下面的命令。

::: details 命令行方式
```bash
gpilot task list
# T20261127-01  done         修复：可用数量把其他仓库的库存也算进来

gpilot daemon stop      # 守护进程已停止
gpilot sandbox down     # 沙箱已停止
```
:::

## 接下来

- 换成真实的平台：[新建项目与拉取方式](/guide/pull-modes)
- 完整的状态与门槛：[任务工作流](/guide/workflow)
- 用其他客户端：[接入其他客户端](/guide/clients)
