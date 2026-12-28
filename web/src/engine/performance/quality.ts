// Interactive profiles share the same texture cache and two sun cascades.
// ?preset=ultra remains the separate, full-asset capture path.
export const profiles = {
  performance: { label: '流畅', maxPixels: 1920 * 1080, minDpr: 0, maxDpr: 1, shadow: [1536, 1024], ao: 0, detail: 0 },
  balanced: { label: '均衡', maxPixels: 2400 * 1500, minDpr: 0, maxDpr: 1.5, shadow: [2048, 2048], ao: 8, detail: 0.68 },
  high: { label: '高画质', maxPixels: 2880 * 1800, minDpr: 1.2, maxDpr: 1.75, shadow: [3072, 2048], ao: 12, detail: 0.8 },
  ultra: { label: '极致', maxPixels: 3840 * 2160, minDpr: 1.5, maxDpr: 2, shadow: [4096, 3072], ao: 16, detail: 1 },
} as const

export type RenderTier = keyof typeof profiles
export const tiers = Object.keys(profiles) as RenderTier[]
export const captureUltra = import.meta.env?.VITE_ENABLE_RAW_ULTRA === 'true' && typeof location !== 'undefined' && new URLSearchParams(location.search).get('preset') === 'ultra'

export function densityFor(tier: RenderTier, width: number, height: number, display: number) {
  if (captureUltra && tier === 'ultra') {
    return Math.max(1, Math.min(2, Math.max(1.5, display), Math.sqrt(5184000 / Math.max(1, width * height))))
  }
  const p = profiles[tier]
  return Math.min(Math.max(display, p.minDpr), p.maxDpr, Math.sqrt(p.maxPixels / Math.max(1, width * height)))
}

const key = 'campus.renderTier.v1'
export function initialTier(): RenderTier {
  if (captureUltra) return 'ultra'
  // A shared lake link may opt into the laptop profile for this visit only.
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('preset') === 'performance')
    return 'performance'
  try {
    const tier = localStorage.getItem(key) as RenderTier
    if (tiers.includes(tier)) return tier
  } catch { /* Storage may be disabled. */ }
  return 'balanced'
}

export function saveTier(tier: RenderTier) {
  try { localStorage.setItem(key, tier) } catch { /* Session only. */ }
}
