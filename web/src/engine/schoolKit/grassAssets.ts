import * as T from 'three'

// True tapered ribbons. Local height is one so the same rooted geometry
// works on clipped lawns, unmown tufts and tall stands of iris.
const cache = new Map<number, T.BufferGeometry>()
export function grassBlades(count: number) {
  const cached = cache.get(count)
  if (cached) return cached
  const p: number[] = [],
    n: number[] = [],
    c: number[] = [],
    indices: number[] = []
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i,
      dx = Math.cos(a),
      dz = Math.sin(a)
    const h = 0.62 + 0.38 * Math.abs(Math.sin(i * 3.65 + 0.4))
    const r = count === 1 ? 0 : 0.35 * Math.sqrt(i / count)
    const bend = count === 1 ? 0.23 : 0.14 + 0.31 * Math.abs(Math.cos(a * 4))
    const k = p.length / 3
    for (const t of [0, 0.43, 0.8, 1]) {
      const w = (1 - t * t) * 0.048,
        u = r + bend * (t * 0.3 + t * t * 0.7)
      for (const s of t === 1 ? [0] : [-1, 1]) {
        p.push(dx * u + s * w * dz, h * t, dz * u - s * w * dx)
        n.push(dx * 0.29, 0.94, dz * 0.29)
        const f = 0.42 + 0.84 * t
        c.push(f * (0.8 + 0.28 * t), f, f * 0.85)
      }
    }
    indices.push(
      k,
      k + 1,
      k + 2,
      k + 1,
      k + 3,
      k + 2,
      k + 2,
      k + 3,
      k + 4,
      k + 4,
      k + 3,
      k + 5,
      k + 4,
      k + 5,
      k + 6,
    )
  }
  const g = new T.BufferGeometry()
  for (const [key, values] of [
    ['position', p],
    ['normal', n],
    ['color', c],
  ] as const)
    g.setAttribute(key, new T.Float32BufferAttribute(values, 3))
  g.setIndex(indices)
  cache.set(count, g)
  return g
}
