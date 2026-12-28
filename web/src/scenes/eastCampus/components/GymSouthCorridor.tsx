import { useEffect, useMemo } from 'react'
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  RepeatWrapping,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Point } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { getRoundedBoxGeometry } from '../../../engine/schoolKit/geometry'
import { strip, surface } from '../../../service/landscapeGeometry'
import { terrainService } from '../../../service/terrainService'

const ground = (x: number, z: number) => terrainService.getHeight(x, z)
const roadY = (x: number, z: number) => ground(x, z) + 0.105

function norm(g: BufferGeometry): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g
  if (!out.getAttribute('normal')) out.computeVertexNormals()
  if (out.getAttribute('uv')) out.deleteAttribute('uv')
  return out
}

function addCurb(points: Point[], width = 0.22, height = 0.15, lift = 0.105): BufferGeometry {
  const pos: number[] = [],
    idx: number[] = []
  const half = width / 2,
    cham = 0.03
  const rings: number[][] = []
  const push = (x: number, y: number, z: number) => {
    pos.push(x, y, z)
    return pos.length / 3 - 1
  }
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i]
    const prev = points[Math.max(0, i - 1)]
    const next = points[Math.min(points.length - 1, i + 1)]
    const dx = next[0] - prev[0],
      dz = next[1] - prev[1]
    const len = Math.hypot(dx, dz) || 1
    const nx = -dz / len,
      nz = dx / len
    const y0 = ground(x, z) + lift - 0.04
    const y1 = ground(x, z) + lift + height - cham
    const y2 = ground(x, z) + lift + height
    rings.push([
      push(x - nx * half, y0, z - nz * half),
      push(x + nx * half, y0, z + nz * half),
      push(x + nx * half, y1, z + nz * half),
      push(x + nx * (half - cham), y2, z + nz * (half - cham)),
      push(x - nx * (half - cham), y2, z - nz * (half - cham)),
      push(x - nx * half, y1, z - nz * half),
    ])
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i],
      b = rings[i + 1]
    for (let j = 0; j < 6; j++) {
      const n = (j + 1) % 6
      idx.push(a[j], b[j], a[n], a[n], b[j], b[n])
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return norm(g)
}

// Perforated green-and-gray concrete grass-paver grid (植草砖停车位, video 3 00:00–00:07 & 00:11–00:12)
function grassPaverTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const c = canvas.getContext('2d')!
  c.fillStyle = '#9aa09a'
  c.fillRect(0, 0, 128, 128)
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const shade = (r * 3 + col * 5) % 3
      c.fillStyle = shade === 0 ? '#4e733b' : shade === 1 ? '#5c8144' : '#456835'
      c.fillRect(col * 32 + 5, r * 32 + 5, 22, 22)
    }
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.repeat.set(1.8, 1.8)
  tex.anisotropy = 4
  return tex
}

// === 1. Brushed Concrete Road Deck Along z = 109 (x = 388 .. 473, video 3 00:00–00:12) ===
const gymSouthConcreteRoad = (() => {
  const xs = Array.from({ length: 44 }, (_, i) => 388.0 + (85.0 * i) / 43)
  const north: Point[] = xs.map((x) => [x, 105.45])
  const south: Point[] = xs.map((x) => [x, 112.75])
  return surface([strip(north, south)], (x, z) => roadY(x, z) + 0.008, 1.0)
})()

// === 2. North Stone-Tiled Sidewalk Along Gymnasium South Frontage (z = 103.7 .. 105.45, video 3 00:00–00:12) ===
const northTiledWalk = (() => {
  const xs = Array.from({ length: 40 }, (_, i) => 394.5 + (76.6 * i) / 39)
  const a: Point[] = xs.map((x) => [x, 103.75])
  const b: Point[] = xs.map((x) => [x, 105.45])
  return surface([strip(a, b)], (x, z) => roadY(x, z) + 0.135, 0.85)
})()

// === 3. Two Perforated Grass-Paver Parking Bays (植草砖) Between Sidewalk & Gymnasium South Facade ===
const grassPaverBays = (() => {
  const makeBay = (x0: number, x1: number) =>
    strip(
      [
        [x0, 101.2],
        [x1, 101.2],
      ],
      [
        [x0, 103.75],
        [x1, 103.75],
      ],
    )
  // East bay (x = 442.5..457.5) & West bay (x = 407.5..422.5) flanking the central entrance ramp
  return surface([makeBay(442.5, 457.5), makeBay(407.5, 422.5)], (x, z) => roadY(x, z) + 0.145, 0.75)
})()

