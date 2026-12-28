import type { Polygon } from 'polygon-clipping'
import { type BufferGeometry } from 'three'
import { bikeCourt as court, bikeFront, bikeLevel, doorLevel, lakeDoor as door, shoreGrade } from '../../../config/axisLevels'
import { dormConnector, linkSteps } from '../../../config/lakePlan'
import type { Point } from '../../../config/sitePlan'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { Streetscape } from '../../../engine/components/Streetscape'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { strip, surface } from '../../../service/landscapeGeometry'
import { clipPolygons2D as clip } from '../../../service/planarGeometry'

const parking = new Parking()
const k = parking.pieces
const detail = new Streetscape(k)
const trees: Plant[] = []
const beds: BufferGeometry[] = []
const { west, east, south, north, radius, level, door: core } = court
const roadX = linkSteps.to
const roadY = (z: number) => shoreGrade(340, z) + 0.12
const granite = '#a4a49e', frame = '#343b3c', stripe = '#e8be4a'

// The pavement and driveway use the same sampled radius at the crossing.
const arc = Array.from({ length: 21 }, (_, i): Point => {
  const a = i * Math.PI / 40
  return [west + radius * (1 - Math.cos(a)), north + radius * (1 - Math.sin(a))]
})
const kerb: Point[] = [[west, south], ...arc, [court.bend, north], [east, bikeFront(east)]]
const courtPlan: Polygon = [[...kerb, [east, south], [west, south]]]
const entryPlan: Polygon = [[
  [roadX, south], [roadX, -86.8], [340.36, -86.8], [340.36, -93.7],
  [338, -93.7], [338, north], ...arc.slice().reverse(), [west, south], [roadX, south],
]]
const lanePlan = strip([[roadX, south], [roadX, dormConnector.start]], [[343, south], [343, dormConnector.start]])
const lane = surface(clip('union', entryPlan, lanePlan), (_, z) => roadY(z), 0.52)
const plaza = surface([courtPlan], x => bikeLevel(x), 0.78)

// Coursed granite with the individual stones following both grade and heading.
function stone(a: Point, b: Point, y0: number, y1: number, width: number, depth: number, tint: string) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
  const slope = Math.atan2(y1 - y0, length)
  k.boxes.push([(a[0] + b[0]) / 2, (y0 + y1) / 2 - depth / 2, (a[1] + b[1]) / 2,
    Math.hypot(length, y1 - y0) + 0.001, depth, width, tint, -Math.atan2(dz, dx), 0, slope])
}
for (let i = 1; i < kerb.length; i++) {
  const [x, z] = kerb[i - 1], [u, v] = kerb[i]
  const n = Math.ceil(Math.hypot(u - x, v - z) / 1.14)
  const at = (j: number): Point => [x + (u - x) * j / n, z + (v - z) * j / n]
  for (let j = 0; j < n; j++) {
    const a = at(j), b = at(j + 1)
    stone(a, b, bikeLevel(a[0]) + 0.005, bikeLevel(b[0]) + 0.005, 0.18, 0.28, j % 2 ? granite : '#afafaa')
  }
}
stone([east, bikeFront(east)], [east, south], bikeLevel(east), bikeLevel(east), 0.1, 0.19, granite)
stone([west, south], [343.2, south], level, level, 0.08, 0.26, granite)

