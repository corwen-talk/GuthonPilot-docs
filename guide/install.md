# 安装

GuthonPilot 是一个单文件程序 `gpilot`：自带运行时，**不需要安装 Node.js、Git 或任何开发工具**。下载、放入安装目录、加入 PATH、接入 AI 客户端，都由安装程序一次完成。

安装包发布在公开仓库 [corwen-talk/GuthonPilot-releases](https://github.com/corwen-talk/GuthonPilot-releases/releases/latest)（打开后找页面下方的 **Assets**）。各文件的用途：

| 文件 | 给谁用 |
| --- | --- |
| `GuthonPilot-Setup.exe` | Windows：双击安装（本页第一种方式） |
| `install.sh` | macOS / Linux：一行命令安装 |
| `install.ps1` | Windows：PowerShell 一行命令安装（会校验数字签名） |
| `GuthonPilot.vsix` | VS Code 扩展，见 [在 VS Code 中使用](/guide/vscode) |
| `GuthonPilot.mcpb` | Claude 桌面版扩展，见 [在 Claude 桌面版中使用](/guide/claude-desktop) |
| `GuthonPilot-chrome.zip` | Chrome / Edge 网页助手，见 [浏览器网页助手](/guide/chrome) |
| `gpilot-<平台>.gz`、`manifest.json`、`SHA256SUMS.txt` | 安装脚本与 `gpilot update` 自动下载、校验用，一般不用手动下载 |

::: tip 只想知道某个软件怎么装？
[首页的“在各个软件里怎么装”](/#install-everywhere) 有一张对照表：VS Code、Claude 桌面版、Claude Code、Codex、CodeBuddy、Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code、Chrome 浏览器，每个一行。
:::

## 环境要求

| 项目 | 要求 |
| --- | --- |
| 操作系统 | Windows 10/11 x64、macOS 13+（Apple 芯片或 Intel）、Ubuntu 22.04+ x64；路径可含中文与空格 |
| AI 客户端 | 以下至少一个：VS Code（Copilot Chat）、Claude 桌面版（Code 页签或聊天）、Codex 桌面应用、CodeBuddy、Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code |
| 系统凭据库 | Windows 凭据管理器 / macOS 钥匙串 / Linux libsecret；不可用时用环境变量（见 [凭据保存在哪里](#credentials)） |

## Windows：双击安装 {#windows}

### 1. 下载

打开 [最新版本](https://github.com/corwen-talk/GuthonPilot-releases/releases/latest)，在 **Assets** 里点 **`GuthonPilot-Setup.exe`** 下载。

### 2. 双击运行

在“下载”文件夹里双击 `GuthonPilot-Setup.exe`。

安装程序没有商业代码签名，Windows 很可能弹出蓝色的“**Windows 已保护你的电脑**”提示。这时：

1. 点提示文字下方的 **更多信息**；
2. 再点出现的 **仍要运行** 按钮。

随后会打开一个黑色的命令行窗口，第一行是：

```text
欢迎使用 GuthonPilot 安装程序。一共三步，都可以直接按回车用默认值，以后也能改。
```

### 3. 三步完成

安装程序**只问三件事**，不需要填平台地址、账号这些信息（它们留到新建项目时再填）：

| 步骤 | 问题 | 怎么答 |
| --- | --- | --- |
| 1 | **安装到哪个目录？** | 默认 `C:\Users\<你的用户名>\GuthonPilot`。直接回车；想装到别处就输入完整路径 |
| 2 | **项目放在哪个目录？** | 默认是安装目录下的 `projects`。直接回车；也可以填 `D:\GuthonProjects` 这类路径 |
| 3 | **把插件安装到哪些软件？** | 一个勾选列表：VS Code、Claude Desktop、Claude Code、Codex、CodeBuddy、Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code。电脑上已经装了的会自动勾好，没装的标着“（未检测到）”。**上下方向键** 移动、**空格** 勾选或取消、**回车** 确认 |

::: tip 不确定怎么答？三次回车
三步都直接按 **回车** 就行：装到默认位置，并把插件装进你电脑上已有的软件。安装目录以外的两项以后随时能改。
:::

第 3 步里勾选的软件会这样处理：

| 软件 | 安装程序做什么 |
| --- | --- |
| **VS Code** | 自动安装 GuthonPilot 扩展。完成时显示“已安装 VS Code 扩展：重新打开 VS Code 后，在左侧活动栏点 GuthonPilot 图标” |
| **Claude Desktop** | 打开 Claude 的安装对话框，你在里面点 **安装** 并选择项目目录 |
| **Claude Code / Codex / CodeBuddy / Trae / 通义灵码 / Qoder / 文心快码 Comate / Qwen Code** | 先记下来。这些软件的配置是跟着项目走的，之后每次新建项目都会自动接入，显示“已接入：…”。国内几款软件接入后还要在软件里做一步，见 [国内的编程 Agent](/guide/clients#china)；安装程序不会把 VS Code 扩展装进 Trae 等编辑器，需要时[手动从 VSIX 安装](/guide/vscode#install-vsix) |

扩展文件从发布页下载，安装前会按签名清单核对，确保没有被篡改。没装上时会提示“没能自动安装 … 扩展，可以稍后从发布页下载手动安装”，按 [在 VS Code 中使用](/guide/vscode#install-vsix) 或 [在 Claude 桌面版中使用](/guide/claude-desktop) 手动安装即可，不影响已经完成的安装。

窗口里最后会打印结果，例如：

```text
已安装到 C:\Users\me\GuthonPilot\gpilot.exe
已把 C:\Users\me\GuthonPilot 加入用户 PATH；新开的命令行窗口中可直接运行 gpilot
已安装 VS Code 扩展：重新打开 VS Code 后，在左侧活动栏点 GuthonPilot 图标

安装完成。下一步：打开 VS Code，点左侧的 GuthonPilot 图标，再点“＋ 新建项目”。
```

### 4. 完成

看到 **按回车键关闭窗口…** 就装好了，按回车关闭窗口。

接下来新建第一个项目：

- 用 VS Code 的：看 [在 VS Code 中使用](/guide/vscode#new-project)，点 **＋ 新建项目**，填项目名、平台地址和账号；
- 用 Claude 桌面版的：看 [在 Claude 桌面版中使用](/guide/claude-desktop)；
- 想先用演示数据练一遍：看 [五分钟上手（沙箱）](/guide/quick-start)。

::: details 安装程序具体做了什么
双击 `GuthonPilot-Setup.exe` 等同于在命令行执行 `gpilot install --pause`：

1. 把自己复制为 `<安装目录>\gpilot.exe`（覆盖安装前会先停掉旧版本的后台进程）；
2. 把安装目录加入**用户 PATH**（只对新开的命令行窗口生效）；
3. 项目目录不是默认值时，写入安装目录下 `pilot.json` 的 `projectsDir`；
4. 按第 3 步的勾选安装扩展，并把其余软件记入 `pilot.json` 的 `clients`。

双击安装**不会**创建项目，也不会启动配置向导 `gpilot setup`（知识库、演示项目等）。需要时可以之后在命令行运行 `gpilot setup`。
:::

## macOS：在“终端”里粘贴一行 {#macos}

macOS 上没有双击安装包，但步骤同样简单：打开“终端”，粘贴一行命令，然后回答和 Windows 一样的问题。

### 1. 打开“终端”

任选一种：

- 按 **⌘ + 空格** 打开“聚焦搜索”，输入 **终端**，回车；
- 或者打开 **启动台**（Launchpad），在“其他”文件夹里点 **终端**。

会出现一个白色或黑色的文字窗口。

### 2. 粘贴并回车

复制下面这一行（点代码框右上角的复制按钮），在终端窗口里按 **⌘ + V** 粘贴，再按 **回车**：

```bash
curl -fsSL https://github.com/corwen-talk/GuthonPilot-releases/releases/latest/download/install.sh | sh
```

脚本会自动：按你的 Mac（Apple 芯片 / Intel）下载对应的程序 → 校验数字签名 → 安装到 `~/GuthonPilot/gpilot` → 把这个目录写进 PATH（`~/.zprofile`）→ 启动配置向导。

### 3. 回答配置问题

接下来的问题与 Windows 的 [第 3 步](#windows) 中第 3～6 项相同：知识库（回车跳过）、接入哪些客户端（空格勾选、回车确认）、第一个项目（建议选演示项目）、项目名。

一行安装不会问安装目录与项目目录（用默认的 `~/GuthonPilot` 与 `~/GuthonPilot/projects`），也不会自动安装扩展：VS Code 扩展与 Claude 桌面版扩展请按 [在 VS Code 中使用](/guide/vscode#install-vsix)、[在 Claude 桌面版中使用](/guide/claude-desktop) 手动安装（都是下载一个文件再双击或选择）。想换目录见 [修改安装目录与项目目录](#change-dirs)。

### 4. 确认装好了

关掉这个终端窗口，**重新打开一个终端**，输入下面的命令并回车，能看到版本号就说明装好了：

```bash
gpilot --version
```

::: details 为什么 macOS 不提供双击安装？
没有 Apple 开发者账号就无法对程序做公证（notarization）。从浏览器下载的未公证程序会被 Gatekeeper 拦截（“无法打开，因为无法验证开发者”）。经 `curl` 下载的文件不带隔离标记，不会被拦截，所以 macOS 上请用上面的一行命令。程序本身已做 ad-hoc 签名，可以在 Apple 芯片上直接运行。
:::

Linux（Ubuntu 22.04+ x64）用同一行命令；PATH 写入 `~/.profile`（已有的 `~/.bashrc` / `~/.zshrc` 也会写）。

## 修改安装目录与项目目录 {#change-dirs}

- **项目目录**（新项目建在哪里）：
  - 在 VS Code 侧边栏“开始”面板的“项目目录：…”后点 **更改**，选一个文件夹（见 [在 VS Code 中使用](/guide/vscode#dirs)）；
  - 或在命令行执行 `gpilot config projectsDir <路径>`，它写入安装目录下 `pilot.json` 的 `projectsDir`。
  - 已有的项目**不会被移动**，仍在原来的位置；要继续使用它们，可以手动把项目文件夹搬到新目录。
- **安装目录**（程序所在位置）：重新运行安装程序，在“安装到哪个目录？”时输入新路径。VS Code 扩展里的“安装目录：… 更改”只是告诉扩展到哪里找程序（或装到哪里），不会搬动已经装好的程序。

## 命令行方式与无人值守安装 {#unattended}

::: details Windows：PowerShell 一行安装（会校验数字签名）
在 PowerShell 中执行，效果与双击相同，并且会先校验安装包的数字签名（见 [安装包的校验](#verify)）：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -c "[Net.ServicePointManager]::SecurityProtocol='Tls12';$w=New-Object Net.WebClient;$w.Encoding=[Text.Encoding]::UTF8;iex $w.DownloadString('https://github.com/corwen-talk/GuthonPilot-releases/releases/latest/download/install.ps1')"
```
:::

两个安装脚本都读这些环境变量：

| 变量 | 作用 |
| --- | --- |
| `GPILOT_INSTALL_DIR` | 安装目录，默认 `~/GuthonPilot`（Windows `%USERPROFILE%\GuthonPilot`） |
| `GPILOT_NO_SETUP=1` | 装完不启动 `gpilot setup` |
| `GPILOT_SETUP_ARGS` | 传给 `gpilot setup` 的参数，如 `--yes --demo --clients codex` |
| `GPILOT_NO_PATH=1` | 不修改 PATH |
| `GPILOT_RELEASE_URL` | 改用别的发布目录（内网镜像等），默认 GitHub Releases 的最新版 |
| `GPILOT_REQUIRE_OPENSSL=1` | （`install.sh`）没有支持 Ed25519 的 openssl 时拒绝安装 |
| `GPILOT_REQUIRE_NATIVE_VERIFY=1` | （`install.ps1`）.NET 不支持 Ed25519 时拒绝安装 |

例如在 macOS 上无人值守地安装并接入演示项目与 Codex：

```bash
curl -fsSL https://github.com/corwen-talk/GuthonPilot-releases/releases/latest/download/install.sh | GPILOT_SETUP_ARGS="--yes --demo --skip-kb --clients codex" sh
```

已经下载了单文件程序（例如 `GuthonPilot-Setup.exe` 或解压后的 `gpilot-darwin-arm64`）时，也可以让它自己安装（选项见 [CLI 参考 · gpilot install](/reference/cli#install)）：

```bash
./gpilot-darwin-arm64 install                              # 复制到 ~/GuthonPilot、加入 PATH、启动向导
./gpilot-darwin-arm64 install --dir ~/tools/GuthonPilot --projects-dir ~/work/guthon
./gpilot-darwin-arm64 install --no-setup --no-extensions   # 只安装，不运行向导、不询问扩展
./gpilot-darwin-arm64 install -- --yes --demo              # “--” 之后的参数交给 gpilot setup
```

之后想增加或去掉 AI 客户端，随时重新运行 `gpilot setup --clients claude-code,claude-desktop,codex,vscode`，详见 [接入其他客户端](/guide/clients)。

## 安装包的校验 {#verify}

每个版本的 `manifest.json` 列出所有安装包（包括两个扩展文件）的 SHA-256 与大小，并带 Ed25519 数字签名。安装脚本、安装程序安装扩展时、`gpilot update` 都用程序内置的公钥（keyId `5686c10cf211bf21`）校验签名，任何一步失败都不改动已安装的版本。

::: details 校验的细节
1. 下载 `manifest.json` 与对应平台的 `gpilot-<平台>.gz`；
2. 校验清单签名（`install.sh` 用 OpenSSL ≥ 3.0；`install.ps1` 用 .NET 的 Ed25519）；
3. 校验安装包的 SHA-256 与大小；
4. 解压、放入安装目录。

没有可用的 openssl（或 .NET 不支持 Ed25519，例如 Windows PowerShell 5.1）时，脚本先确认安装包的 SHA-256 与清单一致，再由刚下载的程序执行 `gpilot release verify` 校验清单签名。这比原生校验弱（只能发现清单被改动或损坏），需要严格校验时设置 `GPILOT_REQUIRE_OPENSSL=1` / `GPILOT_REQUIRE_NATIVE_VERIFY=1`。

也可以手动校验一个发布目录：

```bash
gpilot release verify --manifest manifest.json --file gpilot-linux-x64.gz
```
:::

`GuthonPilot-Setup.exe` 由浏览器下载、直接运行，不经过脚本校验；它的 SHA-256 列在同一版本的 `SHA256SUMS.txt` 中，可以在 PowerShell 里核对：

```powershell
Get-FileHash .\GuthonPilot-Setup.exe -Algorithm SHA256
```

## 安装后的目录 {#dirs}

```text
~/GuthonPilot/                 # 安装目录 = 数据目录（GPILOT_HOME）
  gpilot                       # 程序（Windows 为 gpilot.exe）
  pilot.json                   # 安装级配置（含 projectsDir）
  projects/<项目>/             # 默认的项目目录：每个项目一个文件夹
  .gpilot/assets-<版本>-<哈希>/  # 首次运行解压的内置资源
  eval-reports/                # 评测报告
```

::: details 更多细节：资源、数据目录与日志
- 首次运行时，程序把内置资源（规则、模板、API 目录、GSS 语法分析器、沙箱种子、评测任务、凭据库原生模块）解压到 `<程序目录>/.gpilot/`；程序目录不可写时改用用户缓存目录（Linux `~/.cache/guthon-pilot/`、macOS `~/Library/Caches/guthon-pilot/`、Windows `%LOCALAPPDATA%\guthon-pilot\`）。
- 数据目录按以下顺序确定：环境变量 `GPILOT_HOME` → 从当前目录向上查找含 `pilot.json` 的目录 → 程序所在目录（旁边有 `pilot.json` 时）→ `~/GuthonPilot`。
- 运行期文件（守护进程的 socket 与 pid、沙箱状态、日志）在运行目录：`GPILOT_RUNTIME_DIR` → `$XDG_RUNTIME_DIR/gpilot-<uid>` → `<系统临时目录>/gpilot-<uid>`。日志在其中的 `logs/`，级别由 `pilot.json` 的 `log.level` 决定（默认 `info`；环境变量 `GPILOT_LOG_LEVEL` 优先）。
:::

## 凭据保存在哪里 {#credentials}

平台密码、数据库密码、SVN 密码与知识库 Key **只进系统凭据库**，配置文件里只写引用名 `credentialRef`（如 `gpilot/demo/dev01`、`gpilot/kb`）。VS Code 扩展也不保存密码，只是转交给 `gpilot` 存进凭据库。

读取顺序：

1. 环境变量 `GPILOT_CRED_<引用名>`：引用名转大写，非字母数字换成 `_`。例如 `gpilot/demo/dev01` → `GPILOT_CRED_GPILOT_DEMO_DEV01`。环境变量只读、不落盘。
2. 系统凭据库（服务名 `guthon-pilot`，账号为引用名）。

没有桌面的 Linux 服务器、CI 中通常没有 libsecret，`gpilot new` / `gpilot setup` 会提示：

```text
系统凭据库不可用：请设置环境变量 GPILOT_CRED_GPILOT_DEMO_DEV01 保存平台密码（不会落盘）
```

`gpilot doctor` 的“系统凭据库”一项会实际写入、读回并删除一个探测值，所以它与保存密码时的结果一致。

::: danger 不要把密码写进文件或对话
不要把密码写进 `project.json`（出现明文密码字段时加载失败）、脚本、任务产物或聊天内容。Agent 也被要求不索要密码：登录只由你执行 `gpilot login`。
:::

## 下一步

- [在 VS Code 中使用](/guide/vscode) · [在 Claude 桌面版中使用](/guide/claude-desktop)
- [新建项目与拉取方式](/guide/pull-modes)
- 想先体验：[五分钟上手（沙箱）](/guide/quick-start)
- 升级与卸载：[更新与卸载](/guide/update)
