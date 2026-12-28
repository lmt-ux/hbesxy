import * as T from 'three'
import { lowerLoop, graniteLane, concreteStart } from '../../../config/northRoute'
import { courtFloor } from '../../../config/courtProfile'
import { eastWalk } from '../../../config/marketPlan'
import type { Point } from '../../../config/sitePlan'

// Use travelled distance for the stone joints, including through the reverse bend.
function strip(path: Point[], widths: number[], y: number, edge?: number, inset = 0, band = 0, rise = 0) {
  const pos: number[] = [],
    uv: number[] = [],
    ix: number[] = []
  let distance = 0
  path.forEach(([x, z], i) => {
    const [a, b] = path[Math.max(i - 1, 0)],
      [c, d] = path[Math.min(i + 1, path.length - 1)]
    const length = Math.hypot(c - a, d - b)
    if (i) distance += Math.hypot(x - a, z - b)
    const w = widths[i] ?? widths[widths.length - 1]
    for (const side of [-1, 1]) {
      const v = edge ? edge * (w / 2 - inset) + (side * band) / 2 : (side * w) / 2
      pos.push(x - ((d - b) * v) / length, y + ((side + 1) * rise) / 2, z + ((c - a) * v) / length)
      uv.push(distance / 4, v / 4)
    }
    const p = 2 * i
    if (i) ix.push(p - 2, p - 1, p, p, p - 1, p + 1)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}

function aggregate(stone: boolean) {
  const size = 512,
    data = new Uint8Array(size * size * 4)
  let seed = 1452
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const shades = Array.from({ length: 64 }, () => (noise() < 0.055 ? 25 : noise() * 15 - 8))
  for (let row = 0; row < size; row++)
    for (let col = 0; col < size; col++) {
      const course = row >> 5,
        u = (col + (course % 2) * 64) % size
      const joint = stone && (row % 32 === 0 || u % 128 === 0)
      const bevel = stone && (row % 32 === 1 || u % 128 === 1)
      const v =
        (stone ? 174 + shades[course * 4 + (u >> 7)] : 83 + (noise() < 0.035 ? 48 : 0)) +
        (noise() - 0.5) * 38 +
        (joint ? -59 : bevel ? 22 : 0)
      data.set([v, v + 1, v + (stone ? -2 : 6), 255], 4 * (row * size + col))
    }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}
const dark = aggregate(false),
  granite = aggregate(true)
const loopWidth = lowerLoop.map((_, i) => (i === 0 ? 3.3 : i === lowerLoop.length - 1 ? 4.8 : 3.2))
const upperWidth = [eastWalk.width]
const asphalt = strip(lowerLoop, loopWidth, courtFloor)
const stones = strip(graniteLane, upperWidth, 0.125)
const turn = strip(
  [
    [250.1, -170],
    [250.1, -166.1],
  ],
  [5.3],
  0.127,
)
const promenade = strip(
  [
    [249.6, -166.22],
    [249.6, -110.5],
  ],
  [10],
  0.132,
)
const roadEnd = strip(
  [
    [concreteStart, eastWalk.z],
    [eastWalk.to, eastWalk.z],
  ],
  upperWidth,
  0.12,
)
const edges = [-1, 1].flatMap((s) => [
  { g: strip(lowerLoop, loopWidth, courtFloor + 0.009, s, 0.2, 0.088), color: '#f4f3e8' },
  { g: strip(lowerLoop, loopWidth, courtFloor + 0.105, s, 0, 0.144), color: '#c9c8bd' },
  { g: strip(lowerLoop, loopWidth, courtFloor - 0.1, s, 0.07, 0, 0.205), color: '#aaa9a1' },
  { g: strip(graniteLane, upperWidth, 0.132, s, 0.138, 0.275), color: '#666965' },
  { g: strip(graniteLane, upperWidth, 0.11, s, 0, 0, -0.15), color: '#898a83' },
])
export function NorthPaving() {
  return (
    <group name="north-paving">
      <mesh geometry={asphalt} receiveShadow>
        <meshStandardMaterial map={dark} />
      </mesh>
      <mesh geometry={stones} receiveShadow>
        <meshStandardMaterial map={granite} />
      </mesh>
      <mesh geometry={turn} receiveShadow>
        <meshStandardMaterial map={granite} />
      </mesh>
      <mesh geometry={promenade} receiveShadow>
        <meshStandardMaterial map={granite} />
      </mesh>
      <mesh geometry={roadEnd} receiveShadow>
        <meshStandardMaterial color="#c7c4b9" />
      </mesh>
      {edges.map(({ g, color }, i) => (
        <mesh key={i} geometry={g} receiveShadow>
          <meshStandardMaterial side={T.DoubleSide} color={color} />
        </mesh>
      ))}
    </group>
  )
}
