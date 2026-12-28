import { WasteTransferStation } from './WasteTransferStation'
import { addRubbleWall, polylineCapGeometry, wallCapGeometry } from './rubble'
import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { chongdeSouthGrade, footway } from '../../../config/residenceGrade'
import {
  northFenceZ,
  northHedgeZ,
  northRoadEdge,
  northWallTop,
  northWallZ,
} from '../../../config/northCurve'
import { bankWallX, nwWallCurve, nwWallPoint, nwWallTangent } from '../../../config/sportsPlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { getRoundedBoxGeometry } from '../../../engine/schoolKit/geometry'
import { curveStrip, strip, surface } from '../../../service/landscapeGeometry'
import { clipPolygons2D } from '../../../service/planarGeometry'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { terrainService } from '../../../service/terrainService'

const roadZ = -83.6
const ground = (x: number, z: number) => terrainService.getHeight(x, z)
const roadTop = (x: number, z: number) => ground(x, z) + footway + 0.006
const cut = clipPolygons2D
function rectangle(x0: number, z0: number, x1: number, z1: number) {
  return strip(
    [
      [x0, z0],
      [x1, z0],
    ],
    [
      [x0, z1],
      [x1, z1],
    ],
  )
}
const loop = curveStrip(
  [
    [639, -105],
    [639, -87],
    [638.6, -80],
    [636.25, -69],
    [630, -38],
    [623, -5],
  ],
  8,
  0.48,
)
// Hand-built strip: polygon clipping of the curved north edge was tearing the asphalt.
const carriageway = (() => {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const xs: number[] = [467.2]
  for (let x = 449 + 22 * 0.85; x < 638.5; x += 0.85) xs.push(x)
  xs.push(639)
  const rows = 7
  for (const x of xs) {
    const zN = northRoadEdge(x),
      zS = roadZ - 2.7
    for (let r = 0; r <= rows; r++) {
      const z = zS + ((zN - zS) * r) / rows
      const blend = Math.max(0, Math.min(1, (-z - 94) / 11))
      pos.push(x, roadTop(x, z) + 0.035 - 0.036 * blend, z)
      uv.push(x * 0.17, -z * 0.17)
    }
  }
  const stride = rows + 1
  for (let i = 0; i < xs.length - 1; i++)
    for (let r = 0; r < rows; r++) {
      const a = i * stride + r
      idx.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1)
    }
  const geom = new BufferGeometry()
  geom.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geom.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geom.setIndex(idx)
  geom.computeVertexNormals()
  return geom
})()
const eastLoop = surface(
  [loop],
  (x, z) => roadTop(x, z),
  0.9,
)
// Continuous smooth polyline for the curved NW corner + west rubble retaining wall
// running from the south end of the north basketball courts (z = -51.0) around the
// rounded NW corner to join Chongde South Road's north wall at x = 467.2 (video 00:03–00:30).
const westCornerWallPts: [number, number][] = (() => {
  const pts: [number, number][] = []
  // Follow the table area to the tangent of the rounded corner.
  const westSteps = 20
  for (let i = 0; i < westSteps; i++) {
    const z = nwWallCurve.westSouthZ + ((nwWallCurve.p3[1] - nwWallCurve.westSouthZ) * i) / westSteps
    pts.push([bankWallX(z), z])
  }
  // Smooth rounded NW quarter-arc from p3 (460.8, -74.8) to p0 (467.2, northWallZ(467.2))
  const arcSteps = 14
  for (let i = 0; i <= arcSteps; i++) {
    const t = 1 - i / arcSteps
    pts.push(nwWallPoint(t))
  }
  return pts
})()

