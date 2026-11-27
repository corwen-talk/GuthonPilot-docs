# 任务工作流

GuthonPilot 中的每项开发或修复都是一个**任务**。任务有固定的状态，每次前进都要满足门槛；门槛检查的是任务目录里的真实文件，而不是 Agent 的自述。

## 状态机

```text
draft ──► specified ──► designed ──► implementing ──► validated ──► synced ──► verified ──► done
                                          ▲                │            │           │          │
                                          └──── rollback ──┴────────────┴───────────┴──────────┘
                                                (done 的回退只能由人执行)
```

- 只能**逐级前进**。想从 draft 直接进 designed 会得到：

  ```json
  { "code": "GATE_NOT_MET",
    "data": { "from": "draft", "to": "designed", "allowed": ["specified"],
              "missing": ["不能从 draft 直接进入 designed；状态只能逐级前进，当前可进入：specified"] } }
  ```

- 门槛不满足时返回 `GATE_NOT_MET`，`data.missing` 列出缺少项，`data.allowed` 是当前可以进入的状态。
- 推进用 `guthon_task`（action: advance, taskId, to），每次推进的结果带 `nextStep`，告诉 Agent 下一步做什么。

## 每个门槛检查什么

| 进入 | 检查 | 缺少时的提示（节选） |
| --- | --- | --- |
| **specified** | `spec.md` 的“验收标准”一节至少有一条真实内容；有“待确认问题”一节，且其中每个条目都含“答：…”（也认“回答：”“答复：”）或“按假设继续” | `spec.md 的“验收标准”一节缺失或为空`、`待确认问题未回答：…` |
| **designed** | `design.md` 的“设计方案”一节有真实内容；`objects.yaml` 存在、可解析、至少列出一个对象 | `design.md 的“设计方案”一节缺失或仍是占位内容`、`objects.yaml 未列出任何对象` |
| **implementing** | `tasks.md` 至少有一条 `- [ ]` 清单项 | `tasks.md 没有任何清单项` |
| **validated** | `validate.json` 存在、error 为 0，且晚于最近一次回退 | `validate.json 中仍有 N 个 error` |
| **synced** | `sync-receipt.json` 存在、至少一项、每项状态为 ok，且晚于最近一次回退 | `推送项 … 的状态为 unknown：用 guthon_recover 判定或修复后重新 plan / push` |
| **verified** | `verify.md` 至少有一条已勾选的检查项（`- [x]`），或一行“结果：<内容>”（也认“结论：”） | `verify.md 中没有已记录的验证结果` |
| **done** | 已 verified，且**由人**执行 `gpilot task done <任务号>` | Agent 调用得到 `PERMISSION_DENIED` |

几点细节：

- HTML 注释 `<!-- … -->` 中的内容不算数，模板里的示例都写在注释里。
- “待定”“待填写”“待补充”“TODO”“TBD”这类占位词不算真实内容；“验收标准”和“设计方案”里只写“无”也不算。
- “待确认问题”里没有问题时写一行“无”。
- `validate.json` 由 `guthon_validate` 生成，`sync-receipt.json` 由 push 生成，都不要手写。

## 任务目录

`guthon_task create` 建立 `tasks/<任务号>/`，任务号形如 `T20261127-01`：

| 文件 | 由谁写 | 内容 |
| --- | --- | --- |
| `task.json` | 引擎 | `id`、`title`、`state`、`createdAt`、`history`（每次转移的 from / to / at / by / reason）、`objects` |
| `spec.md` | Agent（问题的答案来自你） | 需求描述、验收标准、待确认问题 |
| `design.md` | Agent | 现状、设计方案、影响范围、风险与回退 |
| `objects.yaml` | Agent；`guthon_create` 会自动追加 | `create` / `modify` / `reference` 三个列表，每项 `{ id, why }` |
| `tasks.md` | Agent | 实施步骤清单，完成一步勾一步 |
| `changes/` | 引擎 | 建任务时创建的目录（产物格式中的 changes/） |
| `validate.json` | `guthon_validate` | `{ at, diagnostics, summary: {error, warning, info} }` |
| `sync-receipt.json` | push | 最近一次推送的回执 |
| `verify.md` | `guthon_verify` 生成，你记录结果 | 检查项、回读比对、可选的只读 SQL 结果 |

## 需求澄清：“待确认问题”的写法

