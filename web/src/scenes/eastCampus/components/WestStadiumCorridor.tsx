import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { approachSection, courtStart, shopStart, stadiumApproach } from '../../../config/residenceGrade'
import { northRoadEdge } from '../../../config/northCurve'
import { bankWallX, nwWallCurve, nwWallPoint, nwWallTangent, westRoadX } from '../../../config/sportsPlan'
import type { Point } from '../../../config/sitePlan'
import { CourtyardCars } from './CourtyardVehicles'
import { Streetscape } from '../../../engine/components/Streetscape'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { getRoundedBoxGeometry } from '../../../engine/schoolKit/geometry'
import { surface } from '../../../service/landscapeGeometry'
import { terrainService } from '../../../service/terrainService'

const ground = (x: number, z: number) => terrainService.getHeight(x, z)
const smooth = (lo: number, hi: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
// Ease across the two terrace seams before reaching the higher branch.
// Only the junction deck is graded here, leaving the underlying campus intact.
function roadY(x: number, z: number) {
  if (z >= -77 || x < 435) return ground(x, z) + 0.09
  const west = smooth(435, 444.65, x) * ground(444.65, Math.min(z, -80.2))
  const north = smooth(452, 462, x) * (1 - smooth(-82.3, -77, z)) * 0.94
  const h = Math.max(ground(x, z), west, north)
  return (
    h +
    0.09 +
    0.071 * smooth(456, 467.2, x) * (1 - smooth(-80, -77, z)) +
    0.03 * smooth(87.5, 90.8, -z) * smooth(442, 446, x)
  )
}
function walkY(x: number, z: number) {
  if (x < 413) return approachSection(x, z < stadiumApproach(x)).y
  const approachDrop = 1 - smooth(1.55, 2.75, Math.abs(x + ((z + 84.36) * 7) / 23 - 441.25))
  const crossing = 1 - smooth(1.62, 2.7, Math.abs(z + 63.1 - 0.39 * (centre(-63.1) - x)))
  const plaza = 1 - smooth(1.88, 3.2, Math.abs(z))
  const lower = Math.max(z < -78 ? approachDrop : 0, crossing, plaza)
  return roadY(x, z) + 0.135 - lower * 0.112
}

function normalizeGeom(g: BufferGeometry): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g
  if (!out.getAttribute('normal')) out.computeVertexNormals()
  if (out.getAttribute('uv')) out.deleteAttribute('uv')
  return out
}

// Builds a flat terrain-hugging quad strip along a 2D line segment (for road paint, arrows, gore).
function addRoadQuad(
  target: BufferGeometry[],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  lift = 0.018,
  steps = 1,
) {
  const dx = x1 - x0,
    dz = z1 - z0,
    len = Math.hypot(dx, dz)
  if (len < 0.02) return
  const nx = (-dz / len) * (width / 2),
    nz = (dx / len) * (width / 2)
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = x0 + dx * t,
      z = z0 + dz * t
    const ax = x + nx,
      az = z + nz
    const bx = x - nx,
      bz = z - nz
    pos.push(ax, roadY(ax, az) + lift, az)
    pos.push(bx, roadY(bx, bz) + lift, bz)
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 2
    idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  target.push(normalizeGeom(g))
}

// Builds a terrain-hugging filled polygon (convex triangle fan) for road arrows.
function addRoadPoly(target: BufferGeometry[], pts: Point[], lift = 0.02) {
  if (pts.length < 3) return
  const pos: number[] = []
  for (const [x, z] of pts) pos.push(x, roadY(x, z) + lift, z)
  const idx: number[] = []
  for (let i = 1; i < pts.length - 1; i++) idx.push(0, i + 1, i)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  target.push(normalizeGeom(g))
}

// Builds a raised chamfered granite curb ribbon along an arbitrary 2D polyline.
function buildCurbRibbon(points: Point[], closeStart: boolean, width = 0.19): BufferGeometry {
  const pos: number[] = []
  const idx: number[] = []
  const half = width / 2
  const cham = 0.018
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
    const y0 = ground(x, z) - 0.06
    const y2 = walkY(x, z) + 0.008
    const y1 = y2 - cham
    rings.push([
      push(x - nx * half, y0, z - nz * half),
      push(x + nx * half, y0, z + nz * half),
      push(x + nx * half, y1, z + nz * half),
      push(x + nx * (half - cham), y2, z + nz * (half - cham)),
      push(x - nx * (half - cham), y2, z - nz * (half - cham)),
      push(x - nx * half, y1, z - nz * half),
    ])
  }
  const k = 6
  // Cap the two new joins down to the buried foot of the granite.
  if (closeStart) {
    const ring = rings[0]
    for (let j = 1; j < k - 1; j++) idx.push(ring[0], ring[j], ring[j + 1])
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i],
      b = rings[i + 1]
    for (let j = 0; j < k; j++) {
      const n = (j + 1) % k
      idx.push(a[j], b[j], a[n], a[n], b[j], b[n])
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return normalizeGeom(g)
}

