<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { renderWolf, WolfAnimator, type WolfState } from './wolfEngine'

const STORAGE_KEY = 'ollupi:breakout-seen:v1'
const SIZE = 200
const TOTAL_SEC = 4.4

const canvasRef = ref<HTMLCanvasElement | null>(null)
const playing = ref(false)
const showEmblem = ref(false)
let raf = 0

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return 1 - (1 - c) ** 3
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t))
}

function stop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

function play() {
  stop()
  playing.value = true
  showEmblem.value = false
  requestAnimationFrame(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(SIZE * dpr)
    canvas.height = Math.round(SIZE * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const anim = new WolfAnimator('sleep')
    const start = performance.now()
    let last = start
    let emblemShown = false

    const frame = (now: number) => {
      const elapsed = (now - start) / 1000
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now

      let state: WolfState
      let bodyYaw: number
      let rise = 1
      let scalePop = 1

      if (elapsed < 0.9) {
        state = 'sleep'
        bodyYaw = 0.05
        rise = easeOutCubic(elapsed / 0.72)
      } else if (elapsed < 1.9) {
        state = 'stretch'
        bodyYaw = lerp(0.05, 0.55, easeOutCubic((elapsed - 0.9) / 1.0))
      } else if (elapsed < 2.7) {
        state = 'wake'
        const p = (elapsed - 1.9) / 0.8
        bodyYaw = lerp(0.55, Math.PI / 2 - 0.24, easeOutCubic(p))
        scalePop = 1 + Math.sin(p * Math.PI) * 0.06
      } else if (elapsed < 3.6) {
        state = 'happy'
        bodyYaw = lerp(Math.PI / 2 - 0.24, Math.PI / 2, easeOutCubic((elapsed - 2.7) / 0.9))
      } else {
        state = 'happy'
        bodyYaw = Math.PI / 2
        if (!emblemShown) {
          emblemShown = true
          showEmblem.value = true
        }
      }

      anim.setState(state)
      const pose = anim.step(dt, 0, 0)
      const effectiveYaw = elapsed >= 2.7 ? Math.PI / 2 - pose.headYaw : bodyYaw

      ctx.save()
      ctx.clearRect(0, 0, SIZE, SIZE)
      const yOffset = (1 - rise) * SIZE * 0.58
      ctx.translate(SIZE / 2, SIZE / 2 + yOffset)
      ctx.scale(scalePop, scalePop)
      ctx.translate(-SIZE / 2, -SIZE / 2)
      renderWolf(ctx, pose, SIZE, SIZE, { time: elapsed, bodyYaw: effectiveYaw })
      ctx.restore()

      if (elapsed < TOTAL_SEC) {
        raf = requestAnimationFrame(frame)
      } else {
        window.setTimeout(() => {
          playing.value = false
          showEmblem.value = false
        }, 1200)
      }
    }

    raf = requestAnimationFrame(frame)
  })
}

onMounted(() => {
  if (typeof window === 'undefined') return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) return
  try {
    if (!window.localStorage.getItem(STORAGE_KEY)) {
      window.localStorage.setItem(STORAGE_KEY, '1')
      window.setTimeout(play, 260)
    }
  } catch {
    // ignore storage restrictions
  }
})

onBeforeUnmount(stop)
</script>

<template>
  <div v-if="playing" class="wolf-breakout-overlay" aria-hidden="true">
    <div class="wolf-breakout-stage">
      <div class="wolf-breakout-glow" :class="{ emblem: showEmblem }" />
      <canvas
        ref="canvasRef"
        :style="{ width: `${SIZE}px`, height: `${SIZE}px` }"
        class="wolf-breakout-canvas"
        :class="{ hidden: showEmblem }"
      />
      <img
        :src="withBase('/logo/app-icon-dusk.svg')"
        alt=""
        class="wolf-breakout-emblem"
        :class="{ visible: showEmblem }"
        draggable="false"
      >
    </div>
  </div>
  <button
    v-else
    type="button"
    class="wolf-breakout-replay"
    title="Replay entrance"
    aria-label="Replay wolf entrance"
    @click="play"
  >
    <img :src="withBase('/logo/mark-dusk.svg')" alt="" draggable="false">
  </button>
</template>

<style scoped>
.wolf-breakout-overlay {
  position: fixed;
  right: 24px;
  bottom: 16px;
  z-index: 60;
  pointer-events: none;
  user-select: none;
}
.wolf-breakout-stage {
  position: relative;
  width: 200px;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.wolf-breakout-glow {
  position: absolute;
  inset: 14%;
  border-radius: 999px;
  filter: blur(22px);
  background: radial-gradient(circle, rgb(141 128 179 / 0.28) 0%, rgb(61 55 104 / 0.14) 52%, transparent 76%);
  transition: opacity 0.5s ease;
}
.wolf-breakout-glow.emblem {
  background: radial-gradient(circle, rgb(231 195 178 / 0.44) 0%, rgb(141 128 179 / 0.34) 50%, transparent 76%);
}
.wolf-breakout-canvas {
  position: relative;
  display: block;
  transition: transform 0.5s ease-out, opacity 0.5s ease-out;
}
.wolf-breakout-canvas.hidden {
  transform: scale(0.75);
  opacity: 0;
}
.wolf-breakout-emblem {
  position: absolute;
  width: 52%;
  height: 52%;
  opacity: 0;
  transform: scale(0.68) translateY(14px);
  filter: drop-shadow(0 16px 32px rgba(20, 16, 38, 0.55));
  transition: transform 0.5s cubic-bezier(0.22, 1.18, 0.36, 1), opacity 0.5s ease;
}
.wolf-breakout-emblem.visible {
  opacity: 1;
  transform: scale(1) translateY(0);
}
.wolf-breakout-replay {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 50;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: transparent;
  cursor: pointer;
  opacity: 0.78;
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.wolf-breakout-replay:hover {
  opacity: 1;
  transform: scale(1.08) translateY(-1px);
}
.wolf-breakout-replay img {
  display: block;
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 6px 14px rgba(20, 16, 38, 0.28));
}
@media (max-width: 640px) {
  .wolf-breakout-overlay {
    right: 8px;
    bottom: 8px;
    transform: scale(0.78);
    transform-origin: bottom right;
  }
}
</style>
