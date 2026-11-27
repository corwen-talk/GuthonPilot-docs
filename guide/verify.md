# 验证与完成

推送成功不等于功能正确。本地校验只是证据，平台没有编译接口，所以每个任务最后都要**由你实际操作验证**，再由你把任务标为完成。

## 1. 生成验证清单

任务进入 synced 后，Agent 调用 `guthon_verify`（taskId）：

```json
{ "file": "tasks/T20261127-01/verify.md",
  "readback": [ { "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "name": "查询可用数量", "status": "match",
                  "detail": "version 54FC45F23F42B041B66C2749EBE7283C" } ],
  "allMatch": true }
```

它做两件事：

1. **回读比对**：对本任务已同步的对象重新从平台读取，与推送目标比较。结果可能是“一致”“不一致”“平台上不存在”“尚未同步”。任务分多次推送（例如新建对象后再单独推送 DDL）时，所有计划的回执会合并计算。
2. **生成 verify.md**：按 `spec.md` 的验收标准逐条生成检查项，并尽量找到对应的菜单入口。

生成的清单：

```markdown
# 验证清单：修复：可用数量把其他仓库的库存也算进来

任务编号：T20261127-01

## 检查项

- [ ] WH01 / SKU001 库存 2、WH02 / SKU001 库存 100 时，查询 WH01 的 SKU001 可用数量返回 2。
  - 入口：打开菜单 仓储管理 / 出库管理 / 出库单
  - 操作：（由 Agent 按本次修改补充具体输入）
  - 期望：WH01 / SKU001 库存 2、WH02 / SKU001 库存 100 时，查询 WH01 的 SKU001 可用数量返回 2。
  - 结果：

## 回读比对

| 对象 | 回读结果 | 说明 |
| --- | --- | --- |
| proc:DS-WMS/PR-WMS-STOCK.getAvailQty 查询可用数量 | 一致 | version 54FC45F23F42B041B66C2749EBE7283C |
```

“操作”一行由 Agent 按本次修改补充具体输入（录什么数据、点哪个按钮）。找不到对应菜单时写“（未找到对应菜单，请按页面编号打开）”。

::: tip 验收标准写得越具体，清单越好用
清单完全来自 `spec.md` 的“验收标准”。在澄清阶段就把每条写成“打开哪个菜单、输入什么、期望看到什么”，后面验证会轻松很多。
:::

## 2. 你来验证并记录结果

按清单在平台（或沙箱）上逐项操作，然后在 `verify.md` 中记录：

```markdown
- [x] WH01 / SKU001 库存 2、WH02 / SKU001 库存 100 时，查询 WH01 的 SKU001 可用数量返回 2。
  - 入口：打开菜单 仓储管理 / 出库管理 / 出库单
  - 操作：出库单录 WH01、SKU001、数量 3，点审核
  - 期望：…
  - 结果：返回 2，审核被拦住，与期望一致。
```

进入 verified 的门槛：至少一条已勾选的检查项（`- [x]`），或一行“结果：<实际结果>”。什么都没记录时：

```json
{ "code": "GATE_NOT_MET", "data": { "from": "synced", "to": "verified",
  "missing": ["verify.md 中没有已记录的验证结果：至少勾选一条检查项或写明“结果：…”"] } }
```

重新运行 `guthon_verify` 时，已记录的条目会保留。

::: warning 验证结果只能由你写
Agent 不应替你勾选或编造结果。门槛只能检查文件里有没有记录，无法判断记录是否真实——这一步靠你。
:::

## 3. 验证不通过

告诉 Agent 现象。Agent 调用 `guthon_task`（action: rollback, reason: <现象>）回到 implementing，修复后重新校验与推送。回退之前的 `validate.json` 与 `sync-receipt.json` 作废。

如果要把平台恢复到修改之前，用 `guthon_sync rollback`，见 [冲突、恢复与回退](/guide/recovery)。

## 4. 可选：只读 SQL 核对

项目配置了只读数据库时，Agent 可以在验证时附带最多 10 条只读查询：

```json
// guthon_verify
{ "taskId": "T20261127-01",
  "sql": ["select WH_CODE, SKU_CODE, QTY, LOCK_QTY from WMS_STOCK where SKU_CODE = 'SKU001'"] }
```

结果写进 `verify.md` 的“只读 SQL 核对”一节。只允许单条 SELECT，配置方法见 [只读数据库核对](/guide/database)。没有配置数据库时返回 `UNSUPPORTED`（“当前版本尚不支持：project.json database”）。

## 5. 由你完成任务

任务 verified 后，Agent 会请你确认。done **只能由你**在终端设置：

```bash
gpilot task done T20261127-01
```

```text
任务 T20261127-01 已完成
任务已完成。如有值得沉淀的经验，可用 guthon_learn（kind: card）总结一条经验卡：问题 / 原因 / 做法 / 涉及对象；没有可跳过。
```

Agent 尝试自己完成会被拒绝：

```json
{ "code": "PERMISSION_DENIED",
  "message": "当前权限级别不允许此操作：任务只能由用户确认验证结果后亲自置为 done，模型不能自行完成任务" }
```

hint 说明：只能由人执行的操作（确认推送、把任务置为 done、审阅经验）在任何权限级别下都不对 Agent 开放，不需要改权限。

Claude Code 中 Agent 也无法通过终端执行 `gpilot task done`，钩子会拒绝。

## 6. 沉淀经验（可跳过）

完成时的提示建议总结一条经验卡。告诉 Agent “记一条经验”，它会调用 `guthon_learn`（kind: card）：

```json
// guthon_learn
{ "kind": "card", "payload": {
  "title": "可用数量查询必须带仓库条件",
  "problem": "出库审核的可用量校验把其他仓库的库存也算进来",
  "cause": "getAvailQty 的 SQL 只按 SKU_CODE 过滤",
  "solution": "SQL 增加 and WH_CODE = #{whCode}",
  "objects": ["proc:DS-WMS/PR-WMS-STOCK.getAvailQty"],
  "taskId": "T20261127-01" } }
```

```json
{ "entryId": "card-20261127-01", "status": "pending", "next": "gpilot learn review", … }
```

经验卡先存在本地，由你审阅后才写入知识库。见 [知识库与经验沉淀](/guide/knowledge)。
