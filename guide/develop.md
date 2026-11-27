# 修改与修复（/guthon-dev、/guthon-fix）

两个命令都走完整的 [任务工作流](/guide/workflow)，写平台都必须经你确认。区别在起点：

| 命令 | 起点 | 适合 |
| --- | --- | --- |
| `/guthon-dev <需求>` | 一句话需求 | 新功能、调整行为、加校验、改默认值 |
| `/guthon-fix <报错或现象>` | 报错信息或现象 | 缺陷修复：先定位原因并说明依据，再做最小修改，不顺手重构 |

```text
/guthon-dev 新建物料的时候，安全库存默认值改成 10，现在默认是 0 大家老忘了填。
/guthon-fix 盘点确认以后库存不对：账面 10 件、实盘 12 件，确认完库存反而变成了 8 件。
```

## 一次修改的完整过程

下面以“新建物料时安全库存默认 10”（评测任务 M02）为例，展示真实的工具调用与返回。

### 1. 了解现状、建任务、澄清

Agent 先 `guthon_workspace`，再用 `guthon_search` / `guthon_read` 找到物料编辑页 `page:SYS-WMS/PG-WMS-SKU-EDIT`，建任务并把问题列给你。例如：

```markdown
## 待确认问题

- 已有物料是否要批量改成 10？按假设继续：不改已有数据。
```

“按假设继续”必须是你说的。之后 Agent 写 `design.md` 和 `objects.yaml`：

```yaml
create: []
modify:
  - id: page:SYS-WMS/PG-WMS-SKU-EDIT
    why: 改默认值
```

### 2. 改页面脚本：编辑伴随目录中的文件

页面的事件脚本不在 `.page.yaml` 里，而在伴随目录中。默认值写在打开页面事件里：

```text
src/SYS-WMS/pages/物料编辑.PG-WMS-SKU-EDIT.page/page/onOpenScript.js
```

```js
inherit();
if (self.openType === 'add') {
  inputForm.set('IS_ENABLED', 1, true, false);
  inputForm.set('SAFE_QTY', 0, true, false);
}
```

Agent 直接用文件工具把 `0` 改成 `10`。守护进程监听 `src/`，暂存时以磁盘内容为准。

### 3. 暂存

```json
// guthon_stage { "taskId": "T20261127-03" }
{ "taskId": "T20261127-03",
  "staged": [ { "id": "page:SYS-WMS/PG-WMS-SKU-EDIT", "name": "物料编辑", "op": "save",
                "baseVersion": "2D39BA3924B6CBA48C5A7DA445518C83", "stagedHash": "e708c8c79603fd66", "targetHash": "02bd54bbefc9e474", "highRisk": false } ],
  … }
```

### 4. 自查差异

页面给出**节点级**差异：

```text
~ page pageEvents/onOpenScript
    @@ -1,5 +1,5 @@
     inherit();
     if (self.openType === 'add') {
       inputForm.set('IS_ENABLED', 1, true, false);
    -  inputForm.set('SAFE_QTY', 0, true, false);
    +  inputForm.set('SAFE_QTY', 10, true, false);
     }
```

脚本给行级差异，表给列级差异与 DDL。

### 5. 校验、计划、你确认、推送、验证

`guthon_validate` → advance 到 validated → `guthon_diff` → `guthon_sync plan` → 你确认 → push → `guthon_verify`。这几步见 [本地校验](/guide/validate)、[同步、确认与推送](/guide/sync)、[验证与完成](/guide/verify)。

## 两种修改方式与 expectedHash

**方式 A：直接改文件。** Agent 用自身的文件工具改 `src/` 下的文件，然后 `guthon_stage`（只给 taskId）。最常用。

**方式 B：经 guthon_stage 的 edits 改。** 一次调用里给出新内容，必须带上次 `guthon_read` 返回的 `hash`：

```json
// guthon_stage
{ "taskId": "T20261127-01",
  "edits": [ { "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "expectedHash": "f345a2207f2fcb13", "content": "…完整的新内容…" } ] }
```

hash 对不上（文件在读取之后被你或别人改过）时，什么都不写：

```json
{ "code": "HASH_MISMATCH", "message": "内容已变化，expectedHash 与当前哈希不一致",
  "hint": "用 guthon_read 重新读取对象，基于 data.currentHash 对应的最新内容重做修改",
  "data": { "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "currentHash": "f345a2207f2fcb13",
            "mismatches": [ { "expectedHash": "0000000000000000", "currentHash": "f345a2207f2fcb13", … } ] } }
```

两个并发编辑只有一个能成功，另一个得到 `HASH_MISMATCH`。

## 改过程函数

过程函数一个函数一个文件，例如 `src/DS-WMS/procs/查询可用数量.PR-WMS-STOCK%2EgetAvailQty.gss`。改脚本正文与改普通文件一样（[五分钟上手](/guide/quick-start) 中修 BUG-2 就是这样做的）。

