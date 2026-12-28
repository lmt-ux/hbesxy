import { BufferAttribute, Vector3, type BufferGeometry } from 'three'

// Solve a coarse hemispherical visibility term once per GLB, using the
// unthinned card centres. Pack sky visibility and the unsmoothed card
// normal into one UNORM8x4 attribute shared by both LODs.
// Sun visibility remains dynamic and comes from the shadow map.
const cache = new WeakMap<BufferGeometry, BufferAttribute>()

export function canopyExposure(source: BufferGeometry) {
  const existing = cache.get(source)
  if (existing) return existing
  source.computeBoundingBox()
  const box = source.boundingBox!
  const n = 22
  const p = source.attributes.position
  const centres = new Uint8Array((p.count / 4) * 3)
  const grid = new Uint16Array(n ** 3)
  const weights = new Uint8Array(p.count * 4)
  const origin = new Vector3(),
    edge = new Vector3(),
    face = new Vector3()
  const cell = (x: number, y: number, z: number) => x + n * (z + n * y)
  const toCell = (sum: number, min: number, max: number) =>
    Math.max(0, Math.min(n - 1, Math.floor(((sum * 0.25 - min) * n) / Math.max(max - min, 0.001))))
  for (let i = 0, t = 0; i < p.count; i += 4, t += 3) {
    let x = 0,
      y = 0,
      z = 0
    for (let j = i; j < i + 4; j++) {
      x += p.getX(j)
      y += p.getY(j)
      z += p.getZ(j)
    }
    centres[t] = toCell(x, box.min.x, box.max.x)
    centres[t + 1] = toCell(y, box.min.y, box.max.y)
    centres[t + 2] = toCell(z, box.min.z, box.max.z)
    grid[cell(centres[t], centres[t + 1], centres[t + 2])]++
  }
  const directions = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ]
  for (let i = 0, t = 0; i < p.count; i += 4, t += 3) {
    const x = centres[t],
      y = centres[t + 1],
      z = centres[t + 2]
    let sky = 0
    for (let k = 0; k < directions.length; k++) {
      const dx = directions[k][0],
        dz = directions[k][1]
      let thickness = 0
      for (let j = 1; j <= 9 && y + j < n; j++) {
        const a = x + dx * j,
          b = z + dz * j
        if (a < 0 || b < 0 || a >= n || b >= n) break
        thickness += grid[cell(a, y + j, b)] * (1 - j * 0.055)
      }
      sky += 1 / (1 + 0.18 * thickness)
    }
    origin.fromBufferAttribute(p, i)
    edge.fromBufferAttribute(p, i + 1).sub(origin)
    face
      .fromBufferAttribute(p, i + 3)
      .sub(origin)
      .cross(edge)
      .normalize()
    const base = i * 4
    weights[base] = Math.round((255 * sky) / directions.length)
    weights[base + 1] = Math.round(127.5 * (1 + face.x))
    weights[base + 2] = Math.round(127.5 * (1 + face.y))
    weights[base + 3] = Math.round(127.5 * (1 + face.z))
    for (let j = 1; j < 4; j++) weights.copyWithin(base + j * 4, base, base + 4)
  }
  const attr = new BufferAttribute(weights, 4, true)
  cache.set(source, attr)
  return attr
}