// The four mouths meet on one surface. The offsets are taken from the same
// kerb lines as the paving and paint, including the returns into the car park.
function curve(points: Point[], step = 0.45): Point[] {
  const c = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)))
  return c.getSpacedPoints(Math.ceil(c.getLength() / step)).map((p) => [p.x, p.z])
}
function offset(line: Point[], distance: number): Point[] {
  return line.map(([x, z], i) => {
    const [a, b] = line[Math.max(0, i - 1)],
      [u, v] = line[Math.min(line.length - 1, i + 1)]
    const d = distance / Math.hypot(v - b, u - a)
    return [x - (v - b) * d, z + (u - a) * d]
  })
}
function sample(a: number, b: number, fn: (z: number) => Point, step = 0.45) {
  const n = Math.ceil((b - a) / step)
  return Array.from({ length: n + 1 }, (_, i) => fn(a + ((b - a) * i) / n))
}

// Use transverse rows on the long bend. Keep matching vertices on both sides
// of the short climb onto the plaza and at the dropped pedestrian crossings.
function ribbon(a: Point[], b: Point[], y: (x: number, z: number) => number, columns = 1) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  a.forEach(([x, z], i) => {
    for (let j = 0; j <= columns; j++) {
      const u = x + ((b[i][0] - x) * j) / columns
      const v = z + ((b[i][1] - z) * j) / columns
      const k = pos.length / 3
      pos.push(u, y(u, v), v)
      uv.push(u, -v)
      if (i && j) idx.push(k - columns - 2, k - 1, k, k - columns - 2, k, k - columns - 1)
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  if (g.attributes.normal.getY(0) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]
    g.setIndex(idx)
    g.computeVertexNormals()
  }
  return g
}
const approach = (x: number): Point => [x, stadiumApproach(x)]
const approachLine = sample(416, 441.5, approach)
const northIn = curve([
  ...offset(approachLine, -3.7).filter(([x]) => x < 442),
  [442.4, -87.9],
  [443.9, -87.78],
  [445.13, -88.24],
  [445.91, -89.3],
  [446.15, -90.8],
])
const northOut = curve([
  [451.85, -90.8],
  [452.09, -89.06],
  [452.94, -87.62],
  [454.41, -86.65],
  [456.4, -86.3],
  [459, -86.3],
  [462, -86.3],
])
const wallArc: Point[] = Array.from({ length: 25 }, (_, i) => {
  const t = i / 24
  const [x, z] = nwWallPoint(t),
    [tx, tz] = nwWallTangent(t)
  const d = 0.67 + 0.92 * smooth(0, 0.4, t)
  return [x - tz * d, z + tx * d]
})
wallArc[0] = [467.2, northRoadEdge(467.2)]

// Small symmetric smoothing removes kinks at the survey points without
// moving the straight section or narrowing the charging bays.
function centre(z: number) {
  const value = (t: number) => westRoadX(Math.max(-72.15, t))
  return (value(z - 1.3) + 2 * value(z - 0.65) + 4 * value(z) + 2 * value(z + 0.65) + value(z + 1.3)) / 10
}
const tangent = (z: number) => centre(z + 0.5) - centre(z - 0.5)
const halfWidth = (z: number) => 3.7 * Math.hypot(1, tangent(z))
const leftEdge = (z: number): Point => [centre(z) - halfWidth(z) - 0.15 * smooth(15, 25, z), z]
const rightEdge = (z: number): Point => {
  const bay = smooth(-55, -50.5, z) * (1 - smooth(20, 25, z))
  return [centre(z) + halfWidth(z) * (1 - bay) + 3.66 * bay, z]
}
const startZ = -72.15
const turnIn = curve([
  ...offset(approachLine, 3.7),
  [443.8, -79.65],
  [446.32, -78.41],
  [448.18, -76.75],
  [449.28, -74.36],
  leftEdge(startZ),
])
const wallTurn = curve([
  wallArc[24],
  [459.02, -74.37],
  [458.51, -73.97],
  [457.63, -73.54],
  [457.13, -73.02],
  rightEdge(startZ),
])
const junction = surface(
  [
    [
      [
        ...northIn,
        ...northOut,
        [467.2, -86.3],
        ...wallArc,
        ...wallTurn.slice(1),
        ...turnIn.slice().reverse(),
      ],
    ],
  ],
  roadY,
  0.52,
)

const breaks = [startZ, -65.4, -64, -54, -50.5, -24, -19.5, -6.2, 0, 6.75, 25]
const stations = breaks.slice(1).flatMap((z, i) =>
  sample(breaks[i], z, (v) => [0, v])
    .slice(i ? 1 : 0)
    .map((p) => p[1]),
)
const mainRoad = ribbon(stations.map(leftEdge), stations.map(rightEdge), roadY, 8)
const junctionAsphalt = mergeGeometries([junction, mainRoad])

// At 00:15 the camera passes the parking entrance before the second zebra.
const split = turnIn.findIndex(([, z]) => z > -77.4)
const driveNorth = curve([
  turnIn[split],
  [448.21, -76.22],
  [448.39, -75.26],
  [447.9, -74.23],
  [446.9, -73.68],
  [445.35, -73.57],
])
const driveSouth = curve([
  [445.35, -68.18],
  [447.51, -68.08],
  [449.02, -67.65],
  [450.15, -66.8],
  leftEdge(-65.4),
])

// Subdivide only the tips. Tight spacing on the bend itself can make the
// inner edge of the offset walk fold back on itself.
function refineTip(a: Point, b: Point): Point[] {
  return [0.1, 0.32, 0.62].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
}
const last = driveNorth.length - 1
driveNorth.splice(last, 0, ...refineTip(driveNorth[last], driveNorth[last - 1]).reverse())
driveSouth.splice(1, 0, ...refineTip(driveSouth[0], driveSouth[1]))
const apronEdge = curve(
  [
    [445.35, -68.18],
    [442.8, -67.64],
    [440.36, -65.87],
    [438.81, -62.13],
    [437.4, -55],
    [435.66, -51.82],
    [433, -50.22],
    [426, -50.22],
    [421.8, -50.53],
    [417.6, -51.1],
    [417.6, -55.3],
    [417.6, -60.5],
    [417.6, -64.8],
    [417.6, -69.74],
    [418.9, -72.46],
    [422.32, -73.57],
    [445.35, -73.57],
  ],
  1.2,
)
const drive = surface(
  [
    [
      [
        ...driveNorth.slice().reverse(),
        ...turnIn.slice(split + 1),
        ...stations.filter((z) => z > startZ && z < -65.4).map(leftEdge),
        ...driveSouth.slice().reverse(),
        ...apronEdge.slice(1),
      ],
    ],
  ],
  (x, z) => roadY(x, z) + 0.009,
  1.3,
)

const westWalk = stations.filter((z) => z > -65.4).map(leftEdge)
const eastWalk = stations.filter((z) => z <= nwWallCurve.westSouthZ).map(rightEdge)
const dormSide = [...turnIn.slice(0, split), ...driveNorth]
const plazaSide = [...driveSouth, ...westWalk]
const courtSide = [...wallTurn, ...eastWalk.slice(1)]
const westBack = offset(plazaSide, 2.15).map(([x, z]): Point => {
  const t = smooth(-26, -12, z)
  // Flare the plaza walk to meet its central paved axis with two rounded corners.
  const flare = 3.7 * (1 - smooth(4.9, 9.6, Math.abs(z)))
  return [x * (1 - t) + (leftEdge(z)[0] - 2.6 - flare) * t, z]
})
const wallBack = courtSide.map(
  ([, z]): Point => [bankWallX(z) - 1.08 - 0.4 * (1 - smooth(-74.8, -72.3, z)), z],
)
// Close the exposed backs of the kerbs where the grass falls away.
function pavingEdge(line: Point[]) {
  const pos: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  line.forEach(([x, z], i) => {
    const top = walkY(x, z),
      bottom = ground(x, z) - 0.04
    pos.push(x, top, z, x, bottom, z)
    uv.push(i * 0.45, top, i * 0.45, bottom)
    const j = 2 * i
    if (i) faces.push(j - 2, j - 1, j, j, j - 1, j + 1)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
const upperBack = offset(northIn, -1.45)
const lowerBack = offset(northOut, -1.35)
const dormBack = offset(dormSide, 1.65)
// Round the lawn returns on both sides of the driveway. Follow the local
// normal so that the last paving course closes against the granite kerb.
function roundReturn(edge: Point[], back: Point[], end: number, dir: number, radius: number) {
  let run = 0
  for (let i = end; i >= 0 && i < edge.length; i += dir) {
    const [x, z] = edge[i]
    if (i !== end) run += Math.hypot(x - edge[i - dir][0], z - edge[i - dir][1])
    if (run >= radius) break
    const t = 0.04 + 0.96 * Math.sqrt(1 - (1 - run / radius) ** 2)
    back[i] = [x + (back[i][0] - x) * t, z + (back[i][1] - z) * t]
  }
}
roundReturn(dormSide, dormBack, dormSide.length - 1, -1, 1.6)
roundReturn(plazaSide, westBack, 0, 1, 2.1)
// Continue over the existing avenue asphalt without laying a second road on top.
// Keep the original normal at the joint, and sample the tight lawn return more closely.
function extendWalk(edge: Point[], back: Point[], shops: boolean) {
  const start = shops ? shopStart : courtStart
  const end = Math.min(edge[0][0], back[0][0])
  const count = Math.ceil((end - start) / 0.34)
  const rows = Array.from({ length: count }, (_, i) => start + (end - start) * i / count)
  if (!shops) rows.splice(1, 0, start + 0.015, start + 0.09)
  const inner: Point[] = [], outer: Point[] = []
  for (const x of rows) {
    const section = approachSection(x, shops)
    inner.push([x, section.edge])
    outer.push([x, section.back])
  }
  edge.unshift(...inner)
  back.unshift(...outer)
}
extendWalk(northIn, upperBack, true)
extendWalk(dormSide, dormBack, false)
const kerbs = [northIn, northOut, dormSide, plazaSide, courtSide]
const curbMesh = mergeGeometries(kerbs.map(line => buildCurbRibbon(line, line === northIn || line === dormSide)))
const sidewalks = mergeGeometries([
  ...[upperBack, lowerBack, dormBack, westBack, wallBack].map(pavingEdge),
  ribbon(northIn, upperBack, walkY, 4),
  ribbon(northOut, lowerBack, walkY, 4),
  ribbon(dormSide, dormBack, walkY, 4),
  ribbon(plazaSide, westBack, walkY, 5),
  ribbon(courtSide, wallBack, walkY, 4),
])

const { whitePaintMesh, yellowPaintMesh } = (() => {
  const white: BufferGeometry[] = [],
    yellow: BufferGeometry[] = []
  const whiteLine = (line: Point[], d: number, width = 0.105) => {
    const a = offset(line, d - width / 2),
      b = offset(line, d + width / 2)
    white.push(normalizeGeom(ribbon(a, b, (x, z) => roadY(x, z) + 0.014)))
  }
  // The hatched island is entirely inside the two forks. Parallel stripes
  // terminate on the outline, even where its nose bends towards the wall.
  const island: Point[] = [
    [450.9, -81.05],
    [454.5, -81.48],
    [458.4, -81.72],
    [462.3, -81.9],
    [460.65, -80.68],
    [459.26, -78.96],
    [458.45, -77.15],
    [458.05, -75.08],
    [456, -77.39],
    [453.76, -79.33],
    [450.9, -81.05],
  ]
  const stroke = (a: Point, b: Point, w: number) =>
    addRoadQuad(white, ...a, ...b, w, 0.017, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.24))
  for (let i = 1; i < island.length; i++) stroke(island[i - 1], island[i], 0.14)
  const axis = ([x, z]: Point) => x + 0.53 * z
  for (let u = axis(island[0]) + 0.82; u < axis(island[3]); u += 0.89) {
    const ends: Point[] = []
    for (let j = 1; j < island.length; j++) {
      const a = island[j - 1],
        b = island[j]
      if (axis(a) > u === axis(b) > u) continue
      const t = (u - axis(a)) / (axis(b) - axis(a))
      ends.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
    if (ends.length === 2) stroke(ends[0], ends[1], 0.145)
  }

  function zebra([x, z]: Point, dx: number, dz: number, length: number) {
    const k = Math.hypot(dx, dz)
    const u = dx / k,
      v = dz / k
    for (let i = -4; i <= 4; i++) {
      const cx = x - v * i * 0.774,
        cz = z + u * i * 0.774
      const a = (u * length) / 2,
        b = (v * length) / 2
      addRoadQuad(white, cx - a, cz - b, cx + a, cz + b, 0.39, 0.019, 18)
    }
  }
  zebra(approach(441.25), 23, 7, 3.6)
  zebra([centre(-63.1), -63.1], tangent(-63.1), 1, 3.3)
  zebra([477, 0], 0, 1, 3.8)

  // --- 4e. Painted White Lane Arrows (video 00:06–00:18) ---
  // Helper: draws a clean directional road arrow at (ax, az) pointing along heading (dx, dz).
  const drawArrow = (
    ax: number,
    az: number,
    dx: number,
    dz: number,
    rightBranch = false,
    leftBranch = false,
  ) => {
    const len = Math.hypot(dx, dz) || 1
    const fx = dx / len,
      fz = dz / len
    const rx = -fz,
      rz = fx // right-hand perpendicular
    const pt = (u: number, v: number): Point => [ax + fx * u + rx * v, az + fz * u + rz * v]
    // Main shaft
    addRoadQuad(white, ...pt(-1.35, 0), ...pt(0.75, 0), 0.24, 0.022, 10)
    // Arrowhead triangle
    addRoadPoly(white, [pt(1.55, 0), pt(0.55, -0.44), pt(0.55, 0.44)], 0.022)
    if (rightBranch) {
      addRoadQuad(white, ...pt(-0.15, 0), ...pt(-0.15, 0.85), 0.22, 0.022, 5)
      addRoadPoly(white, [pt(-0.15, 1.42), pt(-0.52, 0.68), pt(0.22, 0.68)], 0.022)
    }
    if (leftBranch) {
      addRoadQuad(white, ...pt(-0.15, 0), ...pt(-0.15, -0.85), 0.22, 0.022, 5)
      addRoadPoly(white, [pt(-0.15, -1.42), pt(0.22, -0.68), pt(-0.52, -0.68)], 0.022)
    }
  }
  drawArrow(455.65, -82.94, 1, -0.07)
  drawArrow(451.41, -74.71, 0.18, 1, true)
  drawArrow(centre(-58) + 1.7, -58.68, -tangent(-58), -1, false, true)

  const dash = (line: Point[]) => {
    const path = new CatmullRomCurve3(line.map(([x, z]) => new Vector3(x, 0, z)))
    const len = path.getLength()
    for (let d = 0; d < len - 0.75; d += 2.82) {
      const a = path.getPointAt(d / len),
        b = path.getPointAt(Math.min(1, (d + 1.38) / len))
      addRoadQuad(yellow, a.x, a.z, b.x, b.z, 0.135, 0.017, 9)
    }
  }
  dash([[396.7, -96.45], [400, -96.21], [403, -95.88], approach(406), approach(416)])
  dash([approach(416), approach(439)])
  dash([
    [446, -82.94],
    [449.6, -83.13],
    [455, -84.12],
    [462, -84.01],
    [465, -83.65],
  ])
  dash([
    [447.12, -81.82],
    [450.7, -79.49],
    [452.9, -75.52],
    [453.3, -71.9],
  ])
  for (const [a, b] of [
    [-70.83, -65.55],
    [-60.7, -2.6],
    [2.66, 48],
  ])
    dash(sample(a, b, (z) => [centre(z), z], 1))
  whiteLine(northIn, 0.27)
  whiteLine(northOut, 0.27)
  whiteLine(dormSide, -0.27)
  whiteLine(plazaSide, -0.27)
  whiteLine([...wallArc, ...courtSide.slice(1), ...stations.filter((z) => z > -50.5).map(rightEdge)], 0.27)
  whiteLine(
    [
      [462, -86.3],
      [467.2, -86.3],
    ],
    0.27,
  )
  for (const s of [-1, 1])
    whiteLine(
      [
        [477 + s * 3.35, 25],
        [477 + s * 3.35, 48],
      ],
      0,
    )
  return { whitePaintMesh: mergeGeometries(white), yellowPaintMesh: mergeGeometries(yellow) }
})()

// === 5. Smooth Spherical Gray Granite Stone Bollards (石球) Opposite Grandstand Stairs (video 00:34–00:37) ===
const stoneBollardsMesh = (() => {
  const parts: BufferGeometry[] = []
  const zPositions = [-4.8, -3.2, -1.6, 1.6, 3.2, 4.8]
  for (const z of zPositions) {
    const x = 470.36
    const y = walkY(x, z)
    // Two-tier turned circular granite plinth base + smooth sphere
    const base1 = new CylinderGeometry(0.24, 0.27, 0.07, 20).translate(x, y + 0.035, z)
    const base2 = new CylinderGeometry(0.18, 0.22, 0.06, 20).translate(x, y + 0.095, z)
    const sphere = new SphereGeometry(0.29, 24, 16).scale(1, 1.2, 1).translate(x, y + 0.42, z)
    parts.push(base1, base2, sphere)
  }
  return mergeGeometries(parts)
})()

// === 6. Sleek Curved Swan-Neck Street Lamps & Black Plaza Lantern Posts (TubeGeometry — zero blocky poles) ===
const { whiteLampMesh, darkLampMesh, lampGlassMesh } = (() => {
  const whiteParts: BufferGeometry[] = []
  const darkParts: BufferGeometry[] = []
  const glassParts: BufferGeometry[] = []

  // White swan-neck street lamps along westRoad west sidewalk (video 00:14, 00:18, 00:34)
  for (const z of [-60, -45.8, -31.25, -16.6, -4.6, 12.5]) {
    const x = leftEdge(z)[0] - 0.56
    const y = walkY(x, z)
    const pts = [
      [0, 0],
      [0, 0.3],
      [0, 4.4],
      [0.12, 5.1],
      [0.52, 5.55],
      [1.18, 5.75],
    ].map(([dx, dy]) => new Vector3(x + dx, y + dy, z))
    whiteParts.push(normalizeGeom(new TubeGeometry(new CatmullRomCurve3(pts), 24, 0.055, 8, false)))
    whiteParts.push(normalizeGeom(new CylinderGeometry(0.085, 0.11, 0.62, 10).translate(x, y + 0.31, z)))
    whiteParts.push(
      normalizeGeom(
        getRoundedBoxGeometry(0.56, 0.09, 0.28, 0.03, 2)
          .clone()
          .translate(x + 1.35, y + 5.76, z),
      ),
    )
  }

  // Tall dark-bronze/black vintage lantern posts framing the curved Gymnasium plaza lawn (video 00:34–00:36)
  for (const [x, z] of [
    [467.8, -11.5],
    [469.2, 6.8],
    [469.2, 14.8],
    [469.2, 22.8],
  ]) {
    const y = ground(x, z)
    darkParts.push(normalizeGeom(new CylinderGeometry(0.055, 0.095, 3.65, 12).translate(x, y + 1.825, z)))
    darkParts.push(normalizeGeom(new CylinderGeometry(0.14, 0.17, 0.26, 12).translate(x, y + 0.13, z)))
    darkParts.push(normalizeGeom(new CylinderGeometry(0.18, 0.1, 0.08, 8).translate(x, y + 3.68, z)))
    darkParts.push(normalizeGeom(new CylinderGeometry(0.04, 0.26, 0.18, 8).translate(x, y + 4.15, z)))
    glassParts.push(normalizeGeom(new CylinderGeometry(0.19, 0.13, 0.38, 8).translate(x, y + 3.88, z)))
  }

  return {
    whiteLampMesh: mergeGeometries(whiteParts),
    darkLampMesh: mergeGeometries(darkParts),
    lampGlassMesh: mergeGeometries(glassParts),
  }
})()

// Street furniture follows the pavement heights, including the dropped kerbs.
const corridorKit = new Kit()
const corridorTrees: Plant[] = []
const streets = new Streetscape(corridorKit)
const parking = new Parking()
const cars = [
  { x: 429.6, z: -71.18, y: 0.1, yaw: -0.12, color: '#962d28' },
  { x: 426.9, z: -71.18, y: 0.1, yaw: 3.08, color: '#dbdfdc' },
  { x: 424.2, z: -71.18, y: 0.1, yaw: 0.02, color: '#414955' },
  { x: 436, z: -61.2, y: 0.1, yaw: -1.32, color: '#e6e4df' },
]
for (let i = 0; i < 5; i++) corridorKit.slab([422.87 + i * 2.7, -71.25, 0.075, 4.21], '#edead8', 0.12, 0.014)
for (const x of [438, 439.8, 441.6]) parking.bollard(x, 0.1, -73.05)

const signX = 444.04,
  signZ = -88.54,
  signY = walkY(signX, signZ)
streets.stem([signX, signY, signZ], [signX, signY + 2.56, signZ], 0.04, 0.032, '#d2d4cf', 12)
const disk = (u: number, radius: number, color: string) => {
  const point = (d: number): [number, number, number] => [signX - d * 0.957, signY + 2.55, signZ + d * 0.291]
  streets.stem(point(u), point(u + 0.025), radius, radius, color, 40)
}
disk(0.015, 0.345, '#e9e7df')
disk(0.04, 0.324, '#bd2724')
corridorKit.boxes.push([signX - 0.068, signY + 2.55, signZ + 0.021, 0.014, 0.104, 0.46, '#fffaf0', 0.295])
const guideX = 442.98,
  guideZ = -88.64,
  guideY = walkY(guideX, guideZ)
corridorKit.boxes.push([guideX, guideY + 0.1, guideZ, 0.29, 0.2, 0.59, '#283034', 0.295])
corridorKit.boxes.push([guideX, guideY + 1, guideZ, 0.14, 1.68, 0.49, '#eeede8', 0.295])
corridorKit.boxes.push([guideX, guideY + 1.87, guideZ, 0.15, 0.19, 0.5, '#224773', 0.295])
streets.hydrant(439.97, walkY(439.97, -89.8), -89.8)
for (const [x, z] of [
  [425, -82.5],
  [427.5, -81.74],
  [430, -80.98],
]) {
  streets.hydrant(x, ground(x, z), z)
  corridorKit.cylinders.push([x, 0.58, z, 0.204, 0.32, 0.204, '#ca9c2e'])
}

// White louvred utility housing and the charcoal sorting station face the drive.
const kioskX = 431.65,
  kioskZ = -53.4,
  kioskY = 0.1
const k = corridorKit
k.slab([kioskX, kioskZ, 2.05, 5.18], '#a6a8a2', kioskY + 0.07, 0.1)
k.boxes.push([kioskX, kioskY + 1.21, kioskZ, 1.55, 2.32, 4.93, '#383e43'])
const canopy = getRoundedBoxGeometry(2.08, 0.18, 5.3, 0.085, 3)
  .clone()
  .translate(kioskX + 0.15, kioskY + 2.39, kioskZ)
for (let i = 0; i < 6; i++) {
  const z = kioskZ - 2 + i * 0.8
  const tone = i === 1 || i === 5 ? '#338650' : '#515860'
  k.boxes.push([kioskX + 0.79, 0.79, z, 0.05, 1.14, 0.77, tone])
  k.boxes.push([kioskX + 0.8, 1.64, z, 0.06, 0.49, 0.72, '#20272b'])
  k.boxes.push([kioskX + 0.845, 1.89, z, 0.17, 0.035, 0.77, '#808686'])
  k.boxes.push([kioskX + 0.82, 1.07, z, 0.03, 0.035, 0.24, '#dadfdc'])
}
k.boxes.push([439.25, 1.18, -75.02, 3.1, 2.36, 1.55, '#e5e7e4'])
for (const y of [0.19, 2.39]) k.slab([439.25, -75.02, 3.24, 1.7], '#424749', y, 0.14)
for (let j = 0; j < 14; j++) k.boxes.push([438.6, 0.5 + j * 0.11, -74.23, 1.32, 0.035, 0.04, '#a1abae'])
const parkX = 446.24,
  parkZ = -74.36,
  parkY = walkY(parkX, parkZ)
for (const dx of [-0.49, 0.49]) {
  for (let j = 0; j < 10; j++)
    k.cylinders.push([
      parkX + dx,
      parkY + 0.1 + j * 0.2,
      parkZ,
      0.062,
      0.2,
      0.062,
      j % 2 ? '#dfb832' : '#25282c',
    ])
}
k.boxes.push([parkX, parkY + 2.24, parkZ, 1.58, 0.76, 0.06, '#e1e4de'])
k.boxes.push([parkX, parkY + 2.24, parkZ - 0.035, 1.51, 0.69, 0.03, '#235794'])

// Slotted drains sit beside the edge stripe. Rotate each grate with its gutter.
function drain(x: number, z: number, yaw: number) {
  const y = roadY(x, z)
  k.boxes.push([x, y + 0.014, z, 0.36, 0.024, 0.72, '#323739', yaw])
  for (let i = -4; i <= 4; i++)
    k.boxes.push([
      x + Math.sin(yaw) * i * 0.079,
      y + 0.03,
      z + Math.cos(yaw) * i * 0.079,
      0.34,
      0.013,
      0.032,
      '#777b7a',
      yaw,
    ])
}
for (const x of [428, 439]) drain(x - 0.94, approach(x)[1] + 3.11, Math.atan2(23, 7))
for (const z of [-60, -43, -4.4, 3.95]) drain(leftEdge(z)[0] + 0.53, z, Math.atan(tangent(z)))
for (const z of [-71.75, -56]) drain(rightEdge(z)[0] - 0.53, z, Math.atan(tangent(z)))

// Low segmented rubber speed hump across both lanes, before the scooter bay.
for (let i = -9; i <= 9; i++) {
  const z = -54 - i * 0.365 * Math.sin(Math.atan(tangent(-54)))
  const x = centre(-54) + i * 0.365 * Math.cos(Math.atan(tangent(-54)))
  k.boxes.push([
    x,
    roadY(x, z) + 0.022,
    z,
    0.355,
    0.047,
    0.32,
    i % 2 ? '#444545' : '#d0a743',
    Math.atan(tangent(-54)),
  ])
}

// Small black-and-white "小草青青 请别踩我" lawn plaque beside the stone spheres (video 00:35)
{
  const lx = 468.8,
    lz = 8.4,
    ly = ground(lx, lz)
  for (const s of [-0.18, 0.18])
    corridorKit.cylinders.push([lx - s * 0.398, ly + 0.28, lz - s * 0.917, 0.032, 0.56, 0.032, '#222629'])
  corridorKit.boxes.push([lx, ly + 0.62, lz, 0.72, 0.42, 0.04, '#24282c', 1.98])
}

// Limewashed-trunk lawn trees placed cleanly OFF the asphalt and sidewalks (video 00:00–00:18)
for (const [x, z, h] of [
  // NW approach north lawn (left side of video 00:00–00:06)
  [423.2, -96.1, 6.7],
  [430.5, -93.8, 7.0],
  [432, -80, 6.9],
  [422.1, -83.9, 6.4],
  [437.2, -91.6, 6.8],
  // West lawn south of Dorm 13 driveway (right side of video 00:17–00:19)
  [447.8, -52.5, 6.8],
  [433, -48.9, 4.7],
  [444.8, -63.4, 6.7],
  [449.2, -55.3, 7.1],
  [454.9, -47.5, 7.1],
  [458.5, -38, 6.9],
  [462.5, -31.5, 6.9],
  [447.0, -44.2, 7.2],
  [450.2, -35.8, 6.6],
  [455.2, -27.5, 6.9],
] as const) {
  corridorTrees.push([x, ground(x, z), z, h, 3.5, z])
}

// Low shrubs mark the lawn boundary along the dormitory side, leaving the
// return into the parking court and the plaza crossing open.
for (let j = 0; j < 58; j++) {
  const z = -61.6 + j * 0.52
  const x = leftEdge(z)[0] - 3.38 - 0.15 * Math.sin(j * 0.4)
  const h = 0.64 + 0.12 * Math.sin(j * 1.34)
  k.foliage.push([x, ground(x, z) + h * 0.5, z, 0.94, h, 0.96, j % 3 ? '#476638' : '#597540'])
}
// Rounded grass verges on both sides of the central walk, clear of the
// crosswalk and the existing granite axis through the plaza.
const lawns = surface(
  [-1, 1].map((side) => [
    curve(
      [
        [444, 5.8],
        [461, 5.8],
        [465.8, 6.32],
        [467.86, 8.4],
        [467.68, 12.9],
        [465.22, 15.6],
        [455, 16.24],
        [443.35, 15.68],
        [441.5, 11.2],
        [442, 7.1],
        [444, 5.8],
      ].map(([x, z]): Point => [x - (side < 0 ? smooth(8, 16, z) * 3.4 : 0), z * side]),
      0.8,
    ),
  ]),
  (x, z) => ground(x, z) + 0.175,
  1.1,
)
const fixtures = streets.geometry()
export function WestStadiumCorridor() {
  return (
    <group name="west-stadium-corridor">
      {/* Unified Y-junction asphalt apron */}
      <mesh geometry={junctionAsphalt} receiveShadow>
        <CampusSurface id="asphalt_02" color="#737e83" repeat={[0.15, 0.15]} double />
      </mesh>
      <mesh geometry={sidewalks} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#b0b1ac" repeat={[0.6, 0.6]} double />
      </mesh>
      <mesh geometry={drive} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#bcbab3" repeat={[0.4, 0.4]} double />
      </mesh>
      {/* Chamfered granite curbs */}
      <mesh geometry={curbMesh} castShadow receiveShadow>
        <meshStandardMaterial color="#b4b6b0" roughness={0.84} metalness={0.02} side={DoubleSide} />
      </mesh>
      {/* Crisp white road paint: triangular chevron gore (导流线), crosswalks, arrows & edges */}
      <mesh geometry={whitePaintMesh} receiveShadow>
        <meshStandardMaterial color="#f1efe7" roughness={0.78} metalness={0.02} side={DoubleSide} />
      </mesh>
      {/* Crisp yellow dashed centerlines */}
      <mesh geometry={yellowPaintMesh} receiveShadow>
        <meshStandardMaterial color="#dfb63b" roughness={0.76} metalness={0.02} side={DoubleSide} />
      </mesh>
      {/* Smooth spherical gray granite stone bollards (石球) */}
      <mesh geometry={stoneBollardsMesh} castShadow receiveShadow>
        <CampusSurface id="concrete_pavement" color="#b8bab4" repeat={[1.2, 1.2]} />
      </mesh>
      {/* Curved swan-neck white street lamps & black vintage plaza lantern posts */}
      <mesh geometry={whiteLampMesh} castShadow>
        <meshStandardMaterial color="#e6e8e1" roughness={0.5} metalness={0.25} />
      </mesh>
      <mesh geometry={darkLampMesh} castShadow>
        <meshStandardMaterial color="#2a2e32" roughness={0.55} metalness={0.42} />
      </mesh>
      <mesh geometry={lampGlassMesh}>
        <meshStandardMaterial color="#f2ead4" roughness={0.35} metalness={0.05} />
      </mesh>
      {/* Street furniture, kiosk, signs & drain grates */}
      <mesh geometry={lawns} receiveShadow>
        <CampusSurface id="grass_worn" color="#93a356" repeat={[0.32, 0.32]} double />
      </mesh>
      <mesh geometry={fixtures} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.62} />
      </mesh>
      <mesh geometry={canopy} castShadow receiveShadow>
        <meshStandardMaterial color="#343b40" roughness={0.56} />
      </mesh>
      <StreetParking layout={parking} />
      <CourtyardCars cars={cars} />
      <SiteKit kit={corridorKit} />
      <TreeStand plants={corridorTrees} limewash />
      {['其他垃圾', '厨余垃圾', '其他垃圾', '其他垃圾', '其他垃圾', '厨余垃圾'].map((name, i) => (
        <CampusSign
          key={i}
          position={[kioskX + 0.842, 0.79, kioskZ - 2 + i * 0.8]}
          rotation={[0, Math.PI / 2, 0]}
          fontSize={0.105}
          color="#eeeeee"
        >
          {name}
        </CampusSign>
      ))}
      <CampusSign
        position={[kioskX + 0.8, kioskY + 2.04, kioskZ]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.22}
        color="#f0efe9"
      >
        生活垃圾分类投放亭
      </CampusSign>
      <CampusSign
        position={[parkX, parkY + 2.24, parkZ - 0.06]}
        rotation={[0, Math.PI, 0]}
        fontSize={0.24}
        color="#ffffff"
      >
        {'P 停车场 →'}
      </CampusSign>
      {/* Lawn sign beside stone spheres */}
      <CampusSign
        position={[468.828, ground(468.8, 8.4) + 0.62, 8.388]}
        rotation={[0, 1.98, 0]}
        fontSize={0.08}
        color="#f4f3ee"
      >
        {'小草青青\n请别踩我'}
      </CampusSign>
    </group>
  )
}
