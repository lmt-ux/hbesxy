import { FlowerBeds, type Posy } from '../../../engine/schoolKit/FlowerBeds'
import { northLanding, westTrail } from '../../../config/lakePlan'
import { SummerGroundCover, type GroundPatch } from '../../../engine/schoolKit/GroundCover'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { decks, deckHalf, deckX, island, islet, lake, onDeck, section } from '../../../config/lakePlan'
import { shore, shoreGrade } from '../../../config/axisLevels'
import type { Point } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Plantings, type Placement } from '../../../engine/schoolKit/Plantings'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'

const level = shore.level
const rails: T.BufferGeometry[] = [],
  piers: T.BufferGeometry[] = [],
  decksGeo: T.BufferGeometry[] = []
function sweep(rows: T.Vector3[][], loop = false) {
  const p: number[] = [],
    uv: number[] = [],
    ix: number[] = []
  let length = 0
  const n = rows[0].length
  for (let i = 0; i < rows.length + Number(loop); i++) {
    const row = rows[i % rows.length]
    if (i) length += row[0].distanceTo(rows[i - 1][0])
    let u = 0
    for (let j = 0; j < n; j++) {
      if (j) u += row[j].distanceTo(row[j - 1])
      p.push(...row[j].toArray())
      uv.push(u, length)
      const k = i * n + j
      if (i && j) ix.push(k - n - 1, k - 1, k, k - n - 1, k, k - n)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}
function bank(ring: Point[], inner: boolean) {
  const wet: T.Vector3[][] = [],
    stone: T.Vector3[][] = [],
    pebble: T.Vector3[][] = []
  ring.forEach(([x, z], i) => {
    const a = ring[(i + ring.length - 1) % ring.length],
      b = ring[(i + 1) % ring.length]
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const k = (inner ? -1 : 1) / Math.hypot(dx, dz)
    // Bury the curved shoreline under the two arms of the north granite landing.
    const underApron = z < northLanding.edge + 0.2 ||
      (z < northLanding.end + 0.2 && x > northLanding.inner - 0.4)
    const at = (u: number, y: number) =>
      new T.Vector3(x + u * dz * k, shore.water + y - (underApron ? 0.18 : 0), z - u * dx * k)
    const w = inner
      ? 0.28 + 0.07 * Math.sin(z * 1.7 + x * 0.9)
      : 0.5 + 0.16 * Math.sin(z * 0.63 + 1.1) + 0.08 * Math.sin(z * 1.57 + 0.4)
    wet.push([at(-0.04, -0.11), at(-0.04, 0.022), at(-0.005, 0.05)])
    pebble.push([at(-0.005, 0.05), at(0.07, 0.072), at(0.16, 0.08), at(w * 0.56, 0.09)])
    stone.push([at(w * 0.56, 0.09), at(w * 0.82, 0.112), at(w, 0.114), at(w + 0.05, 0.028), at(w + 0.085, -0.085)])
  })
  return { wet: sweep(wet, true), stone: sweep(stone, true), pebble: sweep(pebble, true) }
}
const shorelines = [bank(lake, false), bank(island, true)]
const cap = mergeGeometries(shorelines.map((b) => b.stone))
const wet = mergeGeometries(shorelines.map((b) => b.wet))
const pebble = mergeGeometries(shorelines.map((b) => b.pebble))
const islandGeo = sweep(
  island.map(([x, z]) =>
    [1, 0.82, 0.55, 0.25, 0].map(
      (f) =>
        new T.Vector3(
          islet.x + (x - islet.x) * f,
          shore.water + 0.066 + 0.61 * (1 - f * f),
          islet.z + (z - islet.z) * f,
        ),
    ),
  ),
  true,
)
for (const d of decks) {
  const n = 120,
    rows: T.Vector3[][] = []
  const rail = [[], []] as T.Vector3[][]
  for (let i = 0; i <= n; i++) {
    const z = d.from + ((d.to - d.from) * i) / n,
      x = deckX(d, z)
    const y = level + 0.26
    const h = deckHalf
    rows.push(
      [
        [-h, -0.28],
        [-h, -0.02],
        [-h + 0.03, 0],
        [h - 0.03, 0],
        [h, -0.02],
        [h, -0.28],
      ].map(([a, b]) => new T.Vector3(x + a, y + b, z)),
    )
    for (const j of [0, 1]) {
      const px = x + (j * 2 - 1) * (h - 0.055)
      if (i >= 13 && i <= 107) {
        rail[j].push(new T.Vector3(px, y + 0.82, z))
        if (i % 5 === 0 || i === 13 || i === 107)
          piers.push(new T.CylinderGeometry(0.043, 0.056, 1.27, 9).translate(px, y + 0.18, z))
      }
    }
  }
  decksGeo.push(sweep(rows))
  for (const pts of rail)
    for (const [dy, r] of [
      [0, 0.063],
      [-0.48, 0.027],
    ])
      rails.push(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(pts.map((p) => p.clone().setY(p.y + dy))),
          100,
          r,
          8,
          false,
        ),
      )
}
const walks = mergeGeometries(decksGeo),
  handrail = mergeGeometries(rails),
  posts = mergeGeometries(piers)
const rocks: Placement[] = [],
  shrubs: Placement[] = [],
  shrubs3: Placement[] = [],
  shrubs4: Placement[] = [],
  ferns: Placement[] = [],
  blooms: Placement[] = [],
  blooms2: Placement[] = [],
  clumps: Placement[] = []
const addRock = (side: 1 | 2, z: number, off: number, w: number, sink = -0.2) => {
  const x = section(z, side) + (side === 1 ? -1 : 1) * off
  if (!onDeck(x, z) && !onDeck(x + 0.7, z) && !onDeck(x - 0.7, z)) rocks.push([x, level + sink, z, w, z * 1.3 + side])
}
for (const side of [1, 2] as const) {
  for (const z of [-66, -58, -48, -40, -31, -23, -17, -9, 2, 10, 19, 27, 34]) {
    const x = section(z + side, side) + (side === 1 ? -1 : 1) * 1.05
    if (x > 299.6 || side === 2) {
      if (!onDeck(x, z) && !onDeck(x + 0.6, z) && !onDeck(x - 0.6, z) && (side === 1 || Math.abs(z) > 9))
        shrubs.push([x, level, z, 1.15 + 0.35 * Math.abs(Math.sin(z)), z * 1.7])
    }
  }
  for (let i = 0; i < 40; i++) {
    const z = -69 + i * 2.64 + 0.7 * Math.sin(i * 2.1 + side)
    const cluster = 0.5 + 0.5 * Math.sin(z * 0.71 + side * 2.3)
    if (cluster < 0.32) continue
    const off = 0.3 + 0.24 * Math.sin(z * 1.3 + i)
    addRock(side, z, off, 0.55 + 0.55 * cluster, -0.24 + 0.07 * cluster)
    if (cluster > 0.62) {
      addRock(side, z + 0.42, off + 0.32, 0.8 + 0.4 * cluster, 0.02)
      addRock(side, z - 0.35, off + 0.08, 0.45 + 0.25 * cluster, -0.16)
    }
  }
}
const insideBank = (u: number, v: number) =>
  Math.abs(v) > 5.6 &&
  u > westTrail(v) + 1.69 &&
  u < section(v, 1) - 0.59 &&
  u > section(v, 1) - (1.95 + 0.43 * Math.cos(v * 1.78) + 0.23 * Math.sin(v * 3.46)) &&
  !onDeck(u, v)
for (let i = 0; i < 190; i++) {
  const v = -68 + i * 0.54
  const n = Math.sin(i * 2.71)
  // Shallow-water ornamental grass clumps just inside the shoreline
  if (Math.abs(v) > 6 && n > -0.05) {
    const side: 1 | 2 = i % 3 === 0 ? 2 : 1
    const edge = section(v, side)
    const u = edge + (side === 1 ? 1 : -1) * (0.2 + 0.28 * Math.abs(n))
    if (!onDeck(u, v) && !onDeck(u + (side === 1 ? 0.65 : -0.65), v))
      clumps.push([u, shore.water - 0.07, v, 0.5 + 0.42 * Math.abs(Math.sin(i * 1.3)), i * 2.1])
  }
  // West-bank flower drifts, ferns and low shrubs
  if (insideBank(section(v, 1) - 1.2, v)) {
    const u = section(v, 1) - (0.72 + 0.42 * Math.abs(Math.cos(i * 1.9)))
    if (insideBank(u, v)) {
      const y = shoreGrade(u, v)
      if (i % 2 === 0) blooms.push([u, y, v, 0.26 + 0.13 * Math.abs(Math.sin(i)), i * 1.7])
      else blooms2.push([u, y, v, 0.28 + 0.13 * Math.abs(Math.cos(i)), i * 2.3])
    }
    if (i % 7 === 0) {
      const uf = section(v, 1) - 1.55
      if (insideBank(uf, v)) ferns.push([uf, shoreGrade(uf, v), v, 0.5 + 0.2 * Math.abs(n), i])
    }
    if (i % 11 === 0) {
      const us = section(v, 1) - (1.15 + 0.2 * Math.abs(n))
      if (insideBank(us, v)) {
        const list = i % 2 ? shrubs3 : shrubs4
        list.push([us, shoreGrade(us, v), v, 0.7 + 0.32 * Math.abs(n), i * 0.7])
      }
    }
  }
}
const edgeFlowers: Posy[] = [],
  banks: GroundPatch[] = []
for (const z of [-63, -53, -45, -16, -10, 9, 16, 20, 26, 33]) {
  const x = section(z, 1) - 1.45
  const inside = (u: number, v: number) =>
    Math.abs(v) > 5.6 &&
    u > westTrail(v) + 1.69 &&
    u < section(v, 1) - 0.59 &&
    u > section(v, 1) - (1.95 + 0.43 * Math.cos(v * 1.78) + 0.23 * Math.sin(v * 3.46)) &&
    !onDeck(u, v)
  banks.push({ x, z, w: 4.3, d: 6.6, tufts: 915, flowers: 30, scale: 0.265, inside, seed: 355 + z })
  for (let i = 0; i < 45; i++) {
    const v = z + 0.105 * (i - 22)
    const u = section(v, 1) - 1.14 - 0.32 * Math.sin(i * 2.4) - 0.24 * Math.sin(i * 0.19)
    if (inside(u, v))
      edgeFlowers.push([u, shoreGrade(u, v), v, 0.35 + 0.19 * Math.cos(i * 0.67) ** 2, i * 1.9])
  }
}
// Island plantings on the grass dome
const domeY = (x: number, z: number) => {
  const f = Math.min(1, Math.hypot((x - islet.x) / islet.rx, (z - islet.z) / islet.rz))
  return shore.water + 0.066 + 0.61 * (1 - f * f)
}
const islandFerns: Placement[] = [],
  islandShrubs: Placement[] = [],
  islandBlooms: Placement[] = [],
  islandBlooms2: Placement[] = [],
  islandClumps: Placement[] = []
for (let i = 0; i < 30; i++) {
  const a = i * 2.39996
  const f = 0.4 + 0.44 * Math.abs(Math.sin(i * 1.7))
  const x = islet.x + Math.cos(a) * islet.rx * f * 0.92
  const z = islet.z + Math.sin(a) * islet.rz * f * 0.92
  const y = domeY(x, z)
  if (i % 3 === 0) islandBlooms.push([x, y, z, 0.24 + 0.12 * Math.abs(Math.sin(i)), i])
  else if (i % 3 === 1) islandBlooms2.push([x, y, z, 0.26 + 0.12 * Math.abs(Math.cos(i)), i * 1.3])
  else islandClumps.push([x, y, z, 0.46 + 0.22 * Math.abs(Math.sin(i * 2.2)), i * 0.9])
}
islandShrubs.push(
  [islet.x - 1.55, domeY(islet.x - 1.55, islet.z + 2.3), islet.z + 2.3, 0.85, 0.3],
  [islet.x + 1.35, domeY(islet.x + 1.35, islet.z - 2.8), islet.z - 2.8, 0.75, 1.7],
)
islandFerns.push(
  [islet.x + 1.7, domeY(islet.x + 1.7, islet.z + 1.2), islet.z + 1.2, 0.58, 0.8],
  [islet.x - 1.4, domeY(islet.x - 1.4, islet.z - 1.5), islet.z - 1.5, 0.54, 2.1],
)
for (const [a, w] of [
  [0.4, 0.72],
  [1.7, 0.52],
  [3.1, 0.8],
  [4.4, 0.56],
  [5.5, 0.66],
] as const) {
  const x = islet.x + Math.cos(a) * islet.rx * 1.02,
    z = islet.z + Math.sin(a) * islet.rz * 1.02
  rocks.push([x, shore.water - 0.12, z, w * 1.25, a])
}
export function Waterfront() {
  return (
    <>
      <mesh geometry={pebble} receiveShadow>
        <CampusSurface double id="pebble_ground" color="#b8b09a" repeat={[1.5, 1.15]} />
      </mesh>
      <mesh geometry={cap} receiveShadow>
        <CampusSurface id="stone_tiles" color="#9c988b" double repeat={[0.85, 0.85]} />
      </mesh>
      <mesh geometry={wet}>
        <meshStandardMaterial color="#454c3c" roughness={0.3} side={T.DoubleSide} />
      </mesh>
      <mesh geometry={islandGeo} receiveShadow>
        <CampusSurface id="grass_ground" color="#587d35" double repeat={[0.4, 0.4]} />
      </mesh>
      <mesh geometry={walks} castShadow receiveShadow>
        <CampusSurface id="concrete_pavers" color="#9c917b" double repeat={[0.72, 0.72]} />
      </mesh>
      <mesh geometry={handrail} castShadow>
        <meshStandardMaterial color="#804731" roughness={0.38} />
      </mesh>
      <mesh geometry={posts} castShadow>
        <meshStandardMaterial color="#433d37" metalness={0.35} />
      </mesh>
      <FlowerBeds items={edgeFlowers} />
      <SummerGroundCover patches={banks} />
      <Plantings name="rock_shore" items={rocks} />
      <Plantings name="shrub_02" items={shrubs} />
      <Plantings name="shrub_03" items={[...shrubs3, ...islandShrubs]} />
      <Plantings name="shrub_04" items={shrubs4} />
      <Plantings name="fern_02" items={[...ferns, ...islandFerns]} />
      <Plantings name="flower_gazania" items={[...blooms, ...islandBlooms]} />
      <Plantings name="flower_ursinia" items={[...blooms2, ...islandBlooms2]} />
      <Plantings name="grass_medium_02" items={[...clumps, ...islandClumps]} />
      <TreeStand
        species="Lakeside"
        plants={[
          [islet.x - 0.1, domeY(islet.x - 0.1, islet.z) - 0.04, islet.z, 6.6, 5.9, 0.6],
          [islet.x + 0.55, domeY(islet.x + 0.55, islet.z + 3.05) - 0.03, islet.z + 3.05, 3.9, 3.4, 2.4],
          [islet.x - 0.5, domeY(islet.x - 0.5, islet.z - 3.25) - 0.03, islet.z - 3.25, 3.5, 3.1, 4.1],
        ] as Plant[]}
      />
    </>
  )
}
