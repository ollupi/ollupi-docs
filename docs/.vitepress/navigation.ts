import type { DefaultTheme } from 'vitepress'

type Label = { en: string; zh: string }
type Article = Label & { link: string }
type Group = Label & { items: Article[]; collapsed?: boolean; reading?: 'start' | 'choices' }
type Section = Label & { compact: Label; groups: Group[] }

// Public routes can span several source directories. The same section owns the
// top tab, its first article, the local reading order and the mobile label.
const guides: Group[] = [
  {
    en: 'Overview', zh: '使用入门',
    items: [{ en: 'Start here', zh: '从这里开始', link: 'guide/' }],
  },
  {
    en: 'Mac quickstart', zh: 'Mac 快速入门',
    items: [
      { en: 'Install and start on Mac', zh: '安装与首次使用', link: 'app/' },
      { en: 'Local or remote server', zh: '使用本机或连接服务器', link: 'app/connection' },
      { en: 'Connect a model', zh: '连接模型', link: 'app/models' },
    ],
  },
  {
    en: 'Everyday work', zh: '日常使用',
    items: [
      { en: 'Folders and workspaces', zh: '文件夹与工作区', link: 'app/workspaces' },
      { en: 'Conversations and files', zh: '对话、附件与搜索', link: 'app/sessions' },
      { en: 'Approvals and permissions', zh: '审批与权限', link: 'app/permissions' },
      { en: 'Files, terminal and tasks', zh: '文件、终端与任务面板', link: 'app/panels' },
      { en: 'Manage memory', zh: '管理记忆', link: 'app/memory' },
    ],
  },
  {
    en: 'Tools and extensions', zh: '工具与扩展', reading: 'start', collapsed: true,
    items: [
      { en: 'Browse together', zh: '使用内置浏览器', link: 'app/browser' },
      { en: 'Skills and built-in tools', zh: '技能与内置工具', link: 'app/capabilities' },
      { en: 'Connect MCP tools', zh: '接入 MCP 工具', link: 'app/mcp' },
    ],
  },
  {
    en: 'Collaboration and automation', zh: '任务协作与自动化', reading: 'start', collapsed: true,
    items: [
      { en: 'Super Agent and subagents', zh: 'Super Agent 与子 agent', link: 'app/delegate' },
      { en: 'Schedule a message', zh: '定时发送与暂停', link: 'app/automation' },
      { en: 'Monitor X with Radar', zh: '用 Radar 跟踪 X', link: 'app/radar' },
    ],
  },
  {
    en: 'iPhone and handoff', zh: 'iPhone 与跨设备使用', reading: 'start',
    items: [
      { en: 'Install on iPhone', zh: '安装 iPhone 版与续签', link: 'iphone/' },
      { en: 'Connect to a server', zh: '填写服务器与令牌', link: 'iphone/connect' },
      { en: 'Continue work from Mac', zh: '接着 Mac 上的对话', link: 'app/clients' },
      { en: 'Find conversations', zh: '工作区、对话与搜索', link: 'iphone/inbox' },
      { en: 'Review actions and questions', zh: '处理审批和提问', link: 'iphone/approvals' },
      { en: 'Reconnect or sign out', zh: '断线排查与清除缓存', link: 'iphone/offline' },
    ],
  },
  {
    en: 'Settings and maintenance', zh: '设置与维护', reading: 'start',
    items: [
      { en: 'Appearance, language and notifications', zh: '外观、语言与通知', link: 'app/appearance' },
      { en: 'Keyboard shortcuts', zh: '常用快捷键', link: 'reference/features' },
      { en: 'Updates, backups and migration', zh: '更新、备份与换机', link: 'app/config' },
      { en: 'Troubleshooting', zh: '常见故障', link: 'app/troubleshooting' },
    ],
  },
]

