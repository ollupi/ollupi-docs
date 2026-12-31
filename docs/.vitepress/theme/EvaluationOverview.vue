<script setup lang="ts">
import { ref } from 'vue'
import { withBase } from 'vitepress'
import { Activity, ArrowRight, Download, FlaskConical, History, SquareTerminal, Users } from '@lucide/vue'
import { data } from './evaluation.data'
import { useProduct } from './product/site'

const { t, doc } = useProduct()
const mode = ref<'first' | 'latest'>('latest')
const peakRate = Math.max(...data.steady.map(row => row.throughput))
const peakDelay = Math.max(...data.steady.map(row => row.p99))
</script>

<template>
  <div class="overview">
    <section class="tasks" aria-labelledby="agent">
      <h2 id="agent"><SquareTerminal />{{ t('Agent 任务评测', 'Agent evaluations') }}</h2>
      <p>{{ t('真实模型 · Qwen4', 'Live model · Qwen4') }} · <a :href="doc('benchmarks/agent-method')">{{ t('任务评测方法', 'Task methods') }}</a></p>
      <div class="panel">
        <div class="heading">
          <a :href="doc('benchmarks/terminal-bench')">Terminal-Bench <ArrowRight /></a>
          <div class="switch" role="group" :aria-label="t('作答记录', 'Attempts')">
            <button :aria-pressed="mode === 'first'" @click="mode = 'first'">{{ t('首次', 'First') }}</button>
            <button :aria-pressed="mode === 'latest'" @click="mode = 'latest'">{{ t('最新', 'Latest') }}</button>
          </div>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div v-for="suite in data.suites" :key="suite.version" class="suite">
            <div class="line">
              <b>{{ suite.version }}</b>
              <span>{{ suite[mode].passed }}/{{ suite[mode].graded }} {{ t('通过', 'passed') }}
                · {{ suite[mode].ungraded }} {{ t('题未判分', 'ungraded') }}</span>
              <strong>{{ suite[mode].rate === null ? '—' : suite[mode].rate + '%' }}</strong>
            </div>
            <div class="bar" aria-hidden="true"><i :style="{ width: (suite[mode].rate ?? 0) + '%' }" /></div>
          </div>
        </div>
        <p class="coverage">
          <a :href="doc('benchmarks/terminal-bench#tb20')">{{ t('2.0 评测未完成', '2.0 is incomplete') }}</a>{{ t('。两版引擎共测了 89 题中的 81 题。v0.35.47 计划测 54 题，只完成了 16 题。', '. The two builds covered 81 of 89 tasks. v0.35.47 finished only 16 of 54 planned tasks.') }}
        </p>
        <p>{{ t('通过率只计已判分题目，最新成绩含定向复测。2.1 测了 78/89 题，4.1.0 的作答时限减半。', 'Rates use graded tasks. Latest results include targeted reruns. Version 2.1 covered 78 of 89 tasks. Version 4.1.0 used half the time limit.') }}</p>
        <div class="source">
          <time datetime="2026-12-27">2026-12-27</time>
          <a :href="withBase('/examples/' + data.csv)" download><Download />{{ t('逐题记录', 'Attempts') }} CSV</a>
        </div>
      </div>
      <a class="stat" :href="doc('benchmarks/offline')">
        <div><b>{{ t('本地 Qwen4 离线任务', 'Local Qwen4 tasks') }}</b>
          <p>{{ t('10 道自建任务，首轮 30 项检查全部通过', 'All 30 checks passed on the first attempt') }}</p>
        </div>
        <strong>10/10</strong><ArrowRight />
      </a>
    </section>

    <section class="runtime" aria-labelledby="performance">
      <h2 id="performance"><Activity />{{ t('运行时性能', 'Runtime performance') }}</h2>
      <p>{{ t('模拟模型', 'Simulated model') }} · Apple M6 · {{ data.release }}</p>
      <div class="panel">
        <div class="heading">
          <a :href="doc('benchmarks/')">{{ t('并发、吞吐与延迟', 'Throughput and latency') }} <ArrowRight /></a>
          <a :href="doc('benchmarks/method')">{{ t('测量方法', 'Methods') }}</a>
        </div>
        <div class="metrics columns">
          <span>{{ t('并发会话', 'Sessions') }}</span>
          <span>{{ t('轮/秒', 'Turns/s') }}</span>
          <span>{{ t('P50（秒）', 'P50 (s)') }}</span>
          <span>{{ t('P99（秒）', 'P99 (s)') }}</span>
        </div>
        <div v-for="row in data.steady" :key="row.sessions" class="metrics">
          <b>{{ row.sessions }}</b>
          <div>{{ row.throughput.toFixed(1) }}
            <div class="bar" aria-hidden="true"><i :style="{ width: row.throughput / peakRate * 100 + '%' }" /></div>
          </div>
          <div v-for="(delay, index) in [row.p50, row.p99]" :key="index">{{ delay.toFixed(1) }}
            <div class="bar delay" aria-hidden="true"><i :style="{ width: delay / peakDelay * 100 + '%' }" /></div>
          </div>
        </div>
        <p>{{ t('P50 和 P99 分别表示 50% 和 99% 的对话轮次在该时间内完成。模型并发上限为 32，每轮请求模型 3 次，调用工具 2 次。128 个会话时各列取三次测量的中位数，其余各测一次。', '50% of turns finished within the P50 time and 99% within the P99 time. The model allowed 32 concurrent requests. Each turn made three model requests and two tool calls. The 128-session row shows medians of three runs. Other loads ran once.') }}</p>
        <div class="source">
          <time datetime="2026-12-28">2026-12-28</time>
          <a :href="withBase('/examples/' + data.release + '/steady.txt')">{{ t('原始日志', 'Raw log') }} <ArrowRight /></a>
        </div>
      </div>
      <a class="stat" :href="doc('benchmarks/#burst-10k')">
        <div><b>{{ t('万轮突发压测', '10,000-turn burst') }}</b>
          <p>{{ t('放行后计时，无工具调用，失败 ' + data.burst.failed + ' 轮', 'After release, no tools, ' + data.burst.failed + ' failed turns') }}</p>
        </div>
        <strong>{{ data.burst.seconds }} s</strong><ArrowRight />
      </a>
    </section>

    <nav :aria-label="t('更多性能报告', 'More performance reports')">
      <a :href="doc('runtime')">
        <Users /><span>{{ t('多用户排队时间', 'Multi-user queueing') }}
          <small>{{ t('对照正式版与开发版的首次请求等待时间', 'Compare first-request waits across builds') }}</small>
        </span><ArrowRight />
      </a>
      <a :href="doc('benchmarks/connections')">
        <Activity /><span>{{ t('WebSocket 容量与重连', 'WebSocket capacity') }}
          <small>{{ t('单分片 85,000 个空闲连接，180 秒零掉线', '85,000 idle sockets on one shard, no drops in 180 s') }}</small>
        </span><ArrowRight />
      </a>
      <a :href="doc('app/experiment')"><FlaskConical />{{ t('本机复现实验', 'Local lab') }}<ArrowRight /></a>
      <a :href="doc('benchmarks/history')"><History />{{ t('历史压测记录', 'Earlier benchmarks') }}<ArrowRight /></a>
    </nav>
  </div>