function drain(x: number, z: number, y: number, yaw = 0) {
  k.slab([x, z, 0.63, 0.37, yaw], '#383b3b', y + 0.009, 0.018)
  for (let i = -4; i <= 4; i++)
    k.slab([x + 0.069 * i * Math.cos(yaw), z - 0.069 * i * Math.sin(yaw), 0.027, 0.37, yaw],
      '#8a8b86', y + 0.014, 0.014)
  k.slab([x, z, 0.63, 0.024, yaw], '#828581', y + 0.015, 0.012)
}
for (const x of [346.9, 362.3]) drain(x, -95.48, 0.115)
for (const x of [342.15, 342.78, 343.41]) {
  k.slab([x, -100, 0.31, 9.38], '#e3e1d7', 0.129, 0.014)
  for (let j = 0; j < 33; j++)
    k.slab([x, -104.55 + j * 0.284, 0.25, 0.037], '#c9c8c2', 0.133, 0.012)
}
for (const x of [345.57, 353.55, 357.75]) k.slab([x, -100, 2.05, 0.13], '#ebc860', 0.13, 0.014)
k.slab([357.9, -95.67, 23.2, 0.092], '#ece9de', 0.128, 0.014)
for (let j = 0; j < 16; j++) {
  const x = 346.4 + j * 3.45
  parking.bollard(x, bikeLevel(x), bikeFront(x) + 0.55)
}
parking.bollard(west + 1.08, level, north + 1.53)

// Small white twin-camera mast between the stone bollards.
const mast = 358.45, poleZ = north + 0.52
detail.stem([mast, level, poleZ], [mast, level + 3.24, poleZ], 0.074, 0.046, '#e5e4dc')
k.cylinders.push([mast, level + 0.06, poleZ, 0.27, 0.12, 0.27, '#aaa9a5'])
k.boxes.push([mast, level + 3.07, poleZ, 0.67, 0.055, 0.084, '#dadbd8'])
for (const side of [-1, 1]) {
  const x = mast + side * 0.27
  k.boxes.push([x, level + 3.19, poleZ, 0.32, 0.13, 0.14, '#e1e1db', 0, 0, -side * 0.29])
  k.boxes.push([x + side * 0.154, level + 3.14, poleZ, 0.025, 0.103, 0.115, frame, 0, 0, -side * 0.29])
}

// Two rows of yellow scooter stalls with a gap at the glazed north stairwell.
for (const [z, start, count] of [[-91.35, 344.1, 52], [-85.35, 344.1, 55]]) {
  const fits = (x: number) => Math.abs(x + 0.5 - core) >= 2.13 && bikeFront(x + 1) <= z - 1.85
  for (let i = 0; i < count; i++) {
    const x = start + i
    if (!fits(x)) continue
    for (const side of [-1, 1])
      stone([x, z + side * 1.01], [x + 1, z + side * 1.01],
        bikeLevel(x) + 0.012, bikeLevel(x + 1) + 0.012, 0.062, 0.012, stripe)
    for (const dx of [0, 1]) {
      if (dx && i !== count - 1 && fits(x + 1)) continue
      k.slab([x + dx, z, 0.056, 2.06], stripe, bikeLevel(x + dx) + 0.012, 0.014)
    }
    if (x < 357 && !(i === 6 && z < -90)) continue
    if (Math.sin(x * 47 + z) < (z < -90 ? -0.25 : -0.61)) continue
    parking.scooter(x + 0.5, bikeLevel(x + 0.5), z + Math.sin(i) * 0.14,
      z < -90 ? 0 : Math.PI, i + (z < -90 ? 0 : 19), x < 357 ? '#e4e4dd' : undefined)
  }
}
for (const z of [-90.85, -89.94, -89.03]) {
  k.slab([343.4, z, 1.06, 0.88], '#696c6c', level + 0.006, 0.016)
  k.slab([343.4, z, 1.02, 0.84], '#aeafaa', level + 0.009, 0.014)
  for (const dx of [-0.46, 0.46]) for (const dz of [-0.36, 0.36])
    k.cylinders.push([343.4 + dx, level + 0.011, z + dz, 0.044, 0.012, 0.044, frame])
}

const signX = 347.7, signZ = -83.98
for (const dx of [-0.48, 0.48])
  for (let i = 0; i < 18; i++) k.cylinders.push([signX + dx, level + (i + 0.5) * 0.13, signZ,
    0.066, 0.132, 0.066, i % 2 ? stripe : '#222324'])
k.boxes.push([signX, level + 2.23, signZ, 1.54, 1.13, 0.076, '#ebece9'])
k.boxes.push([signX, level + 2.23, signZ - 0.043, 1.48, 1.06, 0.018, '#2364ac'])

