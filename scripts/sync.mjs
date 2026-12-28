// The Desktop app owns the brand marks. Engine illustrations are versioned here.
import { cp, mkdir, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { root, sources } from './sources.mjs'
import { checkDrift } from './drift.mjs'

const engine = path.join(sources, 'ollupi')
const desktop = path.join(sources, 'ollupi-desktop')

const brand = path.join(desktop, 'assets/brand')
const logo = path.join(root, 'docs/public/logo')
const names = (await readdir(brand)).filter(name => name.endsWith('.svg'))
await rm(logo, { recursive: true, force: true })
await mkdir(logo, { recursive: true })
await Promise.all(names.map(name => cp(path.join(brand, name), path.join(logo, name))))

await checkDrift(root, engine, desktop)
