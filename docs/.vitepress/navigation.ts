import type { DefaultTheme } from 'vitepress'

type Label = { en: string; zh: string }
type Article = Label & { link: string }
type Group = Label & { items: Article[]; collapsed?: boolean }
type Section = Label & { compact: Label; groups: Group[] }

// Public routes can span several source directories. The same section owns the
// top tab, its first article, the local reading order and the mobile label.
const architecture: Group[] = [
  {
    en: 'System design', zh: '系统全貌',
    items: [
      { en: 'From Mac to iPhone', zh: '一次任务如何跨设备完成', link: 'architecture/' },
      { en: 'Core concepts', zh: '核心概念', link: 'intro/concepts' },
      { en: 'Glossary', zh: '术语表', link: 'reference/glossary' },
      { en: 'Engine architecture', zh: '引擎架构', link: 'engine/architecture' },
      { en: 'Why pool agents?', zh: '为什么要池化 Agent', link: 'intro/why' },
    ],
  },
  {
    en: 'Conversation lifecycle', zh: '一次对话的生命周期',
    items: [
      { en: 'Execution model', zh: '执行模型', link: 'engine/execution' },
      { en: 'Scheduling and isolation', zh: '调度粒度与多用户隔离', link: 'engine/scheduling' },
      { en: 'Event delivery', zh: '事件流与断线恢复', link: 'engine/event-flow' },
      { en: 'Context management', zh: '上下文管理', link: 'engine/context' },
      { en: 'Model connections', zh: '模型接入', link: 'engine/models' },
      { en: 'Tools', zh: '工具系统', link: 'engine/tools' },
      { en: 'Execution traces', zh: '执行轨迹', link: 'engine/traces' },
    ],
  },
  {
    en: 'State and recovery', zh: '数据、恢复与分片',
    items: [
      { en: 'Persistence and recovery', zh: '持久化与崩溃恢复', link: 'engine/persistence' },
      { en: 'Shards and leases', zh: '分片与租约', link: 'engine/sharding' },
      { en: 'Memory', zh: '记忆', link: 'engine/memory' },
      { en: 'Search', zh: '搜索', link: 'engine/search' },
    ],
  },
  {
    en: 'Access and isolation', zh: '权限与隔离', collapsed: true,
    items: [
      { en: 'Security overview', zh: '安全总览', link: 'engine/security' },
      { en: 'Approvals and permissions', zh: '审批与权限', link: 'engine/permissions' },
      { en: 'Workspaces', zh: '工作区', link: 'engine/workspace' },
      { en: 'Sandbox', zh: '沙箱', link: 'engine/sandbox' },
      { en: 'Redaction', zh: '脱敏', link: 'engine/redaction' },
    ],
  },
  {
    en: 'Orchestration', zh: '任务编排与扩展', collapsed: true,
    items: [
      { en: 'Hub', zh: '中枢', link: 'engine/hub' },
      { en: 'Plans and subagents', zh: '计划与子 agent 派发', link: 'engine/delegation' },
      { en: 'Scheduled tasks', zh: '定时任务', link: 'engine/cron' },
      { en: 'Skills and MCP', zh: '技能与 MCP', link: 'engine/skills-mcp' },
    ],
  },
  {
    en: 'Embed in Go', zh: '嵌入 Go 服务', collapsed: true,
    items: [
      { en: 'Embed the engine', zh: '嵌入引擎', link: 'integrate/embed' },
      { en: 'Extension points', zh: '扩展点', link: 'integrate/extend' },
      { en: 'Host configuration', zh: '宿主配置参考', link: 'integrate/config' },
    ],
  },
  {
    en: 'Client internals', zh: '客户端实现', collapsed: true,
    items: [
      { en: 'Desktop architecture', zh: '桌面端架构', link: 'desktop/architecture' },
      { en: 'Local runtime', zh: '本机运行时', link: 'desktop/sidecar' },
      { en: 'Main process', zh: '主进程', link: 'desktop/main-process' },
      { en: 'Renderer', zh: '渲染进程', link: 'desktop/renderer' },
      { en: 'Configuration internals', zh: '配置的实现', link: 'desktop/config' },
      { en: 'Side panels', zh: '侧边面板', link: 'desktop/side-panels' },
      { en: 'Built-in browser', zh: '内置浏览器', link: 'desktop/browser' },
    ],
  },
]

