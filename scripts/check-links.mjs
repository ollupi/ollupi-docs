// Run after VitePress has applied the English and article URL rewrites.
import { site } from './site.mjs'
import { access, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../docs/', import.meta.url))
const dist = join(root, '.vitepress/dist')
const base = site.href
const prefix = new URL(base).pathname
const errors = new Set()

async function files(dir, ext) {
  return (await readdir(dir, { recursive: true })).filter(f => f.endsWith(ext))
}
const en = new Set(await files(join(root, 'en'), '.md'))
const zh = new Set(await files(join(root, 'zh'), '.md'))
for (const name of new Set([...en, ...zh])) {
  if (!en.has(name) || !zh.has(name)) errors.add('Missing translation: ' + name)
}

// Check the rendered theme so directory rewrites and locale prefixes are covered.
const entries = ['guide/', 'integrate/', 'develop/', 'architecture/', 'eval/', 'journal/']
const menus = new Map()
const owner = new Map()
function checkNavigation(route, html) {
  if (!/class="VPDoc[ "]/.test(html)) return
  if (!html.includes('class="crumb"') || !html.includes('id="VPSidebarNav"')) {
    errors.add(route + ': document is missing the shared breadcrumb or chapter navigation')
  }
  const locale = route.startsWith('zh/') ? 'zh/' : ''
  const path = route.slice(locale.length)
  const tabs = [...html.matchAll(/<a [^>]*class="[^"]*VPNavBarMenuLink active[^"]*"[^>]*href="([^"]+)"/g)]
  if (tabs.length !== 1) return errors.add(route + ': expected one active section')
  const tab = tabs[0][1]
  const mobile = html.match(/<nav class="chapters"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? ''
  const chapters = [...mobile.matchAll(/<a [^>]*href="([^"]+)"[^>]*>/g)]
  const selected = chapters.filter(m => m[0].includes('aria-current="location"'))
  const desktop = [...html.matchAll(/<a [^>]*class="[^"]*VPNavBarMenuLink[^"]*"[^>]*href="([^"]+)"/g)]
  const expected = entries.map(entry => prefix + locale + entry)
  if (chapters.map(m => m[1]).join() !== expected.join() || desktop.map(m => m[1]).join() !== expected.join()
      || selected.length !== 1 || selected[0][1] !== tab) {
    errors.add(route + ': mobile sections must match the desktop navigation and active section')
  }
  const entry = {
    'app/': 'guide/', 'app/clients': 'guide/', 'app/connection': 'guide/', 'app/config': 'guide/',
    'iphone/': 'guide/', 'iphone/connect': 'guide/', 'iphone/approvals': 'guide/', 'reference/features': 'guide/',
    'operate/storage': 'integrate/', 'operate/server': 'integrate/', 'operate/docker': 'integrate/',
    'operate/backup': 'integrate/', 'operate/access': 'integrate/', 'operate/providers': 'integrate/',
    'operate/cloudflare-tunnel': 'integrate/', 'operate/serve': 'integrate/',
    'integrate/embed': 'develop/', 'integrate/extend': 'develop/', 'integrate/config': 'develop/',
    'integrate/shard-example': 'develop/', 'desktop/timeline': 'develop/', 'desktop/browser-tools': 'develop/',
    'engine/isolation': 'architecture/', 'benchmarks/agent-method': 'eval/',
    'desktop/architecture': 'develop/', 'desktop/renderer': 'develop/',
    'engine/architecture': 'architecture/', 'reference/glossary': 'architecture/',
    'runtime': 'eval/', 'app/experiment': 'eval/', 'benchmarks/': 'eval/',
    'benchmarks/terminal-bench': 'eval/', 'benchmarks/offline': 'eval/', 'benchmarks/method': 'eval/',
    'benchmarks/connections': 'eval/', 'benchmarks/history': 'eval/',
    'journal/library': 'journal/', 'articles/': 'journal/', 'roadmap': 'journal/',
  }[path]
  if (entry && tab !== prefix + locale + entry) errors.add(route + ': incorrect section ' + tab)
  owner.set(prefix + route, tab)
  const sidebar = html.match(/<nav [^>]*id="VPSidebarNav"[^>]*>([\s\S]*?)<\/nav>/)?.[1]
  const items = [...(sidebar ?? '').matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1])
  if (!items.includes(prefix + route) || new Set(items).size !== items.length) {
    errors.add(route + ': missing article or duplicate sidebar entries')
  }
  const menu = menus.get(tab)
  if (menu && menu.join() !== items.join()) errors.add(route + ': sidebar changes within ' + tab)
  menus.set(tab, items)
}