const northCap = mergeGeometries([
  polylineCapGeometry(westCornerWallPts, northWallTop, 0.78, 0.2),
  wallCapGeometry(467.2, 523.5, northWallZ, northWallTop, 0.74),
  wallCapGeometry(534.5, 612, northWallZ, northWallTop, 0.74),
])
const cornerWalk = curveStrip(
  [
    [548.73, -90.7],
    [548.75, -89.36],
    [549.06, -88.28],
    [549.8, -87.47],
    [550.82, -87.02],
    [552.15, -86.975],
  ],
  1.35,
  0.23,
)
const footwayPlan = cut(
  'union',
  rectangle(462, -87.65, 541.9, -86.3),
  rectangle(552, -87.65, 635, -86.3),
  cornerWalk,
)
const sidewalk = surface(
  footwayPlan,
  (x, z) => {
    const ramp = x < 552 && x > 548 ? Math.max(0, Math.min(1, (z + 90.7) / 3.45)) : 1
    return roadTop(x, z) + 0.014 + 0.065 * ramp
  },
  0.5,
)
const kerbWest = surface(
  [
    strip(
      [
        [462, -86.32],
        [541, -86.32],
      ],
      [
        [462, -86.15],
        [541, -86.15],
      ],
    ),
  ],
  (x) => roadTop(x, -86.3) + 0.085,
  0.36,
)
const kerbEast = surface(
  [
    strip(
      [
        [551.9, -86.32],
        [635, -86.32],
      ],
      [
        [551.9, -86.15],
        [635, -86.15],
      ],
    ),
  ],
  (x) => roadTop(x, -86.3) + 0.085,
  0.36,
)

const site = new Kit()
// Chongde South Road paint: dashed amber centre and white edge lines (starts east of Y-junction gore).
for (let x = 466; x <= 628; x += 2.35) {
  const y = roadTop(x, roadZ) + (x < 473 ? 0.052 : 0.012)
  site.slab([x, roadZ, 1.15, 0.13], '#d8b13a', y, 0.012)
  site.slab([x, roadZ - 2.35, 2.2, 0.11], '#eceae2', y, 0.012)
  site.slab([x, northRoadEdge(x) + 0.28, 2.2, 0.11], '#eceae2', y, 0.012)
}
const vergeTrees: Plant[] = []
const WALL_TOP = northWallTop
function wallBase(x: number, z?: number) {
  if (z !== undefined && z > -80.2) return Math.max(0.0, ground(x - 0.8, z) - 0.06)
  return Math.max(0.18, chongdeSouthGrade(x) + 0.02)
}
function addNorthWall(x1: number, x2: number, seed: number) {
  const step = 1.18
  let x = x1,
    i = 0
  while (x < x2 - 0.2) {
    const nx = Math.min(x2, x + step)
    addRubbleWall(
      site,
      {
        x1: x,
        z1: northWallZ(x),
        x2: nx,
        z2: northWallZ(nx),
        base: wallBase((x + nx) / 2),
        top: WALL_TOP,
        cap: false,
      },
      seed + i * 9,
    )
    x = nx
    i++
  }
}
// Curved NW corner + full-height west rubble retaining wall along the north basketball courts (video 00:03–00:30).
// Traversing south -> north -> east makes face = 1 face outward toward westRoad and the Y-junction.
for (let i = 0; i < westCornerWallPts.length - 1; i++) {
  const [x1, z1] = westCornerWallPts[i]
  const [x2, z2] = westCornerWallPts[i + 1]
  const mx = (x1 + x2) / 2,
    mz = (z1 + z2) / 2
  addRubbleWall(
    site,
    {
      x1,
      z1,
      x2,
      z2,
      base: wallBase(mx, mz),
      top: WALL_TOP,
      thick: 0.62,
      face: 1,
      cap: false,
    },
    31 + i * 11,
  )
}
// The stone coping ends flush against the charging wall, without a crosswise pier.
// Rubble retaining wall along Chongde South Road, opening at the north steps.
addNorthWall(467.2, 523.5, 11)
addNorthWall(534.5, 612, 17)
// Rounded east end where the wall dies into the slope.
site.cylinders.push([
  612.05,
  (wallBase(612) + WALL_TOP) / 2,
  northWallZ(612),
  0.62,
  WALL_TOP - wallBase(612),
  0.62,
  '#3f3b36',
])

// Tall white 5G telecom monopole with red band, radial base gussets & top sector antennas
// standing at the rounded NW corner OUTSIDE the wall inside the boxwood hedge (video 00:02–00:12).
// Note: as t goes 0->1 (east->south), tangent is (-X, +Z), so outward NW normal is (-poleTz, +poleTx).
const [poleWallX, poleWallZ] = nwWallPoint(0.35)
const [poleTx, poleTz] = nwWallTangent(0.35)
const poleX = poleWallX - poleTz * 1.05,
  poleZ = poleWallZ + poleTx * 1.05,
  poleY = Math.max(0.12, ground(poleX, poleZ))
