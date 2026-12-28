import { readFileSync } from 'node:fs'
import { join } from 'node:path'

type Wait = { sessions: number, p50: number, p99: number, repeat: boolean }
declare const data: Wait[]
export { data }

export default {
  load(): Wait[] {
    const file = join(__dirname, '../../public/examples/v0.35.57/users-9.txt')
    const seen = new Set<number>()
    return readFileSync(file, 'utf8').trim().split(/\n(?=users=)/).map(run => {
      const [settings, others] = run.split('\n')
      const sessions = Number(settings.match(/\bheavy=(\d+)/)?.[1])
      const waits = others.match(/^class=others turns=\d+ wait_p50_ms=(\d+) wait_p99_ms=(\d+)/)
      if (!sessions || !waits) throw Error('Invalid nine-user benchmark output')
      const repeat = seen.has(sessions)
      seen.add(sessions)
      return { sessions, p50: Number(waits[1]), p99: Number(waits[2]), repeat }
    })
  },
}
