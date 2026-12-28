import { terrainService } from '../../service/terrainService'

// Trace a coarse sample of the same terrain as the 3D view. Cache one SVG path
// for the atlas. The roaming radar never requests this geometry.
let path: string | undefined
export function contours() {
  if (path !== undefined) return path
  const segments: string[] = []
  const step = 12
  const row = (z: number) => Array.from({ length: 160 }, (_, i) => terrainService.getHeight(i * step - 660, z))
  let top = row(-660)
  for (let z = -660; z < 720; z += step) {
    const bottom = row(z + step)
    for (let i = 0; i < top.length - 1; i++) {
      const x = i * step - 660
      const h = [top[i], top[i+1], bottom[i+1], bottom[i]]
      const high = Math.max(...h)
      for (let level = Math.floor(Math.min(...h) / 6) * 6 + 3; level < high; level += 6) {
        let start = true
        for (let j = 0; j < 4; j++) {
          const a = h[j], b = h[(j + 1) % 4]
          if ((a > level) === (b > level)) continue
          const f = step * (level - a) / (b - a)
          const u = x + [f, step, step - f, 0][j]
          const v = z + [0, f, step, step - f][j]
          segments.push((start ? 'M' : 'L') + u.toFixed(1) + ' ' + v.toFixed(1))
          start = !start
        }
      }
    }
    top = bottom
  }
  path = segments.join('')
  return path
}