const pages = new Map()
for (const file of await files(dist, '.html')) {
  const html = await readFile(join(dist, file), 'utf8')
  const route = file.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')
  checkNavigation(route, html)
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))
  const links = [...html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)].map(m => m[1])
  // Shared figures have stable public paths, so Vite does not resolve them as imports.
  for (const [, src] of html.matchAll(/<img\s[^>]*?src="([^"]+)"/g)) {
    if (src.startsWith(prefix + 'images/') || src.startsWith('/images/')) links.push(src)
  }
  if (route === '' || route === 'zh/') {
    const mast = html.match(/<nav [^>]*id="main-links"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? ''
    const docs = [...mast.matchAll(/href="([^"#]+)"/g)].map(m => m[1])
    if (docs.length !== 2 || !['guide/', 'eval/'].every(path => docs.includes(prefix + route + path))) {
      errors.add(route + ': expected Docs and Benchmarks links in the main menu')
    }
    const local = html.match(/<section [^>]*id="qwen4"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? ''
    if (!mast.includes('href="#qwen4"') || !local.includes('href="' + prefix + route + 'app/models#qwen4"')) {
      errors.add(route + ': expected the local Qwen4 section and its setup guide')
    }
    const burst = html.match(/<section [^>]*id="concurrency"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? ''
    if (!mast.includes('href="#concurrency"') || !['architecture/#concurrency', 'benchmarks/#burst-10k']
      .every(path => burst.includes('href="' + prefix + route + path + '"'))) {
      errors.add(route + ': expected the concurrency replay, design notes and benchmark report')
    }
    const downloads = html.match(/id="downloads"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? ''
    const actions = [...downloads.matchAll(/<a [^>]*href="([^"]+)"[^>]*>/g)]
      .filter(m => m[0].includes('class="pill ')).map(m => m[1])
    if (actions.length !== 2 || !actions.includes(prefix + route + 'iphone/') || !actions.some(a => a.endsWith('.dmg'))) {
      errors.add(route + ': expected Mac and iOS download buttons')
    }
  }
  const main = html.match(/<main [^>]*>([\s\S]*?)<\/main>/)?.[1] ?? ''
  const bodyLinks = [...main.matchAll(/<a\s[^>]*?href="([^"]+)"/g)].map(m => m[1])
  const headings = [...main.matchAll(/<h2 id="([^"]+)"/g)].map(m => m[1])
  const pager = Object.fromEntries([...html.matchAll(/<a [^>]*class="[^"]*pager-link (prev|next)"[^>]*href="([^"]+)"/g)]
    .map(([, direction, href]) => [direction, href]))
  pages.set(route, { ids, links, bodyLinks, headings, pager })
}
const articles = [...en].filter(name => name !== 'index.md')
if (owner.size !== 2 * articles.length) errors.add('Expected one section for every article in both languages')
for (const [tab, items] of menus) {
  for (const item of items) {
    if (owner.get(item) !== tab) errors.add(tab + ': cross-section sidebar link ' + item)
  }
}
if (!pages.has('') || !pages.has('zh/')) throw Error('Build both home pages first')
// Merged and split topics must expose the same chapter structure in both languages.
for (const route of [
  'app/', 'app/delegate', 'app/config', 'app/panels', 'integrate/', 'integrate/deploy',
  'integrate/shard-example', 'operate/serve', 'operate/providers', 'operate/storage',
  'desktop/renderer', 'desktop/timeline', 'desktop/browser', 'desktop/browser-tools',
  'engine/sharding', 'engine/isolation', 'engine/scheduling', 'benchmarks/method', 'benchmarks/agent-method',
]) {
  const headings = pages.get(route)?.headings
  if (!headings?.length || headings.length !== pages.get('zh/' + route)?.headings.length) {
    errors.add(route + ': missing or mismatched bilingual sections')
  }
}
// All section entries are articles. Check downloads and links between tasks.
const { desktop, ios } = JSON.parse(await readFile(join(root, '.vitepress/engine.json'), 'utf8'))
const installer = `https://github.com/ollupi/ollupi-desktop/releases/download/${desktop}/Ollupi-${desktop.slice(1)}-arm64.dmg`
for (const locale of ['', 'zh/']) {
  for (const path of ['', 'app/']) {
    if (!pages.get(locale + path)?.links.includes(installer)) {
      errors.add(locale + path + ': missing direct Mac download')
    }
  }
  for (const path of ['app/clients', 'iphone/connect', 'iphone/', 'integrate/', 'develop/', 'architecture/', 'benchmarks/terminal-bench', 'journal/']) {
    if (!pages.get(locale)?.links.includes(prefix + locale + path)) errors.add(locale + ': missing home link to ' + path)
  }
  for (const [retired, destination] of Object.entries({
    'app/review': 'app/#install', 'app/desktop': 'app/#install',
    'app/install': 'app/#install', 'intro/overview': 'integrate/#dependencies',
  })) {
    const target = prefix + locale + destination
    const html = await readFile(join(dist, locale, retired + '.html'), 'utf8')
    if (!html.includes(`http-equiv="refresh" content="0;url=${target}"`)) {
      errors.add(locale + retired + ': missing redirect to ' + destination)
    }
  }
  const example = pages.get(locale + 'integrate/shard-example')
  for (const file of ['shard-host.go', 'start-shards.sh']) {
    if (!example?.bodyLinks.includes(prefix + 'examples/' + file)) {
      errors.add(locale + 'integrate/shard-example: missing download for ' + file)
    }
  }
  for (const [path, anchors] of Object.entries({
    'app/': ['install', 'updates'], 'integrate/': ['dependencies'],
    'operate/serve': ['options', 'catalog', 'nas-docker'],
    'desktop/renderer': locale ? ['时间线', '事件归并', 'markdown'] : ['renderer'],
    'desktop/browser': locale ? ['工具调用的路径', 'snapshot-格式'] : ['built-in-browser'],
    'integrate/deploy': locale ? ['最小的多进程部署'] : ['shards-and-provider-configuration'],
    'engine/sharding': locale ? ['多用户隔离', '单用户槽位限额', '每用户资源'] : ['shards-and-leases'],
    'benchmarks/method': locale ? ['每次通过的消耗', '工具披露与缓存'] : ['cost-per-pass', 'tool-disclosure-and-caching'],
  })) {
    for (const anchor of anchors) {
      if (!pages.get(locale + path)?.ids.has(anchor)) errors.add(locale + path + ': missing bookmark #' + anchor)
    }
  }
  // These are the handoffs after installation. Each step should lead to the
  // relevant task directly, even when the next page belongs to another section.
  const handoffs = {
    'guide/': ['integrate/#dependencies', 'app/', 'app/connection#remote', 'iphone/', 'iphone/connect', 'app/clients', 'integrate/', 'develop/', 'architecture/', 'eval/', 'journal/'],
    'develop/': ['integrate/shard-example', 'desktop/browser-tools', 'desktop/timeline', 'integrate/embed', 'integrate/extend', 'integrate/config', 'operate/serve', 'desktop/architecture', 'desktop/renderer', 'engine/execution'],
    'app/': ['app/models', 'app/connection#remote', 'app/workspaces'],
    'eval/': ['benchmarks/terminal-bench', 'benchmarks/offline', 'benchmarks/', 'runtime', 'benchmarks/connections', 'benchmarks/method', 'benchmarks/agent-method', 'app/experiment', 'benchmarks/history'],
    'runtime': ['app/experiment', 'benchmarks/history#shared-window'],
    'benchmarks/': ['runtime#limits', 'benchmarks/connections', 'benchmarks/history#async', 'benchmarks/terminal-bench'],
    'benchmarks/terminal-bench': ['benchmarks/offline'],
    'app/experiment': ['runtime#limits'],
    'app/config': ['app/#updates'],
    'app/capabilities': ['app/delegate#subagents'],
    'app/delegate': ['app/automation', 'app/capabilities'],
    'integrate/deploy': ['integrate/shard-example'],
    'integrate/shard-example': ['integrate/deploy'],
    'desktop/renderer': ['desktop/timeline'],
    'desktop/browser': ['desktop/browser-tools'],
    'engine/sharding': ['engine/isolation#resources', 'engine/scheduling#user-limits'],
    'benchmarks/agent-method': ['benchmarks/terminal-bench', 'benchmarks/offline', 'benchmarks/method'],
    'benchmarks/method': ['benchmarks/agent-method#cost', 'app/experiment'],
    'operate/serve': ['operate/providers#linux', 'operate/docker', 'operate/server', 'operate/storage'],
    'operate/storage': ['operate/backup'],
    'iphone/': ['iphone/connect', 'integrate/', 'app/clients'],
    'iphone/connect': ['app/clients', 'operate/access', 'operate/cloudflare-tunnel'],
    'app/connection': ['operate/access', 'operate/cloudflare-tunnel'],
    'app/clients': ['iphone/approvals', 'iphone/offline'],
    'operate/providers': ['operate/docker', 'operate/server', 'integrate/shard-example', 'operate/storage#catalog'],
    'operate/docker': ['operate/access', 'operate/cloudflare-tunnel'],
    'operate/server': ['operate/access', 'operate/cloudflare-tunnel'],
    'operate/access': ['app/connection#remote', 'iphone/connect'],
    'operate/cloudflare-tunnel': ['app/connection#remote', 'iphone/connect'],
    'integrate/': ['app/connection#remote', 'iphone/connect', 'operate/serve', 'operate/storage', 'operate/providers', 'operate/docker', 'operate/server', 'operate/access', 'operate/cloudflare-tunnel', 'operate/backup'],
    'architecture/': ['develop/', 'engine/architecture', 'engine/execution', 'integrate/embed', 'desktop/architecture'],
    'journal/': ['journal/library', 'journal/submission', 'journal/recovery', 'journal/takeover'],
  }
  for (const [from, destinations] of Object.entries(handoffs)) {
    const links = pages.get(locale + from)?.bodyLinks ?? []
    for (const to of destinations) {
      if (!links.includes(prefix + locale + to)) errors.add(locale + from + ': missing link to ' + to)
    }
  }
  // Parallel installation and network options must never appear as consecutive steps.
  for (const path of ['operate/docker', 'operate/server', 'operate/access', 'operate/cloudflare-tunnel']) {
    const pager = pages.get(locale + path)?.pager
    if (!pager || pager.prev || pager.next) errors.add(locale + path + ': unexpected pager between setup alternatives')
  }
  const nextPages = {
    'app/sessions': 'app/permissions', 'app/permissions': 'app/panels', 'app/panels': 'app/memory',
    'app/memory': null, 'app/browser': 'app/capabilities', 'app/mcp': null,
    'app/delegate': 'app/automation', 'app/radar': null,
    'iphone/': 'iphone/connect', 'iphone/connect': 'app/clients', 'iphone/offline': null,
    'integrate/': 'operate/providers', 'operate/providers': null, 'operate/serve': 'operate/storage',
    'integrate/config': 'integrate/shard-example', 'integrate/shard-example': null,
    'desktop/architecture': 'desktop/main-process', 'desktop/main-process': 'desktop/sidecar',
    'desktop/renderer': 'desktop/timeline', 'desktop/browser': 'desktop/browser-tools',
    'engine/context': 'engine/models', 'engine/tools': 'engine/skills-mcp',
    'engine/security': 'engine/isolation', 'benchmarks/offline': 'benchmarks/agent-method',
    'journal/submission': 'journal/recovery', 'journal/recovery': 'journal/takeover',
  }
  for (const [from, to] of Object.entries(nextPages)) {
    const next = pages.get(locale + from)?.pager.next
    if (next !== (to ? prefix + locale + to : undefined)) errors.add(locale + from + ': unexpected next page ' + next)
    if (to && pages.get(locale + to)?.pager.prev !== prefix + locale + from) errors.add(locale + to + ': incorrect previous page')
  }
  for (const path of entries) {
    const entry = prefix + locale + path
    if (menus.get(entry)?.[0] !== entry) errors.add(entry + ': section must open at its first article')
  }
  const iosLinks = pages.get(locale + 'iphone/')?.links ?? []
  const iosRepo = 'https://github.com/ollupi/ollupi-ios'
  const tag = process.env.VITE_IOS_TAG || ios
  const assets = `${iosRepo}/releases/download/${tag}`
  for (const url of [
    iosRepo, iosRepo + '/releases/latest', `${iosRepo}/archive/refs/tags/${tag}.zip`,
    `${assets}/Ollupi-iOS-${tag.slice(1)}-unsigned.ipa`,
    `${assets}/Ollupi-iOS-${tag.slice(1)}-arm64-simulator.zip`,
    `${assets}/SHA256SUMS`,
  ]) {
    if (!iosLinks.includes(url)) errors.add(locale + 'iphone/: missing ' + url)
  }
}
for (const [route, { links }] of pages) {
  for (const href of links) {
    const url = new URL(href, base + route)
    if (url.origin !== site.origin) continue
    if (!url.href.startsWith(base)) {
      errors.add(route + ': link outside site base ' + href)
      continue
    }
    const dest = decodeURIComponent(url.pathname.slice(prefix.length)).replace(/\.html$/, '')
    if (/\.[a-z0-9]+$/i.test(dest)) {
      if (dest.startsWith('examples/') || dest.startsWith('images/')) {
        await access(join(dist, dest)).catch(() => errors.add(route + ' -> ' + href))
      }
      continue
    }
    const page = pages.get(dest)
    if (!page || (url.hash && !page.ids.has(decodeURIComponent(url.hash.slice(1))))) {
      errors.add(route + ' -> ' + href)
    }
  }
}
if (errors.size) {
  console.error([...errors].join('\n'))
  process.exitCode = 1
} else {
  console.log('Checked ' + pages.size + ' rendered pages and ' + en.size + ' bilingual source pairs')
}
