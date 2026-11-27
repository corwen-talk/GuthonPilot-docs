# 只读数据库核对

验证阶段，有时需要直接看数据：库存是不是真的减了、流水有没有多写一条。给项目配置一个**只读**数据库连接后，Agent 可以在 `guthon_verify` 中附带只读查询，结果写进 `verify.md`。

这是可选功能；不配置也能正常验证。

## 支持的数据库

| 方言 | 状态 |
| --- | --- |
| MySQL（`mysql`） | 已实现，已对真实容器测试 |
| PostgreSQL（`postgresql`） | 已实现，已对真实容器测试 |
| Oracle（`oracle`）、SQL Server（`sqlserver`） | 配置可写，但调用时返回 `UNSUPPORTED`（驱动尚未实现） |

## 配置

在项目的 `.pilot/project.json` 中加 `database` 段（由你编辑）：

```json
{
  …
  "database": {
    "dialect": "postgresql",
    "host": "127.0.0.1",
    "port": 5432,
    "database": "wms",
    "username": "readonly",
    "credentialRef": "gpilot/wms/db",
    "schema": "public",
    "maxRows": 200
  }
}
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `dialect` | 是 | `mysql` / `postgresql` / `oracle` / `sqlserver` |
| `host`、`database`、`username` | 是 | 连接信息 |
| `port` | 否 | 端口 |
| `credentialRef` | 是 | 数据库密码在凭据库中的引用名 |
| `schema` | 否 | 模式名 |
| `maxRows` | 否 | 每条查询返回的行数上限，默认 500，最大 5000 |

单条查询的超时是 15 秒。

### 保存数据库密码

目前**没有** gpilot 命令把数据库密码写进凭据库。请用环境变量提供（引用名转大写、非字母数字换成 `_`）：

```bash
export GPILOT_CRED_GPILOT_WMS_DB='<只读账号的密码>'
gpilot daemon stop    # 让守护进程带上新的环境变量重新启动
```

或者用操作系统的凭据管理工具，以服务名 `guthon-pilot`、账号为 `credentialRef` 的值保存。没有找到密码时报“凭据库中没有数据库密码（credentialRef = …）”。

::: tip 请使用只读账号
GuthonPilot 自身有多层只读保证（见下文），但仍然建议数据库账号本身只有 SELECT 权限。会写数据的自定义函数只能靠只读事务兜底。
:::

## 在验证中使用

Agent 调用 `guthon_verify` 时带 `sql`（一条字符串，或最多 10 条的数组）：

```json
// guthon_verify
{ "taskId": "T20261127-02",
  "sql": [
    "select LOC_CODE, QTY from WMS_STOCK where WH_CODE = 'WH01' and SKU_CODE = 'SKU001' order by LOC_CODE",
    "select LOG_TYPE, LOC_CODE, CHANGE_QTY from WMS_STOCK_LOG where BILL_NO = 'YK001'"
  ] }
```

查询结果写进 `verify.md` 的“只读 SQL 核对”一节，供你对照验收标准判断。

没有配置 `database` 时：

```json
{ "code": "UNSUPPORTED", "message": "当前版本尚不支持：project.json database",
  "hint": "当前不支持或尚未配置（见 data / message 中的说明）；改用已支持的方式，或请用户补充配置" }
```

这表示**本项目没有配置数据库**，按上一节配置即可。

::: tip 查询中直接写值
`guthon_verify` 的 `sql` 只接受语句文本，不接受参数值。用 `#{名称}` 占位会报“缺少 SQL 参数”，请把要查的值直接写进条件。
:::

## 只读是怎么保证的

每条语句都要通过四层检查：

1. **词法层**：拒绝多条语句（分号拼接）、MySQL 可执行注释 `/*! … */`、优化器提示 `/*+ … */`、嵌套注释、美元符引号、`${…}` 文本拼接、字符串外的反斜杠等。
2. **关键字与函数黑名单**：拒绝会写入、加锁、等待、读文件或执行动态 SQL 的关键字与函数；拒绝 `SELECT … INTO`、`FOR UPDATE` / `FOR SHARE`、变量赋值 `:=`。
3. **语法解析**：用 node-sql-parser 解析，必须是单条 SELECT。否则报“只允许 SELECT 查询（语句类型：…）”。
4. **执行层**：强制行数上限与语句超时，并在只读事务中执行（MySQL `START TRANSACTION READ ONLY`；PostgreSQL `BEGIN READ ONLY` + `default_transaction_read_only`）。

驱动错误会被重建为统一错误并脱敏，数据库密码不会出现在返回与日志里。

## 不会做的事

- 不会用数据库写入任何数据，也不会把数据库当作同步平台对象的通道。
- 不提供生产库连接选项的“豁免”：项目本身就只能是 dev / test / sandbox 环境。
