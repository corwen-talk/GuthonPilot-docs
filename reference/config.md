---
outline: [2, 3]
---

# 配置文件参考

GuthonPilot 有两份配置：安装级的 `pilot.json` 与每个项目的 `.pilot/project.json`。两者的 schema 定义在 `packages/core/src/schema/config.ts`，加载逻辑在 `packages/core/src/workspace/config.ts`。

## 通用规则 {#rules}

- **严格校验**：所有对象都是 strict 的，出现未知字段即加载失败，错误为 `CONFIG_INVALID`，`data.issues` 逐条给出字段路径与原因。
- **禁止明文凭据**：任何层级出现名为 `password`、`passwd`、`pwd`、`secret`、`apikey` / `api_key` / `api-key`、`key`、`token`、`cookie`、`session`（不区分大小写）的字段都会被拒绝，提示“配置中不允许出现明文凭据字段 …，请改用 credentialRef”。
- **没有生产环境**：`environment` 写成 `prod` 或 `production` 会被拒绝（“不提供生产环境（prod）选项”）；合法值只有 `dev`、`test`、`sandbox`。
- 写入一律原子写（先写临时文件再改名），写入前同样经过校验。

```json
{
  "ok": false,
  "error": {
    "code": "CONFIG_INVALID",
    "message": "配置文件无效：project.json provider.password, environment, foo",
    "hint": "按 data.issues 中的字段路径修正配置；密码与 Key 只能用 credentialRef 引用系统凭据库",
    "data": {
      "file": "…/projects/demo/.pilot/project.json",
      "issues": [
        { "path": "provider.password", "message": "配置中不允许出现明文凭据字段 provider.password，请改用 credentialRef" },
        { "path": "environment", "message": "不提供生产环境（prod）选项" },
        { "path": "foo", "message": "Unrecognized key(s) in object: 'foo'" }
      ]
    }
  }
}
```

## pilot.json（安装级） {#pilot-json}