function shrub(x: number, y: number, z: number, r: number) {
  detail.stem([x, y - 0.1, z], [x, y + 0.5, z], 0.042, 0.022, '#645240')
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4, spread = r * Math.sqrt(j / 7) * 0.59
    k.foliage.push([x + spread * Math.cos(a), y + r * (1.32 - j * 0.059), z + spread * Math.sin(a),
      r * 1.15, r * 1.06, r, ['#3a5c2d', '#446232', '#516f38'][j % 3], a])
  }
}
for (const [a, b] of [[343.2, core - 1.84], [core + 1.84, east]]) {
  const bed = surface([[[[a, -83.83], [b, -83.83], [b, south], [a, south], [a, -83.83]]]], x => bikeLevel(x) + 0.045)
  beds.push(bed)
  for (let x = a + 1.75; x < b; x += 6.43) {
    trees.push([x, bikeLevel(x), -82.96, 4.2 + 0.45 * Math.sin(x), 3.3, x])
    if (x + 2.15 < b) shrub(x + 2.15, bikeLevel(x + 2.15), -82.6, 0.58)
    if (x + 4.25 < b) shrub(x + 4.25, bikeLevel(x + 4.25), -82.6, 0.51)
  }
}

// Stairwell bay at the north end of the footage.
for (let i = 0; i < 3; i++) {
  const end = i === 2 ? south : -82.75 + (i + 1) * 0.32
  const start = -82.75 + i * 0.32
  k.pave([core, (start + end) / 2, 3.28, end - start], '#aaa69e', level + (i + 1) * 0.14, 0.78)
}
k.walls.push([core, 10.5, -81.12, 3.52, 21, 0.46, '#decbac'])
for (let i = 0; i < 6; i++) {
  const y = i ? i * 3.42 + 1.81 : 2.02
  k.boxes.push([core, y, -81.36, 2.2, 2.81, 0.12, i ? '#dddcd6' : frame])
  k.glass.push([core, y, -81.45, 2.08, 2.68, 0.06, i ? '#6f8b99' : '#374145'])
  for (const dx of [-0.35, 0.35]) k.boxes.push([core + dx, y, -81.5, 0.05, 2.7, 0.062, i ? '#ebeae3' : frame])
  k.boxes.push([core, y + 0.48, -81.5, 2.12, 0.05, 0.06, i ? '#ebeae3' : frame])
}
k.glass.push([core, 3.63, -82.05, 3.09, 0.068, 1.54, '#85999e'])
for (const dx of [-1.5, 0, 1.5])
  detail.stem([core + dx, 4.24, -81.38], [core + dx, 3.61, -82.72], 0.028, 0.028, frame)

