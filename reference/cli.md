---
outline: [2, 3]
---

# CLI 命令参考

`gpilot` 是 GuthonPilot 的命令行入口：安装向导、项目与登录、自检、沙箱、守护进程、MCP 服务、同步确认、经验审阅、评测与更新都从这里进入。本页按命令组列出全部子命令、参数与选项，内容取自 `packages/cli/src/commands/*.ts`，并逐条对照过 `gpilot <命令> --help` 的输出。

::: tip 怎样得到 gpilot
按 [安装](/guide/install) 用安装程序或一行命令安装后，`gpilot` 就在 PATH 中（新开的终端窗口生效）。
:::

## 全局约定 {#conventions}

### 全局选项 {#global-options}

全局选项写在子命令**之前**，例如 `gpilot --json -w demo sync status`。

| 选项 | 说明 |
| --- | --- |
| `--json` | 输出机器可读的 JSON（一行，写到 stdout），格式见下文 |
| `-w, --workspace <name>` | 项目名或路径。省略时从当前目录向上查找 `.pilot/project.json`；找不到时报 `WORKSPACE_REQUIRED` 并列出候选项目 |
| `--no-daemon` | 在当前进程内运行引擎，不经守护进程（环境变量 `GPILOT_NO_DAEMON=1` 效果相同）。注意：平台会话只保存在守护进程内存中，进程内模式下每条命令都是新会话 |
| `-V, --version` | 打印 gpilot 版本 |
| `-h, --help` | 打印帮助；每个子命令都支持 `--help` |

### 输出与退出码 {#output}

- 默认输出给人读的中文文本；错误写到 stderr，形如 `错误码: 说明` 加一行缩进的建议。
- 加 `--json` 时只在 stdout 打一行 JSON：

```json
{ "ok": true, "data": { … } }
```

```json
{ "ok": false, "error": { "code": "WORKSPACE_REQUIRED", "message": "无法确定当前项目", "hint": "…", "data": { "candidates": ["demo"] } } }
```

- 命令行参数错误（未知命令、未知选项、缺少必填参数）在 `--json` 下同样是这种结构，错误码为 `INVALID_INPUT`，`data.commander` 给出具体类别：

```json
{ "ok": false, "error": { "code": "INVALID_INPUT", "message": "参数无效：missing required argument 'taskId'", "hint": "检查命令参数（gpilot <命令> --help 查看用法）", "data": { "commander": "commander.missingArgument" } } }
```

- `error.code` 取值见 [错误码](./errors)；`data` 只在有结构化明细时出现。所有输出（文本与 JSON）在写出前都经过脱敏；只有 `sync confirm` 打印的一次性令牌与 `sandbox seed-kb` 提示的沙箱公开 Key 按原样输出。

| 退出码 | 含义 |
| --- | --- |
| `0` | 成功 |
| `1` | 命令抛出错误（任何错误码），或命令本身判定未通过：`doctor` 有 `fail` 项、`validate` 有 error、`sync push` 结果不是 `ok`、`eval judge` 判定失败 |

不带 `--json` 时，参数错误同样以一行 `INVALID_INPUT: 参数无效：…` 输出到 stderr，退出码为 1。错误的 `data` 中的要点（如 `missing`、`candidates`）在文本模式下也会打印出来；终端里的提示是写给人的（如“用 -w 指定项目”），`--json` 的 `hint` 同样如此，MCP 工具返回的 `hint` 则是写给 Agent 的。

### 只能由人执行的命令 {#human-only}

