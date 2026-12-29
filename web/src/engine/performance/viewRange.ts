// World metres for the far clip and percent of each object's existing LOD range.
export const rangeOptions = {
  walkFar: { label: '渲染距离', min: 300, max: 2200, step: 50, unit: ' 米', initial: 2200 },
  walkDetail: { label: '细节距离', min: 50, max: 200, step: 10, unit: '%', initial: 100 },
} as const
export type RangeKey = keyof typeof rangeOptions
export const rangeKeys = Object.keys(rangeOptions) as RangeKey[]

export function clampRange(key: RangeKey, value: number) {
  const { min, max, step, initial } = rangeOptions[key]
  return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value / step) * step)) : initial
}

export function viewSettings(reset = false) {
  const values = { walkFar: rangeOptions.walkFar.initial as number, walkDetail: rangeOptions.walkDetail.initial as number, dynamicResolution: true }
  try {
    for (const key of [...rangeKeys, 'dynamicResolution'] as const) {
      const storageKey = 'campus.graphics.' + key
      if (reset) localStorage.removeItem(storageKey)
      else {
        const raw = localStorage.getItem(storageKey)
        if (key === 'dynamicResolution') values[key] = raw !== 'false'
        else if (raw) values[key] = clampRange(key, Number(raw))
      }
    }
  } catch { /* In-memory controls also work without browser storage. */ }
  return values
}

export function rememberSetting(key: RangeKey | 'dynamicResolution', value: number | boolean) {
  try { localStorage.setItem('campus.graphics.' + key, String(value)) } catch { /* Session only. */ }
}
