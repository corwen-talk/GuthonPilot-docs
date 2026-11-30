---
outline: [2, 3]
---

# 已知限制与待确认事项

这里如实列出当前版本（0.5.1）的限制、尚未验证的假设与待确认的问题，依据 `docs/progress.md`、`docs/decisions.md`（D-xxx）与规格第 9 章（A-xx 假设、Q-xx 待确认），以及编写本文档时对代码的核对。每条给出状态与临时办法。编写文档时发现并已在 0.1.0 中修复的问题见文末 [已修复](#fixed)。

状态说明：**假设**——按推断实现，未在真实环境核实；**待确认**——需要用户或真实环境给出结论；**未实现**；**未实测**；**已知问题**——行为与预期不符。

## 真实平台相关 {#platform}

### 部分平台接口是推断出来的 {#wire-formats}

| 项目 | 状态 | 说明 | 临时办法 |
| --- | --- | --- | --- |
| 平台开发接口整体（A-01、D-004） | 假设 | 平台接口没有公开契约，按公开参考仓库中观察到的行为实现（`.htm` 路径、`{code, message, data}` 应答、五步登录、`versionMac`、原生设计器接口）。全部集中在 `provider-api/src/contract/v2.ts` | 先用沙箱；M3 用 `gpilot sandbox record` 录制真实平台后按 `gpilot sandbox calibrate` 报告校准（见 [真实环境录制与校准](/guide/real-environment)） |
| 平台语法错误的报文形态、`saveFunInfo opt=edit`、应答体细节（D-004） | 假设 | 参考仓库中没有证据 | 同上 |
| 知识库 REST 报文字段与认证头（D-015） | 假设 | 字段映射集中在 `knowledge/src/wire.ts`，认证头假设为 `X-API-Key` | 连不上时先用内置规则包；提供知识库地址与 Key 后可运行 `GPILOT_LIVE=1` 在线测试核实 |
| docs.guthon.com 的页面结构（A-06、D-002、D-015） | 假设 | 开发环境无法访问该站，API 目录解析器按推测的版式编写 | 在能访问的机器上执行 `pnpm build:apicat --fetch` 校准 |
| 真实平台只读在线测试 | 未运行 | `GPILOT_LIVE=1 pnpm test:live` 只对沙箱试跑过 | 有真实环境（Q-01）后按 `docs/m3-runbook.md` 执行 |

### 新建对象的部分接口是假设 {#assumed-create}

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 新建页面 / 服务组件（`savePages.htm`）、新建过程函数（`saveFunInfo opt=new`） | 有依据 | |
| 新建过程包、表、视图、菜单节点（`saveProc.htm`、`tables/saveTable.htm`、`views/saveView.htm`、`models/saveModule.htm`） | **假设**（D-024） | 真实平台上可能失败或行为不同，待 M3 录制校准 |
| 用已有 pageId 调 `savePages.htm` 修改页面基本信息（如 runInTran） | 假设 | |
| 新建的幂等标记 `gpilotIdem` | 假设 | 沙箱会保存，真实平台大概率忽略；新进程重试时按自然键回读判定，从不认领不是自己创建的对象 |

临时办法：真实环境中新建过程包、表、视图、菜单前先在沙箱演练；失败时可在平台上手工创建，再 `gpilot pull` 纳入。

### 保存探针能否启用（Q-02） {#save-probe}

状态：**待确认**。机制已实现但默认关闭：只有 `validate.saveProbe: true` 且配置了 `validate.probeTarget` 时才运行。它是绕过 stage → plan → 人确认 → push 的真实写入，启用前须在真实环境核实存在可安全反复保存的临时对象，且保存不会触发编译、发布、通知或版本历史（D-029）。临时办法：保持关闭，以推送时平台返回的 PLT001 诊断为准。

### 低于 2.0.0 / 202611101305 的平台只读

状态：设计如此。版本低于写入门槛时登录成功但只开放读取与解释，写入报 `PLATFORM_VERSION_UNSUPPORTED`。

## 安装与平台支持 {#platforms}

| 项目 | 状态 | 说明 / 临时办法 |
| --- | --- | --- |
| Windows、macOS 单文件程序 | 发布前冒烟测试 | 发布工作流在 Windows 与 Linux 的原生运行器上构建，并用 `install.sh`、`install.ps1`、`GuthonPilot-Setup.exe` 实际安装后运行 `gpilot --version` 与客户端探测。macOS 版在 Linux 上交叉编译并做 ad-hoc 签名，发布前没有在 Mac 上试运行（账号暂无 macOS 运行器，D-034） |
| Windows 双击安装的 SmartScreen 提示 | 已知限制 | 没有商业代码签名证书：“更多信息 → 仍要运行”；或用 PowerShell 一行命令（会校验签名） |
| macOS 双击安装 | 不提供 | 没有 Apple 开发者账号无法公证，浏览器下载的程序会被 Gatekeeper 拦截；用终端一行命令安装（D-034） |
| Claude 桌面版（聊天）同时只连一个项目 | 设计取舍 | 聊天端不按目录区分项目，MCP 命令带 `-w <项目>`；在另一个项目中 `gpilot setup --clients claude-desktop` 即切换（D-033） |
| Windows 上 `gpilot update` 的替换流程 | 未实测 | 设计为先把运行中的 exe 改名为 `gpilot.old.exe` 再移入新文件（D-028） |
| CI 三平台矩阵 | 未在 GitHub 上实际跑过 | |
| 单文件体积 | 设计取舍 | 80 MB 目标按下载用的 `.gz` 衡量（约 55 MB）；解压后约 116 MB，Bun 运行时本身约 107 MB（D-021） |
| install.sh 没有 openssl 时的后备 | 较弱 | 哈希与已签名清单一致后由下载的程序自校验签名；`GPILOT_REQUIRE_OPENSSL=1` 可禁止这一后备 |
| `gpilot update` 的并发锁 | 已知限制 | “先检查后写入”，同时启动两个更新可能竞争；旧的资源解压目录不自动删除（D-028） |
| 多人共用同一项目目录（共享盘，Q-04） | 不支持（默认） | 每人在自己的机器上建项目 |

## 拉取方式（数据库 / SVN） {#pull-modes}

| 项目 | 状态 | 说明 / 临时办法 |
| --- | --- | --- |
| 内置数据库映射 `guthon-1.5` 未在真实主库上运行过 | **未实测** | 按谷神标准主库的表（`gd_module_page`、`gd_procedure`、`gd_procedure_script`、`gd_system_script`、`gd_tables`、`gd_tables_field`、`gdp_tables_views`、`gd_bill_type`、`gd_system`）编写，表名与列名取自公开资料（GuthonCodeTool 的默认映射），只用假数据库测试过。主库结构不同时，那一类对象被跳过并在拉取结果的“跳过”中说明；页面 JSON 无法转换时只跳过该页面。请把 `db-probe.md` 与跳过原因发给维护者（D-038） |
| 数据库方式不拉取菜单与模块参数 | 已知限制 | 内置映射覆盖页面、服务组件、过程函数、系统脚本、表、视图、单据类型；菜单与模块参数所在的表未知。0.5.0 起页面与过程函数拉取全部（含签出中的） |
| 页面预览是示意图 | 设计如此 | 只反映结构与标题，不执行脚本；只能改已有节点的简单属性与脚本，不能增删节点（D-047）。未在真实 VS Code 与真实平台页面上验证 |
| 内置 SVN 路径映射 `default` 未校准 | **未校准** | 没有测试仓库，内置规则为空；拉取会被拒绝。临时办法：`gpilot svn probe` 生成 `svn-probe.md`，按 [SVN 方式拉取](/guide/pull-modes#svn) 编写路径映射 |
| 数据库方式从不写数据库；没配平台账号时只读。SVN 方式默认只读 | 设计如此 | 数据库连接只执行 SELECT。没有配置 `database.upload`（平台账号）的数据库项目不能上传（`UNSUPPORTED`，`data.reason: READ_ONLY_SOURCE`）；配置后经平台的保存接口上传，见 [上传修改到平台](/guide/pull-modes#db-upload)。SVN 方式要提交需显式开启 `svn.write`，见 [把修改提交回 SVN 仓库](/guide/pull-modes#svn-commit) |
| 数据库方式上传未在真实 1.5 平台上验证 | **未实测** | 只对内置的模拟平台测试过。1.5 平台的登录步骤，以及设计器的保存接口（`getPageModuleXml`、`savePageModuleXml`、`getFunInfo`、`checkOut`、`saveFunScript`）可能与实现时的假设不同；设计页面（非服务组件）的保存只有单元级测试。第一次使用请先拿一个不重要的过程函数试一次，并到平台上确认结果（D-045） |
| 数据库方式只能上传已有的页面、服务组件、过程函数 | 已知限制 | 系统脚本、表、视图、单据类型与新建对象不能上传（`UNSUPPORTED`，`data.reason: TYPE_NOT_UPLOADABLE`），请在平台中修改 |
| 数据库方式上传后过程函数保持签出 | 已知限制 | 保存过程函数前会把它签出到上传账号名下，保存后仍是签出状态（这里用到的平台接口没有对应的签入）。需要时到平台里手动签入；被他人签出的函数拒绝上传 |
| 子系统留空表示全部子系统 | 设计如此 | `scope.systems` 为空时：接口方式拉取账号可见的全部子系统及其数据源，数据库方式拉取主库中的全部子系统，SVN 方式拉取映射匹配到的全部。子系统多时拉取较慢；用 **拉取范围**（`gpilot scope --systems …`）缩小（D-045） |
| SVN 提交未在真实仓库上运行过 | **未实测** | 提交、拒绝与结果未知的判定只用模拟的 svn 测试过；错误码表按 Subversion 文档整理。第一次使用请先挑一个不重要的文件试一次（D-042） |
| SVN 方式不能新建对象 | 已知限制 | 路径映射无法由对象标识反推文件路径。临时办法：先在仓库中建好文件并提交，再拉取 |
| SVN 方式的数据源归属 | 已知限制 | SVN 方式拿不到子系统与数据源的关联：填了子系统编码时，过程函数、表、视图只有在 `scope.sharedDatasources`（“数据源编码”）中列出其数据源时才会拉取（子系统留空即全部时不受此限）。数据库方式用内置映射时会自动纳入关联的数据源 |
| 数据库 / SVN 方式只用假数据库与假 svn 测试过 | 未实测 | 没有对真实的平台主数据库或 SVN 仓库运行过拉取 |
| Oracle、SQL Server 主数据库 | 未实现 | 数据库方式只支持 MySQL 与 PostgreSQL |

## 客户端扩展（VS Code / Claude 桌面版 / Chrome） {#extensions}

| 项目 | 状态 | 说明 / 临时办法 |
| --- | --- | --- |
| VS Code 扩展（`GuthonPilot.vsix`） | **未实测** | 侧边栏、表单与对 `gpilot` 的调用只用模拟的 VS Code 环境与假 `gpilot` 测试过，没有在真实 VS Code 中运行（D-037）。遇到问题时可改用对应的 `gpilot` 命令（见各页“命令行方式”），并 [提交问题](./report) |
| Claude 桌面版扩展（`GuthonPilot.mcpb`） | **未实测** | 没有在真实 Claude 桌面版中安装过，扩展清单也未经官方 mcpb 工具校验（D-037）。临时办法：改用配置向导写入的 `claude-desktop` 客户端，见 [在 Claude 桌面版中使用](/guide/claude-desktop#alternative) |
| 安装程序自动安装扩展 | 未实测 | Windows 双击安装时检测 VS Code（`code` 命令或默认安装位置）与 Claude 桌面版后询问；下载按签名清单校验。失败只提示手动安装，不影响主程序的安装 |
| Chrome 网页助手（`GuthonPilot-chrome.zip`） | **未实测** | 在 Chromium 中做过加载与界面测试，未在真实平台网页上试用；从网址识别编码是启发式的，识别不出时用选中文字的方式（D-043）。需要手动“加载已解压的扩展程序” |
| 修改包只能导入基于相同平台版本的修改 | 设计如此 | 版本不同时不自动合并：双方先拉取最新源码，再重新导出（D-041） |
| macOS 一行安装不安装扩展 | 已知限制 | `install.sh` 不询问安装目录、项目目录与扩展；请手动安装扩展，项目目录用 `gpilot config projectsDir` 修改 |

## 客户端 {#clients}

| 项目 | 状态 | 说明 / 临时办法 |
| --- | --- | --- |
| 守护进程使用启动它的进程的环境变量 | 已知限制 | 守护进程由第一个需要它的 gpilot 进程拉起，之后的命令与 MCP 服务都连到它。`GPILOT_CRED_*` 等环境变量以拉起它的进程为准：若由客户端启动的 MCP 服务先拉起、而客户端没有这些变量，之后终端里设置的变量不起作用。改了环境变量后执行 `gpilot daemon stop`，再从设置好变量的终端运行任一命令 |
| 桌面应用与 CLI 共用配置（A-07） | 假设，未核实 | Claude 桌面应用中的 Code 是否读 `.mcp.json`、`CLAUDE.md`、`.claude/`；Codex 桌面应用是否读 `~/.codex/config.toml` 与 `AGENTS.md`。各客户端的人工验收（T0.17）尚未进行 |
| CodeBuddy 的项目级 MCP 配置路径 `.codebuddy/mcp.json` | 假设 | Codex、CodeBuddy 桌面应用的安装路径也是推断（D-012）。不生效时请在 CodeBuddy 中手动添加 MCP 服务 `gpilot mcp`（绝对路径），并反馈 |
| CodeBuddy 的扩展目录 `~/.codebuddy/extensions`（用于检测官方插件） | 假设 | D-029 |
| 国内编程 Agent（Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code）的配置位置 | **假设，未实测** | MCP 配置与规则文件的位置取自 2026-11 查到的公开文档与社区帖子（Trae 的 `.trae/mcp.json`、通义灵码的 `~/.lingma/lingma_mcp.json` 来自社区资料），都没有在真实软件中核实；安装位置与命令名（用于自动检测）也是推断。没有识别到 guthon 服务时，在软件的 MCP 设置里手动添加 `gpilot mcp`（绝对路径），并反馈。见 [国内的编程 Agent](/guide/clients#china)（D-045） |
| 通义灵码同时只连一个项目 | 设计取舍 | 灵码没有项目级 MCP 配置，写在用户目录并固定连接接入时的项目；换项目要在新项目上重新接入 |
| VS Code 扩展装进 Trae、CodeBuddy IDE、Qoder、灵码 IDE | 未实测 | 这些基于 VS Code 的编辑器可以手动“从 VSIX 安装”同一个 `GuthonPilot.vsix`；安装程序不会自动安装，也没有在这些编辑器中试过 |
| 自动评测的 `claude -p` / `codex exec` 参数与输出解析 | 未验证 | 见下文评测 |

### 钩子只覆盖 Claude Code {#hook-coverage}

状态：**已知限制**。

- PreToolUse 钩子（拒绝写 `.pilot/`、拒绝 Agent 执行 `sync confirm / push`、`task done`、`learn approve / reject`）只写入 Claude Code 的 `.claude/settings.json`。它按子命令匹配，不论以 `gpilot`、`pnpm gpilot` 还是 `node …/bin.ts` 调用。
- Codex、CodeBuddy、VS Code 以及 Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code 中这些约束只写在入口文件（规则文件）中，靠 Agent 遵守，并依靠客户端自己对终端命令的确认；在这些客户端里，能执行终端命令的 Agent 技术上可以运行 `gpilot sync push <计划号> --yes`。

在这些客户端里，“写平台由人确认”依靠推送前的确认环节（默认的「本地开发」权限下 Agent 没有推送工具）和客户端自己的工具调用批准。

临时办法：在非 Claude Code 客户端中，对 Agent 发起的终端命令保持逐条确认（不要对 shell 命令开“始终允许”）；需要最强约束时使用 Claude Code。

### 客户端内推送时 DDL 不是单独的弹窗

状态：**已知限制**。完整权限下，`guthon_sync push` 带 `ddl: true` 时，引擎在同一次调用中签发主令牌与 DDL 令牌，DDL 的授权就是你在那一次确认弹窗中看到的 `ddl: true` 参数，而不是第二个弹窗。终端中的 `gpilot sync push --ddl`（不加 `--yes`）才会单独再问一次。临时办法：批准 push 前看清参数里是否有 `ddl: true` 以及计划中的高风险 DDL；对表结构变更优先在终端推送。

### 官方插件共存未在真实 VS Code 中验证 {#official-plugin}

状态：**未实测**（T3.3 部分完成）。`.gss` 关联到官方插件语言 `guthonscript` 的逻辑已实现并测试；真实 VS Code 中的高亮、以及“经官方插件修改并保存到平台后 `gpilot pull` 三方合并”的验证尚未做。

## 校验与目录数据 {#validation}

| 项目 | 状态 | 说明 / 临时办法 |
| --- | --- | --- |
| 内置规则包是临时包 | 未达验收 | `builtin-rules.json` 为 `provenance: provisional` 的 26 条规则（L0 8 条、L1 18 条），只来自规格自身的硬性约束，不是线上知识库约 66 条规则的快照（D-015）。接入知识库后以知识库为准 |
| GSS 文法覆盖不全 | 设计取舍 | 未证实的语法（词运算符、map / list 字面量、字符串内插值、`#macro` 等）宽松处理，无法识别的构造报 GSS101 warning 而不是 error（D-003） |
| GSS201 的隐含变量表 | 未核实 | 因此 GSS201 只是 warning；参数元数据未知的过程函数跳过 GSS201（D-020） |
| 种子缺陷中只有 BUG-3 能被静态发现 | 设计如此 | 其余四个是业务逻辑问题，需要沙箱解释器或人工验证（D-020） |
| 规则 BUILTIN-L1-16“菜单只指向已存在的页面”（lint REF403，适用 MENU） | 未生效 | 引用检查目前只对过程函数、服务组件、页面运行，不检查菜单 |

### API 目录是种子数据 {#apicat}

状态：**未达验收**（progress T0.9）。随程序提供的 `apicat.json` 依据公开参考仓库的补全数据整理（服务端 548、前端 434、SQL 23 条），不是 docs.guthon.com 的解析结果。`guthon_api_ref` 可能查不到真实存在的函数，API301 / API302 可能误报或漏报。临时办法：以平台保存结果为准；误报请反馈。

### 调用同一任务中新建的过程函数报 REF403 {#ref403-drafts}

状态：**已知缺口**（D-031）。校验不认识尚未创建的函数草稿。临时办法：分两次推送——先推送新函数，创建成功后再提交调用它的代码。

## 数据库 {#database}

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| Oracle、SQL Server | 未实现 | 配置中可以写 `dialect: oracle / sqlserver`，但查询会被拒绝（`INVALID_INPUT`，`data.rule: DIALECT_UNSUPPORTED`）。只支持 MySQL 与 PostgreSQL（已对真实容器测试） |
| 会写数据的自定义函数 | 由只读事务兜底 | 关键字与函数黑名单无法覆盖所有自定义函数，最终依赖只读事务（D-025）。务必使用只读账号 |
| 只读核对用的数据库密码 | 已知限制 | 数据库方式新建项目时（`gpilot new --db-password-env`、VS Code 表单）会把密码写进凭据库；但给接口方式项目另加的 `database` 段没有命令保存密码，用系统凭据库工具（服务名 `guthon-pilot`）或环境变量 `GPILOT_CRED_<引用名>` 提供，见 [只读数据库核对](/guide/database) |

## 同步与工作流 {#sync}

| 项目 | 状态 | 说明 / 临时办法 |
| --- | --- | --- |
| 删除平台对象 | 未实现 | 删除 `src/` 中的文件后 stage 报 `UNSUPPORTED`；回退时新建的对象也不能自动删除（平台没有删除接口），需人工处理 |
| 回退 DDL | 不自动 | `sync rollback` 把 DDL 列为“需人工处理” |
| 同一计划推送两次 | 设计如此 | 令牌一次性。含 DDL 的计划请第一次就带 `ddl: true`（终端 `--ddl`）推送；没带时计划已用掉，需要**重新 plan**（新计划只剩 DDL 步骤）再带 `ddl: true` 推送 |
| 写入类操作不检查任务状态 | 已知限制 | stage、plan、push 等不看任务当前处于哪个状态；门槛只在 `guthon_task advance` 推进状态时检查。请按工作流顺序推进 |
| 空的“待确认问题”一节可以通过 specified 门槛 | 已知限制 | 门槛只检查已列出的问题是否都有答复；这一节没有任何条目时也会放行。没有问题时请明确写一行“无”，有问题时逐条列出并取得答复 |
| 菜单的回读比较 | 不比较文本 | 沙箱中菜单内容为空，菜单基线不与平台文本比较（D-031） |
| 函数元数据的完整编辑 | 已提供受管头 | 用 `.gss` 首行的 `## @gpilot {…}` 修改（D-027）。`docs/progress.md` 中“没有可编辑形态”的描述早于该决定 |

## 其他 {#misc}

### 会话过期时间是本地估计

`guthon_workspace` 中显示的会话过期时间按最后一次活动加 30 分钟估算，平台的实际超时可能不同；以平台应答为准（过期时返回 `SESSION_EXPIRED`）。

## 评测 {#eval}

| 项目 | 状态 | 说明 |
| --- | --- | --- |
| 自动模式（`claude -p` / `codex exec`） | 未在真实客户端验证 | 参数、输出解析，以及 M / F 类任务的推送确认在自动模式下如何进行都未验证（progress T0.17、T1.11、T1.12） |
| 人工模式 | 可用，有前提 | `eval prepare` 会**重置正在运行的沙箱**并注入初始状态；`eval judge` 读取沙箱当前状态判定，期间不要用这个沙箱做别的事。E 类任务要用 `--answer-file` 提供回答文本 |
| 人工模式不执行 `initial.prepare` | 已知限制 | D01–D04 依赖这些步骤预先造出会话过期、结果未知、基线过期、他人签出的状态，人工模式下无法还原它们的初始状态（见 [评测](/guide/eval)） |
| M1 / M2 里程碑验收 | 待人执行 | 需要用真实客户端跑全部任务（T1.12、M2 验收） |
| 标准解自检 | 已通过 | 40 个任务标准解 40/40 通过、空解 0/40（D-031） |

## 待确认事项一览 {#questions}

| 编号 | 问题 | 负责 | 影响 |
| --- | --- | --- | --- |
| Q-01 | 可用于 M3 的谷神开发 / 测试环境与账号 | 用户 | 录制校准、在线测试、试点都依赖它 |
| Q-02 | 保存探针是否可行（是否存在可安全使用的临时对象） | 用户 + 真实环境 | 探针保持默认关闭 |
| Q-04 | 是否需要支持多人共用同一项目目录 | 用户 | 默认不支持 |

| 编号 | 假设 | 不成立时 |
| --- | --- | --- |
| A-01 | 平台开发接口在 2.0.0 / 202611101305 及以后稳定，字段可由参考实现推断 | 沙箱与 provider-api 需重新校准（已计划） |
| A-02 | 登录无仅浏览器可完成的验证，账号 + 密码 + 验证码即可取得会话 | 需要浏览器扩展导入会话 |
| A-03 | 新建页面 / 菜单 / 表的接口可用同一登录会话调用 | 新建范围缩小为“生成草稿 + 人工创建” |
| A-04 | 页面原生 XML 有稳定节点 id | 节点级合并降级为文本级合并 |
| A-05 | 知识库 REST 接口如其仓库所述，规范项目中 66 条规则已生效 | 调整知识库客户端 |
| A-06 | API 参考页结构允许规则化解析 | 半自动采集 + 人工校对 |
| A-07 | 桌面应用与 CLI 引擎读同一套项目配置 | 适配表单独登记桌面版的配置位置 |
| A-08 | 桌面应用启动 MCP 时不一定继承 PATH，所以一律写绝对路径 | 防御性约束，不成立也无害 |

## 已修复 {#fixed}

以下问题在编写本文档时发现，已在 0.1.0 中修复（D-032），不再是限制。详情见 [问题记录](./report#changelog)。

| 原来的问题 | 现在的行为 |
| --- | --- |
| `guthon_validate` 只给 `taskId` 时不检查尚未创建的草稿 | 同时检查本任务的草稿（[本地校验](/guide/validate)） |
| `gpilot setup` 忽略当前目录，总写入 `demo` | 依次取 `-w / --workspace`、当前目录所在的项目、`--project`（默认 `demo`） |
| 在一个项目里卸载 Codex 会删掉其他项目共用的 `~/.codex/config.toml` 条目；卸载输出列出未改动的文件 | 本项目没写过、或同一安装下同一用户主目录的其他项目仍在使用时保留，最后一个使用者卸载时移除；输出只列实际改动的文件 |
| 知识库规则缓存没有持久化 | 按项目写入 `.pilot/kb/rules.json`，守护进程重启后仍可用 |
| pilot.json 的 `log.level` 没有被读取 | 守护进程与 `gpilot mcp` 读取它；`GPILOT_LOG_LEVEL` 仍优先 |
| 守护进程断线后会自动重试写入类调用 | 只重试只读调用，写入类调用从不重试 |
| `guthon_kb` 的 `budget` 不生效；`partial` 兜底的游标续读不可靠 | `budget` 生效；游标为 `partial:<偏移>`，可逐段续读 |
| `gpilot --no-daemon sync confirm` 与 `sandbox seed-kb` 的输出被脱敏 | 一次性令牌与沙箱公开 Key `sandbox-kb-key` 按原样输出 |
| doctor 的凭据库检查只试读 | 实际写入、读回并删除一个探测值，不能保存时报 WARN |
| `gpilot validate` 只做语法检查 | 对全部对象运行完整校验管线，打印汇总行，有 error 时退出码 1 |
| MCP prompts 留下字面的 `$ARGUMENTS` | 替换为用户的请求 |
| `guthon_read` 的 node 模式返回旧格式 | 返回节点的原生 XML 片段 |
| 增量拉取的“未变”计数为 0 | 按 versionMac 跳过的对象计入“未变” |
| 钩子按命令名 `gpilot` 匹配，`node …/bin.ts` 等调用方式可绕过 | 按子命令匹配，不论程序名；拒绝消息列出全部只能由人执行的子命令 |
| 技能与模板：GSS 描述成类 JavaScript、示例 ObjectId 无效、DDL 推送说明是“同一计划推两次” | GSS 按 Velocity 风格描述；示例 ObjectId 有效；DDL 说明改为第一次就带 `ddl: true`，没带时重新 plan 再推 |
| 若干错误提示（`KB_NOT_CONFIGURED`、`PERMISSION_DENIED`、`VALIDATION_FAILED`、`UNSUPPORTED`）不准确 | 已更正，见 [错误码](/reference/errors) |
