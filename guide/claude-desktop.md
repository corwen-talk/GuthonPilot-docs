# 在 Claude 桌面版中使用

Claude 桌面版有两种用法，GuthonPilot 都支持：

| 用法 | 适合 | 怎么接入 |
| --- | --- | --- |
| **聊天**（本页重点） | 不打开项目文件夹，直接在对话里让 Claude 读懂、修改、校验谷神项目 | 安装 GuthonPilot 扩展 `GuthonPilot.mcpb`（最简单），或由配置向导写入 `claude-desktop` 客户端 |
| **Code 页签** | 在 Claude 中打开项目文件夹，像编程工具一样工作 | 接入 `claude-code` 客户端，见 [接入其他客户端 · Claude Code 桌面版](/guide/clients#claude-code) |

::: warning 扩展还没有在真实 Claude 桌面版中试过
扩展的启动逻辑已经测试过，但 `GuthonPilot.mcpb` 还没有在真实的 Claude 桌面版中安装运行过（见 [已知限制](/qa/known-issues#extensions)）。遇到问题请 [提交问题](/qa/report)，暂时可以改用下文的 [另一种方式](#alternative)。
:::

## 开始之前

1. 先装好 GuthonPilot（见 [安装](/guide/install)），并至少有一个项目（例如安装时创建的演示项目 `demo`）。扩展只是把 Claude 连到已安装的 `gpilot` 程序上，本身不包含程序。
2. 支持 macOS 与 Windows 上的 Claude 桌面版。

## 1. 安装扩展 {#install}

### 方式一：安装程序顺带安装（Windows）

双击 `GuthonPilot-Setup.exe` 时，安装程序检测到 Claude 桌面版会问：“检测到 Claude 桌面版：安装 GuthonPilot 扩展吗？（会打开 Claude 的安装对话框）”。按回车，Claude 会弹出安装对话框，接着按下面第 2 步操作。

### 方式二：双击扩展文件

1. 打开 [最新版本](https://github.com/corwen-talk/GuthonPilot-releases/releases/latest)，在 **Assets** 里下载 **`GuthonPilot.mcpb`**。
2. 双击下载的 `GuthonPilot.mcpb`。Claude 桌面版会打开扩展的安装对话框。

## 2. 在安装对话框中填写 {#configure}

对话框里显示扩展名 **GuthonPilot** 和说明“谷神低码平台的 AI 开发助手：在 Claude 中读懂、修改、校验谷神项目”，并有两个设置项：

| 设置项 | 是否必填 | 填什么 |
| --- | --- | --- |
| **项目目录** | 必填 | 要连接的 GuthonPilot 项目文件夹（安装目录下 `projects` 里的某个项目）。默认是 `<用户目录>/GuthonPilot/projects/demo`；用了别的项目或改过项目目录时，点选择按钮选到那个项目的文件夹 |
| **gpilot 程序** | 可选 | GuthonPilot 安装目录中的 `gpilot` 程序（Windows 为 `gpilot.exe`）。使用默认安装目录时不用改；装到别处时选到那个程序文件 |

点 **安装**。

::: tip 项目文件夹要选哪一层
选项目本身的文件夹，例如 `C:\Users\me\GuthonPilot\projects\demo`（里面有 `src`、`tasks` 等文件夹），不要选上一层的 `projects`。
:::

## 3. 在聊天中使用 {#use}

安装后新开一个对话，Claude 就能使用 GuthonPilot 的 `guthon_*` 工具：检索与解释页面、服务组件、过程函数，按规则修改并本地校验。可以直接用中文提问，例如：

```text
入库过账（stockIn）这个过程函数是被谁调用的？从哪个页面的哪个按钮触发？
```

注意事项（与 [Claude 桌面版（聊天）](/guide/clients#claude-desktop) 相同）：

- **一次只连一个项目。** 想换项目，打开 Claude 的 **设置 → 扩展 → GuthonPilot**，修改“项目目录”。
- **写回平台必须由你确认。** Claude 调用推送工具时会请求你批准：看清计划再点“允许”，**不要选“始终允许”**。也可以拒绝，改在终端执行 `gpilot sync push <计划号>`（见 [同步、确认与推送](/guide/sync)）。默认的「本地开发」权限下 Claude 根本没有推送工具，只能请你在终端推送。
- **聊天里没有钩子与入口文件**，开发规则经 MCP 服务下发；聊天端不能直接编辑文件，修改经 `guthon_stage` 完成。
- 数据库方式的项目没有配置平台账号时只读，SVN 方式默认只读：可以读懂与解释代码，不能写回平台。数据库方式要上传修改见 [上传修改到平台](/guide/pull-modes#db-upload)，SVN 方式见 [把修改提交回 SVN 仓库](/guide/pull-modes#svn-commit)。

## 4. 之后修改设置 {#settings}

打开 Claude 的 **设置 → 扩展 → GuthonPilot**，可以随时更换“项目目录”和“gpilot 程序”。

扩展启动失败时，Claude 的扩展日志中会有以下提示之一：

| 提示 | 处理 |
| --- | --- |
| `GuthonPilot: 找不到 gpilot 程序。请先安装 GuthonPilot，或在 Claude 的“设置 → 扩展 → GuthonPilot”中指定 gpilot 程序的位置。` | 先 [安装](/guide/install)，或在设置中把“gpilot 程序”指到实际位置 |
| `GuthonPilot: 没有选择项目目录。…` | 在设置中选择一个项目文件夹 |
| `GuthonPilot: 无法启动 <路径>：…` | 程序文件损坏或没有执行权限，重新安装 |

## 另一种方式：由配置向导写入 claude-desktop 客户端 {#alternative}

不装扩展也可以：在配置向导的“接入哪些客户端”中勾选 **Claude Desktop**，或在 VS Code 侧边栏点 **接入 AI 客户端**、勾选“Claude 桌面版 · 聊天”。这会把 guthon 服务写进 Claude 的用户级配置文件 `claude_desktop_config.json`，固定连接当时的项目；之后要 **完全退出并重新打开 Claude**。

两种方式效果相近，扩展的好处是：在 Claude 的设置界面里就能换项目和程序位置，不用重新运行向导。**两种方式选一种即可**，同时使用会在 Claude 中出现两个 GuthonPilot 服务。

::: details 命令行方式
```bash
gpilot -w demo setup --clients claude-desktop
```

写入位置、提示词的用法等细节见 [接入其他客户端 · Claude 桌面版（聊天）](/guide/clients#claude-desktop)。
:::