const deployment: Group[] = [
  {
    en: 'Plan your deployment', zh: '部署前准备',
    items: [
      { en: 'Deployment options and requirements', zh: '部署方案与运行条件', link: 'integrate/' },
      { en: 'Set up a runner', zh: '配置执行环境', link: 'operate/providers' },
    ],
  },
  {
    en: 'Choose one host', zh: '启动网关 · 选一种', reading: 'choices',
    items: [
      { en: 'Docker on Linux or NAS', zh: 'Linux 或 NAS 上的 Docker', link: 'operate/docker' },
      { en: 'Always-on Mac', zh: '常开 Mac 部署', link: 'operate/server' },
    ],
  },
  {
    en: 'Choose how to connect', zh: '设备接入 · 选一种', reading: 'choices',
    items: [
      { en: 'Home network', zh: '家庭局域网接入', link: 'operate/access' },
      { en: 'Cloudflare Tunnel', zh: '外网接入 · Cloudflare Tunnel', link: 'operate/cloudflare-tunnel' },
    ],
  },
  {
    en: 'Server reference', zh: '服务参考',
    items: [
      { en: 'ollupi serve options', zh: 'ollupi serve 参数参考', link: 'operate/serve' },
      { en: 'Configuration and storage', zh: '部署配置与数据存储', link: 'operate/storage' },
    ],
  },
  {
    en: 'Operations', zh: '日常运维', reading: 'start',
    items: [
      { en: 'Monitor and troubleshoot', zh: '监控与故障排查', link: 'integrate/operations' },
      { en: 'Backup and recovery', zh: '备份、升级与恢复', link: 'operate/backup' },
    ],
  },
  {
    en: 'Scale up', zh: '容量与扩容', reading: 'start',
    items: [
      { en: 'Capacity and limits', zh: '容量与限流', link: 'integrate/capacity' },
      { en: 'Shard topology and failover', zh: '分片拓扑与故障接管', link: 'integrate/deploy' },
    ],
  },
]

const development: Group[] = [
  {
    en: 'Overview', zh: '开发入门',
    items: [{ en: 'Developer guide', zh: '开发指南', link: 'develop/' }],
  },
  {
    en: 'Embed in Go', zh: '嵌入 Go 服务',
    items: [
      { en: 'Embed the engine', zh: '嵌入引擎', link: 'integrate/embed' },
      { en: 'Extension points', zh: '扩展点', link: 'integrate/extend' },
      { en: 'Go configuration reference', zh: 'Go 宿主配置参考', link: 'integrate/config' },
      { en: 'Multi-process Go example', zh: '多进程 Go 示例', link: 'integrate/shard-example' },
    ],
  },
  {
    en: 'Desktop processes', zh: '桌面端进程', reading: 'start',
    items: [
      { en: 'Desktop architecture', zh: '桌面端架构', link: 'desktop/architecture' },
      { en: 'Main process', zh: '主进程', link: 'desktop/main-process' },
      { en: 'Local runtime', zh: '本机运行时', link: 'desktop/sidecar' },
      { en: 'Renderer and state', zh: '渲染进程与状态管理', link: 'desktop/renderer' },
      { en: 'Timeline and message rendering', zh: '对话时间线与消息渲染', link: 'desktop/timeline' },
    ],
  },
  {
    en: 'Desktop features', zh: '桌面端功能实现', reading: 'start',
    items: [
      { en: 'Desktop configuration', zh: '桌面端配置如何保存', link: 'desktop/config' },
      { en: 'Side panels', zh: '侧边面板', link: 'desktop/side-panels' },
    ],
  },
  {
    en: 'Browser internals', zh: '内置浏览器', reading: 'start',
    items: [
      { en: 'Browser lifecycle', zh: '浏览器架构与生命周期', link: 'desktop/browser' },
      { en: 'Browser tools and automation', zh: '浏览器工具与自动化', link: 'desktop/browser-tools' },
    ],
  },
]