// Recessed flat Gymnasium south entrance courtyard (x = 426.2 .. 442.0, z = 101.0 .. 103.35) sitting ~0.88 m
// BELOW the high west terrace (1.96 m), flush with the lower east ramp foot (video 3 00:09–00:12).
const COURT_Y = 1.22

const recessedCourtyard = (() => {
  const poly = strip(
    [
      [426.2, 101.0],
      [442.2, 101.0],
    ],
    [
      [426.2, 103.35],
      [442.2, 103.35],
    ],
  )
  return surface([poly], () => COURT_Y, 0.75)
})()

// Long smooth sloped concrete access ramp descending eastward along the sidewalk edge from the high west
// sidewalk (x = 422.5, y ≈ 2.10 m) down to the recessed courtyard floor (x = 442.0, y = 1.22 m) (video 3 00:09–00:12).
const centralEntryRamp = (() => {
  const xs = Array.from({ length: 18 }, (_, i) => 422.5 + (19.5 * i) / 17)
  const north: Point[] = xs.map((x) => [x, 103.3])
  const south: Point[] = xs.map((x) => [x, 104.45])
  return surface(
    [strip(north, south)],
    (x) => {
      const t = Math.max(0, Math.min(1, (x - 422.5) / (442.0 - 422.5)))
      const highY = roadY(422.5, 104.5) + 0.135
      return highY + (COURT_Y - highY) * t
    },
    0.75,
  )
})()

// Tapered gray concrete retaining wall + light-gray stone coping separating the recessed courtyard (y = 1.22 m)
// from the high west planter/SUV terrace (x = 426.2, ~0.88 m tall right behind the dual trash bins!) and
// tapering smoothly along the south edge of the concrete ramp down to flush at x = 442.0 (video 3 00:10–00:12).
const rampRetainingWalls = (() => {
  const parts: BufferGeometry[] = []
  const highY = roadY(422.5, 104.5) + 0.135
  // 1. West vertical retaining wall behind the dual trash bins (x = 426.15, z = 101.0 .. 103.35)
  {
    const h = highY - COURT_Y + 0.08
    parts.push(norm(getRoundedBoxGeometry(0.24, h, 2.45, 0.02, 1).clone().translate(426.15, COURT_Y + h / 2 - 0.04, 102.2)))
    parts.push(norm(getRoundedBoxGeometry(0.32, 0.08, 2.52, 0.02, 1).clone().translate(426.15, highY + 0.06, 102.2)))
  }
  // 2. Tapered retaining curb along the north lip of the sloped ramp (z = 103.3, x = 426.15 .. 442.0)
  {
    const pos: number[] = [],
      idx: number[] = []
    const steps = 16
    let prev: number | null = null
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const x = 426.15 + (442.0 - 426.15) * t
      const rampT = Math.max(0, Math.min(1, (x - 422.5) / (442.0 - 422.5)))
      const top = Math.max(COURT_Y + 0.06, highY + (COURT_Y - highY) * rampT + 0.05)
      const base = COURT_Y - 0.06
      const z = 103.3
      const bi = pos.length / 3
      pos.push(
        x,
        base,
        z - 0.12,
        x,
        base,
        z + 0.12,
        x,
        top,
        z + 0.12,
        x,
        top,
        z - 0.12,
      )
      if (prev !== null) {
        for (let k = 0; k < 4; k++) {
          const n = (k + 1) % 4
          idx.push(prev + k, bi + k, bi + n, prev + k, bi + n, prev + n)
        }
      }
      prev = bi
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    parts.push(norm(g))
  }
  return mergeGeometries(parts)
})()

// === 4. Chamfered Granite Curbs Along Both Sides of the z = 109 Road ===
const gymSouthCurbs = (() => {
  const northPts: Point[] = Array.from({ length: 40 }, (_, i) => [394.5 + (76.6 * i) / 39, 105.45])
  const southPts: Point[] = Array.from({ length: 40 }, (_, i) => [391.5 + (79.5 * i) / 39, 112.8])
  return mergeGeometries([addCurb(northPts), addCurb(southPts)])
})()

