# 本地校验

平台不提供语法检查或编译接口，所以本地校验是推送前**唯一的事前检查**。它只是证据，不是“能运行”的保证：推送后的平台回读和你的人工验证都不能省。

## 怎么运行

Agent 在任务中调用：

```json
// guthon_validate { "taskId": "T20261127-01" }
{ "checked": ["proc:DS-WMS/PR-WMS-STOCK.getAvailQty"],
  "summary": { "error": 0, "warning": 0, "info": 0 },
  "diagnostics": [],
  "file": "tasks/T20261127-01/validate.json" }
```

- 只给 `taskId` 时，检查本任务 `objects.yaml` 中 create / modify 范围内**有本地修改**的对象，以及本任务**尚未创建的草稿**（`guthon_create` 生成、还没推送的对象），结果写入 `validate.json`。
- 给 `ids` 时只检查这些对象。
- `guthon_sync plan` 生成计划时会**再校验一次**全部暂存对象，结果放在计划的 `validation` 中，这才是推送前的最终判定。

## 诊断长什么样

```json
{ "code": "GSS206", "severity": "warning", "id": "svc:SYS-WMS/PG-WMS-SVC-INBOUND-AUDIT",
  "range": { "line": 24, "col": 17, "endLine": 24, "endCol": 81 },
  "message": "循环内访问数据库 $vs.dbTools.selectOne（N+1 查询）：应在循环前一次查出，再在循环内做内存判断",
  "source": "local", "rule": "BUILTIN-L1-01" }
```

| 字段 | 含义 |
| --- | --- |
| `code` | 诊断码 |
| `severity` | `error` / `warning` / `info` |
| `range` / `nodePath` | 脚本的行列，或页面的节点路径 |
| `rule` | 对应的知识库规则编号（有时） |
| `source` | `local`（本地校验）或 `platform`（平台保存时报出） |
| `fix` | 修复建议（有时） |

上面这条正是沙箱缺陷 BUG-3（入库审核在循环里逐行查物料）。五个种子缺陷中只有它能被静态发现，其余四个属于业务逻辑错误，要靠解释器或你的验证发现。

## 检查了什么

| 类别 | 诊断码 | 默认级别 |
| --- | --- | --- |
| GSS 语法 | GSS101 语法错误、GSS102 括号 / 引号 / `#end` 不配对、GSS103 非法语句 | error（未覆盖的语法为 warning） |
| GSS 语义 | GSS201 变量赋值前使用、GSS204 返回值未使用、GSS206 循环内访问数据库、GSS207 事务内调用外部服务 | warning |
| | GSS205 前后端 API 混用 | error |
| 平台 API | API301 函数不存在、API302 参数个数不匹配 | error |
| 引用 | REF403 引用的过程函数 / 过程包 / 服务组件 / 局部函数不存在、REF404 引用的表字段不存在 | error |
| SQL | SQL501 无法解析、SQL505 无条件的 UPDATE / DELETE | error |
| | SQL503 字符串拼接参数、SQL506 `SELECT *` | warning |
| 规范（受规则控制） | STD701–STD705、NAM901 / NAM902 | warning |
| 安全 | SEC951 硬编码密码 / 密钥 / 令牌 | error |
| 表结构 | TAB801 表结构变更不合规（新增非空无默认字段为 warning） | error |
| 页面 | PAGE630 页面 DSL 结构非法、INH401 修改继承层 | error |
| 平台报错 | PLT001 平台保存时报出的语法错误 | 来自平台 |

每个代码的说明与示例见 [诊断码](/reference/diagnostics)。

### 受规则控制的代码

STD701–705 与 NAM901 / 902 只有在某条**已启用**的知识库规则的 `lint` 字段列出它时才报告；没有启用的规则就不报。

| 代码 | 含义 |
| --- | --- |
| STD701 | 有返回值的过程函数缺少 `#return` |
| STD702 | 空的 `#catch` 块吞掉异常 |
| STD703 | 业务脚本中执行 DDL |
| STD704 | 跨对象调用的目标无法静态确定 |
| STD705 | 前端脚本使用原生 alert / confirm / prompt / console |
| NAM901 | 新对象的 ID 命名（过程包 `PR-`、函数 ID、表与字段名），只检查新对象 |
| NAM902 | 变量命名 |

### 页面检查