site.cylinders.push([poleX, poleY + 8.4, poleZ, 0.36, 16.8, 0.36, '#eaebe6'])
site.cylinders.push([poleX, poleY + 0.32, poleZ, 0.58, 0.64, 0.58, '#e0e1dc'])
site.cylinders.push([poleX, poleY + 0.08, poleZ, 0.72, 0.16, 0.72, '#c8cac4'])
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4
  site.boxes.push([
    poleX + Math.cos(a) * 0.28,
    poleY + 0.34,
    poleZ + Math.sin(a) * 0.28,
    0.06,
    0.58,
    0.2,
    '#e4e5e0',
    -a,
  ])
}
site.cylinders.push([poleX, poleY + 1.52, poleZ, 0.39, 0.26, 0.39, '#c0272d'])
site.boxes.push([poleX - 0.26, poleY + 1.06, poleZ + 0.05, 0.22, 0.16, 0.14, '#e8e9e4'])
site.cylinders.push([poleX, poleY + 3.4, poleZ, 0.42, 0.08, 0.42, '#cfd1cc'])
site.cylinders.push([poleX, poleY + 9.2, poleZ, 0.38, 0.07, 0.38, '#cfd1cc'])
for (const s of [-1, 1]) {
  site.boxes.push([poleX + s * 0.26, poleY + 15.1, poleZ, 0.11, 1.02, 0.18, '#d9dad4'])
  site.boxes.push([poleX, poleY + 15.1, poleZ + s * 0.26, 0.18, 1.02, 0.11, '#d9dad4'])
}
site.cylinders.push([poleX, poleY + 15.9, poleZ, 0.26, 0.24, 0.26, '#d6d7d1'])
site.boxes.push([poleX, poleY + 16.6, poleZ, 0.74, 0.16, 0.08, '#ecece6'])

