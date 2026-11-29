# 冲突、恢复与回退

本页处理“出了意外”的情况：两边都改了同一处、平台被别人改了、推送结果不确定、会话过期，以及把已推送的修改撤回。

## 拉取冲突

你本地改了一个对象，平台上同时有人（包括通过官方插件）改了**同一处**，拉取时会产生冲突。实测返回：

```json
{ "mode": "incremental", "updated": [],
  "conflicts": [ {
    "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty",
    "path": "DS-WMS/procs/查询可用数量.PR-WMS-STOCK%2EgetAvailQty.gss",
    "incomingPath": ".pilot/staging/conflicts/DS-WMS/procs/查询可用数量.PR-WMS-STOCK%2EgetAvailQty.gss.incoming.json",
    "baseVersion": "6570FDC3E4F6E68C8EB8CA600FDC54B2", "remoteVersion": "FFAD81E77FBB222EABD444DB8DC77F82",
    "conflicts": [ { "kind": "lines", "localLine": 8,
      "base":   ["#set($sql = \"select sum(QTY - LOCK_QTY) as AVAIL_QTY from WMS_STOCK where …\");"],
      "local":  ["#set($sql = \"select sum(QTY - LOCK_QTY) as AVAIL_QTY_LOCAL from WMS_STOCK where …\");"],
      "remote": ["#set($sql = \"select sum(QTY - LOCK_QTY) as AVAIL from WMS_STOCK where …\");"],
      "message": "main 第 8 行附近两边都改了" } ] } ] }
```

发生冲突时：

- **本地内容保持不变**，什么都不会丢。
- 平台的新内容存放在 `incomingPath`（`.pilot/staging/conflicts/…incoming.json`，只读查看即可）。
- 基线**不前移**，所以之后的 plan 仍会返回 `BASELINE_STALE`。

### 怎么解决

1. 看冲突的 `base` / `local` / `remote` 三方内容，决定保留哪一边，或合成新的写法。Agent 应当把冲突列给你，由你决定取舍。
2. 修改 `src/` 中的文件：在冲突的位置采用你决定的内容（要保留平台的改动，就把 `remote` 的那几行写进去）。
3. 再拉取一次。冲突位置两边一致后，合并成功，基线前移：

   ```json
   { "mode": "incremental", "updated": ["proc:DS-WMS/PR-WMS-STOCK.getAvailQty"], "conflicts": [] }
   ```

4. 之后如果还想改成自己的写法，正常修改即可，它会作为新的本地修改推送。

想放弃本地修改、直接用平台版本：把文件恢复成基线内容（例如用 `guthon_diff` 查看差异后撤销），再拉取。

### 合并规则

| 对象 | 规则 |
| --- | --- |
| 脚本、SQL 等文本 | 行级三方合并（node-diff3）；同一区域两边都改为冲突 |
| 页面 | 按节点身份配对的节点级合并：两边改不同节点自动合并；改同一节点同一属性为冲突；跨容器移动视为删除 + 新增；两边不同的重排为冲突 |

## BASELINE_STALE：平台已被他人修改

```json
{ "code": "BASELINE_STALE", "message": "平台上的对象已被他人修改，本地基线过期",
  "hint": "先执行 guthon_sync pull 合并平台最新内容，再重新 plan",
  "data": { "task": "T20261127-03", "objects": [ {
    "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty",
    "baseVersion": "54FC45F23F42B041B66C2749EBE7283C", "platformVersion": "6570FDC3E4F6E68C8EB8CA600FDC54B2", … } ] } }
```

处理顺序：

1. `guthon_sync`（action: pull）合并平台最新内容；有冲突按上一节处理。
2. 合并改变了工作副本，暂存已经过期：**重新 `guthon_stage`**，否则 plan 会报 `HASH_MISMATCH`（problems：`stagedDiffers`、`baselineMoved`）。
3. 重新 `guthon_validate`，再 `guthon_sync plan`。

## 推送结果不确定（UNKNOWN）

写请求发出后没收到可靠的应答（超时、断网、进程被杀、会话在写入时过期），而回读也做不了时，这一项的状态是 `unknown`。实测（会话在保存过程函数时过期）：

```json
{ "status": "unknown",
  "items": [ { "step": 1, "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "op": "save", "status": "unknown",
               "note": "无法回读，结果仍不确定：平台会话已过期",
               "error": { "code": "SESSION_EXPIRED", "message": "平台会话已过期",
                          "data": { "hint": "写入已暂停且不会自动重发；请让用户执行 gpilot login 后再继续", "step": "script" } } } ],
  "notAttempted": [ { "step": 2, "id": "page:SYS-WMS/PG-WMS-SKU-EDIT", "op": "save", "message": "前面的写入未成功，本步未执行" } ] }
```

::: danger 不要重发
结果不确定时**绝不重新推送同一内容**，也不要让 Agent“再试一次”。只通过回读判断是否生效。
:::

### 用 guthon_recover 判定

1. 会话过期的先登录：

   ```bash
   gpilot login
   ```

2. 让 Agent 调用 `guthon_recover`（可带 taskId），或你自己执行：

   ```bash
   gpilot sync recover --task T20261127-03
   ```

登录前，回读做不了，结果仍是 unknown：

