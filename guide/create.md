# 新建对象

新建对象用 `guthon_create`。它**只在本地生成草稿**，不调用平台；真正的创建和修改一样，走 stage → validate → plan → 你确认 → push。

::: warning 需要「完整」权限
`guthon_create` 只在 `permission: "full"` 时可用。Claude Code 的钩子对每次 `guthon_create` 调用都会请你确认对象类型与名称。
:::

::: danger 真实平台上的新建接口是假设
目前只有新建页面 / 服务组件（`savePages.htm`）和新建过程函数（`saveFunInfo opt=new`）有参考依据。**新建过程包、表、视图、菜单的平台接口是假设**，在真实环境录制校准（M3 / T3.2）之前，不要在真实平台上新建这几类对象，或者先在沙箱中演练、再在真实平台上手工创建。用已有 pageId 修改页面基本信息（如 runInTran）同样是假设。
:::

## 基本流程

```text
guthon_create（生成草稿 + 临时 id，自动加入 objects.yaml 的 create）
  → 按需修改草稿文件
  → guthon_stage → guthon_validate → guthon_sync plan
  → 你确认 → push（平台创建对象，分配真实 id）
  → 临时 id 被整体替换为平台 id
```

## 临时 id

草稿对象的 ObjectId 带 `~`：`<类型>:<系统或数据源>/~<临时名>`。

| 类型 | 临时名默认取 | 实测的临时 id | 推送后的真实 id（沙箱） |
| --- | --- | --- | --- |
| table | `tableId` | `table:DS-WMS/~WMS_MOVE` | `table:DS-WMS/WMS_MOVE` |
| proc | `procedureId.funId` | `proc:DS-WMS/~PR-WMS-STOCK.stockMove` | `proc:DS-WMS/PR-WMS-STOCK.stockMove` |
| svc | `alias` | `svc:SYS-WMS/~com.golden.wms.move.audit` | `svc:SYS-WMS/PG-WMS-0001` |
| page | `alias` | `page:SYS-WMS/~com.golden.wms.move.list` | `page:SYS-WMS/PG-WMS-0002` |
| menu | `name` | `menu:SYS-WMS/~移库单` | `menu:SYS-WMS/MK-WMS-0001` |

- 可以用 spec 中的 `key` 指定临时名。临时名不能以 `~` 或 `tmp-` 开头，不能含空白、`/`、`#`。
- 同一任务里的其他草稿可以引用临时 id（如菜单的 `pages`、`parent`）。
- 推送拿到平台 id 后，引擎替换文件名、基线、`objects.yaml` 和后续步骤中的引用。即使回读结果是 mismatch，或多步新建中途失败但已拿到 id，也会替换。
- 页面内的新节点可以写 `guid: ~tmp-<n>`，保存后由平台分配真实 guid，下次拉取写回。

## 各类型的 spec

所有类型都可以加 `system`（目标子系统或数据源，默认取项目范围）、`key`（临时名）、`why`（写进 objects.yaml 的原因）。字段名与平台一致。

### table（表）

```json
{ "type": "table", "spec": {
  "tableId": "WMS_MOVE", "tableName": "移库单",
  "fields": [
    { "fieldId": "ROW_ID", "fieldName": "主键", "dataType": "VARCHAR", "dataLength": 36, "isPrimary": 1, "isCanNull": 0 },
    { "fieldId": "BILL_NO", "fieldName": "单据号", "dataType": "VARCHAR", "dataLength": 32, "isCanNull": 0 },
    { "fieldId": "QTY", "fieldName": "移库数量", "dataType": "DECIMAL", "dataLength": 18, "dataPrecision": 4 },
    { "fieldId": "STATUS", "fieldName": "状态", "dataType": "INT" } ] } }
```

- `fields` 至少一项，`fieldId` 不能重复；`VARCHAR` / `CHAR` 一类必须给 `dataLength`。
- `isPrimary`、`isCanNull` 接受 `true/false` 或 `1/0`；另有可选的 `dataPrecision`、`isIncrement`。
- 返回中直接给出建表 DDL：

  ```json
  "ddl": ["CREATE TABLE WMS_MOVE (\n  ROW_ID VARCHAR(36) NOT NULL,\n  BILL_NO VARCHAR(32) NOT NULL,\n  …\n  PRIMARY KEY (ROW_ID)\n);"]
  ```

### proc（过程函数）