// Follow the descent alongside Block 12. Break the verge only at the lake stairs.
for (const [a, b] of [[south, linkSteps.center - linkSteps.half], [linkSteps.center + linkSteps.half, dormConnector.start]]) {
  const n = Math.ceil(b - a)
  for (let j = 0; j < n; j++) {
    const z = a + j * (b - a) / n, end = a + (j + 1) * (b - a) / n
    stone([roadX, z], [roadX, end], roadY(z) + 0.081, roadY(end) + 0.081, 0.17, 0.27, granite)
  }
}
const wall = 343
for (const [a, b] of [[south, door.z - door.half], [door.z + door.half, -38.5]]) {
  const n = Math.ceil(b - a)
  for (let j = 0; j < n; j++) {
    const z = a + j * (b - a) / n, end = a + (j + 1) * (b - a) / n
    const rise = door.rise * door.count
    const height = (s: number) => roadY(s) + rise
    stone([door.x, z], [door.x, end], height(z), height(end), 0.19, 0.53, j % 3 ? '#aaa9a4' : '#9f9f9b')
    stone([door.x, z], [door.x, end], height(z) + 0.016, height(end) + 0.016, 0.21, 0.055, '#c7c5be')
    const mid = (z + end) / 2
    if (mid > -68) for (let h = 0; h < 4; h++) {
      const pz = z + (h + 0.5) * (end - z) / 4
      k.foliage.push([door.x + 0.38 + Math.sin(pz * 5) * 0.05, height(pz) + 0.22, pz,
        0.6, 0.56 + 0.07 * Math.cos(pz * 12), 0.62, h % 2 ? '#687937' : '#586d33', pz])
    }
    if (j % 4 === 1) shrub(342.04, height(mid), mid, 0.61)
    if (j % 8 === 3) trees.push([341.84, height(mid), mid, 4.65, 3.4, mid])
  }
  for (const z of [a, b]) {
    const start = z === south ? door.x : door.x + 0.09
    const end = z === south ? west : wall
    const y = roadY(z) + door.count * door.rise
    stone([start, z], [end, z], y, y, 0.085, 0.55, granite)
  }
  beds.push(surface([strip([[door.x, a], [door.x, b]], [[wall, a], [wall, b]])],
    (_, z) => roadY(z) + door.count * door.rise - 0.018, 0.52))
}
for (const z of [-78, -71, -63, -51, -43, -36]) drain(340.51, z, roadY(z), Math.PI / 2)
for (const [x, z] of [[336.41, -77], [335.6, -69.3], [336, -61], [336.14, -53.35], [334.85, -44], [335.94, -37]]) {
  const y = shoreGrade(x, z)
  trees.push([x, y, z, 4.95 + 0.4 * Math.sin(z), 4.03, z])
  k.cylinders.push([x, y + 1.19, z, 0.235, 0.066, 0.235, '#c3a833'])
}

// Three solid lower risers, a broad landing and a shallow door sill.
for (let i = 0; i <= door.count; i++) {
  const start = i < door.count ? door.x + door.run * i : door.sill
  const end = i >= door.count - 1 ? wall : start + door.run
  const y = doorLevel(i + 1)
  const width = i === door.count ? door.sillWidth : 2 * door.half
  k.pave([(start + end) / 2, door.z, end - start, width], '#bdbcb8', y, y - doorLevel(0) + 0.17)
  k.slab([start + 0.025, door.z, 0.055, width], '#ceccc5', y + 0.004, 0.045)
  for (let j = 1; j < 6; j++)
    k.slab([(start + end) / 2, door.z + (j / 6 - 0.5) * width, end - start, 0.009], '#787975', y + 0.003, 0.012)
}
const sill = doorLevel(door.count + 1)
k.boxes.push([342.93, sill + 1.47, door.z, 0.15, 3.03, 4.24, frame])
for (let i = 0; i < 4; i++) {
  const z = door.z + (i - 1.5) * 1.03
  k.glass.push([342.82, sill + 1.125, z, 0.085, 2.18, 0.96, '#33484c'])
  k.glass.push([342.82, sill + 2.6, z, 0.085, 0.61, 0.96, '#86a09c'])
}
for (const s of [-1, 1]) {
  const z = door.z + s * 0.105
  detail.stem([342.68, sill + 0.76, z], [342.68, sill + 1.51, z], 0.022, 0.022, '#bbc0bd')
  for (const y of [0.81, 1.46]) detail.stem([342.68, sill + y, z], [342.8, sill + y, z], 0.02, 0.02, frame)
}
const canopyY = doorLevel(0) + 4.19
k.glass.push([342.1, canopyY, door.z, 1.85, 0.055, 5.42, '#93afb3'])
k.boxes.push([341.15, canopyY, door.z, 0.087, 0.13, 5.53, frame])
for (let i = -3; i <= 3; i++) {
  const z = door.z + i * 0.9
  k.boxes.push([342.08, canopyY - 0.066, z, 1.87, 0.105, 0.067, '#656c6e'])
  if (i % 2) detail.stem([341.25, canopyY, z], [342.97, canopyY + 0.91, z], 0.022, 0.022, frame)
}

