# 更新与卸载

## 从源码运行时

`gpilot update` 只适用于单文件安装版。从源码运行时它会拒绝：

```text
UNSUPPORTED: 当前版本尚不支持：gpilot update 只适用于单文件安装版；从源码运行时请用 git 更新
```

请这样更新：

```bash
cd GuthonPilot
git pull
pnpm i
pnpm gpilot daemon stop              # 让旧版守护进程退出
pnpm gpilot update --rewrite-clients # 用当前代码重写各项目的客户端受管区块
```

`--rewrite-clients` 会遍历 `projects/` 下的每个项目，按其已接入的客户端重写受管内容：

```text
已重写 ~/GuthonPilot/projects/demo 中 claude-code, codex, codebuddy, vscode 的配置（1 个文件有变化）
已重写 ~/GuthonPilot/projects/eval-E01-mwzdvxqr 中 claude-code 的配置（0 个文件有变化）
```

之后重启已打开的客户端。

## 单文件安装版：gpilot update

::: warning 发布渠道尚未确定（Q-03）
没有默认的发布地址。你必须用 `--from` 或环境变量 `GPILOT_RELEASE_URL` 指定一个发布目录（含 `manifest.json` 与 `gpilot-<平台>.gz`），否则：

```text
未配置发布地址：用 --from <地址或目录> 或环境变量 GPILOT_RELEASE_URL 指定（发布渠道待确认，见 Q-03）
```

另外，Windows 上的自更新替换还没有在真实机器上测试过。
:::

```bash
gpilot update --check                         # 只检查有没有更新的已签名版本
gpilot update                                 # 交互确认后更新
gpilot update --yes                           # 不询问（非交互环境必须加）
gpilot update --from /mnt/releases/0.2.0      # 指定发布目录或地址
gpilot update --to 0.1.0                      # 安装指定版本（允许重装或降级）
```

| 参数 | 说明 |
| --- | --- |
| `--check` | 只检查：输出“已是最新版本：…”或“有新版本：… → …” |
| `--from <地址或目录>` | 发布来源；缺省用 `GPILOT_RELEASE_URL` |
| `--to <版本>` / `--version=<版本>` | 安装指定版本；必须与已签名清单中的版本一致（单独的 `--version` 是打印 gpilot 版本） |
| `--yes` | 不询问确认 |
| `--rewrite-clients` | 只重写各项目的客户端受管区块（update 自己在最后一步调用） |

同版本不做任何操作；发布地址上的版本不比当前新时拒绝降级，确需降级或重装时用 `--to`。

### 更新的步骤

1. 校验发布清单的 Ed25519 签名（只信任内置公钥）。
2. 下载产物，校验 SHA-256 与大小；**未通过校验的字节不落盘**。
3. 解压到程序旁的 `<程序名>.new`。
4. 冒烟运行新程序的 `--version`，输出不符时放弃：“新版本试运行失败（…），已保留旧版”。
5. 停止旧版守护进程。
6. 原子替换：POSIX 上先建硬链接备份再 rename；Windows 上先把运行中的程序改名为 `gpilot.old.exe` 再移入新文件。
7. 由**新程序**重写各项目的客户端受管区块。

```text
已更新到 <版本>：<程序路径>
已停止旧版守护进程，下次使用时以新版启动
已重写 … 中 … 的配置（N 个文件有变化）
已打开的客户端仍在使用旧版 MCP 服务，重启客户端后生效
```

### 失败与中断

- 任何一步失败都保留旧版。签名不符时拒绝替换并以非 0 退出。
- 更新被中断（断电、杀进程）时，下次启动单文件程序会按程序旁的 `.<程序名>.update.json` 恢复并清理：“检测到被中断的更新，已恢复旧版：…”。
- 程序已替换但客户端配置没重写完时，下次启动会提示执行 `gpilot update --rewrite-clients`。
- 同时只允许一个更新进行（“另一个更新正在进行（pid …）”）。这个锁是“先检查后写入”，极端情况下两个同时启动的更新仍可能竞争。
- 旧的资源解压目录（`.gpilot/assets-<旧版本>-…`）不会自动删除，可以手动清理。

::: details 测试用的公钥覆盖
环境变量 `GPILOT_TRUSTED_KEY_FILE` 只供测试使用：从源码运行时接受；在单文件安装版中，除非同一命令行显式加隐藏参数 `--allow-key-override`，否则直接报错，避免残留的环境变量悄悄改变信任根。正常使用时不要设置它。
:::

## 卸载

### 卸载客户端配置

```bash
cd ~/GuthonPilot/projects/<项目>
gpilot uninstall                    # 本项目接入的全部客户端
gpilot uninstall --client codex     # 只卸载一个
```

只移除 GuthonPilot 写入的内容：GuthonPilot 创建的文件被删除；原有文件只去掉受管区块或 `guthon` 条目，内容与安装前**逐字节一致**。安装记录在 `.pilot/adapters.json`。

::: tip Codex 的配置是用户级的
`~/.codex/config.toml` 被所有项目共用。在一个项目里卸载 Codex 时，只要同一安装下、同一用户主目录的其他项目仍接入着 Codex（或本项目从未写过它），用户级配置中的 guthon 服务就保留；最后一个使用它的项目卸载时才移除。详见 [接入客户端](/guide/clients)。
:::

### 完全移除 GuthonPilot

1. 在每个项目中执行 `gpilot uninstall`（或至少在每个接入过客户端的项目中执行）。
2. 停止后台进程：

   ```bash
   gpilot daemon stop
   gpilot sandbox down
   ```

3. 如果保存过密码或 Key，从系统凭据库中删除服务名为 `guthon-pilot` 的条目。
4. 删除安装目录（默认 `~/GuthonPilot`）。**这会删除 `projects/` 下的全部工作副本、基线、任务产物与审计日志**，请先确认平台上已有你需要的内容，或先备份。

::: danger 不要只删除 .pilot/
`.pilot/` 中的基线、暂存、回执、审计日志是不可丢失的数据（基线缺失时 GuthonPilot 拒绝写入平台）。只有 `index.db` 是可重建的。
:::