// Two white electrical/telecom utility cabinets hugging the west-facing curved corner wall
// immediately south of the 5G monopole, behind the clipped boxwood hedge (video 00:04–00:13).
const cabinetSpecs: {
  x: number
  z: number
  yaw: number
  w: number
  h: number
  d: number
  lid: boolean
  blueBig: boolean
}[] = [
  // Left/north cabinet (taller, blue high-voltage warning decal + lower louvers)
  { x: 460.58, z: -77.35, yaw: -0.22, w: 0.56, h: 1.76, d: 1.32, lid: false, blueBig: true },
  // Right/south cabinet (wider square transformer kiosk with overhanging rain lid)
  { x: 460.22, z: -74.72, yaw: -0.04, w: 0.68, h: 1.72, d: 1.66, lid: true, blueBig: false },
]
for (const cab of cabinetSpecs) {
  const cy = Math.max(0.12, ground(cab.x - 0.5, cab.z))
  const c = Math.cos(cab.yaw),
    s = Math.sin(cab.yaw)
  // Local (+u outward toward road = -X rotated by yaw, +v along wall = +Z rotated by yaw)
  const at = (u: number, v: number): [number, number] => [
    cab.x - u * c + v * s,
    cab.z + u * s + v * c,
  ]
  const put = (u: number, yOff: number, v: number, bw: number, bh: number, bd: number, col: string) => {
    const [px, pz] = at(u, v)
    site.boxes.push([px, cy + yOff, pz, bw, bh, bd, col, cab.yaw])
  }
  // Concrete plinth base behind hedge
  put(0, 0.24, 0, cab.w + 0.14, 0.48, cab.d + 0.14, '#a8aaa4')
  // Main cabinet shell
  put(0, 0.48 + cab.h / 2, 0, cab.w, cab.h, cab.d, '#e7e8e2')
  // Recessed double-door seams & perimeter frame on front (-X outward face)
  const f = cab.w / 2 + 0.014
  put(f, 0.48 + cab.h / 2, 0, 0.02, cab.h - 0.12, 0.025, '#b6b8b3')
  put(f, 0.48 + cab.h - 0.04, 0, 0.02, 0.03, cab.d - 0.06, '#cfd1cc')
  put(f, 0.52, 0, 0.02, 0.03, cab.d - 0.06, '#cfd1cc')
  for (const side of [-1, 1]) put(f, 0.48 + cab.h / 2, side * (cab.d / 2 - 0.04), 0.02, cab.h - 0.08, 0.03, '#cfd1cc')
  // Door handle
  put(f + 0.015, 0.48 + cab.h * 0.46, -0.08, 0.03, 0.16, 0.03, '#383b3d')
  if (cab.blueBig) {
    // Blue high-voltage warning decal on upper-right door + horizontal ventilation louvers below
    put(f + 0.012, 0.48 + cab.h * 0.72, cab.d * 0.24, 0.025, 0.42, 0.38, '#1d5da8')
    put(f + 0.022, 0.48 + cab.h * 0.68, cab.d * 0.24, 0.012, 0.12, 0.26, '#edf0f2')
    for (let i = 0; i < 6; i++)
      put(f + 0.01, 0.64 + i * 0.072, cab.d * 0.24, 0.02, 0.024, cab.d * 0.34, '#a6a9a4')
  } else {
    // Small blue label badge on upper-right door
    put(f + 0.012, 0.48 + cab.h * 0.76, cab.d * 0.26, 0.02, 0.14, 0.24, '#1d5da8')
  }
  if (cab.lid) {
    // Overhanging beveled rain roof cap
    put(0.02, 0.48 + cab.h + 0.05, 0, cab.w + 0.2, 0.1, cab.d + 0.22, '#dcddd7')
    put(0.02, 0.48 + cab.h + 0.11, 0, cab.w + 0.08, 0.04, cab.d + 0.1, '#cfd1cb')
  }
}
// Compact white AC outdoor condenser unit on steel stand tucked between the two cabinets (video 00:12).
{
  const ax = 460.28,
    az = -76.22,
    ay = Math.max(0.12, ground(ax - 0.5, az))
  site.boxes.push([ax, ay + 0.86, az, 0.34, 0.58, 0.62, '#e4e6e0', -0.1])
  site.cylinders.push([ax - 0.18, ay + 0.86, az - 0.08, 0.36, 0.04, 0.36, '#767a7c', -0.1, 0, Math.PI / 2])
  for (let i = 0; i < 5; i++)
    site.boxes.push([ax - 0.18, ay + 0.66 + i * 0.09, az + 0.14, 0.02, 0.025, 0.22, '#9fa3a0', -0.1])
  site.boxes.push([ax, ay + 0.54, az, 0.4, 0.05, 0.68, '#a6a8a3', -0.1])
  for (const s of [-1, 1]) site.boxes.push([ax, ay + 0.27, az + s * 0.24, 0.05, 0.52, 0.05, '#8e928f'])
}

// Continuous clipped boxwood hedge + low concrete planter curb hugging the curved NW corner
// and running all along the base of the west rubble retaining wall to z = -51.0 (video 00:04–00:26).
for (let i = 0; i < westCornerWallPts.length - 1; i++) {
  const [x1, z1] = westCornerWallPts[i]
  const [x2, z2] = westCornerWallPts[i + 1]
  const segLen = Math.hypot(x2 - x1, z2 - z1)
  const steps = Math.max(1, Math.ceil(segLen / 0.48))
  const nx = (z2 - z1) / (segLen || 1)
  const nz = -(x2 - x1) / (segLen || 1)
  const yaw = Math.atan2(x2 - x1, z2 - z1)
  for (let s = 0; s < steps; s++) {
    const t = (s + 0.5) / steps
    const wx = x1 + (x2 - x1) * t
    const wz = z1 + (z2 - z1) * t
    // Offset outward slightly further in front of the two cabinets so the hedge runs cleanly in front of them
    const nearCab = wz > -78.5 && wz < -73.4
    const hedgeOff = nearCab ? 1.05 : 0.72
    const hx = wx + nx * hedgeOff
    const hz = wz + nz * hedgeOff
    const hy = Math.max(0.08, ground(hx, hz))
    const idx = i * 7 + s
    site.foliage.push([
      hx,
      hy + 0.36,
      hz,
      0.72,
      0.66,
      0.74,
      idx % 2 ? '#2f4e29' : '#3d5f33',
    ])
    site.foliage.push([
      hx + nx * 0.14,
      hy + 0.28,
      hz + nz * 0.14,
      0.56,
      0.5,
      0.58,
      idx % 2 ? '#3a5b2e' : '#2c4926',
    ])
    // Low concrete edging curb along the outer front of the hedge bed
    const cx = wx + nx * (hedgeOff + 0.44)
    const cz = wz + nz * (hedgeOff + 0.44)
    site.boxes.push([cx, hy + 0.14, cz, 0.16, 0.26, segLen / steps + 0.08, '#9fa29c', yaw])
  }
}

