# 安装

GuthonPilot 最终以单文件程序 `gpilot` 分发，不需要预装 Node。但**正式发布渠道还没有确定**，所以今天你需要从源码运行，或者自己构建单文件产物。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| 操作系统 | Windows 10/11 x64、macOS 13+（arm64 / x64）、Ubuntu 22.04+ x64；路径可含中文与空格 |
| 从源码运行 | Node.js 20 或更高、pnpm 10 |
| 系统凭据库 | Windows 凭据管理器 / macOS 钥匙串 / Linux libsecret；不可用时用环境变量（见下文） |
| 客户端 | Claude 桌面应用（Code）、Codex 桌面应用、CodeBuddy、VS Code（Copilot Chat）中至少一个 |

::: warning 未实测的平台
单文件产物只在 **linux-x64** 的无 Node 环境中实测通过。Windows / macOS 产物、Windows 上的自更新替换和 `install.ps1` 都还没有在真实机器上运行过。
:::

## 方式一：从源码运行（目前推荐）

1. 取得仓库并安装依赖（源码仓库是私有的，需要仓库管理员为你开通访问权限）：

   ```bash
   git clone https://github.com/corwen-talk/GuthonPilot.git
   cd GuthonPilot
   pnpm i
   ```

2. 用 `pnpm gpilot` 代替 `gpilot`（它就是 `tsx packages/cli/src/bin.ts`）：

   ```bash
   pnpm gpilot --version
   pnpm gpilot --help
   ```

3. 运行安装向导（见 [五分钟上手](/guide/quick-start) 或 [连接真实平台](/guide/real-platform)）：

   ```bash
   pnpm gpilot setup
   ```

::: tip 本教程中的命令
教程里写的 `gpilot …`，从源码运行时都换成 `pnpm gpilot …`（在仓库根目录执行），或者给 `tsx` 起一个别名。`pnpm` 在仓库根目录运行脚本，因此在其他目录操作时请加 `-w <项目名>` 指定项目。
:::

从源码运行时，`gpilot setup` 写入客户端配置的启动命令是 **node 的绝对路径 + tsx 加载器 + bin.ts 的绝对路径**，例如：

```json
{
  "mcpServers": {
    "guthon": {
      "command": "/opt/node22/bin/node",
      "args": ["--require", "…/tsx/dist/preflight.cjs", "--import", "file:///…/tsx/dist/loader.mjs", "~/GuthonPilot/packages/cli/src/bin.ts", "mcp"]
    }
  }
}
```

所以移动仓库目录、升级 Node 或重装依赖后，要重新执行一次 `gpilot setup`。`gpilot doctor` 会检查这个路径是否仍有效。

## 方式二：自己构建单文件产物

```bash
pnpm build:bin                       # 当前平台
pnpm build:bin --target linux-x64    # 指定平台：linux-x64 | win-x64 | darwin-arm64 | darwin-x64 | all
```

产物在 `dist/gpilot-<平台>[.exe]`，同时生成发布用的 `.gz`。产物基于 Bun 1.4.4 编译，运行时本身约 107 MB：linux-x64 解压后约 116 MB，`.gz` 约 55 MB（体积上限按下载的 `.gz` 判断）。

