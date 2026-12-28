import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'
import { forecourtEdgeWall, bermHeight, zhijingEastRoad as road } from '../../../config/zhijingOuter'
import { library } from '../../../config/axisLevels'
import { SummerGroundCover, type GroundPatch } from '../../../engine/schoolKit/GroundCover'

const width = road.bermEastX - road.bermWestX
const bank = {
  x: road.bermWestX + width / 2,
  w: width - 0.09,
  scale: 0.074,
  heightAt: bermHeight,
  offset: -0.009,
}
const patches: GroundPatch[] = [
  {
    ...bank,
    z: -32.81,
    d: 4.3,
    tufts: 3450,
    seed: 3149,
    inside: (x, z) => Math.abs(z + 34.22) > 0.642 || x < road.bermWestX + 0.22 || x > 179.34,
  },
  ...Array.from({ length: 6 }, (_, i) => ({
    ...bank,
    z: -43.57 - 7 * i,
    d: 6.88,
    tufts: 1650,
    seed: 745 + i * 143,
  })),
]

// A closed, gently undulating core keeps the masonry from shining through
// between the small leaves. Both rows share one draw call.
function clippedHedges() {
  const pos: number[] = [],
    rgb: number[] = [],
    idx: number[] = []
  const color = new Color()
  let seed = 35471
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const point = (x: number, y: number, z: number, brightness: number) => {
    pos.push(x, y, z)
    rgb.push(color.r * brightness, color.g * brightness, color.b * brightness)
  }
  const { wallX, wallHeight, zSegments } = forecourtEdgeWall
  const bottom = library.base + wallHeight + 0.048
  for (const [a, b] of zSegments)
    for (const red of [false, true]) {
      const x0 = wallX + (red ? 0.54 : -0.536),
        height = red ? 0.77 : 0.55
      const rows = 22,
        spans = Math.ceil((b - a) / 0.077)
      const start = pos.length / 3
      const round = (v: number) => Math.sign(v) * Math.abs(v) ** 0.54
      for (let i = 0; i <= spans; i++) {
        const z = a + 0.21 + ((b - a - 0.42) * i) / spans
        const end = Math.min(1, Math.min(i, spans - i) * 0.285)
        const taper = 0.85 + 0.15 * end
        for (let j = 0; j < rows; j++) {
          const angle = (2 * Math.PI * j) / rows
          const u = round(Math.cos(angle)),
            v = round(Math.sin(angle))
          const r = (rand() - 0.5) * 0.048 + 0.016 * Math.sin(z * 4 + u)
          const x = x0 + u * (0.536 * taper + r)
          const y = bottom + height * 0.5 * (1 + v * taper) + v * (r + 0.02 * Math.cos(z * 2.3))
          color.set(red ? '#49362c' : '#2f4d27')
          point(x, y, z, 0.62 + v * 0.24 + rand() * 0.45)
          const k = start + i * rows + j,
            next = start + i * rows + ((j + 1) % rows)
          if (i < spans) idx.push(k, next, k + rows, next, next + rows, k + rows)
          if (i === 0 || i === spans) {
            if (j >= 1 && j < rows - 1) idx.push(k - j, k, k + 1)
          }
        }
      }
      // Folded tips of boxwood and the bronze summer flush of photinia.
      for (let n = 0; n < 4300; n++) {
        const t = rand(),
          z = a + 0.215 + (b - a - 0.43) * t
        const angle = Math.PI * (1.84 * rand() - 0.42)
        const u = round(Math.cos(angle)),
          v = round(Math.sin(angle))
        const taper = 0.85 + 0.15 * Math.min(1, Math.min(t, 1 - t) * spans * 0.285)
        const r = rand() * 0.056 + 0.016 * Math.sin(z * 4 + u)
        const x = x0 + u * (0.54 * taper + r)
        const y = bottom + height * 0.5 * (1 + v * taper) + v * (r + 0.02 * Math.cos(z * 2.3))
        const theta = rand() * 6.28,
          dx = 0.048 * Math.cos(theta),
          dz = 0.048 * Math.sin(theta)
        const base = pos.length / 3
        color.set(red ? (rand() < 0.33 ? '#693d33' : '#504631') : rand() < 0.37 ? '#647c42' : '#446537')
        const shade = 0.76 + rand() * 0.52 + 0.24 * v
        point(x - dx, y - 0.021, z - dz, 0.59 * shade)
        point(x - dz * 0.65, y, z + dx * 0.65, shade)
        point(x + dx, y + 0.038, z + dz, shade * 1.18)
        point(x + dz * 0.65, y + 0.004, z - dx * 0.65, shade * 0.86)
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
      }
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const hedge = clippedHedges()

export function LibraryVerge() {
  return (
    <>
      <SummerGroundCover patches={patches} />
      <mesh geometry={hedge} castShadow receiveShadow>
        <meshLambertMaterial vertexColors side={DoubleSide} />
      </mesh>
    </>
  )
}