// === 5. Weathered Concrete/Brick Hillside Retaining Wall on the South Side (z = 114.65, x = 391..470, video 3 00:00–00:01) ===
const southRetainingWall = (() => {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const steps = 40
  let prev: number | null = null
  for (let i = 0; i <= steps; i++) {
    const x = 391.5 + (78.5 * i) / steps
    const z = 114.65
    const base = ground(x, z) - 0.15
    const h = 2.65
    const top = base + h
    const baseIdx = pos.length / 3
    const prof: [number, number, number][] = [
      [-0.22, base, 0],
      [0.22, base, 0.4],
      [0.2, top, h + 0.4],
      [-0.22, top, h + 0.8],
    ]
    for (const [dz, py, v] of prof) {
      pos.push(x, py, z + dz)
      uv.push((x - 391.5) * 0.25, v * 0.35)
    }
    if (prev !== null) {
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4
        idx.push(prev + k, baseIdx + k, baseIdx + n, prev + k, baseIdx + n, prev + n)
      }
    }
    prev = baseIdx
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
})()

// === 6. Sleek Curved White Swan-Neck Street Lamps Along North Sidewalk (video 3 00:00–00:11) ===
const gymSouthLamps = (() => {
  const parts: BufferGeometry[] = []
  for (const x of [462.5, 446.0, 429.5, 413.0, 396.5]) {
    const z = 105.1
    const y = roadY(x, z) + 0.135
    const pts = [
      [0, 0],
      [0, 0.3],
      [0, 4.4],
      [0.12, 5.1],
      [0.52, 5.55],
      [1.18, 5.75],
    ].map(([dz, dy]) => new Vector3(x, y + dy, z + dz))
    parts.push(norm(new TubeGeometry(new CatmullRomCurve3(pts), 24, 0.055, 8, false)))
    parts.push(norm(new CylinderGeometry(0.085, 0.11, 0.62, 10).translate(x, y + 0.31, z)))
    parts.push(norm(getRoundedBoxGeometry(0.28, 0.09, 0.56, 0.03, 2).clone().translate(x, y + 5.76, z + 1.35)))
  }
  return mergeGeometries(parts)
})()

// === 7. Street Furniture, Speed Bump, Shrub/Bamboo Planters, AC Units, Bins, Hydrant & Scooters ===
const gymSouthParking = new Parking()
const k = gymSouthParking.pieces
const corridorTrees: Plant[] = []

// Black-and-yellow rubber speed bump (减速带) across the road near the east entry (x = 466.5, z = 109, video 3 00:00)
for (let z = 105.8; z <= 112.4; z += 0.55) {
  const sy = roadY(466.5, z) + 0.025
  const yellow = Math.round((z - 105.8) / 0.55) % 2 === 0
  k.boxes.push([466.5, sy, z, 0.34, 0.052, 0.52, yellow ? '#dfc03a' : '#26292d'])
}

// Subtle longitudinal poured-concrete road expansion seam & gutter storm drain grates + circular manhole covers (video 3 00:00–00:08)
for (let x = 394; x <= 470; x += 6) {
  k.slab([x, 109.1, 6.0, 0.024], '#7e8386', roadY(x, 109.1) + 0.014, 0.008)
}
for (const gx of [458.5, 444.0, 428.5, 412.0, 398.0]) {
  const gy = roadY(gx, 105.8)
  k.boxes.push([gx, gy + 0.01, 105.8, 0.72, 0.024, 0.42, '#3d4145'])
  for (let i = -3; i <= 3; i++) k.boxes.push([gx + i * 0.09, gy + 0.024, 105.8, 0.035, 0.012, 0.34, '#666b70'])
  k.disk(gx - 2.2, 104.6, 0.34, roadY(gx - 2.2, 104.6) + 0.145, '#595e62')
}

// White parking stall lines inside both grass-paver bays
for (const bayX of [442.5, 407.5]) {
  for (let i = 0; i <= 5; i++) {
    const lx = bayX + i * 3.0
    k.slab([lx, 102.48, 0.08, 2.45], '#ecebe3', roadY(lx, 102.48) + 0.16, 0.012)
  }
}

