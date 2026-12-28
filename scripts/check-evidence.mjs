// Optional offline check for reviewers with both source repositories and full history.
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { root, sources } from './sources.mjs'

const read = name => readFileSync(join(root, 'docs', name), 'utf8')
const refs = new Set()
const tests = new Set()
const failures = []
const collect = text => {
  const links = [...text.matchAll(/https:\/\/github\.com\/ollupi\/(ollupi(?:-desktop)?)\/(commit|blob)\/([a-f0-9]{40}|v[\d.]+)(\/[\w./-]+)?/g)]
  for (const [, repo, kind, rev, path] of links) {
    refs.add(repo + ' ' + (kind === 'commit' ? rev + '^{commit}' : rev + ':' + path.slice(1)))
  }
  return links.map(match => match[0]).sort()
}

for (const page of [
  'runtime.md', 'app/experiment.md', 'benchmarks/index.md', 'benchmarks/history.md',
  'benchmarks/connections.md', 'benchmarks/terminal-bench.md', 'benchmarks/offline.md',
]) {
  if (collect(read('zh/' + page)).join() !== collect(read('en/' + page)).join()) {
    failures.push(page + ' has different source links')
  }
}

for (const name of readdirSync(join(root, 'docs/zh/journal')).filter(f => f.endsWith('.md'))) {
  const zh = read('zh/journal/' + name)
  const en = read('en/journal/' + name)
  if (collect(zh).join() !== collect(en).join()) failures.push(name + ' has different source links')
  const cases = text => text.match(/\bTest[A-Z]\w+/g) ?? []
  if (cases(zh).join() !== cases(en).join()) failures.push(name + ' has different test names')
  for (const test of cases(zh)) tests.add(test)
}

function git(repo, ...args) {
  return execFileSync('git', ['-C', join(sources, repo), ...args], { encoding: 'utf8' })
}
for (const pair of refs) {
  const [repo, ref] = pair.split(' ')
  try {
    git(repo, 'cat-file', '-e', ref)
  } catch {
    failures.push('Missing source ' + pair)
  }
}
const { version } = JSON.parse(read('.vitepress/engine.json'))
const defined = new Set(git('ollupi', 'grep', '-h', '-E', '^func Test[A-Z]', version, '--', '*_test.go')
  .match(/\bTest[A-Z]\w+/g))
for (const name of tests) if (!defined.has(name)) failures.push(name + ' missing at ' + version)
if (failures.length) throw Error(failures.join('\n'))
console.log('Verified ' + refs.size + ' Git references and ' + tests.size + ' test names. No tests executed.')