首次运行时，程序把内置资源（规则、模板、API 目录、GSS 语法分析器、沙箱种子、评测任务、凭据库原生模块）解压到 `<程序目录>/.gpilot/assets-<版本>-<哈希>/`；程序目录不可写时改用用户缓存目录（Linux `~/.cache/guthon-pilot/`、macOS `~/Library/Caches/guthon-pilot/`、Windows `%LOCALAPPDATA%\guthon-pilot\`）。

交叉编译时 Bun 会从 npm 下载目标平台的运行时；网络不可用时该目标失败，其余继续。

## 方式三：一行安装脚本（发布渠道确定后）

::: warning 发布渠道尚未公布（Q-03）
发布地址目前是占位值，随仓库提交的签名公钥是**测试公钥**（私钥已丢弃）。在发布渠道与签名密钥保管人确定之前，下面的脚本无法直接使用：不设置 `GPILOT_RELEASE_URL` 时脚本会以“未设置发布地址”退出。
:::

Linux / macOS：

```bash
GPILOT_RELEASE_URL=<发布目录> curl -fsSL <发布目录>/install.sh | sh
```

Windows（PowerShell）：

```powershell
$env:GPILOT_RELEASE_URL = '<发布目录>'
powershell -ExecutionPolicy Bypass -c "irm <发布目录>/install.ps1 | iex"
```

脚本按以下顺序工作，任何一步失败都不改动已安装的版本：

1. 下载 `manifest.json` 与对应平台的产物（`gpilot-<平台>.gz`）。
2. 用内置公钥校验清单的 Ed25519 签名（`install.sh` 优先用 OpenSSL ≥ 3.0）。
3. 校验产物的 SHA-256 与大小。
4. 解压，放入安装目录。
5. 启动 `gpilot setup`。

可用的环境变量：

| 变量 | 作用 |
| --- | --- |
| `GPILOT_RELEASE_URL` | 发布目录（含 `manifest.json` 与产物），必须设置 |
| `GPILOT_INSTALL_DIR` | 安装目录，默认 `~/GuthonPilot`（Windows `%USERPROFILE%\GuthonPilot`） |
| `GPILOT_NO_SETUP=1` | 装完不启动 `gpilot setup` |
| `GPILOT_SETUP_ARGS` | 传给 `gpilot setup` 的参数；`install.sh` 在没有终端时提示你手动执行 setup |
| `GPILOT_REQUIRE_OPENSSL=1` | （`install.sh`）没有支持 Ed25519 的 openssl 时拒绝安装 |
| `GPILOT_REQUIRE_NATIVE_VERIFY=1` | （`install.ps1`）.NET 不支持 Ed25519 时拒绝安装 |

::: details 没有 openssl 时的后备校验
没有可用的 openssl 时，`install.sh` 先确认产物的 SHA-256 与清单一致，再由刚下载的程序自己执行 `gpilot release verify` 校验清单签名。这比 openssl 校验弱（只能发现清单被改动或损坏），需要严格校验时设置 `GPILOT_REQUIRE_OPENSSL=1`。
:::

你也可以手动校验一个发布目录：

```bash
gpilot release verify --manifest manifest.json --file gpilot-linux-x64.gz
```

仍在使用测试公钥时，输出会带一行“注意：受信公钥仍是随仓库提交的测试公钥，正式发布前必须替换（Q-03）”。

## 安装后的目录

```text
~/GuthonPilot/                 # 安装目录 = 数据目录（GPILOT_HOME）
  gpilot                       # 单文件安装时的程序
  .gpilot/assets-<版本>-<哈希>/  # 首次运行解压的资源（单文件安装）
  pilot.json                   # 安装级配置
  projects/<项目>/             # 每个平台环境一个项目
  eval-reports/                # 评测报告
```

数据目录按以下顺序确定：环境变量 `GPILOT_HOME` → 从当前目录向上查找含 `pilot.json` 的目录 → `~/GuthonPilot`。

运行期文件（守护进程的 socket 与 pid、沙箱状态、日志）在运行目录：`GPILOT_RUNTIME_DIR` → `$XDG_RUNTIME_DIR/gpilot-<uid>` → `<系统临时目录>/gpilot-<uid>`。日志在其中的 `logs/`，级别由 `pilot.json` 的 `log.level` 决定（默认 `info`；环境变量 `GPILOT_LOG_LEVEL` 优先）。

## 凭据保存在哪里

平台密码与知识库 Key **只进系统凭据库**，配置文件里只写引用名 `credentialRef`（如 `gpilot/demo/dev01`、`gpilot/kb`）。

读取顺序：

1. 环境变量 `GPILOT_CRED_<引用名>`：引用名转大写，非字母数字换成 `_`。例如 `gpilot/demo/dev01` → `GPILOT_CRED_GPILOT_DEMO_DEV01`。环境变量只读、不落盘。
2. 系统凭据库（服务名 `guthon-pilot`，账号为引用名）。

没有桌面的 Linux 容器、CI 中通常没有 libsecret，`gpilot new` / `gpilot setup` 会提示：

```text
系统凭据库不可用：请设置环境变量 GPILOT_CRED_GPILOT_DEMO_DEV01 保存平台密码（不会落盘）
```

`gpilot doctor` 的“系统凭据库”一项会实际写入、读回并删除一个探测值，所以它与保存密码时的结果一致。在我们的测试容器里：

```text
[WARN] 系统凭据库: 不可用（Couldn't access platform storage: AccessDenied）
       -> 密码与 Key 改用环境变量 GPILOT_CRED_<引用名> 提供（不落盘）；桌面系统上请确认钥匙串 / 凭据管理器 / libsecret 可用
```

::: danger 不要把密码写进文件或对话
不要把密码写进 `project.json`（出现明文密码字段时加载失败）、脚本、任务产物或聊天内容。Agent 也被要求不索要密码：登录只由你在终端执行 `gpilot login`。
:::

## 下一步

- 想先体验：[五分钟上手（沙箱）](/guide/quick-start)
- 接入客户端的细节：[接入客户端](/guide/clients)
- 升级与卸载：[更新与卸载](/guide/update)
