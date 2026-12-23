<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import {
  ArrowLeft, ArrowDown, Laptop, Server, Smartphone, ShieldCheck, CalendarClock, Check, ChevronRight, Clock3,
  Copy, FileText, Folder, LayoutList, ListChecks, PanelLeft, RotateCcw, Sparkles,
} from '@lucide/vue'
import { download, useProduct } from './site'

const { t, doc } = useProduct()
const current = ref(0)
const collapsed = ref(false)
const permission = ref<'allow' | 'deny'>()
const paused = ref(false)
const copied = ref(false)

const tasks = computed(() => [
  {
    title: t('客户交付', 'Client delivery'), icon: FileText,
    ask: t('看一下会议纪要和进度记录，周五能交付吗？', 'Check the notes and status report. Can we promise Friday delivery?'),
    result: t('暂时不能确认。周五是交付目标，还缺移动端的测试结果。周五上午十点是下次更新时间。', 'It’s too early to confirm. Friday is the target, but the mobile test is still pending. Friday at 10 am is the next update.'),
    status: t('回复草稿已就绪', 'Reply ready for review'),
    id: 'delivery',
  },
  {
    title: t('每周回顾', 'Weekly review'), icon: CalendarClock,
    ask: t('每周五下午四点，整理本周完成的工作和遗留问题。', 'Every Friday at 4 pm, summarize what we shipped and what’s still open.'),
    result: t('我会在这条会话里重读项目记录，按「已完成」「待跟进」两组整理变化。', 'I’ll check the project notes in this conversation and group changes under “Done” and “Follow up.”'),
    status: paused.value ? t('已暂停', 'Paused') : t('周五 16:00 自动运行', 'Scheduled for Friday at 4 pm'),
    id: 'weekly',
  },
  {
    title: t('发布计划', 'Launch plan'), icon: ListChecks,
    ask: t('把发布前的检查结果整理成清单，保存前先让我过目。', 'Make a launch checklist and show me before saving it.'),
    result: t('清单已整理好，包括核对安装步骤、补齐测试结果和确认发布说明。', 'The checklist covers installation steps, missing test results and a final review of the release notes.'),
    status: permission.value === 'allow' ? t('已保存清单', 'Checklist saved') : permission.value === 'deny' ? t('已取消保存', 'Save canceled') : t('等你批准保存文件', 'Waiting for approval to save'),
    id: 'launch',
  },
])
const task = computed(() => tasks.value[current.value - 1])
const draft = computed(() => t('目前仍以周五为交付目标。我们会在周五上午十点更新验收进度。', 'We’re aiming for Friday delivery. We’ll update you on acceptance at 10 am on Friday.'))
const copyFailed = ref(false)
async function copyDraft() {
  try {
    await navigator.clipboard.writeText(draft.value)
    copied.value = true
    copyFailed.value = false
  } catch {
    copyFailed.value = true
  }
}
function reset() {
  current.value = 0
  paused.value = false
  permission.value = undefined
  copied.value = copyFailed.value = collapsed.value = false
}
</script>