// Curbed evergreen shrub & bamboo planters framing the grass-paver bays & south entrance (video 3 00:02–00:12)
const planterBoxes: [number, number, number, number][] = [
  [458.2, 464.5, 101.4, 103.65], // East of east parking bay (lower east grade)
  [422.5, 426.0, 101.4, 103.3], // High west terrace planter directly behind the retaining wall & dual trash bins
  [400.5, 407.2, 101.4, 103.65], // West of west parking bay (high west grade)
]
for (const [x0, x1, z0, z1] of planterBoxes) {
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    w = x1 - x0,
    d = z1 - z0
  const py = x0 >= 422 && x1 <= 426.1 ? roadY(422.5, 104.5) + 0.14 : roadY(cx, cz) + 0.14
  // Low stone planter edging
  k.boxes.push([cx, py + 0.08, z1, w, 0.18, 0.14, '#aeb1ab'])
  k.boxes.push([x0, py + 0.08, cz, 0.14, 0.18, d, '#aeb1ab'])
  k.boxes.push([x1, py + 0.08, cz, 0.14, 0.18, d, '#aeb1ab'])
  // Dense clipped low evergreen shrub carpet + rounded boxwood domes + slender bamboo clusters
  const cols = Math.max(2, Math.round(w / 0.72))
  for (let i = 0; i < cols; i++) {
    const px = x0 + 0.35 + ((w - 0.7) * i) / Math.max(1, cols - 1)
    k.foliage.push([px, py + 0.34, z1 - 0.48, 0.72, 0.56, 0.72, i % 2 ? '#395a2e' : '#466a35'])
    // Slender bamboo culms & feathery foliage hugging the Gymnasium base wall (video 3 00:03–00:12)
    k.foliage.push([px, py + 1.18, z0 + 0.35, 0.54, 1.48, 0.48, i % 2 ? '#4d6f38' : '#5b7e42'])
  }
  k.foliage.push([cx, py + 0.58, cz + 0.1, 0.92, 0.72, 0.88, '#325027'])
}

// Red fire hydrant at east shrub planter (video 3 00:02–00:03)
{
  const hx = 458.6,
    hz = 102.6,
    hy = roadY(hx, hz) + 0.14
  k.cylinders.push([hx, hy + 0.36, hz, 0.2, 0.68, 0.2, '#c82d28'])
  k.cylinders.push([hx, hy + 0.72, hz, 0.24, 0.1, 0.24, '#ae231f'])
}

// Central RECESSED Gymnasium south entrance courtyard details (sitting on COURT_Y = 1.22 m, ~0.88 m below the
// high west planter/SUV terrace): dual sorting trash bins flush against the 0.88 m retaining wall, bamboo clump,
// wall AC outdoor units, 2 parked scooters & dark courtyard garden lamps (video 3 00:09–00:12).
{
  const cy = COURT_Y
  // Dual sorting trash bin tucked right against the 0.88 m west retaining wall (x = 426.6, top flush with wall coping!)
  k.boxes.push([426.62, cy + 0.46, 102.85, 0.48, 0.9, 0.94, '#3a3f44'])
  k.boxes.push([426.88, cy + 0.46, 102.85, 0.04, 0.68, 0.82, '#b8bcb9'])
  // Tall bamboo clump growing out of the lower courtyard corner right beside the trash bins (video 3 00:11–00:12)
  for (let i = 0; i < 5; i++) {
    k.foliage.push([427.1 + (i % 2) * 0.45, cy + 1.45 + (i % 3) * 0.4, 101.6 + i * 0.28, 0.48, 1.85, 0.46, i % 2 ? '#4d6f38' : '#5e8144'])
  }
  // Two white outdoor AC condenser units resting on the recessed courtyard against the dark stone colonnade
  for (const ax of [430.2, 431.8]) {
    k.boxes.push([ax, cy + 0.38, 101.4, 0.82, 0.66, 0.36, '#e2e4de'])
    k.boxes.push([ax, cy + 0.38, 101.6, 0.44, 0.44, 0.03, '#6e7376'])
  }
  // Two scooters parked neatly in the recessed courtyard near the colonnade (video 3 00:09–00:12)
  gymSouthParking.scooter(428.6, cy + 0.01, 101.85, Math.PI * 0.28, 14)
  gymSouthParking.scooter(429.4, cy + 0.01, 101.9, Math.PI * 0.18, 23)
  // Dark-bronze courtyard garden post lamps flanking the recessed entrance
  for (const lx of [426.0, 439.2]) {
    const ly = lx < 427 ? roadY(422.5, 104.5) + 0.14 : cy
    k.cylinders.push([lx, ly + 1.5, 101.8, 0.08, 3.0, 0.08, '#2b3034'])
    k.boxes.push([lx, ly + 3.12, 101.8, 0.26, 0.3, 0.26, '#f2e8cc'])
    k.boxes.push([lx, ly + 3.3, 101.8, 0.38, 0.06, 0.38, '#25292d'])
  }
}

