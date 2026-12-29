<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { GitFork, Pause, Play, Sparkles, Wrench } from '@lucide/vue'
import { useProduct } from './site'

const { t } = useProduct()
const diagram = ref<HTMLDivElement>()
const visible = ref(false)
const paused = ref(false)
let observer: IntersectionObserver
onMounted(() => {
  observer = new IntersectionObserver(([entry]) => { visible.value = entry.isIntersecting })
  observer.observe(diagram.value!)
})
onUnmounted(() => observer.disconnect())

type Point = [number, number]

// Flow runs left to right on desktop and top to bottom in the narrow layout.
function layout(vertical: boolean) {
  const ready: Point = vertical ? [204, 115] : [233, 108]
  const schedulers = [-1, 0, 1].map((i): Point => vertical ? [204 + i * 76, 197] : [405, 108 + i * 52])
  // Stagger the three inputs by a second. Negative delays start the six-second loop in progress.
  const routes: { d: string, color: string, end: Point, delay: number, period: number }[] = []

  function connect([x, y]: Point, [u, v]: Point, delay: number, color = 'chat', period = 3) {
    const mid = vertical ? (y + v) / 2 : (x + u) / 2
    const controls = vertical ? `${x} ${mid} ${u} ${mid}` : `${mid} ${y} ${mid} ${v}`
    routes.push({ d: `M${x} ${y} C${controls} ${u} ${v}`, color, end: [u, v], delay: delay - 6, period })
  }

  schedulers.forEach(([x, y], i) => {
    const offset = i - 1
    connect(vertical ? [204 + offset * 78, 60] : [108, 108 + offset * 48],
      vertical ? [204 + offset * 32, 98] : [169, 108 + offset * 10], i)
    connect(vertical ? [204 + offset * 32, 132] : [297, 108 + offset * 10],
      vertical ? [x, y - 18] : [x - 18, y], i + 1)
  })

  const lanes = ['llm', 'tool'].map((color, branch) => {
    const x = vertical ? 80 + branch * 160 : 617
    const y = vertical ? 308 : 60 + branch * 96
    // Each scheduler alternates between the two queues, one call per handoff.
    schedulers.forEach(([sx, sy], i) => {
      const offset = i - 1
      connect(vertical ? [sx + (branch ? 6 : -6), sy + 18] : [sx + 18, sy + (branch ? 6 : -6)],
        vertical ? [x + offset * 32, y - 32] : [x - 64, y + offset * 12],
        i + 2.2 + (i % 2 === branch ? 0 : 3), color, 6)
    })
    connect(vertical ? [x, y + 32] : [x + 64, y], vertical ? [x, 384] : [767, y], branch, color, 2)
    return { x, y, color, workers: vertical ? [x, 409] : [835, y] }
  })
  return { vertical, ready, schedulers, routes, lanes }
}

const layouts = [layout(false), layout(true)]
</script>

