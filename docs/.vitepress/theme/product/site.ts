import { useData, withBase } from 'vitepress'
import { desktop } from '../../engine.json'

export const github = 'https://github.com/0xfakeSpike/ollupi'
export const desktopRepo = 'https://github.com/ollupi/ollupi-desktop'
// Desktop publishes versioned DMGs. Keep every download on the reviewed release.
export const releases = desktopRepo + '/releases'
export const download = `${releases}/download/${desktop}/Ollupi-${desktop.slice(1)}-arm64.dmg`

export function useProduct() {
  const { lang } = useData()
  const t = (cn: string, en: string) => lang.value.startsWith('zh') ? cn : en
  const doc = (path: string) => withBase(t('/zh/', '/') + path)
  return { t, doc }
}