const architecture: Group[] = [
  {
    en: 'System design', zh: '系统设计',
    items: [
      { en: 'From Mac to iPhone', zh: '一次任务如何跨设备完成', link: 'architecture/' },
      { en: 'Core concepts', zh: '核心概念', link: 'intro/concepts' },
      { en: 'Why pool agents?', zh: '为什么要池化 Agent', link: 'intro/why' },
      { en: 'Engine components', zh: '引擎分层与组件', link: 'engine/architecture' },
    ],
  },
  {
    en: 'How a turn runs', zh: '一轮对话如何执行',
    items: [
      { en: 'Execution model', zh: '执行模型', link: 'engine/execution' },
      { en: 'Scheduling and quotas', zh: '调度粒度与用户限额', link: 'engine/scheduling' },
      { en: 'Context management', zh: '上下文管理', link: 'engine/context' },
      { en: 'Model clients', zh: '模型客户端与调用', link: 'engine/models' },
      { en: 'Event delivery', zh: '事件流与断线恢复', link: 'engine/event-flow' },
    ],
  },
  {
    en: 'Tools and extensions', zh: '工具与扩展机制',
    items: [
      { en: 'Tool calls', zh: '工具调用', link: 'engine/tools' },
      { en: 'Skills and MCP', zh: '技能与 MCP', link: 'engine/skills-mcp' },
    ],
  },
  {
    en: 'Memory and retrieval', zh: '记忆与检索', reading: 'start',
    items: [
      { en: 'Memory storage and retrieval', zh: '记忆存储与检索', link: 'engine/memory' },
      { en: 'Search and indexing', zh: '搜索与索引', link: 'engine/search' },
    ],
  },
  {
    en: 'Access and isolation', zh: '权限与隔离', reading: 'start', collapsed: true,
    items: [
      { en: 'Security overview', zh: '安全总览', link: 'engine/security' },
      { en: 'User isolation and ownership', zh: '多用户隔离与资源归属', link: 'engine/isolation' },
      { en: 'Approvals and permissions', zh: '审批与权限', link: 'engine/permissions' },
      { en: 'Workspaces and environments', zh: '工作区与执行环境', link: 'engine/workspace' },
      { en: 'Sandbox', zh: '沙箱', link: 'engine/sandbox' },
      { en: 'Redaction', zh: '脱敏', link: 'engine/redaction' },
    ],
  },
  {
    en: 'Orchestration', zh: '任务编排', reading: 'start', collapsed: true,
    items: [
      { en: 'Hub', zh: '中枢', link: 'engine/hub' },
      { en: 'Plans and subagents', zh: '计划与子 agent 派发', link: 'engine/delegation' },
      { en: 'Scheduled tasks', zh: '定时任务', link: 'engine/cron' },
    ],
  },
  {
    en: 'Recovery and failover', zh: '恢复与接管', reading: 'start',
    items: [
      { en: 'Persistence and recovery', zh: '持久化与崩溃恢复', link: 'engine/persistence' },
      { en: 'Shard routing and leases', zh: '分片路由与租约', link: 'engine/sharding' },
    ],
  },
  {
    en: 'Reference', zh: '诊断与参考', reading: 'start',
    items: [
      { en: 'Execution traces', zh: '执行轨迹', link: 'engine/traces' },
      { en: 'Glossary', zh: '术语表', link: 'reference/glossary' },
    ],
  },
]

const evaluations: Group[] = [
  {
    en: 'Overview', zh: '总览',
    items: [{ en: 'Benchmark overview', zh: '评测总览', link: 'eval/' }],
  },
  {
    en: 'Agent tasks', zh: '任务完成情况',
    items: [
      { en: 'Terminal-Bench', zh: 'Terminal-Bench', link: 'benchmarks/terminal-bench' },
      { en: 'Local Qwen4 tasks', zh: '本地 Qwen4 离线任务', link: 'benchmarks/offline' },
      { en: 'Agent evaluation methods', zh: 'Agent 任务评测方法', link: 'benchmarks/agent-method' },
    ],
  },
  {
    en: 'Runtime performance', zh: '运行时性能', reading: 'start',
    items: [
      { en: 'Throughput and latency', zh: '并发、吞吐与延迟', link: 'benchmarks/' },
      { en: 'Multi-user queueing', zh: '多用户排队时间', link: 'runtime' },
      { en: 'WebSocket capacity and recovery', zh: 'WebSocket 容量与重连', link: 'benchmarks/connections' },
    ],
  },
  {
    en: 'Runtime experiments', zh: '性能测量与复现',
    items: [
      { en: 'Runtime measurement', zh: '运行时性能测量方法', link: 'benchmarks/method' },
      { en: 'Per-user limits lab', zh: '本机实验 · 用户限额', link: 'app/experiment' },
    ],
  },
  {
    en: 'Archive', zh: '历史数据', reading: 'start',
    items: [{ en: 'Earlier benchmarks', zh: '历史压测记录', link: 'benchmarks/history' }],
  },
]

