---
outline: [2, 3]
---

# 新建项目与拉取方式

一个**项目**对应一个谷神平台环境（开发或测试）的一部分子系统：GuthonPilot 把平台上的页面、服务组件、过程函数等源码拉取到项目文件夹的 `src/` 里，AI 再在这些文件上读懂、修改、校验。

新建项目时要选**源码从哪里拉取**。本页说明三种拉取方式怎么选、新建时会问什么、怎样只拉取一部分对象，以及数据库方式、SVN 方式第一次使用前要做的“映射”准备。

## 三种拉取方式 {#modes}

| 拉取方式 | 适用 | 能不能写回平台 | 需要什么 |
| --- | --- | --- | --- |
| **平台接口**（`api`） | 平台 2.0 及以上（推荐） | **能**：经过本地校验、你确认后推送回平台 | 平台账号、密码，登录时输入验证码 |
| **平台主数据库**（`db`） | 老版本平台，如 1.5（没有可用的开发接口） | **不能**，只读 | 主数据库的地址与账号（建议只读账号）；第一次使用前要准备“数据库映射” |
| **SVN 仓库**（`svn`） | 平台停用 SVN 之前的老项目 | 默认只读；[开启提交](#svn-commit)后可以提交回 SVN 仓库 | SVN 仓库地址与账号；电脑上要装 `svn` 命令行工具；第一次使用前要准备“路径映射” |

怎么选：

- 平台是 2.0 及以上版本 → 选 **平台接口**。这是唯一能把修改写回平台的方式。
- 平台是 1.5 这类老版本 → 选 **平台主数据库**。只用来拉取源码给 AI 阅读、解释、参考。
- 想参考老项目在 SVN 中的历史源码 → 选 **SVN 仓库**。

::: info 数据库方式只读，SVN 方式默认只读
数据库方式**不会写数据库，也不会把任何修改写回平台**：只执行经过只读校验的单条 SELECT。SVN 方式默认只做检出与更新；[开启提交](#svn-commit)后，才会在你确认之后把修改提交回 SVN 仓库。AI 仍然可以在本地 `src/` 里改代码、做本地校验，但推送会被拒绝，提示“数据库与 SVN 方式只读：不能写回平台。修改请在平台中完成，或改用接口方式（平台 2.0 及以上）”。
:::

## 新建项目 {#new}

三个入口，问的内容相同，任选一个：

### 在 VS Code 侧边栏新建（推荐）

点侧边栏 **GuthonPilot → ＋ 新建项目**，填写表单：项目名称与平台、源码从哪里拉取、拉取范围，点 **创建项目**。每个字段的说明见 [在 VS Code 中使用 · 新建项目](/guide/vscode#new-project)。

### 在安装向导中新建

安装时“第一个项目”选“真实平台（开发或测试环境）”，向导会接着问下面这些问题。

### 在终端里逐项回答 {#wizard}

::: details 命令行方式：gpilot new 的问答
在终端执行 `gpilot new <项目名>`，只写项目名、不带 `--url` 时，会逐项提问（用方向键选择、回车确认；勾选列表用空格勾选）：

| 顺序 | 问题 | 说明 |
| --- | --- | --- |
| 1 | 源码从哪里拉取？ | “平台接口（推荐，平台 2.0 及以上；可推送回平台）”“平台主数据库（老版本平台，如 1.5；只读）”“SVN 仓库（停用 SVN 之前的老项目；只读）” |
| 2 | 平台地址（如 http://dev.example.com:8080） | 必须以 `http://` 或 `https://` 开头。数据库 / SVN 方式下只用于显示与链接 |
| 3 | 接口方式：平台账号、平台密码（<账号>） | 密码只存进系统凭据库；可直接回车不填，登录时再输入 |
|   | 数据库方式：主数据库地址（主机:端口/库名，如 192.168.2.107:3306/basicdata_jssg）、数据库账号（建议使用只读账号）、数据库密码（只保存在系统凭据库，不写入任何文件） | 默认按 MySQL 连接；PostgreSQL 可写成 `postgresql://主机:端口/库名` |
|   | SVN 方式：SVN 仓库地址、SVN 账号（匿名访问可留空）、SVN 密码（只保存在系统凭据库） | 账号留空时不问密码 |
| 4 | 子系统编码（多个用逗号分隔） | 必填 |
| 5 | 数据源编码（逗号分隔，可留空） | 只有数据库 / SVN 方式问。数据库方式一般留空（关联的数据源自动纳入）；SVN 方式见 [拉取范围](#scope) 中的提醒 |
| 6 | 拉取哪些类型的对象？（空格勾选，回车确认） | 默认全选 |
| 7 | 只拉取名称或编码匹配的对象（* 为通配符，逗号分隔；留空表示全部） | 可回车跳过 |
| 8 | 不拉取名称或编码匹配的对象（* 为通配符，逗号分隔；可留空） | 可回车跳过 |
| 9 | 环境（不提供生产环境） | `dev` 或 `test` |

创建后会显示项目位置、拉取方式和下一步，例如数据库方式：

```text
已创建项目 jssg：~/GuthonPilot/projects/jssg
拉取方式：平台主数据库（只读：只拉取源码，不写数据库、不写回平台）
已保存到系统凭据库（gpilot/jssg/db/reader）
下一步：执行 gpilot pull 拉取源码（数据库方式首次使用前，先执行 gpilot db probe 检查映射）
```

不想逐项回答时，把所有内容写成参数（全部选项见 [CLI 参考 · gpilot new](/reference/cli#new)）：

```bash
# 数据库方式：密码先放进环境变量，再用 --db-password-env 指定变量名
gpilot new jssg --source db --url http://192.168.2.107:8080 --db 192.168.2.107:3306/basicdata_jssg \
  --db-user reader --db-password-env JSSG_DB_PWD --systems SYS-A --datasources DS-A --env test
```

`gpilot new` 只创建项目；要让 AI 客户端能用，再在 VS Code 侧边栏点 **接入 AI 客户端**，或执行 `gpilot -w <项目> setup --clients <客户端>`。
:::

新项目建在**项目目录**下（默认 `<安装目录>/projects/<项目名>`）。项目目录可以改，见 [修改安装目录与项目目录](/guide/install#change-dirs)。所有项目可以在 VS Code 侧边栏的项目列表中看到，命令行用 `gpilot projects`。

## 接口方式 {#api}

创建后第一次拉取前要登录（输入密码和验证码）：在 VS Code 中点 **拉取源码**，按提示点 **在终端登录**；命令行执行 `gpilot login`，再 `gpilot pull`。登录、拉取、`src/` 的布局与只读内容，详见 [连接真实平台（接口方式）](/guide/real-platform)。

平台版本低于 2.0.0（或日期版本低于 202611101305）时，接口方式也只开放只读能力。

## 数据库方式拉取 {#db}

### 直接就能拉取：内置的标准主库映射

平台把页面、服务组件、过程函数等存在主数据库的哪张表、哪一列，由一份**数据库映射**来描述：每种对象一条只读的 SELECT 查询。

内置的映射名为 `guthon-1.5`，对应谷神**标准主库**的表：

| 对象 | 主库中的表 |
| --- | --- |
| 页面、服务组件 | `gd_module_page`（页面内容在 `XML` 列，其中类型为 0 的是服务组件） |
| 过程函数 | `gd_procedure`、`gd_procedure_script` |
| 系统脚本 | `gd_system_script` |
| 表 | `gd_tables`、`gd_tables_field` |
| 视图 | `gdp_tables_views` |
| 单据类型 | `gd_bill_type` |
| 子系统与数据源 | `gd_system` |

所以新建好数据库方式的项目后，**直接点“拉取源码”即可**（命令行是 `gpilot pull`）。几点说明：

- 只拉取**已签入**且没有错误标记的页面与过程函数（还在签出中、从未签入过的不拉取）。
- 子系统关联的数据源会**自动纳入范围**：过程函数、表、视图不需要你再单独填“数据源编码”。
- 这份映射的表名、列名来自公开资料，**还没有在真实的主库上运行过**。如果你的主库结构不同，对应的那一类对象会被跳过，拉取结果里会写明，例如：

  ```text
  拉取完成：新增 812，更新 0，未变 0，冲突 0
  有 1 项被跳过（<类型>:* 表示这一类对象的查询在主库上失败，通常是表或列与映射不同；其余是内容无法转换的对象）：
    view:*: Table 'basicdata_jssg.gdp_tables_views' doesn't exist
  ```

  其余类型照常拉取。个别页面的内容无法转换时，也只跳过那一个页面并列出原因。遇到这两种情况，请按下面的办法把报告发给维护者。

### 不知道子系统编码？先看一眼主库

新建项目时要填“子系统编码”。不清楚有哪些子系统时，可以先随便填一个建好项目，然后：

- **VS Code**：在项目列表中该项目下点 **检查数据库映射**。完成后会自动打开报告，并提示“已生成表结构报告：N 张表，N 张疑似存放源码。”
- **命令行**：在项目目录执行 `gpilot db probe`：

  ```text
  已生成表结构报告 ~/GuthonPilot/projects/jssg/db-probe.md：共 N 张表 / 视图，N 张疑似存放源码。把它发给维护者，或按报告填写数据库映射
  ```

报告 `db-probe.md` 的末尾有一张**子系统**表（编码、ID、名称、数据源）。把需要的“编码”填进项目的拉取范围（VS Code 点 **拉取范围**，或 `gpilot scope --systems 编码1,编码2`），再拉取。范围里写子系统编码或子系统 ID 都可以。

报告的其余部分是主库的表结构——表名、列名、类型、注释；它**不读任何数据行，不含业务数据**。看起来存放源码的表标有 ★。

::: details 加 --samples：附带几行样例
`gpilot db probe --samples` 会对标 ★ 的表额外取前 3 行的短列（每个值截断到 40 个字符，跳过名字像密码、密钥的列）。**这会包含少量真实数据**：发给别人之前请先打开检查。`--out <目录>` 可以把报告写到别的目录。
:::

### 拉取结果里有“被跳过”的项怎么办

- **最省事**：把 `db-probe.md` 和拉取时显示的跳过原因发给 GuthonPilot 维护者（按 [如何提交问题](/qa/report) 提交），说明平台版本。维护者据此修正内置映射。
- **自己改**：熟悉 SQL 的话，复制一份映射按你的主库修改，见下一节。

### 映射文件的格式（主库结构不同时才需要）

映射是一个 JSON 文件：

| 字段 | 说明 |
| --- | --- |
| `name` | 映射的名字（任取） |
| `description` | 说明（可选） |
| `platformVersion` | 平台版本（可选，只用于显示） |
| `calibrated` | 映射是否可用。自己写的映射填好后改成 `true`，否则拉取会被拒绝并提示先运行 `gpilot db probe` |
| `datasources` | 可选。一条列出子系统的查询，列别名 `system_code`（子系统编码）、`system_id`、`system_name`、`datasource_code`（关联的数据源）。有它时，范围内子系统的数据源自动纳入拉取范围 |
| `objects` | 每种对象一条：`{ "type": 对象类型, "sql": 只读查询, "shape": 形态 }`，`shape` 可省略 |

`type` 取 `page`（页面）、`svc`（服务组件）、`proc`（过程函数）、`table`（表）、`view`（视图）、`script`（系统脚本）、`menu`（菜单）、`param`（模块参数）、`billtype`（单据类型）、`combo`（下拉组件）。不需要的类型不写即可。

每条查询的结果列用**固定的别名**：

| 列别名 | 必需 | 含义 |
| --- | --- | --- |
| `owner` | 是 | 归属：页面、服务组件、系统脚本、菜单、模块参数、单据类型、下拉组件填**子系统编码**；过程函数、表、视图填**数据源编码** |
| `object_key`（或 `key`） | 是 | 平台主键，例如页面编码、表名；过程函数是“过程编码.函数编码”。`key` 在 MySQL 中是保留字，建议用 `object_key` |
| `content` | 是 | 源码，与接口方式下载的内容同一格式：页面为模块 XML，过程函数、服务组件为脚本 |
| `name` | 否 | 显示名称，缺省用 `key` |
| `version` | 否 | 版本号或最后修改时间。没有时用内容哈希，增量拉取照样可用 |
| `product_content` | 否 | 产品层（被继承）的内容。本层 `content` 为空时正文用它；否则记为元数据 |
| `meta_*` | 否 | 其余元数据，去掉 `meta_` 前缀后保存，如 `meta_procedureId` → `procedureId`。过程函数的 `meta_alias`（过程包别名）用于解析调用关系 |

缺少 `owner`、`key` 或 `content` 的行会被跳过。查询的要求：

- 每条只能是**一条 SELECT**，末尾不要加分号；不能有 `${…}` 拼接、`SELECT … INTO`、加锁读取，也不能出现 `SET`、`UPDATE` 等写入类关键字。不符合时报“只读 SQL 校验未通过：…”并说明原因。
- `shape`（形态）决定结果行怎样变成对象的内容：

  | `shape` | 用途 |
  | --- | --- |
  | 省略（`text`） | `content` 列原样作为内容（过程函数、系统脚本） |
  | `page-json` | `content` 是主库里的页面 JSON：其中 `pageType` 为 0 的自动识别为服务组件，其余转换成页面格式 |
  | `grouped-json` | 一个对象有多行（如表的各个字段）：`h_*` 列是对象本身的属性，`f_*` 列组成 `fields` 列表；列名由下划线转成驼峰（`f_field_id` → `fieldId`） |
  | `row-json` | 一行一个对象，`f_*` 列组成内容（如单据类型） |
  | `view-sql` | `content` 是视图的 SQL |

- 想看内置映射的完整写法，可参考安装目录下 `.gpilot/assets-…/assets/db-profiles/guthon-1.5.json`。
- 每条查询最多取 200000 行；超出时提示“… 类对象的查询结果超过行数上限，请在映射中加条件或用拉取范围缩小”，可以在 SQL 里加 `WHERE` 条件。

下面是一个**完整示例**。注意：**表名、列名都是虚构的**，只用来演示写法；真实的表名请以你的 `db-probe.md` 为准。

```json
{
  "name": "jssg-1.5",
  "description": "示例：按 db-probe.md 填写的 1.5 平台映射（表名、列名为虚构）",
  "platformVersion": "1.5",
  "calibrated": true,
  "objects": [
    {
      "type": "page",
      "sql": "SELECT p.sys_code AS owner, p.page_code AS object_key, p.page_name AS name, p.module_xml AS content, p.update_time AS version FROM demo_page p WHERE p.page_type = 'page'"
    },
    {
      "type": "svc",
      "sql": "SELECT p.sys_code AS owner, p.page_code AS object_key, p.page_name AS name, p.service_script AS content, p.update_time AS version FROM demo_page p WHERE p.page_type = 'service'"
    },
    {
      "type": "proc",
      "sql": "SELECT f.ds_code AS owner, CONCAT(f.proc_code, '.', f.fun_code) AS object_key, f.fun_name AS name, f.fun_script AS content, f.update_time AS version, f.proc_code AS meta_procedureId FROM demo_proc_fun f"
    }
  ]
}
```

### 让项目使用这份映射

1. 把文件保存到**项目文件夹**里，例如 `~/GuthonPilot/projects/jssg/db-mapping.json`。
2. 告诉项目用它，任选一种：
   - 新建项目时：VS Code 表单的“映射”一栏填 `db-mapping.json`；命令行用 `gpilot new … --db-profile db-mapping.json`。
   - 已有项目：用文本编辑器打开项目里的 `.pilot/project.json`，在 `provider` 中加一行 `"dbProfile": "db-mapping.json"`（路径相对项目文件夹）：

     ```json
     "provider": {
       "kind": "db",
       "baseUrl": "http://192.168.2.107:8080",
       "username": "reader",
       "credentialRef": "gpilot/jssg/reader",
       "dbProfile": "db-mapping.json"
     }
     ```

3. 确认映射里的 `calibrated` 是 `true`，然后在 VS Code 中点 **拉取源码**（或执行 `gpilot pull`）。某一类对象的查询失败时只跳过那一类，并在结果里说明。

拉取结果不对（例如对象归到了错误的子系统、内容为空）时，改映射里的 SQL 再拉取即可。欢迎把核对好的映射一并发给维护者，让其他人直接受益。

::: tip 数据库方式需要登录吗
不需要登录平台，也没有验证码。命令行执行 `gpilot login` 只检查能否连上数据库，例如“已连接平台主数据库（账号 reader，映射 1.5）。数据库方式只读，不需要登录平台”。数据库密码保存在系统凭据库，引用名为 `gpilot/<项目>/db/<账号>`。
:::

## SVN 方式拉取 {#svn}

### 先装好 svn 命令行工具

SVN 方式调用电脑上的 `svn` 命令。没有时会提示：“找不到 svn 命令：SVN 方式需要先安装 Subversion 命令行工具（Windows 可装 TortoiseSVN 并勾选 command line client tools）”。Windows 安装 TortoiseSVN 时，在组件列表里把 **command line client tools** 改为安装。

拉取时，仓库被检出到项目的 `.pilot/svn/` 里（之后增量更新），再按“路径映射”识别出哪些文件是页面、哪些是过程函数。SVN 密码经标准输入交给 `svn`，不会出现在命令行里。

### 和数据库方式一样，要先准备路径映射

仓库的目录结构没有统一规范，内置的路径映射 `default` 也还是空的（`calibrated: false`），拉取会被拒绝，提示“SVN 映射 default 还没有按真实仓库校准，暂时不能导入：先运行 gpilot svn probe 查看仓库目录结构，再按结构填写映射（见教程“SVN 方式拉取”）”。

1. **查看仓库结构**：VS Code 侧边栏目前没有对应按钮，请在项目目录打开终端执行：

   ```bash
   gpilot svn probe
   ```

   ```text
   已生成仓库结构报告 ~/GuthonPilot/projects/old-wms/svn-probe.md：共 N 个文件、N 个目录
   ```

   它只用 `svn list` 列出文件清单（不检出），按目录汇总文件数、扩展名和最多 3 个示例文件名。`--out <目录>` 可以写到别的位置。
2. **发给维护者**（[如何提交问题](/qa/report)），或按下面的格式自己写路径映射。

### 路径映射的格式

| 字段 | 说明 |
| --- | --- |
| `name` | 映射的名字 |
| `calibrated` | 填好并核对后改成 `true` |
| `rules` | 每条规则：`{ "type": 对象类型, "pattern": 路径正则 }` |

`pattern` 匹配**相对仓库根目录、以 `/` 分隔**的文件路径，必须带两个命名分组：`(?<owner>…)`（子系统或数据源编码）和 `(?<key>…)`（平台主键），可选 `(?<name>…)`（显示名称）。一个文件按第一条匹配的规则识别；都不匹配的文件忽略。在 JSON 里反斜杠要写两遍（`\\.`）。

示例（目录结构为虚构）：

```json
{
  "name": "old-wms-svn",
  "calibrated": true,
  "rules": [
    { "type": "page", "pattern": "^(?<owner>SYS-[^/]+)/pages/(?<key>PG-[^/.]+)\\.xml$" },
    { "type": "proc", "pattern": "^(?<owner>DS-[^/]+)/procs/(?<key>[^/]+)\\.gss$" }
  ]
}
```

保存到项目文件夹（例如 `svn-mapping.json`），再在 `.pilot/project.json` 的 `svn` 段中加 `"profile": "svn-mapping.json"`：

```json
"svn": {
  "url": "svn://svn.example.com/old-wms/trunk",
  "username": "zhangsan",
  "credentialRef": "gpilot/old-wms/svn/zhangsan",
  "profile": "svn-mapping.json"
}
```

然后点 **拉取源码**（或 `gpilot pull`）。SVN 方式不需要登录平台。

### 把修改提交回 SVN 仓库 {#svn-commit}

SVN 方式默认只读。要让 GuthonPilot 能提交，新建项目时勾选 **允许把修改提交回 SVN 仓库**（命令行加 `--svn-write`），或在 `.pilot/project.json` 的 `svn` 段中加 `"write": true`（路径映射必须已校准）。

开启后，改代码和上传的操作与接口方式完全一样，见 [自己改代码并上传](/guide/vscode#changes)：

1. 在 VS Code 里改文件，“本地修改”面板里会列出改过的对象。
2. 点 **审阅并上传**，GuthonPilot 先在本地校验，再弹出确认框。
3. 点 **确认上传** 后，每个对象提交一次（`svn commit` 只提交这一个文件），提交说明默认是 `GuthonPilot: <对象标识>`，可以用 `svn.commitMessage` 改，例如 `"[WMS] {id}"`。
4. 提交后会更新工作副本并核对内容。

| 你想做的事 | 怎么做 |
| --- | --- |
| **撤回还没提交的修改** | “本地修改”面板里在对象上点右键 → **放弃本地修改**（文件还原成上次拉取的内容） |
| **撤回已经提交的修改** | 让 AI 执行“回退上一次推送”，或终端执行 `gpilot sync rollback <计划号> --task <任务号>`：把提交前的内容再提交一次（仍要你确认）。不会改写 SVN 历史 |
| **别人也改了同一个文件** | 先点 **拉取源码**。改的不是同一处时自动合并；改了同一处时“本地修改”面板显示冲突，由你选保留本地还是采用仓库内容。没有先拉取就上传时，GuthonPilot 发现仓库内容已变会拒绝提交，并提示先拉取 |

::: warning 提交的限制
- 只能修改仓库里已有的文件，**不能新建对象**（文件路径无法从映射反推）；新对象请先在仓库里建好文件再拉取。
- 提交被仓库拒绝（文件过期、提交钩子不通过、没有权限）时不会重试，本地修改保留。网络中断等情况下结果可能“未知”，用 **回读判定** 确认，不要重复上传。
- GuthonPilot 用项目里 `.pilot/svn/` 这份工作副本提交，请不要手工改这个文件夹里的文件。
- 提交功能用模拟的 svn 做过完整测试，**还没有在真实 SVN 仓库上验证**。第一次使用请先挑一个不重要的文件试一次。
:::

## 拉取范围：只拉取一部分对象 {#scope}

范围决定拉取哪些对象，新建项目时设置，之后随时可改：

| 范围 | 说明 |
| --- | --- |
| **子系统** | 必填，至少一个，如 `SYS-WMS` |
| **数据源** | 额外纳入的共享数据源编码 |
| **对象类型** | 页面、服务组件、过程函数、表、视图、系统脚本、菜单、模块参数、单据类型、下拉组件；默认全部 |
| **只拉取匹配** | 名称模式，逗号分隔；留空表示全部 |
| **不拉取匹配** | 名称模式，逗号分隔；可留空 |

名称模式的规则：

- 匹配对象的 **ObjectId**（如 `proc:DS-WMS/PR-WMS-STOCK.stockIn`）、其中的**平台编码**（ObjectId 斜杠后面的部分，如 `PR-WMS-STOCK.stockIn`、`PG-WMS-INBOUND-LIST`）**或对象名称**（如“入库过账”），任一匹配即算匹配；
- `*` 匹配任意字符，不区分大小写；模式要匹配整个编码或整个名称，所以按前缀筛选写 `PG-WMS-*`，按名称中的字筛选写 `*入库*`；
- 同时命中“只拉取”和“不拉取”时，**以“不拉取”为准**。

例如“只拉取 `*入库*`，不拉取 `*测试*`”：名称含“入库”的对象都拉取，但其中名称含“测试”的不拉取。

::: warning SVN 方式要填数据源编码
接口方式和数据库方式（内置映射）下，子系统关联的数据源会自动纳入，过程函数、表、视图不用另填。SVN 方式拿不到这层关系：只有**写在“数据源”里**的数据源，其下的过程函数、表、视图才会被拉取。
:::

**修改范围：**

- VS Code：项目下点 **拉取范围**，改好后点 **保存范围**，可以接着点 **现在拉取**。
- 命令行：`gpilot scope` 查看当前范围；带参数修改，例如 `gpilot scope --types page,proc --include "*入库*"`（全部选项见 [CLI 参考 · gpilot scope](/reference/cli#scope)）。

改范围后，**范围外已经拉到本地的文件会保留**，只是之后不再更新；也不会因此被当成“平台上已删除”。新范围在下一次拉取时生效。

## 接下来

- 接口方式的登录、拉取与 `src/` 布局：[连接真实平台（接口方式）](/guide/real-platform)
- 配置文件中对应的字段：[配置文件 · project.json](/reference/config#project-json)
- 常见问题：[老版本平台怎么拉取源码？](/qa/#old-platform)
