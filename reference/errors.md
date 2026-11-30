---
outline: [2, 3]
---

# 错误码参考

CLI（`--json`）与 MCP 工具出错时都返回同一种结构：

```json
{ "ok": false, "error": { "code": "BASELINE_STALE", "message": "平台上的对象已被他人修改，本地基线过期", "hint": "先执行 guthon_sync pull 合并平台最新内容，再重新 plan", "data": { … } } }
```

`code` 是稳定的英文错误码（定义在 `packages/core/src/errors.ts`），`message` 与 `hint` 是中文文案（`packages/core/src/i18n/zh.ts`），`{detail}` 等占位处填入具体信息。`hint` 面向 Agent 书写，所以常见“请让用户……”的说法；在终端里读到时，“用户”就是你。

## 速查表 {#quick}

| 错误码 | 一句话 |
| --- | --- |
| [`WORKSPACE_REQUIRED`](#workspace-required) | 不知道是哪个项目 |
| [`CONFIG_INVALID`](#config-invalid) | 配置文件无效 |
| [`LOGIN_FAILED`](#login-failed) | 登录失败 |
| [`NOT_LOGGED_IN`](#not-logged-in) | 还没登录 |
| [`SESSION_EXPIRED`](#session-expired) | 会话过期 |
| [`PLATFORM_VERSION_UNSUPPORTED`](#platform-version-unsupported) | 平台版本太低，只读 |
| [`KB_NOT_CONFIGURED`](#kb-not-configured) | 没配知识库 |
| [`KB_UNAVAILABLE`](#kb-unavailable) | 知识库不可达 |
| [`HASH_MISMATCH`](#hash-mismatch) | 内容已变化 |
| [`OUT_OF_SCOPE`](#out-of-scope) | 不在任务清单内 |
| [`SCOPE_DENIED`](#scope-denied) | 不在项目范围内 |
| [`GATE_NOT_MET`](#gate-not-met) | 任务门槛未满足 |
| [`VALIDATION_FAILED`](#validation-failed) | 校验未通过，计划被阻断 |
| [`BASELINE_STALE`](#baseline-stale) | 平台被他人改过 |
| [`BASELINE_MISSING`](#baseline-missing) | 基线缺失 |
| [`VERSION_CONFLICT`](#version-conflict) | 版本冲突 |
| [`CHECKED_OUT_BY_OTHER`](#checked-out-by-other) | 被他人签出 |
| [`CONFIRM_REQUIRED`](#confirm-required) | 需要人确认 |
| [`TOKEN_EXPIRED`](#token-expired) | 令牌过期 / 已用 / 计划变了 |
| [`PERMISSION_DENIED`](#permission-denied) | 权限不允许 |
| [`WRITE_UNKNOWN`](#write-unknown) | 写入结果不确定 |
| [`NOT_FOUND`](#not-found) | 找不到 |
| [`INVALID_INPUT`](#invalid-input) | 参数无效 |
| [`TIMEOUT`](#timeout) | 超时 |
| [`NETWORK`](#network) | 网络错误 |
| [`PLATFORM_ERROR`](#platform-error) | 平台返回错误 |
| [`UNSUPPORTED`](#unsupported) | 尚不支持 |
| [`DAEMON_UNAVAILABLE`](#daemon-unavailable) | 守护进程不可用 |
| [`INTERNAL`](#internal) | 内部错误 |

## 项目与配置 {#workspace}

### WORKSPACE_REQUIRED {#workspace-required}

- **message**：无法确定当前项目
- **hint**：请在工具参数中传 workspace（项目名或路径），候选项目见 data.candidates
- **何时出现**：当前目录及其上级都没有 `.pilot/project.json`，且没有用 `-w` / `workspace` 指定；或指定的名字 / 路径不是项目。
- **data**：`candidates`（安装目录 `projects/` 下的项目名）、`requested`（指定了但找不到时）。
- **怎么办**：`cd` 到项目目录再执行，或 `gpilot -w <项目名> …`；MCP 调用带 `workspace` 参数。

### CONFIG_INVALID {#config-invalid}

- **message**：配置文件无效：{detail}
- **hint**：按 data.issues 中的字段路径修正配置；密码与 Key 只能用 credentialRef 引用系统凭据库
- **何时出现**：pilot.json 或 project.json 不存在（项目配置）、不是合法 JSON、有未知字段、缺必填字段、类型不对、出现明文凭据字段、`environment` 为 `prod`。
- **data**：`file`、`issues: [{ path, message }]`。
- **怎么办**：按 `issues` 中的路径修正；规则见 [配置文件](./config#rules)。

## 登录与会话 {#session}

### LOGIN_FAILED {#login-failed}

- **message**：登录平台失败：{detail}
- **hint**：请让用户在终端执行 gpilot login 重新输入账号、密码与验证码；不要重复尝试
- **何时出现**：账号、密码或验证码错误（平台拒绝，`data.platformCode` 为平台应答码）；凭据库里没有密码（detail 为引用名）；平台的登录步骤应答异常（取不到云端地址、签名、用户或版本）；只读数据库在凭据库中找不到密码。
- **怎么办**：在终端执行 `gpilot login` 重新输入；验证码与图片绑定，要用本次取到的图片。连续失败不要反复重试，以免账号被锁。

### NOT_LOGGED_IN {#not-logged-in}

- **message**：尚未登录平台
- **hint**：请让用户在终端执行 gpilot login；本地只读、编辑、校验仍可继续
- **何时出现**：`pull`、`plan`、`push` 等需要平台会话的操作，而守护进程中没有会话（从未登录、守护进程重启或空闲退出过）。
- **怎么办**：`gpilot login`。

### SESSION_EXPIRED {#session-expired}

- **message**：平台会话已过期
- **hint**：写入已暂停且不会自动重发；请让用户执行 gpilot login 后再继续
- **何时出现**：平台应答“未登录”（会话被平台注销、超时、在别处登录）；推送中途发生时该步记为 unknown。
- **怎么办**：`gpilot login`，然后 `gpilot sync recover`（或 `guthon_recover`）判定中断的写入，再重新 plan。

### PLATFORM_VERSION_UNSUPPORTED {#platform-version-unsupported}

- **message**：平台版本 {version} 低于写入所需的最低版本，只开放只读能力
- **hint**：只做读取与解释；写入需平台升级到 2.0.0 / 202611101305 及以上
- **何时出现**：登录成功但平台版本低于 2.0.0 / 202611101305 时，任何写入都会被拒绝。
- **怎么办**：只能读取与解释；写入需要平台升级。

## 知识库 {#kb}

### KB_NOT_CONFIGURED {#kb-not-configured}

- **message**：未配置知识库，当前只使用内置规则包
- **hint**：可继续工作；需要知识库检索时请用户执行 gpilot setup --kb-url <地址> --kb-key-env <保存 Key 的环境变量>（Key 存入系统凭据库）
- **何时出现**：pilot.json 没有 `kb` 而用到了知识库检索 / 读取；`gpilot learn approve` 要写知识库；配置了 `kb` 但凭据库中没有 Key（`data.reason` 说明缺哪个引用名）。
- **怎么办**：`gpilot setup --kb-url <地址> --kb-key-env <环境变量名>`（Key 会写入凭据库）；沙箱练习用 `gpilot sandbox seed-kb`。

### KB_UNAVAILABLE {#kb-unavailable}

- **message**：知识库不可达：{detail}
- **hint**：使用缓存或内置规则继续（结果带 stale 标记）；稍后重试
- **何时出现**：知识库地址不通、认证失败、找不到配置的知识库项目。
- **怎么办**：检查 `kb.url` 与 Key；规则会退回缓存或内置规则包（`stale: true`），工作可以继续。

## 编辑、暂存与任务 {#edit}

### HASH_MISMATCH {#hash-mismatch}

- **message**：内容已变化，expectedHash 与当前哈希不一致
- **hint**：用 guthon_read 重新读取对象，基于 data.currentHash 对应的最新内容重做修改
- **何时出现**：
  - `guthon_stage` 的 `edits[].expectedHash` 不等于文件当前哈希（文件在读之后被改过）。`data`：`id`、`currentHash`、`mismatches`。整批编辑都不写入。
  - `plan` 时暂存状态有问题：暂存之后又改了文件（`stagedDiffers`）、文件被删（`workingCopyMissing`）、暂存之后拉取过新版本（`baselineMoved`）、暂存快照缺失（`snapshotMissing`）。`data`：`task`、`problems[]`、`action`。
  - `sync rollback` 时对象的工作副本与基线不同（有尚未推送的修改，包括已暂存在其他任务中的）。`data.objects`、`data.message`。
- **怎么办**：重新 `guthon_read` 后基于最新内容修改；plan 的问题按 `problems` 处理后重新 `guthon_stage`。

### OUT_OF_SCOPE {#out-of-scope}

- **message**：对象不在任务清单或项目范围内：{detail}
- **hint**：只修改 objects.yaml 清单内的对象；确需修改请让用户把对象追加到清单
- **何时出现**：stage 时有改动对象不在任务 objects.yaml 的 create / modify 中，或在 reference 中（`data.objects`、`data.reference`、`data.task`），此时什么都不暂存；`guthon_create` 指定的系统不在项目范围内（`data.system`、`data.choices`）。
- **怎么办**：经用户同意后把对象追加到 objects.yaml；与本任务无关的改动先撤销，或放到别的任务中。

### SCOPE_DENIED {#scope-denied}

- **message**：对象不在项目配置的子系统与数据源范围内：{detail}
- **hint**：只处理 project.json 的 scope 中配置的子系统与数据源
- **何时出现**：读、写或新建的对象所属的子系统 / 数据源不在 `scope.systems` / `sharedDatasources` 内。
- **怎么办**：确实需要时由人修改 project.json 的 scope，然后 `gpilot pull`。

### GATE_NOT_MET {#gate-not-met}

- **message**：任务未满足进入 {to} 的条件
- **hint**：补齐 data.missing 中列出的缺少项后再推进任务状态
- **何时出现**：`guthon_task advance` 或 `gpilot task done` 时门槛不满足，或跳级推进（状态只能逐级前进）；回退不允许的状态。
- **data**：`from`、`to`、`allowed`（当前可进入的状态）、`missing`（缺少项的中文说明，如“spec.md 的‘验收标准’一节缺失或为空”）。
- **怎么办**：按 `missing` 逐条补齐。各门槛见 [任务工作流](/guide/workflow)。

### PERMISSION_DENIED {#permission-denied}

- **message**：当前权限级别不允许此操作：{detail}
- **hint**：不要尝试绕过；把需要的操作告诉用户。只能由人执行的操作（确认推送、把任务置为 done、审阅经验）任何权限级别下都不对 Agent 开放
- **何时出现**：
  - 工具或动作超出项目的 `permission`（如 local-dev 下 `guthon_sync push`、`guthon_create`）。
  - Agent 把任务推进到 `done`、回退已完成的任务（“任务只能由用户确认验证结果后亲自置为 done…”）。
  - Agent 审阅经验条目。
  - 修改只读对象（billtype、combo、继承层对象等），`data.objects` 列出。
- **怎么办**：push 改由人在终端执行 `gpilot sync push`；done 由人执行 `gpilot task done`；只读对象不能改。确需提高级别时由人改 `permission`。

## 计划与推送 {#push}

### VALIDATION_FAILED {#validation-failed}

- **message**：校验未通过：{detail}（`{detail}` 形如 `2 error / 0 warning`）
- **hint**：用 guthon_validate 查看诊断并修复后重新 plan；error 不可放行，warning 只能由用户在 project.json 设置 validate.allowWarnings 放行
- **何时出现**：对被校验阻断的计划签发令牌或推送。
- **data**：`planId`、`summary`、`reason`：`errors`（有 error）或 `warnings`（只有 warning 且未设置 `allowWarnings`，此时 `message` 为“校验未通过：0 error / N warning”）。
- **怎么办**：修复后重新 stage、plan。只有 warning 且确认无关时，可由人设置 `validate.allowWarnings: true`。

### BASELINE_STALE {#baseline-stale}

- **message**：平台上的对象已被他人修改，本地基线过期
- **hint**：先执行 guthon_sync pull 合并平台最新内容，再重新 plan
- **何时出现**：plan 时重新取平台版本，与暂存时的基线版本不一致。
- **data**：`task`、`objects: [{ id, baseVersion, platformVersion, message }]`。
- **怎么办**：`gpilot pull`（或 `guthon_sync pull`）合并；有冲突先解决；然后重新 stage、validate、plan。

### BASELINE_MISSING {#baseline-missing}

- **message**：基线数据缺失：{detail}
- **hint**：基线不可重建，拒绝写入平台；请用户执行 gpilot pull 重新拉取
- **何时出现**：需要某对象的基线而 `.pilot/baseline/` 中没有。
- **怎么办**：`gpilot pull --full`。

### VERSION_CONFLICT {#version-conflict}

- **message**：平台对象版本冲突：{detail}
- **hint**：执行 guthon_sync pull 取得最新版本并合并后重试
- **何时出现**：推送时 Provider 写入前先读一次对象，平台版本与计划的基线版本不符（这一步记为 failed，不发送写请求，`data.baseVersion`、`data.currentVersion`）；`gpilot learn approve` 时知识库中对应文档已被他人修改。
- **怎么办**：pull 合并后重新 plan；经验条目在知识库中合并后重新批准。

### CHECKED_OUT_BY_OTHER {#checked-out-by-other}

- **message**：对象已被 {owner} 签出
- **hint**：请用户联系签出人签入后再试；不要绕过签出
- **何时出现**：对象在平台上被其他人签出（`data.owner`）。不发送写请求。
- **怎么办**：联系签出人签入后重新 plan、push。

### CONFIRM_REQUIRED {#confirm-required}

- **message**：平台写入需要人确认
- **hint**：把变更计划展示给用户，由用户在客户端确认或执行 gpilot sync confirm <计划号>；模型不能自行生成确认令牌
- **何时出现**：推送时没有有效的确认令牌；`gpilot sync push` 在非终端环境运行又没有 `--yes` / `--token`，或在询问时回答了“否”。`data`：引擎拒绝时为 `planId`、`needsDdlToken`（计划是否含 DDL）；`gpilot sync push` 自己拒绝时为 `planId` 与 `reason`（`NO_TTY` 没有终端又没有 `--yes`，`DECLINED` 回答了“否”）。
- **怎么办**：人在终端执行 `gpilot sync push <计划号>`；完整权限下在客户端批准 push 调用。

### TOKEN_EXPIRED {#token-expired}

- **message**：确认令牌已过期或计划内容已变化
- **hint**：重新执行 guthon_sync plan 并请用户再次确认
- **何时出现**：见下方 `data.reason`。
- **怎么办**：重新 plan，再确认推送。

| `data.reason` | `data.message` | 含义 |
| --- | --- | --- |
| `used` | 该计划的确认令牌已使用，计划不能再次推送 | 同一计划已经推送过（包括只跳过了 DDL 的那次） |
| `expired` | 计划已于 … 过期 | 超过 15 分钟 |
| `changed` | 计划内容已变化 | plan 之后暂存内容变了 |

### WRITE_UNKNOWN {#write-unknown}

- **message**：写入结果不确定：{detail}
- **hint**：不要重发；用 guthon_recover 通过回读判断写入是否生效
- **何时出现**：写请求已发出但没有拿到确定的应答（超时、连接断开、平台没有返回新建对象的身份等），`data.cause` 为底层错误码。推送结果中该步 `status: unknown`，推送随即停止。
- **怎么办**：**不要重发**。`gpilot sync recover` / `guthon_recover` 通过回读判定是否已生效；判为未生效的重新 plan。

## 通用 {#general}

### NOT_FOUND {#not-found}

- **message**：找不到：{detail}
- **hint**：用 guthon_search 确认对象身份（ObjectId）后重试
- **何时出现**：对象、节点、API、任务、计划、经验条目、评测任务、知识库项目等不存在；调用了不存在的工具名；`sandbox seed-kb` 时沙箱未运行；`eval report` 时还没有报告。
- **怎么办**：按 detail 确认名称；对象用 `guthon_search` 找准 ObjectId。

### INVALID_INPUT {#invalid-input}

- **message**：参数无效：{detail}
- **hint**：按工具的输入 schema 修正参数后重试
- **何时出现**：工具参数不符合 schema（detail 给出字段路径）；ObjectId 格式错误；任务没有暂存的对象就 plan；对象已在另一个任务中暂存；只读 SQL 被拒绝（`data.rule`）；发布签名 / 更新校验失败（`data.reason`）；`--clients`、`--env` 取值不对等。
- **怎么办**：按 detail 修正。

### TIMEOUT {#timeout}

- **message**：请求超时：{detail}
- **hint**：只读请求可稍后重试；写请求不要重试，改用 guthon_recover
- **何时出现**：平台请求超过 `provider.timeoutMs`（默认 120 秒；批量拉取 `pullTimeoutMs` 默认 300 秒）；doctor 的 MCP 握手超时；沙箱启动超时；下载更新超时。写请求超时会成为 `WRITE_UNKNOWN`。

### NETWORK {#network}

- **message**：网络错误：{detail}
- **hint**：检查平台地址与网络；本地只读、编辑、校验、暂存仍可使用
- **何时出现**：连不上平台（地址错、沙箱没启动、代理）；平台返回 HTTP 5xx（只读请求）；下载更新失败。

### PLATFORM_ERROR {#platform-error}

- **message**：平台返回错误：{detail}
- **hint**：把平台的错误信息告诉用户；语法类错误按诊断修复后重试
- **何时出现**：平台拒绝了请求。保存时的脚本 / 编译错误会同时转成诊断 PLT001（见 [诊断码](./diagnostics#plt)）。

### UNSUPPORTED {#unsupported}

- **message**：当前版本尚不支持：{detail}
- **hint**：当前不支持或尚未配置（见 data / message 中的说明）；改用已支持的方式，或请用户补充配置
- **何时出现**：`guthon_verify` 带 `sql` 而项目没有配置 `database`；删除对象；从源码运行时执行 `gpilot update`（`data.reason: NOT_SINGLE_FILE`）；数据库方式的项目没有配置上传用的平台账号就上传（`data.reason: READ_ONLY_SOURCE`），或上传页面、服务组件、过程函数以外的对象（`data.reason: TYPE_NOT_UPLOADABLE`），见 [上传修改到平台](/guide/pull-modes#db-upload) 等。

### DAEMON_UNAVAILABLE {#daemon-unavailable}

- **message**：守护进程不可用：{detail}
- **hint**：请用户执行 gpilot doctor 检查守护进程
- **何时出现**：连接守护进程失败或断开、IPC 超时；启动时发现已有另一个实例（`data.pid`、`data.running`）。CLI / MCP 与守护进程的连接断开时，客户端会重连，但**只重试只读调用**（工作区、检索、读取、影响分析、API 参考、知识库、同步状态、健康检查、差异、验证码、刷新）；暂存、校验、计划、推送、任务、登录、拉取、新建等调用从不自动重试，直接返回本错误。推送是否已生效用 `guthon_recover` / `gpilot sync recover` 回读判定。
- **怎么办**：`gpilot doctor`；见 [故障排查 · 守护进程](/qa/troubleshooting#daemon)。

### INTERNAL {#internal}

- **message**：内部错误：{detail}
- **hint**：请用户执行 gpilot doctor --bundle 导出诊断包并反馈
- **何时出现**：未预料的异常。
- **怎么办**：`gpilot doctor --bundle`，检查后附在 issue 中反馈，见 [如何提交问题](/qa/report)。

## data.reason 与子代码 {#sub-codes}

### 推送与回退 {#push-reasons}

| 位置 | 取值 | 含义 |
| --- | --- | --- |
| `TOKEN_EXPIRED` 的 `data.reason` | `used` / `expired` / `changed` | 见 [TOKEN_EXPIRED](#token-expired) |
| `VALIDATION_FAILED` 的 `data.reason`、计划的 `blockedReason` | `errors` / `warnings` | 阻断原因 |
| push 结果 `skipped[].reason` | `ddlTokenRequired` | DDL 需要单独的确认令牌，本次未执行 |
| push 结果 `items[].status` | `ok` / `failed` / `unknown` / `mismatch` | `mismatch`：回读内容与目标不一致（平台改写了内容），基线未更新 |
| plan 的 `HASH_MISMATCH` 的 `problems[].problem` | `stagedDiffers` / `workingCopyMissing` / `baselineMoved` / `snapshotMissing` | 见 [HASH_MISMATCH](#hash-mismatch) |
| rollback 结果 `manual[].reason` | `ddl` | DDL 不自动回退，需要人工处理 |
| | `created` | 新建的对象不能自动删除（平台没有删除接口） |
| | `noSnapshot` | 没有推送前的内容快照 |
| | `notLanded` | 原写入未生效，无需回退 |
| | `mismatch` | 原推送回读不一致、基线未更新；先 pull 再人工回退 |
| | `changedSince` | 推送后基线已再次变化，不自动回退 |

### update 与发布校验 {#update-reasons}

`gpilot update` 与 `gpilot release verify` 的失败一律为 `INVALID_INPUT`（`NOT_SINGLE_FILE` 为 `UNSUPPORTED`），原因在 `data.reason`：

| `data.reason` | 含义 |
| --- | --- |
| `NO_RELEASE_SOURCE` | 发布地址无效（`--from` 或 `GPILOT_RELEASE_URL` 是旧的占位地址 `releases.invalid`） |
| `NOT_SINGLE_FILE` | 不是单文件安装版，不能自更新或自安装 |
| `TARGET_BUSY` | （`gpilot install`，错误码 `PERMISSION_DENIED`）安装目录中的程序正被使用，无法替换 |
| `NEED_YES` | 非交互模式下没有 `--yes` |
| `KEY_OVERRIDE_REFUSED` | 单文件版中设置了 `GPILOT_TRUSTED_KEY_FILE` 而没有 `--allow-key-override` |
| `UPDATE_IN_PROGRESS` | 另一个更新正在进行 |
| `MANIFEST_INVALID` | 发布清单格式无效 |
| `SIGNATURE_INVALID` | 签名校验失败，或清单由其他密钥签名 |
| `FILE_NOT_LISTED` | 清单中没有该文件 / 本机平台的产物 |
| `SHA256_MISMATCH` | 产物的 sha256 或大小与清单不符 |
| `VERSION_MISMATCH` | 发布地址上的版本不是 `--to` 要求的版本 |
| `DOWNGRADE` | 发布地址上的版本不比当前新；确需降级或重装时加 `--to <版本>` |
| `ARTIFACT_INVALID` | 产物不是有效的 gzip 文件 |
| `SMOKE_FAILED` | 新版本试运行失败，已保留旧版 |

### 只读 SQL 被拒绝的原因 {#db-rules}

`guthon_verify` 的 `sql` 被拒绝时为 `INVALID_INPUT`，`data.rule` 取值：

| `data.rule` | 含义 |
| --- | --- |
| `EMPTY` | SQL 为空 |
| `DIALECT_UNSUPPORTED` | 方言尚不支持（目前只支持 MySQL 与 PostgreSQL） |
| `UNTERMINATED` | 有未闭合的字符串、标识符或注释 |
| `EXECUTABLE_COMMENT` | MySQL 可执行注释 `/*! … */` |
| `OPTIMIZER_HINT` | 自带优化器提示 `/*+ … */` |
| `NESTED_COMMENT` | 嵌套的块注释 |
| `DOLLAR_QUOTE` | 美元符引用的字符串 `$$ … $$` |
| `TEMPLATE_PARAM` | `${…}` 文本拼接参数（请用 `#{参数名}`） |
| `BAD_PARAM` | 参数占位写法无效 |
| `AMBIGUOUS_ESCAPE` | 字符串中用反斜杠转义引号 |
| `BACKSLASH` | 字符串以外出现反斜杠 |
| `MULTI_STATEMENT` | 多条语句 |
| `NOT_SELECT` | 不是 SELECT |
| `FORBIDDEN_KEYWORD` | 出现禁止的关键字 |
| `FORBIDDEN_FUNCTION` | 调用会写入、加锁、等待、读文件或执行动态 SQL 的函数 |
| `SELECT_INTO` | `SELECT … INTO` |
| `LOCKING` | 加锁读取（`FOR UPDATE` / `FOR SHARE` / `LOCK IN SHARE MODE`） |
| `ASSIGNMENT` | 给变量赋值 `:=` |
| `MIXED_PARAMS` | 同时使用 `#{参数名}` 与原生占位符 |
| `PARSE_ERROR` | 无法按该方言解析 |
| `WRITE_IN_AST` | 语句中含写操作 |
