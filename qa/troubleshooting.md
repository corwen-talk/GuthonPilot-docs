---
outline: [2, 3]
---

# 故障排查

按现象查原因与处理办法。多数问题先跑一遍自检：

```bash
gpilot doctor
```

每项 `[OK]` / `[WARN]` / `[FAIL]` 后面带 `->` 的一行就是修复建议。下面各表中的“doctor 项”指 `gpilot --json doctor` 输出里 `checks[].id`。错误码的完整说明见 [错误码](/reference/errors)。

## 安装、环境与守护进程 {#daemon}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| doctor 的 `daemon` 为 WARN “守护进程未运行” | 正常情况：守护进程按需拉起，空闲 30 分钟后自动退出；doctor 本身不拉起它 | 不用处理；任一需要引擎的命令（如 `gpilot sync status`）会拉起它 |
| 命令报 `DAEMON_UNAVAILABLE`，或卡住约 20 秒后失败 | 守护进程起不来：运行时目录不可写、上次异常退出留下了套接字、启动即报错 | 前台运行看报错：`gpilot daemon run`（Ctrl-C 结束）；检查运行时目录（默认 `$XDG_RUNTIME_DIR/gpilot-<uid>`，或 `GPILOT_RUNTIME_DIR`）。残留的 `daemon.sock` 在下次启动时会被检测并自动清理 |
| `DAEMON_UNAVAILABLE`，`data.running: true` | 已经有一个守护进程在运行（同一运行时目录只允许一个） | 正常；用 `gpilot daemon status` 查看 pid |
| 推送、暂存、计划等调用中途报 `DAEMON_UNAVAILABLE`（连接断开） | 与守护进程的连接断开；断线后只有只读调用会自动重试，写入类调用从不重试 | 不要直接重发推送：先 `gpilot sync recover`（或让 Agent 调用 `guthon_recover`）回读判定，再决定下一步；暂存、计划可以重新执行 |
| 不同终端里的命令看到的登录状态不一致 | 两边的 `GPILOT_RUNTIME_DIR`（或 `XDG_RUNTIME_DIR`）不同，各自连了不同的守护进程；或用了 `--no-daemon` | 统一环境变量；`--no-daemon` 下每条命令都是新的进程内引擎，没有会话 |
| doctor 的 `assets` 或 `gss` 为 FAIL | 内置资源或 GSS 的 WASM 找不到（首次运行时解压失败，例如程序目录与缓存目录都不可写） | 重新安装；或设置 `GPILOT_ASSET_CACHE` 指向一个可写目录 |
| doctor 的 `credentials` 为 WARN “不可用” | 没有系统凭据库（无桌面的 Linux、容器、CI 缺 libsecret） | 用环境变量 `GPILOT_CRED_<引用名>` 提供密码 / Key，见 [凭据引用](/reference/config#credentials) |
| `gpilot new --demo` 提示“系统凭据库不可用：请设置环境变量 …” | 同上：密码写不进凭据库 | 按提示设置 `GPILOT_CRED_GPILOT_<项目>_DEV01`（演示密码见 D-006） |
| 安装脚本：“无法下载 manifest.json” | 访问不了 GitHub（公司网络、代理） | 配置好代理后重试；或用内网镜像并设置 `GPILOT_RELEASE_URL`（见 [常见问题](/qa/#install)） |
| 双击 `GuthonPilot-Setup.exe` 报“无法替换 …：文件正被使用” | 旧版 `gpilot.exe` 正被客户端启动的 MCP 服务使用 | 关闭 Claude、Codex、VS Code 等客户端后重新双击 |
| 输入 `gpilot` 提示找不到命令 | PATH 只对新开的窗口生效 | 重新打开终端 / 命令行窗口；见 [常见问题](/qa/#install) |
| 安装脚本：签名校验失败 | 产物或清单被改动、下载不完整，或清单不是用内置公钥签的 | 不要继续安装；重新下载，核对发布来源 |

## 客户端与 MCP {#mcp}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 客户端里看不到 guthon 的工具 | 项目级 MCP 服务首次使用需要批准 | Claude Code：按提示批准 “guthon”，或 `/mcp` 启用；CodeBuddy：在“我的MCP”中批准；VS Code：Agent 模式下启动并信任；Codex：重启桌面应用；Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code：见 [国内的编程 Agent](/guide/clients#china) 表中“接入后你要做的一步” |
| doctor `client:<id>` 为 FAIL “MCP 配置中的 gpilot 路径已失效” | 配置里写的是 gpilot 的绝对路径，程序被移动 / 删除 / 换了安装方式 | 在项目目录执行 `gpilot setup --clients <id>` 重写 |
| doctor `client:<id>` 为 WARN “配置不是当前版本” | 受管区块由别的 gpilot 版本或别的路径写入 | `gpilot setup --clients <id>`；单文件版更新后可执行 `gpilot update --rewrite-clients` |
| doctor `client:<id>` 为 WARN “未接入本项目” | 这个项目没有为该客户端安装配置 | `gpilot setup --clients <id>` |
| doctor `mcp:<id>` 为 FAIL（握手超时 / 无法启动） | MCP 服务启动报错、启动太慢 | 在项目目录手动执行 `gpilot mcp` 看报错；慢的机器上加大 `gpilot doctor --mcp-timeout 60000` |
| 工具列表里少了 `guthon_create`，或 push 报 `PERMISSION_DENIED` | 项目权限是 `local-dev`（默认）或 `read-only` | 正常。推送由人执行 `gpilot sync push <计划号>`；确需在客户端内推送 / 新建时，由人把 `permission` 改为 `full` |
| 改了 `permission` 后工具列表没变 | 客户端缓存了工具列表 | 重新打开会话或重启客户端 |
| 工具报 `WORKSPACE_REQUIRED` | 客户端打开的不是项目目录（例如打开了 `projects/` 或安装目录） | 用客户端打开 `projects/<项目>`；或让 Agent 在调用中带 `workspace`（候选见 `data.candidates`） |

## 登录与会话 {#login}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `NOT_LOGGED_IN` | 守护进程里没有会话：从未登录，或守护进程退出过（空闲 30 分钟、`daemon stop`、更新、重启） | `gpilot login`。本地的读取、编辑、校验、暂存不受影响 |
| `SESSION_EXPIRED` | 平台注销了会话（超时、在别处登录） | `gpilot login`；若发生在推送中途，再执行 `gpilot sync recover` |
| `LOGIN_FAILED`，detail 为平台消息 | 账号、密码或验证码错误 | `gpilot login` 重新输入；验证码要用本次保存的图片。不要连续重试 |
| `LOGIN_FAILED`，detail 为一个引用名（如 `gpilot/wms/zhangsan`） | 凭据库与环境变量里都没有这个引用名的密码，且是非交互调用 | 在终端执行 `gpilot login`（会提示输入），或设置 `GPILOT_CRED_…` |
| `LOGIN_FAILED`：取不到云端地址 / 签名 / 用户 / 版本 | 平台登录接口的应答与预期不符（地址填成了平台首页而不是项目地址，或接口形态不同） | 核对 `provider.baseUrl` 是项目根地址；仍失败请反馈（登录接口形态待真实环境校准，见 [已知限制](./known-issues#wire-formats)） |
| 登录成功但提示“版本过低，只开放只读能力”；写入报 `PLATFORM_VERSION_UNSUPPORTED` | 平台低于 2.0.0 / 202611101305 | 只能读取与解释；写入需要平台升级 |
| `NETWORK` / `TIMEOUT` | 平台地址不通、代理、沙箱没启动 | 检查 `provider.baseUrl`；沙箱项目执行 `gpilot sandbox up`。超时可调 `provider.timeoutMs` / `pullTimeoutMs` |

## 知识库 {#kb}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| doctor `kb` 为 WARN “未配置，使用内置规则包” | 没有配置知识库 | 可以继续工作；需要时 `gpilot setup --kb-url <地址> --kb-key-env <变量名>`；练习用 `gpilot sandbox seed-kb` |
| doctor `kb` 为 FAIL “无法访问 …” / 工具返回 `stale: true` | 知识库地址不通、Key 无效、找不到配置的知识库项目 | 检查 `kb.url`、Key（引用名 `gpilot/kb`）、`kb.projectName`；期间使用缓存或内置规则 |
| `KB_NOT_CONFIGURED`，`data.reason` 提到引用名 | 配置了地址但凭据库里没有 Key | `gpilot setup --kb-url <地址> --kb-key-env <变量名>`，或设置 `GPILOT_CRED_GPILOT_KB` |
| `gpilot learn approve` 报 `NOT_FOUND`“知识库中找不到项目 …” | `kbProjects[0]` 或 `kb.projectName` 指向的知识库项目不存在 | 修正项目名 |

## 拉取、基线与索引 {#pull}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| plan 报 `BASELINE_STALE` | 平台上的对象在你拉取之后被别人改过（`data.objects` 给出基线版本与平台版本） | `gpilot pull` 合并 → 有冲突先解决 → 重新 stage、validate、plan |
| doctor `baseline` 为 FAIL；写入报 `BASELINE_MISSING` | `.pilot/baseline/` 缺文件（被误删、磁盘问题） | `gpilot pull --full`。基线不可重建，引擎在修好之前拒绝写平台 |
| doctor `index` 为 WARN “索引文件缺失，已重建” | `index.db` 被删除；它是可重建数据 | 无需处理，已自动重建。搜索结果异常时也可以删掉 `.pilot/index.db` 让它重建 |
| 拉取后某些对象没有更新，`gpilot pull` 报冲突数 > 0 | 两边都改了 | 见下节 |
| 拉取报 `SCOPE_DENIED` 或缺少某些对象 | 对象所属的子系统 / 数据源不在 `scope` 中 | 由人修改 project.json 的 `scope.systems` / `sharedDatasources`（或 `gpilot scope --systems all` 改为全部子系统）后 `gpilot pull` |

### 拉取后有冲突 {#conflicts}

| 步骤 | 做法 |
| --- | --- |
| 1. 看清冲突 | `gpilot sync status` 的 `conflicts` 列出对象与 `incomingPath`（`.pilot/staging/conflicts/<路径>.incoming.json`，含平台一侧的原文与工作副本形态）；`gpilot pull --json` 的 `conflicts[].conflicts` 给出三方各自的冲突片段 |
| 2. 合并 | 本地文件没有被改动。把平台一侧的改动合并进本地文件（可以请 Agent 读取 incoming 内容并对比）。只读查看 `.pilot/` 是允许的，但不要修改其中的文件 |
| 3. 再拉一次 | `gpilot pull`：本地已包含平台的改动时，三方合并成功，基线前移，incoming 文件被清理 |
| 4. 继续 | 重新 stage、validate、plan |

页面按节点身份合并：只有同一节点两边都改、或两边对同一组节点做了不同的重排才算冲突；跨容器移动视为删除 + 新增。

## 编辑与暂存 {#stage}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `guthon_stage` 报 `HASH_MISMATCH`，`data.currentHash` | 读之后文件又被改过（编辑器、另一个会话） | 重新 `guthon_read`，基于最新内容重做；整批编辑都没写入 |
| plan 报 `HASH_MISMATCH`，`data.problems[].problem = stagedDiffers` | 暂存之后又改了文件 | 重新 `guthon_stage` 暂存最新内容，或撤销暂存后的修改 |
| plan 报 `HASH_MISMATCH`，`baselineMoved` | 暂存之后拉取过平台新版本 | 重新 stage |
| `OUT_OF_SCOPE` | 有改动对象不在任务 objects.yaml 的 create / modify 中（`data.objects`），或在 reference 中；**整批都没暂存** | 经你同意后把对象追加到 objects.yaml；与本任务无关的改动先撤销或放到另一个任务 |
| `INVALID_INPUT`“… 已暂存在任务 … 中” | 同一对象不能同时暂存在两个任务里 | 在原任务中处理完（推送或撤销）再继续 |
| `PERMISSION_DENIED`，`data.objects` | 修改了只读对象（单据类型、下拉组件、继承层的过程 / 服务组件 / 表 / 视图） | 撤销修改；继承层的页面请在项目层扩展 |
| `UNSUPPORTED`“删除…” | 删除了 `src/` 中的文件；不支持经同步删除平台对象 | 恢复文件（`gpilot pull` 会把未改动的缺失文件写回） |

## 校验 {#validation}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| plan 结果 `blocked: true`；push / confirm 报 `VALIDATION_FAILED`，`data.reason: errors` | 本地校验有 error | `guthon_validate` 查看并修复全部 error，重新 stage、plan。error 不可放行 |
| 同上，`data.reason: warnings` | 只有 warning，但项目没有放行 warning | 修掉 warning；确认无关时由人设置 `validate.allowWarnings: true` |
| GSS101 warning“本地文法未覆盖” | 平台支持、本地文法还没覆盖的写法 | 以平台保存结果为准；可提交 issue 帮助补齐文法 |
| 页面修改被拒：INH401 | 改了产品层（继承层）节点或脚本 | 在项目层扩展：在 `isProduct: 0` 的节点上改，或在项目层脚本中用 `inherit();` 引入后扩展；不要删除、移动产品层节点 |
| 页面修改被拒：PAGE630 | 结构不合法：缺必填属性、组件类型不在白名单、guid 重复、字段不在数据源表中 | 按 `nodePath` 与消息修正；新节点的 guid 写 `~tmp-<n>`，由平台分配 |
| 调用新函数的代码报 REF403 | 校验不认识同一任务中尚未创建的函数草稿 | 先推送新函数，创建成功后再提交调用方 |
| TAB801 error | 删列、改类型、缩短长度 / 精度、改主键 | 不可放行；改设计（例如新增字段代替修改） |

## 确认与推送 {#push}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `gpilot sync push` 直接报 `CONFIRM_REQUIRED`，没有询问 | 不在交互终端中运行（例如被脚本或 Agent 调用），且没有 `--yes` / `--token` | 在你自己的终端里执行 |
| Agent 说“钩子拦截了 gpilot sync push” | 设计如此：只能由人执行 | 你在终端执行 Agent 给出的命令 |
| `TOKEN_EXPIRED`，`reason: expired` | 计划超过 15 分钟 | 重新 plan，再推送 |
| `TOKEN_EXPIRED`，`reason: changed` | plan 之后暂存内容变了 | 重新 plan |
| `TOKEN_EXPIRED`，`reason: used` | 同一计划已经推送过（包括只是跳过了 DDL 的那次） | 重新 plan；要执行 DDL 时新计划带 `--ddl` / `ddl: true` |
| 推送结果 `status: partial`，`skipped` 中有 `ddlTokenRequired` | 计划含 DDL，但这次没有授权 DDL | 重新 `gpilot sync plan <任务号>`，再 `gpilot sync push <新计划号> --ddl` |
| 推送结果某项 `failed`，error 为 `CHECKED_OUT_BY_OTHER` | 对象被他人签出（`data.owner`） | 请签出人签入后重新 plan、推送 |
| 某项 `failed`，error 为 `VERSION_CONFLICT` | 推送前读到的平台版本与基线不符 | `gpilot pull` 合并后重新 plan |
| 某项 `failed`，带 PLT001 诊断 | 平台保存时报了语法 / 编译错误 | 按诊断修复，重新 stage、plan；`gpilot validate --gaps` 会记下本地没报出的错误 |

## 结果不确定与恢复 {#unknown}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 推送结果某项 `unknown`，error 为 `WRITE_UNKNOWN`；或推送途中断网 / 超时 / 关了终端 | 写请求已发出，但不知道平台是否收到 | **不要重发。** `gpilot sync recover`（或 `guthon_recover`）回读判定：已生效的补记基线与回执，未生效的记为 failed，需要重新 plan |
| recover 后仍是 `unknown` | 回读也失败（仍然断网、会话过期） | 恢复网络 / `gpilot login` 后再 `gpilot sync recover` |
| `gpilot sync status` 的 `unfinished` 不为空 | 有推送没走完（进程中途退出） | `gpilot sync recover` |
| 回执中某项 `mismatch` | 写成功了，但回读内容与目标不一致（平台改写了内容）；基线未前移，对象保持暂存 | 不要再次推送覆盖；`gpilot pull` 查看平台实际内容，必要时反馈问题 |

## 沙箱 {#sandbox}

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `gpilot sandbox up` 报端口被占用或启动超时（`TIMEOUT`，detail “sandbox up”） | 18080 已被占用 | `gpilot sandbox up --port 18081`（或 `--port 0` 随机端口），然后让项目指向新地址：新建演示项目会自动取正在运行的沙箱地址；已有项目由人修改 project.json 的 `provider.baseUrl`，再 `gpilot daemon stop` 让守护进程重新读取 |
| `gpilot sandbox status` 显示未运行，但端口仍被占用 | 沙箱进程不是由本运行时目录启动的（`GPILOT_RUNTIME_DIR` 不同） | 用启动它时的同一环境变量执行 `gpilot sandbox down`，或手动结束进程 |
| 演示项目数据乱了 | 练习改过沙箱 | `gpilot sandbox reset`，再 `gpilot pull --full` |
| `gpilot new --demo` 提示“沙箱未运行，已跳过登录与拉取” | 沙箱没起 | `gpilot sandbox up`，然后在项目目录 `gpilot login`、`gpilot pull` |

## 导出诊断包 {#bundle}

需要反馈问题时：

```bash
gpilot doctor --bundle
# 或指定位置
gpilot doctor --bundle --out ~/gpilot-diagnostics.json
```

诊断包是一个**未压缩、可直接打开**的 JSON 文件，包含 doctor 结果、版本与平台、客户端探测与安装状态、脱敏后的 pilot.json / project.json、最近 400 行日志、任务列表、沙箱与守护进程状态；环境变量只记录名称。写出前会对凭据库与 `GPILOT_CRED_*` 中的全部已知秘密做脱敏。

::: warning 发送前务必自己打开检查
自动脱敏只能遮蔽它知道的秘密。日志与任务标题中可能有业务信息（表名、客户名、需求描述）。检查后删除不想公开的内容再附到 issue。见 [如何提交问题](./report)。
:::
