---
outline: [2, 3]
---

# 诊断码参考

本地校验（`guthon_validate`，以及每次 `plan` 时自动执行的同一套管线）把发现的问题报告为**诊断**。本页列出全部诊断码，依据 `packages/validate/src/codes.ts` 与各检查的中文文案、`packages/gss`（GSS101–103）、`packages/pagedsl`（PAGE630、INH401）、`packages/provider-api`（PLT001），以及内置规则包 `assets/rules/builtin-rules.json`。

## 诊断格式 {#format}

```json
{
  "code": "GSS102",
  "severity": "error",
  "id": "proc:DS-WMS/PR-WMS-STOCK.writeLog",
  "range": { "line": 22, "col": 1, "endLine": 22, "endCol": 4 },
  "message": "#if 缺少对应的 #end",
  "source": "local"
}
```

| 字段 | 说明 |
| --- | --- |
| `code` | 诊断码 |
| `severity` | `error` \| `warning` \| `info` |
| `id` | 对象的 ObjectId |
| `range` | 可选：行列（脚本内的行号；页面脚本为伴随目录中该脚本文件的行号） |
| `nodePath` | 可选：页面节点路径 |
| `message` | 中文说明 |
| `rule` | 可选：启用该检查的规则编号（如 `BUILTIN-L1-01`） |
| `source` | `local`（本地校验）或 `platform`（平台保存时报出） |
| `fix` | 可选：修复建议 |

## 严重级别如何影响推送 {#severity}

| 级别 | 对计划的影响 |
| --- | --- |
| `error` | 计划被阻断，**不能放行** |
| `warning` | 默认同样阻断推送；项目设置 `validate.allowWarnings: true` 后不阻断 |
| `info` | 不阻断 |

任务进入 `validated` 状态要求 `validate.json` 中没有 error。

## 受规则控制的诊断码 {#gated}

带“受规则控制”的诊断码（STD701–705、NAM901、NAM902）只有在某条**已启用**的规则的 `lint` 字段列出它时才会报告，没有启用的规则就不报。规则来自知识库；未配置知识库时用内置规则包。报出的诊断带 `rule` 字段，指向启用它的第一条规则。

内置规则包（临时包，`provenance: provisional`）中带 `lint` 的规则：

| 规则 | 级别 | 适用 | lint |
| --- | --- | --- | --- |
| BUILTIN-L0-05 凭据不落盘、不外泄 | must | ALL | SEC951 |
| BUILTIN-L0-06 只修改项目范围内、可写的对象 | must | ALL | INH401 |
| BUILTIN-L0-08 先查后写：不臆造对象、字段与 API | must | ALL | API301、REF403 |
| BUILTIN-L1-01 循环内不访问数据库 | must | GSS、PROC、SVC | GSS206 |
| BUILTIN-L1-02 SQL 参数用 #{name} 绑定，不拼接字符串 | must | SQL、GSS、PROC、SVC | SQL503 |
| BUILTIN-L1-03 UPDATE / DELETE 必须带条件 | must | SQL、GSS、PROC、SVC | SQL505 |
| BUILTIN-L1-04 不使用 SELECT * | should | SQL、GSS、PROC、SVC | SQL506 |
| BUILTIN-L1-05 脚本中的 SQL 必须能被解析 | must | SQL、GSS、PROC、SVC | SQL501 |
| BUILTIN-L1-06 只调用 API 目录中存在的函数，参数个数要匹配 | must | GSS、PROC、SVC、PAGE | API301、API302 |
| BUILTIN-L1-07 服务端脚本与前端脚本的 API 不混用 | must | GSS、PROC、SVC、PAGE | GSS205 |
| BUILTIN-L1-08 变量先赋值再使用 | should | GSS、PROC、SVC | GSS201 |
| BUILTIN-L1-09 关键调用的返回值要处理 | should | GSS、PROC、SVC | GSS204 |
| BUILTIN-L1-10 事务内不调用外部服务 | should | GSS、PROC、SVC | GSS207 |
| BUILTIN-L1-11 跨对象调用使用平台的调用方式 | should | GSS、PROC、SVC | REF403、**STD704** |
| BUILTIN-L1-12 引用的表与字段必须存在 | must | SQL、GSS、PROC、SVC、PAGE | REF404 |
| BUILTIN-L1-13 命名与所在子系统保持一致 | should | ALL | **NAM901、NAM902** |
| BUILTIN-L1-14 页面 DSL 保持结构合法，只改需要改的节点 | must | PAGE | PAGE630 |
| BUILTIN-L1-15 表结构变更不破坏已有数据 | must | TABLE | TAB801 |
| BUILTIN-L1-16 菜单只指向已存在的页面 | must | MENU | REF403 |
| BUILTIN-L1-17 过程函数与服务组件遵守平台的返回、异常与表结构约定 | should | GSS、PROC、SVC | **STD701、STD702、STD703** |
| BUILTIN-L1-18 前端脚本使用 gUtil 的提示与日志接口 | should | PAGE | **STD705** |

