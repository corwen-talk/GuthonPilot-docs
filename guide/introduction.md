# 介绍与核心概念

GuthonPilot 是谷神（Guthon）低码平台的 AI 自动开发套件。它在你的电脑上运行一个本地引擎，让 Claude Code 桌面版、Codex 桌面版、VS Code（Copilot Chat Agent 模式），以及 CodeBuddy、Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code 等国内编程 Agent 里的 Agent 能从一句话需求出发，完成分析、设计、编码、校验、同步到平台和验证。

你仍然是决策者：**任何写入平台的动作都必须由你确认**，任务也只能由你标记为完成。

## 它能做什么、不做什么

| 纳入 | 不纳入 |
| --- | --- |
| PC 端模块开发：页面、服务组件、过程函数、表、视图、系统脚本、模块参数、菜单与权限 | 生产环境的任何读写 |
| 需求 → 设计 → 任务 → 编码 → 校验 → 同步 → 验证 → 沉淀的完整工作流 | 增量发布包生成与上线 |
| 客户端：VS Code、Claude Code 桌面版（Claude 桌面应用中的 Code）、Claude 桌面版聊天、Codex 桌面版，以及国内的 CodeBuddy、Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code（见 [国内的编程 Agent](/guide/clients#china)） | APP（UNI-APP）前端生成 |
| 拉取方式：平台接口（主，可写回）、平台主数据库（老版本平台；填平台账号后可经平台接口上传修改）、SVN（老项目，默认只读），见 [新建项目与拉取方式](/guide/pull-modes) | 替代平台官方设计器与官方 VS Code 插件的语言支持 |
| Gdsoft_Know 知识库的规范与项目知识 | IDEA 等其他客户端 |

::: danger 只连开发、测试与沙箱环境
项目配置的 `environment` 只允许 `dev`、`test`、`sandbox`，没有 `prod` 选项，写成 `prod` 时配置加载失败。不要把 GuthonPilot 指向生产环境。
:::

::: warning 平台版本门槛
登录后 GuthonPilot 会读取平台版本。版本低于 **2.0.0**，或日期版本低于 **202611101305** 时，只开放只读能力：写类工具返回 `PLATFORM_VERSION_UNSUPPORTED`，`gpilot login` 会提示“版本过低，只开放只读能力”。
:::

## 它由哪几部分组成

所有部分都在同一个 `gpilot` 程序里：

| 部分 | 作用 |
| --- | --- |
| **引擎** | 对象模型、索引、校验、变更引擎、任务工作流、知识库接入 |
| **守护进程**（daemon） | 每台机器一个。持有平台登录会话（只在内存中）、文件监听、索引写锁；任一入口需要时自动拉起，空闲 30 分钟自动退出 |
| **MCP 服务**（`gpilot mcp`） | 客户端通过它调用 15 个 `guthon_*` 工具，以及 4 个斜杠命令对应的 prompts |
| **CLI**（`gpilot …`） | 安装向导、登录、拉取、诊断，以及只能由人执行的确认命令 |
| **沙箱**（`gpilot sandbox`） | 本机模拟的开发平台，带 WMS（仓储）样例和故意埋入的 5 个缺陷，用来学习和评测 |

关系可以这样理解：

```text
  客户端 (Claude Code / Codex / VS Code / CodeBuddy、Trae 等国内 Agent)
        │  stdio MCP
        ▼
  gpilot mcp ──IPC──► gpilot 守护进程 ──HTTP──► 谷神开发平台（dev/test）或本机沙箱
                          │
                          ▼
               projects/<项目>/  （src/ 工作副本、tasks/ 任务产物、.pilot/ 引擎数据）
```

## 本地工作区

安装目录就是数据目录（默认 `~/GuthonPilot`）：

```text
GuthonPilot/
  pilot.json                 # 安装级配置：知识库、已接入的客户端、日志级别
  projects/<项目>/
    CLAUDE.md / AGENTS.md …  # 由适配器写入的规则入口（受管区块）
    src/                     # 工作副本：从平台拉取的对象源码，你和 Agent 在这里改
    tasks/<任务号>/          # 任务产物：spec.md、design.md、objects.yaml …
    .pilot/                  # 引擎数据：配置、基线、暂存、回执、审计、索引（只由 gpilot 管理）
```

完整的目录说明见 [目录与文件](/reference/files)。

## 核心概念

| 概念 | 含义 |
| --- | --- |
| **对象** | 平台上可编辑的单元：页面、服务组件、过程函数、表、视图、系统脚本、模块参数、菜单；单据类型、下拉组件只读 |
| **ObjectId** | 对象的唯一标识，格式 `<类型>:<系统或数据源>/<平台主键>`。例：`proc:DS-WMS/PR-WMS-STOCK.stockIn`（过程函数：一个函数一个对象，主键是 `<过程包ID>.<函数ID>`）、`table:DS-WMS/WMS_STOCK`、`svc:SYS-WMS/PG-WMS-SVC-INBOUND-AUDIT`、`page:SYS-WMS/PG-WMS-INBOUND-LIST`。新建尚未推送的对象用临时 id，如 `table:DS-WMS/~WMS_MOVE` |
| **工作副本** | `src/` 下的当前内容。可以由 Agent 用文件工具直接改，也可以经 `guthon_stage` 的 edits 改 |
| **基线**（baseline） | 上次同步时平台上的内容，用作三方合并的共同祖先，存在 `.pilot/baseline/` |
| **暂存**（staging） | 本次任务准备推送的候选修改。暂存时记录每个对象的基线版本与内容哈希 |
| **变更计划**（plan） | `guthon_sync plan` 重新读取平台版本、确认基线没有过期后生成：步骤清单、操作类型、校验结果、DDL。15 分钟内有效 |
| **确认** | 只能由人产生：客户端对 `guthon_sync push` 的批准弹窗（「完整」权限），或你在终端执行的 `gpilot sync push <计划号>` |
| **回执**（receipt） | 每次推送的持久记录（幂等键、状态 ok / failed / unknown / mismatch、前后版本、哈希），写在 `.pilot/receipts/` 与任务的 `sync-receipt.json` |
| **任务** | 一项开发或修复，编号 `T<yyyyMMdd>-<nn>`，状态 draft → specified → designed → implementing → validated → synced → verified → done |

## 写平台只有一条路

无论你用哪个客户端、什么权限，写入平台都只走这一条路径，任何一步都不能省略：

```text
 编辑 src/ ──► stage（暂存）──► validate（本地校验）──► plan（变更计划）
                                                            │
                                                   人确认（客户端弹窗或 gpilot sync push）
                                                            │
                                                            ▼
                          回执 + 审计日志 ◄── 回读比对 ◄── push（按顺序写入）
```

- **写请求从不自动重试。** 结果不确定（`unknown`）时只通过回读判断是否生效（`guthon_recover`）。
- **表结构变更（DDL）要单独确认**；删列、改类型、缩短长度、改主键标为高风险。
- **推送顺序**：先表、再过程、再服务组件、再页面、最后菜单。
- **回读一致才更新基线**；不一致的项在回执中标为 `mismatch`，基线不动。

详见 [同步、确认与推送](/guide/sync)。

## 权限级别

权限写在项目的 `.pilot/project.json` 的 `permission` 字段，由你修改，默认 `local-dev`：

| 级别 | 值 | Agent 能用的工具 |
| --- | --- | --- |
| 只读 | `read-only` | `guthon_workspace`、`search`、`read`、`impact`、`api_ref`、`kb`，以及 `guthon_task` 的 get / list |
| 本地开发（默认） | `local-dev` | 以上全部，加 `stage`、`validate`、`diff`、`sync`（pull / plan / status / rollback）、`verify`、`learn`、`recover`、`task` 的 create / advance / rollback。**没有 push 和 create** |
| 完整 | `full` | 全部 15 个工具，包括 `guthon_sync push` 和 `guthon_create` |

在「本地开发」级别下，Agent 做完 plan 后，由你在终端执行 `gpilot sync push <计划号>`。在「完整」级别下，Agent 调用 push 时客户端会弹出确认，你批准即确认。详见 [权限级别与确认](/reference/permissions)。

## 接下来

- 第一次使用：先看 [安装](/guide/install)，再按你用的客户端看 [在 VS Code 中使用](/guide/vscode) 或 [在 Claude 桌面版中使用](/guide/claude-desktop)，然后用 [五分钟上手（沙箱）](/guide/quick-start) 走一遍完整流程。
- 已经熟悉沙箱：看 [新建项目与拉取方式](/guide/pull-modes)。