// Two compartment bins with a recessed mouth, lids, dividers and metal handles.
function bin(x: number, y: number, z: number, face = -1) {
  k.boxes.push([x, y + 0.49, z, 0.46, 0.96, 1.08, '#353c40'])
  for (const side of [-1, 1]) {
    const u = z + 0.264 * side
    k.boxes.push([x + face * 0.239, y + 0.425, u, 0.03, 0.8, 0.502, '#9da2a5'])
    k.boxes.push([x + face * 0.26, y + 0.65, z + side * 0.075, 0.025, 0.132, 0.024, frame])
    k.boxes.push([x + face * 0.242, y + 0.905, u, 0.03, 0.112, 0.46, '#171b1d'])
  }
  k.boxes.push([x - face * 0.215, y + 1.038, z, 0.052, 0.18, 1.08, frame])
  k.boxes.push([x, y + 1.11, z, 0.54, 0.075, 1.15, '#525b60', 0, 0, -face * 0.12])
}
bin(341.98, doorLevel(door.count), door.z + 2.28)
bin(328.3, shoreGrade(328.3, -47.44) + 0.04, -47.44)
const gateBinY = shoreGrade(328.2, -27.75) + 0.14
k.pave([328.2, -27.75, 0.64, 1.26], '#aaa9a6', gateBinY + 0.012, 0.22)
bin(328.2, gateBinY + 0.012, -27.75, 1)
detail.lamp(327.67, shoreGrade(327.67, -52.12), -52.12, 2.91)

function condenser(x: number, y: number, z: number, yaw: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  k.boxes.push([x, y, z, 0.83, 0.56, 0.34, '#cfcec6', yaw])
  for (const [r, d, color] of [[0.46, 0.18, '#686e70'], [0.36, 0.196, '#868c8d'], [0.12, 0.21, '#bdc1bf']] as const)
    k.cylinders.push([x + 0.09 * c + d * s, y, z - 0.09 * s + d * c, r, 0.023, r, color, yaw, Math.PI / 2])
}
for (let i = 0; i < 14; i++) {
  const z = -66 + i * 1.37
  if (Math.abs(z - door.z) < 2.52) continue
  k.boxes.push([342.958, sill + 1.68, z, 0.11, 2.31, 0.79, frame])
  k.glass.push([342.88, sill + 1.68, z, 0.064, 2.19, 0.69, '#55666c'])
  k.boxes.push([342.83, sill + 1.31, z, 0.062, 0.045, 0.76, frame])
  if (i % 3 === 1) {
    k.boxes.push([342.74, sill + 0.93, z, 0.062, 0.77, 0.76, frame, 0, 0, -0.38])
    k.glass.push([342.695, sill + 0.93, z, 0.041, 0.68, 0.68, '#77949e', 0, 0, -0.38])
  }
  if (i % 4 === 1 || i === 9) condenser(342.7, sill + 0.28, z, -Math.PI / 2)
}
for (let i = 0; i < 18; i++) {
  const x = core + (i - 3) * 70.7 / 22
  if (i % 2 === 0) condenser(x, 0.595, -81.3, Math.PI)
}
const metalwork = detail.geometry()
export function DormLakeApproach({ night }: { night: boolean }) {
  return (
    <group name="block-12-lake-approach">
      <mesh geometry={plaza} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#c0c1bd" repeat={[0.45, 0.45]} />
      </mesh>
      <mesh geometry={lane} receiveShadow>
        <CampusSurface id="dirty_concrete" color={night ? "#837d77" : "#c1beb5"} repeat={[0.19, 0.19]} />
      </mesh>
      {beds.map((geometry, i) => (
        <mesh key={i} geometry={geometry} receiveShadow>
          <CampusSurface id="leafy_grass" color="#557138" repeat={[0.58, 0.58]} />
        </mesh>
      ))}
      <mesh geometry={metalwork} castShadow receiveShadow><meshStandardMaterial vertexColors /></mesh>
      <StreetParking layout={parking} />
      <TreeStand plants={trees} limewash />
      <CampusSign position={[signX, level + 2.23, signZ - 0.06]} rotation={[0, Math.PI, 0]}
        fontSize={0.239} lineHeight={1.35} color="#ffffff">{'非机动车\n停放区域'}</CampusSign>
    </group>
  )
}
