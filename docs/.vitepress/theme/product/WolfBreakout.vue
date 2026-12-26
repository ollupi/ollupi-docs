<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { renderWolf, WolfAnimator, type WolfState } from './wolfEngine'

const SIZE = 46

const canvasRef = ref<HTMLCanvasElement | null>(null)
const runnerRef = ref<HTMLSpanElement | null>(null)
const showIcon = ref(false)

let raf = 0
let anim: WolfAnimator | null = null
let playing = false

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return 1 - (1 - c) ** 3
}

function stop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  playing = false
}

function play() {
  stop()
  showIcon.value = false
  playing = true

  void nextTick(() => {
    const canvas = canvasRef.value
    const runner = runnerRef.value
    if (!canvas || !runner) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(SIZE * dpr)
    canvas.height = Math.round(SIZE * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    anim = new WolfAnimator('sleep')
    const start = performance.now()
    let last = start

    const frame = (now: number) => {
      if (!playing) return
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      const elapsed = (now - start) / 1000

      let state: WolfState = 'sleep'
      let tx = 0
      let ty = 0
      let sx = 1
      let sy = 1
      let yaw = Math.PI / 2

      if (elapsed < 0.6) {
        state = 'sleep'
        const p = easeOutCubic(elapsed / 0.6)
        tx = -24
        ty = 24 - p * 12
        yaw = 0.12
      } else if (elapsed < 1.25) {
        state = 'stretch'
        tx = -24
        ty = 12
        yaw = 0.4
      } else if (elapsed < 1.6) {
        state = 'wake'
        const p = (elapsed - 1.25) / 0.35
        tx = -24
        ty = 12 + Math.sin(p * Math.PI) * 3
        sx = 1 + Math.sin(p * Math.PI) * 0.08
        sy = 1 - Math.sin(p * Math.PI) * 0.08
        yaw = 0.55
      } else if (elapsed < 2.2) {
        state = 'trot'
        const p = (elapsed - 1.6) / 0.6
        const ease = easeOutCubic(p)
        tx = -24 * (1 - ease)
        ty = 12 * (1 - ease) - Math.sin(p * Math.PI) * 24
        sx = 0.94 + Math.sin(p * Math.PI) * 0.12
        sy = 1.06 - Math.sin(p * Math.PI) * 0.08
        yaw = 0.35
      } else if (elapsed < 2.95) {
        state = 'happy'
        const p = (elapsed - 2.2) / 0.75
        const bounce = Math.sin(p * Math.PI * 2) * Math.exp(-p * 4)
        sx = 1 + bounce * 0.14
        sy = 1 - bounce * 0.14
        yaw = Math.PI / 2
      } else {
        showIcon.value = true
        stop()
        return
      }

      runner.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
      anim!.setState(state)
      const pose = anim!.step(dt, 0, 0)
      const effectiveYaw = elapsed >= 2.2 ? Math.PI / 2 - pose.headYaw : yaw
      renderWolf(ctx, pose, SIZE, SIZE, { time: anim!.getTime(), bodyYaw: effectiveYaw })
      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)
  })
}

function replay(e: MouseEvent) {
  e.preventDefault()
  e.stopPropagation()
  play()
}

onMounted(() => {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showIcon.value = true
    return
  }
  play()
})

onBeforeUnmount(stop)
</script>

<template>
  <span class="brand-wolf" aria-hidden="true" title="Replay animation" @click="replay">
    <span ref="runnerRef" class="brand-wolf-runner" :class="{ faded: showIcon }">
      <canvas ref="canvasRef" :style="{ width: `${SIZE}px`, height: `${SIZE}px` }" />
    </span>
    <img
      :src="withBase('/logo/mark-dusk.svg')"
      alt=""
      draggable="false"
      class="brand-wolf-icon"
      :class="{ visible: showIcon }"
    >
  </span>
</template>

<style scoped>
.brand-wolf {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  overflow: visible;
  cursor: pointer;
}
.brand-wolf-runner {
  position: relative;
  display: block;
  width: 46px;
  height: 46px;
  will-change: transform, opacity;
  transition: opacity 0.42s ease, transform 0.42s ease;
}
.brand-wolf-runner.faded {
  opacity: 0;
  transform: scale(0.76) !important;
  pointer-events: none;
}
.brand-wolf canvas {
  display: block;
}
.brand-wolf-icon {
  position: absolute;
  inset: 0;
  width: 42px !important;
  height: 42px !important;
  opacity: 0;
  transform: scale(0.72);
  transition: opacity 0.45s ease, transform 0.45s cubic-bezier(0.22, 1.18, 0.36, 1);
  pointer-events: none;
}
.brand-wolf-icon.visible {
  opacity: 1;
  transform: scale(1);
}
@media (max-width: 640px) {
  .brand-wolf {
    width: 35px;
    height: 35px;
  }
  .brand-wolf-icon {
    width: 35px !important;
    height: 35px !important;
  }
}
</style>