- **INH401**：节点没有 `isProduct` 时继承最近祖先的值。产品层节点上的项目层脚本，只有存在对应的 `super*` 脚本、或包含 `inherit();` / `@inherit();` 时才允许修改；任何 `super*` / `prod*` 内容的增删改、改动 `isProduct` 都报 INH401。
- **PAGE630**：缺必填属性、未知组件类型、重复 guid、表结构已知时字段不存在为 error；字段类型不在已知列表、表结构未知时字段不在数据源中为 warning。

## 严重级别与推送

| 校验结果 | plan | 能否推送 |
| --- | --- | --- |
| 有 error | `blocked: true` | 不能。error 不可放行，修复后重新校验与 plan |
| 只有 warning | 默认 `blocked: true` | 默认不能；项目配置 `validate.allowWarnings: true` 时放行 |
| 只有 info 或无诊断 | 正常 | 可以 |

`gpilot sync plan` 遇到阻断时会提示：

```text
本地校验有 error，计划被阻断：修复后重新 plan
```

对阻断的计划执行 push 返回 `VALIDATION_FAILED`，`message` 形如“校验未通过：1 error / 0 warning”。

::: tip 关于 allowWarnings
`allowWarnings` 写在 `.pilot/project.json` 的 `validate` 段，由你修改，对整个项目生效。它只放行 warning，从不放行 error。建议只在明确知道既有 warning 与本次修改无关时临时打开（评测任务的 `initial.allowWarnings` 就是模拟这种情况）。命令行没有 `--allow-warnings` 参数。
:::

## 平台报出的错误：PLT001 与缺口

推送时平台保存报错（例如脚本语法错误）会被转成统一诊断 `PLT001`，`source: "platform"`，尽量带行号与节点路径。

如果平台报了错而本地校验没有报出（同一对象上没有行号 ±1、节点路径相同或消息相似度 ≥ 0.5 的本地诊断），这条错误会被记为**缺口**。查看缺口：

```bash
gpilot validate --gaps
```

```text
没有记录到平台报出而本地未报出的错误
```

缺口按规范化后的消息分组。你可以把一个缺口转成待审阅的规则建议：

```bash
gpilot learn suggest <缺口编号>
```

之后的审阅流程见 [知识库与经验沉淀](/guide/knowledge)。

## 命令行的 `gpilot validate`

```bash
gpilot validate
```

`gpilot validate` 对工作区中的**全部对象**运行完整的本地校验管线（与 `guthon_validate` 相同的全部诊断码），逐条打印诊断：`<级别> <代码> <ObjectId>[#节点路径]:<行>:<列> <消息>`，最后一行是汇总。有 error 时命令以退出码 1 结束；只有 warning 时退出码为 0。

在演示项目上实测：

```text
warning GSS206 page:SYS-WMS/PG-WMS-STOCKTAKE-EDIT#buttons/save/serviceEvents/beforeSaveScript:8:19 循环内访问数据库 $vs.dbTools.selectOne（N+1 查询）：应在循环前一次查出，再在循环内做内存判断
warning GSS206 svc:SYS-WMS/PG-WMS-SVC-INBOUND-AUDIT:24:17 循环内访问数据库 $vs.dbTools.selectOne（N+1 查询）：应在循环前一次查出，再在循环内做内存判断
warning GSS206 svc:SYS-WMS/PG-WMS-SVC-STOCKTAKE-CONFIRM:40:9 循环内访问数据库 $vs.dbTools.update（N+1 查询）：应在循环前一次查出，再在循环内做内存判断
共检查 59 个对象：0 个 error，3 个 warning
```

`--json` 时返回 `{ checked, diagnostics, summary }`，`checked` 为检查的对象数（如 `59`）。它不属于任何任务，不写 `validate.json`；任务门槛仍以 `guthon_validate` 生成的 `validate.json` 和 plan 的校验结果为准。

`gpilot validate --gaps` 只列出缺口，见上一节。

## 保存探针（默认关闭）

“保存探针”把脚本先保存到平台上专用的临时对象，取平台的语法检查结果，再恢复其原内容。它默认关闭，只有同时满足以下条件才运行：

```json
"validate": { "saveProbe": true, "allowWarnings": false, "probeTarget": { "proc": "proc:DS-WMS/PR-SCRATCH.probe" } }
```

::: danger 开启前必须人工核实（Q-02）
探针是一次绕过 stage → plan → 人确认 → push 的**真实写入**。开启前必须在真实环境确认：平台上存在可安全反复保存的临时过程函数 / 服务组件，且保存不会触发编译、发布、通知或版本历史。见 [真实环境录制与校准](/guide/real-environment)。
:::
