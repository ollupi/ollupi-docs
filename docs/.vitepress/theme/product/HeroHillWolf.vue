<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { renderWolf, WolfAnimator, type WolfState } from './wolfEngine'

const SIZE = 132

const canvasRef = ref<HTMLCanvasElement | null>(null)
let raf = 0
let anim: WolfAnimator | null = null
let gazeX = -0.3
let gazeY = 0
let curYaw = Math.PI - 0.35
let pettingUntil = 0

function wrapAngleDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}

function onMove(e: PointerEvent) {
  const el = canvasRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height * 0.45
  gazeX = Math.max(-1, Math.min(1, (e.clientX - cx) / 360))
  gazeY = Math.max(-1, Math.min(1, (e.clientY - cy) / 260))
}

function pet() {
  pettingUntil = performance.now() + 1800
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(SIZE * dpr)
  canvas.height = Math.round(SIZE * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  anim = new WolfAnimator('sit')
  let last = performance.now()

  window.addEventListener('pointermove', onMove, { passive: true })

  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now

    const state: WolfState = now < pettingUntil ? 'happy' : 'sit'
    anim!.setState(state)
    const pose = anim!.step(reduced ? 0 : dt, gazeX, gazeY)

    // Rests facing gently left toward the moonlit horizon, smoothly turning toward cursor
    const dz = Math.max(0.38, 0.54 + gazeY * 0.16)
    const targetYaw = Math.atan2(dz, gazeX) - pose.headYaw
    curYaw += wrapAngleDiff(targetYaw, curYaw) * Math.min(1, dt * 4.5)

    renderWolf(ctx, pose, SIZE, SIZE, {
      time: anim!.getTime(),
      bodyYaw: curYaw,
      furColor: '#1E1833',
      outlineColor: '#FFF9EF',
      eyeRingColor: '#F4C66C',
    })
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
  <canvas
    ref="canvasRef"
    class="hero-hill-wolf"
    role="img"
    aria-label="Ollupi wolf sitting on the twilight hill"
    :style="{ width: `${SIZE}px`, height: `${SIZE}px` }"
    @click="pet"
  />
</template>

<style scoped>
.hero-hill-wolf {
  position: absolute;
  right: 9.5%;
  bottom: 24%;
  z-index: 1;
  pointer-events: auto;
  cursor: pointer;
  user-select: none;
  filter: drop-shadow(0 8px 18px rgba(34, 22, 54, 0.24));
}
@media (max-width: 1100px) {
  .hero-hill-wolf {
    right: 6%;
    bottom: 22%;
    transform: scale(0.84);
    transform-origin: bottom right;
  }
}
@media (max-width: 640px) {
  .hero-hill-wolf {
    display: none;
  }
}
</style>
