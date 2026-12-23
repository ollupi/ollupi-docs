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
const menus = new Map()
const owner = new Map()
function checkNavigation(route, html) {
  const article = /class="VPDoc[ "]/.test(html)
  if (!article && !/^(zh\/)?(runtime|app\/)$/.test(route)) return
  const tabs = [...html.matchAll(/<a [^>]*class="[^"]*VPNavBarMenuLink active[^"]*"[^>]*href="([^"]+)"/g)]
  if (tabs.length !== 1) return errors.add(route + ': expected one active section')
  const tab = tabs[0][1]
  const locale = route.startsWith('zh/') ? 'zh/' : ''
  const path = route.slice(locale.length)
  const entry = {
    'app/': 'app/', 'iphone/': 'iphone/', 'app/clients': 'iphone/',
    'integrate/': 'integrate/', 'operate/server': 'integrate/', 'operate/docker': 'integrate/',
    'runtime': 'architecture/', 'integrate/embed': 'architecture/', 'architecture/': 'architecture/',
    'desktop/architecture': 'architecture/', 'journal/': 'journal/', 'journal/library': 'journal/',
    'app/connection': 'app/', 'app/config': 'app/', 'reference/features': 'app/',
    'iphone/connect': 'iphone/', 'iphone/approvals': 'iphone/', 'engine/architecture': 'architecture/',
    'operate/backup': 'integrate/', 'operate/access': 'integrate/', 'operate/providers': 'integrate/',
  }[path]
  if (entry && tab !== prefix + locale + entry) errors.add(route + ': incorrect section ' + tab)
  if (!article) return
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
  if (route === '' || route === 'zh/') {
    const downloads = html.match(/id="downloads"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? ''
    const actions = [...downloads.matchAll(/<a [^>]*href="([^"]+)"[^>]*>/g)]
      .filter(m => m[0].includes('class="pill ')).map(m => m[1])
    if (actions.length !== 2 || !actions.includes(prefix + route + 'iphone/') || !actions.some(a => a.endsWith('.dmg'))) {
      errors.add(route + ': expected Mac and iOS download buttons')
    }
  }
  pages.set(route, { ids, links })
}
const articles = [...en].filter(name => !['index.md', 'runtime.md', 'app/index.md'].includes(name))
if (owner.size !== 2 * articles.length) errors.add('Expected one section for every article in both languages')
for (const [tab, items] of menus) {
  for (const item of items) {
    if (owner.get(item) !== tab) errors.add(tab + ': cross-section sidebar link ' + item)
  }
}
if (!pages.has('') || !pages.has('zh/')) throw Error('Build both home pages first')
// The guide hub replaces the article sidebar. Check both entry points and
// ensure every topic remains reachable when the sidebar groups change.
const { desktop } = JSON.parse(await readFile(join(root, '.vitepress/engine.json'), 'utf8'))
const installer = `https://github.com/ollupi/ollupi-desktop/releases/download/${desktop}/Ollupi-${desktop.slice(1)}-arm64.dmg`
for (const locale of ['', 'zh/']) {
  for (const path of ['', 'app/', 'app/install']) {
    if (!pages.get(locale + path)?.links.includes(installer)) {
      errors.add(locale + path + ': missing direct Mac download')
    }
  }
  for (const path of ['app/clients', 'iphone/connect', 'iphone/', 'integrate/', 'architecture/', 'journal/']) {
    if (!pages.get(locale)?.links.includes(prefix + locale + path)) errors.add(locale + ': missing home link to ' + path)
  }
  for (const retired of ['app/review', 'app/desktop']) {
    const target = prefix + locale + 'app/install'
    const html = await readFile(join(dist, locale, retired + '.html'), 'utf8')
    if (!html.includes(`http-equiv="refresh" content="0;url=${target}"`)) {
      errors.add(locale + retired + ': missing install redirect')
    }
  }
  // These are the handoffs after installation. Each step should lead to the
  // relevant task directly, even when the next page belongs to another section.
  const handoffs = {
    'app/install': ['app/connection#remote', 'app/models'],
    'iphone/': ['iphone/connect'],
    'iphone/connect': ['app/clients', 'operate/access'],
    'app/clients': ['iphone/approvals', 'iphone/offline'],
    'integrate/': ['operate/providers', 'operate/docker', 'operate/server', 'operate/access', 'operate/backup'],
    'architecture/': ['engine/architecture', 'engine/execution', 'integrate/embed', 'desktop/architecture'],
    'journal/': ['journal/library', 'journal/submission', 'journal/recovery', 'journal/takeover'],
  }
  for (const [from, destinations] of Object.entries(handoffs)) {
    const links = pages.get(locale + from)?.links ?? []
    for (const to of destinations) {
      if (!links.includes(prefix + locale + to)) errors.add(locale + from + ': missing link to ' + to)
    }
  }
  const route = locale + 'app/'
  const hub = prefix + route
  if (!pages.get(locale)?.links.includes(hub)) errors.add(locale + ': missing link to guides')
  const links = new Set(pages.get(route)?.links)
  const topics = menus.get(hub)
  if (!topics) errors.add(route + ': missing guide section')
  const iosLinks = pages.get(locale + 'iphone/')?.links ?? []
  const iosRepo = 'https://github.com/ollupi/ollupi-ios'
  if (!iosLinks.includes(iosRepo) || !iosLinks.some(h => h.startsWith(iosRepo + '/archive/refs/tags/'))) {
    errors.add(locale + ': missing iOS source or repository')
  }
  for (const item of topics ?? []) {
    if (!links.has(item)) errors.add(route + ': missing guide link ' + item)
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
      if (dest.startsWith('examples/')) {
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