</template>

<style scoped>
.overview {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px;
  font-variant-numeric: tabular-nums;
  --accent: var(--vp-c-brand-1);
  --track: color-mix(in srgb, var(--vp-c-text-2) 11%, transparent);
}
.runtime { --accent: #107367; }
:global(.dark .eval-overview .runtime) { --accent: #79d4c2; }
section { display: flex; flex-direction: column; gap: 12px; }
@supports (grid-template-rows: subgrid) {
  section { display: grid; grid-template-rows: subgrid; grid-row: span 4; }
}
.overview h2, .overview a, .heading, .source, .line { display: flex; align-items: center; gap: 8px; }
.overview h2 { font-size: 21px; letter-spacing: -.025em; margin: 0; }
.overview svg { width: 16px; height: 16px; flex: none; color: var(--accent); }
.overview h2 svg { width: 22px; height: 22px; }
.overview a { font-weight: 680; text-decoration: none; color: var(--vp-c-text-1); }
.overview a:hover { color: var(--accent); text-decoration: underline; }
.overview :is(a,button):focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.overview p, .source, .columns, .line span { margin: 0; font-size: 13px; line-height: 1.65; color: var(--vp-c-text-2); }
.overview section > p { margin-top: -9px; }
.overview section > p a { display: inline; color: var(--accent); }
.panel, .stat {
  border-radius: 18px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  padding: 20px;
}
.panel { flex: 1; display: flex; flex-direction: column; }
.heading, .source { justify-content: space-between; }
.heading { min-height: 34px; flex-wrap: wrap; }
.switch { display: flex; padding: 3px; background: var(--vp-c-bg-soft); border-radius: 9px; }
.switch button { font-size: 13px; line-height: 26px; font-weight: 650; padding-inline: 10px; border-radius: 7px; }
.switch button[aria-pressed=true] { color: var(--vp-button-brand-text); background: var(--vp-button-brand-bg); }
.suite { margin-top: 14px; }
.line b { min-width: 3em; font-size: 15px; }
.line strong { margin-left: auto; color: var(--accent); font-size: 18px; }
.bar { height: 8px; margin-top: 6px; border-radius: 6px; background: var(--track); overflow: hidden; }
.bar i { display: block; height: 100%; border-radius: inherit; background: var(--accent); }
.delay i { background: #c77845; }
.metrics { display: grid; grid-template-columns: .8fr 1fr 1fr 1fr; gap: 12px; align-items: center; margin-top: 13px; }
.metrics:not(.columns) { font-size: 15px; font-weight: 650; line-height: 20px; }
.panel p { margin: 19px 0 16px; }
.panel .coverage { margin: 10px 0 0; }
.coverage a { display: inline; color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.coverage + p { margin-top: 8px; }
.source { border-top: 1px solid var(--vp-c-divider); margin-top: auto; padding-top: 12px; }
.source a { color: var(--accent); }
.overview .stat { padding-block: 16px; font-size: 15px; background: color-mix(in srgb, var(--accent) 6%, var(--vp-c-bg)); }
.stat p { margin-top: 3px; font-weight: 480; }
.stat strong { margin-left: auto; font-size: 23px; letter-spacing: -.04em; white-space: nowrap; color: var(--accent); }
.overview nav { grid-column: 1/-1; display: grid; grid-template-columns: 1fr 1fr; column-gap: 28px; }
.overview nav a { border-top: 1px solid var(--vp-c-divider); padding: 14px 4px; font-size: 14px; }
nav small { display: block; margin-top: 3px; font-size: 13px; font-weight: 480; color: var(--vp-c-text-2); }
nav svg:last-child { margin-left: auto; }
@media (max-width: 1120px) and (min-width: 960px), (max-width: 800px) {
  .overview { grid-template-columns: minmax(0, 1fr); gap: 28px; }
}
@media (max-width: 600px) {
  .panel, .stat { padding: 15px; }
  .metrics { gap: 8px; }
  .overview nav { grid-template-columns: 1fr; }
  .line { gap: 5px; }
  .metrics { grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .line b { min-width: 2.6em; }
  .switch button { padding-inline: 8px; line-height: 32px; }
  .line span, .columns { font-size: 12px; }
  .stat strong { font-size: 20px; }
}
</style>