// White-washed deciduous trees along the north planters (video 3 00:02–00:12)
for (const tx of [461.2, 424.3, 403.8]) {
  const ty = tx > 420 && tx < 426 ? roadY(422.5, 104.5) + 0.14 : roadY(tx, 103.1) + 0.14
  corridorTrees.push([tx, ty, 103.1, 7.2 + 0.4 * Math.sin(tx), 3.8, tx])
}

// South side of the road: lush continuous dark-green hedge strip + slender white-trunk trees + ivy on retaining wall (video 3 00:00–00:01)
for (let x = 392.0; x <= 469.5; x += 0.85) {
  const hy = ground(x, 113.55)
  k.foliage.push([x, hy + 0.42, 113.55, 0.96, 0.76, 0.92, Math.round(x) % 2 ? '#2f4e28' : '#3d5f32'])
  // Trailing vines hanging from top of retaining wall
  if (Math.round(x) % 3 === 0) {
    k.foliage.push([x, hy + 2.15, 114.35, 0.65, 1.05, 0.28, '#466135'])
  }
}
for (let x = 395.5; x <= 467.5; x += 5.5) {
  const ty = ground(x, 113.9)
  corridorTrees.push([x, ty, 113.9, 4.6 + 0.5 * Math.cos(x), 2.2, x * 0.7])
}

// Parked cars in the two grass-paver bays (matching video 3: silver-white EV hatchback on east bay, white SUV + dark sedan on west bay)
const gymSouthCars: Vehicle[] = [
  { x: 451.5, y: roadY(451.5, 102.45) + 0.145, z: 102.45, yaw: Math.PI / 2, color: '#dfe3e6' },
  { x: 418.2, y: roadY(418.2, 102.45) + 0.145, z: 102.45, yaw: Math.PI / 2, color: '#f0efea' },
  { x: 412.2, y: roadY(412.2, 102.45) + 0.145, z: 102.45, yaw: -Math.PI / 2, color: '#2b3036' },
]

export function GymSouthCorridor() {
  const paverMap = useMemo(grassPaverTexture, [])
  useEffect(() => () => paverMap.dispose(), [paverMap])

  return (
    <group name="gym-south-corridor">
      <mesh geometry={gymSouthConcreteRoad} receiveShadow>
        <CampusSurface id="dirty_concrete" color="#b2b5b1" repeat={[0.16, 0.16]} double />
      </mesh>
      <mesh geometry={northTiledWalk} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#939796" repeat={[1.05, 1.05]} double />
      </mesh>
      <mesh geometry={grassPaverBays} receiveShadow>
        <meshStandardMaterial map={paverMap} roughness={0.88} metalness={0.02} side={DoubleSide} />
      </mesh>
      <mesh geometry={recessedCourtyard} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#a5a9a6" repeat={[0.95, 0.95]} double />
      </mesh>
      <mesh geometry={centralEntryRamp} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#b2b5b2" repeat={[0.45, 0.45]} double />
      </mesh>
      <mesh geometry={rampRetainingWalls} castShadow receiveShadow>
        <meshStandardMaterial color="#919596" roughness={0.86} metalness={0.02} side={DoubleSide} />
      </mesh>
      <mesh geometry={gymSouthCurbs} castShadow receiveShadow>
        <meshStandardMaterial color="#b4b6b0" roughness={0.84} metalness={0.02} side={DoubleSide} />
      </mesh>
      <mesh geometry={southRetainingWall} castShadow receiveShadow>
        <CampusSurface id="dirty_concrete" color="#bfb8aa" repeat={[0.45, 0.45]} double />
      </mesh>
      <mesh geometry={gymSouthLamps} castShadow>
        <meshStandardMaterial color="#e6e8e1" roughness={0.5} metalness={0.25} />
      </mesh>
      <StreetParking layout={gymSouthParking} />
      <TreeStand plants={corridorTrees} limewash />
      <ParkedCars cars={gymSouthCars} isNight={false} />
    </group>
  )
}