因此**使用内置规则包时，全部受控诊断码都处于启用状态**。接入知识库后以知识库中生效规则的 `lint` 为准。非受控的诊断码不论规则如何都会报告，规则只是给它们附上 `rule` 编号。

## 诊断码一览 {#list}

“适用”列：proc 过程函数、svc 服务组件、page 页面（含页面中的服务端 / 前端脚本）、script 系统脚本、table 表、view 视图。

### GSS 语法（GSS101–103） {#gss-syntax}

由 Tree-sitter 文法与词法检查给出（`packages/gss`）。适用 proc、svc、page 的服务端脚本。

| 代码 | 级别 | 受控 | 含义 | 典型消息 | 怎么修 |
| --- | --- | --- | --- | --- | --- |
| GSS101 | error；未覆盖的语法为 warning | 否 | 语法错误 | “语法错误：此处不应出现 …”“语法错误：缺少 …”“未知指令 #xxx，是否想写 #yyy？”；warning：“无法识别的语法 …（本地文法未覆盖，请以平台保存结果为准）”“未知指令 …（本地文法未覆盖…）” | 按位置修正；warning 多半是本地文法未覆盖的写法，以平台保存结果为准 |
| GSS102 | error | 否 | 括号、引号、注释、语句块不配对 | “括号 ( 没有对应的 )”“多余的 )”“括号不配对 …”“字符串缺少结束引号 …”“块注释没有结束标记 */”“#if 缺少对应的 #end”“多余的 #end …” | 补齐或删除对应的符号 / `#end` |
| GSS103 | error | 否 | 非法位置的语句 | “#elseif 只能出现在 #if 语句块内”“… 不能出现在 #else 之后”“#catch 只能出现在 #try 语句块内”“#break 只能出现在 #foreach 或 #while 循环内”“#function 必须定义在脚本顶层…” | 调整语句位置 |

### GSS 语义（GSS201–207） {#gss-semantic}

适用 proc、svc、page。

