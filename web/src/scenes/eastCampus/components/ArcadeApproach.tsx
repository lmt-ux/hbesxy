import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three'
import { arcadeLane as lane, arcadeStairs, arcadeTread, arcadeY, laneEdge, laneLevel, shoreGrade } from '../../../config/axisLevels'
import { buildPlazaVerge } from './PlazaVerge'
import { gateSteps } from '../../../config/lakePlan'
import type { Point } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { Streetscape } from '../../../engine/components/Streetscape'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'

const parking = new Parking()
const k = parking.pieces
const detail = new Streetscape(k)
const trees: Plant[] = []
const cars: Vehicle[] = []
const { start, end, toe, crest, count, y } = lane
const [main, upper] = arcadeStairs
const grey = '#bcbdb9', pale = '#d4d4cf', black = '#343638', ochre = '#d1b063'
const run = (crest - toe) / count

// Follow the road down to the lake, keeping the turning space clear at Block 13.
const stations = [start, 340.35, gateSteps.roadEnd, 349, 432, end].flatMap((x, i, list) => {
  if (!i) return [x]
  const a = list[i - 1], n = Math.ceil((x - a) / 0.55)
  return Array.from({ length: n }, (_, j) => a + (x - a) * (j + 1) / n)
})
// Each break in the slope gets a full transverse edge, including the crest at the first riser.
function laneMesh() {
  const positions: number[] = [], uv: number[] = [], faces: number[] = []
  stations.forEach((x, i) => {
    for (const z of [laneEdge(x), toe]) {
      positions.push(x, laneLevel(x), z)
      uv.push(x, -z)
    }
    const j = i * 2
    if (i) faces.push(j - 2, j - 1, j, j, j - 1, j + 1)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
const road = laneMesh()

function course(a: Point, b: Point, ya: number, yb: number, w: number, height: number, color: string) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
  k.boxes.push([(a[0] + b[0]) / 2, (ya + yb - height) / 2, (a[1] + b[1]) / 2,
    Math.hypot(len, yb - ya) + 0.002, height, w, color, -Math.atan2(dz, dx), 0, Math.atan2(yb - ya, len)])
}
function curb(from: number, to: number, north = false) {
  const n = Math.ceil((to - from) / (from < 349 ? 0.56 : 1.2))
  const at = (i: number): Point => {
    const x = from + (to - from) * i / n
    return [x, north ? laneEdge(x) - 0.055 : toe + 0.046]
  }
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1)
    course(a, b, laneLevel(a[0]) + 0.092, laneLevel(b[0]) + 0.092, 0.15, 0.32, i % 2 ? '#969794' : '#9c9e9a')
  }
}
curb(340.35, 349, true)
curb(349, 432, true)
curb(432, 436, true)
curb(start, main.x - main.half)
curb(main.x + main.half, upper.x - upper.half)
curb(upper.x + upper.half, 440)
for (let x = 347; x < 443; x += 4.6) {
  const z = laneEdge(x)
  k.slab([x, (z + toe) / 2, 0.012, toe - z], '#858580', y + 0.003, 0.011)
}

// Parallel bays face the residence. The first bay is kept open for the gate.
for (let i = 0; i < 17; i++) {
  const x = 352.05 + 4.94 * i
  k.slab([x, -29.33, 0.056, 2.02], ochre, y + 0.007, 0.012)
  if (i === 16) break
  for (const z of [-30.31, -28.35])
    k.slab([x + 2.47, z, 4.94, 0.054], ochre, y + 0.007, 0.012)
  if ([0, 5, 9, 13].includes(i)) continue
  cars.push({ x: x + 2.46 + Math.sin(i) * 0.16, y, z: -29.33 + 0.05 * Math.cos(i),
    yaw: (i === 10 || i === 14 ? 1 : -1) * Math.PI / 2 + 0.014 * Math.sin(9 * i),
    color: ['#eadfd3', '#414958', '#dee0df', '#d05528', '#879299', '#58677e', '#efefee',
      '#fafaf9', '#dadddf', '#606164', '#c1b7a9', '#3a4245', '#ebece9', '#abaeae', '#708298', '#e5e6e5'][i] })
}
for (let i = 0; i < 3; i++) {
  const x = 352.1 + i * 6.4
  trees.push([x, 0, -31.62, 4.9 + 0.6 * Math.sin(i), 3.48, x])
  k.slab([x, -31.62, 1.37, 1.36], '#73726c', 0.03, 0.05)
  k.slab([x, -31.62, 1.26, 1.25], '#574e40', 0.036, 0.05)
  for (let j = -4; j <= 4; j++)
    if (Math.abs(j) > 1) k.slab([x + j * 0.13, -31.62, 0.048, 1.24], black, 0.04, 0.012)
}

// Pivot cabinet, two white uprights and a reflective boom above the south half of the lane.
const gx = 352.68, gz = -23.79
k.pave([gx, gz, 0.87, 0.48], grey, y + 0.105, 0.26)
k.boxes.push([gx, y + 0.63, gz, 0.39, 1.08, 0.36, '#25282c'])
for (const dx of [-0.26, 0.26]) {
  k.boxes.push([gx + dx, y + 0.72, gz, 0.09, 1.23, 0.13, '#e8e6dd'])
  k.boxes.push([gx + dx, y + 1.26, gz, 0.17, 0.21, 0.25, pale])
}
k.boxes.push([gx, y + 1.15, gz - 1.87, 0.105, 0.112, 4.05, '#f6f3e7'])
for (let i = 0; i < 4; i++) {
  const z = gz - 0.63 - i * 0.96
  k.boxes.push([gx, y + 1.15, z, 0.112, 0.074, 0.29, '#bd352b'])
}
detail.stem([gx - 0.24, y + 0.78, gz], [gx - 0.17, y + 0.78, gz], 0.047, 0.047, pale)
// Low information board set into the verge behind the barrier.
const signX = gx + 1.58, signZ = -23.53, signY = shoreGrade(signX, signZ)
for (const dz of [-0.34, 0.34])
  detail.stem([signX, signY - 0.24, signZ + dz], [signX, signY + 0.78, signZ + dz], 0.029, 0.029, black)