这是你和 Agent 约定的地方。Agent 列问题，**你回答**；Agent 不得替你作答或自行标注“按假设继续”。

```markdown
## 待确认问题

- 审核后是否允许反审核？
  答：允许，仅限当天。
- 库存不足时是否允许负库存？按假设继续：不允许，直接报错。
```

答案可以写在同一行，也可以缩进写在下一行。

## objects.yaml：任务的范围

```yaml
create: []
modify:
  - id: proc:DS-WMS/PR-WMS-STOCK.getAvailQty
    why: SQL 补仓库条件
reference:
  - id: table:DS-WMS/WMS_STOCK
    why: 核对字段名
```

- 只有 `create` / `modify` 中的对象可以暂存与推送；`reference` 只读。
- `guthon_stage` 不指定对象时，任何改动过的对象不在清单中，整次暂存都会被拒绝（`OUT_OF_SCOPE`），什么都不暂存：

  ```json
  { "code": "OUT_OF_SCOPE", "message": "对象不在任务清单或项目范围内：proc:DS-WMS/PR-WMS-STOCK.writeLog",
    "data": { "objects": ["proc:DS-WMS/PR-WMS-STOCK.writeLog"], "task": "T20261127-01" } }
  ```

  这时 Agent 应当停下来向你说明，由你决定是否把对象追加到清单，或撤销那处改动。
- 已在其他任务中暂存的对象不能再暂存到本任务。

::: tip 模板中的示例 id
`assets/templates/objects.yaml` 注释里的示例（如 `proc:DS-WMS/PR-WMS-STOCK.stockOut`、`page:SYS-WMS/PG-WMS-INBOUND-LIST`）是演示项目中的真实写法。你的项目以 `guthon_search` 查到的 id 为准。
:::

## 回退

验证不通过、或要重做时，把任务退回 implementing：

- Agent：`guthon_task`（action: rollback, taskId, reason）——`reason` 必填。
- 你：`gpilot task rollback <任务号> --reason "<原因>"`。

规则：

- 只有 validated、synced、verified、done 可以回退，目标总是 implementing。
- done 的任务只能由你重新打开（`gpilot task rollback`）。
- 回退原因记入 `task.json` 的 `history`。
- 回退之后，早于回退时间的 `validate.json` 与 `sync-receipt.json` 不再满足门槛，必须重新校验、重新推送。

实测的回退记录：

```json
{ "from": "synced", "to": "implementing", "at": "2026-11-27T19:37:19.129Z", "by": "agent", "reason": "验证发现默认值应只对新增生效，需重做" }
```

::: warning 任务回退 ≠ 平台回退
`guthon_task rollback` 只改任务状态，不改平台上的内容。要把已推送的修改撤回平台，用 `guthon_sync rollback`，见 [冲突、恢复与回退](/guide/recovery)。
:::

## 中断后继续

关掉客户端、换一个会话都没关系。新会话开始时 Agent 会先调用 `guthon_workspace`，它返回进行中的任务及其状态与下一步，例如：

```json
"tasks": [ { "id": "T20261127-03", "title": "新建物料时安全库存默认 10", "state": "implementing", … } ],
"next": [ "按 tasks.md 逐项修改 src/ 中清单内的对象；完成后 guthon_stage、guthon_validate，error 为 0 后 advance 到 validated。" ]
```

没有进行中的任务时，`next` 是“没有进行中的任务：解释类问题直接用 guthon_search / guthon_read / guthon_impact；开发类需求先用 guthon_task create 建任务”。

你也可以在终端查看：

```bash
gpilot task list
```

```text
T20261127-01  done         修复：可用数量把其他仓库的库存也算进来
T20261127-02  synced       新建移库单
T20261127-03  implementing 新建物料时安全库存默认 10
```

## 三个斜杠命令与工作流的关系

| 命令 | 走工作流吗 | 特点 |
| --- | --- | --- |
| `/guthon-explain` | 不建任务 | 只读，见 [读懂代码](/guide/explain) |
| `/guthon-dev` | 完整流程 | 先澄清需求、再设计、再实施，见 [修改与修复](/guide/develop) |
| `/guthon-fix` | 完整流程 | 先定位原因，再建任务做最小修改 |
| `/guthon-diagnose` | 不建任务 | 诊断环境与同步问题，不修改、不推送，见 [诊断问题](/guide/diagnose) |