const journal: Group[] = [
  {
    en: 'Engineering journal', zh: '开发记录',
    items: [{ en: 'Selected notes', zh: '按问题读手记', link: 'journal/' }],
  },
  {
    en: 'Disconnects and recovery', zh: '断线、重启与接管',
    items: [
      { en: 'A lost reply', zh: '断线后，消息发出去了吗？', link: 'journal/submission' },
      { en: 'Recovering without repeating', zh: '未知结果如何恢复', link: 'journal/recovery' },
      { en: 'Fencing stale writers', zh: '旧进程醒来后还能写吗？', link: 'journal/takeover' },
    ],
  },
  {
    en: 'Understanding a request', zh: '理解用户意图',
    items: [
      { en: 'Which project owns this?', zh: '先读项目，再分派', link: 'journal/routing' },
      { en: 'Keeping fresh input intact', zh: '摘要不能吞掉新附件', link: 'journal/context' },
      { en: 'What to remember', zh: '记忆要经得起复核', link: 'journal/memory' },
    ],
  },
  {
    en: 'Where time goes', zh: '等待时间花在哪里',
    items: [
      { en: 'Per-user limits', zh: '有配额，为什么还会排队？', link: 'journal/fairness' },
      { en: 'A queue for slow tools', zh: '长命令不堵住新会话', link: 'journal/slots' },
      { en: 'Ordered delivery', zh: '慢订阅者与单写连接', link: 'journal/ordering' },
    ],
  },
  {
    en: 'Essays', zh: '产品随笔', reading: 'start',
    items: [
      { en: 'All essays', zh: '随笔目录', link: 'articles/' },
      { en: 'AI Knows You. Who Gets Paid?', zh: '你的用户画像会被谁赚走', link: 'articles/user-profile' },
      { en: 'Head in the Cloud, Hands at Home', zh: '水在青天云在瓶', link: 'articles/head-in-the-cloud' },
    ],
  },
  {
    en: 'History and open questions', zh: '开发历程与后续探索', reading: 'start',
    items: [
      { en: 'Project timeline', zh: '开发年表', link: 'journal/library' },
      { en: 'Open questions', zh: '后续探索', link: 'roadmap' },
    ],
  },
]

export const sections: Section[] = [
  { en: 'Guides', zh: '使用指南', compact: { en: 'Use', zh: '使用' }, groups: guides },
  { en: 'Deploy', zh: '部署', compact: { en: 'Deploy', zh: '部署' }, groups: deployment },
  { en: 'Develop', zh: '开发', compact: { en: 'Dev', zh: '开发' }, groups: development },
  { en: 'Architecture', zh: '架构', compact: { en: 'Design', zh: '架构' }, groups: architecture },
  { en: 'Benchmarks', zh: '评测', compact: { en: 'Evals', zh: '评测' }, groups: evaluations },
  { en: 'Journal', zh: '手记', compact: { en: 'Journal', zh: '手记' }, groups: journal },
]

export function navigation(lang: 'en' | 'zh') {
  const prefix = lang === 'en' ? '/' : '/zh/'
  const nav: DefaultTheme.NavItem[] = []
  const sidebar: DefaultTheme.SidebarMulti = {}
  for (const section of sections) {
    const groups = section.groups.map(group => {
      const items = group.items.map(item => ({ text: item[lang], link: prefix + item.link }))
      if (items.length === 1) return items[0]
      return { text: group[lang], collapsed: group.collapsed ?? false, items }
    })
    const paths = section.groups.flatMap(group => group.items.map(item => item.link))
    nav.push({
      text: section[lang],
      link: prefix + paths[0],
      activeMatch: '^' + prefix + '(?:' + paths.join('|') + ')(?:index)?(?:[.]md)?$',
    })
    // Match VitePress's full relativePath. A directory prefix such as
    // integrate/ would also capture the Go articles in Develop.
    for (const path of paths) {
      const file = path.endsWith('/') ? path + 'index.md' : path + '.md'
      sidebar[prefix + file] = groups
    }
  }
  return { nav, sidebar }
}