const evaluations: Group[] = [
  {
    en: 'Overview', zh: '总览',
    items: [{ en: 'Benchmark overview', zh: '评测总览', link: 'eval/' }],
  },
  {
    en: 'Agent evaluations', zh: 'Agent 任务评测',
    items: [
      { en: 'Terminal-Bench', zh: 'Terminal-Bench', link: 'benchmarks/terminal-bench' },
      { en: 'Local Qwen4 tasks', zh: '本地 Qwen4 离线任务', link: 'benchmarks/offline' },
    ],
  },
  {
    en: 'Runtime performance', zh: '运行时性能',
    items: [
      { en: 'Throughput and latency', zh: '并发、吞吐与延迟', link: 'benchmarks/' },
      { en: 'Multi-user queueing', zh: '多用户排队时间', link: 'runtime' },
      { en: 'WebSocket capacity and recovery', zh: 'WebSocket 容量与重连', link: 'benchmarks/connections' },
      { en: 'Measurement methods', zh: '评测口径与复现', link: 'benchmarks/method' },
      { en: 'Per-user limits lab', zh: '本机实验 · 用户限额', link: 'app/experiment' },
      { en: 'Earlier benchmarks', zh: '历史压测记录', link: 'benchmarks/history' },
    ],
  },
]

const mac: Group[] = [
  {
    en: 'Set up your Mac', zh: '安装与连接',
    items: [
      { en: 'Get started on Mac', zh: '开始使用 Mac 版', link: 'app/' },
      { en: 'Install Ollupi', zh: '安装与更新', link: 'app/install' },
      { en: 'Local or remote server', zh: '选择本机或连接服务器', link: 'app/connection' },
      { en: 'Connect a model', zh: '连接模型', link: 'app/models' },
    ],
  },
  {
    en: 'Work on a project', zh: '在项目中工作',
    items: [
      { en: 'Folders and workspaces', zh: '文件夹与工作区', link: 'app/workspaces' },
      { en: 'Conversations and files', zh: '对话、附件与搜索', link: 'app/sessions' },
      { en: 'Review files and changes', zh: '查看文件与改动', link: 'app/panels' },
      { en: 'Browse together', zh: '使用内置浏览器', link: 'app/browser' },
    ],
  },
  {
    en: 'Control what Ollupi can do', zh: '权限与偏好',
    items: [
      { en: 'Approvals and permissions', zh: '审批与权限', link: 'app/permissions' },
      { en: 'Manage memory', zh: '管理记忆', link: 'app/memory' },
      { en: 'Themes and scenery', zh: '主题与风景', link: 'app/appearance' },
    ],
  },
  {
    en: 'Follow up on work', zh: '跨项目与定时任务',
    items: [
      { en: 'Super Agent', zh: '跨项目协作 · Super Agent', link: 'app/delegate' },
      { en: 'Schedule a message', zh: '定时发送与暂停', link: 'app/automation' },
      { en: 'Monitor X with Radar', zh: '用 Radar 跟踪 X', link: 'app/radar' },
    ],
  },
  {
    en: 'Add tools', zh: '技能与工具',
    items: [
      { en: 'Skills and built-in tools', zh: '技能与内置工具', link: 'app/capabilities' },
      { en: 'Connect MCP tools', zh: '接入 MCP 工具', link: 'app/mcp' },
    ],
  },
  {
    en: 'Maintain your Mac', zh: '数据与排错',
    items: [
      { en: 'Keyboard shortcuts', zh: '常用快捷键', link: 'reference/features' },
      { en: 'Back up or move to a new Mac', zh: '备份与换机', link: 'app/config' },
      { en: 'Troubleshooting', zh: '常见故障', link: 'app/troubleshooting' },
    ],
  },
]

const iphone: Group[] = [
  {
    en: 'Get started', zh: '安装与登录',
    items: [
      { en: 'Download and install', zh: '下载与安装', link: 'iphone/' },
      { en: 'Connect to a server', zh: '填写服务器与令牌', link: 'iphone/connect' },
    ],
  },
  {
    en: 'Work from iPhone', zh: '用手机接手任务',
    items: [
      { en: 'Continue work from Mac', zh: '接着 Mac 上的对话', link: 'app/clients' },
      { en: 'Find conversations', zh: '工作区、对话与搜索', link: 'iphone/inbox' },
      { en: 'Review actions and questions', zh: '处理审批和提问', link: 'iphone/approvals' },
    ],
  },
  {
    en: 'Manage a connection', zh: '网络与本地数据',
    items: [
      { en: 'Reconnect or sign out', zh: '断线排查与清除缓存', link: 'iphone/offline' },
    ],
  },
]

