import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const examples = join(__dirname, '../../public/examples')
const read = (file: string) => readFileSync(join(examples, file), 'utf8').trim().split('\n')
const release = 'v0.35.57'
const csv = 'terminal-bench-2026-12-27.csv'

function terminalBench() {
  const attempts = read(csv).slice(1)
  const suites = new Map<string, Map<string, string[]>>()
  for (const line of attempts) {
    const [version, task, attempt, , , , status] = line.split(',')
    if (!suites.has(version)) suites.set(version, new Map())
    const tasks = suites.get(version)!
    const history = tasks.get(task) ?? []
    if (Number(attempt) !== history.length + 1 || !['pass', 'fail', 'ungraded'].includes(status)) {
      throw Error('Unexpected Terminal-Bench attempt: ' + line)
    }
    history.push(status)
    tasks.set(task, history)
  }

  return [...suites].map(([version, tasks]) => {
    function score(index: number) {
      const results = [...tasks.values()].map(history => history.at(index))
      const passed = results.filter(status => status === 'pass').length
      const ungraded = results.filter(status => status === 'ungraded').length
      const graded = tasks.size - ungraded
      return { passed, graded, ungraded, rate: graded ? (100 * passed / graded).toFixed(2) : null }
    }
    return { version, first: score(0), latest: score(-1) }
  })
}

function metrics(line: string) {
  return Object.fromEntries(line.split(' ').map(field => field.split('=')))
}

function load() {
  const burst = metrics(read(release + '/burst-10k.txt')[0])
  const runs = read(release + '/steady.txt').map(metrics)
  const steady = [...new Set(runs.map(run => Number(run.c)))].sort((a, b) => a - b).map(sessions => {
    const sample = runs.filter(run => Number(run.c) === sessions)
    function median(key: string) {
      const a = sample.map(run => Number(run[key])).sort((x, y) => x - y)
      return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2
    }
    return { sessions, throughput: median('turns_per_s'), p50: median('p50_s'), p99: median('p99_s') }
  })
  return { release, csv, suites: terminalBench(), steady, burst: { seconds: burst.total_s, failed: burst.failed_turns } }
}

declare const data: ReturnType<typeof load>
export { data }
export default { load }
