<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { ArrowUpRight, ArrowRight, ArrowDown, Search, Laptop, Settings2, Server, ChevronRight } from '@lucide/vue'
import { mac } from '../navigation'
import { download, useProduct } from './product/site'

const { doc, t } = useProduct()
const language = computed(() => t('zh', 'en') as 'zh' | 'en')
const starts = computed(() => [
  { icon: Laptop, title: t('下载 Mac 版', 'Download for Mac'), detail: t('Apple 芯片 · macOS 12+', 'Apple silicon · macOS 12+'), link: download },
  { icon: Settings2, title: t('在这台 Mac 上开始', 'Work locally'), detail: t('添加模型服务和密钥', 'Add a provider and API key'), link: 'app/models' },
  { icon: Server, title: t('连接已有服务器', 'Use a server'), detail: t('用地址和用户令牌登录', 'Sign in with a server token'), link: 'app/connection#remote' },
])
const workflows = computed(() => [
  { title: t('让它改一份文件，保存前先问我', 'Review a file change before saving'),
    steps: [
      ['app/workspaces', t('选择原文件所在的文件夹', 'Open the folder containing the original')],
      ['app/permissions', t('选「什么都先问我」，核对例外规则', 'Require approval and check existing exceptions')],
      ['app/panels', t('查看改动，核对保存结果', 'Inspect the changes after writing')],
    ] },
  { title: t('每周自动跟进项目进展', 'Get a weekly project update'),
    steps: [
      ['app/sessions', t('打开要持续跟进的项目会话', 'Open the project conversation')],
      ['app/automation', t('设置每周发送的消息和时间', 'Schedule a weekly message')],
      ['app/troubleshooting', t('到点没结果时，检查排队和审批', 'Check the queue and pending approvals')],
    ] },
  { title: t('离开电脑后在手机上接着做', 'Continue on iPhone'),
    steps: [
      ['intro/overview', t('确认合盖后哪些文件仍可用', 'Check which files stay available')],
      ['app/connection#remote', t('在 Mac 上切换到常开的服务器', 'Select your always-on server on Mac')],
      ['iphone/connect', t('在 iPhone 上用同一身份登录', 'Sign in on iPhone with the same profile')],
    ] },
])
// Reuse the theme's search dialog, index, translations and keyboard navigation.
function openSearch() {
  document.querySelector<HTMLButtonElement>('#local-search button')?.click()
}
</script>

<template>
  <main class="guide-home">
    <section class="guide-sky">
      <img :src="withBase('/dusk.webp')" alt="" fetchpriority="high">
      <h1>{{ t('macOS 桌面端', 'Ollupi for Mac') }}</h1>
      <button @click="openSearch">
        <Search :size="19" />
        {{ t('搜索 Ollupi 文档', 'Search the docs') }}
        <kbd>/</kbd>
      </button>
    </section>
    <div class="guide-width">
      <div class="starts">
        <a v-for="start in starts" :key="start.link" :href="start.link === download ? download : doc(start.link)">
          <span class="symbol"><component :is="start.icon" :size="23" :stroke-width="1.65" /></span>
          <div><strong>{{ start.title }}</strong><small>{{ start.detail }}</small></div>
          <ArrowDown v-if="start.link === download" :size="18" />
          <ArrowRight v-else :size="18" />
        </a>
      </div>
      <section class="paths">
        <h2>{{ t('你想做什么？', 'What would you like to do?') }}</h2>
        <div class="topics">
          <section v-for="flow in workflows" :key="flow.title">
            <h3>{{ flow.title }}</h3>
            <ol>
              <li v-for="[path, label] in flow.steps" :key="path"><a :href="doc(path)">{{ label }}</a></li>
            </ol>
          </section>
        </div>
      </section>
      <h2 class="directory">{{ t('桌面端手册', 'Mac reference') }}</h2>
      <div class="topics">
        <section v-for="group in mac" :key="group.en">
          <h3>{{ group[language] }}</h3>
          <a v-for="item in group.items" :key="item.link" :href="doc(item.link)">
            {{ item[language] }} <ChevronRight :size="15" />
          </a>
        </section>
      </div>
      <footer>
        <a :href="doc('')">{{ t('返回 Ollupi 官网', 'Ollupi home') }} <ArrowUpRight :size="15" /></a>
        <a href="https://github.com/0xfakeSpike/ollupi-desktop/issues">{{ t('反馈 Desktop 问题', 'Report a Desktop issue') }} <ArrowUpRight :size="15" /></a>
      </footer>
    </div>
  </main>
</template>

