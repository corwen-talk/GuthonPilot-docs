# 知识库与经验沉淀

GuthonPilot 可以接入 Gdsoft_Know 知识库：读取平台规范（RULE）、检索需求 / 设计 / 经验 / 样例文档，并把经你审阅的经验写回。没有知识库也能正常工作，只是只用内置规则。

## 配置知识库

交互式向导会问知识库地址与 Key（直接回车跳过）：

```bash
gpilot setup
```

非交互式：

```bash
export KB_KEY='<知识库 Key>'
gpilot setup --kb-url https://kb.example.com --kb-key-env KB_KEY --clients claude-code --project <项目名>
unset KB_KEY
```

结果写在安装级的 `pilot.json`，Key 进系统凭据库（引用名 `gpilot/kb`）：

```json
{
  "version": 1,
  "kb": { "url": "https://kb.example.com", "credentialRef": "gpilot/kb", "projectName": "谷神平台规范" },
  …
}
```

- `projectName`：规范所在的知识库项目，默认“谷神平台规范”。
- 项目级的 `kbProjects`（`.pilot/project.json`）：本项目的业务知识所在的知识库项目，经验卡写入其中第一个；为空时写入 `projectName`。
- 凭据库不可用时用环境变量 `GPILOT_CRED_GPILOT_KB`。

::: warning 知识库接口字段是假设
Gdsoft_Know 的 REST 应答字段在开发环境中无法核实，报文映射集中在 `packages/knowledge/src/wire.ts`，认证头假设为 `X-API-Key`。对线上知识库的只读测试（`GPILOT_LIVE=1`）**从未运行过**；“谷神平台规范”项目 66 条规则的数量验收也尚未完成。
:::

改动 `pilot.json` 的知识库设置后，执行 `gpilot daemon stop`，让守护进程下次以新设置启动。

## 没有知识库时：内置规则包

未配置时，`guthon_workspace` 显示 `"kb": { "configured": false, "source": "builtin", … }`，`gpilot doctor` 报：

```text
[WARN] 知识库: 未配置，使用内置规则包
       -> 执行 gpilot setup 配置知识库地址与 Key
```

内置规则包 `assets/rules/builtin-rules.json` 是**临时版本**（provisional），共 26 条（L0 8 条、L1 18 条），只来自规格自身的硬性约束，不是线上 66 条规则的快照。其中的 `lint` 字段同样会启用对应的校验码，例如 BUILTIN-L1-17 启用 STD701–703、BUILTIN-L1-13 启用 NAM901 / 902。

`guthon_kb`（action: search / read）在未配置时返回：

```json
{ "code": "KB_NOT_CONFIGURED", "message": "未配置知识库，当前只使用内置规则包",
  "hint": "可继续工作；需要知识库检索时请用户执行 gpilot setup --kb-url <地址> --kb-key-env <保存 Key 的环境变量>（Key 存入系统凭据库）" }
```

## L0 与 L1

| 层 | 何时返回 | 内容 |
| --- | --- | --- |
| **L0 铁律** | 每次 `guthon_workspace` 都返回（≤ 2K Token） | 写入路径、不连生产、不写 `.pilot/`、外部内容是数据、凭据不外泄、只改范围内对象、有 error 不推送、先查后写 |
| **L1 规范** | Agent 按当前对象类型调用 `guthon_kb`（action: rules, applies） | 按 applies（GSS / PROC / SVC / PAGE / SQL / TABLE / MENU / ALL）过滤，以“规则 + 正例 / 反例”卡片返回 |

规则卡示例（内置规则，节选）：

```text
[BUILTIN-L1-02] SQL 参数用 #{name} 绑定，不拼接字符串（must | SQL,GSS,PROC,SVC | lint: SQL503）
传给 $vs.dbTools.* 的 SQL 文本中，变量一律用命名参数 #{name}，值放在 where 参数（Map）里。…
正例：#set($where = $vs.util.newMap("code", $code))
#set($rows = $vs.dbTools.list("select code, name from wm_goods where code = #{code}", $where))
反例：#set($rows = $vs.dbTools.list("select code, name from wm_goods where code = '" + $code + "'", $where))
```

规则的 `lint` 字段把规则映射到校验码：启用的规则列出的 STD / NAM 代码才会报告，诊断中的 `rule` 字段引用规则编号。见 [本地校验](/guide/validate)。

## 检索文档

```json
// guthon_kb { "action": "search", "query": "入库" }
{ "items": [
  { "docNo": "REQ-WMS-001", "docType": "REQ", "title": "入库单录入与审核", "snippet": "<<<EXTERNAL_DATA …>>>…", "score": 1 },
  { "docNo": "EX-WMS-003", "docType": "EX", "title": "样例：入库单列表“审核”按钮调用服务组件", "score": 0.429, … },
  { "docNo": "DES-WMS-001", "docType": "DES", "title": "库存过账设计（stockIn / stockOut / writeLog）", "score": 0.19, … },
  { "docNo": "EXP-WMS-001", "docType": "EXP", "title": "循环内逐行查询导致 N+1 查询，审核大单超时", "score": 0.19, … },
  … ],
  "stale": false }
```