位于安装目录（`GPILOT_HOME`，默认 `~/GuthonPilot`）。文件不存在时按 `{ "version": 1 }` 加默认值处理。用 [`gpilot config`](./cli#config) 查看或修改，`gpilot setup` 与 `gpilot sandbox seed-kb` 也会写它。

```json
{
  "version": 1,
  "kb": { "url": "https://kb.example.com", "credentialRef": "gpilot/kb", "projectName": "谷神平台规范" },
  "clients": ["claude-code", "codex"],
  "projectsDir": "D:/GuthonProjects",
  "log": { "level": "info" }
}
```

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `version` | `1` | 是 | | 固定为 1 |
| `kb` | object | 否 | 无（使用内置规则包） | 知识库连接 |
| `kb.url` | string（URL） | `kb` 存在时必填 | | 知识库地址 |
| `kb.credentialRef` | string | 否 | `setup` 写入 `gpilot/kb` | 知识库 Key 在凭据库中的引用名 |
| `kb.projectName` | string | 否 | `谷神平台规范` | 规范项目名：规则从这里取，规则建议写到这里 |
| `clients` | string[]，取 `claude-code`、`claude-desktop`、`codex`、`codebuddy`、`vscode`、`trae`、`lingma`、`qoder`、`comate`、`qwen` | 否 | `[]` | `gpilot setup` 记录接入过的客户端 |
| `projectsDir` | string | 否 | `<安装目录>/projects` | 项目目录：`gpilot new` 在这里建项目，`gpilot projects` 与 VS Code 扩展从这里列项目。相对路径按安装目录解析。由双击安装时的“项目放在哪个目录？”、`gpilot install --projects-dir`、`gpilot config projectsDir <路径>` 或 VS Code 侧边栏的“更改”写入；修改后已有项目不会移动 |
| `log.level` | `trace` \| `debug` \| `info` \| `warn` \| `error` \| `silent` | 否 | `info` | 见下方说明 |

`log.level` 由守护进程与 `gpilot mcp` 在启动时读取，改完后执行 `gpilot daemon stop` 让守护进程重启生效。环境变量 `GPILOT_LOG_LEVEL` 优先于它。其他命令不读这一项，默认 `warn`。

没有发布地址字段：`gpilot update` 依次用 `--from`、环境变量 `GPILOT_RELEASE_URL`、默认的 GitHub Releases。

## project.json（项目级） {#project-json}

位于 `<项目目录>/<项目>/.pilot/project.json`（默认项目目录为 `<安装目录>/projects`），由 `gpilot new`（或 VS Code 扩展的“新建项目”）生成。`.pilot/` 只由 gpilot 管理，Agent 不能写；需要改配置时由人用编辑器修改，改完执行一次 `gpilot doctor` 确认能加载。

```json
{
  "version": 1,
  "name": "wms",
  "environment": "dev",
  "provider": {
    "kind": "api",
    "baseUrl": "http://dev.example.com:8080",
    "username": "zhangsan",
    "credentialRef": "gpilot/wms/zhangsan"
  },
  "scope": { "systems": ["SYS-WMS"], "sharedDatasources": [] },
  "kbProjects": ["WMS 项目知识库"],
  "permission": "local-dev",
  "validate": { "saveProbe": false, "allowWarnings": false },
  "database": {
    "dialect": "postgresql",
    "host": "127.0.0.1",
    "database": "wms",
    "username": "readonly",
    "credentialRef": "gpilot/wms/db"
  }
}
```

### 顶层字段 {#project-top}

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `version` | `1` | 是 | | |
| `name` | string | 是 | | 项目名 |
| `environment` | `dev` \| `test` \| `sandbox` | 是 | | 没有 `prod` |
| `provider` | object | 是 | | 平台连接，见下表 |
| `scope` | object | 是 | | 项目范围与拉取范围，见下表 |
| `database` | object | `provider.kind` 为 `db` 时必填 | 无 | 只读数据库连接（`db` 方式下还可带上传用的平台账号 `upload`），见下表 |
| `uploadEnabled` | boolean | 否 | `true` | 上传开关。`false` 时这个项目禁止生成上传计划与推送，只能拉取与本地修改。用 `gpilot upload on\|off` 或 VS Code 项目卡片切换 |
| `svn` | object | `provider.kind` 为 `svn` 时必填 | 无 | SVN 仓库，见下表 |
| `kbProjects` | string[] | 否 | `[]` | 项目的知识库项目；第一个用于写入经验卡 |
| `permission` | `read-only` \| `local-dev` \| `full` | 否 | `local-dev` | Agent 的权限级别，见 [权限级别与确认](./permissions) |
| `validate` | object | 否 | `{ saveProbe: false, allowWarnings: false }` | 校验选项，见下表 |

### provider {#provider}

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `kind` | `api` \| `db` \| `svn` | 是 | | 拉取方式：`api` 平台接口（可在确认后写回平台）；`db` 平台主数据库（数据库本身只读，需要 `database` 段；配置了 `database.upload` 时，修改经平台的保存接口上传，否则项目只读）；`svn` SVN 仓库（默认只读，`svn.write` 开启后可提交；需要 `svn` 段）。见 [新建项目与拉取方式](/guide/pull-modes) |
| `baseUrl` | string（URL） | 是 | | 平台的项目地址；沙箱为 `http://127.0.0.1:<端口>`。`db` / `svn` 方式下只用于显示与链接 |
| `username` | string | 是 | | 平台账号（`db` / `svn` 方式下 `gpilot new` 填数据库或 SVN 账号，不用于登录；`db` 方式登录平台用的是 `database.upload.username`） |
| `credentialRef` | string | 是 | `gpilot new` 生成 `gpilot/<项目>/<账号>` | 平台密码在凭据库中的引用名 |
| `timeoutMs` | 正整数 | 否 | `120000` | 单个请求超时（毫秒） |
| `pullTimeoutMs` | 正整数 | 否 | `300000` | 批量拉取请求超时（毫秒）。`db` 方式下是每条映射查询的超时，缺省 `120000` |
| `dbProfile` | string | 否 | `guthon-1.5` | `db` 方式的数据库映射：内置名称，或相对项目目录的 JSON 文件路径（如 `db-mapping.json`）。内置的 `guthon-1.5` 尚未校准，见 [数据库方式拉取](/guide/pull-modes#db) |

### scope {#scope}

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `systems` | string[] | 否 | `[]` | 子系统编码，如 `SYS-WMS`。**空数组表示平台上的全部子系统**：`api` 方式为账号可见的全部子系统及其数据源；`db` 方式为主数据库中的全部子系统；`svn` 方式为路径映射匹配到的全部归属（子系统与数据源） |
| `sharedDatasources` | string[] | 否 | `[]` | 额外纳入的共享数据源编码 |
| `types` | string[]（≥ 1） | 否 | 全部类型 | 只拉取这些类型：`page`、`svc`、`proc`、`table`、`view`、`script`、`menu`、`param`、`billtype`、`combo` |
| `include` | string[] | 否 | 无（全部） | ObjectId 或对象名称匹配任一模式才拉取 |
| `exclude` | string[] | 否 | 无 | 匹配任一模式的对象不拉取，优先于 `include` |

范围外的对象不拉取、不能修改（`SCOPE_DENIED`）。`systems` 非空时：接口方式下过程函数、表、视图按其所属数据源归入范围；数据库方式用内置映射时，范围内子系统关联的数据源自动纳入（映射没有 `datasources` 查询时不会）；SVN 方式拿不到子系统与数据源的关联，只拉取 `owner` 在 `systems` 或 `sharedDatasources` 中的对象。`systems` 为空时不按归属过滤。

`include` / `exclude` 的模式：`*` 匹配任意字符，不区分大小写，须匹配**整个** ObjectId、整个平台编码（ObjectId 斜杠后面的部分）或整个名称（如 `PG-WMS-*`、`*入库*`）。修改后下次拉取生效；范围外已在本地的文件保留、不再更新。可以用 [`gpilot scope`](./cli#scope) 或 VS Code 扩展的“拉取范围”修改。

### validate {#validate}

| 字段 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `allowWarnings` | boolean | `false` | 默认有任何 warning 都会阻断 push（计划 `blockedReason: warnings`）；设为 `true` 后只有 error 阻断 |
| `saveProbe` | boolean | `false` | 保存探针：把 proc / svc 脚本保存到一个**专用临时对象**上取平台的语法检查结果，随后恢复其原内容 |
| `probeTarget` | `{ proc?: string, svc?: string }` | 无 | 探针用的临时对象，`proc` 形如 `proc:<数据源>/<过程包>.<函数>`，`svc` 形如 `svc:<系统>/<页面ID>`；须在 scope 内 |

::: danger 保存探针是真实写入
探针绕过了 stage → plan → 人确认 → push，是对平台的真实保存。只有 `saveProbe: true` **且**配置了 `probeTarget` 时才运行，默认配置下从不调用。启用前须在真实环境人工核实：平台上存在可以安全反复保存的临时对象，保存不会触发编译、发布、通知或产生版本历史（待确认事项 Q-02，见 [已知限制](/qa/known-issues#save-probe)）。绝不要把业务对象配成 `probeTarget`。
:::

### database（只读数据库） {#database}

两种用途：供 `guthon_verify` 的 `sql` 参数做只读核对；`provider.kind` 为 `db` 时作为拉取源码的平台主数据库（`gpilot new --source db` 自动生成，引用名为 `gpilot/<项目>/db/<账号>`）。数据库连接在任何情况下都只执行 SELECT。

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `dialect` | `mysql` \| `postgresql` \| `oracle` \| `sqlserver` | 是 | | 目前只实现了 `mysql` 与 `postgresql`；另两种会被拒绝 |
| `host` | string | 是 | | |
| `port` | 正整数 | 否 | MySQL 3306，PostgreSQL 5432 | |
| `database` | string | 是 | | 库名 |
| `username` | string | 是 | | 建议使用只读账号 |
| `credentialRef` | string | 是 | | 数据库密码的引用名 |
| `schema` | string | 否 | | |
| `maxRows` | 正整数，≤ 5000 | 否 | `500` | 每条查询的行数上限 |
| `upload` | object | 否 | 无（项目只读） | 只用于 `db` 方式：上传修改用的**平台**账号。配置后，修改在人确认后经平台自己的保存接口上传（不写数据库），上传前要 `gpilot login`。见 [上传修改到平台](/guide/pull-modes#db-upload) |
| `upload.username` | string | `upload` 存在时必填 | | 平台账号 |
| `upload.credentialRef` | string | `upload` 存在时必填 | `gpilot new --db-upload-user` 生成 `gpilot/<项目>/<账号>` | 平台密码在凭据库中的引用名（密码本身不写进文件） |

查询另有 15 秒的语句超时，并在只读事务中执行。详见 [只读数据库核对](/guide/database)。

### svn（SVN 拉取方式） {#svn}

`provider.kind` 为 `svn` 时必填。仓库被检出到项目的 `.pilot/svn/`；默认只读。

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `url` | string | 是 | | 仓库地址（`svn://…`、`https://…` 等） |
| `username` | string | 否 | | SVN 账号；匿名访问时省略 |
| `credentialRef` | string | 否 | `gpilot new` 生成 `gpilot/<项目>/svn/<账号>` | SVN 密码的引用名 |
| `profile` | string | 否 | `default` | 路径映射：内置名称或相对项目目录的 JSON 文件。内置的 `default` 尚未校准，见 [SVN 方式拉取](/guide/pull-modes#svn) |
| `write` | boolean | 否 | `false` | 允许在人确认后把修改提交回仓库（每个对象一次 `svn commit`）。映射未校准时仍为只读。见 [把修改提交回 SVN 仓库](/guide/pull-modes#svn-commit) |
| `commitMessage` | string | 否 | `GuthonPilot: {id}` | 提交说明模板，`{id}` 替换为对象标识，最长 200 字符 |

数据库方式的示例：

```json
{
  "version": 1,
  "name": "jssg",
  "environment": "test",
  "provider": {
    "kind": "db",
    "baseUrl": "http://192.168.2.107:8080",
    "username": "reader",
    "credentialRef": "gpilot/jssg/reader",
    "dbProfile": "db-mapping.json"
  },
  "database": {
    "dialect": "mysql",
    "host": "192.168.2.107",
    "port": 3306,
    "database": "basicdata_jssg",
    "username": "reader",
    "credentialRef": "gpilot/jssg/db/reader",
    "upload": { "username": "zhangsan", "credentialRef": "gpilot/jssg/zhangsan" }
  },
  "scope": { "systems": [], "sharedDatasources": [], "types": ["page", "svc", "proc"] },
  "kbProjects": [],
  "permission": "local-dev",
  "validate": { "saveProbe": false, "allowWarnings": false }
}
```

这个示例里 `scope.systems` 为空（全部子系统），并配置了 `database.upload`（可以上传修改）；去掉 `upload` 一项就是只读项目。数据库方式的上传只在模拟平台上测试过，见 [已知限制](/qa/known-issues#pull-modes)。

## 凭据引用 {#credentials}

配置里只写 `credentialRef`（引用名），密码与 Key 本身保存在别处。读取顺序：

1. **环境变量** `GPILOT_CRED_<REF>`：引用名转大写，非字母数字的连续字符换成 `_`。只读、不落盘，适合 CI 与没有凭据库的容器。
2. **系统凭据库**：Windows 凭据管理器 / macOS 钥匙串 / Linux libsecret，服务名 `guthon-pilot`，账户名为引用名。

| 引用名 | 环境变量 | 来源 |
| --- | --- | --- |
| `gpilot/demo/dev01` | `GPILOT_CRED_GPILOT_DEMO_DEV01` | `gpilot new demo --demo` |
| `gpilot/wms/zhangsan` | `GPILOT_CRED_GPILOT_WMS_ZHANGSAN` | `gpilot new wms … --username zhangsan` |
| `gpilot/kb` | `GPILOT_CRED_GPILOT_KB` | `gpilot setup --kb-key-env …`、`gpilot sandbox seed-kb` |
| `gpilot/wms/db` | `GPILOT_CRED_GPILOT_WMS_DB` | 自己在 `database.credentialRef` 中起的名字 |
| `gpilot/jssg/db/reader` | `GPILOT_CRED_GPILOT_JSSG_DB_READER` | `gpilot new jssg --source db --db-user reader …` |
| `gpilot/jssg/zhangsan` | `GPILOT_CRED_GPILOT_JSSG_ZHANGSAN` | `gpilot new jssg --source db … --db-upload-user zhangsan`（上传用的平台账号） |
| `gpilot/old-wms/svn/zhangsan` | `GPILOT_CRED_GPILOT_OLD_WMS_SVN_ZHANGSAN` | `gpilot new old-wms --source svn --svn-user zhangsan …` |

写入凭据库的途径：`gpilot new --password-env / --db-password-env / --db-upload-password-env / --svn-password-env`、VS Code 扩展的“新建项目”表单、`gpilot setup --password-env / --kb-key-env`、交互式 `gpilot setup`、`gpilot sandbox seed-kb`。凭据库不可用时这些命令会提示改用对应的环境变量。读到的值会登记到脱敏器，之后不会出现在日志、输出与工具返回中。

```bash
# 没有系统凭据库的 Linux 容器中
export GPILOT_CRED_GPILOT_WMS_ZHANGSAN='…'
gpilot login
```

## 环境变量 {#env}

以下按 `packages/` 与 `scripts/` 中实际读取的 `GPILOT_*` 变量整理。

### 日常使用 {#env-user}

| 变量 | 作用 | 用在哪里 |
| --- | --- | --- |
| `GPILOT_HOME` | 安装目录（数据目录）。解析顺序：`GPILOT_HOME` → 从当前目录向上找 `pilot.json` → `~/GuthonPilot`；单文件版在前两者都没有、而程序旁有 `pilot.json` 时取程序所在目录 | 全部命令 |
| `GPILOT_RUNTIME_DIR` | 运行时目录（守护进程套接字、pid、日志、沙箱状态）。默认 `$XDG_RUNTIME_DIR/gpilot-<uid>`，没有 `XDG_RUNTIME_DIR` 时为系统临时目录下的 `gpilot-<uid>` | 守护进程、沙箱、doctor |
| `GPILOT_CRED_<REF>` | 按引用名提供密码 / Key（见上节） | 登录、知识库、数据库 |
| `GPILOT_NO_DAEMON` | 设为 `1` 时等同 `--no-daemon` | CLI |
| `GPILOT_LOG_LEVEL` | 日志级别：`trace`、`debug`、`info`、`warn`、`error`、`silent`，优先于 `pilot.json` 的 `log.level`。不设时守护进程与 `gpilot mcp` 用 `log.level`（默认 `info`），其他命令默认 `warn` | 全部 |
| `GPILOT_RELEASE_URL` | 改用其他发布目录（内网镜像等）；默认 `https://github.com/corwen-talk/GuthonPilot-releases/releases/latest/download` | `gpilot update`、install.sh / install.ps1 |
| `GPILOT_ASSETS` | 内置资源目录（API 目录、模板、规则、GSS 的 WASM）。单文件版启动时自动设置 | 资源查找 |
| `GPILOT_ASSET_CACHE` | 单文件版解压内置资源时优先使用的目录 | 单文件版启动 |
| `GPILOT_EVAL_TASKS` | 评测任务目录。单文件版启动时自动设置 | `gpilot eval` |

### 安装脚本 {#env-install}

| 变量 | 作用 |
| --- | --- |
| `GPILOT_INSTALL_DIR` | 安装目录，默认 `~/GuthonPilot`（Windows 为 `%USERPROFILE%\GuthonPilot`） |
| `GPILOT_NO_SETUP` | 设为 `1` 时装完不启动 `gpilot setup` |
| `GPILOT_SETUP_ARGS` | 传给 `gpilot setup` 的参数，如 `--yes --demo`（install.sh 没有终端且未设置时不运行向导，只提示手动执行 `gpilot setup`） |
| `GPILOT_NO_PATH` | 设为 `1` 时不把安装目录加入 PATH |
| `GPILOT_REQUIRE_OPENSSL` | install.sh：设为 `1` 时，没有支持 Ed25519 的 openssl（≥ 3.0）就拒绝安装，而不是退回由下载的程序自校验 |
| `GPILOT_REQUIRE_NATIVE_VERIFY` | install.ps1：设为 `1` 时，.NET 不支持 Ed25519 就拒绝安装 |

### 内部使用（不要手动设置） {#env-internal}

| 变量 | 作用 |
| --- | --- |
| `GPILOT_SELF` | 如何再启动一个 gpilot（拉起守护进程、后台沙箱时用），单文件版启动时设置 |
| `GPILOT_EMBEDDED_ROOT` | 单文件版资源的解压目录，启动时设置 |

### 只用于测试与发布维护 {#env-test}

| 变量 | 作用 |
| --- | --- |
| `GPILOT_TRUSTED_KEY_FILE` | 用指定公钥校验发布签名。只在源码运行时接受；单文件版中须同时加隐藏参数 `--allow-key-override`，否则 `gpilot update` 报错拒绝 |
| `GPILOT_SIGNING_KEY_FILE` | `scripts/release/sign.mjs` 的签名私钥 |
| `GPILOT_LIVE` | 设为 `1` 才运行对真实平台 / 知识库的**只读**在线测试（`pnpm test:live`） |
| `GPILOT_LIVE_URL`、`GPILOT_LIVE_USER`、`GPILOT_LIVE_PASSWORD`、`GPILOT_LIVE_CREDENTIAL_REF`、`GPILOT_LIVE_SYSTEMS`、`GPILOT_LIVE_DATASOURCES`、`GPILOT_LIVE_REPORT`、`GPILOT_LIVE_SAMPLE`、`GPILOT_LIVE_CAPTCHA`、`GPILOT_LIVE_CAPTCHA_DIR` | 在线测试的平台地址、账号、密码来源、范围、报告位置、抽样数与验证码（见 `test/live/platform.test.ts` 顶部说明与 `scripts/live-captcha.ts`） |
| `GPILOT_KB_URL`、`GPILOT_KB_KEY`、`GPILOT_KB_PROJECT` | `scripts/snapshot-kb.ts` 与知识库在线测试 |
| `GPILOT_TEST_MYSQL_URL`、`GPILOT_TEST_PG_URL` | 只读数据库 Provider 对真实容器的测试 |
| `GPILOT_BIN_TEST` | 设为 `1` 时运行单文件产物的集成测试 |
| `GPILOT_UPDATE_RECORDING` | 设为 `1` 时重新生成沙箱录制夹具 |
