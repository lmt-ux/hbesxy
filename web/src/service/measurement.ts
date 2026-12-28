import type { XYZ } from '../config/planScale'

export function measureSpan(a: XYZ, b: XYZ) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    rise = b[1] - a[1]
  const horizontal = Math.hypot(dx, dz)
  return {
    horizontal,
    rise,
    length: Math.hypot(horizontal, rise),
    grade: horizontal < 0.01 ? null : (rise / horizontal) * 100,
  }
}
export function roundedPoint([x, y, z]: XYZ): XYZ {
  return [x, y, z].map((n) => Math.round(n * 100) / 100) as XYZ
}