<template>
  <section id="demo" class="demo" :aria-label="t('交互演示', 'Interactive demo')">
    <div class="screens">
      <div class="window" :class="{ collapsed }">
        <aside>
          <div class="chrome">
            <span aria-hidden="true"><i></i><i></i><i></i></span>
            <img :src="withBase('/logo/wordmark.svg')" alt="Ollupi">
          </div>
          <button :aria-pressed="!current" @click="current = 0"><Sparkles /> Super Agent</button>
          <button :aria-pressed="current === 2" @click="current = 2"><Clock3 /> {{ t('定时任务', 'Schedules') }}</button>
          <button :aria-pressed="current === 3" @click="current = 3"><LayoutList /> {{ t('待办', 'To-dos') }}<b v-if="!permission">1</b></button>
          <small>{{ t('工作区', 'Workspaces') }}</small>
          <button v-for="(item, i) in tasks" :key="item.id" :aria-pressed="current === i+1" @click="current = i+1">
            <Folder :class="'tint-' + i" /> {{ item.title }}
          </button>
        </aside>
        <div class="sheet">
          <div class="bar">
            <button class="toggle" :aria-expanded="!collapsed" :aria-label="t('切换侧栏', 'Toggle sidebar')" @click="collapsed = !collapsed"><PanelLeft /></button>
            <button v-if="current" :aria-label="t('返回概览', 'Back to overview')" @click="current = 0"><ArrowLeft /></button>
            <strong>{{ task?.title ?? 'Super Agent' }}</strong>
            <span>{{ t('Mac · 演示', 'Mac demo') }}</span>
            <button :aria-label="t('重置演示', 'Reset demo')" :title="t('重置演示', 'Reset demo')" @click="reset"><RotateCcw /></button>
          </div>
          <div class="messages" aria-live="polite">
            <p class="user">{{ task?.ask ?? t('帮我看看，今天哪些事需要我跟进？', 'What needs my attention today?') }}</p>
            <div class="sender"><Sparkles /> Ollupi <time>9:41</time></div>
            <template v-if="!current">
              <p>{{ t('我看了三个工作区，这是今天的进展。', 'I checked your three workspaces. Here’s where things stand.') }}</p>
              <button v-for="(item, i) in tasks" :key="item.id" class="entry" @click="current = i+1">
                <component :is="item.icon" :class="'tint-' + i" />
                <strong>{{ item.title }}</strong>
                <span :class="{ waiting: i === 2 && !permission }">{{ item.status }}</span>
                <ChevronRight />
              </button>
            </template>
            <template v-else>
              <p>{{ task.result }}</p>
              <div class="example">
                <template v-if="current === 1">
                  <p>{{ draft }}</p>
                  <button @click="copyDraft"><Check v-if="copied" /><Copy v-else />{{ copyFailed ? t('请手动复制上方文字', 'Select the text above to copy') : copied ? t('已复制', 'Copied') : t('复制草稿', 'Copy draft') }}</button>
                </template>
                <template v-else-if="current === 2">
                  <strong>{{ t('每周五 16:00 · 每周回顾', 'Every Friday at 4 pm · Weekly review') }}</strong>
                  <p>{{ task.status }}</p>
                  <button @click="paused = !paused">{{ paused ? t('恢复任务', 'Resume schedule') : t('暂停任务', 'Pause schedule') }}</button>
                </template>
                <template v-else>
                  <strong>{{ permission ? task.status : t('允许新建 checklist.md 吗？', 'Allow creating checklist.md?') }}</strong>
                  <p>{{ t('工作区 / 发布计划 / checklist.md', 'Workspaces / Launch plan / checklist.md') }}</p>
                  <template v-if="!permission">
                    <button @click="permission = 'allow'">{{ t('允许一次', 'Allow once') }}</button>
                    <button @click="permission = 'deny'">{{ t('拒绝', 'Deny') }}</button>
                  </template>
                  <button v-else @click="permission = undefined">{{ t('重新演示', 'Try again') }}</button>
                </template>
              </div>
              <a :href="download">{{ t('下载 Mac 版', 'Download for Mac') }} <ArrowDown /></a>
            </template>
          </div>
        </div>
      </div>
      <section class="handset" :aria-label="t('iPhone 审批演示', 'iPhone approval demo')">
        <div class="statusbar" aria-hidden="true"><span>9:41</span><i></i><span>5G ▰</span></div>
        <div class="mobile-title"><img :src="withBase('/logo/mark-dusk.svg')" alt=""> {{ tasks[2].title }}</div>
        <p class="request">{{ tasks[2].ask }}</p>
        <div class="mobile-reply">
          <div class="sender"><Sparkles /> Ollupi</div>
          <p>{{ t('已整理好发布清单。', 'The launch checklist is ready.') }}</p>
        </div>
        <div class="approval" aria-live="polite">
          <strong><ShieldCheck /> {{ permission ? tasks[2].status : t('允许新建文件吗？', 'Create this file?') }}</strong>
          <span>checklist.md</span>
          <div v-if="!permission">
            <button @click="permission = 'allow'">{{ t('允许一次', 'Allow once') }}</button>
            <button @click="permission = 'deny'">{{ t('拒绝', 'Deny') }}</button>
          </div>
          <button v-else @click="permission = undefined"><RotateCcw />{{ t('重新演示', 'Try again') }}</button>
        </div>
        <div class="home-line" aria-hidden="true"></div>
      </section>
    </div>
    <div class="connection" role="group" :aria-label="t('Mac 和 iPhone 分别连接同一台服务器', 'Mac and iPhone each connect to the same server')">
      <a :href="doc('operate/server')"><Server /> {{ t('自建 Ollupi 服务器', 'Your Ollupi server') }}</a>
      <svg class="branches" viewBox="0 0 200 52" preserveAspectRatio="none" aria-hidden="true">
        <path d="M 0 50 L 100 2 L 200 50" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke" />
      </svg>
      <span><Laptop /> Mac</span>
      <span><Smartphone /> iPhone</span>
    </div>
    <p class="caption" aria-live="polite">
      {{ permission
        ? t(`Mac 上的「发布计划」已更新，${tasks[2].status}。`, `Launch plan on Mac now shows “${tasks[2].status}”.`)
        : t('在 iPhone 上审批，看看 Mac 上的「发布计划」有什么变化。', 'Approve or deny on iPhone and watch Launch plan update on Mac.') }}
      {{ t('演示不会写入文件。', 'The demo never writes files.') }}
    </p>
  </section>