<style scoped>
.guide-sky {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: #dec7e9;
  min-height: clamp(328px, 26vw, 460px);
  text-align: center;
  padding: clamp(60px, 5.2vw, 96px) 20px 114px;
  color: #292340;
}
.guide-sky img {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 48%;
}
.guide-sky h1 {
  font: 400 clamp(54px, 5.2vw, 82px)/1.15 var(--ollupi-display);
  letter-spacing: -.046em;
}
:lang(zh) .guide-sky h1 { font-size: clamp(44px, 4.5vw, 72px); font-weight: 650; }
.guide-sky button {
  display: flex;
  align-items: center;
  gap: 12px;
  width: min(520px, 60vw);
  margin: 28px auto 0;
  padding: 0 19px 0 22px;
  height: 56px;
  border: 1px solid #fffcfa;
  border-radius: 30px;
  color: #5d566b;
  background: #fffcf9ee;
  font-size: 15px;
  box-shadow: 0 4px 18px #51375c12;
}
.guide-sky button:hover { background: white; }
kbd { font: 15px/24px var(--vp-font-family-mono); width: 25px; border: 1px solid #ddd6df; border-radius: 6px; margin-left: auto; }
.guide-width { position: relative; max-width: 1120px; width: 88%; margin: -43px auto 0; }
.starts { display: grid; grid-template-columns: repeat(3, 1fr); background: var(--vp-c-bg-elv); border-radius: 20px; box-shadow: 0 10px 38px #35254712, 0 1px 4px #4333570a; padding: 27px 0; }
.starts a { display: flex; align-items: center; gap: 14px; padding: 4px clamp(18px, 2.2vw, 34px); }
.starts a + a { border-left: 1px solid var(--vp-c-divider); }
.symbol { flex: none; display: grid; place-items: center; background: #eee9fa; color: #59478a; width: 48px; height: 48px; border-radius: 15px; }
.starts a:nth-child(2) .symbol { color: #984d39; background: #fbeae3; }
.starts a:last-child .symbol { color: #416759; background: #e5f1eb; }
.starts strong { display: block; font-size: 18px; letter-spacing: -.025em; font-weight: 700; }
.starts small { display: block; font-size: 13px; line-height: 1.45; color: var(--vp-c-text-2); margin-top: 5px; }
.starts a > svg { margin-left: auto; flex: none; }
.paths { margin: 60px 0 0; }
.paths h2,.directory { font-size: 26px; font-weight: 700; letter-spacing: -.03em; }
.paths ol { list-style: decimal; padding-left: 1.3em; }
.paths li::marker { color: var(--vp-c-brand-1); font-size: 14px; font-weight: 650; }
.paths li a { padding: 6px 0; line-height: 1.65; border: 0; }
.directory { padding-top: 38px; border-top: 1px solid var(--vp-c-divider); }
.topics { margin: 26px 4px 50px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 44px 7%; }
.topics h3 { font-size: 18px; font-weight: 700; letter-spacing: -.02em; line-height: 1.4; margin: 0 0 12px; }
.topics a,footer,footer a { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.topics a { padding: 10px 0; font-size: 15px; color: var(--vp-c-text-2); border-bottom: 1px solid var(--vp-c-divider); }
.topics a svg { opacity: .55; }
a > svg { transition: transform .18s; }
.guide-home a:hover { color: var(--vp-c-brand-1); }
a:hover > svg { transform: translateX(3px); opacity: 1; }
footer { padding: 20px 0 46px; color: var(--vp-c-text-2); font-size: 14px; }
@media(max-width: 1140px) {
  .guide-width { width: 92%; }
  .starts a { gap: 10px; padding: 4px 15px; }
  .starts a > svg { display: none; }
  .starts strong { font-size: 16px; }
  .symbol { width: 40px; height: 40px; }
}
@media(max-width: 760px) {
  .guide-sky { min-height: max(360px, calc(160px + 35vw)); padding: 42px 12px 0; background: linear-gradient(#c1b0f0,#dfbbe3 65%); }
  .guide-sky img { object-fit: fill; inset: auto -6% 0 auto; max-width: none; width: max(106%, 606px); height: max(269px, 47vw); mask-image: linear-gradient(transparent, black 38%); }
  .guide-sky h1,:lang(zh) .guide-sky h1 { font-size: 39px; }
  .guide-sky button { width: min(420px, 96%); height: 48px; padding-inline: 16px; font-size: 14px; margin-top: 20px; }
  kbd { display: none; }
  .guide-width { width: 90%; margin-top: -24px; }
  .starts { grid-template-columns: 1fr; padding: 0 19px; }
  .starts a { padding: 17px 0; gap: 14px; }
  .starts a + a { border: 0; border-top: 1px solid var(--vp-c-divider); }
  .starts a > svg { display: block; }
  .starts small { margin-top: 2px; }
  .topics { grid-template-columns: repeat(2,1fr); margin-top: 24px; }
  .paths .topics { grid-template-columns: 1fr; gap: 24px; }
}
@media(max-width: 550px) { .topics { grid-template-columns: 1fr; gap: 34px; } }
</style>