k.boxes.push([signX, signY + 0.85, signZ, 0.068, 0.48, 1.03, '#ccc8b7', 0, 0, -0.42])
k.boxes.push([signX - 0.04, signY + 0.87, signZ, 0.027, 0.44, 0.98, '#574a43', 0, 0, -0.42])
for (const z of [-30.05, -27.25]) parking.bollard(351.34, y, z)
k.slab([350.2, -28.65, 0.065, 2.94], ochre, y + 0.007, 0.012)
for (const z of [-30.1, -27.2]) k.slab([351.12, z, 1.88, 0.063], ochre, y + 0.007, 0.012)

// Flush stone landings, narrow edge strips and staggered joints across the risers.
for (const stair of arcadeStairs) {
  const { x, half } = stair
  for (let i = 0; i < count; i++) {
    const z = toe + i * run, top = arcadeTread(i + 1)
    k.pave([x, z + run / 2, half * 2, run], i % 2 ? '#bebfba' : grey, top, top - y + 0.22)
    k.slab([x, z + 0.022, half * 2, 0.044], pale, top + 0.004, 0.033)
    for (let dx = -half + (i % 2 ? 0.61 : 1.19); dx < half - 0.13; dx += 1.2)
      k.slab([x + dx, z + run / 2, 0.009, run], '#787974', top + 0.003, 0.01)
  }
}

// Offset cheeks on the main stair leave planting pockets in the hillside.
for (const [side, first, last, width, step] of [
  [-1, 0, 2, 1.56, 2], [-1, 5, 7, 1.21, 7], [-1, 7, 9, 0.83, 9],
  [-1, 9, 11, 0.96, 11], [-1, 11, 12, 0.72, 12],
  [1, 0, 2, 1.04, 2], [1, 7, 9, 0.92, 9], [1, 9, 12, 0.81, 12],
]) {
  const x = main.x + side * (main.half + width / 2)
  const z = toe + (first + last) * run / 2, d = (last - first) * run
  const top = arcadeTread(step)
  const bottom = Math.min(shoreGrade(x - width / 2, toe + first * run), y) - 0.25
  k.pave([x, z, width, d], grey, top, top - bottom)
  k.slab([x, z, width + 0.016, d + 0.016], '#cecfca', top + 0.012, 0.05)
}
for (const s of [-1, 1]) {
  const x = upper.x + s * (upper.half + 0.15)
  const top = arcadeY + 0.45
  course([x, toe], [x, crest], y + 0.55, top, 0.27, 1.15, '#a6a7a4')
  k.pave([x, toe + 0.074, 0.282, 0.17], '#aaa9a6', y + 0.555, 0.69)
  course([x, toe], [x, crest], y + 0.59, top + 0.04, 0.32, 0.077, '#cdcecb')
  const post = x + s * 0.07
  k.pave([post, crest - 0.19, 0.37, 0.39], grey, top, 0.97)
  for (let j = 1; j < 6; j++) {
    const z = toe + j * (crest - toe) / 6
    const h = y + 0.55 + (top - y - 0.55) * j / 6
    k.boxes.push([x, h - 0.335, z, 0.276, 0.61, 0.009, '#767773'])
  }
  k.slab([post, crest - 0.19, 0.41, 0.46], pale, top + 0.055, 0.061)
}

for (const s of [-1, 1]) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = main.x + s * (main.half + 0.25 + j * 0.39), z = toe + 0.92 + i * 0.27
    const h = 0.64 + Math.sin(8.6 * (i + j)) * 0.056
    k.foliage.push([x, Math.max(0.2, shoreGrade(x, z)) + h * 0.39, z, 0.63, h * 1.23, 0.72,
      ['#33462d', '#405939', '#3e5135'][(i + j) % 3], x + z])
  }
}
for (const [x, z] of [[344, -20.42], [351.64, -22.1], [358.2, -21.8], [365, -22.05],
  [391.4, -22.1], [395.72, -21.86], [404.55, -21.74], [423.8, -21.98], [436, -21.78]]) {
  const base = shoreGrade(x, z)
  trees.push([x, base - 0.14, z, 5.34 + 0.8 * Math.cos(x), x >= 390 ? 4.86 : 4.22, x])
}

const hedges = buildPlazaVerge(k, detail, upper)
detail.lamp(328.06, shoreGrade(328.06, -22.35), -22.35, 2.85)

const fittings = detail.geometry()
export function ArcadeApproach({ night }: { night: boolean }) {
  return (
    <group name="block-13-arcade-lane">
      <mesh geometry={road} receiveShadow>
        <CampusSurface id="dirty_concrete" color={night ? '#89847d' : '#d1cfc6'} repeat={[0.15, 0.15]} />
      </mesh>
      <mesh geometry={hedges} receiveShadow castShadow>
        <meshStandardMaterial vertexColors roughness={0.93} side={DoubleSide} />
      </mesh>
      <mesh geometry={fittings} castShadow receiveShadow><meshStandardMaterial vertexColors /></mesh>
      <StreetParking layout={parking} />
      <TreeStand plants={trees} limewash />
      <ParkedCars cars={cars} isNight={night} />
    </group>
  )
}