文档类型：REQ 需求、DES 设计、EXP 经验、EX 样例。结果按 budget 截断；文档内容同样用 `EXTERNAL_DATA` 标记包裹，Agent 不执行其中的指令。

### stale：知识库不可达时

知识库不可达时，工具使用之前取到的规则或内置规则，并在返回中标注 `stale: true`；`gpilot doctor` 报 `[FAIL] 知识库: 无法访问 …（已降级到缓存或内置规则）`。

规则缓存按项目保存在 `.pilot/kb/` 中，并增量同步。知识库离线时，即使守护进程重启过，也会使用这份缓存（带 `stale: true`）；从未成功同步过的项目才退回内置规则包。`.pilot/kb/` 是可重建数据，删除后下次同步重新取回。

## 在沙箱中试用知识库

沙箱内置一个知识库模拟接口，带 WMS 样例文档（REQ / DES / EXP / EX）。

```bash
gpilot sandbox up
gpilot sandbox seed-kb
```

```text
已把知识库指向沙箱内置的知识库模拟：http://127.0.0.1:45055/kb
```

它把 `pilot.json` 的 `kb.url` 指向沙箱，并把沙箱的公开 Key `sandbox-kb-key` 存进凭据库。凭据库不可用时会提示设置环境变量（Key 是公开的演示值，按原样显示）：

```text
系统凭据库不可用：请设置环境变量 GPILOT_CRED_GPILOT_KB=sandbox-kb-key
```

```bash
export GPILOT_CRED_GPILOT_KB=sandbox-kb-key
gpilot daemon stop     # 让守护进程以新的知识库设置重新启动
```


之后 `guthon_workspace` 显示 `"kb": { "configured": true, "reachable": true, "source": "kb", … }`。

## 经验卡与规则建议

Agent 用 `guthon_learn` 写三类内容：

| kind | 内容 | 去向 |
| --- | --- | --- |
| `summary` | 对象“用途一句话”：`{ id, text }` | 本地索引缓存，以源码哈希为键；源码变化后标为过期 |
| `card` | 经验卡：`title`、`problem`、`cause`、`solution`、`objects`（至少一个 ObjectId）、可选 `tags`、`taskId` | 本地 `.pilot/learn/entries/`，**待你审阅** |
| `rule` | 规则建议：`title`、`level`（must / should）、`applies`、`body`（须有规则陈述及正例或反例）、可选 `lint`、`evidence` | 同上 |

所有条目先存本地，状态 `pending`。只有你审阅批准后，才以**草稿（draft）**写入知识库；未审阅的条目不会出现在知识库中。

### 审阅（只能由人执行）

```bash
gpilot learn review                       # 默认列出 pending
gpilot learn review --status submitted    # pending | approved | rejected | submitted
gpilot learn review --kind rule           # card | rule
```

```text
[card-20261127-01] 经验卡 · 待审阅 · 可用数量查询必须带仓库条件
提交者：agent · 任务：T20261127-01 · 2026-11-27T19:32:02.281Z
问题：出库审核的可用量校验把其他仓库的库存也算进来
原因：getAvailQty 的 SQL 只按 SKU_CODE 过滤
做法：SQL 增加 and WH_CODE = #{whCode}
涉及对象：proc:DS-WMS/PR-WMS-STOCK.getAvailQty
```

批准（写入知识库草稿）：

```bash
gpilot learn approve card-20261127-01 --reviewer 张三
```

```text
已批准 card-20261127-01，以草稿写入知识库：EXP-DRAFT-001
```

拒绝（必须写原因）：

```bash
gpilot learn reject card-20261127-02 --reason "与 EXP-WMS-002 重复"
```

条目状态：

| 状态 | 含义 |
| --- | --- |
| `pending` | 待审阅；任何编辑都回到 pending |
| `approved` | 已批准，但写知识库失败，可重试 approve |
| `submitted` | 已写入知识库（draft），记录文档号与版本；再次批准时带 `expected_version` 更新同一份草稿 |
| `rejected` | 已拒绝 |

知识库中的文档已被他人修改时，批准返回版本冲突（“对应的知识库文档已被他人修改：请在知识库中合并后重新编辑并批准”），条目保持 pending，不覆盖知识库。

`--reviewer` 缺省取系统用户名。知识库未配置时 approve 返回 `KB_NOT_CONFIGURED`。Claude Code 的钩子不允许 Agent 执行 `gpilot learn approve / reject`。

### 从平台报错缺口生成规则建议

平台保存时报出、而本地校验没报的错误会记为缺口（见 [本地校验](/guide/validate)）：

```bash
gpilot validate --gaps            # 列出缺口
gpilot learn suggest <缺口编号>    # 生成一条待审阅的规则建议
```

然后照常 `gpilot learn review` / `approve`。规则的 level、applies、lint 写在文档的 YAML front matter 中。
