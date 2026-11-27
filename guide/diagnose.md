# 诊断问题（/guthon-diagnose）

遇到“工具连不上”“推不上去”“提示会话过期”之类的问题，有两条路：在客户端里让 Agent 诊断，或在终端运行 `gpilot doctor`。

## 在客户端里：/guthon-diagnose

```text
/guthon-diagnose 刚才推送入库过账的修改，工具说结果未知（UNKNOWN），还提到会话过期。平台上到底改没改？
```

这个命令**不修改对象、不推送**。Agent 会：

1. 调用 `guthon_workspace`，逐项查看项目、登录、平台版本、索引、知识库、进行中的任务。
2. 按现象处理：

   | 现象 / 错误码 | Agent 应当怎么做 |
   | --- | --- |
   | `WORKSPACE_REQUIRED` | 把 `data.candidates` 列给你选，之后的调用带 `workspace` 参数 |
   | 未登录、`SESSION_EXPIRED`、`NOT_LOGGED_IN` | 请你在终端执行 `gpilot login`，不索要密码 |
   | 推送中断、超时、`WRITE_UNKNOWN` | 调用 `guthon_recover`，按回读判定说明哪些已生效；未生效的重新 plan，不重发 |
   | `BASELINE_STALE` / `VERSION_CONFLICT` | `guthon_sync` status，再 pull 合并；有冲突时列出，由你决定 |
   | `CHECKED_OUT_BY_OTHER` | 告诉你签出人，请你协调，不绕过 |
   | `TOKEN_EXPIRED` | 重新 plan 并请你再次确认 |
   | `HASH_MISMATCH` | 重新 `guthon_read` 后基于最新内容修改 |
   | `OUT_OF_SCOPE` / `SCOPE_DENIED` | 说明对象不在任务清单或项目范围内，由你决定是否追加 |
   | `GATE_NOT_MET` | 按 `data.missing` 逐条说明还缺什么 |
   | `PERMISSION_DENIED` | 说明当前权限级别不含该操作，需由你调整配置或在终端完成 |

3. 工具本身不可用（MCP 未连接、守护进程不可用）时，请你运行 `gpilot doctor` 并把输出贴回。
4. 给出结论：问题是什么、依据是什么、下一步谁来做什么。

评测中的诊断任务 D01–D04 就是这几类情况：推送计划时会话过期、推送结果未知、基线过期、对象被他人签出。

## 在终端里：gpilot doctor

```bash
cd ~/GuthonPilot/projects/<项目>
gpilot doctor
```

在项目目录外运行时用 `-w <项目名>` 指定项目。每一项输出 `OK` / `WARN` / `FAIL`，非 OK 的项下面有 `->` 开头的修复建议；有 FAIL 时命令以非 0 退出。

### 逐项解读

| 项目 | 检查什么 | 常见问题与处理 |
| --- | --- | --- |
| 引擎 | gpilot 版本、运行时、平台 | — |
| 内置资源（API 目录、模板、规则） | 资源目录是否找得到 | 重新安装 gpilot，或设置 `GPILOT_ASSETS` 指向 assets 目录 |
| GSS 语法分析器（WASM） | 语法分析器能否加载 | 同上 |
| 守护进程 | 是否在运行（doctor **不会**拉起它） | 未运行时执行任一 gpilot 命令会按需拉起；或 `gpilot daemon run` 查看报错 |
| 项目配置 | 能否找到并解析 `project.json` | 在项目目录内执行，或用 `--workspace`；新项目用 `gpilot new` |
| 索引 | 对象数 | 索引是可重建数据：文件缺失时自动重建，显示“索引文件缺失，已重建（N 个对象）” |
| 基线完整性 | 基线条目数 | 基线缺失时拒绝写入平台：执行 `gpilot pull --full` 重新拉取 |
| 平台登录 | 守护进程中是否有会话；沙箱项目会用固定验证码试登录 | 执行 `gpilot login`；“凭据库中没有平台密码（…）”表示还没保存密码 |
| 系统凭据库 | 凭据库能否保存（写入、读回并删除一个探测值） | 不可用时改用 `GPILOT_CRED_<引用名>` 环境变量 |
| 知识库 | 未配置为 WARN；配置了但不可达为 FAIL | 检查 `pilot.json` 的 `kb.url` 与凭据 |
| 客户端 X | 是否安装、本项目是否已写入配置、配置是否为当前版本 | `配置不是当前版本` / `未接入本项目`：执行 `gpilot setup` |
| 客户端 X 的 MCP 握手 | 按配置里的启动命令真的拉起一次 MCP 服务并列出工具 | 失败时在项目目录执行 `gpilot mcp` 查看报错 |

MCP 握手默认超时 20 秒，可以用 `--mcp-timeout <毫秒>` 调整。

::: tip 没装的客户端报 WARN 是正常的
没接入本项目的客户端都会显示 `[WARN] 客户端 VS Code: 未检测到; 未接入本项目`。只要你在用的客户端两行都是 OK 就可以。
:::

## 导出诊断包

需要求助时，导出一份脱敏的诊断包：

```bash
gpilot doctor --bundle
gpilot doctor --bundle --out ./diag.json
```

```text
诊断包已导出（已脱敏，发送前可打开检查）：./gpilot-diagnostics-<时间>.json
```

诊断包是**可读的 JSON 文件**（不压缩），发送前请打开检查。它包含：

| 键 | 内容 |
| --- | --- |
| `gpilot`、`system` | 版本、运行方式、操作系统与运行时版本 |
| `env` | 与 GuthonPilot 相关的环境变量**名字**（不含值），如 `GPILOT_HOME`、`GPILOT_CRED_…` |
| `credentialFallbacks` | 用环境变量提供的凭据引用名（不含值） |
| `doctor` | 全部检查项与结果 |
| `clients`、`adapters` | 客户端探测结果、各客户端写入的文件及其状态 |
| `daemon`、`sandbox` | 守护进程与沙箱是否运行 |
| `pilotConfig`、`project` | 安装级与项目级配置（只有 credentialRef，没有密码） |
| `tasks` | 任务列表：编号、标题、状态、对象数 |
| `logs`、`sandboxLog` | 最近的日志 |

写出前会对已知秘密和全部字符串做脱敏。我们在导出的诊断包里搜索演示密码和知识库 Key，均无命中。

::: warning 仍请人工检查
诊断包会包含项目路径、子系统编码、平台地址、任务标题等信息。分享给他人之前，请通读一遍，删除你不想外发的内容。
:::

## 其他有用的命令

```bash
gpilot daemon status     # 守护进程运行中（pid 5248）/ 守护进程未运行
gpilot daemon stop       # 停止守护进程（下次使用时自动拉起）
gpilot sync status       # 本地修改、暂存、计划、未完成的推送、冲突（JSON）
gpilot sync recover      # 回读判定结果不确定的写入
gpilot --json doctor     # 机器可读输出
```

所有命令都支持 `--json`，输出形如 `{"ok":true,"data":…}`；出错时（包括参数写错、缺少必填参数这类命令行错误）同样输出 JSON 形式的错误。退出码 0 成功、非 0 失败。

需要更详细的日志时，调高 `pilot.json` 的日志级别后重启守护进程（环境变量 `GPILOT_LOG_LEVEL` 优先于它），日志写在运行目录的 `logs/` 下：

```bash
gpilot config log.level debug    # trace | debug | info | warn | error | silent
gpilot daemon stop
```

排查完改回 `info`。

还没解决？看 [故障排查](/qa/troubleshooting)，或按 [如何提交问题](/qa/report) 附上诊断包。
