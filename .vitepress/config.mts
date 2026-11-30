import { defineConfig } from 'vitepress';

// 网站发布在公开的文档仓库（源码仓库是私有的）。仓库名与路径前缀可用环境变量覆盖。
const docsRepo = process.env.GPILOT_DOCS_REPO ?? 'corwen-talk/GuthonPilot-docs';
// GitHub Pages 项目站点的路径前缀；自定义域名或本地预览时可用 GPILOT_SITE_BASE=/ 覆盖。
const base = process.env.GPILOT_SITE_BASE ?? `/${docsRepo.split('/')[1]}/`;

export default defineConfig({
  lang: 'zh-CN',
  title: 'GuthonPilot',
  description: '谷神低码平台的 AI 自动开发套件：使用教程与问题记录',
  base,
  cleanUrls: true,
  lastUpdated: true,
  head: [['link', { rel: 'icon', href: `${base}favicon.svg` }]],
  themeConfig: {
    logo: '/favicon.svg',
    nav: [
      { text: '使用教程', link: '/guide/introduction', activeMatch: '/guide/' },
      { text: '参考', link: '/reference/cli', activeMatch: '/reference/' },
      { text: '问题记录 QA', link: '/qa/', activeMatch: '/qa/' },
    ],
    sidebar: {
      '/guide/': [
        {
          text: '入门',
          items: [
            { text: '介绍与核心概念', link: '/guide/introduction' },
            { text: '安装（Windows 双击 / macOS）', link: '/guide/install' },
            { text: '在 VS Code 中使用', link: '/guide/vscode' },
            { text: '在 Claude 桌面版中使用', link: '/guide/claude-desktop' },
            { text: '浏览器网页助手（Chrome）', link: '/guide/chrome' },
            { text: '新建项目与拉取方式', link: '/guide/pull-modes' },
            { text: '五分钟上手（沙箱）', link: '/guide/quick-start' },
            { text: '接入其他客户端', link: '/guide/clients' },
          ],
        },
        {
          text: '日常开发',
          items: [
            { text: '连接真实平台（接口方式）', link: '/guide/real-platform' },
            { text: '任务工作流', link: '/guide/workflow' },
            { text: '读懂代码（/guthon-explain）', link: '/guide/explain' },
            { text: '修改与修复（/guthon-dev、/guthon-fix）', link: '/guide/develop' },
            { text: '新建对象', link: '/guide/create' },
            { text: '本地校验', link: '/guide/validate' },
            { text: '同步、确认与推送', link: '/guide/sync' },
            { text: '冲突、恢复与回退', link: '/guide/recovery' },
            { text: '验证与完成', link: '/guide/verify' },
          ],
        },
        {
          text: '进阶',
          items: [
            { text: '知识库与经验沉淀', link: '/guide/knowledge' },
            { text: '只读数据库核对', link: '/guide/database' },
            { text: '诊断问题（/guthon-diagnose）', link: '/guide/diagnose' },
            { text: '评测', link: '/guide/eval' },
            { text: '更新与卸载', link: '/guide/update' },
            { text: '真实环境录制与校准', link: '/guide/real-environment' },
          ],
        },
      ],
      '/reference/': [
        {
          text: '参考',
          items: [
            { text: 'CLI 命令', link: '/reference/cli' },
            { text: 'MCP 工具', link: '/reference/mcp-tools' },
            { text: '配置文件', link: '/reference/config' },
            { text: '目录与文件', link: '/reference/files' },
            { text: '权限级别与确认', link: '/reference/permissions' },
            { text: '诊断码', link: '/reference/diagnostics' },
            { text: '错误码', link: '/reference/errors' },
          ],
        },
      ],
      '/qa/': [
        {
          text: '问题记录',
          items: [
            { text: '常见问题', link: '/qa/' },
            { text: '故障排查', link: '/qa/troubleshooting' },
            { text: '已知限制与待确认事项', link: '/qa/known-issues' },
            { text: '如何提交问题', link: '/qa/report' },
          ],
        },
      ],
    },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: { noResultsText: '没有找到结果', resetButtonTitle: '清除', footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' } },
        },
      },
    },
    socialLinks: [{ icon: 'github', link: `https://github.com/${docsRepo}` }],
    editLink: { pattern: `https://github.com/${docsRepo}/edit/main/:path`, text: '在 GitHub 上编辑此页' },
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一页', next: '下一页' },
    lastUpdated: { text: '最后更新' },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '菜单',
    darkModeSwitchLabel: '外观',
    footer: { message: 'GuthonPilot 使用教程', copyright: '内容随版本更新；以仓库中的 docs/spec.md 为准' },
  },
});