下列命令产生或使用确认令牌、或者代表人做出决定，**只能由人在终端执行**。Claude Code 的 PreToolUse 钩子会拒绝 Agent 通过 Bash 调用它们，按子命令匹配、不论程序名（`gpilot`、`pnpm gpilot`、`node …/bin.ts`；匹配规则见 [权限级别与确认](./permissions#hook)）：

| 命令 | 原因 |
| --- | --- |
| `gpilot sync confirm <planId>` | 签发一次性确认令牌 |
| `gpilot sync push <planId>` | 用令牌写入平台 |
| `gpilot task done <taskId>` | 人确认验证结果后完成任务 |
| `gpilot learn approve <entryId>` | 批准经验卡 / 规则建议写入知识库 |
| `gpilot learn reject <entryId>` | 拒绝经验卡 / 规则建议 |

::: warning 只有 Claude Code 有这道钩子
钩子只写入 Claude Code 的 `.claude/settings.json`。Codex、CodeBuddy、VS Code 以及 Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code 中这条约束靠入口文件（AGENTS.md 等）里的指示与客户端自己对终端命令的确认，不是强制拦截。见 [已知限制](/qa/known-issues#hook-coverage)。
:::

## 命令总览 {#overview}

| 命令组 | 子命令 | 作用 |
| --- | --- | --- |
| [项目](#project) | `new`、`login`、`pull`、`projects` | 新建项目、登录平台、拉取对象、列出项目 |
| [拉取方式与范围](#source) | `scope`、`db probe`、`svn probe` | 查看或修改拉取范围、探查数据库表结构与 SVN 仓库结构 |
| [编辑器接口](#ide) | `ide snapshot / relations / export` | 对象清单与 API 目录、调用关系、导出文档 |
| [安装与配置](#setup) | `install`、`setup`、`config`、`uninstall`、`release verify` | 自安装、安装向导、pilot.json、卸载客户端配置、发布签名校验 |
| [自检](#doctor) | `doctor` | 逐项自检、导出诊断包 |
| [沙箱](#sandbox) | `sandbox up / down / reset / status / seed-kb / record / replay / calibrate` | 模拟开发平台、录制与校准 |
| [运行时](#runtime) | `mcp`、`daemon run / status / stop`、`hook` | MCP 服务、守护进程、客户端钩子 |
| [工作区](#workspace) | `validate`、`export` | 本地语法检查、平台报错缺口、导出代码地图 |
| [同步](#sync) | `sync status / plan / confirm / push / rollback / recover` | 计划、确认、推送、回退、恢复 |
| [本地修改](#changes) | `changes`、`changes diff / base / revert / resolve / upload / export / import`、`history` | 查看、比较、放弃本地修改，处理冲突，生成上传计划，操作记录 |
| [任务](#task) | `task list / done / rollback` | 查看任务、完成、回退 |
| [经验](#learn) | `learn review / approve / reject / suggest` | 审阅经验卡与规则建议 |
| [评测](#eval) | `eval run / judge / prepare / report` | 自动与人工评测 |
| [更新](#update) | `update` | 校验签名后替换自身 |

## 项目：new / login / pull / projects {#project}

### gpilot new {#new}

```bash
gpilot new <name> [--demo] [--source <kind>] [--url <baseUrl>] [--systems <codes>] [--env <environment>]
                  [--username <user>] [--password-env <VAR>]
                  [--db <address>] [--db-dialect <dialect>] [--db-user <user>] [--db-password-env <VAR>] [--db-profile <name|file>]
                  [--db-upload-user <user>] [--db-upload-password-env <VAR>]
                  [--svn-url <url>] [--svn-user <user>] [--svn-password-env <VAR>] [--svn-profile <name|file>] [--svn-write]
                  [--datasources <codes>] [--types <types>] [--include <patterns>] [--exclude <patterns>]
```

在项目目录（默认 `<安装目录>/projects`，可由 pilot.json 的 `projectsDir` 修改）下新建 `<name>/`（`src/`、`tasks/`、`.pilot/project.json` 等）。VS Code 扩展的“新建项目”表单调用的就是这个命令。三种拉取方式的说明见 [新建项目与拉取方式](/guide/pull-modes)。

**交互式问答**：在终端中只给项目名（没有 `--demo`、没有 `--url`，也没有 `--json`）时，按顺序逐项询问拉取方式、平台地址、账号或数据库 / SVN 信息（数据库方式另问上传用的平台账号，直接回车则只读）、子系统（“子系统编码（多个用逗号分隔；直接回车表示全部子系统）”）、数据源（数据库 / SVN 方式）、对象类型、名称模式、环境；已经用参数给出的项不再问。问题清单见 [新建项目与拉取方式](/guide/pull-modes#wizard)。

| 选项 | 说明 |
| --- | --- |
| `<name>` | 项目名，同时是目录名（字母、数字、下划线、连字符、汉字） |
| `--demo` | 演示项目：连接本机沙箱的 WMS 样例（账号 `dev01`，环境 `sandbox`），创建后自动登录并全量拉取。沙箱地址依次取 `--url`、正在运行的沙箱、`http://127.0.0.1:18080` |
| `--source <kind>` | 拉取方式：`api`（平台接口，默认）、`db`（平台主数据库；数据库只读，给了 `--db-upload-user` 时修改经平台接口上传，否则项目只读）、`svn`（SVN 仓库，默认只读），写入 `provider.kind` |
| `--url <baseUrl>` | 平台地址（非演示项目必填）。`db` / `svn` 方式下只用于显示与链接 |
| `--systems <codes>` | 子系统编码，逗号分隔，写入 `scope.systems`。可不给：不给表示全部子系统（`scope.systems` 为 `[]`） |
| `--env <environment>` | `dev`、`test` 或 `sandbox`，默认 `dev`。没有 `prod` |
| `--username <user>` | 平台账号（`api` 方式必填） |
| `--password-env <VAR>` | 从环境变量 `VAR` 读取平台密码并写入系统凭据库（不进 project.json） |
| `--db <address>` | `db` 方式必填：主数据库地址 `主机:端口/库名`，如 `192.168.2.107:3306/basicdata_jssg`；端口可省略；也接受 `mysql://…`、`postgresql://…` 前缀。格式不对时报“数据库地址格式不对：…” |
| `--db-dialect <dialect>` | `mysql` 或 `postgresql`，默认取地址前缀，再缺省为 `mysql` |
| `--db-user <user>` | `db` 方式必填：数据库账号（建议只读账号） |
| `--db-password-env <VAR>` | 从环境变量读取数据库密码，写入系统凭据库（引用名 `gpilot/<项目>/db/<账号>`） |
| `--db-upload-user <user>` | `db` 方式：上传修改用的**平台账号**，写入 `database.upload`（引用名 `gpilot/<项目>/<账号>`）。不给则项目只读。见 [上传修改到平台](/guide/pull-modes#db-upload) |
| `--db-upload-password-env <VAR>` | 从环境变量读取上面这个平台账号的密码，写入系统凭据库；不给则 `gpilot login` 时再问 |
| `--db-profile <name\|file>` | 数据库映射：内置名称（默认 `guthon-1.5`）或相对项目目录的 JSON 文件，写入 `provider.dbProfile`。见 [数据库方式拉取](/guide/pull-modes#db) |
| `--svn-url <url>` | `svn` 方式必填：仓库地址 |
| `--svn-user <user>` | SVN 账号（匿名访问可省略） |
| `--svn-password-env <VAR>` | 从环境变量读取 SVN 密码，写入系统凭据库（引用名 `gpilot/<项目>/svn/<账号>`） |
| `--svn-profile <name\|file>` | SVN 路径映射：内置名称或相对项目目录的 JSON 文件，缺省 `default`（写入 `svn.profile`） |
| `--svn-write` | 允许在确认后把修改提交回 SVN 仓库（写入 `svn.write: true`）。缺省只读 |
| `--datasources <codes>` | 拉取范围：共享数据源编码，逗号分隔，写入 `scope.sharedDatasources` |
| `--types <types>` | 拉取范围：对象类型，逗号分隔，如 `page,proc,svc`，写入 `scope.types` |
| `--include <patterns>` | 拉取范围：只拉取 ObjectId 或名称匹配这些模式的对象（`*` 通配），写入 `scope.include` |
| `--exclude <patterns>` | 拉取范围：不拉取匹配这些模式的对象（优先于 `--include`），写入 `scope.exclude` |

- 缺少必填项时报 `INVALID_INPUT`，`data.missing` 列出缺少的选项（如 `--url`、`--db-user`）。`--systems` 不是必填项。
- 演示项目的密码会尝试写入系统凭据库；凭据库不可用时提示改用环境变量 `GPILOT_CRED_GPILOT_<项目>_DEV01`（见 [配置文件](./config#credentials)）。
- 沙箱未运行时，演示项目照样创建，但跳过登录与拉取，并提示先 `gpilot sandbox up`。
- 真实项目创建后打印拉取方式（如“拉取方式：平台主数据库（源码从数据库读取，数据库本身不写；填了平台账号时，修改经平台接口上传）”）与下一步：`api` 方式先 `gpilot login` 再 `gpilot pull`；`db` / `svn` 方式直接 `gpilot pull`（数据库方式首次使用前先 `gpilot db probe` 检查映射；要上传修改时再 `gpilot login`）。

```bash
gpilot sandbox up
gpilot new demo --demo
```

```bash
export GP_PWD='…'   # 只在当前 shell 中
gpilot new wms --url http://dev.example.com:8080 --username zhangsan --systems SYS-WMS --env dev --password-env GP_PWD
```

```bash
export JSSG_DB_PWD='…'
gpilot new jssg --source db --url http://192.168.2.107:8080 --db 192.168.2.107:3306/basicdata_jssg \
  --db-user reader --db-password-env JSSG_DB_PWD --systems SYS-A --datasources DS-A --types page,svc,proc --env test
```

```bash
# 数据库方式 + 上传用的平台账号；不写 --systems 表示全部子系统
export JSSG_DB_PWD='…'; export JSSG_PLATFORM_PWD='…'
gpilot new jssg --source db --url http://192.168.2.107:8080 --db 192.168.2.107:3306/basicdata_jssg \
  --db-user reader --db-password-env JSSG_DB_PWD \
  --db-upload-user zhangsan --db-upload-password-env JSSG_PLATFORM_PWD --env test
```

### gpilot login {#login}

```bash
gpilot login [--captcha <code>]
```

登录平台。会话只保存在守护进程内存中（不落盘）。接口方式的项目拉取与上传前都要登录；数据库方式的项目只有配置了上传用的平台账号（`database.upload`）、并且要上传修改时才需要登录，拉取不需要。

- 密码先从凭据库取（环境变量 `GPILOT_CRED_<REF>` 优先，再系统凭据库）；取不到时交互输入。
- 没给 `--captcha` 时，先取验证码图片，保存到运行时目录下的 `captcha.<扩展名>`，再提示输入。
- 平台版本低于写入门槛（2.0.0 / 202611101305）时登录仍成功，但提示“只开放只读能力”。
- `--json` 返回 `{ username, expiresAt, version, writable }`（`version` 形如 `<主版本>@<构建号>`）。
- 数据库方式：配置了 `database.upload` 时，用其中的平台账号按上面同样的步骤登录（凭据库里没有密码就问密码，再显示验证码图片的文件路径并问验证码）；没有配置时不登录平台，只检查能否连上数据库（“已连接平台主数据库（账号 …，映射 …）。这个项目没有配置上传用的平台账号，只读，不需要登录平台”）。SVN 方式直接提示不需要登录。

```bash
cd ~/GuthonPilot/projects/wms
gpilot login
```

### gpilot pull {#pull}

```bash
gpilot pull [--full]
```

按项目的拉取方式（接口、主数据库或 SVN）拉取范围内的对象到 `src/`。范围由 `scope` 决定：子系统（留空为全部）、数据源，以及对象类型与名称模式（见 [gpilot scope](#scope)）。接口方式需要先登录（否则 `NOT_LOGGED_IN`）；数据库 / SVN 方式拉取不需要登录，映射未校准时报 `UNSUPPORTED`（`data.reason: PROFILE_UNCALIBRATED`）。

| 选项 | 说明 |
| --- | --- |
| `--full` | 全量拉取。不加时为增量：按 `versionMac` 跳过未变的对象 |

- 平台有变化、本地未改：直接更新文件与基线。
- 两边都改：三方合并；合并不了的记为冲突，本地文件保留不动，平台内容存到 `.pilot/staging/conflicts/`，基线不前移。见 [冲突处理](/qa/troubleshooting#conflicts)。
- 输出 `新增 / 更新 / 未变 / 冲突` 计数；`--json` 返回 `{ mode, added, updated, unchanged, conflicts, removedRemotely, pulledAt }`。
- 范围外已经在本地的文件保留不动、不再更新，也不计入 `removedRemotely`。

### gpilot projects {#projects}

```bash
gpilot projects
```

列出项目目录与其中的全部项目：每行为项目名、拉取方式、子系统。`--json` 返回 `{ home, projectsDir, items: [{ name, root, source, url, environment, permission, scope }] }`；某个项目的配置无法加载时，该项为 `{ name, root, error }`。VS Code 扩展的项目列表就来自这个命令。输出示例：

```text
$ gpilot projects
项目目录：~/GuthonPilot/projects
demo  平台接口（推荐，平台 2.0 及以上；可推送回平台）  SYS-WMS
```

## 拉取方式与范围：scope / db probe / svn probe {#source}

### gpilot scope {#scope}

```bash
gpilot scope [--systems <codes>] [--datasources <codes>] [--types <types>] [--include <patterns>] [--exclude <patterns>]
```

查看或修改当前项目的拉取范围。不带选项时只显示；带选项时写入 `project.json` 的 `scope`，下次 `gpilot pull` 生效（范围外已有的本地文件保留，不再更新）。VS Code 扩展的“拉取范围”表单调用的就是这个命令。

| 选项 | 说明 |
| --- | --- |
| `--systems <codes>` | 子系统编码，逗号分隔；`all` 或空字符串（`--systems ""`）表示全部子系统 |
| `--datasources <codes>` | 共享数据源编码；传空字符串清除 |
| `--types <types>` | 对象类型：`page`、`svc`、`proc`、`table`、`view`、`script`、`menu`、`param`、`billtype`、`combo`，逗号分隔；`all` 或空字符串表示全部 |
| `--include <patterns>` | 只拉取 ObjectId 或名称匹配这些模式的对象（`*` 通配，不区分大小写）；传 `""` 清除 |
| `--exclude <patterns>` | 不拉取匹配这些模式的对象（优先于 include）；传 `""` 清除 |

输出示例：

```text
$ gpilot scope --types page,proc --include "*入库*"
拉取方式：平台接口（推荐，平台 2.0 及以上；可推送回平台）
子系统：SYS-WMS
数据源：-
对象类型：页面、过程函数
只拉取匹配：*入库*
不拉取匹配：-
已保存，下次 gpilot pull 按新范围拉取（范围外的已有文件保留在本地，不再更新）
```

子系统为空（全部）时这一行显示“子系统：全部”：

```text
$ gpilot scope --systems all
拉取方式：平台接口（推荐，平台 2.0 及以上；可推送回平台）
子系统：全部
…
```

`--json` 返回 `{ source, scope, saved }`。

### gpilot db probe {#db-probe}

```bash
gpilot db probe [--samples] [--out <dir>]
```

只读探查项目 `database` 段所配数据库的表结构，生成编写数据库映射所需的报告（不含业务数据）：`db-probe.md`（可读）与 `db-probe.json`。列出每张表 / 视图的列名、类型、注释，疑似存放源码的表标 ★ 并排在前面。VS Code 扩展中“检查数据库映射”按钮调用的就是这个命令。

| 选项 | 说明 |
| --- | --- |
| `--samples` | 对疑似存放源码的表额外取前 3 行的短列（截断到 40 字符；跳过名字像密码、密钥的列）。**会包含少量真实数据**，发给别人前请检查 |
| `--out <dir>` | 报告写到这个目录，默认项目目录 |

项目没有 `database` 段时报 `UNSUPPORTED`（`data.reason: NO_DATABASE`）。`--json` 返回 `{ file, tables, candidates }`。用法见 [数据库方式拉取](/guide/pull-modes#db)。

### gpilot db query {#db-query}

```bash
gpilot db query "<SELECT …>" [--out <文件.csv>]
```

只读查询项目 `database` 段所配的数据库：只接受单条 SELECT（规则同 [只读数据库核对](/guide/database)），行数受 `database.maxRows` 限制。终端里显示前 20 行；`--out` 把全部结果存成 CSV（带 UTF-8 BOM，Excel 可直接打开）。项目没有配置数据库时报 `UNSUPPORTED`（`data.reason: NO_DATABASE`）。

### gpilot svn probe {#svn-probe}

```bash
gpilot svn probe [--out <dir>]
```

用 `svn list -R` 列出 SVN 仓库的文件清单（不检出），按目录汇总文件数、扩展名与示例文件名，写入 `svn-probe.md`，用于编写路径映射。只用于 `svn` 方式的项目（否则 `UNSUPPORTED`，`data.reason: NOT_SVN`）；需要系统中有 `svn` 命令。`--out <dir>` 指定输出目录，默认项目目录。`--json` 返回 `{ file, files, dirs }`。用法见 [SVN 方式拉取](/guide/pull-modes#svn)。

## 编辑器接口：ide {#ide}

给编辑器扩展用的只读命令：只读本地索引与内置的平台 API 目录，不访问平台，不需要登录。VS Code 扩展的源码树、补全、跳转、调用方、导出都通过它们取数据。

```bash
gpilot ide snapshot [--no-apis]
gpilot ide relations <ObjectId>
gpilot ide export <kind> [--out <file>]
```

| 命令 | 说明 |
| --- | --- |
| `ide snapshot` | 项目的对象清单（标识、类型、名称、归属、文件路径、别名、函数名）与平台 API 目录（全名、写法、说明）。`--no-apis` 不带 API 目录。配合 `--json` 使用 |
| `ide relations <ObjectId>` | 一个对象被谁使用（`usedBy`）、使用了谁（`uses`），带文件路径与行号。对象不存在时报 `NOT_FOUND` |
| `ide export <kind>` | 导出文档到 `<项目>/exports/<kind>.md`（`--out` 可改）。`kind`：`index`（源码索引：每个对象及其调用关系）、`ai-context`（索引加源码片段）、`tables`、`views`、`billtypes`、`scripts` |

## 安装与配置：install / setup / config / uninstall / release {#setup}

### gpilot install {#install}

```bash
gpilot install [--dir <dir>] [--projects-dir <dir>] [--no-path] [--no-setup] [--no-extensions] [--pause] [-- <setup 的参数…>]
```

单文件程序的自安装：把自己复制到安装目录、把安装目录加入用户 PATH、启动 `gpilot setup`，最后询问是否安装 VS Code / Claude 桌面版扩展。Windows 上双击 `GuthonPilot-Setup.exe`（文件名含 setup、没有参数）就是执行 `install --pause`：此时先问“安装到哪个目录？”“项目放在哪个目录？”（回车接受默认值）。

| 选项 | 说明 |
| --- | --- |
| `--dir <dir>` | 安装目录，默认 `GPILOT_INSTALL_DIR`，再缺省为 `~/GuthonPilot`（Windows `%USERPROFILE%\GuthonPilot`） |
| `--no-path` | 不修改 PATH。默认：Windows 写用户环境变量 `Path`；macOS 写 `~/.zprofile`（已有 `~/.bash_profile` 时也写）；Linux 写 `~/.profile` 与已有的 `~/.bashrc`、`~/.zshrc`（受管区块 `# >>> GuthonPilot >>>`，再次安装时整块替换） |
| `--projects-dir <dir>` | 项目目录，默认 `<安装目录>/projects`；与默认值不同时写入安装目录下 pilot.json 的 `projectsDir` |
| `--no-setup` | 装完不启动配置向导 |
| `--no-extensions` | 不询问、不安装 VS Code / Claude 桌面版扩展 |
| `--pause` | 结束前等待回车（双击打开的窗口不会一闪而过） |
| `-- <参数…>` | 原样传给 `gpilot setup`，如 `gpilot install -- --yes --demo` |

- 程序已在安装位置时不复制，只补 PATH 与运行向导；覆盖安装前会先停掉旧版本的守护进程。目标文件正被使用时报 `PERMISSION_DENIED`（`data.reason: TARGET_BUSY`），关闭使用 GuthonPilot 的客户端后重试。
- 不校验签名（程序已经在运行，自我校验没有意义）；需要校验时用一行安装命令，或按 [安装包的校验](/guide/install#verify) 核对 SHA-256。
- 扩展：只在双击模式（`--pause` 且在终端中）下询问，且只在检测到 VS Code（`code` 命令或默认安装位置）/ Claude 桌面版时才问。从发布目录（`GPILOT_RELEASE_URL`，默认 GitHub Releases）下载 `GuthonPilot.vsix` / `GuthonPilot.mcpb`，按签名清单校验后安装：VS Code 用 `code --install-extension`；`.mcpb` 复制到安装目录后用系统默认程序打开，由 Claude 弹出安装对话框。失败只提示手动安装，不影响已完成的安装。
- 从源码运行时报 `UNSUPPORTED`（`data.reason: NOT_SINGLE_FILE`）。
- `--json` 返回 `{ target, copied, dir, projectsDir, path, daemonStopped }`。

### gpilot setup {#setup-cmd}

```bash
gpilot setup [--yes] [--detect] [--clients <ids>] [--demo] [--project <name>]
             [--kb-url <url>] [--kb-key-env <VAR>] [--skip-kb]
             [--url <baseUrl>] [--username <user>] [--password-env <VAR>] [--systems <codes>] [--env <environment>]
```

安装向导：知识库地址与 Key（可跳过）→ 接入哪些客户端（自动探测并预选）→ 第一个项目（演示或真实平台；真实平台时按 [gpilot new 的问答](#new) 询问拉取方式、地址与范围）→ 把 MCP、入口文件、斜杠命令、技能写进客户端配置。

| 选项 | 说明 |
| --- | --- |
| `--yes` | 非交互：接受探测到的默认值。不在终端中运行或带 `--json` 时也按非交互处理 |
| `--detect` | 只探测本机已安装的客户端并打印配置路径，不做任何修改 |
| `--clients <ids>` | 接入的客户端，逗号分隔：`claude-code`、`claude-desktop`、`codex`、`codebuddy`、`vscode`、`trae`、`lingma`、`qoder`、`comate`、`qwen`（后五个是 Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code，见 [国内的编程 Agent](/guide/clients#china)）。不给时预选探测到的客户端 |
| `--demo` | 第一个项目用沙箱演示项目；沙箱未运行时自动在 18080 端口启动 |
| `--project <name>` | 项目名，默认 `demo`。该项目已存在时沿用。写入哪个项目按顺序确定：全局 `-w / --workspace` → 当前目录所在的项目 → `--project` |
| `--kb-url <url>` | 知识库地址，写入 pilot.json 的 `kb.url` |
| `--kb-key-env <VAR>` | 从环境变量读取知识库 Key，写入系统凭据库（引用名 `gpilot/kb`） |
| `--skip-kb` | 跳过知识库，使用内置规则包 |
| `--url <baseUrl>` | 真实平台地址（与 `--demo` 二选一） |
| `--username <user>` | 平台账号 |
| `--password-env <VAR>` | 从环境变量读取平台密码 |
| `--systems <codes>` | 子系统编码，逗号分隔；不给表示全部子系统 |
| `--env <environment>` | `dev` 或 `test`（向导不接受 `sandbox`） |

完成后为每个客户端打印“用 <客户端> 打开 projects/<项目>，输入 /guthon-dev <你的需求> 开始”（Claude 桌面版聊天端改为提示重新打开 Claude、从“+”中选择 guthon 的提示词）。各客户端写入的文件见 [目录与文件](./files#client-files)。

```bash
gpilot setup --yes --clients claude-code,codex --demo
```

```bash
gpilot setup --detect
```

### gpilot config {#config}

```bash
gpilot config [key] [value]
```

查看或修改安装级配置 `pilot.json`。

| 用法 | 行为 |
| --- | --- |
| `gpilot config` | 打印整个 pilot.json（含默认值） |
| `gpilot config <key>` | 打印某个字段，`key` 用点号路径，如 `kb.url` |
| `gpilot config <key> <value>` | 设置字段（值一律按字符串写入），写入前按 schema 校验 |

```bash
gpilot config kb.url https://kb.example.com
gpilot config projectsDir D:/GuthonProjects   # 修改项目目录（已有项目不会移动）
```

::: warning
`gpilot config` 不能保存密钥：写 `kb.key`、`password` 之类的字段会被拒绝（`CONFIG_INVALID`）。知识库 Key 用 `gpilot setup --kb-url … --kb-key-env <VAR>` 写入系统凭据库。
:::

### gpilot uninstall {#uninstall}

```bash
gpilot uninstall [--client <id>]
```

移除 GuthonPilot 写入当前项目（以及 Codex、通义灵码的用户级配置）的配置项与受管区块，按 `.pilot/adapters.json` 的安装清单逐字节还原，保留用户自己的内容。`--client` 只卸载一个客户端（`claude-code`、`claude-desktop`、`codex`、`codebuddy`、`vscode`、`trae`、`lingma`、`qoder`、`comate`、`qwen`）。不删除项目、`src/` 或 `.pilot/`。

- Codex 的用户级 `~/.codex/config.toml` 为所有项目共用：本项目从未写过它，或同一安装下、同一用户主目录的其他项目仍在使用时不动它；最后一个使用它的项目卸载时才移除。
- 输出的“已移除：…”只列出实际改动的文件。

### gpilot release verify {#release}

```bash
gpilot release verify --manifest <file> [--file <artifact...>] [--pubkey <pem>]
```

校验发布清单的 Ed25519 签名，并可逐个核对产物的 sha256 与大小。安装脚本在没有可用 openssl 时、以及 `gpilot update` 内部都使用它。

| 选项 | 说明 |
| --- | --- |
| `--manifest <file>` | 必填，`manifest.json` |
| `--file <artifact...>` | 要核对的产物文件，可多个 |
| `--pubkey <pem>` | 用指定公钥代替内置公钥（密钥保管人测试用） |

失败时为 `INVALID_INPUT`，`data.reason` 为 `MANIFEST_INVALID`、`SIGNATURE_INVALID`、`FILE_NOT_LISTED` 或 `SHA256_MISMATCH`。受信公钥仍是测试公钥时输出会额外提示。

## 自检：doctor {#doctor}

```bash
gpilot doctor [--bundle] [--out <file>] [--mcp-timeout <ms>]
```

逐项自检，每项给出 `OK` / `WARN` / `FAIL` 与修复建议；有任一 `FAIL` 时退出码为 1。doctor 不会拉起守护进程（守护进程状态如实报告）；守护进程在运行时向它查询会话状态。

| 选项 | 说明 |
| --- | --- |
| `--bundle` | 另外导出脱敏诊断包（一个可直接打开检查的 JSON 文件） |
| `--out <file>` | 诊断包路径，默认 `./gpilot-diagnostics-<时间>.json`；给了 `--out` 即导出 |
| `--mcp-timeout <ms>` | 每个客户端 MCP 握手的超时，默认 `20000` |

检查项（`--json` 中的 `checks[].id`）：

| id | 检查内容 | 不通过时 |
| --- | --- | --- |
| `engine` | gpilot 版本、运行时、平台、可执行文件路径 | — |
| `assets` | 内置资源（API 目录、模板、命令、规则）是否齐全 | fail：重新安装，或设 `GPILOT_ASSETS` |
| `gss` | GSS 语法分析器（WASM）能否加载 | fail |
| `daemon` | 守护进程是否运行 | warn：任一命令会按需拉起 |
| `workspace` | 能否确定当前项目、环境与权限 | 找不到项目为 warn，配置无效为 fail |
| `index` | 索引对象数；索引文件缺失时自动重建 | warn（已重建） |
| `baseline` | 基线完整性（每个 `.json` 有对应 `.content` 与 `.file`） | fail：`gpilot pull --full` |
| `login` | 平台会话；沙箱项目会用固定验证码真的试一次登录 | warn / fail：`gpilot login` 或启动沙箱 |
| `credentials` | 系统凭据库能否保存：写入、读回并删除一个探测值 | warn：改用 `GPILOT_CRED_*` 环境变量 |
| `kb` | 知识库是否配置、是否可达、规则数 | 未配置 warn，不可达 fail |
| `client:<id>` | 每个客户端：是否安装、是否已接入本项目、配置是否最新、MCP 配置里的 gpilot 绝对路径是否仍存在 | warn / fail：`gpilot setup` |
| `mcp:<id>` | 按客户端配置真的启动 MCP 服务并握手，统计工具数 | fail：在项目目录执行 `gpilot mcp` 看报错 |

```bash
gpilot doctor
gpilot --json doctor > doctor.json
gpilot doctor --bundle
```

诊断包的内容与发送前注意事项见 [如何提交问题](/qa/report#bundle)。

## 沙箱：sandbox {#sandbox}

模拟开发平台（默认 WMS 种子，含 5 个埋入缺陷）。沙箱进程的 pid、地址写在运行时目录的 `sandbox.json`，日志在 `sandbox.log`，数据在 `sandbox.db`。

### gpilot sandbox up {#sandbox-up}

```bash
gpilot sandbox up [--port <port>] [--seed <seed>] [--foreground]
```

| 选项 | 说明 |
| --- | --- |
| `--port <port>` | 端口，默认 `18080`；`0` 表示随机空闲端口 |
| `--seed <seed>` | `wms`（默认）或 `empty` |
| `--foreground` | 前台运行（`pnpm sandbox` 即此模式），Ctrl-C 结束 |

已经在运行时直接返回现有实例的地址。

### gpilot sandbox down / status / reset {#sandbox-down}

```bash
gpilot sandbox down
gpilot sandbox status
gpilot sandbox reset [--seed <seed>]
```

`down` 停止后台沙箱；`status` 打印是否在运行及地址；`reset` 把沙箱数据重置为种子（`wms` 默认，或 `empty`）。

### gpilot sandbox seed-kb {#sandbox-seed-kb}

```bash
gpilot sandbox seed-kb
```

把 pilot.json 的知识库指向沙箱内置的知识库模拟（`<沙箱地址>/kb`），Key 写入凭据库 `gpilot/kb`；凭据库不可用时打印要设置的环境变量及其值（沙箱的公开 Key `sandbox-kb-key`，不脱敏）。沙箱未运行时报 `NOT_FOUND`。

### gpilot sandbox record {#sandbox-record}

```bash
gpilot sandbox record --target <url> [--port <port>] [--out <file>] [--keep-content] [--allow-host <host...>]
```

录制模式：在本机起一个代理，把请求转发到真实平台，并把**脱敏后**的请求 / 应答写成 JSONL（用于 M3 校准，见 [真实环境录制与校准](/guide/real-environment)）。Ctrl-C 结束；结束时自动审计，发现疑似泄漏则报错并以非 0 退出。

| 选项 | 说明 |
| --- | --- |
| `--target <url>` | 必填，真实平台的项目地址 |
| `--port <port>` | 代理端口，默认 `18090` |
| `--out <file>` | 录制文件，默认 `gpilot-recording-<时间>.jsonl` |
| `--keep-content` | 保留脚本正文（仍按模式脱敏）。可能含业务信息，不要外发 |
| `--allow-host <host...>` | 允许代理转发到的云端登录主机 |

### gpilot sandbox replay {#sandbox-replay}

```bash
gpilot sandbox replay --recording <file> [--port <port>]
```

用录制文件回放平台应答（前台运行，Ctrl-C 结束并打印匹配统计）。`--recording` 必填；端口默认 `18091`。

### gpilot sandbox calibrate {#sandbox-calibrate}

```bash
gpilot sandbox calibrate --recording <file> [--out <file>] [--reference <file>]
```

把录制与 provider-api 契约及沙箱比较，生成校准报告（Markdown，旁边另写一份同名 `.json`）。

| 选项 | 说明 |
| --- | --- |
| `--recording <file>` | 必填，真实平台的录制 |
| `--out <file>` | 报告路径，默认 `<录制名>.calibration.md` |
| `--reference <file>` | 参照录制；默认在进程内录一轮沙箱会话作参照 |

## 运行时：mcp / daemon / hook {#runtime}

### gpilot mcp {#mcp}

```bash
gpilot mcp [--http] [--port <port>]
```

启动 MCP 服务（服务名 `guthon`）。客户端配置里写的就是这条命令（绝对路径）。

| 选项 | 说明 |
| --- | --- |
| （无） | stdio 模式，由客户端启动 |
| `--http` | 本机 Streamable HTTP，只绑定 `127.0.0.1`，路径 `/mcp`。启动时打印地址与一次性 Token（只显示一次），请求须带 `Authorization: Bearer <Token>` |
| `--port <port>` | HTTP 端口，默认随机 |

工作区按启动时的当前目录确定；带全局选项 `-w <项目>` 时固定为该项目（Claude 桌面版聊天端的配置就是这样写的）。初始化时把开发规则作为 MCP instructions 下发给客户端。权限级别读项目的 `permission`，读不到时按 `local-dev`。工具清单见 [MCP 工具](./mcp-tools)。

### gpilot daemon {#daemon}

```bash
gpilot daemon run [--idle-ms <ms>]
gpilot daemon status
gpilot daemon stop
```

守护进程持有平台会话、索引与文件监听，同一工作区的写操作在这里串行。每台机器（每个系统用户、每个运行时目录）一个实例，任一入口按需拉起。

| 子命令 | 说明 |
| --- | --- |
| `run` | 前台运行守护进程（通常不需要手动执行；排查启动问题时用）。`--idle-ms` 覆盖空闲退出时间，默认 30 分钟无连接即退出 |
| `status` | 打印是否在运行及 pid |
| `stop` | 停止守护进程。**会话随之丢失**，之后需要重新 `gpilot login` |

### gpilot hook {#hook}

```bash
gpilot hook pre-tool-use
```

隐藏命令，`--help` 中不列出。由 Claude Code 的 PreToolUse 钩子调用：从 stdin 读钩子 JSON，输出判定（拒绝 / 询问，或空对象表示无异议）。判定规则见 [权限级别与确认](./permissions#hook)。

## 工作区：validate / export {#workspace}

### gpilot validate {#validate}

```bash
gpilot validate [--gaps]
```

| 用法 | 行为 |
| --- | --- |
| `gpilot validate` | 对工作区中**全部对象**运行完整的本地校验管线（与 `guthon_validate` 相同），逐条打印诊断，最后一行汇总“共检查 N 个对象：X 个 error，Y 个 warning”；有 error 时退出码 1 |
| `gpilot validate --gaps` | 列出“平台报出而本地校验未报出”的错误缺口（由推送结果记录），可用 `gpilot learn suggest <gapId>` 生成规则建议 |

- `--json` 返回 `{ checked, diagnostics, summary }`，`checked` 为检查的对象数，`summary` 为 `{ error, warning, info }`。
- 它不属于任何任务，不写 `validate.json`；任务门槛以 `guthon_validate`（带 `taskId`）与 plan 的校验结果为准。诊断码见 [诊断码](./diagnostics)。

### gpilot export {#export}

```bash
gpilot export [--out <file>]
```

导出代码地图（全部对象、主键与出向关系）为 JSON，默认 `codemap.json`（相对当前目录）。

## 同步：sync {#sync}

写平台只有一条路：stage → validate → plan → 人确认 → push → 回读。CLI 中没有 stage 命令，暂存由 Agent 用 `guthon_stage` 完成；人在终端负责 **确认与推送**。完整流程见 [同步、确认与推送](/guide/sync)。

### gpilot sync status {#sync-status}

```bash
gpilot sync status [--task <taskId>]
```

打印同步状态 JSON：是否登录、是否可写、上次拉取时间、本地改动、各任务的暂存、计划（是否过期 / 已确认 / 需 DDL 令牌）、未完成的推送、拉取冲突。

### gpilot sync plan {#sync-plan}

```bash
gpilot sync plan <taskId>
```

为任务的暂存生成变更计划：重新取平台版本（基线过期报 `BASELINE_STALE`）、执行本地校验、列出步骤与高风险项。计划自生成起 **15 分钟**有效。校验有 error（或有 warning 且未放行）时计划被阻断。需要已登录。

### gpilot sync confirm {#sync-confirm}

```bash
gpilot sync confirm <planId>
```

**只能由人执行。** 签发一次性确认令牌（计划含 DDL 时另给 DDL 令牌），在计划过期前有效、只能用一次；再次签发会让旧令牌作废。计划文件里只保存令牌的加盐哈希。一般不需要单独执行，`sync push` 会自动签发。

令牌按原样打印（经守护进程或加 `--no-daemon` 都一样），形如：

```text
确认令牌（2026-11-27T20:30:39.669Z 前有效，只能使用一次）：
  confirm: gpc_…
```

### gpilot sync push {#sync-push}

```bash
gpilot sync push <planId> [--yes] [--ddl] [--token <confirmToken>] [--ddl-token <ddlToken>]
```

**只能由人执行。** 按计划写入平台，写入后回读核对，生成回执。

| 选项 | 说明 |
| --- | --- |
| （无） | 在终端里询问“确认把计划写入平台？”，确认后自动签发令牌并推送。非终端环境不会询问，直接报 `CONFIRM_REQUIRED` |
| `--yes` | 不询问，直接确认 |
| `--ddl` | 同时执行表结构变更（DDL）步骤；未加 `--yes` 时会再单独询问一次 |
| `--token <confirmToken>` | 使用 `sync confirm` 签发的令牌，不再询问 |
| `--ddl-token <ddlToken>` | 与 `--token` 一起使用的 DDL 令牌 |

- 没有 DDL 授权时，DDL 步骤列为“未执行”，表保持暂存；之后需**重新 `sync plan`** 再带 `--ddl` 推送（同一计划不能推送两次）。
- 推送遇到 failed / unknown 即停止，其后步骤不执行；结果不是 `ok` 时退出码为 1。
- 写请求从不自动重试；结果不确定时用 `gpilot sync recover`。

```bash
gpilot sync plan T20261127-01
gpilot sync push P20261127193154-a8b1ebbb
```

### gpilot sync rollback {#sync-rollback}

```bash
gpilot sync rollback <planId> --task <taskId>
```

回退某次推送：把回执中各对象推送前的内容写回工作副本，加入任务 `--task`（必填）的 objects.yaml 并暂存。**不直接写平台**，之后仍需 `sync plan` 与人确认推送。DDL 与新建的对象不自动回退，列为“需人工处理”；有未暂存本地修改的对象拒绝回退。

### gpilot sync recover {#sync-recover}

```bash
gpilot sync recover [--task <taskId>]
```

列出未完成的推送与结果不确定（UNKNOWN）的写入，通过回读判定每一项是否已生效。不会重发任何写请求。

## 本地修改：changes / history {#changes}

人在终端或编辑器里直接处理本地修改。上传仍走固定流程：`changes upload` 只做到“计划”，写入平台要用 [`gpilot sync push`](#sync-push) 确认。

```bash
gpilot changes
gpilot changes diff <ObjectId>
gpilot changes base <ObjectId>
gpilot changes revert <ObjectId…> [--yes]
gpilot changes resolve <ObjectId> --keep <local|remote>
gpilot changes upload <ObjectId…> [--title <标题>] [--task <taskId>]
gpilot changes export [ObjectId…] --out <文件>
gpilot changes import <文件> [--apply]
gpilot history [--limit <n>]
```

| 命令 | 说明 |
| --- | --- |
| `changes` | 列出本地修改（`M` 已修改、`D` 已删除本地文件）、拉取冲突（`!`）与未完成的推送（`?`），以及上次拉取时间 |
| `changes diff` | 一个对象相对上次拉取内容的差异 |
| `changes base` | 输出上次拉取时的内容（编辑器做左右对比用） |
| `changes revert` | 把工作副本还原成上次拉取的内容。非交互或 `--json` 时必须加 `--yes`，否则报 `CONFIRM_REQUIRED` |
| `changes resolve` | 处理拉取冲突。`--keep local`：保留本地内容，基线前移到平台的新版本；`--keep remote`：用平台内容覆盖本地。没有该对象的冲突时报 `NOT_FOUND` |
| `changes upload` | 为选中的修改新建一个任务（或用 `--task` 加入已有任务）、登记到 `objects.yaml`、暂存、校验并生成计划。校验有 error 时不生成计划，退出码 1。对象没有本地修改时报 `INVALID_INPUT`；需要已登录（数据库方式的项目要先配置上传用的平台账号并 `gpilot login`，且只能上传已有的页面、服务组件和过程函数） |
| `changes export` | 把本地修改（全部，或指定的对象）连同它们所基于的平台版本导出成一个修改包（JSON，最多 200 个对象）。包里只有源码文本与版本号，没有密码等凭据。没有本地修改时报 `INVALID_INPUT` |
| `changes import` | 预览修改包里每个对象会怎样：可导入、已相同、本地没有、版本不同（包基于的平台版本与本地不同）、本地已改。加 `--apply` 才把“可导入”的对象写入本地文件；其余一律不动。**只写本地文件，不写平台** |
| `history` | 最近写入平台的记录（取自审计日志，最近的在前，默认 50 条）与上次拉取时间 |

## 编辑器与日常工具 {#tools}

这些命令主要给 VS Code 扩展调用，也可以在终端里直接用。除 `pull --ids` 外都只读本地数据或只读数据库。

```bash
gpilot pull --ids <ObjectId…>            # 只从平台刷新这几个对象
gpilot ide search <文字> [--types page,proc] [--limit 100]   # 在已拉取的源码里全文搜索
gpilot ide page <页面标识>                # 页面的结构大纲（行、组件、字段、按钮、脚本）
gpilot ide page-set <页面标识> --edits '[{"path":[…],"value":…}]'   # 改页面节点的属性（只改本地）
gpilot ide page-diff <页面标识>           # 页面相对上次拉取的改动，按节点列出
gpilot ide product <ObjectId>            # 查看产品层（被继承的）源码
gpilot ide reindex                       # 重建本地索引
gpilot history                           # 写入记录与拉取记录（JSON 输出里的 pulls）
gpilot db tables                         # 数据库里的表与视图
gpilot db describe <表名>                # 一张表的列、类型与注释
gpilot db history                        # 最近执行过的只读查询
gpilot svn log <ObjectId>                # SVN 方式：对象对应文件的提交历史
gpilot upload [on|off]                   # 查看或切换这个项目的上传开关
```

拉取过程中，`gpilot pull`（以及 `gpilot new` 的首次拉取）会把进度写到**标准错误**，标准输出仍然只有最终结果，所以 `--json` 的输出不受影响：

```text
[09:20:31] 开始拉取源码…
[09:20:31] 正在读取：页面…
[09:21:09] 页面：读到 4083 条
[09:21:12] 正在读取：过程函数…
[09:21:15] 过程函数：读到 860 条
…
[09:21:30] ━━ 系统 1/12  仓储管理（SYS-WMS）：共 520 条 ━━
[09:21:30] 页面 1/520  SYS-WMS  物料档案（PG-WMS-SKU-LIST）  新增
[09:21:30] 服务组件 2/520  SYS-WMS  取单据号（PG-WMS-SVC-BILL-NO）  新增
[09:21:31] 页面  SYS-WMS  PG-BROKEN  跳过：页面内容无法转换
[09:21:40] 过程函数 480/520  DS-WMS  入库过账（PR-WMS-STOCK.stockIn）  新增
…
[09:22:05] ━━ 系统 2/12  运输管理（SYS-TMS）：共 310 条 ━━
…
[09:24:40] 拉取结束：新增 4080，更新 0，未变 0，冲突 0
```

数据库方式分两步：先把每一类对象各用一条查询读回来（查询次数最少，最快），再**一个系统一个系统地处理**——一个系统的页面、服务组件、过程函数、脚本、表等全部写完，才开始下一个系统。过程函数、表、视图属于数据源，跟着使用该数据源的系统一起处理；没有系统使用或多个系统共用的数据源排在最后。

每个阶段、每个对象一行：对象类型、第几个 / 这一类读到多少条、所属系统或数据源、名称、编码、结果（新增、更新、未变、冲突、跳过）。增量拉取时版本没变的对象不逐个列出。同样的内容以 JSON 行的形式写在项目的 `.pilot/pull-log.jsonl` 里，汇总在 `.pilot/pull-progress.json`。

| 命令 | 说明 |
| --- | --- |
| `ide page-set` | 只能改已有的简单属性；`pageId`、`guid`、`id`、`fieldId` 等身份属性与脚本引用不能改。值的类型跟随原值 |
| `upload off` | 写入 `project.json` 的 `uploadEnabled: false`。之后生成上传计划与推送都返回 `PERMISSION_DENIED`（`data.reason: UPLOAD_DISABLED`）；`upload on` 恢复 |
| `db history` | 只记语句（先脱敏）、行数与耗时，不记查询结果 |

## 任务：task {#task}

CLI 只提供查看、完成与回退；新建任务与推进状态由 Agent 用 `guthon_task` 完成。

```bash
gpilot task list
gpilot task done <taskId>
gpilot task rollback <taskId> --reason <reason>
```

| 子命令 | 说明 |
| --- | --- |
| `list` | 列出全部任务：编号、状态、标题 |
| `done <taskId>` | **只能由人执行。** 确认验证结果后把任务置为 `done`。状态只能逐级前进，任务须已是 `verified`，否则 `GATE_NOT_MET` |
| `rollback <taskId>` | 把任务回退到 `implementing`，`--reason` 必填。只有 `validated`、`synced`、`verified`、`done` 可以回退 |

## 经验：learn {#learn}

经验卡与规则建议由 Agent 用 `guthon_learn` 提交，先存本地 `.pilot/learn/entries/` 待审阅，只有人能批准写入知识库。

```bash
gpilot learn review [--status <status>] [--kind <kind>]
gpilot learn approve <entryId> [--reviewer <name>]
gpilot learn reject <entryId> --reason <reason> [--reviewer <name>]
gpilot learn suggest <gapId>
```

| 子命令 | 说明 |
| --- | --- |
| `review` | 列出条目。`--status`：`pending`（默认）、`approved`、`rejected`、`submitted`；`--kind`：`card` 或 `rule` |
| `approve <entryId>` | **只能由人执行。** 批准并以草稿写入知识库：经验卡写入项目的 `kbProjects[0]`（未配置时用 pilot.json 的 `kb.projectName`），规则建议写入 `kb.projectName`。需要已配置知识库，否则 `KB_NOT_CONFIGURED`；知识库中对应文档被他人改过时 `VERSION_CONFLICT`，条目保持 pending |
| `reject <entryId>` | **只能由人执行。** 拒绝，`--reason` 必填 |
| `suggest <gapId>` | 根据 `gpilot validate --gaps` 中的缺口生成一条待审阅的规则建议 |

`--reviewer` 默认取系统用户名。

## 评测：eval {#eval}

```bash
gpilot eval run --agent <agent> [--tasks <filter>]
gpilot eval prepare <task> [--clients <ids>]
gpilot eval judge <task> [--answer-file <file>] [--agent <agent>]
gpilot eval report [--compare <baseline>]
```

| 子命令 | 说明 |
| --- | --- |
| `run` | 自动模式：每个任务在临时目录中起沙箱与项目，用无头客户端执行并判定。`--agent` 必填：`claude-code` 或 `codex`；`--tasks` 按编号或类别过滤，如 `E` 或 `E01,E02` |
| `prepare <task>` | 人工模式：重置运行中的沙箱、注入任务初始状态，新建专用项目 `eval-<任务>-<随机>`，打印要在客户端中输入的一句话。`--clients` 指定写入哪些客户端配置 |
| `judge <task>` | 人工模式判定：在 `prepare` 建的项目目录中执行。解释类（E）任务用 `--answer-file` 提供回答；`--agent` 记录所用客户端，默认 `manual`。不通过时退出码 1 |
| `report` | 打印最近一份报告；`--compare <baseline>` 与基线报告（JSON 文件）对比 |

报告写在 `<安装目录>/eval-reports/`。详见 [评测](/guide/eval)。

## 更新：update {#update}

```bash
gpilot update [--check] [--from <urlOrDir>] [--to <version>] [--version=<v>] [--yes] [--rewrite-clients]
```

下载新版、校验 Ed25519 签名与 sha256、试运行、停守护进程、原子替换自身，再重写各项目的客户端受管区块。任一步失败保留旧版。

| 选项 | 说明 |
| --- | --- |
| `--check` | 只检查是否有更新的已签名版本 |
| `--from <urlOrDir>` | 发布目录（含 `manifest.json` 与 `gpilot-<平台>.gz`）；默认取环境变量 `GPILOT_RELEASE_URL`，再缺省为 GitHub Releases（最新版；带 `--to` 时为该版本） |
| `--to <version>` | 安装指定版本（允许重装或降级），须与已签名清单中的版本一致 |
| `--version=<v>` | 同 `--to`；必须写成 `--version=<v>`（单独的 `--version` 是打印版本号） |
| `--yes` | 不询问。非交互环境必须加，否则 `INVALID_INPUT`（`data.reason: NEED_YES`） |
| `--rewrite-clients` | 只用当前程序重写所有项目的客户端受管区块（update 自己会调用；中断后按提示手动执行） |

- 只适用于单文件安装版；从源码运行时报 `UNSUPPORTED`（`data.reason: NOT_SINGLE_FILE`）。
- 默认发布地址是 `https://github.com/corwen-talk/GuthonPilot-releases/releases/latest/download`；指定 `--to 0.2.0` 时为 `…/releases/download/v0.2.0`。
- 失败原因见 [错误码 · update 与发布校验](./errors#update-reasons)。

```bash
gpilot update --check --from https://releases.example.com/guthon-pilot/latest
gpilot update --yes --from ./release-dir
```
