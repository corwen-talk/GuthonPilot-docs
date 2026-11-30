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
      text: 在 VS Code 中使用
      link: /guide/vscode
    - theme: alt
      text: 五分钟上手（沙箱）
      link: /guide/quick-start
    - theme: alt
      text: 常见问题
      link: /qa/
features:
  - title: 双击安装，回车到底
    details: Windows 下载 GuthonPilot-Setup.exe 双击即可，每个问题直接按回车就用默认值；macOS 在“终端”里粘贴一行。安装程序还会顺带装好 VS Code 与 Claude 桌面版的扩展。
  - title: VS Code 侧边栏
    details: 左侧点 GuthonPilot 图标，“开始”面板里一键安装、新建项目、拉取源码、调整拉取范围、接入 AI 客户端，安装目录和项目目录点“更改”就能换。
  - title: Claude 桌面版扩展
    details: 双击 GuthonPilot.mcpb，在 Claude 弹出的对话框里选好项目目录，就能在聊天中让 Claude 读懂、修改、校验谷神项目。
  - title: 三种拉取方式
    details: 平台接口（2.0 及以上，可确认后推送回平台）、平台主数据库（1.5 等老版本，填平台账号后可经平台接口上传修改）、SVN 仓库（老项目，默认只读）；子系统不填就是全部，也能按子系统、数据源、对象类型和名称只拉取一部分。
  - title: 写之前先校验
    details: GSS 语法与语义、平台 API、引用、SQL、规范、页面结构在推送前全部检查；写平台只有一条路：暂存 → 校验 → 计划 → 你确认 → 推送 → 回读。
  - title: 沙箱先行
    details: 自带模拟开发平台与 WMS 样例（含 5 个埋入缺陷），没有真实环境也能完整练习。
---
