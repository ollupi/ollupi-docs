import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
const local = join(root, '.sources')
export const sources = resolve(root, process.env.OLLUPI_SOURCES ?? (
  existsSync(join(local, 'ollupi')) && existsSync(join(local, 'ollupi-desktop')) ? local : '..'
))