```json
{ "type": "proc", "spec": {
  "name": "移库过账", "funId": "stockMove", "procedureId": "PR-WMS-STOCK",
  "isTran": true, "isReturn": true,
  "params": [ { "id": "$form", "name": "移库参数", "remark": "WH_CODE、FROM_LOC_CODE、TO_LOC_CODE、SKU_CODE、QTY、BILL_NO" } ],
  "script": "$vs.util.checkInput($form.WH_CODE, \"仓库不能为空\");\n#return(0)\n" } }
```

- 放进已有过程包用 `procedureId`；新建过程包用 `newPackage: { alias, procedureId?, subPath? }`。两者必须二选一。
- 草稿文件总是带 `## @gpilot` 受管头：

  ```text
  ## @gpilot {"funName":"移库过账","isTran":true,"isReturn":true,"params":[{"id":"$form","name":"移库参数","remark":"…"}]}
  $vs.util.checkInput($form.WH_CODE, "仓库不能为空");
  #return(0)
  ```

### svc（服务组件）

```json
{ "type": "svc", "spec": {
  "name": "移库单审核", "alias": "com.golden.wms.move.audit", "runInTran": true,
  "script": "$vs.util.checkInput($form.BILL_NO, \"单据号不能为空\");\n#set($result = $vs.util.newMap(\"BILL_NO\", $form.BILL_NO))\n" } }
```

可选 `title`、`mkId`（挂在哪个模块节点下；不给时挂在子系统的第一个顶层模块节点下）。

### page（页面）

```json
{ "type": "page", "spec": {
  "name": "移库单列表", "pageType": 1, "alias": "com.golden.wms.move.list", "title": "移库单", "template": "list",
  "datasource": { "table": "WMS_MOVE", "fields": ["BILL_NO", "WH_CODE", "FROM_LOC_CODE", "TO_LOC_CODE", "SKU_CODE", "QTY", "STATUS"] } } }
```

- `pageType` 1–6；`template` 为 `list` 或 `edit`（默认 pageType 3 用 edit，其余用 list）。
- 也可以用 `from: <已有页面>` 复制已有页面的模型（去掉 guid），与 `template` 互斥。
- 可选 `mkId`、`accessTag`（默认 10）、`runInTran`。
- 生成的文件包括主文件与伴随目录中的脚本，例如 `mainTable/sql.sql`、`page/onOpenScript.js`。

### view（视图）

```json
{ "type": "view", "spec": {
  "viewId": "V_WMS_STOCK_ALERT", "viewName": "安全库存预警",
  "sql": "select … from WMS_STOCK s join WMS_SKU k on …",
  "fields": [ { "fieldId": "SKU_CODE", "fieldName": "物料编码" } ] } }
```

### menu（菜单）

```json
{ "type": "menu", "spec": {
  "name": "移库单", "parent": "menu:SYS-WMS/MK-WMS-STOCK",
  "pages": ["page:SYS-WMS/~com.golden.wms.move.list", "svc:SYS-WMS/~com.golden.wms.move.audit"] } }
```

- `parent` 为上级菜单（ObjectId 或节点 id，可以是本任务新建菜单的临时 id）；顶层菜单写 `null`。
- `pages` 的第一个是入口页；可以引用临时 id。
- 可选 `isDir`、`order`。

spec 不合法时返回 `INVALID_INPUT` 并指出字段，不会生成任何文件。

## 推送：顺序与 DDL

以 N01“移库单”的一部分为例，同一任务中新建表、函数、服务组件、列表页、菜单后，计划是：

```text
1 create table:DS-WMS/~WMS_MOVE
2 ddl    table:DS-WMS/~WMS_MOVE        ← 建表 DDL，单独确认
3 create proc:DS-WMS/~PR-WMS-STOCK.stockMove
4 create svc:SYS-WMS/~com.golden.wms.move.audit
5 create page:SYS-WMS/~com.golden.wms.move.list
6 create menu:SYS-WMS/~移库单
```

顺序固定为：表 → 过程 → 服务组件 → 页面 → 菜单。新表在平台上登记定义（create）后，还有一个单独的 `ddl` 步骤真正建表。

不带 DDL 确认推送时，DDL 步骤被跳过：

