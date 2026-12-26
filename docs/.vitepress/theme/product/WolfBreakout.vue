<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { renderWolf, WolfAnimator, type WolfState } from './wolfEngine'

const STORAGE_KEY = 'ollupi:breakout-seen:v3'
const SIZE = 180
const TOTAL_SEC = 4.1

const canvasRef = ref<HTMLCanvasElement | null>(null)
const playing = ref(false)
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
  void nextTick(() => {
    const canvas = canvasRef.value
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

    const frame = (now: number) => {
      const elapsed = (now - start) / 1000
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now

      let state: WolfState
      let bodyYaw: number
      let xOffset = 0
      let yOffset = 0
      let scaleX = 1
      let scaleY = 1

      if (elapsed < 0.75) {
        state = 'sleep'
        bodyYaw = 0.08
        const p = easeOutCubic(elapsed / 0.75)
        xOffset = -SIZE * 0.16
        yOffset = (1 - p) * SIZE * 0.4 + SIZE * 0.08
      } else if (elapsed < 1.55) {
        state = 'stretch'
        bodyYaw = lerp(0.08, 0.42, easeOutCubic((elapsed - 0.75) / 0.8))
        xOffset = -SIZE * 0.16
        yOffset = SIZE * 0.08
      } else if (elapsed < 2.05) {
        state = 'wake'
        const p = (elapsed - 1.55) / 0.5
        bodyYaw = lerp(0.42, 0.55, easeOutCubic(p))
        xOffset = -SIZE * 0.16
        yOffset = SIZE * 0.08 + Math.sin(p * Math.PI) * SIZE * 0.04
        scaleX = 1 + Math.sin(p * Math.PI) * 0.08
        scaleY = 1 - Math.sin(p * Math.PI) * 0.08
      } else if (elapsed < 2.75) {
        state = 'trot'
        const p = (elapsed - 2.05) / 0.7
        const ease = easeOutCubic(p)
        xOffset = lerp(-SIZE * 0.16, 0, ease)
        yOffset = lerp(SIZE * 0.08, 0, ease) - Math.sin(p * Math.PI) * SIZE * 0.28
        scaleX = 0.94 + Math.sin(p * Math.PI) * 0.12
        scaleY = 1.06 - Math.sin(p * Math.PI) * 0.08
        bodyYaw = lerp(0.55, 0.38, ease)
      } else if (elapsed < 3.45) {
        state = 'happy'
        const p = (elapsed - 2.75) / 0.7
        const bounce = Math.sin(p * Math.PI * 2) * Math.exp(-p * 4)
        scaleX = 1 + bounce * 0.14
        scaleY = 1 - bounce * 0.14
        bodyYaw = Math.PI / 2
      } else {
        state = 'sit'
        bodyYaw = Math.PI / 2
      }

      anim.setState(state)
      const pose = anim.step(dt, 0, 0)
      const effectiveYaw = elapsed >= 2.75 ? Math.PI / 2 - pose.headYaw : bodyYaw

      ctx.save()
      ctx.clearRect(0, 0, SIZE, SIZE)
      ctx.translate(SIZE / 2 + xOffset, SIZE / 2 + yOffset)
      ctx.scale(scaleX, scaleY)
      ctx.translate(-SIZE / 2, -SIZE / 2)
      renderWolf(ctx, pose, SIZE, SIZE, { time: elapsed, bodyYaw: effectiveYaw })
      ctx.restore()

      if (elapsed < TOTAL_SEC) {
        raf = requestAnimationFrame(frame)
      } else {
        window.setTimeout(() => {
          playing.value = false
        }, 900)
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
    if (!window.sessionStorage.getItem(STORAGE_KEY)) {
      window.sessionStorage.setItem(STORAGE_KEY, '1')
      window.setTimeout(play, 260)
    }
  } catch {
    window.setTimeout(play, 260)
  }
})

onBeforeUnmount(stop)
</script>

<template>
  <div v-if="playing" class="wolf-breakout-overlay" aria-hidden="true">
    <div class="wolf-breakout-stage">
      <div class="wolf-breakout-glow" />
      <canvas
        ref="canvasRef"
        :style="{ width: `${SIZE}px`, height: `${SIZE}px` }"
        class="wolf-breakout-canvas"
      />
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
  width: 180px;
  height: 180px;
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
}
.wolf-breakout-canvas {
  position: relative;
  display: block;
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
