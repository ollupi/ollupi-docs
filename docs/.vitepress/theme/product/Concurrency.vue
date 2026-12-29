<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { ArrowRight, Pause, Play, RotateCcw } from '@lucide/vue'
import SchedulingFlow from './SchedulingFlow.vue'
import { data as samples } from './burst.data'
import { useProduct } from './site'

const { t, doc } = useProduct()
const last = samples.length - 1
// Show the result before the reader chooses to replay or scrub the test.
const duration = samples[last][0].toFixed(1)
const frame = ref(last)
const current = computed(() => samples[frame.value])
const playing = ref(false)
let timer: number
function pause() {
  clearTimeout(timer)
  playing.value = false
}
function play() {
  if (playing.value) return pause()
  if (frame.value === last) frame.value = 0
  playing.value = true
  const start = performance.now() - current.value[0] * 100
  function tick() {
    const seconds = (performance.now() - start) / 100 // 10×
    while (frame.value < last && samples[frame.value + 1][0] <= seconds) frame.value++
    if (frame.value === last) return pause()
    timer = window.setTimeout(tick, 25)
  }
  tick()
}
onUnmounted(pause)
const control = computed(() => playing.value ? t('暂停', 'Pause')
  : frame.value === last ? t('重播', 'Replay') : t('播放', 'Play'))
// One row is 500 completed turns, one dot is ten. Clip the final partial row.
const fill = computed(() => {
  const dots = Math.floor(current.value[2] / 10)
  const x = (dots % 50) * 2
  const y = Math.floor(dots / 50) * 5
  return `polygon(0 0,100% 0,100% ${y}%,${x}% ${y}%,${x}% ${y+5}%,0 ${y+5}%)`
})
</script>

<template>
  <section id="concurrency" class="wrap burst" aria-labelledby="burst-title">
    <div class="story">
      <h2 id="burst-title">{{ t('1 万个对话，', '10,000 chats.') }}<br>{{ t('忙而不乱。', 'Under control.') }}</h2>
      <p>
        <strong>{{ t('大量对话同时进入就绪队列。', 'Incoming chats enter a shared ready queue.') }}</strong>{{ t('runtime 并行取出对话，按需把 LLM 调用和工具调用送入各自的队列。两组执行器分别取任务，各有并发上限。对话等待结果时会让出执行名额，其他对话可以继续。', ' The runtime picks up chats in parallel and routes LLM and tool calls to separate queues. Each queue has its own workers and concurrency limit. While a chat waits for a result, its slot is free for another chat.') }}
      </p>
      <p>{{ t(`我们在一台 Mac 上给 1 万个对话各发了一条消息，等全部提交后才让模拟模型开始回复。${duration} 秒后，1 万轮全部完成。`, `On one Mac, we sent a message to each of 10,000 chats before letting a mock model respond. All 10,000 turns finished in ${duration} seconds after release.`) }}</p>
      <div class="links">
        <a :href="doc('architecture/#concurrency')">{{ t('了解并发控制', 'How scheduling works') }} <ArrowRight /></a>
        <a :href="doc('benchmarks/#burst-10k')">{{ t('查看压测报告', 'Benchmark report') }} <ArrowRight /></a>
      </div>
    </div>
    <div class="panel replay" role="group" :aria-label="t('万级会话压测回放', '10,000-chat benchmark replay')">
      <div class="line">
        <strong>{{ t('压测回放 · 模拟模型', 'Test replay · Mock model') }}</strong>
        <span>10×</span>
      </div>
      <div class="line numbers">
        <span>{{ t('已完成', 'Completed') }} <b>{{ current[2].toLocaleString('en-US') }}</b> / 10,000</span>
        <span>{{ t('在途请求', 'In flight') }} <b>{{ current[1] }}</b></span>
      </div>
      <div class="matrix" aria-hidden="true"><div :style="{ clipPath: fill }"></div></div>
      <div class="line scale">
        <span>{{ t('每个亮点代表完成 10 轮', 'One lit dot per 10 completed turns') }}</span>
        <span>{{ t('失败 0 轮', '0 failed turns') }}</span>
      </div>
      <div class="line controls">
        <button @click="play" :aria-label="control">
          <component :is="playing ? Pause : frame === last ? RotateCcw : Play" :size="16" aria-hidden="true" />
          {{ control }}
        </button>
        <input type="range" min="0" :max="last" v-model.number="frame" @input="pause"
          :aria-label="t('压测进度', 'Test progress')" :aria-valuetext="current[0] + ' s · ' + current[2] + ' / 10,000'">
        <span>{{ current[0].toFixed(1) }} / {{ duration }} s</span>
      </div>
    </div>
    <small>{{ t('本次压测将模型并发设为 32，未调用工具。实际等待时间取决于模型、工具耗时和服务器负载。', 'This test used a model concurrency limit of 32 and no tools. Actual wait times depend on model speed, tool duration and server load.') }}</small>
    <SchedulingFlow class="panel flow" />
  </section>
