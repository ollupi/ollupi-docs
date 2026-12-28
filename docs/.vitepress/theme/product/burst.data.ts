import { readFileSync } from 'node:fs'
import { join } from 'node:path'

type Sample = [seconds: number, inFlight: number, completed: number]
declare const data: Sample[]
export { data }

export default {
  load(): Sample[] {
    const read = (ext: string) => readFileSync(join(__dirname, '../../../public/examples/v0.35.57/burst-10k.' + ext), 'utf8')
    const summary = Object.fromEntries(read('txt').trim().split(' ').map(pair => pair.split('=')))
    const rows = read('csv').trim().split('\n').slice(1).map(line => line.split(',').map(Number) as Sample)
    // -hold resets the clock when all turns are submitted. Discard the setup samples.
    const start = rows.findIndex(([s], i) => i > 0 && s < rows[i - 1][0])
    if (start < 0 || summary.n !== '10000' || summary.failed_turns !== '0') throw Error('Check the burst replay data')
    // Sampling ends just before completion. Use the summary for the final frame.
    return [...rows.slice(start), [Number(summary.total_s), 0, Number(summary.n)]]
  },
}
