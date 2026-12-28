import type { Kit } from '../../../engine/components/SiteKit'
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
} from 'three'

const mortar = '#2c2824'
const capTone = '#8f8a7c'
const capH = 0.13
const tones = [
  '#6d6558',
  '#7d7364',
  '#5c564c',
  '#8a7d6a',
  '#746a5a',
  '#94866f',
  '#655e52',
  '#867866',
  '#6f6658',
  '#9a8b74',
  '#585248',
  '#807260',
  '#6a6154',
  '#8d7e68',
]

function rnd(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

export interface RubbleWall {
  x1: number
  z1: number
  x2: number
  z2: number
  base: number
  top: number
  thick?: number
  face?: 1 | -1 | 0
  cap?: boolean
}

// Packed irregular fieldstone. Each stone is a non-uniform rounded lump, not a brick.
export function addRubbleWall(kit: Kit, spec: RubbleWall, seed = 1) {
  const { x1, z1, x2, z2, base, top, thick = 0.52, face = 1, cap = true } = spec
  const dx = x2 - x1,
    dz = z2 - z1,
    len = Math.hypot(dx, dz)
  if (len < 0.12) return
  const ux = dx / len,
    uz = dz / len
  const nx = uz,
    nz = -ux
  const yaw = Math.atan2(dx, dz)
  const mx = (x1 + x2) / 2,
    mz = (z1 + z2) / 2
  const masonryTop = cap ? top - capH : top
  const h = masonryTop - base
  kit.boxes.push([mx, base + h / 2, mz, thick * 0.72, h, len + 0.02, mortar, yaw])
  const faces = face === 0 ? [1, -1] : [face]
  let courseY = base + 0.02,
    row = 0
  while (courseY < masonryTop - 0.03) {
    const rowH = Math.min(0.15 + rnd(seed + row * 53) * 0.11, masonryTop - courseY)
    let s = row % 2 ? -0.07 : 0.01,
      col = 0
    while (s < len) {
      const sd = seed + row * 37 + col * 13
      const cl = 0.18 + rnd(sd) * 0.24
      const a = Math.max(0, s + 0.004),
        b = Math.min(len, s + cl - 0.004)
      if (b - a > 0.06) {
        const mid = (a + b) / 2
        const hh = Math.min(rowH - 0.008, 0.1 + rnd(sd + 3) * 0.12)
        const yy = courseY + hh / 2 + rnd(sd + 5) * Math.max(0, rowH - hh)
        const tone = tones[Math.floor(rnd(sd + 11) * tones.length)]
        for (const f of faces) {
          const out = 0.09 + rnd(sd + 7) * 0.08
          const off = thick / 2 + out * 0.42
          const tilt = (rnd(sd + 13) - 0.5) * 0.55
          const roll = (rnd(sd + 29) - 0.5) * 0.7
          const px = x1 + ux * mid + nx * off * f,
            pz = z1 + uz * mid + nz * off * f
          const sw = out + 0.07 + rnd(sd + 19) * 0.06
          const sh = hh * (1.05 + rnd(sd + 21) * 0.32)
          const sdpt = (b - a) * (1.05 + rnd(sd + 23) * 0.3)
          kit.stones.push([px, yy, pz, sw, sh, sdpt, tone, yaw + tilt, (rnd(sd + 31) - 0.5) * 0.35, roll])
        }
      }
      s += cl * 0.58
      col++
    }
    courseY += rowH * 0.78
    row++
  }
  if (cap) kit.boxes.push([mx, top - capH / 2, mz, thick + 0.16, capH, len + 0.03, capTone, yaw])
}

// Continuous coping that follows the photographed wall arc, with a slightly uneven top.
export function wallCapGeometry(
  x0: number,
  x1: number,
  zAt: (x: number) => number,
  top: number,
  thick = 0.7,
) {
  const step = 0.85
  const pos: number[] = [],
    col: number[] = [],
    idx: number[] = []
  const tone = new Color(capTone)
  const xs: number[] = []
  for (let x = x0; x < x1 - 0.05; x += step) xs.push(x)
  xs.push(x1)
  const push = (x: number, y: number, z: number) => {
    pos.push(x, y, z)
    col.push(tone.r, tone.g, tone.b)
    return pos.length / 3 - 1
  }
  const rings: number[][] = []
  for (const x of xs) {
    const z = zAt(x)
    const wobble = Math.sin(x * 0.37) * 0.012
    const y0 = top - capH + wobble,
      y1 = top + wobble
    rings.push([
      push(x, y0, z - thick / 2),
      push(x, y0, z + thick / 2),
      push(x, y1, z + thick / 2),
      push(x, y1, z - thick / 2),
    ])
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i],
      b = rings[i + 1]
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4
      idx.push(a[k], b[k], a[n], a[n], b[k], b[n])
    }
  }
  const geom = new BufferGeometry()
  geom.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geom.setAttribute('color', new Float32BufferAttribute(col, 3))
  geom.setIndex(idx)
  geom.computeVertexNormals()
  return geom
}

// Continuous smooth coping following an arbitrary 2D polyline (curved corners + straight walls),
// with slightly chamfered top shoulders so it never looks like a sharp-edged block.
export function polylineCapGeometry(
  points: [number, number][],
  top: number,
  thick = 0.74,
  height = 0.18,
) {
  const pos: number[] = [],
    col: number[] = [],
    idx: number[] = []
  const tone = new Color(capTone)
  const edgeTone = new Color('#7e796c')
  const push = (x: number, y: number, z: number, c: Color) => {
    pos.push(x, y, z)
    col.push(c.r, c.g, c.b)
    return pos.length / 3 - 1
  }
  const rings: number[][] = []
  const half = thick / 2
  const cham = 0.045
  let dist = 0
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i]
    if (i > 0) dist += Math.hypot(x - points[i - 1][0], z - points[i - 1][1])
    const prev = points[Math.max(0, i - 1)]
    const next = points[Math.min(points.length - 1, i + 1)]
    const dx = next[0] - prev[0],
      dz = next[1] - prev[1]
    const len = Math.hypot(dx, dz) || 1
    const nx = dz / len,
      nz = -dx / len
    const wobble = Math.sin(dist * 0.42) * 0.01
    const y0 = top - height + wobble
    const y1 = top - cham + wobble
    const y2 = top + wobble
    rings.push([
      push(x - nx * half, y0, z - nz * half, edgeTone),
      push(x + nx * half, y0, z + nz * half, edgeTone),
      push(x + nx * half, y1, z + nz * half, tone),
      push(x + nx * (half - cham), y2, z + nz * (half - cham), tone),
      push(x - nx * (half - cham), y2, z - nz * (half - cham), tone),
      push(x - nx * half, y1, z - nz * half, tone),
    ])
  }
  const kCount = 6
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i],
      b = rings[i + 1]
    for (let k = 0; k < kCount; k++) {
      const n = (k + 1) % kCount
      idx.push(a[k], b[k], a[n], a[n], b[k], b[n])
    }
  }
  // End caps so the south stone pier terminates cleanly.
  if (rings.length >= 2) {
    const first = rings[0],
      last = rings[rings.length - 1]
    for (let k = 1; k < kCount - 1; k++) {
      idx.push(first[0], first[k + 1], first[k])
      idx.push(last[0], last[k], last[k + 1])
    }
  }
  const geom = new BufferGeometry()
  geom.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geom.setAttribute('color', new Float32BufferAttribute(col, 3))
  geom.setIndex(idx)
  geom.computeVertexNormals()
  return geom
}
