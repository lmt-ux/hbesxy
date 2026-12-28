import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { arcadeLane, arcadeY, shoreGrade } from '../../../config/axisLevels'
import type { Kit } from '../../../engine/components/SiteKit'
import type { Streetscape } from '../../../engine/components/Streetscape'

const { crest, toe, y: laneY } = arcadeLane
const left = 366, right = 444
const metal = '#34393c', stone = '#979997'
const mix = (x: number) => Math.sin(x * 37.414 + 2.3) * 0.5 + 0.5

// Rounded clipped boxwood with a deeper downhill face. The crown rises
// gently towards the path and the lower rim follows the grass at each vertex.
function boxwood(beds: number[][]) {
  const pos: number[] = [], rgb: number[] = [], index: number[] = []
  const leaf = new Color()
  let seed = 5217
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function vertex(x: number, y: number, z: number, light: number) {
    pos.push(x, y, z)
    rgb.push(leaf.r * light, leaf.g * light, leaf.b * light)
  }
  for (const [a, b, depth] of beds) {
    const spans = Math.ceil((b - a) / 0.11), radius = depth / 2, centre = crest - radius - 0.2
    const profile = [[-0.88, 0], [-0.97, 0.31], [-1, 0.7], [-0.94, 0.9], [-0.75, 0.99], [-0.5, 1],
      [-0.25, 1], [0, 1], [0.25, 1], [0.5, 1], [0.75, 0.99], [0.93, 0.91], [1, 0.7], [0.97, 0.31], [0.88, 0]]
    const n = profile.length
    for (let i = 0; i <= spans; i++) {
      const x = a + i * (b - a) / spans
      const t = Math.min(1, Math.min(x - a, b - x) / radius)
      const w = radius * Math.sqrt(t * (2 - t))
      for (const [j, [u, v]] of profile.entries()) {
        const z = centre + w * u + (rand() - 0.5) * 0.035
        const ground = shoreGrade(x, z) - 0.07
        const top = arcadeY + 0.34 + 0.24 * (z - crest) + Math.cos(2 * x) * 0.022
        const y = ground + (top - ground) * v + rand() * 0.037
        const p = pos.length / 3
        leaf.set(v < 0.8 ? '#758636' : '#98ad46')
        vertex(x, y, z, 0.55 + v * 0.29 + rand() * 0.45)
        if (i && j) index.push(p - n - 1, p - n, p, p - n - 1, p, p - 1)
      }
    }
    for (let i = 0; i < spans * 64; i++) {
      const x = a + (b - a) * rand(), t = Math.min(1, Math.min(x - a, b - x) / radius)
      const flank = rand() < 0.34
      const u = flank ? (rand() > 0.5 ? 1 : -1) : Math.sin((rand() - 0.5) * Math.PI)
      const z = centre + u * (radius * Math.sqrt(t * (2 - t)) + (flank ? rand() * 0.05 : 0))
      const crown = arcadeY + 0.37 + 0.24 * (z - crest) + Math.cos(2 * x) * 0.022
        - 0.14 * Math.abs(u) ** 9 + rand() * 0.047
      const y = flank ? crown - (crown - shoreGrade(x, z)) * rand() * 0.93 : crown
      const angle = rand() * 6.28, dx = Math.sin(angle) * 0.055, dz = Math.cos(angle) * 0.055
      const p = pos.length / 3
      leaf.set(rand() < 0.42 ? '#b6c96b' : '#94a54d')
      vertex(x - dx, y - 0.032, z - dz, 0.64)
      vertex(x - dz * 0.63, y, z + dx * 0.63, 0.88)
      vertex(x + dx, y + 0.024, z + dz, 1.32)
      vertex(x + dz * 0.63, y - 0.007, z - dx * 0.63, 1)
      index.push(p, p + 1, p + 2, p, p + 2, p + 3)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  // Bias leaf normals toward the open sky to approximate light through foliage.
  const normal = g.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    const x = normal.getX(i), y = normal.getY(i) + 0.82, z = normal.getZ(i)
    const length = Math.hypot(x, y, z)
    normal.setXYZ(i, x / length, y / length, z / length)
  }
  return g
}

// The pruned trees leave the cars and windows visible from the upper path.
function avenueTree(detail: Streetscape, x: number, z: number) {
  const y = shoreGrade(x, z)
  const bark = '#564a3f'
  detail.stem([x, y - 0.13, z], [x + 0.04, y + 1.18, z], 0.139, 0.105, '#ecebdd', 11)
  detail.stem([x + 0.04, y + 1.17, z], [x, y + 1.64, z], 0.108, 0.092, bark, 10)
  for (let j = 0; j < 5; j++) {
    const a = x + j * 2.4
    const u = x + Math.cos(a) * 0.59, v = z + Math.sin(a) * 0.59
    const h = y + 2.16 + 0.34 * mix(a)
    detail.stem([x, y + 1.36 + j * 0.047, z], [u, h, v], 0.078, 0.048, bark)
    for (const sign of [-1, 1]) {
      const b = a + sign * 0.5, r = 0.43 + 0.47 * mix(b * 2)
      const sx = u + Math.cos(b) * r, sz = v + Math.sin(b) * r
      const sy = h + 0.65 + mix(u + sign)
      detail.stem([u, h, v], [sx, sy, sz], 0.051, 0.023, bark)
      for (let m = -1; m <= 1; m++) {
        const yaw = b + m * 1.1, len = 0.32 + mix(yaw) * 0.4
        const tx = sx + Math.cos(yaw) * len, ty = sy + 0.51 + 0.48 * mix(sx + m), tz = sz + Math.sin(yaw) * len
        detail.stem([sx, sy, sz], [tx, ty, tz], 0.024, 0.012, bark, 5)
        for (const fork of [-1, 1]) {
          const theta = yaw + fork * (0.42 + 0.47 * mix(tx))
          detail.stem([tx, ty, tz], [tx + Math.cos(theta) * 0.3, ty + 0.22 + mix(tz) * 0.26,
            tz + Math.sin(theta) * 0.3], 0.012, 0.003, '#685b4d', 4)
        }
      }
    }
  }
}

function sortingBin(k: Kit, x: number) {
  const z = crest + 0.41, y = arcadeY + 0.008
  k.slab([x, z, 1.16, 0.51], '#d9b23d', y + 0.012, 0.012)
  k.boxes.push([x, y + 0.54, z, 1.09, 1.07, 0.46, '#82898b'])
  for (const side of [-1, 1]) {
    const u = x + side * 0.264
    k.boxes.push([u, y + 0.446, z + 0.24, 0.494, 0.79, 0.028, '#bdc3c4'])
    k.boxes.push([u, y + 0.936, z + 0.233, 0.46, 0.154, 0.021, '#252a2b'])
    k.boxes.push([x + side * 0.073, y + 0.7, z + 0.26, 0.024, 0.108, 0.02, metal])
    k.boxes.push([x + side * 0.49, y + 1.124, z, 0.034, 0.15, 0.39, '#515a5b'])
  }
  k.boxes.push([x, y + 1.2, z, 1.13, 0.04, 0.49, '#b8bebe'])
  k.cylinders.push([x, y + 1.228, z, 0.21, 0.036, 0.21, metal])
}

export function buildPlazaVerge(k: Kit, detail: Streetscape, upper: { x: number; half: number }) {
  const west = upper.x - upper.half - 0.29, east = upper.x + upper.half + 0.29
  // Continuous triple slot along the crest, with access covers and a flush grate at the stair.
  k.slab([(left + right) / 2, crest + 0.195, right - left, 0.39], stone, arcadeY + 0.008, 0.05)
  for (const dz of [0.036, 0.066, 0.096])
    k.slab([(left + right) / 2, crest + dz, right - left, 0.013], metal, arcadeY + 0.012, 0.012)
  for (let u = left; u < right; u += 1.04)
    k.slab([u, crest + 0.249, 0.009, 0.28], '#686864', arcadeY + 0.011, 0.018)
  for (const x of [371, 379.5, 388.2, 395.1, 406.1, 415.3, 425, 434]) {
    k.slab([x, crest + 0.177, 0.41, 0.18], metal, arcadeY + 0.013, 0.012)
    k.slab([x, crest + 0.177, 0.39, 0.16], '#aaaead', arcadeY + 0.016, 0.014)
    for (const d of [-0.16, 0.16]) k.disk(x + d, crest + 0.18, 0.009, arcadeY + 0.018, metal)
  }
  for (const x of [372.4, 381.52, 393.8, 405.6, 416.1, 428.8, 439.5]) {
    const z = crest - 0.85
    detail.lamp(x, shoreGrade(x, z), z, 3.47)
  }
  for (const x of [376.8, 385.9, 420.8]) {
    const z = crest - 0.81, h = shoreGrade(x, z)
    detail.stem([x, h - 0.1, z], [x, h + 0.27, z], 0.114, 0.088, '#354844', 12)
    k.cylinders.push([x, h + 0.28, z, 0.173, 0.026, 0.173, '#a4baac'])
    detail.stem([x - 0.13, h + 0.097, z], [x, h + 0.097, z], 0.031, 0.031, '#c1bd9c')
  }
  for (const x of [371.5, 380.23, 412.45, 430.5]) avenueTree(detail, x, -21.72 + mix(x) * 0.39)
  for (const x of [373.8, 382.6, 392.5, 406.8, 416.7, 426.2]) {
    k.slab([x, toe - 0.3, 0.59, 0.37], '#424644', laneY + 0.008, 0.026)
    for (let j = -4; j <= 4; j++)
      k.slab([x + j * 0.065, toe - 0.3, 0.026, 0.37], '#929594', laneY + 0.012, 0.012)
  }
  sortingBin(k, west - 0.52)

  // Low granite seats and whitewashed trees on the open plaza beyond the last bay.
  for (const x of [404.35, 414.65, 424.95]) {
    const z = -12.72
    k.slab([x, z, 2.54, 2.19], '#534c3c', arcadeY + 0.04, 0.05)
    avenueTree(detail, x, z)
    for (const s of [-1, 1]) {
      k.slab([x + s * 1.23, z, 0.16, 2.3], '#a8aaa6', arcadeY + 0.13, 0.16)
      k.slab([x, z + s * 1.08, 2.62, 0.48], '#a8aaa6', arcadeY + 0.36, 0.37)
      k.slab([x, z + s * 1.08, 2.7, 0.54], '#d2d0c9', arcadeY + 0.42, 0.067)
    }
  }

  // Pale decorative rocks and pockets of planting follow the toes of the folded brickwork.
  for (let i = 0; i < 4; i++) {
    const x = 372.06 + i * 7.5
    for (let j = -6; j <= 6; j++) {
      const u = x + 0.284 * j, z = -15.77 + 0.024 * j * j + 0.051 * mix(u)
      const r = 0.28 + 0.17 * mix(u + 4)
      k.stones.push([u, arcadeY + r * 0.28, z, r, 0.72 * r, 0.91 * r,
        j % 2 ? '#d9d8cd' : '#bfc1b8', u])
      k.foliage.push([u, arcadeY + 0.16, z + 0.25, 0.39, 0.36 + 0.13 * mix(z), 0.44,
        j % 3 ? '#5d713c' : '#768448', u * 2])
    }
  }
  return boxwood([[386.2, west, 1.64], [east, 414.65, 1.23]])
}
