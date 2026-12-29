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

// The adaptive controller still sheds secondary effects below this floor. Only
// the main camera is protected: don't stretch a tiny buffer over a laptop panel.
export function clarityFloor(tier: RenderTier, baseShortSide: number) {
  const legacy = (tier === 'performance' || tier === 'balanced') && baseShortSide >= 1152 ? .625 : .7
  if (tier === 'performance') return legacy
  const lines = tier === 'balanced' ? 900 : tier === 'high' ? 1080 : 1200
  return Math.max(legacy, Math.min(1, lines / Math.max(baseShortSide, 1)))
}

// Atlas sizes for the live planar reflection, independent of the main drawing
// buffer. Keep the full-size photo preset unchanged. No supersampling the scene.
export function mirrorWidth(tier: RenderTier, pressure: boolean, capture: boolean) {
  if (capture) return 1280
  if (pressure) return tier === 'performance' || tier === 'balanced' ? 640 : 768
  return tier === 'ultra' ? 1280 : tier === 'high' ? 1024 : 768
}

export function aoSamplesFor(tier: RenderTier, pressure: boolean, capture: boolean) {
  return capture ? 24 : pressure ? Math.min(profiles[tier].ao, 6) : profiles[tier].ao
}

const key = 'campus.renderTier.v1'
export function initialTier(): RenderTier {
  if (captureUltra) return 'ultra'
  // Shared interactive links do not change the visitor's saved preference.
  if (typeof location !== 'undefined') {
    const visit = new URLSearchParams(location.search).get('preset')
    if (visit === 'performance' || visit === 'balanced' || visit === 'high') return visit
  }
  try {
    const tier = localStorage.getItem(key) as RenderTier
    if (tiers.includes(tier)) return tier
  } catch { /* Storage may be disabled. */ }
  return 'balanced'
}

export function saveTier(tier: RenderTier) {
  try { localStorage.setItem(key, tier) } catch { /* Session only. */ }
}