| 代码 | 级别 | 受控 | 含义 | 怎么修 |
| --- | --- | --- | --- | --- |
| GSS201 | warning | 否 | 变量在赋值之前被使用（未用 `#set`、`#foreach`、`#catch` 或函数参数声明，也不是该脚本的隐含变量） | 先 `#set`；若是平台注入的隐含变量而被误报，见 [误报怎么办](/qa/#validation-false-positive)。参数元数据未知的过程函数不报 |
| GSS204 | warning | 否 | 查询 / 构造类调用的返回值没有被使用 | 把结果赋给变量或参与运算 |
| GSS205 | error | 否 | 前后端 API 混用：服务端脚本调了 `gUtil`、`self`、`$vm` 等前端对象，或前端脚本调了 `$vs.*` | 服务端用 `$vs.*`；前端用 `gUtil.request` 调服务组件 |
| GSS206 | warning | 否 | 循环内访问数据库（N+1 查询） | 在循环前一次查出，循环内做内存判断 |
| GSS207 | warning | 否 | 事务内调用外部服务（过程函数看 `isTran`，服务组件 / 页面看 `runInTran`） | 移到事务外，或用 `$vs.thread.run` 异步执行 |

### 平台 API（API301–302） {#api}

适用 proc、svc、page、script。依据内置 API 目录（见 [已知限制](/qa/known-issues#apicat)）。

| 代码 | 级别 | 受控 | 含义 | 怎么修 |
| --- | --- | --- | --- | --- |
| API301 | error | 否 | API 目录中没有该函数 | 用 `guthon_api_ref` 核对函数名 |
| API302 | error | 否 | 参数个数不匹配（“传入 N 个，可接受 …”） | 按签名修正参数 |

### 引用（REF403–404） {#ref}

| 代码 | 级别 | 受控 | 含义 | 适用 | 怎么修 |
| --- | --- | --- | --- | --- | --- |
| REF403 | error | 否 | 引用的过程函数（按过程包别名 + 函数 ID）、过程包、服务组件不存在，或调用了未定义的局部函数 `@name(…)` | proc、svc、page | 用 `guthon_search` 确认目标；局部函数先 `#function name(…)` 定义 |
| REF404 | error | 否 | 引用的表字段不存在 | proc、svc、page、view | 用 `guthon_read` 查表的 `columns` |

::: warning REF403 与同一任务中新建的过程函数
校验目前不认识尚未创建的过程函数草稿：调用新函数的代码会报 REF403。做法是分两次推送——先推送新函数，创建成功后再提交调用它的代码。见 [已知限制](/qa/known-issues#ref403-drafts)。
:::

### SQL（SQL501–506） {#sql}

检查传给 `$vs.dbTools.*` 等的 SQL 字符串与视图的 SQL。适用 proc、svc、page、view。

| 代码 | 级别 | 受控 | 含义 | 怎么修 |
| --- | --- | --- | --- | --- |
| SQL501 | error | 否 | SQL 无法解析；视图内容无法解析也报此码（“无法解析对象内容：…”） | 修正 SQL |
| SQL503 | warning | 否 | SQL 字符串拼接了运行期的值（注入风险） | 参数用 `#{name}` 绑定，条件片段用 `$vs.sqlHelper.*`；数字变量可能误报 |
| SQL505 | error | 否 | UPDATE / DELETE 没有 WHERE 条件 | 加条件 |
| SQL506 | warning | 否 | SELECT * | 列出需要的字段 |

### 规范（STD701–705） {#std}

全部**受规则控制**（见上文）。

| 代码 | 级别 | 含义 | 适用 | 怎么修 |
| --- | --- | --- | --- | --- |
| STD701 | warning | 过程函数声明为有返回值（`isReturn`），但脚本中没有 `#return(…)` | proc | 补 `#return`，或改元数据 |
| STD702 | warning | 空的 `#catch` 块吞掉异常 | proc、svc、page | 至少 `$vs.log.error` 记录或 `$vs.exception.throwException` 重新抛出 |
| STD703 | warning | 业务脚本中执行 DDL | proc、svc、page、view | 表结构变更在表设计中完成（经 TAB801 校验） |
| STD704 | warning | 跨对象调用的目标不是字符串常量，索引与影响分析无法追踪 | proc、svc、page | 直接写过程包别名与函数 ID |
| STD705 | warning | 前端脚本使用浏览器原生的 `alert` / `confirm` / `prompt` / `console` | page、script | 改用 gUtil 提供的提示与日志接口 |

### 命名（NAM901–902） {#nam}

全部**受规则控制**。

| 代码 | 级别 | 含义 | 适用 |
| --- | --- | --- | --- |
| NAM901 | warning | 新对象的 ID 命名：过程包应以 `PR-` 开头；函数 ID 字母或下划线开头、只含字母数字下划线、最长 81 字符；表或字段名字母开头、只含字母数字下划线。**只对新建对象检查** | proc、table、view |
| NAM902 | warning | 变量命名：不要给平台保留变量赋值；变量名应以小写字母或下划线开头（小驼峰） | proc、svc、page |

### 安全（SEC951） {#sec}

| 代码 | 级别 | 受控 | 含义 | 适用 | 怎么修 |
| --- | --- | --- | --- | --- | --- |
| SEC951 | error | 否 | 疑似硬编码的密码、密钥或令牌 | proc、svc、page、script | 从系统参数或模块参数读取 |

### 表结构（TAB801） {#tab}

对比表的基线结构与当前结构。适用 table。

| 情况 | 级别 | 消息 |
| --- | --- | --- |
| 删除字段 | error | “删除了字段 X：已有数据会丢失” |
| 改字段类型 | error | “字段 X 的类型由 … 改为 …：已有数据可能无法转换” |
| 缩小长度 / 精度 | error | “字段 X 的长度由 … 缩小为 …：已有数据可能被截断” |
| 改主键 | error | “主键由 … 改为 …” |
| 由可空改为不可空且无默认值 | warning | “字段 X 由可空改为不可空：已有空值的数据会导致变更失败” |
| 新增不可空且无默认值的字段 | warning | “新增字段 X 不允许为空且没有默认值：表中已有数据时无法添加” |
| 表定义无法解析 | error | “无法解析对象内容：…” |

这些 error 正是计划中标为“高风险”的 DDL。确需执行时只能修改设计（例如新增字段代替改类型），error 不可放行。

### 页面（PAGE630、INH401） {#page}

由页面 DSL 模块实现，作为内置检查接入。适用 page。

**PAGE630 页面结构**

| 情况 | 级别 |
| --- | --- |
| 页面缺 `pageId` / `pageType`；组件缺 `type`、缺 `id` 与 `guid`；按钮缺 `id`；字段缺 `fieldId` | error |
| 组件类型不在白名单内 | error |
| guid 重复 | error |
| 表结构已知时，字段不在数据源表中 / 引用的列不存在 | error |
| 字段类型不在白名单内、字段类型不适用于该组件 | warning |
| 表结构未知时，字段不在数据源中 | warning |

**INH401 修改继承层**（error）

| 情况 | 消息 |
| --- | --- |
| 修改产品层节点的属性 | “继承层（产品层）节点只读：… 的 … 被修改；请在项目层扩展（isProduct 为 0 的节点或含 inherit(); 的项目层脚本）” |
| 修改产品层脚本 | “产品层脚本 … 只读：…；请在对应的项目层脚本中用 inherit(); 引入后扩展” |
| 删除 / 移动产品层节点 | “继承层（产品层）节点不能删除 / 移动：…” |
| 在本地把节点标为产品层 | “不能在本地把节点标记为产品层（isProduct）：…” |

节点没有 `isProduct` 时继承最近祖先的值；产品层节点上的项目层脚本只有在存在对应 `super*` 脚本或含 `inherit();` / `@inherit();` 时才允许修改；任何 `super*` / `prod*` 内容的增删改都是违规。

### 平台报错（PLT001） {#plt}

| 代码 | 级别 | 来源 | 含义 |
| --- | --- | --- | --- |
| PLT001 | error | `platform` | 平台保存时报告的脚本 / 编译错误。`message` 为平台原文（已脱敏）；消息点名行号时带 `range`（列号未知时为 1）；页面内的服务端脚本还带 `nodePath` |

PLT001 出现在推送结果的 `items[].diagnostics` 中（启用保存探针时也会在校验中出现）。推送时引擎会把它与该对象的本地诊断比对：本地没报出的记为**缺口**，用 `gpilot validate --gaps` 查看、`gpilot learn suggest <gapId>` 生成规则建议，用来补强本地校验。

## 代码速查 {#quick}

| 代码 | 级别 | 受控 | 一句话 |
| --- | --- | --- | --- |
| GSS101 | error / warning | 否 | 语法错误 |
| GSS102 | error | 否 | 括号、引号、注释、语句块不配对 |
| GSS103 | error | 否 | 语句位置非法 |
| GSS201 | warning | 否 | 变量赋值前使用 |
| GSS204 | warning | 否 | 返回值未使用 |
| GSS205 | error | 否 | 前后端 API 混用 |
| GSS206 | warning | 否 | 循环内访问数据库 |
| GSS207 | warning | 否 | 事务内调用外部服务 |
| API301 | error | 否 | API 不存在 |
| API302 | error | 否 | API 参数个数不符 |
| REF403 | error | 否 | 引用的过程 / 服务组件 / 局部函数不存在 |
| REF404 | error | 否 | 表字段不存在 |
| SQL501 | error | 否 | SQL 无法解析 |
| SQL503 | warning | 否 | SQL 拼接运行期的值 |
| SQL505 | error | 否 | UPDATE / DELETE 无 WHERE |
| SQL506 | warning | 否 | SELECT * |
| STD701 | warning | 是 | 有返回值却没有 #return |
| STD702 | warning | 是 | 空 #catch |
| STD703 | warning | 是 | 业务脚本执行 DDL |
| STD704 | warning | 是 | 跨对象调用目标不是常量 |
| STD705 | warning | 是 | 前端原生 alert / confirm / prompt / console |
| NAM901 | warning | 是 | 新对象 ID 命名 |
| NAM902 | warning | 是 | 变量命名 |
| SEC951 | error | 否 | 硬编码密码 / 密钥 / 令牌 |
| TAB801 | error（部分 warning） | 否 | 表结构变更不合规 |
| PAGE630 | error（部分 warning） | 否 | 页面结构 |
| INH401 | error | 否 | 修改继承层 |
| PLT001 | error | — | 平台保存报错 |
