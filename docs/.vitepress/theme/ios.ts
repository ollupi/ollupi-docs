import { ios } from '../engine.json'

// Pages supplies the latest complete release. Local builds also work offline.
export const tag = import.meta.env.VITE_IOS_TAG || ios
export const repo = 'https://github.com/ollupi/ollupi-ios'
const base = `${repo}/releases/download/${tag}`
const app = `${base}/Ollupi-iOS-${tag.slice(1)}`
export const ipa = app + '-unsigned.ipa'
export const simulator = app + '-arm64-simulator.zip'
export const checksums = base + '/SHA256SUMS'
export const source = `${repo}/archive/refs/tags/${tag}.zip`
