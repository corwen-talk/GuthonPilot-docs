---
layout: home
hero:
  name: GuthonPilot
  text: 谷神低码平台的 AI 开发助手
  tagline: 不用记命令：Windows 双击安装，在 VS Code 侧边栏里点几下就能新建项目、拉取源码、接入 AI 客户端。让 Claude 桌面版、Codex、VS Code，以及 CodeBuddy、Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code 里的 Agent 从一句话需求完成分析、编码、校验、同步与验证——每一次写平台都由你确认。
  actions:
    - theme: brand
      text: 第一步：安装
      link: /guide/install
    - theme: alt
      text: 各软件怎么装
      link: '#install-everywhere'
    - theme: alt
      text: 在 VS Code 中使用
      link: /guide/vscode
    - theme: alt
      text: 五分钟上手（沙箱）
      link: /guide/quick-start
    - theme: alt
      text: 常见问题
      link: /qa/
features:
  - title: 双击安装，三步完成
    details: Windows 下载 GuthonPilot-Setup.exe 双击，只问安装目录、项目目录和“把插件装到哪些软件”，都可以直接回车；macOS 在“终端”里粘贴一行。
  - title: VS Code 侧边栏
    details: 左侧点 GuthonPilot 图标：新建项目、拉取源码、上传修改都是点按钮。源码按系统展示，页面可以预览并在界面上改属性，还能全文搜索、看每次拉取改了什么。
  - title: 十种 AI 软件都能接
    details: Claude 桌面版、Claude Code、Codex、VS Code Copilot，以及 CodeBuddy、Trae、通义灵码、Qoder、文心快码 Comate、Qwen Code。安装时勾选，或在项目卡片里点“接入 AI 客户端”。每种怎么装见下方对照表。
  - title: 三种拉取方式
    details: 平台接口（2.0 及以上，可确认后推送回平台）、平台主数据库（1.5 等老版本，填平台账号后可经平台接口上传修改）、SVN 仓库（老项目，默认只读）；子系统不填就是全部，也能按子系统、数据源、对象类型和名称只拉取一部分。
  - title: 写之前先校验
    details: GSS 语法与语义、平台 API、引用、SQL、规范、页面结构在推送前全部检查；写平台只有一条路：暂存 → 校验 → 计划 → 你确认 → 推送 → 回读。
  - title: 沙箱先行
    details: 自带模拟开发平台与 WMS 样例（含 5 个埋入缺陷），没有真实环境也能完整练习。
---

## 在各个软件里怎么装 {#install-everywhere}

GuthonPilot 由一个**主程序**和各软件里的**插件**组成。先装主程序，再把插件装进你用的软件——Windows 的安装程序会一次做完这两步。

### 第一步：装主程序（所有人都要做）

| 你的电脑 | 怎么装 |
| --- | --- |
| **Windows** | 打开 [发布页](https://github.com/corwen-talk/GuthonPilot-releases/releases/latest)，下载 **GuthonPilot-Setup.exe**，双击。只问三件事：安装目录、项目目录、把插件装到哪些软件，都可以直接回车。详见 [Windows 安装](/guide/install#windows) |
| **macOS** | 打开“终端”，粘贴下面这一行并回车。详见 [macOS 安装](/guide/install#macos) |

```bash
curl -fsSL https://github.com/corwen-talk/GuthonPilot-releases/releases/latest/download/install.sh | sh
```

### 第二步：把插件装进你用的软件

Windows 安装程序的第 3 步会列出下面这些软件，勾选即可。没有在那一步勾选、或者用的是 macOS，按下表手动装。

| 软件 | 怎么装 | 装好后在哪里用 | 教程 |
| --- | --- | --- | --- |
| **VS Code** | 安装程序勾选 VS Code 自动安装；或在 VS Code 扩展视图右上角 **…** → **从 VSIX 安装**，选发布页下载的 `GuthonPilot.vsix` | 左侧活动栏的 GuthonPilot 图标 | [在 VS Code 中使用](/guide/vscode) |
| **Claude 桌面版（聊天）** | 安装程序勾选 Claude Desktop；或双击发布页下载的 `GuthonPilot.mcpb`，在弹出的对话框里点 **安装** 并选择项目目录 | Claude 的聊天窗口 | [在 Claude 桌面版中使用](/guide/claude-desktop) |
| **Claude Code**（含 Claude 桌面版的 Code 页签） | 安装程序勾选 Claude Code，之后新建的项目自动接入；已有项目在 VS Code 的项目卡片 → 更多操作 → **接入 AI 客户端** 里勾选 | 在项目文件夹里打开 Claude Code | [Claude Code](/guide/clients#claude-code) |
| **Codex** | 同上，勾选 Codex | 在项目文件夹里打开 Codex | [Codex](/guide/clients#codex) |
| **CodeBuddy（腾讯）** | 同上，勾选 CodeBuddy；接入后在 CodeBuddy 的“我的 MCP”里批准启用 `guthon` | CodeBuddy 的对话窗口 | [CodeBuddy](/guide/clients#codebuddy) |
| **Trae（字节）** | 同上，勾选 Trae；接入后在 Trae 的 设置 → MCP 里打开“启用项目级 MCP” | Trae 的对话窗口 | [国内的编程 Agent](/guide/clients#china) |
| **通义灵码（阿里）** | 同上，勾选通义灵码；接入后重启灵码，在 个人设置 → MCP 里确认 `guthon` 已启用 | 灵码的智能体模式 | [国内的编程 Agent](/guide/clients#china) |
| **Qoder（阿里）** | 同上，勾选 Qoder；首次打开项目时批准 `guthon` 服务 | Qoder 的对话窗口 | [国内的编程 Agent](/guide/clients#china) |
| **文心快码 Comate（百度）** | 同上，勾选 Comate；接入后在 Comate 的 MCP 面板点“更新” | Comate 的对话窗口 | [国内的编程 Agent](/guide/clients#china) |
| **Qwen Code** | 同上，勾选 Qwen Code；在项目目录里启动 `qwen`，用 `/mcp` 查看 | 终端里的 Qwen Code | [国内的编程 Agent](/guide/clients#china) |
| **Chrome / Edge 浏览器** | 下载发布页的 `GuthonPilot-chrome.zip`，解压后在 `chrome://extensions` 打开“开发者模式”，点 **加载已解压的扩展程序** | 在平台网页上选中文字后点右键 | [浏览器网页助手](/guide/chrome) |

::: tip 基于 VS Code 的编辑器也能装侧边栏
Trae、CodeBuddy IDE、Qoder、灵码 IDE 都基于 VS Code。在它们的扩展视图里用 **从 VSIX 安装** 装上 `GuthonPilot.vsix`，就能得到和 VS Code 里一样的 GuthonPilot 侧边栏。
:::

::: warning 哪些已经在真实软件里验证过
主程序的安装与升级在 Windows 和 Linux 上有自动化验证。各软件里的插件目前只在模拟环境中测试过，国内几款 Agent 的配置位置取自公开资料。装好后如果在软件里看不到 `guthon`，请按 [问题反馈](/qa/report) 把软件名和它的 MCP 设置界面截图发给维护者。
:::

### 第三步：新建项目

装好后，在 VS Code（或上面任一基于 VS Code 的编辑器）左侧点 GuthonPilot 图标 → **＋ 新建项目**，填项目名和平台地址即可，见 [新建项目](/guide/vscode#new-project)。只想先看看，点“建一个演示项目”，不需要账号。