const cloud: Group[] = [
  {
    en: 'Plan a deployment', zh: '部署前准备',
    items: [
      { en: 'Pick a deployment', zh: '选择部署方案', link: 'integrate/' },
      { en: 'Files and execution', zh: '文件、会话与执行位置', link: 'intro/overview' },
      { en: 'Set up a runner', zh: '配置执行环境', link: 'operate/providers' },
    ],
  },
  {
    en: 'Run a server', zh: '启动与接入',
    items: [
      { en: 'Linux and Docker', zh: '云主机与 Docker', link: 'operate/docker' },
      { en: 'Always-on Mac', zh: '常开 Mac 部署', link: 'operate/server' },
      { en: 'Server options', zh: '服务参数与部署配置', link: 'operate/serve' },
      { en: 'Home network deployment', zh: '家庭局域网部署', link: 'operate/access' },
      { en: 'Secure Cloudflare Tunnel setup', zh: 'Cloudflare Tunnel 安全接入', link: 'operate/cloudflare-tunnel' },
    ],
  },
  {
    en: 'Keep it running', zh: '维护与扩容',
    items: [
      { en: 'Backup and recovery', zh: '备份、升级与恢复', link: 'operate/backup' },
      { en: 'Monitor and troubleshoot', zh: '监控与故障排查', link: 'integrate/operations' },
      { en: 'Capacity and limits', zh: '容量与限流', link: 'integrate/capacity' },
      { en: 'Deploy shards', zh: '多分片部署', link: 'integrate/deploy' },
    ],
  },
]

const journal: Group[] = [
  {
    en: 'Engineering journal', zh: '开发记录',
    items: [
      { en: 'Selected notes', zh: '按问题读手记', link: 'journal/' },
      { en: 'Project timeline', zh: '开发年表', link: 'journal/library' },
    ],
  },
  {
    en: 'Conversations and collaboration', zh: '会话与协作',
    items: [
      { en: 'A lost reply', zh: '断线后，消息发出去了吗？', link: 'journal/submission' },
      { en: 'Which project owns this?', zh: '先读项目，再分派', link: 'journal/routing' },
      { en: 'Keeping fresh input intact', zh: '摘要不能吞掉新附件', link: 'journal/context' },
      { en: 'What to remember', zh: '记忆要经得起复核', link: 'journal/memory' },
    ],
  },
  {
    en: 'Scheduling and recovery', zh: '调度与恢复',
    items: [
      { en: 'Per-user limits', zh: '有配额，为什么还会排队？', link: 'journal/fairness' },
      { en: 'A queue for slow tools', zh: '长命令不堵住新会话', link: 'journal/slots' },
      { en: 'Ordered delivery', zh: '慢订阅者与单写连接', link: 'journal/ordering' },
      { en: 'Recovering without repeating', zh: '未知结果如何恢复', link: 'journal/recovery' },
      { en: 'Fencing stale writers', zh: '旧进程醒来后还能写吗？', link: 'journal/takeover' },
    ],
  },
  {
    en: 'Essays and open questions', zh: '随笔与下一步',
    items: [
      { en: 'All essays', zh: '随笔目录', link: 'articles/' },
      { en: 'AI Knows You. Who Gets Paid?', zh: '你的用户画像会被谁赚走', link: 'articles/user-profile' },
      { en: 'Head in the Cloud, Hands at Home', zh: '水在青天云在瓶', link: 'articles/head-in-the-cloud' },
      { en: 'Open questions', zh: '后续探索', link: 'roadmap' },
    ],
  },
]

export const sections: Section[] = [
  { en: 'Mac', zh: 'Mac', compact: { en: 'Mac', zh: 'Mac' }, groups: mac },
  { en: 'iOS', zh: 'iOS', compact: { en: 'iOS', zh: 'iOS' }, groups: iphone },
  { en: 'Deploy', zh: '部署', compact: { en: 'Deploy', zh: '部署' }, groups: cloud },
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
    // integrate/ would also capture the Go articles in Architecture.
    for (const path of paths) {
      const file = path.endsWith('/') ? path + 'index.md' : path + '.md'
      sidebar[prefix + file] = groups
    }
  }
  return { nav, sidebar }
}