// Lush trailing ivy curtain clinging to the southern half of the west rubble wall (video 00:20–00:25).
for (let z = -64.5; z <= -51.8; z += 0.62) {
  const cluster = Math.sin(z * 0.45) * 0.5 + 0.5
  const ivyDepth = 0.6 + 1.8 * cluster * (z > -60 ? 1.0 : 0.45)
  const wx = bankWallX(z) - 0.37
  const rows = Math.max(2, Math.round(ivyDepth / 0.42))
  for (let r = 0; r < rows; r++) {
    const jitter = Math.sin(z * 3.7 + r * 5.1) * 0.14
    const py = WALL_TOP - 0.28 - r * 0.42 + jitter * 0.4
    const tone = ['#38572c', '#456835', '#2d4924', '#4f713b'][Math.abs(Math.round(z * 4 + r)) % 4]
    site.foliage.push([wx - (r % 2) * 0.06, py, z + jitter, 0.24, 0.38, 0.58, tone])
  }
}

// Slender bamboo & winter shrub screen tucked behind the coping along the curved NW + west crest (video 00:12–00:24).
for (let i = 0; i < westCornerWallPts.length - 1; i++) {
  const [x1, z1] = westCornerWallPts[i]
  const [x2, z2] = westCornerWallPts[i + 1]
  const segLen = Math.hypot(x2 - x1, z2 - z1)
  const nx = (z2 - z1) / (segLen || 1)
  const nz = -(x2 - x1) / (segLen || 1)
  const jitterAlong = Math.sin(i * 4.3) * 0.18
  const mx = (x1 + x2) / 2 - nx * (0.52 + Math.abs(Math.cos(i * 2.7)) * 0.16) + ((x2 - x1) / (segLen || 1)) * jitterAlong
  const mz = (z1 + z2) / 2 - nz * (0.52 + Math.abs(Math.cos(i * 2.7)) * 0.16) + ((z2 - z1) / (segLen || 1)) * jitterAlong
  const palette = ['#566d3e', '#657a46', '#4a6235', '#6e814d', '#5c7242', '#758754']
  const pick = palette[i % palette.length]
  const hScale = 0.55 + Math.abs(Math.sin(i * 2.41)) * 0.58
  site.foliage.push([mx, WALL_TOP + 0.35 + hScale * 0.3, mz, 0.56 + (i % 3) * 0.1, hScale, 0.48 + ((i + 1) % 3) * 0.1, pick])
  if (i % 3 !== 1)
    site.foliage.push([
      mx - nx * 0.16,
      WALL_TOP + 0.52 + hScale * 0.38,
      mz - nz * 0.16,
      0.42,
      0.62 + (i % 2) * 0.25,
      0.38,
      palette[(i + 2) % palette.length],
    ])
}

// Clipped boxwood hedge at the north wall base along Chongde South Road, interrupted at the north steps.
for (let x = 467.3; x <= 610.6; x += 0.42) {
  if (x > 522.6 && x < 535.4) continue
  const z = northHedgeZ(x)
  const y = ground(x, z)
  site.foliage.push([
    x,
    y + 0.42,
    z,
    0.86,
    0.78,
    0.58,
    Math.round(x / 0.42) % 2 ? '#2f4c28' : '#3d5c32',
  ])
  site.foliage.push([
    x + 0.16,
    y + 0.34,
    z - 0.12,
    0.7,
    0.58,
    0.48,
    Math.round(x / 0.42) % 2 ? '#3a5a2e' : '#2c4826',
  ])
}
// Bamboo and shrub row between the cap and the fence on the north terrace crest.
for (let x = 467.4; x <= 609.4; x += 0.98) {
  if (x > 522.8 && x < 535.2) continue
  const jitter = Math.sin(x * 2.7) * 0.06
  const palette = ['#456132', '#53703a', '#3d5a2e', '#5f7a42', '#6b8450', '#4a6b35']
  const pick = palette[Math.abs(Math.round(x * 3.1)) % palette.length]
  site.foliage.push([x, 4.38 + jitter, northFenceZ(x) - 0.12, 0.72, 1.05, 0.4, pick])
  if (Math.abs(Math.sin(x * 1.9)) > 0.45)
    site.foliage.push([
      x + 0.34,
      4.64,
      northFenceZ(x),
      0.5,
      0.78,
      0.32,
      palette[(Math.abs(Math.round(x * 5)) + 2) % 6],
    ])
}