<template>
  <div :class="{ paused: paused || !visible }">
    <div class="heading">
      <strong>{{ t('异步调度示意', 'Asynchronous scheduling') }}</strong>
      <button type="button" @click="paused = !paused"
        :aria-label="paused ? t('播放调度动画', 'Play scheduling animation') : t('暂停调度动画', 'Pause scheduling animation')">
        <component :is="paused ? Play : Pause" :size="15" aria-hidden="true" />
      </button>
    </div>
    <div ref="diagram" class="diagram" role="img"
      :aria-label="t('图中三个 runtime 从同一个就绪队列取出对话。每个 runtime 都能把调用送到 LLM 队列或 Tool 队列，分别由 LLM 执行器和 Tool 执行器处理。', 'Three runtime instances draw chats from the same ready queue. Each can send calls to either the LLM queue or the tool queue. Separate workers process each queue.')">
      <svg v-for="{ vertical, ready, schedulers, routes, lanes } in layouts" :key="String(vertical)"
        :class="vertical ? 'narrow' : 'wide'" :viewBox="vertical ? '0 0 320 470' : '0 0 904 192'"
        aria-hidden="true" text-anchor="middle" fill="currentColor">
        <defs>
          <pattern :id="'chats-' + vertical" width="9" height="9" patternUnits="userSpaceOnUse">
            <circle fill="#ddd1ff" cx="4.5" cy="4.5" r="2.9" />
          </pattern>
        </defs>
        <g v-for="route in routes" :key="route.d" :class="route.color" fill="none" stroke="currentColor">
          <path :d="route.d" stroke-opacity=".38" stroke-width="1.5" />
          <path d="M-4.5 -3 0 0 -4.5 3" :transform="`translate(${route.end}) rotate(${vertical ? 90 : 0}) translate(-4 0)`"
            stroke-opacity=".8" stroke-width="1.5" />
          <path class="packet" :d="route.d" pathLength="100" stroke-width="7" stroke-linecap="round"
            :style="{ animationDelay: route.delay + 's', animationDuration: route.period + 's' }" />
        </g>

        <g class="chat">
          <text :x="vertical ? 45 : 54" :y="vertical ? 37 : 16">{{ t('用户对话', 'User chats') }}</text>
          <rect :x="vertical ? 99 : 0" :y="vertical ? 0 : 36" :width="vertical ? 207 : 108"
            :height="vertical ? 63 : 144" :fill="'url(#chats-' + vertical + ')'" />
          <text :x="vertical ? 45 : 233" :y="vertical ? 120 : 16">{{ t('就绪队列', 'Ready queue') }}</text>
          <g :transform="`translate(${ready})`">
            <rect class="box" x="-64" y="-17" width="128" height="34" rx="10" />
            <svg x="-54" y="-6" width="108" height="12">
              <g class="advance">
                <circle v-for="i in 10" :key="i" :cx="(i - 1.5) * 12" cy="6" r="4" />
              </g>
            </svg>
          </g>
          <text :x="vertical ? 45 : 405" :y="vertical ? 202 : 16">runtime</text>
          <g v-for="(point, i) in schedulers" :key="i" :transform="`translate(${point})`">
            <rect class="box active" x="-18" y="-18" width="36" height="36" rx="10" :style="{ animationDelay: (i - 1.2) + 's' }" />
            <GitFork x="-10" y="-10" :size="20" :transform="vertical ? 'rotate(180)' : 'rotate(90)'" />
          </g>
        </g>

        <g v-for="({ color, x, y, workers }, j) in lanes" :key="color" :class="color">
          <g :transform="`translate(${x} ${y})`">
            <rect class="box" x="-64" y="-32" width="128" height="64" rx="15" />
            <text y="-5">{{ j ? t('Tool 队列', 'Tool queue') : t('LLM 队列', 'LLM queue') }}</text>
            <circle v-for="i in 9" :key="i" :cx="(i - 5) * 12" cy="13" r="4" opacity=".2" />
            <svg x="-54" y="7" width="108" height="12">
              <g class="advance">
                <circle v-for="i in (j ? 6 : 9)" :key="i" :cx="114 - i * 12" cy="6" r="4" />
              </g>
            </svg>
          </g>
          <g :transform="`translate(${workers})`">
            <rect class="box" x="-68" y="-25" width="136" height="50" rx="15" />
            <text :y="vertical ? 51 : -40">{{ j ? t('Tool 执行器', 'Tool workers') : t('LLM 执行器', 'LLM workers') }}</text>
            <g v-for="i in 3" :key="i" :transform="`translate(${(i - 2) * 42} 0)`">
              <rect class="active worker" x="-18" y="-18" width="36" height="36" rx="10"
                :style="{ animationDelay: (j + i * 2 - 7.5) + 's' }" />
              <component :is="j ? Wrench : Sparkles" x="-10" y="-10" :size="20" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
.heading strong { font-weight: 660; }
button { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: #ffffff17; }
button:hover { background: #ffffff30; }
.product button:focus-visible { outline-color: white; }
.diagram { container-type: inline-size; }
.diagram > svg { display: block; width: 100%; font-size: 15px; font-weight: 650; }
.diagram > .narrow { display: none; }
@container (max-width: 720px) {
  .diagram > .wide { display: none; }
  .diagram > .narrow { display: block; max-width: 400px; margin: auto; font-size: 13px; }
}
.chat { color: #ddd1ff; }
.llm { color: #ffdbab; }
.tool { color: #9ee9db; }
.box { fill: currentColor; fill-opacity: .08; stroke: currentColor; stroke-opacity: .5; }
.packet { stroke-dasharray: .01 110; animation: travel linear infinite; }
.active { animation: receive 3s ease-out infinite; }
.worker { animation-duration: 6s; fill-opacity: .08; }
.advance { animation: advance 1s ease-in-out -.1s infinite; }
.llm .advance, .tool .advance { animation-duration: 2s; }
.tool .advance { animation-delay: -1.1s; }
@keyframes advance {
  from { transform: translateX(0); }
  22%, to { transform: translateX(12px); }
}
@keyframes travel {
  from { stroke-dashoffset: 0; }
  30%, to { stroke-dashoffset: -105; }
}
@keyframes receive {
  0%, 100% { fill-opacity: .08; }
  5%, 20% { fill-opacity: .36; stroke-opacity: 1; }
  32% { fill-opacity: .08; }
}
.paused :is(.packet, .active, .advance) { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .packet, .active, .advance { animation: none; }
  .advance { transform: translateX(12px); }
  .packet, button { display: none; }
}
</style>
