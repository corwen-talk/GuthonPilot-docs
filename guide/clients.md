# 接入其他客户端

“接入”就是把 GuthonPilot 的规则、命令和 MCP 服务（名为 guthon）写进 AI 客户端能读的位置，让客户端里的 AI 能使用 `guthon_*` 工具。

::: tip 新手请先用图形界面
- **VS Code 侧边栏**：在项目下点 **接入 AI 客户端**，勾选要用的客户端（VS Code（Copilot Chat）、Claude 桌面版 · Code 页签、Claude 桌面版 · 聊天、Codex 桌面应用、CodeBuddy，以及 Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code），确定即可。见 [在 VS Code 中使用](/guide/vscode#project-buttons)。
- **Claude 桌面版的聊天**：最简单的是安装 GuthonPilot 扩展，见 [在 Claude 桌面版中使用](/guide/claude-desktop)。
- 用 [安装程序](/guide/install) 安装时，“接入哪些客户端”这一步也已经完成了。
- 用 Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code 的读者，直接看 [国内的编程 Agent](#china)。

下面是给想了解细节、或习惯命令行的读者的技术说明：每个客户端写入哪些文件、首次使用怎么启用、怎么验证与卸载。
:::

`gpilot setup` 把同一套规则、命令和 MCP 服务写进各客户端能读的位置。每个客户端写哪些文件，由仓库 `packages/adapters/src/clients/*.ts` 中的适配表决定。

```bash
gpilot setup --clients claude-code,claude-desktop,codex,codebuddy,vscode
```

客户端 id：`claude-code`（Claude 桌面版的 Code 页签）、`claude-desktop`（Claude 桌面版的聊天）、`codex`、`codebuddy`（腾讯 CodeBuddy）、`vscode`，以及国内的编程 Agent：`trae`（字节 Trae）、`lingma`（阿里通义灵码）、`qoder`（阿里 Qoder）、`comate`（百度文心快码 Comate）、`qwen`（Qwen Code）。不加 `--clients` 时，交互式向导会自动探测本机安装了哪些客户端并预选。只想看探测结果：

```bash
gpilot setup --detect
```

```text
Claude Code 2.1.332  ~/.claude
Claude Desktop 1.0.211  ~/Library/Application Support/Claude/claude_desktop_config.json
Codex（未检测到程序，存在配置目录 ~/.codex）  ~/.codex/config.toml
CodeBuddy（未检测到）  ~/.codebuddy
VS Code（未检测到）  ~/.config/Code/User
```

::: tip setup 写入哪个项目
`gpilot setup` 按以下顺序确定项目：全局参数 `-w / --workspace <项目>` → 当前目录所在的项目 → `--project <项目名>`（默认 `demo`）。在项目目录（或其子目录）里直接执行 `gpilot setup --yes --clients …` 即写入该项目；在项目目录之外执行时，用 `-w <项目名>` 或 `--project <项目名>` 指定。
:::

## 共同的部分

无论哪个客户端，都会得到：

- **MCP 服务 guthon**：启动命令是 `gpilot mcp`，一律写**绝对路径**（桌面应用启动 MCP 进程时不一定继承你 shell 的 PATH，假设 A-08）。`gpilot doctor` 会检查这个路径是否仍然有效。
- **规则入口文件**（受管区块）：L0 铁律摘要、工作流要求、工具使用顺序、禁止事项。所有客户端的核心段落相同。
- **四个命令**：`/guthon-dev`（完整开发流程）、`/guthon-fix`（缺陷修复）、`/guthon-explain`（只读解释）、`/guthon-diagnose`（环境与同步诊断）。Claude Code 以斜杠命令文件提供；其他客户端以入口文件中的“命令约定”加 MCP prompts 提供。

受管区块的格式：

```markdown
<!-- guthon-pilot:begin -->
# GuthonPilot 开发规则
…
<!-- guthon-pilot:end -->
```

写入已有文件时，GuthonPilot 只替换这两个标记之间的内容；JSON / TOML 文件只增改 `guthon` 一项。重复执行 setup 是幂等的。**不要手工改受管区块内的内容**，下次 setup 或 update 会覆盖。

安装记录在项目的 `.pilot/adapters.json`，卸载时据此逐字节还原。

## Claude Code 桌面版 {#claude-code}

适用于 Claude 桌面应用里的 **Code**（与 Claude Code 引擎读同一套项目配置）。

| 文件（相对项目目录） | 内容 |
| --- | --- |
| `.mcp.json` | `mcpServers.guthon`：项目级 MCP 服务 |
| `CLAUDE.md` | 受管区块：规则入口，含“可用斜杠命令”一节 |
| `.claude/commands/guthon-dev.md` 等 4 个 | 斜杠命令 |
| `.claude/skills/guthon-workflow`、`guthon-gss`、`guthon-sync` | 技能（`SKILL.md`） |
| `.claude/settings.json` | `PreToolUse` 钩子 |

Code 不读聊天端的 `claude_desktop_config.json`；要在聊天中使用，另选 [Claude 桌面版（聊天）](#claude-desktop)。

**钩子做什么。** 钩子匹配 `Write|Edit|MultiEdit|NotebookEdit|Bash|mcp__guthon__guthon_sync|mcp__guthon__guthon_create`，命令是 `<gpilot 绝对路径> hook pre-tool-use`：

| Agent 的操作 | 钩子的判定 |
| --- | --- |
| 用文件工具写 `.pilot/` 下的任何文件 | 拒绝：“该目录只由 gpilot 管理，不能直接写入” |
| 用终端写 `.pilot/`（`rm`、`mv`、重定向、`sed -i` 等） | 拒绝 |
| 终端命令涉及 `.pilot/` 但无法判断是否只读（如 `python3 x.py .pilot/a`） | 交给你确认（ask） |
| 终端执行 `gpilot sync confirm`、`gpilot sync push`、`gpilot task done`、`gpilot learn approve / reject`（不论以 `gpilot`、`pnpm gpilot` 还是 `node …/bin.ts` 调用） | 拒绝：这些只能由人执行 |
| 调用 `guthon_sync`（action: push） | 一律交给你确认，不允许被自动放行 |
| 调用 `guthon_create` | 一律交给你确认 |
| 其他 | 不表态，交回客户端的正常权限流程 |

钩子对“没有异议”的情况输出空对象，而不是显式 allow，所以它不会替你自动批准任何操作。

**首次使用：**

1. 在 Claude 桌面应用的 Code 中打开项目目录。
2. 按提示批准 “guthon” 服务（或输入 `/mcp` 查看并启用）。
3. 输入 `/guthon-explain …` 试一次。


## Claude 桌面版（聊天） {#claude-desktop}

适用于 Claude 桌面应用的**聊天**界面（不打开项目目录，直接在对话中使用 guthon 工具）。

::: tip 更简单的方式：Claude 桌面版扩展
双击安装 `GuthonPilot.mcpb` 扩展，可以在 Claude 的“设置 → 扩展 → GuthonPilot”里直接选择项目目录，效果与本节的 `claude-desktop` 客户端相近，见 [在 Claude 桌面版中使用](/guide/claude-desktop)。两种方式选一种即可。
:::

| 文件 | 内容 |
| --- | --- |
| macOS `~/Library/Application Support/Claude/claude_desktop_config.json` | `mcpServers.guthon`：用户级 MCP 服务 |
| Windows `%APPDATA%\Claude\claude_desktop_config.json` | 同上 |

与其他客户端的不同：

- **固定连接一个项目。** 聊天端启动 MCP 服务时的工作目录不是项目目录，所以启动命令带 `-w <项目绝对路径>`，例如 `"args": ["-w", "/Users/me/GuthonPilot/projects/demo", "mcp"]`。在另一个项目中执行 `gpilot setup --clients claude-desktop` 会改为连接那个项目。
- **没有入口文件和钩子。** 开发规则经 MCP 的 instructions 下发（与 `CLAUDE.md` 中的规则相同）；四个命令在输入框的 **“+” → 连接器 / 提示词** 中选择 guthon 下的 `guthon-dev` 等。聊天端不能直接编辑文件，修改经 `guthon_stage` 的 `edits` 完成。
- **推送前的确认**依靠聊天端对每次工具调用的批准：调用 `guthon_sync`（push）时请看清计划再点“允许”，不要选“始终允许”。也可以拒绝它，改在终端执行 `gpilot sync push <计划号>`。

**首次使用：** 完全退出 Claude（macOS 用 ⌘Q，Windows 在托盘图标上退出），重新打开；在设置的“开发者”中能看到 guthon 处于运行状态。

## Codex 桌面版 {#codex}

| 文件 | 内容 |
| --- | --- |
| `~/.codex/config.toml`（**用户级**） | `[mcp_servers.guthon]` |
| `AGENTS.md`（项目） | 受管区块：规则入口，含“命令约定” |

不用项目级 `.codex/config.toml`，因为它只在项目被信任后才加载。用户级配置对所有项目生效，guthon 服务按 Codex 打开的项目目录确定工作区。

写入的配置形如：

```toml
[mcp_servers.guthon]
command = "/opt/node22/bin/node"
args = ["--require", "…/preflight.cjs", "--import", "file:///…/loader.mjs", "~/GuthonPilot/packages/cli/src/bin.ts", "mcp"]
```

**首次使用：** 重启 Codex 桌面应用使配置生效，然后打开项目目录。命令按 `AGENTS.md` 中的约定识别：输入 `/guthon-dev <需求>` 时，Agent 会优先取 guthon 服务的同名 prompt 照做。

::: warning Codex 没有钩子
Codex、CodeBuddy、VS Code，以及 [国内的编程 Agent](#china)（Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code）都没有 GuthonPilot 的钩子。它们依靠权限级别（「本地开发」下根本没有 push 工具）和客户端自身的确认：

- Agent 想在终端执行 `gpilot sync confirm / push`、`gpilot task done`、`gpilot learn approve / reject` 这类只能由人执行的命令时，只有客户端对终端命令的批准能拦住它。**请拒绝**，由你自己在终端执行。
- 「完整」权限下，`guthon_sync` push 的确认也完全依赖客户端的工具确认。

请不要把这些客户端设置为自动批准终端命令或 guthon 工具调用。
:::

::: tip 卸载 Codex 与用户级配置
`~/.codex/config.toml` 被所有项目共用。在一个项目里执行 `gpilot uninstall --client codex` 时，只移除该项目的 `AGENTS.md` 受管区块；用户级配置中的 guthon 服务**保留**，只要本项目从未写过它，或同一安装（`GPILOT_HOME`）下、同一用户主目录的另一个项目仍接入着 Codex。最后一个使用它的项目卸载时才移除（若该文件是 GuthonPilot 创建的，会被整个删除）。

实测：两个项目都接入 Codex，先在 demo 中卸载，再在 t2 中卸载：

```text
$ gpilot -w demo uninstall --client codex
已移除：AGENTS.md
$ gpilot -w t2 uninstall --client codex
已移除：AGENTS.md, .codex/config.toml
```
:::

## CodeBuddy {#codebuddy}

| 文件（相对项目目录） | 内容 |
| --- | --- |
| `.codebuddy/mcp.json` | `mcpServers.guthon`（结构与 Claude 相同） |
| `CODEBUDDY.md` | 受管区块：规则入口，含“命令约定” |

**首次使用：** 在 CodeBuddy 的“我的MCP”中找到 “guthon” 并批准启用。

::: warning CodeBuddy 的路径是假设
项目级 MCP 配置路径 `.codebuddy/mcp.json`、自定义命令目录、安装位置都**未在真实 CodeBuddy 中核实**。如果 CodeBuddy 没有识别到 guthon 服务，请 [提交问题](/qa/report) 并附上 `gpilot doctor` 的输出。
:::

## 国内的编程 Agent {#china}

除了上面几个，GuthonPilot 还能接入这些国内常用的 AI 编程软件：**CodeBuddy**（腾讯）、**Trae**（字节）、**通义灵码**（阿里）、**Qoder**（阿里）、**文心快码 Comate**（百度）、**Qwen Code**。

### 怎么接入

1. 打开 VS Code 侧边栏的 **GuthonPilot** 面板，找到要用的项目卡片，点 **更多操作 → 接入 AI 客户端**。
2. 在列表里勾选你用的软件（本机检测到的已经勾好），点确定。
3. 按右下角显示的提示，到那个软件里完成最后一步（下表最后一列），然后用它打开项目文件夹。

用安装程序安装时在第 3 步勾选过的软件，之后每次新建项目都会自动接入，只需要做下表最后一列的那一步。

::: details 命令行方式
```bash
# 在项目目录里执行；只写要接入的那几个
gpilot setup --yes --clients trae,lingma,qoder,comate,qwen
```

客户端 id：`trae`、`lingma`、`qoder`、`comate`、`qwen`、`codebuddy`。在项目目录之外执行时加 `-w <项目名>`。
:::

### 写入了什么、接入后要做什么

| 软件 | MCP 配置写在哪里 | 规则文件 | 接入后你要做的一步 |
| --- | --- | --- | --- |
| **Trae** | 项目内 `.trae/mcp.json` | `.trae/rules/project_rules.md` | 在 Trae 的 **设置 > MCP** 中打开“启用项目级 MCP” |
| **通义灵码** | 用户目录 `~/.lingma/lingma_mcp.json`（固定连接一个项目，换项目要重新接入） | `.lingma/rules/guthonpilot.md` | 重启灵码，在 **个人设置 > MCP** 中确认 guthon 已启用；插件版若没读到该文件，在该界面手动添加同样的命令 |
| **Qoder** | 项目内 `.qoder/settings.json` 的 `mcpServers` | `AGENTS.md` | 首次打开项目时批准 guthon 服务；Qoder IDE 若未读取，在 **设置 > MCP** 手动添加 |
| **文心快码 Comate** | 项目内 `.comate/mcp.json`（`type: stdio`） | `AGENTS.md` | 在 Comate 的 MCP 面板点“更新” |
| **Qwen Code** | 项目内 `.qwen/settings.json` 的 `mcpServers` | `AGENTS.md` | 在项目目录启动 `qwen`，用 `/mcp` 查看 |
| **CodeBuddy** | 项目内 `.codebuddy/mcp.json` | `CODEBUDDY.md` | 在“我的MCP”中批准启用 guthon（见 [CodeBuddy](#codebuddy)） |

说明：

- “规则文件”里写的是 GuthonPilot 的开发规则与命令约定（受管区块，见 [共同的部分](#共同的部分)）。这些软件没有斜杠命令文件：输入 `/guthon-dev <需求>` 时，Agent 按规则文件里的“命令约定”处理。
- **通义灵码**没有项目级的 MCP 配置，所以写在用户目录，并固定连接接入时的那个项目。想换项目，在另一个项目上再点一次 **接入 AI 客户端**。
- 需要“手动添加同样的命令”时，命令就是 `gpilot mcp`，要写 `gpilot` 程序的完整路径；可以打开上表中已经写好的配置文件，把 `guthon` 一项里的 `command` 与 `args` 照抄过去。

::: warning 配置位置来自公开资料，还没有在真实软件中验证
- 上表的配置位置取自 2026 年 11 月查到的公开文档与社区帖子（其中 **Trae 和通义灵码的路径来自社区资料**），**都没有在真实软件里核实过**。软件没有识别到 guthon 服务时，请按最后一列在软件的 MCP 界面里手动添加，并 [提交问题](/qa/report)，附上 `gpilot doctor` 的输出。
- **这些软件没有 GuthonPilot 的钩子**。自动拦住 Agent 自行推送的钩子只有 Claude Code 才有。在这些软件里，“写平台必须由人确认”靠两样东西：推送前的确认环节（默认的「本地开发」权限下 Agent 根本没有推送工具，要你自己在终端或 VS Code 里确认上传），以及软件自己弹出的工具调用 / 终端命令批准。**请不要把这些软件设置为自动批准终端命令或 guthon 的工具调用**；Agent 想在终端执行 `gpilot sync confirm / push` 时请拒绝，由你自己执行。
:::

### 在这些编辑器里装 GuthonPilot 侧边栏

Trae、CodeBuddy IDE、Qoder、灵码 IDE 是在 VS Code 的基础上做的，可以手动装上 GuthonPilot 的 VS Code 扩展（`GuthonPilot.vsix`），得到同样的侧边栏：在那个编辑器的扩展视图里选 **从 VSIX 安装…（Install from VSIX）**，或把文件拖进扩展视图。安装程序不会自动安装到这些编辑器。下载位置与步骤见 [从 VSIX 文件手动安装](/guide/vscode#install-vsix)。这种用法同样还没有实测。

## VS Code（Copilot Chat Agent 模式） {#vscode}

| 文件（相对项目目录） | 内容 |
| --- | --- |
| `.vscode/mcp.json` | `servers.guthon`，带 `"type": "stdio"` |
| `AGENTS.md` | 受管区块：规则入口 |
| `.github/copilot-instructions.md` | 受管区块：同样的规则入口 |
| `.vscode/settings.json` | 仅在检测到官方扩展时：`files.associations` 中 `"src/**/*.gss": "guthonscript"` |

也可以在 [VS Code 侧边栏](/guide/vscode) 中点 **接入 AI 客户端** 完成接入。

**首次使用：** 在 Copilot Chat 中切换到 Agent 模式，首次使用时按提示启动并信任 “guthon” 服务。不支持自定义命令时，可以直接用 MCP prompts（`guthon-dev` 等）。

**与官方扩展共存。** 如果在 VS Code 系编辑器的扩展目录（VS Code、Insiders、VSCodium、Remote/WSL 服务端，以及 `~/.codebuddy/extensions`）中检测到官方扩展 “Guthon Language Support”（`guthon.guthon-language-support`），setup 会在 `.vscode/settings.json` 中加一项文件关联，让 `src/` 下的 `.gss` 文件使用官方扩展的高亮：

```json
{ "files.associations": { "src/**/*.gss": "guthonscript" } }
```

- 只加这一项，卸载时逐字节还原；你已把该模式映射到别的语言时不改动。
- 从不写官方扩展自己的设置、目录或源码布局。官方扩展的源码目录（`systems/…`、`datasources/…`）与 GuthonPilot 的 `src/` 互不覆盖。
- 扩展是在 setup 之后才装上的：重新执行一次 setup 即可补上关联。

::: warning 尚未实测
真实 VS Code 中的高亮效果、经官方扩展修改对象后的合并结果，都还没有验证（M3 / T3.3）。
:::

## 验证接入是否成功

```bash
gpilot doctor
```

每个已接入的客户端会有两行：

```text
[OK  ] 客户端 Claude Code: 已安装 2.1.332; 已写入配置
[OK  ] 客户端 Claude Code 的 MCP 握手: 握手成功，发现 14 个工具（894 ms，服务版本 0.1.0）
```

doctor 会按配置里写的启动命令真的拉起一次 MCP 服务并列出工具。工具数取决于权限级别：「本地开发」14 个，「完整」15 个，「只读」7 个。常见的问题：

| doctor 的提示 | 处理 |
| --- | --- |
| `配置不是当前版本` | gpilot 的路径或版本变了（例如换了 Node、移动了仓库），重新执行 `gpilot setup` |
| `MCP 配置中的 gpilot 路径已失效：…` | 同上 |
| `无法从 … 读出 guthon 的启动命令` | 配置文件被手工改坏了，修正后重新 setup |
| `握手成功但没有发现工具` | 在项目目录执行 `gpilot mcp` 查看报错 |

更多见 [诊断问题](/guide/diagnose) 与 [故障排查](/qa/troubleshooting)。

## 卸载某个客户端

```bash
gpilot uninstall --client vscode     # 只卸载一个
gpilot uninstall                     # 卸载本项目接入的全部客户端
```

卸载只移除 GuthonPilot 写入的内容：

- GuthonPilot 创建的文件被删除；
- 原本就存在的文件只去掉受管区块或 `guthon` 条目，**内容与安装前逐字节一致**。

实测：在已有用户内容的 `CLAUDE.md` 上安装再卸载，文件与安装前完全一致：

```bash
printf '# 团队约定\n\n- 提交前跑一遍 doctor\n' > CLAUDE.md
gpilot setup --yes --clients claude-code --project t2   # CLAUDE.md 末尾追加受管区块
gpilot uninstall --client claude-code
cmp CLAUDE.md CLAUDE.md.orig && echo "CLAUDE.md 逐字节还原"
```

`gpilot uninstall` 打印的“已移除：…”只列出实际改动（删除或还原）的文件。想看每个文件具体做了什么，用 `gpilot --json uninstall --client <id>`，看每项的 `action`。