### 改函数元数据：`## @gpilot` 受管头

函数的名称、是否事务（`isTran`）、是否有返回值（`isReturn`）、参数列表不在脚本正文里。要修改它们，在 `.gss` **第一行**加一行受管头。内容从 `guthon_read`（mode: source 或 summary）返回的 `metadataHeader` 复制：

```text
## @gpilot {"funName":"查询可用数量","isTran":false,"isReturn":true,"params":[{"id":"$whCode","name":"仓库编码","remark":""},{"id":"$skuCode","name":"物料编码","remark":""}]}
```

修改其中的值，例如给参数补上说明：

```text
## @gpilot {"funName":"查询可用数量","isTran":false,"isReturn":true,"params":[{"id":"$whCode","name":"仓库编码","remark":"必填"},{"id":"$skuCode","name":"物料编码","remark":"必填"}]}
// 查询某仓库内某物料的可用数量：…
```

暂存时，引擎把这一行与基线元数据比较，变化部分转成元数据补丁：

```json
{ "id": "proc:DS-WMS/PR-WMS-STOCK.getAvailQty", "op": "save", "targetHash": "8a772ac43944b8b1",
  "metaPatch": { "funParams": [ { "id": "$whCode", "name": "仓库编码", "remark": "必填" }, { "id": "$skuCode", "name": "物料编码", "remark": "必填" } ] } }
```

要点：

- 受管头**不会写到平台的脚本里**；拉取和推送后的回读也不写这一行，所以平时文件里没有它，与官方插件看到的内容逐字节一致。
- 没有这一行就视为元数据未变。
- 推送时脚本与元数据分步保存（脚本 → 函数信息 → 参数，参数传最终完整数组）。中途失败不回滚，结果在回执的错误数据中说明执行到了哪一步。

## 不能改的内容

### 继承层（INH401）

物料编辑页是继承自产品层的页面。改 `super.onOpenScript.js`（产品层脚本）会被校验拦下：

```json
{ "code": "INH401", "severity": "error", "id": "page:SYS-WMS/PG-WMS-SKU-EDIT", "nodePath": "page",
  "message": "产品层脚本 superPageEvents/onOpenScript 只读：page；请在对应的项目层脚本中用 inherit(); 引入后扩展",
  "source": "local", "rule": "BUILTIN-L0-06" }
```

正确做法是改项目层的 `onOpenScript.js`，它以 `inherit();` 引入产品层逻辑后再扩展。任何 `super*` / `prod*` 内容的增删改、改动 `isProduct` 都是违规。

### 清单外的对象（OUT_OF_SCOPE）

改了 `objects.yaml` 之外的对象，暂存会被整体拒绝：

```json
{ "code": "OUT_OF_SCOPE", "message": "对象不在任务清单或项目范围内：proc:DS-WMS/PR-WMS-STOCK.writeLog",
  "hint": "只修改 objects.yaml 清单内的对象；确需修改请让用户把对象追加到清单" }
```

Agent 应当停下来说明原因，由你决定是追加到清单，还是撤销那处改动。

### 范围外与只读对象

项目 scope 之外的对象返回 `SCOPE_DENIED`；单据类型、下拉组件、`reference` 中的对象、已在其他任务暂存的对象都不能暂存。

## GSS 速览

GSS 是宿主在 Java 上的 **Velocity 风格指令语言**，不是 JavaScript：

```text
## 注释也可以写成 // 或 /* */
#set($where = $vs.util.newMap("whCode", $whCode, "skuCode", $skuCode))
#set($row = $vs.dbTools.uniqueResult("select sum(QTY - LOCK_QTY) as AVAIL_QTY from WMS_STOCK where WH_CODE = #{whCode} and SKU_CODE = #{skuCode}", $where))
#if ($vs.util.isNull($row))
    #return(0)
#end
#foreach ($item in $items) … #end
#try … #catch ($e) … #end
```

- 变量 `$name`、`$!name`、`${name}`；平台 API 为 `$vs.<模块>.<函数>(…)`。
- 跨对象调用：`$vs.proc.invoke("<过程包别名>", "<函数ID>", 参数…)`，如 `$vs.proc.invoke("com.golden.wms.stock", "stockOut", $line)`。
- SQL 是传给 `$vs.dbTools.*` 的字符串，参数用 `#{name}` 绑定，不要拼接。
- 页面的前端事件脚本与系统脚本是浏览器 JavaScript；`gUtil` 只在前端可用。前后端 API 混用会报 GSS205。
- 无法识别的语法报 warning 而不是 error。

随 Claude Code 分发的 `.claude/skills/guthon-gss/SKILL.md` 按同样的 Velocity 风格描述 GSS。平台函数的确切用法以 `guthon_api_ref` 的结果为准。