```json
{ "status": "partial",
  "items": [
    { "step": 1, "id": "table:DS-WMS/WMS_MOVE", "tempId": "table:DS-WMS/~WMS_MOVE", "op": "create", "status": "ok", … },
    { "step": 3, "id": "proc:DS-WMS/PR-WMS-STOCK.stockMove", "tempId": "proc:DS-WMS/~PR-WMS-STOCK.stockMove", "op": "create", "status": "ok", … },
    { "step": 4, "id": "svc:SYS-WMS/PG-WMS-0001", "tempId": "svc:SYS-WMS/~com.golden.wms.move.audit", "op": "create", "status": "ok", … },
    { "step": 5, "id": "page:SYS-WMS/PG-WMS-0002", "tempId": "page:SYS-WMS/~com.golden.wms.move.list", "op": "create", "status": "ok", … },
    { "step": 6, "id": "menu:SYS-WMS/MK-WMS-0001", "tempId": "menu:SYS-WMS/~移库单", "op": "create", "status": "ok", … } ],
  "skipped": [ { "step": 2, "id": "table:DS-WMS/WMS_MOVE", "op": "ddl", "reason": "ddlTokenRequired", "message": "DDL 需要单独的确认令牌，本次未执行" } ] }
```

这次推送之后 `objects.yaml` 中已全部换成真实 id：

```yaml
create:
  - id: table:DS-WMS/WMS_MOVE
    why: 新建：移库单
  - id: proc:DS-WMS/PR-WMS-STOCK.stockMove
    why: 新建：移库过账
  - id: svc:SYS-WMS/PG-WMS-0001
    why: 新建：移库单审核
  - id: page:SYS-WMS/PG-WMS-0002
    why: 新建：移库单列表
  - id: menu:SYS-WMS/MK-WMS-0001
    why: 新建：移库单
```

一个计划只能推送一次。要执行剩下的 DDL，**重新 plan**（新计划只含 ddl 一步），再推送并确认 DDL：

- 「完整」权限：Agent 调用 `guthon_sync`（action: push, planId, `ddl: true`），客户端弹窗中能看到 `ddl: true`。
- 「本地开发」权限：你执行 `gpilot sync push <计划号> --ddl`，命令会分别问你“确认把计划写入平台？”和“计划含表结构变更（DDL），确认一并执行？”。

```json
{ "status": "ok", "items": [ { "step": 1, "id": "table:DS-WMS/WMS_MOVE", "op": "ddl", "status": "ok", … } ], "skipped": [] }
```

更省事的做法是第一次推送就带上 DDL 确认（`ddl: true` 或 `--ddl`），在同一次推送中执行完；客户端的确认弹窗会注明这次推送包含 DDL。不要对已推送的计划再推一次。详见 [同步、确认与推送](/guide/sync)。

## 分两轮推送：引用尚未创建的函数

::: warning 已知缺口
本地校验（REF403）还不认识尚未创建的过程函数草稿。服务组件里调用本任务新建的函数（例如移库单审核调用 `stockMove`）时，校验会报“引用的对象不存在”并阻断计划。

做法：先推送函数（以及不依赖它的对象），再在下一轮把调用它的代码加进服务组件或页面，重新 stage → validate → plan → push。评测任务 N01 的参考解就是这样分阶段做的。
:::

## 校验新建对象

`guthon_validate`（只给 `taskId`）会同时检查本任务尚未创建的草稿，不需要先暂存。实测把一个服务组件草稿写成缺少 `#end`，只给 `taskId` 校验：

```json
// guthon_validate { "taskId": "T20261127-01" }
{ "checked": ["svc:SYS-WMS/~probe.svc"],
  "summary": { "error": 1, "warning": 0, "info": 0 },
  "diagnostics": [ { "code": "GSS102", "severity": "error", "id": "svc:SYS-WMS/~probe.svc",
                     "range": { "line": 1, "col": 1, "endLine": 1, "endCol": 4 }, "message": "#if 缺少对应的 #end", "source": "local" } ],
  "file": "tasks/T20261127-01/validate.json" }
```

`guthon_sync plan` 生成计划时还会再校验一次全部暂存对象，草稿中的 error 同样会让计划 `blocked: true`。

## 回退新建的对象

`guthon_sync rollback` 只能把**修改过**的对象恢复为推送前的内容。新建的对象和已执行的 DDL 不会自动回退，会列在返回的 `manual`（需人工处理）中，由你在平台上处理。见 [冲突、恢复与回退](/guide/recovery)。

## 重复执行安全吗

同一个计划不能推送两次（`TOKEN_EXPIRED`，reason `used`）。推送中途中断后重新推送时，平台侧按自然键（页面 / 服务组件别名、过程包 + 函数 ID、表 ID、视图 ID、父节点 + 菜单名）查找：属于自己先前创建的对象被认领，否则判为重复（failed，附 `existingId`），从不认领别人创建的对象。在真实平台上，重复创建通常会报“已存在”，由引擎按自然键回读判定。