</template>

<style scoped>
.burst {
  margin-top: clamp(76px, 8vw, 118px);
  padding: clamp(22px, 4vw, 56px);
  border-radius: 32px;
  display: grid;
  grid-template-columns: 43fr 51fr;
  align-items: center;
  gap: 24px 6%;
  background: linear-gradient(130deg, #ede6fa, #fae8df);
  scroll-margin-top: 6vh;
}
.burst .story h2 { font-size: clamp(36px, 3.55vw, 50px); line-height: 1.2; }
.story p { margin-top: 18px; }
.story strong { color: var(--ink); }
.links, .line, .controls button { display: flex; align-items: center; }
.links { gap: 8px 20px; flex-wrap: wrap; margin-top: 24px; }
.panel {
  min-width: 0;
  padding: clamp(20px, 2.2vw, 32px);
  background: linear-gradient(145deg, #27243f, #483761);
  border-radius: 22px;
  color: #fcf9ff;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 18px 40px -15px #301f5755;
}
.flow { grid-column: 1/-1; }
.line { justify-content: space-between; gap: 8px; }
.line strong { font-weight: 660; }
.numbers { margin: 18px 0 12px; flex-wrap: wrap; }
.numbers b { font-size: clamp(20px, 1.9vw, 26px); font-weight: 650; padding-left: 4px; color: #ffdbab; }
.matrix, .matrix div {
  background: radial-gradient(circle closest-side, currentColor 57%, transparent 72%) 0 0 / 2% 5%;
}
.matrix { aspect-ratio: 5/2; color: #655781; }
.matrix div { color: #ffdbab; height: 100%; }
.scale { font-size: 12px; color: #e4ddee; margin-top: 10px; }
.controls { margin-top: 20px; font-size: 13px; gap: 12px; }
.controls input { min-width: 0; flex: 1; accent-color: #ffdbab; cursor: pointer; height: 34px; }
.controls button { background: #f8efff; color: #35294d; padding: 10px 14px; border-radius: 24px; gap: 5px; font-weight: 700; }
.controls button:hover { background: #ffdbab; }
.controls :focus-visible { outline: 2px solid white; outline-offset: 3px; }
.burst small { grid-column: 1/-1; font-size: 13px; color: var(--body); }
@media (max-width: 940px) {
  .product .burst { grid-template-columns: minmax(0,1fr); max-width: 640px; }
}
@media (max-width: 540px) {
  .product .burst { width: 93%; padding: 26px 12px; gap: 18px; border-radius: 24px; }
  .story, .burst small { padding: 0 9px; }
  .burst .story h2 { font-size: clamp(28px, 8.2vw, 36px); }
  .panel { padding: 16px 12px; font-size: 13px; border-radius: 17px; }
  .controls { gap: 7px; font-size: 12px; }
  .controls button { padding: 10px; }
  .numbers { font-size: 12px; }
  .numbers b { font-size: 18px; }
  .scale { flex-wrap: wrap; }
}
</style>
