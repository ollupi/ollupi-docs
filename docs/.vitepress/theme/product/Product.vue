<script setup lang="ts">
import { ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { ArrowDown, ArrowRight, Laptop, Smartphone, Globe, Menu, X, Plus, Clock3, FolderOpen, ShieldCheck } from '@lucide/vue'
import { desktopRepo, github, download, releases, useProduct } from './site'
import Demo from './Demo.vue'
import LocalModel from './LocalModel.vue'
import Concurrency from './Concurrency.vue'
import WolfBreakout from './WolfBreakout.vue'
import './product.css'

const { t, doc } = useProduct()
const { lang, site } = useData()
const open = ref(false)
const menuButton = ref<HTMLButtonElement>()
const downloads = ref<HTMLDetailsElement>()
function closeDownloads() {
  if (downloads.value) downloads.value.open = false
}
function leaveDownloads(event: FocusEvent) {
  if (!downloads.value?.contains(event.relatedTarget as Node | null)) closeDownloads()
}
const questions = [
  [
    '只在 Mac 上用，需要部署服务器吗？', 'Do I need a separate server to use Ollupi?',
    '不需要。用搭载 Apple 芯片、运行 macOS 12 或更新版本的 Mac 安装 Ollupi，选择「在这台 Mac 上开始」，应用会自动启动本机服务。',
    'No. Install Ollupi on an Apple silicon Mac running macOS 12 or later and choose “Start on this Mac.” Ollupi starts the local services for you.',
    'app/#install', '查看安装步骤', 'Installation steps',
  ],
  [
    '本地运行 Qwen4 要买 Token 吗？', 'Do I pay per token if I run Qwen4 locally?',
    '不用。Qwen4 在你自己的设备上运行，Ollupi 显示的 Token 数量是用量记录。模型需要单独部署，会占用内存、磁盘和算力。已有本地服务时，直接在 Ollupi 中填写服务地址、选择模型即可。',
    'No. Your own hardware runs Qwen4. Ollupi counts tokens to show usage. You install the model separately and supply the memory, storage and compute. Already running Qwen4? Enter the local service address and select the model.',
    'app/models#qwen4', '接入本地 Qwen4', 'Connect local Qwen4',
  ],
  [
    'Ollupi 在 Terminal-Bench 上表现如何？', 'How does Ollupi perform on Terminal-Bench?',
    '我们用 Qwen4 测试了 Ollupi 在终端里完成任务的能力。报告列出三个版本的首次作答和复测结果，可以逐题查看哪些通过、哪些失败、哪些还没判分。',
    'We tested Ollupi with Qwen4 on three versions of Terminal-Bench. The report shows first attempts and reruns, with a record of every task that passed, failed or went ungraded.',
    'benchmarks/terminal-bench', '查看任务评测结果', 'View Terminal-Bench results',
  ],
  [
    '云端模型的 API 密钥填在哪里？', 'Where do I enter my cloud API key?',
    '打开「模型 → 添加提供方」，选择签发密钥的服务，填入密钥，勾选模型并保存。连接已有服务器时，可以直接选择管理员配置好的模型。',
    'Open Models → Add provider. Choose the service that issued the key, enter it there, select a model and save. On an existing server you can choose a model configured by the operator.',
    'app/models', '查看模型设置', 'Model settings',
  ],
  [
    '没有域名，iPhone 在家怎么连？', 'Can I connect my iPhone at home without a domain?',
    '让 Mac 和 iPhone 加入同一个家庭网络。为独立网关配置局域网证书后，两端都可以用服务器的局域网地址连接。',
    'Yes. Join the same home network on both devices. Set up a trusted certificate for the gateway and use its LAN address on Mac and iPhone.',
    'operate/access', '查看局域网部署指南', 'Deploy on your home network',
  ],
  [
    '离开家还能连上 Ollupi 吗？', 'How do I reach Ollupi away from home?',
    '保持家里的服务器在线，用自己的域名配置 Cloudflare Tunnel 和 Access。Mac 和 iPhone 在家和外面都填同一个地址，每台设备使用自己的服务令牌。',
    'Keep the server online and use your domain with Cloudflare Tunnel and Access. Mac and iPhone use the same address everywhere, each with its own service token.',
    'operate/cloudflare-tunnel', '安全配置 Cloudflare Tunnel', 'Secure your Cloudflare Tunnel',
  ],
  [
    '怎样让 Ollupi 改文件前先问我？', 'Can I review file changes before they happen?',
    '在对话中选择「什么都先问我」，并检查已有的例外规则。这个模式下读取文件无需确认，写入前会请求审批。默认的「要紧的先问我」允许直接修改项目文件。',
    'Choose “Always ask first” and check your existing exceptions. Ollupi can read files and asks before writing. The default policy allows edits inside the project.',
    'app/permissions', '查看审批策略', 'Approval settings',
  ],
  [
    '使用 Ollupi 需要付费吗？', 'How much does Ollupi cost?',
    'Ollupi 是 MIT 许可的开源软件，可以免费下载。使用本地 Qwen4 无需购买 Token。选择云端模型时，服务商可能按用量收费。自建服务器的运行成本由你承担。',
    'Ollupi is free to download and open source under the MIT license. Local Qwen4 has no per-token fee. Cloud providers may charge for usage, and you cover any infrastructure you run.',
    'app/models', '了解模型接入', 'Connecting a model',
  ],
  [
    '关掉窗口后，任务还会继续吗？', 'Can I close the window while it works?',
    '可以。本机模式下，关掉窗口后请让 Mac 保持唤醒。完全退出应用会停止本机服务。需要合盖后继续运行时，可以连接常开的独立服务器。用到内置浏览器的步骤仍需要桌面端在线。',
    'Yes. In local mode, keep your Mac awake and Ollupi running. Quitting the app stops its local service. For work that needs to continue with your laptop closed, connect to an always-on server. Steps that use the built-in browser still need Desktop online.',
    'integrate/#dependencies', '查看合盖后的运行条件', 'Check always-on requirements',
  ],
  [
    '我的文件和对话存在哪里？', 'Where do my files and conversations live?',
    '本机模式下，工作文件留在你选的文件夹，会话和附件保存在 Mac 上。连接远端后，会话和附件跟随服务器，文件跟随执行环境。模型请求会把相关内容发给你配置的模型服务，请按资料敏感程度选择服务和权限。',
    'In local mode, your files stay in the selected folder and conversations and attachments live on your Mac. With a remote setup, conversations live on the server and files stay in the execution environment. Relevant content goes to your configured model provider when you make a request.',
    'app/config', '查看存储与备份', 'Storage and backups',
  ],
]
</script>

<template>
  <div class="product" :class="t('cn', 'en')">
    <a class="skip" href="#intro">{{ t('跳至主要内容', 'Skip to content') }}</a>
    <header class="mast" @keydown.esc="open = false; menuButton?.focus()">
      <a class="brand" :href="doc('')" :aria-label="site.title">
        <WolfBreakout />
        <img :src="withBase('/logo/wordmark.svg')" alt="">
        <span v-if="lang.startsWith('zh')" class="brand-zh">欧噜比</span>
      </a>
      <nav id="main-links" :class="{ open }" @click="open = false">
        <a href="#demo">{{ t('多端协作', 'Mac & iPhone') }}</a>
        <a href="#qwen4">{{ t('本地 Qwen4', 'Local Qwen4') }}</a>
        <a href="#concurrency">{{ t('并发控制', 'Concurrency') }}</a>
        <a href="#features">{{ t('产品功能', 'Features') }}</a>
        <a :href="doc('eval/')">{{ t('评测', 'Benchmarks') }}</a>
        <a href="#faq">{{ t('常见问题', 'FAQ') }}</a>
        <a :href="doc('guide/')">{{ t('文档', 'Docs') }}</a>
      </nav>
      <div class="tools">
        <a class="locale" :href="withBase(t('/', '/zh/'))" :lang="t('en', 'zh-CN')" :aria-label="t('English', '简体中文')">
          <Globe :size="17" />{{ t('EN', '中文') }}
        </a>
        <a class="github" :href="github" aria-label="GitHub">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 .6A11.7 11.7 0 0 0 8.3 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.4-1.3-5.4-5.8 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.9 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.2 0 4.5-2.8 5.5-5.4 5.8.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.7 11.7 0 0 0 12 .6Z"/>
          </svg>
        </a>
        <details ref="downloads" class="download-picker" @toggle="downloads?.open && (open = false)" @focusout="leaveDownloads"
          @keydown.esc.stop="closeDownloads(); downloads?.querySelector('summary')?.focus()">
          <summary class="pill dark-button small">{{ t('下载', 'Download') }} <ArrowDown :size="15" /></summary>
          <div @click="closeDownloads">
            <a :href="download"><Laptop :size="17" />{{ t('下载 Mac 版', 'Download for Mac') }}</a>
            <a :href="doc('iphone/')"><Smartphone :size="17" />{{ t('下载 iOS App', 'Get the iOS app') }}</a>
          </div>
        </details>
        <button ref="menuButton" class="menu" :aria-expanded="open" aria-controls="main-links" :aria-label="t('导航菜单', 'Navigation menu')" @click="closeDownloads(); open = !open">
          <X v-if="open" /><Menu v-else />
        </button>
      </div>
    </header>
    <main id="intro" @click="open = false; closeDownloads()">
      <section class="hero">
        <div class="hero-backdrop" aria-hidden="true" />
        <a class="hero-eyebrow" href="#concurrency">
          <span class="hero-dot" aria-hidden="true" />
          {{ t('MIT 开源 · 10,000 并发实测回放', 'Open source · 10k concurrency benchmark') }}
          <ArrowRight :size="14" aria-hidden="true" />
        </a>
        <h1>{{ t('就算你一下子给我一万个任务，', 'Throw ten thousand tasks at me at once — ') }}<em>{{ t('我也接得住。', 'I can handle them all.') }}</em></h1>
        <p>{{ t('面向高并发场景的开源 Agent 框架。在 Mac 上轻松开启任务，', 'An open-source agent framework built for high concurrency.') }}<br>
          {{ t('自建服务器后可跨设备持续运行，在 iPhone 上跟进与审批。', 'Start on Mac, keep thousands running on your server, and approve from iPhone.') }}</p>
        <a class="local-model" href="#qwen4">
          {{ t('接入本地 Qwen4，无需购买 Token', 'Use local Qwen4 with no per-token fees') }}
          <ArrowRight :size="17" aria-hidden="true" />
        </a>
        <div id="downloads" class="actions">
          <a :href="download" class="pill dark-button">
            <svg width="19" height="21" viewBox="0 0 22 24" fill="currentColor" aria-hidden="true">
              <path d="M16.7.6c.1 1.5-.5 2.9-1.4 4-1 1.1-2.4 1.9-3.9 1.8-.2-1.4.5-3 1.4-4C13.7 1.4 15.3.6 16.7.6ZM20.6 8.4c-.2.1-3 1.8-3 5.1 0 4 3.5 5.2 3.6 5.2-.1.2-.6 1.9-1.9 3.6-1 1.5-2.1 3-3.8 3-1.7.1-2.3-1-4.4-1s-2.8 1-4.4 1.1c-1.6 0-2.9-1.7-4-3.2C.6 19-.9 13.1 1.3 9.3c1-1.9 3-3.1 5.1-3.1 1.6 0 3.2 1.1 4.3 1.1 1 0 3-1.4 5-1.2.9 0 3.2.3 4.9 2.3Z" transform="scale(.93)"/>
            </svg>
            {{ t('下载 Mac 版', 'Download for Mac') }}
          </a>
          <a class="pill light-button" :href="doc('iphone/')"><Smartphone :size="20" />{{ t('下载 iOS App', 'Get the iOS app') }}</a>
          <a class="requirements" :href="doc('app/#install')">{{ t('Apple 芯片 · macOS 12+', 'Apple silicon · macOS 12+') }}</a>
          <a class="requirements" :href="doc('iphone/')">{{ t('iOS 27+ · 电脑自签安装', 'iOS 27+ · Self-sign on a computer') }}</a>
        </div>
      </section>

      <Demo />

      <section id="iphone" class="wrap phone">
        <div>
          <h2>{{ t('合上电脑，', 'Close your Mac.') }}<br>{{ t('任务继续。', 'Keep work going.') }}</h2>
          <p>{{ t('把 Ollupi 部署在一台常开的机器上。Mac 和 iPhone 用同一身份连到这台服务器，就能接着处理同一个任务。', 'Host Ollupi on an always-on machine. Connect your Mac and iPhone to that server with the same profile to share conversations and approvals.') }}</p>
          <ol>
            <li><strong>Mac</strong>{{ t('让 Ollupi 整理发布清单，保存前先问你。', 'Ask for a launch checklist and a review before saving.') }}</li>
            <li><strong>{{ t('服务器', 'Server') }}</strong>{{ t('读取项目记录，整理清单，等你批准写入。', 'Read project notes, prepare the list and request approval to save it.') }}</li>
            <li><strong>iPhone</strong>{{ t('核对要写入的文件，批准或拒绝，查看结果。', 'Review the file, approve or decline, then check the result.') }}</li>
          </ol>
          <div class="connect-links">
            <a :href="doc('app/clients')">{{ t('跨设备继续对话', 'Continue on iPhone') }} <ArrowRight /></a>
            <a :href="doc('integrate/')">{{ t('选择部署方案', 'Deployment options') }} <ArrowRight /></a>
            <a :href="doc('iphone/connect')">{{ t('连接 iPhone', 'Connect iPhone') }} <ArrowRight /></a>
          </div>
          <small>{{ t('合盖后，文件和执行环境需在常开的机器上。使用 Mac 内置浏览器时，桌面端仍需在线。可在 Mac 或 Windows 上用免费 Apple 账户为 iPhone 签名安装。', 'Keep files and execution on the always-on machine. The built-in browser still needs Desktop online. Sign the iPhone app on Mac or Windows with a free Apple Account.') }}</small>
        </div>
        <a class="device" :href="doc('iphone/inbox')"><img src="./iphone.jpg" loading="lazy" :alt="t('查看 iPhone 上的待办和审批流程', 'Explore the Ollupi inbox and approvals on iPhone')"></a>
      </section>

      <LocalModel />
      <Concurrency />

      <section class="wrap features" id="features">
        <h2>{{ t('一次交代，按时跟进。', 'Give it a job to come back to.') }}</h2>
        <div class="columns">
          <article>
            <FolderOpen />
            <h3>{{ t('对照原文，写好回复', 'Check the source') }}</h3>
            <p>{{ t('周五能交付吗？把会议纪要和进度记录放进同一个文件夹，让 Ollupi 引用原句，分清交付目标和下次更新时间，再拟一封回复。', 'Can you promise delivery by Friday? Give Ollupi the meeting notes and the latest update. Ask for a draft reply with quotes so you can check the details.') }}</p>
            <a :href="download">{{ t('下载 Mac 版', 'Download for Mac') }} <ArrowDown /></a>
          </article>
          <article>
            <Clock3 />
            <h3>{{ t('明早再查一次', 'Check again tomorrow') }}</h3>
            <p>{{ t('验收还差一项测试。设好明早九点的定时任务，让 Ollupi 在原会话里重读文件，只告诉你哪些情况变了。', 'Still waiting on a test? Schedule a 9 am follow-up in the same conversation. Ollupi can reread the files and tell you what changed since yesterday.') }}</p>
            <a :href="doc('app/automation')">{{ t('设置定时任务', 'Schedule a follow-up') }} <ArrowRight /></a>
          </article>
          <article>
            <ShieldCheck />
            <h3>{{ t('由你决定何时审批', 'Choose when to step in') }}</h3>
            <p>{{ t('希望先看草稿再保存？切换到「什么都先问我」，让 Ollupi 写文件前先征得同意。默认策略允许直接修改项目文件。', 'Want to review a draft before it gets saved? Pick “Always ask first” to approve file writes. The default policy allows edits inside your project.') }}</p>
            <a :href="doc('app/permissions')">{{ t('查看审批范围', 'Explore permissions') }} <ArrowRight /></a>
          </article>
        </div>
      </section>

      <section id="faq" class="wrap questions">
        <div>
          <h2>{{ t('常见问题', 'FAQ') }}</h2>
          <a :href="doc('app/')">{{ t('查看桌面端文档', 'Browse Mac docs') }} <ArrowRight /></a>
        </div>
        <div>
          <details v-for="[cn, en, answer, reply, path, label, action] in questions" :key="en">
            <summary>{{ t(cn, en) }} <Plus /></summary>
            <p>{{ t(answer, reply) }}</p>
            <a :href="doc(path)">{{ t(label, action) }} <ArrowRight /></a>
          </details>
        </div>
      </section>
      <section class="wrap runtime">
        <div>
          <h2>{{ t('用 Ollupi 构建', 'Build on the Ollupi runtime') }}<wbr>{{ t('你的 Agent 服务', '') }}</h2>
          <p>{{ t('把开源运行时嵌入 Go 服务，或独立部署。用本机实验看看多个用户怎样共享执行资源。', 'Embed the open-source Go runtime or run it as a service. Try a local experiment to see how users share execution slots.') }}</p>
        </div>
        <a class="pill dark-button" :href="doc('develop/')">{{ t('查看开发指南', 'Developer guide') }} <ArrowRight /></a>
      </section>
    </main>
    <footer class="wrap">
      <a :href="doc('')" class="brand" aria-label="Ollupi">
        <img :src="withBase('/logo/mark-dusk.svg')" alt="">
        <img :src="withBase('/logo/wordmark.svg')" alt="">
      </a>
      <span>{{ t('读作「欧噜比」', 'oh-LOO-pee') }}</span>
      <a :href="doc('app/')">{{ t('macOS 桌面端', 'macOS') }}</a>
      <a :href="doc('architecture/')">{{ t('架构设计', 'Architecture') }}</a>
      <a :href="doc('journal/')">{{ t('开发手记', 'Journal') }}</a>
      <a :href="releases">{{ t('版本更新', 'Releases') }}</a>
      <a :href="desktopRepo">GitHub</a>
    </footer>
  </div>
</template>
