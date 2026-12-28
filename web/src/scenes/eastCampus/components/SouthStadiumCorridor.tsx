import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { arcadeY } from '../../../config/axisLevels'
import { floor } from '../../../config/sportsPlan'
import type { Point } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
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

function addQuad(
  target: BufferGeometry[],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  w: number,
  lift = 0.02,
) {
  const dx = x1 - x0,
    dz = z1 - z0,
    len = Math.hypot(dx, dz)
  if (len < 0.02) return
  const nx = (-dz / len) * (w / 2),
    nz = (dx / len) * (w / 2)
  const pts: [number, number][] = [
    [x0 + nx, z0 + nz],
    [x0 - nx, z0 - nz],
    [x1 + nx, z1 + nz],
    [x1 - nx, z1 - nz],
  ]
  const pos: number[] = []
  for (const [x, z] of pts) pos.push(x, roadY(x, z) + lift, z)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex([0, 1, 2, 2, 1, 3])
  g.computeVertexNormals()
  target.push(norm(g))
}

// === 1. South Sidewalks (aligned cleanly to the existing x=477 -> z=135 road corridor) ===
const eastSouthWalk = (() => {
  const zs = Array.from({ length: 46 }, (_, i) => 35.4 + (91.6 * i) / 45)
  const a: Point[] = zs.map((z) => [480.85, z])
  const b: Point[] = zs.map((z) => [482.85, z])
  // Smooth rounded corner apron wrapping neatly from x = 480.85 into the z = 131.0 north edge of the east concrete road
  const corner: Point[] = [
    [480.85, 127.0],
    [481.05, 128.6],
    [481.75, 129.9],
    [482.95, 130.75],
    [484.5, 131.05],
    [486.2, 131.05],
    [486.2, 123.8],
    [482.85, 123.8],
    [482.85, 127.0],
  ]
  return surface([strip(a, b), [corner]], (x, z) => roadY(x, z) + 0.135, 0.7)
})()

const westSouthWalk = (() => {
  // Break cleanly at the z = 109 Gymnasium south road T-junction (z = 104.0 .. 114.0)
  const zsA = Array.from({ length: 38 }, (_, i) => 25.0 + (79.0 * i) / 37)
  const segA = strip(
    zsA.map((z): Point => [470.55, z]),
    zsA.map((z): Point => [473.15, z]),
  )
  const zsB = Array.from({ length: 12 }, (_, i) => 114.0 + (19.0 * i) / 11)
  const segB = strip(
    zsB.map((z): Point => [470.55, z]),
    zsB.map((z): Point => [473.15, z]),
  )
  return surface([segA, segB], (x, z) => roadY(x, z) + 0.135, 0.75)
})()

// === 2. Red-Brown Earth / Mulch Tree Bed Between Low Stepped Planter Wall & South Courts Wall (video 2 00:08–00:29) ===
const earthBedMesh = (() => {
  const zs = Array.from({ length: 44 }, (_, i) => 35.6 + (86.2 * i) / 43)
  const a: Point[] = zs.map((z) => [482.85, z])
  const b: Point[] = zs.map((z) => [484.05, z])
  return surface([strip(a, b)], (x, z) => roadY(x, z) + 0.54, 0.75)
})()

// === 3. Flat Crushed Light-Gray Gravel Parking Lot & Brushed Concrete East Road Aligned to z = 135 (video 2 00:31–00:35) ===
// Note: sportsGrade drops cleanly behind the z = 122.0 south retaining wall by z = 123.6, so the entire
// gravel lot (z = 123.6 .. 131.0) and concrete road (z = 131.0 .. 138.8) sit DEAD FLAT at 0 m!
const gravelParkingMesh = (() => {
  const poly = strip(
    [
      [485.8, 123.5],
      [545.2, 123.5],
    ],
    [
      [485.8, 131.1],
      [545.2, 131.1],
    ],
  )
  return surface([poly], (x, z) => ground(x, z) + 0.11, 1.2)
})()

const concreteEastRoad = (() => {
  // Overlays the existing AcademicAndGymCluster z=135 road cleanly from x = 485 to x = 545.5 (stops well clear of EasternBoundary highway!)
  const poly = strip(
    [
      [484.5, 131.0],
      [545.5, 131.0],
    ],
    [
      [484.5, 138.95],
      [545.5, 138.95],
    ],
  )
  return surface([poly], (x, z) => ground(x, z) + 0.115, 1.2)
})()