for (const [x, z] of [
  [538, -89.3],
  [550.0, -88.98],
  [627.1, -89.45],
  [632.21, -90.35],
  [632.6, -78.5],
]) {
  const y = ground(x, z)
  vergeTrees.push([x, y, z, 6.6 + 0.72 * Math.cos(x), 4.05, z])
}
// Parking booth, barrier and transverse drain on the descending road (reference image).
const boothX = 548.4,
  boothZ = -87.05,
  boothY = ground(boothX, boothZ)
site.boxes.push([boothX, boothY + 1.22, boothZ, 2.55, 2.28, 2.35, '#e4ddd0'])
site.boxes.push([boothX, boothY + 2.48, boothZ, 2.95, 0.16, 2.75, '#3a4146'])
site.boxes.push([boothX, boothY + 2.62, boothZ, 2.7, 0.12, 2.5, '#4a4036'])
site.boxes.push([boothX - 1.22, boothY + 1.28, boothZ + 0.15, 0.08, 1.15, 1.05, '#2c3940'])
site.boxes.push([boothX + 0.15, boothY + 1.05, boothZ + 1.2, 0.85, 1.7, 0.06, '#d8d2c6'])
site.boxes.push([boothX + 1.7, boothY + 1.45, boothZ + 0.35, 0.07, 1.55, 0.07, '#d5d8d4'])
site.boxes.push([boothX + 2.85, boothY + 2.05, boothZ + 0.35, 2.3, 0.07, 0.07, '#eceee8'])
site.boxes.push([boothX - 0.2, boothY + 2.15, boothZ - 1.35, 0.78, 0.78, 0.06, '#1d5aa8'])
site.cylinders.push([boothX + 4.6, boothY + 4.6, boothZ + 0.4, 0.16, 9.2, 0.16, '#e6e7e2'])
const drainX = 556.2,
  drainY = roadTop(drainX, -83.6)
site.boxes.push([drainX, drainY + 0.01, -83.6, 0.42, 0.03, 5.4, '#3f4442'])
const drains: BufferGeometry[] = []
for (let i = -12; i <= 12; i++)
  drains.push(new BoxGeometry(0.34, 0.016, 0.07).translate(drainX, drainY + 0.03, -83.6 + i * 0.2))
for (const x of [470, 487, 504, 520, 538, 555, 572, 588, 605, 619]) {
  const y = roadTop(x, -81.3),
    z = -81.3
  site.boxes.push([x, y + 0.003, z, 0.86, 0.019, 0.38, '#474b49'])
  for (let i = -7; i <= 7; i++)
    drains.push(new BoxGeometry(0.023, 0.013, 0.32).translate(x + i * 0.053, y + 0.02, z))
}
// Swanneck lamp poles with a continuous tubular elbow and cast base sleeves.
const lamps: BufferGeometry[] = []
for (const x of [474, 494, 514, 538, 558, 578, 598, 618]) {
  const z = -87.44,
    y = ground(x, z) + 0.14
  const points = [
    [0, 0],
    [0, 0.15],
    [0, 3.7],
    [0.06, 4.36],
    [0.28, 4.83],
    [0.74, 5.13],
    [1.21, 5.25],
  ].map(([dz, dy]) => new Vector3(x, y + dy, z + dz))
  lamps.push(new TubeGeometry(new CatmullRomCurve3(points), 32, 0.053, 9, false))
  lamps.push(
    getRoundedBoxGeometry(0.3, 0.082, 0.54, 0.032, 2)
      .clone()
      .translate(x, y + 5.27, z + 1.37),
  )
  site.cylinders.push([x, y + 0.31, z, 0.163, 0.62, 0.163, '#bdc0bb'])
}
const iron = mergeGeometries(drains)
const poles = mergeGeometries(lamps.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)))

