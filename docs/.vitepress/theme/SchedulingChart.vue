<script setup lang="ts">
import { ref } from 'vue'
import { useProduct } from './product/site'

const { t } = useProduct()
// stress-2026-12-18/runs.log, class=others. Use the first run for each load.
const waits = [
  { sessions: '128', p50: 7, p99: 224 },
  { sessions: '960', p50: 7, p99: 503 },
  { sessions: '1,056', p50: 417, p99: 692 },
  { sessions: '1,152', p50: 1325, p99: 1518 },
]
const percentile = ref<'p50' | 'p99'>('p50')
</script>

<template>
  <div class="lab">
    <div class="control">
      <span>{{ t('首次请求等待时间', 'Wait to first request') }}</span>
      <div class="switch" role="group" :aria-label="t('等待时间分位数', 'Wait percentile')">
        <button :aria-pressed="percentile === 'p50'" @click="percentile = 'p50'">P50</button>
        <button :aria-pressed="percentile === 'p99'" @click="percentile = 'p99'">P99</button>
      </div>
    </div>
    <div class="waits" aria-live="polite" aria-atomic="true">
      <div class="wait-row">
        <span>{{ t('重负载用户会话数', 'Heavy user sessions') }}</span>
        <span>{{ t('其他用户', 'Others') }} · {{ percentile.toUpperCase() }}</span>
      </div>
      <div v-for="row in waits" :key="row.sessions" class="wait-row">
        <strong>{{ row.sessions }}</strong>
        <div class="track" aria-hidden="true"><div :style="{ width: row[percentile] / 1600 * 100 + '%' }" /></div>
        <strong>{{ row[percentile].toLocaleString('en-US') }} ms</strong>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lab { padding: 20px 24px; margin: 22px 0; border-radius: 16px; background: var(--vp-c-bg-alt); }
.control,.switch,.wait-row { display: flex; align-items: center; }
.control,.wait-row { justify-content: space-between; gap: 10px; }
.control { font-size: 14px; font-weight: 600; }
.switch { background: var(--vp-c-bg); padding: 3px; border-radius: 10px; }
.switch button { border-radius: 8px; padding: 4px 14px; font-size: 13px; font-weight: 650; }
.switch button:hover { text-decoration: underline; }
.switch button:focus-visible { outline: 2px solid var(--vp-c-brand-1); }
.switch button[aria-pressed=true] { background: var(--vp-button-brand-bg); color: var(--vp-button-brand-text); }
.waits { margin-top: 14px; font-size: 14px; font-variant-numeric: tabular-nums; }
.wait-row { margin-top: 10px; }
.wait-row:first-child { color: var(--vp-c-text-2); font-size: 12px; }
.wait-row strong:first-child { width: 3em; }
.wait-row strong:last-child { width: 5.5em; text-align: right; color: var(--vp-c-brand-1); }
.track { flex: 1; height: 10px; background: var(--vp-c-brand-soft); border-radius: 6px; }
.track > div { height: 100%; background: var(--vp-c-brand-1); border-radius: inherit; min-width: 1px; }
@media (max-width: 540px) {
  .lab { padding: 14px; }
  .switch button { padding-inline: 9px; }
  .wait-row { gap: 6px; font-size: 13px; }
}
</style>