// === 4. Weathered Concrete Retaining Walls Below South Courts West Fence (x=484) & South Fence (z=122.0) ===
const southCourtsWall = (() => {
  const parts: BufferGeometry[] = []
  // West retaining wall along x = 484.02, z = 35.5 .. 122.0
  {
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = []
    const steps = 64
    let prev: number | null = null
    for (let i = 0; i <= steps; i++) {
      const z = 35.5 + (86.5 * i) / steps
      const x = 484.02
      const base = roadY(482.5, z) + 0.25
      const top = Math.max(base + 0.38, floor - 0.02)
      const wallH = top - base
      const baseIdx = pos.length / 3
      const prof: [number, number, number][] = [
        [-0.22, base - 0.2, 0],
        [0.22, base - 0.2, 0.4],
        [0.2, top, wallH + 0.4],
        [-0.22, top, wallH + 0.8],
      ]
      for (const [dx, py, v] of prof) {
        pos.push(x + dx, py, z)
        uv.push((z - 35.5) * 0.28, v * 0.38)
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
    parts.push(g)
  }
  // South retaining wall along z = 122.05, x = 484.0 .. 544.8 cleanly framing the north edge of the flat gravel parking lot
  {
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = []
    const steps = 36
    let prev: number | null = null
    for (let i = 0; i <= steps; i++) {
      const x = 484.0 + (60.8 * i) / steps
      const z = 122.05
      const base = ground(x, 124.2) + 0.05
      const top = floor - 0.02
      const wallH = top - base
      const baseIdx = pos.length / 3
      const prof: [number, number, number][] = [
        [-0.22, base - 0.15, 0],
        [0.22, base - 0.15, 0.4],
        [0.2, top, wallH + 0.4],
        [-0.22, top, wallH + 0.8],
      ]
      for (const [dz, py, v] of prof) {
        pos.push(x, py, z + dz)
        uv.push((x - 484.0) * 0.28, v * 0.38)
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
    parts.push(g)
  }
  return mergeGeometries(parts)
})()

// === 5. Granite Curbs + South Road Paint ===
const southCurbs = (() => {
  const eastPts: Point[] = [
    ...Array.from({ length: 46 }, (_, i): Point => [480.85, 35.4 + (91.6 * i) / 45]),
    [481.05, 128.6],
    [481.75, 129.9],
    [482.95, 130.75],
    [484.5, 131.05],
    [486.2, 131.05],
  ]
  const westPtsA: Point[] = [
    ...Array.from({ length: 38 }, (_, i): Point => [473.15, 25.0 + (78.6 * i) / 37]),
    [472.9, 104.5],
    [472.15, 105.15],
    [471.0, 105.4],
  ]
  const westPtsB: Point[] = [
    [471.0, 112.8],
    [472.15, 113.05],
    [472.9, 113.7],
    ...Array.from({ length: 12 }, (_, i): Point => [473.15, 114.4 + (18.6 * i) / 11]),
  ]
  return mergeGeometries([addCurb(eastPts), addCurb(westPtsA), addCurb(westPtsB)])
})()

const { southYellowPaint, southWhitePaint } = (() => {
  const yParts: BufferGeometry[] = []
  const wParts: BufferGeometry[] = []
  for (let z = 49.0; z < 130.5; z += 2.75) {
    addQuad(yParts, 477.0, z, 477.0, Math.min(131.0, z + 1.35), 0.14, 0.02)
  }
  for (let z = 48.0; z < 130.0; z += 4.0) {
    const z1 = Math.min(130.5, z + 4.05)
    // Break west white road edge line cleanly across the z = 109 T-junction opening
    if (z1 <= 104.5 || z >= 113.5) addQuad(wParts, 473.5, z, 473.5, z1, 0.12, 0.02)
    addQuad(wParts, 480.5, z, 480.5, z1, 0.12, 0.02)
  }
  return {
    southYellowPaint: mergeGeometries(yParts),
    southWhitePaint: mergeGeometries(wParts),
  }
})()

// === 6. Curved Arched Translucent Canopy Court Benches (雨棚长椅, video 2 00:09–00:26) ===
const { canopyRoofMesh, benchFrameMesh } = (() => {
  const roofs: BufferGeometry[] = []
  const frames: BufferGeometry[] = []
  for (const bz of [54.0, 62.5, 76.0, 84.5, 98.5, 107.0]) {
    const bx = 485.35
    const by = floor
    const roof = new CylinderGeometry(0.95, 0.95, 2.35, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.72)
    roof.rotateX(Math.PI / 2)
    roof.translate(bx + 0.12, by + 1.38, bz)
    roofs.push(norm(roof))
    for (const sz of [-1.12, 1.12]) {
      const archPts = Array.from({ length: 11 }, (_, i) => {
        const a = -Math.PI * 0.42 + (Math.PI * 0.72 * i) / 10
        return new Vector3(bx + 0.12 + Math.sin(a) * 0.95, by + 1.38 + Math.cos(a) * 0.95, bz + sz)
      })
      frames.push(norm(new TubeGeometry(new CatmullRomCurve3(archPts), 14, 0.026, 6, false)))
      frames.push(norm(new CylinderGeometry(0.028, 0.028, 1.48, 8).translate(bx - 0.56, by + 0.74, bz + sz)))
      frames.push(norm(new CylinderGeometry(0.024, 0.024, 0.48, 8).translate(bx + 0.16, by + 0.24, bz + sz)))
    }
    for (const s of [-0.14, 0.0, 0.14]) {
      frames.push(norm(getRoundedBoxGeometry(0.11, 0.04, 2.22, 0.01, 1).clone().translate(bx - 0.1 + s, by + 0.46, bz)))
    }
    for (const h of [0.68, 0.84, 1.0]) {
      frames.push(norm(getRoundedBoxGeometry(0.04, 0.11, 2.22, 0.01, 1).clone().translate(bx - 0.42, by + h, bz)))
    }
  }
  return {
    canopyRoofMesh: mergeGeometries(roofs),
    benchFrameMesh: mergeGeometries(frames),
  }
})()

// === 7. White Swan-Neck Street Lamps Along West Sidewalk (z = 30..126, video 2 00:19–00:22) ===
const southLampsMesh = (() => {
  const parts: BufferGeometry[] = []
  for (const z of [30.0, 52.0, 74.0, 96.0, 120.0]) {
    const x = 472.65
    const y = roadY(x, z) + 0.135
    const pts = [
      [0, 0],
      [0, 0.3],
      [0, 4.4],
      [0.12, 5.1],
      [0.52, 5.55],
      [1.18, 5.75],
    ].map(([dx, dy]) => new Vector3(x + dx, y + dy, z))
    parts.push(norm(new TubeGeometry(new CatmullRomCurve3(pts), 24, 0.055, 8, false)))
    parts.push(norm(new CylinderGeometry(0.085, 0.11, 0.62, 10).translate(x, y + 0.31, z)))
    parts.push(norm(getRoundedBoxGeometry(0.56, 0.09, 0.28, 0.03, 2).clone().translate(x + 1.35, y + 5.76, z)))
  }
  return mergeGeometries(parts)
})()

// === 8. Kit Props: South Slope Staircase, Stepped Planter Wall, Rubber Ramp, Brick Perimeter Wall & Gate ===
const southKit = new Kit()
const southTrees: Plant[] = []

// --- 8a. South Grass-Slope Stepped Concrete Staircase (z = 31.4 .. 35.0, video 2 00:05–00:07) ---
// Climbs cleanly above the grass slope from the sidewalk landing (x = 481.6, arcadeY) up to the grandstand
// south promenade & court gate (x = 492.2, floor), with stepped concrete cheek walls & pale stone coping.
{
  const stairZ = 33.2
  const stairW = 2.7
  const xStart = 482.2,
    xEnd = 492.2
  const yStart = arcadeY,
    yEnd = floor + 0.04
  const steps = 14
  const run = (xEnd - xStart) / steps
  // Concrete entry landing flush with sidewalk & scooter bay end
  southKit.pave([481.4, stairZ, 2.2, stairW + 1.2], '#b7bab4', yStart + 0.04, 0.24)
  for (let i = 0; i < steps; i++) {
    const sx = xStart + (i + 0.5) * run
    const sh = yStart + ((yEnd - yStart) * (i + 1)) / steps + 0.06
    southKit.pave([sx, stairZ, run + 0.05, stairW], '#c2c4be', sh, 0.48)
    southKit.slab([sx - run * 0.45, stairZ, 0.04, stairW], '#e2e3dc', sh + 0.006, 0.032)
  }
  for (const side of [-1, 1] as const) {
    const wz = stairZ + side * (stairW / 2 + 0.2)
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7
      const cx = xStart + (xEnd - xStart) * t
      const topY = yStart + (yEnd - yStart) * t + 0.72
      const baseY = yStart - 0.15
      southKit.boxes.push([cx, (baseY + topY) / 2, wz, (xEnd - xStart) / 7 + 0.08, topY - baseY, 0.36, '#878b8e'])
      southKit.slab([cx, wz, (xEnd - xStart) / 7 + 0.1, 0.44], '#b8bab5', topY + 0.06, 0.11)
    }
  }
  // Short return concrete wall along z = 35.4 connecting the staircase south cheek wall into the weathered courts wall (video 2 00:07)
  const retTop = floor - 0.02
  southKit.boxes.push([484.0, (yStart + retTop) / 2, 35.45, 0.45, retTop - yStart + 0.2, 0.6, '#aba79e'])
}

// --- 8b. Low Stepped Gray Concrete Planter Curb Wall Along South Courts (x = 482.85, z = 35.6..121.8, video 2 00:08–00:18) ---
for (let seg = 0; seg < 10; seg++) {
  const z0 = 35.6 + seg * 8.62
  const zm = z0 + 4.31
  const baseY = roadY(482.85, zm) + 0.08
  const h = 0.52
  southKit.boxes.push([482.85, baseY + h / 2, zm, 0.26, h, 8.64, '#84888b'])
  southKit.slab([482.85, zm, 0.34, 8.68], '#adb0ac', baseY + h + 0.05, 0.09)
}

// --- 8c. Rubber Chevron Speed-Bump Ramp Extension South of Stairs (z = 35.8..46.8, video 2 00:08–00:10) ---
for (let z = 35.8; z <= 46.8; z += 0.92) {
  const cy = roadY(480.94, z) + 0.03
  southKit.boxes.push([480.94, cy, z, 0.34, 0.06, 0.88, '#282b2e'])
  southKit.boxes.push([480.92, cy + 0.032, z, 0.18, 0.012, 0.28, '#e0b932'])
}

// --- 8d. Gutter Storm Drain Grates Along South Stretch (video 2 00:11, 00:15, 00:22, 00:32) ---
for (const [gx, gz] of [
  [480.55, 55.0],
  [480.55, 84.0],
  [473.45, 92.0],
  [473.45, 118.0],
  [486.5, 131.3],
]) {
  const gy = roadY(gx, gz)
  southKit.boxes.push([gx, gy + 0.008, gz, 0.42, 0.025, 0.78, '#3f4346'])
  for (let i = -3; i <= 3; i++)
    southKit.boxes.push([gx, gy + 0.022, gz + i * 0.095, 0.34, 0.014, 0.036, '#64696d'])
}

// --- 8e. Limewashed Plane Trees in the Earth Bed + West Gymnasium Lawn Hedge & Trees (video 2 00:08–00:29) ---
for (let z = 39.5; z <= 118.5; z += 7.2) {
  const tx = 483.42
  const ty = roadY(tx, z) + 0.52
  southTrees.push([tx, ty, z, 6.8 + 0.5 * Math.sin(z), 3.6, z])
  southKit.cylinders.push([tx, ty + 1.18, z, 0.25, 0.11, 0.25, '#d9d042'])
}
for (const z of [42.0, 54.0, 66.0, 78.0, 90.0, 100.5, 117.5, 125.0]) {
  const tx = 468.2
  southTrees.push([tx, ground(tx, z), z, 6.6 + 0.6 * Math.cos(z), 3.8, z + 3])
}
// Keep the z = 109 T-junction completely clear of hedges (hedge runs strictly north of z = 103 & south of z = 114.5)
for (let z = 94.0; z <= 102.5; z += 0.85) {
  const hx = 469.6
  southKit.foliage.push([hx, ground(hx, z) + 0.36, z, 0.78, 0.62, 0.88, Math.round(z) % 2 ? '#34532b' : '#416233'])
}
for (let z = 115.0; z <= 128.0; z += 0.85) {
  const hx = 469.6
  southKit.foliage.push([hx, ground(hx, z) + 0.36, z, 0.78, 0.62, 0.88, Math.round(z) % 2 ? '#34532b' : '#416233'])
}

// --- 8f. Weathered Tan-Brick Perimeter Campus Wall + White Pillar Caps + Base Hedge & East Gate ---
// Placed cleanly SOUTH of the existing z = 135 road (at z = 139.8, x = 473 .. 546.5), stopping well west of the eastern highway!
{
  const wz = 139.8
  const xStart = 473.0,
    xEnd = 546.5
  const span = xEnd - xStart
  const midX = (xStart + xEnd) / 2
  const wy = ground(midX, wz)
  southKit.walls.push([midX, wy + 1.28, wz, span, 2.56, 0.34, '#c7b398'])
  southKit.slab([midX, wz, span + 0.1, 0.44], '#aba396', wy + 2.62, 0.12)
  for (let x = xStart; x <= xEnd + 0.1; x += 5.25) {
    const py = ground(x, wz)
    southKit.boxes.push([x, py + 1.46, wz, 0.56, 2.92, 0.54, '#c4b095'])
    southKit.boxes.push([x, py + 2.98, wz, 0.68, 0.14, 0.66, '#e5e3dc'])
    southKit.boxes.push([x, py + 3.09, wz, 0.54, 0.08, 0.52, '#dcdad2'])
  }
  // Continuous trimmed dark-green hedge along the north foot of the brick wall (z = 139.05)
  for (let x = xStart + 1.2; x <= xEnd - 1.0; x += 0.85) {
    const hy = ground(x, wz - 0.72)
    southKit.foliage.push([x, hy + 0.38, wz - 0.72, 0.92, 0.68, 0.76, Math.round(x) % 2 ? '#2f4c28' : '#3d5e31'])
  }
  // Sliding metal security gate & small guard kiosk at the east end of the south courts (x = 546, z = 135)
  const gy = ground(546, 135.0)
  southKit.boxes.push([546.0, gy + 0.85, 135.0, 0.18, 1.55, 6.8, '#b8bec2'])
  southKit.boxes.push([545.5, gy + 1.25, 129.6, 2.4, 2.45, 2.2, '#d9d3c5'])
  southKit.slab([545.5, 129.6, 2.75, 2.55], '#434a50', gy + 2.55, 0.16)
}

// Parked SUVs/sedans sitting DEAD LEVEL on the flat crushed gravel parking lot (z = 127.4, video 2 00:31–00:35)
const gravelCars: Vehicle[] = [
  { x: 501.5, y: ground(501.5, 127.4) + 0.11, z: 127.4, yaw: Math.PI, color: '#eeede8' },
  { x: 506.2, y: ground(506.2, 127.4) + 0.11, z: 127.4, yaw: Math.PI, color: '#2b3036' },
  { x: 511.0, y: ground(511.0, 127.4) + 0.11, z: 127.4, yaw: Math.PI, color: '#8f959a' },
  { x: 517.5, y: ground(517.5, 127.4) + 0.11, z: 127.4, yaw: Math.PI, color: '#e9e8e3' },
  { x: 523.2, y: ground(523.2, 127.4) + 0.11, z: 127.4, yaw: Math.PI, color: '#5c7c92' },
]

export function SouthStadiumCorridor() {
  return (
    <group name="south-stadium-corridor">
      <mesh geometry={eastSouthWalk} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#8c9090" repeat={[1.02, 1.02]} double />
      </mesh>
      <mesh geometry={westSouthWalk} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#8e9291" repeat={[1.02, 1.02]} double />
      </mesh>
      <mesh geometry={earthBedMesh} receiveShadow>
        <CampusSurface id="red_earth" color="#8f5c3a" repeat={[0.55, 0.55]} double />
      </mesh>
      <mesh geometry={gravelParkingMesh} receiveShadow>
        <CampusSurface id="rocky_gravel" color="#b2b3ae" repeat={[0.65, 0.65]} double />
      </mesh>
      <mesh geometry={concreteEastRoad} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#a8aba6" repeat={[0.42, 0.42]} double />
      </mesh>
      <mesh geometry={southCourtsWall} castShadow receiveShadow>
        <CampusSurface id="dirty_concrete" color="#b2aea5" repeat={[0.55, 0.55]} double />
      </mesh>
      <mesh geometry={southCurbs} castShadow receiveShadow>
        <meshStandardMaterial color="#b4b6b0" roughness={0.84} metalness={0.02} side={DoubleSide} />
      </mesh>
      <mesh geometry={southYellowPaint} receiveShadow>
        <meshStandardMaterial color="#dfb63b" roughness={0.76} metalness={0.02} side={DoubleSide} />
      </mesh>
      <mesh geometry={southWhitePaint} receiveShadow>
        <meshStandardMaterial color="#f1efe7" roughness={0.78} metalness={0.02} side={DoubleSide} />
      </mesh>
      <mesh geometry={canopyRoofMesh} castShadow>
        <meshStandardMaterial color="#e6eaec" roughness={0.32} metalness={0.1} transparent opacity={0.78} side={DoubleSide} />
      </mesh>
      <mesh geometry={benchFrameMesh} castShadow receiveShadow>
        <meshStandardMaterial color="#1f4938" roughness={0.58} metalness={0.32} />
      </mesh>
      <mesh geometry={southLampsMesh} castShadow>
        <meshStandardMaterial color="#e6e8e1" roughness={0.5} metalness={0.25} />
      </mesh>
      <SiteKit kit={southKit} />
      <TreeStand plants={southTrees} limewash />
      <ParkedCars cars={gravelCars} isNight={false} />
    </group>
  )
}