// Follow the outside verge from the north return to the sports field bend.
const boundary = new CatmullRomCurve3([
  new Vector3(584, 0, -224),
  new Vector3(620, 0, -224),
  new Vector3(639.2, 0, -224),
  new Vector3(644.45, 0, -222.7),
  new Vector3(645.15, 0, -216.8),
  new Vector3(645.15, 0, -183),
  new Vector3(644.8, 0, -143),
  new Vector3(644.2, 0, -105),
  new Vector3(644.25, 0, -92.5),
  new Vector3(643.8, 0, -83),
  new Vector3(642.6, 0, -75.8),
  new Vector3(640.4, 0, -69.2),
  new Vector3(639.6, 0, -65),
])
const cutStone: BufferGeometry[] = [],
  concrete: BufferGeometry[] = []
const wallPanels = Math.ceil(boundary.getLength() / 5.1)
for (let i = 0; i <= wallPanels; i++) {
  const t = i / wallPanels,
    p = boundary.getPointAt(t),
    y = ground(p.x, p.z)
  concrete.push(
    getRoundedBoxGeometry(0.52, 2.88, 0.57, 0.04, 1)
      .clone()
      .translate(p.x, y + 1.35, p.z),
  )
  cutStone.push(
    getRoundedBoxGeometry(0.71, 0.14, 0.73, 0.047, 2)
      .clone()
      .translate(p.x, y + 2.82, p.z),
  )
}
for (let i = 0; i < wallPanels; i++) {
  const a = boundary.getPointAt(i / wallPanels)
  const b = boundary.getPointAt((i + 1) / wallPanels)
  const mid = a.clone().lerp(b, 0.5)
  const y = ground(mid.x, mid.z)
  const len = a.distanceTo(b)
  const yaw = Math.atan2(b.x - a.x, b.z - a.z)
  for (const [width, height, base, material] of [
    [0.32, 2.61, y - 0.13, concrete],
    [0.41, 0.32, y - 0.11, cutStone],
    [0.45, 0.11, y + 2.48, cutStone],
  ] as const) {
    material.push(
      getRoundedBoxGeometry(width, height, len + 0.07, 0.03, 1)
        .clone()
        .rotateY(yaw)
        .translate(mid.x, base + height / 2, mid.z),
    )
  }
}
const boundaryBody = mergeGeometries(concrete),
  caps = mergeGeometries(cutStone)

export function TrackApartmentRoad() {
  return (
    <group name="track-apartment-road">
      <mesh geometry={carriageway} receiveShadow>
        <CampusSurface id="asphalt_02" color="#6d726e" repeat={[0.17, 0.17]} double />
      </mesh>
      <mesh geometry={eastLoop} receiveShadow>
        <CampusSurface id="asphalt_02" color="#6d726e" repeat={[0.17, 0.17]} double />
      </mesh>
      <mesh geometry={northCap} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} metalness={0.02} />
      </mesh>
      <mesh geometry={sidewalk} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#8c9090" repeat={[1.04, 1.04]} double />
      </mesh>
      <mesh geometry={kerbWest} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#8c8f86" repeat={[0.48, 0.48]} double />
      </mesh>
      <mesh geometry={kerbEast} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#8c8f86" repeat={[0.48, 0.48]} double />
      </mesh>
      <TreeStand plants={vergeTrees} limewash />
      <mesh geometry={boundaryBody} castShadow receiveShadow>
        <CampusSurface id="beige_wall_001" color="#d6d3c7" repeat={[2.2, 0.56]} />
      </mesh>
      <mesh geometry={caps} castShadow receiveShadow>
        <CampusSurface id="concrete_pavement" color="#999b8c" repeat={[0.65, 0.65]} />
      </mesh>
      <WasteTransferStation />
      <mesh geometry={iron}>
        <meshStandardMaterial color="#727970" roughness={0.62} metalness={0.36} />
      </mesh>
      <mesh geometry={poles}>
        <meshStandardMaterial color="#e1e3db" roughness={0.54} metalness={0.22} />
      </mesh>
      <SiteKit kit={site} />
    </group>
  )
}
