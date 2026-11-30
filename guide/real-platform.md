# 连接真实平台

本页说明如何用**平台接口**方式把 GuthonPilot 连到谷神的**开发或测试环境**：新建项目、保存密码、登录（验证码）、拉取对象，以及 `src/` 下的文件怎么组织。更习惯图形界面的，可以在 [VS Code 侧边栏](/guide/vscode#new-project) 中新建项目；老版本平台（如 1.5）或 SVN 老项目见 [新建项目与拉取方式](/guide/pull-modes)。

::: danger 只用于开发、测试环境
项目的 `environment` 只能是 `dev`、`test` 或 `sandbox`。没有生产环境选项（`--env prod` 会报 `INVALID_INPUT: 参数无效：--env prod`）。请确认地址确实是开发或测试环境。
:::

::: warning 真实平台的接口尚未校准
平台开发接口没有公开契约。登录、拉取、保存按参考实现观察到的行为实现；新建过程包、表、视图、菜单的接口是**假设**（见 [新建对象](/guide/create)）。在真实环境录制校准（M3）之前，建议先做只读核对，见 [真实环境录制与校准](/guide/real-environment)。
:::

## 1. 新建项目

交互式：

```bash
gpilot setup
```

向导中选择“真实平台（开发或测试环境）”，输入项目名，在“源码从哪里拉取？”中选“平台接口”，再依次输入平台地址、账号、密码、子系统编码（直接回车表示全部子系统）、对象类型与名称范围（可直接回车）、环境（dev / test）。也可以执行 `gpilot new <项目名>` 只回答新建项目的问题（见 [新建项目与拉取方式](/guide/pull-modes#wizard)）。

非交互式：

```bash
export DEVPW='<你的密码>'
gpilot new dev1 --url http://dev.example.com:8080 --username zhangsan --systems SYS-A,SYS-B --env dev --password-env DEVPW
unset DEVPW
```

| 参数 | 说明 |
| --- | --- |
| `--url` | 平台地址（项目根地址） |
| `--username` | 平台账号 |
| `--systems` | 子系统编码，多个用逗号分隔。可不写，不写表示这个账号能看到的全部子系统 |
| `--env` | `dev` / `test`（默认 `dev`） |
| `--password-env <VAR>` | 从这个环境变量读取密码并存入系统凭据库；不给则登录时再问 |

真实输出（这台机器没有可用的凭据库）：

```text
已创建项目 dev1：~/GuthonPilot/projects/dev1
系统凭据库不可用：请设置环境变量 GPILOT_CRED_GPILOT_DEV1_ZHANGSAN 保存平台密码（不会落盘）
下一步：在项目目录执行 gpilot login（需要验证码），再执行 gpilot pull
```

生成的 `.pilot/project.json`：

```json
{
  "version": 1,
  "name": "dev1",
  "environment": "dev",
  "provider": {
    "kind": "api",
    "baseUrl": "http://dev.example.com:8080",
    "username": "zhangsan",
    "credentialRef": "gpilot/dev1/zhangsan"
  },
  "scope": { "systems": ["SYS-A", "SYS-B"], "sharedDatasources": [] },
  "kbProjects": [],
  "permission": "local-dev",
  "validate": { "saveProbe": false, "allowWarnings": false }
}
```

密码不在这个文件里，只有引用名 `credentialRef`。配置的每个字段见 [配置文件](/reference/config)。

::: tip gpilot new 不接入客户端
`gpilot new` 只创建项目目录。要让客户端能用，再执行一次 `gpilot setup --clients <客户端> --project dev1`。
:::

## 2. 范围：拉取哪些对象

拉取和写入的范围 = `scope.systems` 中的子系统 + 这些子系统关联的数据源 + `scope.sharedDatasources` 中显式列出的共享数据源。`scope.systems` 留空（`[]`）表示这个账号在平台上能看到的全部子系统及其数据源。范围外的对象不会被拉取，也不能写入（`SCOPE_DENIED`）。

需要共享数据源时，在 VS Code 侧边栏点该项目的 **拉取范围** 填“数据源编码”，或执行 `gpilot scope --datasources DS-COMMON`，或直接编辑 `project.json`：

```json
"scope": { "systems": ["SYS-A"], "sharedDatasources": ["DS-COMMON"] }
```

还可以按对象类型和名称只拉取一部分，见 [拉取范围](/guide/pull-modes#scope)。

## 3. 登录

```bash
cd ~/GuthonPilot/projects/dev1
gpilot login
```

1. 凭据库（或 `GPILOT_CRED_*`）中没有密码时，提示输入“平台密码（zhangsan）”。
2. 取验证码图片，保存到运行目录下的 `captcha.<扩展名>`（如 `/tmp/gpilot-<uid>/captcha.png`），提示“验证码（图片已保存到 …）”。打开图片，输入验证码。
3. 成功后显示账号与平台版本（下面是沙箱中的实际输出）：

```text
登录成功：dev01，平台版本 2.0.0@202611101305
```

平台版本低于门槛时末尾会多一句“（版本过低，只开放只读能力）”。

要点：

- 会话（Cookie）**只保存在守护进程内存中**，不写盘，不出现在日志与工具返回里。
- 守护进程退出（空闲 30 分钟、`gpilot daemon stop`、重启电脑）或会话过期后，需要重新 `gpilot login`。沙箱的会话有效期是 30 分钟；真实平台以平台设置为准。
- 已知验证码时可以直接 `gpilot login --captcha <验证码>`（沙箱固定为 8888）。
- Agent 不会、也不应该索要你的密码；会话过期时它会请你在终端执行 `gpilot login`。

## 4. 拉取

```bash
gpilot pull          # 增量：按每个对象的 versionMac 跳过未变化的对象
gpilot pull --full   # 全量：重新读取全部对象
```

```text
$ gpilot pull
拉取完成：新增 0，更新 0，未变 59，冲突 0
```

增量拉取时，按 versionMac 跳过的对象计入“未变”。

平台没有“某时间之后修改”的查询，所以增量拉取是“取全量清单，再按 `versionMac` 跳过未变对象”。本地有修改、平台也有变化的对象会做三方合并，见 [冲突、恢复与回退](/guide/recovery)。

拉取时 GuthonPilot 同时更新基线（`.pilot/baseline/`）和索引。

## 5. `src/` 的布局

```text
src/<系统或数据源>/<类型目录>/<中文名称>.<平台主键>.<扩展名>
```

子系统下的对象（页面、服务组件、系统脚本、模块参数、菜单）放在子系统目录；数据源下的对象（过程函数、表、视图、单据类型）放在数据源目录。拉取 WMS 样例后的真实结构（节选）：

```text
src/
  DS-WMS/
    procs/
      入库过账.PR-WMS-STOCK%2EstockIn.gss
      查询可用数量.PR-WMS-STOCK%2EgetAvailQty.gss
      生成单据号.PR-WMS-COMMON%2EgenBillNo.gss
    tables/
      库存.WMS_STOCK.table.yaml
    views/
      库存汇总.V_WMS_STOCK_SUMMARY.view.xml
    billtypes/
      入库单.WMS_INBOUND.billtype.yaml          # 只读
  SYS-WMS/
    pages/
      物料编辑.PG-WMS-SKU-EDIT.page.yaml
      物料编辑.PG-WMS-SKU-EDIT.page/          # 伴随目录：页面拆出的脚本
        page/onOpenScript.js
        page/super.onOpenScript.js            # 产品层（继承）脚本，只读
        inputForm/onLoadSuccessScript.js
        save/onClickScript.js
        save/beforeSaveScript.gss
    services/
      入库单审核.PG-WMS-SVC-INBOUND-AUDIT.gss
    scripts/
      仓储公共脚本.common.js
    params/
      库存规则.WMS-STOCK-RULE.param.yaml
    menus/
      入库单.MK-WMS-INBOUND-BILL.menu.yaml
  _/
    combos/
      仓库下拉.WMS_WAREHOUSE_SEL.combo.yaml     # 只读
```

| 类型 | 目录 | 扩展名 | ObjectId 示例 |
| --- | --- | --- | --- |
| 过程函数（一个函数一个文件） | `procs/` | `.gss` | `proc:DS-WMS/PR-WMS-STOCK.stockIn` |
| 服务组件 | `services/` | `.gss` | `svc:SYS-WMS/PG-WMS-SVC-INBOUND-AUDIT` |
| 页面 | `pages/` | `.page.yaml` + 伴随目录 | `page:SYS-WMS/PG-WMS-SKU-EDIT` |
| 系统脚本（前端 JavaScript） | `scripts/` | `.js` | `script:SYS-WMS/common` |
| 表 | `tables/` | `.table.yaml` | `table:DS-WMS/WMS_STOCK` |
| 视图 | `views/` | `.view.xml` | `view:DS-WMS/V_WMS_STOCK_SUMMARY` |
| 模块参数 | `params/` | `.param.yaml` | `param:SYS-WMS/WMS-STOCK-RULE` |
| 菜单 | `menus/` | `.menu.yaml` | `menu:SYS-WMS/MK-WMS-INBOUND-BILL` |
| 单据类型（只读） | `billtypes/` | `.billtype.yaml` | `billtype:DS-WMS/WMS_INBOUND` |
| 下拉组件（只读） | `combos/` | `.combo.yaml` | `combo:_/WMS_WAREHOUSE_SEL` |

文件名的规则：

- 主键中的 `.` 写成 `%2E`（如 `PR-WMS-STOCK%2EstockIn`），文件名可以反查 ObjectId。
- 文件名中的非法字符替换为 `_`；重名对象会得到不同的文件名。
- 页面的事件脚本拆到**伴随目录**（主文件名去掉最后一段扩展名，如 `X.KEY.page.yaml` → `X.KEY.page/`）：前端脚本 `.js`、服务端脚本 `.gss`、SQL `.sql`。YAML 里写的是相对路径，例如 `onOpenScript: page/onOpenScript.js`。
- `super.*` 文件是产品层（继承来的）脚本，只读。

页面 YAML（DSL v2）保留平台的键名和元素顺序，开头形如：

```yaml
dsl: 2
page:
  pageId: PG-WMS-SKU-EDIT
  pageType: 3
  pageAliasId: com.golden.wms.sku.edit
  isProduct: 0
  title: 物料
  pageEvents:
    onOpenScript: page/onOpenScript.js
  superPageEvents:
    onOpenScript: page/super.onOpenScript.js
  …
```

## 6. 哪些内容是只读的

| 内容 | 原因 |
| --- | --- |
| 单据类型、下拉组件 | 平台以只读表格提供 |
| 产品层（继承）对象：`meta.inherited` 的过程函数、服务组件、表、视图 | 产品层只读 |
| 页面中 `isProduct: 1` 的节点、`super*` / `prod*` 脚本 | 产品层节点；改动报 INH401 |
| 别人已签出的模块参数 | 推送时 `CHECKED_OUT_BY_OTHER` |
| `.pilot/` 下的一切 | 只由 gpilot 管理 |

页面上的产品层节点有例外：如果项目层存在对应的 `super*` 脚本，或项目层脚本中包含 `inherit();` / `@inherit();`，该项目层脚本可以修改。系统脚本的项目层可编辑。

## 7. 让 Agent 开始工作

在客户端中打开 `~/GuthonPilot/projects/dev1`，先问一个问题熟悉代码：

```text
/guthon-explain 子系统 SYS-A 里有哪些菜单？分别打开哪些页面？
```

接着看 [任务工作流](/guide/workflow)。
