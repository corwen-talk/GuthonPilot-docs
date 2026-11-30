---
outline: [2, 3]
---

# 目录与文件参考

本页说明 GuthonPilot 在磁盘上的全部位置：安装目录、项目目录、`src/` 的命名规则、`.pilot/` 中每一项的作用（哪些可重建、哪些不能丢）、任务产物、运行时目录与客户端配置文件。内容依据 `packages/core/src/workspace/layout.ts` 等源码，并对照了一个实际的演示项目（`gpilot sandbox up` → `gpilot new demo --demo` → 一次推送之后）。

## 安装目录 {#home}

安装目录即数据目录，默认 `~/GuthonPilot`，可用环境变量 `GPILOT_HOME` 指定（解析顺序见 [配置文件 · 环境变量](./config#env-user)）。

```text
GuthonPilot/
├── gpilot                     # 程序（Windows 为 gpilot.exe）
├── pilot.json                 # 安装级配置
├── projects/
│   └── <项目>/                # 每个项目一个目录，见下节
├── eval-reports/              # 评测报告（gpilot eval run / judge）
├── eval-runs/                 # 人工评测记录：<项目>.json（gpilot eval prepare）
└── .gpilot/
    └── assets-<版本>-<哈希>/  # 单文件版首次运行时解压的内置资源；不可写时改用用户缓存目录
```

- 单文件版的内置资源（API 目录、模板、规则、GSS 的 WASM、沙箱种子、评测任务）解压到程序旁的 `.gpilot/` 下；程序目录不可写时依次尝试 `GPILOT_ASSET_CACHE`、用户缓存目录（Linux `~/.cache/guthon-pilot/`，macOS `~/Library/Caches/guthon-pilot/`，Windows `%LOCALAPPDATA%\guthon-pilot\`）。旧版本的解压目录不会自动删除。
- `gpilot update` 过程中程序旁会短暂出现 `gpilot.new`、`gpilot.old`（Windows 为 `gpilot.new.exe`、`gpilot.old.exe`）；被中断时下次启动自动恢复并清理。

## 项目目录 {#project}

```text
projects/<项目>/
├── CLAUDE.md / AGENTS.md / CODEBUDDY.md   # 入口文件（按接入的客户端生成，含受管区块）
├── .mcp.json、.claude/、.codebuddy/、.vscode/、.github/   # 客户端配置，见文末
├── src/                                   # 平台对象的工作副本（可以直接编辑）
├── tasks/                                 # 任务目录
└── .pilot/                                # 引擎数据：只由 gpilot 管理
```

## src/ 的命名规则 {#src}

路径：`src/<系统编码>/<类型目录>/<中文名称>.<平台主键>.<扩展名>`

| 类型 | 目录 | 扩展名 | 内容 | 可修改 |
| --- | --- | --- | --- | --- |
| `page` 设计页面 | `pages/` | `.page.yaml` | 页面 DSL（脚本拆到伴随目录） | 是（继承层节点只读） |
| `svc` 服务组件 | `services/` | `.gss` | GSS 脚本 | 是 |
| `proc` 过程函数 | `procs/` | `.gss` | GSS 脚本（每个函数一个对象） | 是 |
| `script` 系统脚本 | `scripts/` | `.js` | 前端 JavaScript | 是（项目层） |
| `table` 表 | `tables/` | `.table.yaml` | 表结构 | 是（改动生成 DDL） |
| `view` 视图 | `views/` | `.view.xml` | 含 `<viewSql>` 的 XML | 是 |
| `menu` 菜单 | `menus/` | `.menu.yaml` | 菜单节点 | 是 |
| `param` 模块参数 | `params/` | `.param.yaml` | | 是 |
| `billtype` 单据类型 | `billtypes/` | `.billtype.yaml` | | 否，只读 |
| `combo` 下拉组件 | `combos/` | `.combo.yaml` | | 否，只读 |

- **名称部分**只为可读：`\ / : * ? " < > |`、点号、空白与控制字符替换为 `_`，最长 80 个字符，不参与反查。
- **主键部分**可逆转义：字母、数字、`_ - ~`、汉字保留，其余字符按 UTF-8 字节写成 `%XX`。因此过程函数 `PR-WMS-STOCK.getAvailQty` 的文件名中点号写作 `%2E`。
- 由路径可以反查 ObjectId，重名对象也不会冲突（主键不同）。
- 系统编码一级：页面、服务组件、系统脚本、菜单、模块参数在**子系统**下（如 `SYS-WMS`）；过程函数、表、视图、单据类型在**数据源**下（如 `DS-WMS`）；没有归属的下拉组件在 `_` 下。

演示项目中的实际文件：

```text
src/
├── DS-WMS/
│   ├── procs/查询可用数量.PR-WMS-STOCK%2EgetAvailQty.gss
│   ├── tables/库存.WMS_STOCK.table.yaml
│   ├── views/库存汇总.V_WMS_STOCK_SUMMARY.view.xml
│   └── billtypes/入库单.WMS_INBOUND.billtype.yaml
├── SYS-WMS/
│   ├── pages/仓库编辑.PG-WMS-WAREHOUSE-EDIT.page.yaml
│   ├── pages/仓库编辑.PG-WMS-WAREHOUSE-EDIT.page/      # 伴随目录
│   │   ├── page/onOpenScript.js
│   │   └── save/beforeSaveScript.gss
│   ├── services/入库单审核.PG-WMS-SVC-INBOUND-AUDIT.gss
│   ├── scripts/仓储公共脚本.common.js
│   ├── menus/库存查询.MK-WMS-STOCK-QUERY.menu.yaml
│   └── params/库存规则.WMS-STOCK-RULE.param.yaml
└── _/
    └── combos/仓库下拉.WMS_WAREHOUSE_SEL.combo.yaml
```

### 伴随目录 {#companion}

页面的事件脚本不内联在 YAML 中，而是拆到与主文件同级的**伴随目录**：主文件名去掉最后一段扩展名，如 `X.KEY.page.yaml` 的伴随目录是 `X.KEY.page/`。目录下按节点再分子目录，脚本按类型取扩展名：前端 `.js`、服务端 `.gss`、SQL `.sql`；YAML 中写相对路径（如 `onOpenScript: page/onOpenScript.js`）。

对象的哈希（`guthon_read` 返回的 `hash`、`expectedHash` 要比对的值）同时覆盖主文件与伴随目录中的全部附件。

### 过程函数的元数据受管头 {#fun-header}

过程函数的名称、是否事务（`isTran`）、是否有返回值（`isReturn`）、参数平时不出现在 `.gss` 中（拉取与回读时不写，保持与平台内容逐字节一致，便于与官方插件共存）。需要修改这些元数据时，把 `guthon_read` 返回的 `metadataHeader` 作为**第一行**加到 `.gss` 再编辑：

```text
## @gpilot {"funName":"查询可用数量","isTran":false,"isReturn":true,"params":[{"id":"$whCode","name":"仓库编码","remark":""},{"id":"$skuCode","name":"物料编码","remark":""}]}
```

暂存时与基线元数据比较，变化转为平台的函数信息 / 参数保存；没有这一行即视为元数据未变。`guthon_create` 生成的函数草稿总是带这一行。

### 新建对象的草稿 {#drafts}

`guthon_create` 生成的草稿使用临时主键 `~<临时名>`，文件名中同样转义（如 `src/SYS-WMS/services/测试服务.~test%2Esvc.gss`）。推送创建成功后，文件改名为平台分配的主键，基线、objects.yaml 与后续步骤中的引用一并替换。

## .pilot/ 引擎数据 {#pilot}

::: danger 不要手动修改 .pilot/
`.pilot/` 只由 gpilot 管理。Claude Code 的钩子会拒绝 Agent 写入其中任何文件。人手动改动其中的基线、暂存、预写日志、回执，可能导致误判平台状态或写错对象。唯一的例外是由人维护 `project.json`。
:::

| 路径 | 作用 | 类别 |
| --- | --- | --- |
| `project.json` | 项目配置，见 [配置文件](./config#project-json) | 人维护 |
| `index.db` | SQLite 索引：对象、关系、全文检索、对象用途 | **可重建**：删除后下次使用自动重建 |
| `kb/` | 知识库规则缓存（`rules.json`）：成功同步知识库后写入，守护进程重启后、知识库不可达时用它代替内置规则包 | 可重建 |
| `baseline/<类型>/<系统>/<主键>.json` | 基线元数据：版本（versionMac）、哈希、路径、平台元数据 | **不可丢失** |
| `baseline/…/<主键>.content` | 拉取时的平台原文 | 不可丢失 |
| `baseline/…/<主键>.file` | 当时落到 `src/` 的主文件 | 不可丢失 |
| `baseline/…/<主键>.att.json` | 伴随目录中的附件（有附件的对象才有） | 不可丢失 |
| `staging/<任务号>/index.json`、`objects/…` | 任务的暂存清单与暂存快照 | 不可丢失 |
| `staging/plans/<计划号>.json` | 变更计划：步骤、校验结果、内容摘要、确认令牌的**加盐哈希**（不存明文） | 不可丢失 |
| `staging/drafts/` | 新建对象的草稿记录 | 不可丢失 |
| `staging/conflicts/<路径>.incoming.json` | 拉取冲突时平台一侧的新内容 | 不可丢失 |
| `wal/<计划号>.log` | 推送的预写日志，见下文 | 不可丢失 |
| `receipts/<计划号>.json` | 每次推送的回执 | 不可丢失 |
| `audit.log` | 审计日志：每个写入步骤一行，只追加 | 不可丢失 |
| `learn/entries/` | 待审阅的经验卡与规则建议 | 不可丢失 |
| `learn/gaps/` | 平台报出、本地未报出的错误缺口 | 不可丢失 |
| `pull-state.json` | 上次全量 / 增量拉取的时间 `lastPullAt` | 可重新生成（下次拉取写入） |
| `adapters.json` | 客户端安装清单：写入了哪些文件与片段，卸载时据此逐字节还原 | 不要删除，否则无法干净卸载 |

基线是拉取时的平台内容，是三方合并的共同祖先，也是判断“平台是否被他人改过”的依据。基线缺失或不完整时，`gpilot doctor` 报 fail，引擎拒绝写入平台（`BASELINE_MISSING`），修复方法是 `gpilot pull --full`。

### 预写日志（wal） {#wal}

每次推送一个文件，每行一个 JSON 记录，按顺序：

| `t` | 含义 |
| --- | --- |
| `begin` | 开始推送：计划号、任务号、步骤数、是否执行 DDL |
| `before` | 对象推送前的内容与版本（`gpilot sync rollback` 用它回退），位于该对象第一条 `pre` 之前 |
| `pre` | 发送写请求之前：步骤、对象、幂等键、目标哈希、基线版本 |
| `result` | 平台应答：`ok` / `failed` / `unknown`，新版本 |
| `final` | 回读判定后的最终结果 |
| `end` | 推送结束 |

进程在推送中被打断时，下次 `guthon_recover` / `gpilot sync recover` 根据它找出没有结果的步骤，**只回读判定，不重放**。

## tasks/ 任务目录 {#tasks}

```text
tasks/<任务号>/              # 任务号形如 T20261127-01
├── task.json               # 状态与历史：{ id, title, state, createdAt, history: [{from, to, at, by, reason?}], objects }
├── spec.md                 # 需求、验收标准、待确认问题（模板生成）
├── design.md               # 设计方案
├── objects.yaml            # 本任务的对象清单：create / modify / reference，每项 { id, why }
├── tasks.md                # 实施步骤清单（- [ ] …）
├── validate.json           # 最近一次 guthon_validate 的结果（带 taskId 时写入）
├── sync-receipt.json       # 最近一次推送的回执
├── verify.md               # 验证清单（guthon_verify 生成，人勾选并记录结果）
└── changes/                # 预留
```

- `objects.yaml` 决定可以修改什么：只有 `create` 与 `modify` 中的对象能暂存，`reference` 只读。Agent 不能自行扩大范围，需要用户同意。
- 状态机：`draft → specified → designed → implementing → validated → synced → verified → done`，只能逐级前进；`done` 只能由人执行 `gpilot task done`。各门槛见 [任务工作流](/guide/workflow)。

## 运行时目录 {#runtime}

默认 `$XDG_RUNTIME_DIR/gpilot-<uid>/`（没有 `XDG_RUNTIME_DIR` 时在系统临时目录下），可用 `GPILOT_RUNTIME_DIR` 指定。目录权限 0700。

| 文件 | 作用 |
| --- | --- |
| `daemon.sock` | 守护进程的 Unix 套接字（0600，只有同一系统用户能连接）。Windows 上是命名管道 `\\.\pipe\gpilot-<用户名>-<标识>`，不在目录中 |
| `daemon.pid` | 守护进程 pid |
| `logs/gpilot-<日期>.log` | 守护进程与 MCP 服务的日志（写出前脱敏，保留 14 天） |
| `captcha.<扩展名>` | `gpilot login` 取到的验证码图片 |
| `sandbox.json` | 后台沙箱的 pid、地址、端口 |
| `sandbox.log` | 后台沙箱的输出 |
| `sandbox.db` | 沙箱数据（`sandbox reset` 重置） |

运行时目录里的内容都可以丢弃：停掉守护进程与沙箱后删除它不影响项目数据（平台会话随守护进程一起消失，需要重新登录）。

## 客户端配置文件 {#client-files}

`gpilot setup --clients …` 写入的文件（都在项目目录内，Codex、通义灵码与 Claude 桌面版聊天端的 MCP 配置除外）。入口文件与已有配置文件中只写入**受管区块**，`gpilot uninstall` 按 `.pilot/adapters.json` 逐字节还原。

| 客户端 | 写入的文件 |
| --- | --- |
| Claude Code（含 Claude 桌面应用中的 Code） | `.mcp.json`、`CLAUDE.md`、`.claude/settings.json`（PreToolUse 钩子）、`.claude/commands/guthon-{dev,fix,explain,diagnose}.md`、`.claude/skills/guthon-{workflow,gss,sync}/SKILL.md` |
| Claude 桌面版（聊天） | 用户级 `claude_desktop_config.json` 的 `mcpServers.guthon`（macOS `~/Library/Application Support/Claude/`，Windows `%APPDATA%\Claude\`），命令带 `-w <项目>` |
| Codex | `AGENTS.md`、用户级 `~/.codex/config.toml` 的 `[mcp_servers.guthon]` |
| CodeBuddy | `.codebuddy/mcp.json`、`CODEBUDDY.md` |
| Trae | `.trae/mcp.json`、`.trae/rules/project_rules.md` |
| 通义灵码 | 用户级 `~/.lingma/lingma_mcp.json` 的 `mcpServers.guthon`（命令带 `-w <项目>`，固定连接一个项目）、`.lingma/rules/guthonpilot.md` |
| Qoder | `.qoder/settings.json` 的 `mcpServers.guthon`、`AGENTS.md` |
| 文心快码 Comate | `.comate/mcp.json`（条目带 `"type": "stdio"`）、`AGENTS.md` |
| Qwen Code | `.qwen/settings.json` 的 `mcpServers.guthon`、`AGENTS.md` |
| VS Code（Copilot Agent 模式） | `.vscode/mcp.json`、`.github/copilot-instructions.md`、`AGENTS.md`；检测到官方 “Guthon Language Support” 插件时另在 `.vscode/settings.json` 的 `files.associations` 中加入 `"src/**/*.gss": "guthonscript"` |

MCP 配置中的启动命令一律写 gpilot 的**绝对路径**（桌面应用启动 MCP 进程时不一定继承 shell 的 PATH）。移动或删除了 gpilot 之后，`gpilot doctor` 会报“MCP 配置中的 gpilot 路径已失效”，重新执行 `gpilot setup` 即可。详见 [接入客户端](/guide/clients)。Trae、通义灵码、Qoder、Comate、Qwen Code 的配置位置取自公开资料，未在真实软件中核实，见 [国内的编程 Agent](/guide/clients#china)。
