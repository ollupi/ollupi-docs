// In the wolf's rig coordinates (+x forward, +y up). The paw flicks the
// ball up, the nose gives it a second impulse, then it bounces and rolls back.
export const ballRadius = 0.34
export const playPeriod = 4.8
export const playYaw = Math.PI - 0.37

export function ballPlay(time: number) {
  const t = time % playPeriod
  const ramp = (start: number, end: number) => {
    const u = Math.max(0, Math.min(1, (t - start) / (end - start)))
    return u * u * (3 - 2 * u)
  }
  const arc = (start: number, end: number, height: number) => {
    const u = (t - start) / (end - start)
    return u > 0 && u < 1 ? 4 * height * u * (1 - u) : 0
  }
  const bow = ramp(0.12, 0.66) - ramp(0.74, 1.24)
  const flick = ramp(0.56, 0.82) - ramp(0.86, 1.28)
  const nudge = ramp(1.36, 1.61) - ramp(1.67, 2.06)
  const catchBall = ramp(3.08, 3.62) - ramp(3.94, 4.64)
  // Constant downward acceleration between contacts, with shorter flights
  // as each landing takes energy out of the bounce.
  const flight = (start: number, end: number, from = 0, to = 0) => {
    const u = (t - start) / (end - start)
    if (u < 0 || u >= 1) return 0
    return from + (to - from) * u + 4 * (t - start) * (end - t)
  }
  const lift = flight(0.76, 1.56, 0, 0.77) + flight(1.56, 2.58, 0.77)
    + flight(2.58, 3.16) + flight(3.16, 3.5)
  const x = 0.83 + 0.15 * (ramp(0.56, 0.91) - ramp(1.04, 1.56))
    + 0.17 * (ramp(1.56, 2.58) - ramp(2.58, 3.7))
  const squash = arc(2.52, 2.65, 0.1) + arc(3.11, 3.21, 0.08) + arc(3.45, 3.55, 0.04)
  return {
    ball: {
      center: { x, y: ballRadius * (1 - squash) + lift, z: 0.035 },
      squash,
      spin: 2 * Math.PI * (t / playPeriod + ramp(0.68, 2.66)) - (x - 0.83) / ballRadius,
      opacity: 1,
    },
    bow, flick, nudge, catchBall, lift,
  }
}

// The seams turn with the ball. Its face stays upright even at icon size.
const symbols = {
  think: 'M5 12h.1 M12 12h.1 M19 12h.1',
  read: 'M5 3h10l4 4v14H5z M9 11h6 M9 16h5',
  search: 'M15 15l5 5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  command: 'M4 5l7 7-7 7 M13 19h7',
  write: 'M4 20l1-5L16 4l4 4L9 19z M13 7l4 4',
  git: 'M7 4v16 M7 15Q17 15 17 7 M5 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M15 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M5 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  python: 'M6 6V4Q6 1 12 1T18 4V9Q18 11.5 15 11.5H9Q5 11.5 5 15V17Q1 17 1 12Q1 7 5 7H12V6Z',
  js: 'M2 2H22V22H2Z',
  web: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3Q4 12 12 21Q20 12 12 3',
  agent: 'M12 3v5 M5 19v-6h14v6 M12 13V8 M3 20h4 M17 20h4 M10 3h4',
  plan: 'M4 6l2 2 4-5 M13 6h7 M4 16l2 2 4-5 M13 16h7',
  tool: 'M14 4a6 6 0 0 0-6 8l-5 5 4 4 5-5a6 6 0 0 0 8-6l-4 2-4-4z',
  reply: 'M4 4h16v13h-9l-6 4v-4H4z M9 10h6',
}
export type BallSymbol = keyof typeof symbols
const paths = new Map<BallSymbol, Path2D>()

export function drawBallFace(ctx: CanvasRenderingContext2D, symbol: BallSymbol, spin: number) {
  let path = paths.get(symbol)
  if (!path) {
    path = new Path2D(symbols[symbol])
    paths.set(symbol, path)
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 0.17
  for (const [offset, color] of [[0, '#F2C06B'], [Math.PI, '#72C5FF']] as const) {
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.arc(0, 0, 0.88, spin + offset, spin + offset + 2.42)
    ctx.stroke()
  }
  ctx.scale(0.062, 0.062)
  ctx.translate(-12, -12)
  if (symbol === 'python') {
    for (const color of ['#58AEEC', '#FFD65A']) {
      ctx.fillStyle = color
      ctx.fill(path)
      ctx.fillStyle = '#211B36'
      ctx.beginPath()
      ctx.arc(9, 3.7, 1.1, 0, 2 * Math.PI)
      ctx.fill()
      ctx.translate(24, 24)
      ctx.rotate(Math.PI)
    }
    return
  }
  if (symbol === 'js') {
    ctx.fillStyle = '#F7DF64'
    ctx.fill(path)
    ctx.fillStyle = '#211B36'
    ctx.font = 'bold 14px system-ui'
    ctx.fillText('JS', 5, 19)
    return
  }
  ctx.strokeStyle = '#FFFDF7'
  ctx.lineWidth = symbol === 'think' ? 4.4 : 2.6
  ctx.stroke(path)
}