</template>

<style scoped>
.demo { position: relative; width: min(1080px, 79%); margin: auto; scroll-margin-top: 7vh; }
.screens { display: grid; grid-template-columns: minmax(0,1fr) 236px; align-items: center; gap: 24px; }
.handset { background: linear-gradient(160deg,#fff9f3,#fbfafd 52%,#f0ecf8); display: flex; flex-direction: column; padding: 9px 13px 7px; border: 6px solid #282533; border-radius: 36px; min-height: 465px; font-size: 13px; line-height: 1.55; box-shadow: 0 0 0 2px #928994, 0 20px 50px -12px #392a5066; }
.statusbar,.mobile-title,.approval strong,.approval > div,.connection span,.connection a { display: flex; align-items: center; }
.statusbar { font-size: 10px; font-weight: 750; justify-content: space-between; padding-inline: 6px; }
.statusbar i { width: 64px; height: 17px; border-radius: 12px; background: #201e24; }
.mobile-title { gap: 7px; font-weight: 730; justify-content: center; margin-block: 19px; font-size: 15px; }
.mobile-title img { width: 26px; height: 26px; }
.request { width: fit-content; max-width: 94%; margin-left: auto; background: #eae4f3; border-radius: 16px 16px 4px 16px; padding: 10px 13px; }
.mobile-reply { margin: 18px 4px; }
.mobile-reply .sender { margin-bottom: 4px; }
.approval { margin-top: auto; padding: 14px 11px; border: 1px solid #ded7e6; border-radius: 16px; background: #ffffffec; }
.approval strong { gap: 5px; font-weight: 700; }
.approval strong svg { color: #6b538e; }
.approval span { display: block; margin: 5px 0 12px; color: #695f75; font-family: ui-monospace, monospace; font-size: 12px; }
.approval > div { gap: 6px; }
.approval button { border-radius: 20px; flex: 1; padding: 10px; justify-content: center; background: #514178; color: white; font-size: 12px; font-weight: 670; white-space: nowrap; }
.approval button + button { background: #f2eef7; color: #514178; }
.approval button:hover { background: #30244c; color: white; }
.home-line { height: 4px; width: 72px; border-radius: 5px; margin: 21px auto 0; background: #292635; }
.connection { display: grid; grid-template-columns: 1fr 1fr; justify-items: center; width: min(100%, 440px); margin: 36px auto 18px; font-size: 14px; font-weight: 660; }
.connection a,.connection .branches { grid-column: 1 / -1; }
.connection a { gap: 8px; color: #57427d; background: #f1ecf6; border-radius: 30px; padding: 9px 16px; }
.connection a:hover { background: #e8e0f2; }
.connection .branches { width: 50%; height: 52px; margin: 3px 0 5px; color: #a491bb; }
.connection span { gap: 7px; }
.connection span svg { color: var(--violet); width: 19px; height: 19px; }
.window { display: flex; min-height: 450px; padding: 9px; border-radius: 22px; background: linear-gradient(135deg,#f7eae4,#eeeaf1 34%,#e1ddf0); border: 1px solid #ffffffc9; box-shadow: 0 22px 62px -20px #2b20435c, 0 2px 10px #37203812; font-size: 14px; line-height: 1.5; color: #292638; }
aside { flex: none; width: 23%; min-width: 176px; padding: 0 10px 15px 2px; }
.collapsed aside { display: none; }
.chrome,.chrome span,button,.bar,.sender,.messages a { display: flex; align-items: center; gap: 10px; }
.chrome { height: 48px; justify-content: space-between; padding: 0 12px; margin-bottom: 11px; }
.chrome span { gap: 7px; }
.chrome img { width: 46px; opacity: .62; }
.chrome i { width: 12px; height: 12px; border-radius: 50%; background: #ff6059; }
.chrome i:nth-child(2) { background: #ffbd44; }
.chrome i:nth-child(3) { background: #29c840; }
svg { width: 17px; height: 17px; stroke-width: 1.8; flex-shrink: 0; }
aside button { padding: 10px 12px; width: 100%; border-radius: 10px; font-weight: 570; margin: 2px 0; }
aside b { background: #f4d6c8; color: #913c23; margin-left: auto; padding: 1px 6px; border-radius: 8px; font-size: 11px; }
aside small { display: block; margin: 24px 12px 7px; color: #6e687c; font-size: 12px; font-weight: 620; }
aside button[aria-pressed=true], aside button:hover { background: #dcd5e990; color: #42356c; }
aside button[aria-pressed=true] { font-weight: 750; }
.tint-0 { color: #50775d; --tint: #e4eee4; }
.tint-1 { color: #5a5d99; --tint: #e9e9f9; }
.tint-2 { color: #995d42; --tint: #f8e9df; }
.sheet { min-width: 0; flex: 1; background: #fdfcfb; border-radius: 14px; box-shadow: 0 1px 5px #35254c10; }
.bar { padding: 0 18px; height: 49px; gap: 8px; }
.bar span,time { color: #716c80; font-size: 12px; }
.bar span { margin-left: auto; }
.bar button { padding: 6px; border-radius: 6px; color: #6a6676; }
.bar button:hover,.entry:hover { background: #f0edf6; }
.messages { max-width: 620px; width: 87%; margin: 24px auto 30px; }
.user { width: fit-content; margin: 0 0 26px auto; max-width: 90%; padding: 11px 17px; border-radius: 18px 18px 5px 18px; background: #efebf6; }
.sender { gap: 7px; color: #504176; margin-bottom: 8px; font-weight: 750; }
time { font-weight: 500; margin-left: 3px; }
.entry { padding: 13px 6px; width: 100%; text-align: left; border-bottom: 1px solid #eeeaf0; }
.entry:first-of-type { margin-top: 12px; }
.entry svg:first-child { box-sizing: content-box; padding: 8px; background: var(--tint); border-radius: 10px; }
.entry svg:last-child { color: #797088; }
.entry span { margin-left: auto; color: #656070; font-size: 13px; }
.entry .waiting { color: #9b482b; }
.example { background: #f3f0f5; border-radius: 12px; padding: 16px; margin: 15px 0; }
.example button,.messages a { display: inline-flex; gap: 6px; font-size: 13px; font-weight: 680; }
.example button { background: #504178; color: white; padding: 7px 12px; border-radius: 9px; margin: 10px 8px 0 0; }
.example button:hover { background: #34294e; }
.messages a { color: #504178; }
.caption { font-size: 13px; color: #6f6679; text-align: center; margin-top: 10px; }
@media(max-width: 1190px) { .demo { width: 88%; } }
@media(max-width: 1020px) { aside,.toggle { display: none; } .demo { width: 90%; } }
@media(min-width: 716px) and (max-width: 900px) {
  .screens { gap: 16px; grid-template-columns: minmax(0,1fr) 224px; }
  .demo { width: 93%; }
  .window { padding: 6px; font-size: 13px; }
  .messages { width: 93%; }
  .entry { gap: 6px; }
  .entry span { font-size: 12px; }
}
@media(max-width: 715px) {
  .screens { grid-template-columns: 1fr; gap: 0; }
  .handset { width: 242px; margin: 30px auto 0; min-height: 435px; }
  .connection { width: min(100%, 360px); margin-top: 28px; }
  .connection .branches { height: 42px; }
  .demo { width: min(92%,630px); }
  .window { min-height: 390px; }
}
@media(max-width: 580px) {
  .window { font-size: 13px; padding: 5px; border-radius: 18px; min-height: 388px; }
  .messages { width: 90%; margin: 15px auto; }
  .bar { padding: 0 10px; gap: 1px; }
  .bar span { font-size: 11px; }
  .entry { display: grid; grid-template-columns: auto 1fr auto; gap: 1px 10px; padding: 9px 2px; }
  .entry svg:first-child { grid-row: 1/3; }
  .entry svg:last-child { grid-area: 1/3/3/4; }
  .entry span { margin: 0; font-size: 12px; }
  .caption { font-size: 12px; line-height: 1.6; padding-inline: 12px; }
}
</style>
