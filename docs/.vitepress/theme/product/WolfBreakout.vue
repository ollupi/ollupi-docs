<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { renderWolf, WolfAnimator, type WolfState } from './wolfEngine'

const SIZE = 46

const canvasRef = ref<HTMLCanvasElement | null>(null)
const runnerRef = ref<HTMLSpanElement | null>(null)

let raf = 0
let anim: WolfAnimator | null = null
let gazeX = 0
let gazeY = 0
let curYaw = Math.PI / 2
let pettingUntil = 0

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return 1 - (1 - c) ** 3
}

function wrapAngleDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}

function onMove(e: PointerEvent) {
  const el = runnerRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  gazeX = Math.max(-1, Math.min(1, (e.clientX - cx) / 260))
  gazeY = Math.max(-1, Math.min(1, (e.clientY - cy) / 220))
}

function pet(e: MouseEvent) {
  e.preventDefault()
  e.stopPropagation()
  pettingUntil = performance.now() + 1400
}

onMounted(() => {
  const canvas = canvasRef.value
  const runner = runnerRef.value
  if (!canvas || !runner) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(SIZE * dpr)
  canvas.height = Math.round(SIZE * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  anim = new WolfAnimator(reduced ? 'sit' : 'sleep')
  const start = performance.now()
  let last = start
  let introDone = reduced

  window.addEventListener('pointermove', onMove, { passive: true })

  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    const elapsed = (now - start) / 1000

    let state: WolfState = now < pettingUntil ? 'happy' : 'sit'
    let tx = 0
    let ty = 0
    let sx = 1
    let sy = 1
    let overrideYaw: number | undefined

    if (!introDone) {
      if (elapsed < 0.6) {
        state = 'sleep'
        const p = easeOutCubic(elapsed / 0.6)
        tx = -26
        ty = 26 - p * 14
        overrideYaw = 0.12
      } else if (elapsed < 1.25) {
        state = 'stretch'
        tx = -26
        ty = 12
        overrideYaw = 0.4
      } else if (elapsed < 1.6) {
        state = 'wake'
        const p = (elapsed - 1.25) / 0.35
        tx = -26
        ty = 12 + Math.sin(p * Math.PI) * 3
        sx = 1 + Math.sin(p * Math.PI) * 0.08
        sy = 1 - Math.sin(p * Math.PI) * 0.08
        overrideYaw = 0.55
      } else if (elapsed < 2.2) {
        state = 'trot'
        const p = (elapsed - 1.6) / 0.6
        const ease = easeOutCubic(p)
        tx = -26 * (1 - ease)
        ty = 12 * (1 - ease) - Math.sin(p * Math.PI) * 26
        sx = 0.94 + Math.sin(p * Math.PI) * 0.12
        sy = 1.06 - Math.sin(p * Math.PI) * 0.08
        overrideYaw = 0.35
      } else if (elapsed < 2.75) {
        state = 'happy'
        const p = (elapsed - 2.2) / 0.55
        const bounce = Math.sin(p * Math.PI * 2) * Math.exp(-p * 4)
        sx = 1 + bounce * 0.14
        sy = 1 - bounce * 0.14
      } else {
        introDone = true
      }
    }

    runner.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
    anim!.setState(state)
    const pose = anim!.step(dt, gazeX, gazeY)

    let targetYaw: number
    if (overrideYaw !== undefined) {
      targetYaw = overrideYaw
    } else {
      const dz = Math.max(0.36, 0.56 + gazeY * 0.18)
      targetYaw = Math.atan2(dz, gazeX) - pose.headYaw
    }
    curYaw += wrapAngleDiff(targetYaw, curYaw) * Math.min(1, dt * 6)

    renderWolf(ctx, pose, SIZE, SIZE, { time: anim!.getTime(), bodyYaw: curYaw })
    if (!reduced) raf = requestAnimationFrame(frame)
  }

  raf = requestAnimationFrame(frame)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  window.removeEventListener('pointermove', onMove)
})
</script>

<template>
  <span class="brand-wolf" aria-hidden="true" @click="pet">
    <span ref="runnerRef" class="brand-wolf-runner">
      <canvas ref="canvasRef" :style="{ width: `${SIZE}px`, height: `${SIZE}px` }" />
    </span>
  </span>
</template>

<style scoped>
.brand-wolf {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  overflow: visible;
  cursor: pointer;
}
.brand-wolf-runner {
  display: block;
  width: 46px;
  height: 46px;
  will-change: transform;
}
.brand-wolf canvas {
  display: block;
}
@media (max-width: 640px) {
  .brand-wolf {
    width: 38px;
    height: 38px;
  }
  .brand-wolf-runner {
    transform-origin: center;
    scale: 0.86;
  }
}
</style>