```json
{ "plans": [ { "planId": "P20261127193651-ff641f83", "complete": false,
  "items": [ { "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "status": "unknown", "decidedBy": "readback",
               "note": "无法回读，结果仍不确定：平台会话已过期" } ],
  "unknown": ["proc:DS-WMS/PR-WMS-STOCK.getAvailQty"], "notAttempted": ["page:SYS-WMS/PG-WMS-SKU-EDIT"] } ] }
```

登录后再次判定：

```json
{ "plans": [ { "planId": "P20261127193651-ff641f83", "complete": true,
  "items": [ { "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "status": "failed", "decidedBy": "readback", "previous": "unknown",
               "note": "回读未发现目标内容，写入未生效；请重新 plan" } ],
  "succeeded": [], "failed": ["proc:DS-WMS/PR-WMS-STOCK.getAvailQty"], "unknown": [],
  "notAttempted": ["page:SYS-WMS/PG-WMS-SKU-EDIT"], "receipt": ".pilot/receipts/P20261127193651-ff641f83.json" } ] }
```

判定规则：回读内容与目标一致 → 成功（ok）；不一致 → 失败，提示重新 plan。回读与目标不一致时，无法区分“未发送”与“已落地但被改写”，一律判为 failed。

3. 按结果继续：succeeded 的不用再推；failed 和 notAttempted 的重新 `guthon_sync plan`，经你确认后推送。

## 会话过期

- 读请求返回 `SESSION_EXPIRED`；写入**暂停且不会自动重发**，进行中的写入标为 unknown。
- 你在终端执行 `gpilot login`；Agent 不会、也不应该索要密码。
- 之后重新 plan（旧计划可能已过期），有 unknown 的先 `guthon_recover`。

`guthon_workspace` 的 `status.login` 会显示会话的到期时间，例如 `已登录（dev01，至 2026-11-27T19:58:24.773Z）`。

## 他人签出、版本冲突

| 错误 | 含义 | 处理 |
| --- | --- | --- |
| `CHECKED_OUT_BY_OTHER` | 对象（如模块参数）被别人签出 | 联系签出人签入；不要绕过 |
| `VERSION_CONFLICT` | 写入前读到的版本与基线不符（如页面 pageVersion 变了） | pull 合并后重新 stage / plan |

这两种情况都在发送写请求之前就判定，不会写坏平台。

## 回退已推送的修改

把某次推送撤回平台，走的仍是同一条写入路径：

1. 生成反向变更（把推送前的内容写回工作副本并暂存到任务）：

   ```bash
   gpilot sync rollback <计划号> --task <任务号>
   ```

   或由 Agent 调用 `guthon_sync`（action: rollback, taskId, planId）。实测返回（节选）：

   ```json
   { "taskId": "T20261127-03", "planId": "P20261127193632-622da673",
     "restored": [ { "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "metadata": true },
                   { "id": "page:SYS-WMS/PG-WMS-SKU-EDIT", "metadata": false } ],
     "addedToScope": [], "manual": [],
     "staged": { "staged": [ { "id": "page:SYS-WMS/PG-WMS-SKU-EDIT", "op": "save", "rollback": "P20261127193632-622da673", … },
                             { "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "op": "save", "rollback": "P20261127193632-622da673",
                               "metaPatch": { "funParams": [ … ] } } ] },
     "next": ["用 guthon_sync plan 为回退生成计划，人确认后 push；推送后平台内容回到原计划推送前"] }
   ```

   终端版本的输出是“已把 N 个对象的推送前内容写回并暂存到任务 …：接着 gpilot sync plan …，确认后推送”。

2. `guthon_sync plan` → 你确认 → push，与普通修改一样。推送后平台内容回到那次推送之前（函数元数据也一并恢复）。

要点：

- 推送前的快照来自预写日志，回退对象会自动加入任务 `objects.yaml` 的 modify 列表（`addedToScope`）。
- 对象有**未暂存的本地修改**时拒绝回退，先处理掉这些修改。
- 回退标记会进入计划、预写日志、审计与回执。
- `gpilot sync rollback` 不改变任务状态；需要重做时另用 `guthon_task rollback` 把任务退回 implementing（见 [任务工作流](/guide/workflow)）。
- 不能回退到已完成（done）的任务：会报 `GATE_NOT_MET`（`data.reason: TASK_DONE`）。新建一个任务，再用 `gpilot sync rollback <计划号> --task <新任务>`。

### 不能自动回退的内容

| 内容 | 处理 |
| --- | --- |
| 已执行的 DDL（建表、改列） | 列在 `manual` 中，由你在平台或数据库中处理 |
| 新建的对象 | 列在 `manual` 中，由你在平台上删除或保留 |
| 推送后又被他人修改过的对象 | 回退前先 pull；可能产生冲突 |

## 进程被杀、断电

所有写文件都是原子的（先写临时文件再重命名）。推送进行中被打断后：

1. 重新打开客户端；`guthon_sync`（action: status）或 `gpilot sync status` 的 `unfinished` 列出未完成的推送。
2. 调用 `guthon_recover`：预写日志中记录的步骤被逐一回读判定，准确列出哪些已成功、哪些不确定、哪些未执行。

更多现象与处理见 [故障排查](/qa/troubleshooting) 与 [错误码](/reference/errors)。
