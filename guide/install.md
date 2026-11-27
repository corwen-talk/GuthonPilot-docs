# 安装

GuthonPilot 是一个单文件程序 `gpilot`：自带运行时，**不需要安装 Node.js、Git 或任何开发工具**。下载、校验、放入安装目录、加入 PATH、接入客户端，都由安装程序一次完成。

安装包发布在公开仓库 [corwen-talk/GuthonPilot-releases](https://github.com/corwen-talk/GuthonPilot-releases/releases/latest)。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| 操作系统 | Windows 10/11 x64、macOS 13+（Apple 芯片或 Intel）、Ubuntu 22.04+ x64；路径可含中文与空格 |
| 客户端 | 以下至少一个：Claude 桌面版（Code 页签或聊天）、Codex 桌面应用、VS Code（Copilot Chat）、CodeBuddy |
| 系统凭据库 | Windows 凭据管理器 / macOS 钥匙串 / Linux libsecret；不可用时用环境变量（见下文） |

## Windows：双击安装 {#windows}

1. 打开 [最新版本](https://github.com/corwen-talk/GuthonPilot-releases/releases/latest)，下载 **`GuthonPilot-Setup.exe`**。
2. 双击运行。安装程序没有商业代码签名，Windows 可能提示“Windows 已保护你的电脑”：点 **更多信息 → 仍要运行**。
3. 在打开的窗口里按提示回答三个问题：知识库地址与 Key（可跳过）、要接入的客户端（已自动勾选检测到的）、第一个项目（演示项目或真实平台）。
4. 看到“按回车键关闭窗口…”即完成。

安装程序会：

- 把程序复制为 `%USERPROFILE%\GuthonPilot\gpilot.exe`；
- 把该目录加入**用户 PATH**（新开的命令行窗口中可直接输入 `gpilot`）；
- 运行配置向导 `gpilot setup`，写入所选客户端的配置。

::: tip 喜欢命令行？
在 PowerShell 中执行下面一行，效果相同，并且会先校验安装包的数字签名（见 [安装包的校验](#verify)）：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -c "[Net.ServicePointManager]::SecurityProtocol='Tls12';$w=New-Object Net.WebClient;$w.Encoding=[Text.Encoding]::UTF8;iex $w.DownloadString('https://github.com/corwen-talk/GuthonPilot-releases/releases/latest/download/install.ps1')"
```
:::

## macOS / Linux：一行安装 {#macos-linux}

打开“终端”，粘贴并回车：

```bash
curl -fsSL https://github.com/corwen-talk/GuthonPilot-releases/releases/latest/download/install.sh | sh
```

脚本会：

1. 按你的系统（macOS Apple 芯片 / Intel、Linux x64）下载对应的安装包；
2. 校验数字签名与 SHA-256；
3. 安装到 `~/GuthonPilot/gpilot`；
4. 把该目录写入 PATH（macOS 写 `~/.zprofile`，Linux 写 `~/.profile`，已有的 `~/.bashrc` / `~/.zshrc` 也会写）；
5. 启动配置向导 `gpilot setup`。

装完后**新开一个终端窗口**，`gpilot --version` 应输出版本号。

::: details 为什么 macOS 不提供双击安装？
没有 Apple 开发者账号就无法对程序做公证（notarization）。从浏览器下载的未公证程序会被 Gatekeeper 拦截（“无法打开，因为无法验证开发者”）。经 `curl` 下载的文件不带隔离标记，不会被拦截，所以 macOS 上请用上面的一行命令。程序本身已做 ad-hoc 签名，可以在 Apple 芯片上直接运行。
:::

## 接入客户端 {#clients}

配置向导会探测本机已安装的客户端并预先勾选。各客户端写入的位置：

| 客户端 | 写入的配置 | 打开方式 |
| --- | --- | --- |
| Claude 桌面版 · Code 页签 | 项目内 `.mcp.json`、`CLAUDE.md`、`.claude/`（命令、技能、钩子） | 在 Code 中打开项目目录，批准 “guthon” 服务 |
| Claude 桌面版 · 聊天 | 用户级 `claude_desktop_config.json`（固定连接一个项目） | 完全退出并重新打开 Claude |
| Codex 桌面应用 | 用户级 `~/.codex/config.toml`、项目内 `AGENTS.md` | 重启 Codex，打开项目目录 |
| VS Code（Copilot Chat） | 项目内 `.vscode/mcp.json`、`AGENTS.md`、`.github/copilot-instructions.md` | 打开项目目录，Agent 模式中启动 “guthon” |
| CodeBuddy | 项目内 `.codebuddy/mcp.json`、`CODEBUDDY.md` | 在“我的MCP”中批准 “guthon” |

之后想增加或去掉客户端，随时重新运行：

```bash
gpilot setup --clients claude-code,claude-desktop,codex,vscode
```

详细说明见 [接入客户端](/guide/clients)。

## 不用向导的安装（脚本化、CI） {#unattended}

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

已经下载了单文件程序（例如 `GuthonPilot-Setup.exe` 或解压后的 `gpilot-darwin-arm64`）时，也可以让它自己安装：

```bash
./gpilot-darwin-arm64 install                 # 复制到 ~/GuthonPilot、加入 PATH、启动向导
./gpilot-darwin-arm64 install --no-setup      # 只安装
./gpilot-darwin-arm64 install -- --yes --demo # “--” 之后的参数交给 gpilot setup
```

## 安装包的校验 {#verify}

每个版本的 `manifest.json` 列出所有安装包的 SHA-256 与大小，并带 Ed25519 数字签名。安装脚本与 `gpilot update` 用程序内置的公钥（keyId `5686c10cf211bf21`）校验签名，任何一步失败都不改动已安装的版本：

1. 下载 `manifest.json` 与对应平台的 `gpilot-<平台>.gz`；
2. 校验清单签名（`install.sh` 用 OpenSSL ≥ 3.0；`install.ps1` 用 .NET 的 Ed25519）；
3. 校验安装包的 SHA-256 与大小；
4. 解压、放入安装目录。

::: details 没有 openssl 时的后备校验
没有可用的 openssl（或 .NET 不支持 Ed25519，例如 Windows PowerShell 5.1）时，脚本先确认安装包的 SHA-256 与清单一致，再由刚下载的程序执行 `gpilot release verify` 校验清单签名。这比原生校验弱（只能发现清单被改动或损坏），需要严格校验时设置 `GPILOT_REQUIRE_OPENSSL=1` / `GPILOT_REQUIRE_NATIVE_VERIFY=1`。
:::

`GuthonPilot-Setup.exe` 由浏览器下载、直接运行，不经过脚本校验；它的 SHA-256 列在同一版本的 `SHA256SUMS.txt` 中，可以这样核对：

```powershell
Get-FileHash .\GuthonPilot-Setup.exe -Algorithm SHA256
```

也可以手动校验一个发布目录：

```bash
gpilot release verify --manifest manifest.json --file gpilot-linux-x64.gz
```

## 安装后的目录

```text
~/GuthonPilot/                 # 安装目录 = 数据目录（GPILOT_HOME）
  gpilot                       # 程序（Windows 为 gpilot.exe）
  .gpilot/assets-<版本>-<哈希>/  # 首次运行解压的内置资源
  pilot.json                   # 安装级配置
  projects/<项目>/             # 每个平台环境一个项目
  eval-reports/                # 评测报告
```

首次运行时，程序把内置资源（规则、模板、API 目录、GSS 语法分析器、沙箱种子、评测任务、凭据库原生模块）解压到 `<程序目录>/.gpilot/`；程序目录不可写时改用用户缓存目录（Linux `~/.cache/guthon-pilot/`、macOS `~/Library/Caches/guthon-pilot/`、Windows `%LOCALAPPDATA%\guthon-pilot\`）。

数据目录按以下顺序确定：环境变量 `GPILOT_HOME` → 从当前目录向上查找含 `pilot.json` 的目录 → 程序所在目录（旁边有 `pilot.json` 时）→ `~/GuthonPilot`。

运行期文件（守护进程的 socket 与 pid、沙箱状态、日志）在运行目录：`GPILOT_RUNTIME_DIR` → `$XDG_RUNTIME_DIR/gpilot-<uid>` → `<系统临时目录>/gpilot-<uid>`。日志在其中的 `logs/`，级别由 `pilot.json` 的 `log.level` 决定（默认 `info`；环境变量 `GPILOT_LOG_LEVEL` 优先）。

## 凭据保存在哪里

平台密码与知识库 Key **只进系统凭据库**，配置文件里只写引用名 `credentialRef`（如 `gpilot/demo/dev01`、`gpilot/kb`）。

读取顺序：

1. 环境变量 `GPILOT_CRED_<引用名>`：引用名转大写，非字母数字换成 `_`。例如 `gpilot/demo/dev01` → `GPILOT_CRED_GPILOT_DEMO_DEV01`。环境变量只读、不落盘。
2. 系统凭据库（服务名 `guthon-pilot`，账号为引用名）。

没有桌面的 Linux 服务器、CI 中通常没有 libsecret，`gpilot new` / `gpilot setup` 会提示：

```text
系统凭据库不可用：请设置环境变量 GPILOT_CRED_GPILOT_DEMO_DEV01 保存平台密码（不会落盘）
```

`gpilot doctor` 的“系统凭据库”一项会实际写入、读回并删除一个探测值，所以它与保存密码时的结果一致。

::: danger 不要把密码写进文件或对话
不要把密码写进 `project.json`（出现明文密码字段时加载失败）、脚本、任务产物或聊天内容。Agent 也被要求不索要密码：登录只由你在终端执行 `gpilot login`。
:::

## 下一步

- 想先体验：[五分钟上手（沙箱）](/guide/quick-start)
- 接入客户端的细节：[接入客户端](/guide/clients)
- 升级与卸载：[更新与卸载](/guide/update)
