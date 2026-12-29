import { useEffect, useMemo } from 'react'
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  CanvasTexture,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Shape,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Polygon } from 'polygon-clipping'
import { strip, surface } from '../../../service/landscapeGeometry'
import { clipPolygons2D as clip } from '../../../service/planarGeometry'
import { westTrail } from '../../../config/lakePlan'
import type { Point } from '../../../config/sitePlan'
import { TerrainSurface } from '../../environment/terrain/TerrainSurface'
import { PolishedMetal } from '../../../engine/components/SurfaceFinish'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { PathLighting } from '../../../engine/components/PathLighting'
import { Streetscape } from '../../../engine/components/Streetscape'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { shoreGrade } from '../../../config/axisLevels'
import { local, type XYZ } from '../../../config/planScale'
import {
  benchPoint,
  foldedPavilion,
  landingX,
  pavilionSteps,
  stairBankY,
  stairEdge,
  treadY,
  northCourtyardDetails,
  pavilionSurroundings,
  redMedallionCluster,
  roundaboutCornerLantern,
  steelTubeSculpture,
} from '../../../config/libraryToCanteen'

/**
 * Helper: trace a polyline with smooth quadratic fillet corners so architectural
 * folded shells read sleek and sculpted rather than razor-sharp/boxy.
 */
function traceRoundedPolyline(shape: Shape, pts: [number, number][], radii: number[], closed = false) {
  const n = pts.length
  const seg = (a: [number, number], b: [number, number], dist: number): [number, number] => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    const d = Math.min(dist, len * 0.45)
    return [a[0] + (dx / len) * d, a[1] + (dy / len) * d]
  }
  shape.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < n - 1; i++) {
    const r = radii[i] ?? 0
    if (r > 0.001) {
      const pBefore = seg(pts[i], pts[i - 1], r)
      const pAfter = seg(pts[i], pts[i + 1], r)
      shape.lineTo(pBefore[0], pBefore[1])
      shape.quadraticCurveTo(pts[i][0], pts[i][1], pAfter[0], pAfter[1])
    } else {
      shape.lineTo(pts[i][0], pts[i][1])
    }
  }
  shape.lineTo(pts[n - 1][0], pts[n - 1][1])
  if (closed) shape.closePath()
}

/**
 * Builds the smoothly filleted M-shaped double-gable folded aluminum shell
 * (Video 2 00:04–00:15 & reference image/213705/213725).
 */
function buildFoldedShellGeometry() {
  const { width: w, depth: d, sideHeight: sh, peakHeight: ph, valleyHeight: vh, shellThick: t } = foldedPavilion
  const hw = w / 2
  const peakX = hw * 0.6
  const outerPts: [number, number][] = [
    [-hw, 0],
    [-hw, sh],
    [-peakX, ph],
    [0, vh],
    [peakX, ph],
    [hw, sh],
    [hw, 0],
  ]
  const innerPts: [number, number][] = [
    [hw - t, 0],
    [hw - t, sh - t * 0.42],
    [peakX - t * 0.14, ph - t],
    [0, vh - t * 1.05],
    [-peakX + t * 0.14, ph - t],
    [-hw + t, sh - t * 0.42],
    [-hw + t, 0],
  ]

  const s = new Shape()
  const outerRadii = [0, 0.3, 0.24, 0.18, 0.24, 0.3, 0]
  const innerRadii = [0, 0.22, 0.18, 0.14, 0.18, 0.22, 0]
  traceRoundedPolyline(s, outerPts, outerRadii, false)
  // Continue along inner return
  const seg = (a: [number, number], b: [number, number], dist: number): [number, number] => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    const dd = Math.min(dist, len * 0.45)
    return [a[0] + (dx / len) * dd, a[1] + (dy / len) * dd]
  }
  s.lineTo(innerPts[0][0], innerPts[0][1])
  for (let i = 1; i < innerPts.length - 1; i++) {
    const r = innerRadii[i]
    const pBefore = seg(innerPts[i], innerPts[i - 1], r)
    const pAfter = seg(innerPts[i], innerPts[i + 1], r)
    s.lineTo(pBefore[0], pBefore[1])
    s.quadraticCurveTo(innerPts[i][0], innerPts[i][1], pAfter[0], pAfter[1])
  }
  s.lineTo(innerPts[innerPts.length - 1][0], innerPts[innerPts.length - 1][1])
  s.closePath()

  const geo = new ExtrudeGeometry(s, {
    depth: d,
    curveSegments: 12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 3,
  })
  geo.translate(0, 0, -d / 2)
  geo.computeVertexNormals()
  return geo
}

/**
 * Sleek dark-slate standing-seam top roof skin hugging the upper M-surface
 * so the double-gable ridges & central V-valley read crisply from bird's-eye (Figure 4 & reference image).
 */
function buildPavilionRoofSkinGeometry() {
  const { width: w, depth: d, sideHeight: sh, peakHeight: ph, valleyHeight: vh } = foldedPavilion
  const hw = w / 2
  const peakX = hw * 0.6
  const skinT = 0.055
  const topPts: [number, number][] = [
    [-hw - 0.02, sh + 0.03],
    [-peakX, ph + 0.055],
    [0, vh + 0.05],
    [peakX, ph + 0.055],
    [hw + 0.02, sh + 0.03],
  ]
  const botPts: [number, number][] = [
    [hw + 0.01, sh - skinT + 0.02],
    [peakX, ph - skinT + 0.04],
    [0, vh - skinT + 0.035],
    [-peakX, ph - skinT + 0.04],
    [-hw - 0.01, sh - skinT + 0.02],
  ]

  const s = new Shape()
  traceRoundedPolyline(s, topPts, [0, 0.24, 0.18, 0.24, 0], false)
  const seg = (a: [number, number], b: [number, number], dist: number): [number, number] => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    const dd = Math.min(dist, len * 0.45)
    return [a[0] + (dx / len) * dd, a[1] + (dy / len) * dd]
  }
  s.lineTo(botPts[0][0], botPts[0][1])
  for (let i = 1; i < botPts.length - 1; i++) {
    const r = [0, 0.22, 0.16, 0.22, 0][i]
    const pBefore = seg(botPts[i], botPts[i - 1], r)
    const pAfter = seg(botPts[i], botPts[i + 1], r)
    s.lineTo(pBefore[0], pBefore[1])
    s.quadraticCurveTo(botPts[i][0], botPts[i][1], pAfter[0], pAfter[1])
  }
  s.lineTo(botPts[botPts.length - 1][0], botPts[botPts.length - 1][1])
  s.closePath()

  const geo = new ExtrudeGeometry(s, {
    depth: d + 0.08,
    curveSegments: 10,
    bevelEnabled: false,
  })
  geo.translate(0, 0, -(d + 0.08) / 2)
  geo.computeVertexNormals()
  return geo
}

/**
 * Extruded red-brick barrel-vault arch booth nestled under the north gable (Video 2 & reference image).
 */
function buildBrickArchGeometry() {
  const outerR = 1.19
  const innerR = 0.945
  const springY = 1.32
  const archDepth = 2.74

  const s = new Shape()
  s.moveTo(-outerR, 0)
  s.lineTo(-outerR, springY)
  s.absarc(0, springY, outerR, Math.PI, 0, true)
  s.lineTo(outerR, 0)
  s.lineTo(innerR, 0)
  s.lineTo(innerR, springY)
  s.absarc(0, springY, innerR, 0, Math.PI, false)
  s.lineTo(-innerR, 0)
  s.closePath()

  const geo = new ExtrudeGeometry(s, {
    depth: archDepth,
    curveSegments: 32,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  })
  geo.translate(0, 0, -archDepth / 2)
  geo.computeVertexNormals()
  return geo
}

/**
 * True hollow 5-arch red-brick bench inside the south bay of the pavilion (reference image).
 */
function buildFiveArchBenchGeometry() {
  const totalW = 2.18
  const h = 0.44
  const depth = 0.5
  const arches = 5
  const pierW = 0.12
  const archW = (totalW - (arches + 1) * pierW) / arches
  const r = archW / 2
  const springY = 0.16

  const s = new Shape()
  s.moveTo(-totalW / 2, 0)
  s.lineTo(-totalW / 2, h)
  s.lineTo(totalW / 2, h)
  s.lineTo(totalW / 2, 0)
  for (let i = arches - 1; i >= 0; i--) {
    const rightX = -totalW / 2 + pierW + (i + 1) * archW + i * pierW
    const leftX = rightX - archW
    const cx = (leftX + rightX) / 2
    s.lineTo(rightX, 0)
    s.lineTo(rightX, springY)
    s.absarc(cx, springY, r, 0, Math.PI, false)
    s.lineTo(leftX, 0)
  }
  s.lineTo(-totalW / 2, 0)
  s.closePath()

  const geo = new ExtrudeGeometry(s, {
    depth,
    curveSegments: 14,
    bevelEnabled: false,
  })
  geo.translate(0, 0, -depth / 2)
  geo.computeVertexNormals()
  return geo
}

/**
 * Builds the 4 staggered mirror-polished stainless-steel ribbed hairpin-tube bench modules
 * ("不锈钢弯管雕塑长凳群", Video 1 00:01–00:02, Video 2 00:02–00:05 & reference image).
 * Each rib is a continuous bent inverted-U tube with smoothly rounded 90° top corners.
 */
function buildSteelTubeBenchesGeometry(): BufferGeometry {
  const { tiers, pitch } = steelTubeSculpture
  const tubeRadius = 0.029
  const parts: BufferGeometry[] = []

  const toWorld = (u: number, y: number, v: number) => {
    const [x, z] = benchPoint(u, v)
    return new Vector3(x, y, z)
  }

  for (const tier of tiers) {
    const halfSpan = ((tier.count - 1) * pitch) / 2
    const hd = tier.depth / 2
    const r = 0.09 // smooth bend radius at front/back bench shoulders
    for (let i = 0; i < tier.count; i++) {
      const u = tier.u - halfSpan + i * pitch
      const [wx, wz] = benchPoint(u, tier.v)
      const groundY = shoreGrade(wx, wz) + 0.02
      const h = tier.height

      // Inverted-U hairpin rib profile in local (v, y) plane with smooth rounded shoulders
      const pts = [
        toWorld(u, groundY - 0.08, tier.v - hd),
        toWorld(u, groundY + h - r, tier.v - hd),
        toWorld(u, groundY + h - r * 0.22, tier.v - hd + r * 0.22),
        toWorld(u, groundY + h, tier.v - hd + r),
        toWorld(u, groundY + h, tier.v + hd - r),
        toWorld(u, groundY + h - r * 0.22, tier.v + hd - r * 0.22),
        toWorld(u, groundY + h - r, tier.v + hd),
        toWorld(u, groundY - 0.08, tier.v + hd),
      ]
      const curve = new CatmullRomCurve3(pts, false, 'centripetal', 0.35)
      parts.push(new TubeGeometry(curve, 20, tubeRadius, 9, false))
    }
  }
  const merged = mergeGeometries(parts, false)
  for (const p of parts) p.dispose()
  merged.computeVertexNormals()
  return merged
}

/**
 * Creates a crisp gold Party Emblem + vertical inscription plaque texture for the central crimson monolith
 * (Video 2: 00:00–00:02).
 */
function createCoreValuesPillarTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 1024
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#b41b24'
  ctx.fillRect(0, 0, 256, 1024)

  // Subtle vertical bevel border
  ctx.strokeStyle = 'rgba(255, 224, 138, 0.25)'
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, 236, 1004)

  // Sculpted golden Party emblem (simplified crisp iconic silhouette at top)
  ctx.save()
  ctx.translate(128, 100)
  ctx.strokeStyle = '#f2c75c'
  ctx.fillStyle = '#f2c75c'
  ctx.lineWidth = 14
  ctx.beginPath()
  ctx.arc(0, 0, 48, -Math.PI * 0.72, Math.PI * 0.62, false)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-36, -34)
  ctx.lineTo(36, 38)
  ctx.stroke()
  ctx.fillRect(-46, -42, 34, 18)
  ctx.beginPath()
  ctx.arc(-40, 40, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Two vertical golden typography columns: "社会主义" (right) & "核心价值观" (left)
  ctx.fillStyle = '#f8d778'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 57px "SimHei", "Microsoft YaHei", serif'
  const colRight = '社会主义'
  for (let i = 0; i < colRight.length; i++) {
    ctx.fillText(colRight[i], 166, 206 + i * 66)
  }
  const colLeft = '核心价值观'
  for (let i = 0; i < colLeft.length; i++) {
    ctx.fillText(colLeft[i], 90, 206 + i * 66)
  }

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/**
 * Creates a crisp circular openwork Chinese lattice medallion texture for each Socialist Core Values plaque
 * (Video 2: 00:00–00:03).
 */
function createMedallionTexture(text: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, 512, 512)

  // Outer cream-gold ornamental ring
  ctx.beginPath()
  ctx.arc(256, 256, 248, 0, Math.PI * 2)
  ctx.fillStyle = '#e8d7b0'
  ctx.fill()

  // Cut through to the grass between the spokes.
  ctx.beginPath()
  ctx.arc(256, 256, 232, 0, Math.PI * 2)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'

  // Radial fretwork spokes & lattice diamonds inside the outer ring
  ctx.strokeStyle = '#ead9b3'
  ctx.lineWidth = 10
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const a2 = ((i + 0.5) / 16) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(256 + Math.cos(a) * 176, 256 + Math.sin(a) * 176)
    ctx.lineTo(256 + Math.cos(a) * 234, 256 + Math.sin(a) * 234)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(256 + Math.cos(a) * 194, 256 + Math.sin(a) * 194)
    ctx.lineTo(256 + Math.cos(a2) * 224, 256 + Math.sin(a2) * 224)
    ctx.lineTo(256 + Math.cos(a + Math.PI / 8) * 194, 256 + Math.sin(a + Math.PI / 8) * 194)
    ctx.stroke()
  }

  // Inner cream-gold border ring
  ctx.beginPath()
  ctx.arc(256, 256, 180, 0, Math.PI * 2)
  ctx.fillStyle = '#ead9b3'
  ctx.fill()

  // Inner deep crimson face
  ctx.beginPath()
  ctx.arc(256, 256, 168, 0, Math.PI * 2)
  ctx.fillStyle = '#a81822'
  ctx.fill()

  // Crisp 2-line cream-white bold characters
  const lines = text.split('\n')
  ctx.fillStyle = '#fff5dc'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 104px "SimHei", "Microsoft YaHei", sans-serif'
  if (lines.length === 2) {
    ctx.fillText(lines[0], 256, 200)
    ctx.fillText(lines[1], 256, 316)
  } else {
    ctx.fillText(text, 256, 256)
  }

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Model the section once along the direction of travel. The stone nosings,
// risers and tapered cheek share their vertices with the tread boundaries.
function buildPavilionApproach() {
  const { start, run, count, wall, south } = pavilionSteps
  const floor = foldedPavilion.baseY
  const north = stairEdge(landingX)
  const trail = (z: number) => westTrail(z) - 1.06
  const samples = (a: number, b: number, n: number, point: (x: number) => Point) =>
    Array.from({ length: n + 1 }, (_, i) => point(a + (b - a) * i / n))
  const apron = (inset: number): Polygon => {
    const r = 0.38 - inset
    const x0 = start + inset
    const z0 = north + inset
    const z1 = south - inset
    const rim: Point[] = [
      [x0, wall], [landingX, wall], [landingX, z0],
      ...samples(z0, z1, 56, z => [trail(z) - inset, z]),
      ...samples(Math.PI / 2, Math.PI, 10, t =>
        [start + 0.38 + r * Math.cos(t), south - 0.38 + r * Math.sin(t)]),
      [x0, wall],
    ]
    return [rim]
  }
  const inner = apron(0.21)
  const paving = surface([inner], () => floor)
  const border = surface(clip('difference', apron(0), inner), () => floor)
  const lawn = surface([strip(
    samples(288.6, 295.28, 60, x => [x, stairEdge(x) - (x < landingX ? 0.11 : 0)]),
    samples(288.6, 295.28, 60, x => [x, -76.4]),
  )], (x, z) => {
    const blend = Math.max(0, Math.min(1, (z + 76.4) / 1.65, (295.28 - x) / 1.6, (x - 288.6) * 2.1))
    return stairBankY(x, z) * blend + (shoreGrade(x, z) - 0.055) * (1 - blend)
  }, 0.19)
  const color = new Color('#537832')
  const turf = new Float32Array(lawn.attributes.position.count * 3)
  for (let i = 0; i < turf.length; i += 3) color.toArray(turf, i)
  lawn.setAttribute('color', new Float32BufferAttribute(turf, 3))

  const vertices: number[] = [], colors: number[] = [], uv: number[] = []
  function face(a: XYZ, b: XYZ, c: XYZ, d: XYZ, tint: string) {
    color.set(tint)
    for (const p of [a, b, c, a, c, d]) {
      vertices.push(...p)
      colors.push(color.r, color.g, color.b)
      uv.push(p[0] + p[1] * 0.82, -p[2])
    }
  }
  // Close the exposed sides down into the cut bank, including the rounded corner.
  const rim = apron(0)[0]
  for (let i = 2; i < rim.length - 1; i++) {
    const [x, z] = rim[i], [u, v] = rim[i + 1]
    face([x, floor, z], [x, floor - 0.24, z], [u, floor - 0.24, v], [u, floor, v], '#757673')
  }
  for (let i = 0; i < count; i++) {
    const x0 = start + i * run, x1 = x0 + run
    const y = treadY(i), low = treadY(i + 1)
    const point = (x: number, h: number, t: number): XYZ =>
      [x, h, stairEdge(x) * (1 - t) + wall * t]
    for (let j = 0; j < 3; j++) {
      const a = j / 3, b = (j + 1) / 3
      const end = b - 0.002
      // The recessed joint below the preceding nosing shades the rear of each slab.
      const stone = (i + j) % 3 === 0 ? '#c1c1bb' : '#cbcbc7'
      const joint = i ? x0 + 0.032 : x0
      if (i) face(point(x0, y, a), point(x0, y, end), point(joint, y, end), point(joint, y, a), '#999a98')
      face(point(joint, y, a), point(joint, y, end), point(x1 - 0.012, y, end), point(x1 - 0.012, y, a), stone)
      if (i) face(point(x0, y, end), point(x0, y, b), point(joint, y, b), point(joint, y, end), '#777974')
      face(point(joint, y, end), point(joint, y, b), point(x1 - 0.012, y, b), point(x1 - 0.012, y, end), '#777974')
      face(point(x1 - 0.012, y, a), point(x1 - 0.012, y, b),
        point(x1, y - 0.014, b), point(x1, y - 0.014, a), '#dadad3')
    }
    face(point(x1, y - 0.014, 0), point(x1, y - 0.014, 1),
      point(x1, low, 1), point(x1, low, 0), '#9c9d9b')
    face(point(x0, y, 0), point(x1, y, 0),
      point(x1, floor - 0.22, 0), point(x0, floor - 0.22, 0), '#918e84')
    face(point(x0, y, 1), point(x0, floor - 0.22, 1),
      point(x1, floor - 0.22, 1), point(x1, y, 1), '#838581')
  }
  // The sloping kerb is continuous across risers, with two rows of setts.
  for (let i = 0; i < 16; i++) {
    const p = (j: number, offset: number, drop = 0): XYZ => {
      const x = start + j * (landingX - start) / 16
      return [x, treadY(j * count / 16) + 0.026 + 0.09 * Math.sin(Math.PI * j / 16) - drop, stairEdge(x) - offset + 0.009]
    }
    face(p(i, 0), p(i, 0, 1), p(i + 1, 0, 1), p(i + 1, 0), '#767572')
    face(p(i, 0.16), p(i + 1, 0.16), p(i + 1, 0.16, 1), p(i, 0.16, 1), '#767572')
    if (i === 15) face(p(16, 0), p(16, 0.16), p(16, 0.16, 0.36), p(16, 0, 0.36), '#797972')
    for (const offset of [0, 0.08]) {
      const end = offset + 0.08
      face(p(i, end), p(i, offset), p(i + 0.95, offset), p(i + 0.95, end),
        ['#62625c', '#787873', '#898984'][i % 3])
      face(p(i + 0.95, end), p(i + 0.95, offset), p(i + 1, offset), p(i + 1, end), '#464640')
    }
  }
  const steps = new BufferGeometry()
  steps.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  steps.setAttribute('color', new Float32BufferAttribute(colors, 3))
  steps.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  steps.computeVertexNormals()
  return { paving, border, lawn, steps }
}

function buildStaticLayout() {
  const k = new Kit()
  const glow = new Kit()
  const detail = new Streetscape(k)
  const heads: XYZ[] = []
  const trees: Plant[] = []
  const medallions: { text: string; pos: XYZ; angle: number }[] = []

  const {
    center: [px, pz],
    peakHeight: ph,
    valleyHeight: vh,
    yaw,
  } = foldedPavilion
  const baseY = foldedPavilion.baseY
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const toW = (u: number, yOff: number, v: number): XYZ => [px + u * c + v * s, baseY + yOff, pz - u * s + v * c]
  const put = (
    u: number,
    yOff: number,
    v: number,
    w: number,
    h: number,
    d: number,
    col: string,
    batch = k.boxes,
    extraYaw = 0,
  ) => {
    const [wx, wy, wz] = toW(u, yOff, v)
    batch.push([wx, wy, wz, w, h, d, col, yaw + extraYaw])
  }

  // Lakeside verge details between westTrail and Ruqin Lake water (Video 3: 00:00–00:14):
  // 3 short black square-headed bollard lawn lights, upward tree spotlights, shoreline boulder,
  // clipped dome shrub, multi-stemmed whitewashed crape myrtle & 3 golden-lit bank trees
  for (const [bx, bz] of pavilionSurroundings.vergeBollards) {
    const by = shoreGrade(bx, bz) + 0.04
    k.cylinders.push([bx, by + 0.32, bz, 0.13, 0.64, 0.13, '#25282c'])
    k.cylinders.push([bx, by + 0.68, bz, 0.155, 0.06, 0.155, '#1e2024'])
    glow.lit.push([bx, by + 0.54, bz, 0.138, 0.18, 0.138, '#ffedb5'])
    heads.push([bx, by + 0.62, bz])
  }
  for (const [bx, bz] of pavilionSurroundings.bankSpotlights) {
    const by = shoreGrade(bx, bz) + 0.04
    k.cylinders.push([bx, by + 0.08, bz, 0.17, 0.16, 0.17, '#34383c'])
    glow.lit.push([bx, by + 0.18, bz, 0.15, 0.05, 0.15, '#ffe599'])
    heads.push([bx, by + 0.65, bz])
  }
  for (const [vi, vt] of pavilionSurroundings.vergeTrees.entries()) {
    const [tx, tz] = vt.pos
    const ty = shoreGrade(tx, tz)
    if (vi >= 1) {
      trees.push([tx, ty, tz, vt.height, vt.crown, 2.9 + vi * 1.4])
    } else {
      // Curving scaffold branches and hanging switches of the bank willow.
      const fork: XYZ = [tx + 0.19, ty + 2.1, tz]
      detail.stem([tx, ty, tz], fork, 0.16, 0.11, '#584835', 9)
      for (let j = 0; j < 11; j++) {
        const a = j * 2.4,
          radius = vt.crown * (0.35 + Math.sin(j * 7) * 0.12)
        const end: XYZ = [
          tx + radius * Math.cos(a),
          ty + vt.height - 1.45 + Math.cos(j * 9) * 0.65,
          tz + radius * Math.sin(a),
        ]
        const bend: XYZ = [(fork[0] + end[0]) / 2, end[1] - 0.35, (fork[2] + end[2]) / 2]
        detail.stem(fork, bend, 0.069, 0.04, '#584835')
        detail.stem(bend, end, 0.04, 0.013, '#645036')
        for (let i = 0; i < 15; i++) {
          const angle = a + i * 2.4,
            len = 1.55 + Math.sin(i * 13 + j * 8) * 0.9
          const u = end[0] + 0.51 * Math.cos(angle),
            w = end[2] + 0.54 * Math.sin(angle)
          const apex: XYZ = [u, end[1] - 0.2 + 0.29 * Math.cos(angle), w]
          const mid: XYZ = [u + 0.13, apex[1] - len * 0.43, w + 0.07]
          const tint = ['#756c33', '#726438', '#6b732c'][i % 3]
          detail.stem(end, apex, 0.015, 0.012, tint, 4)
          detail.stem(apex, mid, 0.017, 0.022, tint, 4)
          detail.stem(mid, [u + 0.07, apex[1] - len, w], 0.019, 0.003, tint, 4)
        }
      }
    }
    k.cylinders.push([tx, ty + 0.65, tz, 0.21, 1.3, 0.21, '#ebe8dc'])
  }
  // Clipped evergreen dome shrub on multi-stem trunks beside shoreline boulder (Video 3: 00:05.5–00:07.0)
  {
    const [dx, dz] = pavilionSurroundings.domeShrub
    const dy = shoreGrade(dx, dz)
    for (const [ox, oz] of [
      [-0.14, -0.08],
      [0.12, -0.1],
      [0.02, 0.14],
    ]) {
      detail.stem([dx + ox * 0.4, dy - 0.05, dz + oz * 0.4], [dx + ox * 1.4, dy + 0.95, dz + oz * 1.4], 0.04, 0.024, '#5a4a3a')
    }
    k.foliage.push([dx, dy + 1.12, dz, 1.45, 0.88, 1.38, '#2d4a25'])
    k.foliage.push([dx - 0.25, dy + 1.05, dz + 0.2, 0.92, 0.72, 0.88, '#37582c'])
  }
  // Multi-stemmed whitewashed crape myrtle beside water edge (Video 3: 00:07.5–00:09.5)
  {
    const [mx, mz] = pavilionSurroundings.crapeMyrtle
    const my = shoreGrade(mx, mz)
    for (const [ang, lean] of [
      [-0.7, 0.35],
      [-0.1, 0.22],
      [0.55, 0.32],
      [1.3, 0.28],
    ]) {
      const mid: XYZ = [mx + Math.cos(ang) * lean * 0.6, my + 1.15, mz + Math.sin(ang) * lean * 0.6]
      const tip: XYZ = [mx + Math.cos(ang) * lean * 1.65, my + 2.65, mz + Math.sin(ang) * lean * 1.65]
      detail.stem([mx, my - 0.08, mz], mid, 0.055, 0.042, '#ece9de', 6)
      detail.stem(mid, tip, 0.04, 0.012, '#625242', 5)
    }
  }
  {
    const [rx, rz] = pavilionSurroundings.shoreBoulder
    const ry = shoreGrade(rx, rz)
    k.stones.push([rx, ry + 0.42, rz, 1.53, 1.1, 1.15, '#594b3f', 0.4, 0.12, -0.08])
    k.stones.push([rx - 0.75, ry + 0.22, rz + 0.45, 1.18, 0.54, 0.87, '#4c4238', 1.1, 0, 0.1])
  }

  // Panel reveals on the end walls and radial joints on both faces of the vault.
  const archU = 2.24
  for (const dir of [-1, 1]) {
    const u = dir * (foldedPavilion.width / 2 + 0.035)
    for (let j = 1; j < 5; j++) put(u, j * 0.47, 0, 0.01, 0.011, foldedPavilion.depth, '#9fa3a6')
    const edge = dir * 1.393
    for (let i = 0; i <= 23; i++) {
      const a = (Math.PI * i) / 23
      const radial = (r: number) => toW(archU + Math.cos(a) * r, 1.32 + Math.sin(a) * r, edge)
      detail.stem(radial(0.945), radial(1.19), 0.007, 0.007, '#ca9980', 4)
    }
    for (const side of [-1, 1])
      for (let i = 1; i < 13; i++)
        put(archU + side * 1.0675, (1.32 * i) / 13, edge, 0.245, 0.009, 0.013, '#bb8870')
  }
  // Fine longitudinal standing-seam ribs along the upper M-roof so the roofline catches sunlight crisply
  for (const uFrac of [-0.6, 0, 0.6]) {
    const ru = (foldedPavilion.width / 2) * uFrac
    const ry = uFrac === 0 ? vh + 0.07 : ph + 0.075
    put(ru, ry, 0, 0.055, 0.045, foldedPavilion.depth + 0.09, '#53585e')
  }

  for (const { u, v, count, depth, height } of steelTubeSculpture.tiers) {
    const [x, z] = benchPoint(u, v)
    k.solid([x, z, count * steelTubeSculpture.pitch, depth, steelTubeSculpture.yaw], shoreGrade(x, z), height + 0.02)
  }
  // The modeled folded shell has two physical side walls; leave both open ends free.
  for(const sign of [-1,1]){
    const [x,y,z]=toW(sign*(foldedPavilion.width/2-foldedPavilion.shellThick/2),0,0)
    k.solid([x,z,foldedPavilion.shellThick,foldedPavilion.depth,yaw],y,foldedPavilion.sideHeight)
    // Vertical brick-vault piers, independently of the clear arched opening.
    const [ax,ay,az]=toW(archU+sign*(1.19+.945)/2,0,0)
    k.solid([ax,az,1.19-.945,2.74,yaw],ay,1.32)
  }
  // 2. Interior furniture of the M-shaped pavilion (reference image & 213705)
  for (const [u, v, w, d] of [
    [archU, 0, .88, 1.38], [archU-.74,0,.36,1.32], [archU+.74,0,.36,1.32],
    [-2.38, -0.25, 2.68, 1.08], [-2.18, 0.92, 2.22, 0.55],
    [-3.68, 0.92, 0.62, 0.52], [-0.84, 0.55, 0.72, 0.72],
  ]) {
    const [x, y, z] = toW(u, 0, v)
    k.solid([x, z, w, d, yaw], y)
  }
  put(archU, 0.38, 0, 0.56, 0.74, 0.92, '#7b7c79') // stone pedestal
  put(archU, 0.77, 0, 0.88, 0.07, 1.38, '#73533d') // warm wood tabletop
  for (const bSide of [-1, 1]) {
    put(archU + bSide * 0.74, 0.21, 0, 0.3, 0.42, 1.24, '#727472') // bench stone base
    put(archU + bSide * 0.74, 0.44, 0, 0.36, 0.06, 1.32, '#7e5a41') // wood bench seat
  }
  const [archLx, archLy, archLz] = toW(archU, 2.24, 0)
  glow.lit.push([archLx, archLy, archLz, 0.22, 0.04, 0.22, '#fff5d4', yaw])
  heads.push([archLx, archLy - 0.15, archLz])

  // Sleek tapered stainless-steel ashtray bollard with rounded dome cap in front of the brick arch pier
  const [postX, postY, postZ] = toW(archU - 1.15, 0, 1.49)
  k.cylinders.push([postX, postY + 0.5, postZ, 0.125, 1.0, 0.125, '#cfd5db'])
  k.cylinders.push([postX, postY + 1.03, postZ, 0.165, 0.06, 0.165, '#e2e6eb'])
  k.cylinders.push([postX, postY + 1.09, postZ, 0.11, 0.05, 0.11, '#c8cfd6'])

  // Square grey granite waste-bin pedestal between left & right bays
  put(-0.84, 0.56, 0.55, 0.68, 1.12, 0.68, '#7f8182')
  put(-0.84, 1.13, 0.55, 0.72, 0.05, 0.72, '#626568')

  // South bay: long wood-slab study table + hollow 5-arch red-brick bench (mesh below) + brick stool
  put(-2.38, 0.38, -0.25, 0.62, 0.74, 0.74, '#6b3b34') // table brick support
  put(-2.38, 0.78, -0.25, 2.68, 0.08, 1.08, '#6e4e39') // long wooden study tabletop
  put(-2.18, 0.46, 0.92, 2.22, 0.055, 0.55, '#7a563e') // wood/stone seat top over 5-arch brick base
  put(-3.68, 0.22, 0.92, 0.62, 0.44, 0.52, '#753b32') // small square brick stool

  // Recessed LED soffit downlights along the underside of the folded M-roof
  for (const [lu, ly, lv] of [
    [-2.5, ph - 0.36, 0.35],
    [-1.4, (ph + vh) / 2 - 0.32, 0.35],
    [-0.45, vh - 0.3, 0.35],
    [0.55, vh - 0.3, 0.35],
    [1.65, (ph + vh) / 2 - 0.32, 0.35],
    [2.65, ph - 0.36, 0.35],
  ] as [number, number, number][]) {
    const [gx, gy, gz] = toW(lu, ly, lv)
    glow.lit.push([gx, gy, gz, 0.18, 0.03, 0.18, '#fff4cf', yaw])
  }
  heads.push(toW(-1.8, 2.2, 0.2), toW(0.2, 2.1, 0.2))

  const [lx, lz] = pavilionSurroundings.postLamp
  detail.lamp(lx, shoreGrade(lx, lz), lz, 2.95)

  let pillarWorldPos: XYZ
  // 3. Staggered crimson portal frames + openwork circular cream-gold medallions ("社会主义核心价值观景柱群", Video 2 00:00–00:03)
  {
    const {
      center: [rx, rz],
      yaw: angle,
      slabs,
    } = redMedallionCluster
    const rc = Math.cos(angle),
      rs = Math.sin(angle)
    const red = '#b41b24'
    const redDark = '#8e131b'
    const cy = shoreGrade(rx, rz)

    // Recess the spine behind the centre plaque so the inscription stays clear.
    const cx = rx + 0.22 * rc - 0.32 * rs
    const cz = rz - 0.22 * rs - 0.32 * rc
    pillarWorldPos = [cx, cy + 1.37, cz]
    k.boxes.push([cx, cy + 1.35, cz, 0.56, 2.74, 0.28, red, angle])
    k.boxes.push([cx, cy + 2.73, cz, 0.58, 0.04, 0.3, redDark, angle])

    for (const { u, v, h, frameH, text } of slabs) {
      const x = rx + u * rc + v * rs,
        z = rz - u * rs + v * rc
      const y = shoreGrade(x, z)
      for (const dx of [-0.295, 0.295]) {
        k.boxes.push([x + dx * rc, y + frameH / 2, z - dx * rs, 0.09, frameH + 0.06, 0.32, red, angle])
      }
      for (const dy of [0.19, frameH]) k.boxes.push([x, y + dy, z, 0.68, 0.09, 0.32, red, angle])
      for (const face of [-1, 1]) {
        k.cylinders.push([x + rs * 0.17 * face, y + h, z + rc * 0.17 * face,
          local(0.6), 0.036, 0.6, redDark, angle, Math.PI / 2])
      }
      medallions.push({ text, pos: [x, y + h, z], angle })
    }
  }

  // 4c. Corner tall glowing light column at NW edge of garden lawn overlooking roundabout
  {
    const {
      pos: [cx, cz],
      yaw: cyaw,
    } = roundaboutCornerLantern
    const cy = shoreGrade(cx, cz) + 0.13
    k.boxes.push([cx, cy + 0.46, cz, 0.38, 0.92, 0.38, '#b5b8ba', cyaw])
    k.boxes.push([cx, cy + 2.15, cz, 0.31, 2.45, 0.31, '#eae0c2', cyaw])
    glow.lit.push([cx, cy + 2.15, cz, 0.325, 2.42, 0.325, '#fff6d4', cyaw])
    k.boxes.push([cx, cy + 3.42, cz, 0.38, 0.1, 0.38, '#383b40', cyaw])
    heads.push([cx, cy + 2.35, cz])
  }

  // 4d. Library North Courtyard architectural details
  {
    const {
      canopyCenter: [cx, cz],
      canopyWidth,
      canopyDepth,
      canopyHeight,
      drainStripZ,
      drainStripXStart,
      drainStripXEnd,
      infoSignPos: [ix, iz],
      trashBins,
      courtyardLanterns,
    } = northCourtyardDetails
    const cy = 0.12
    k.boxes.push([cx, cy + canopyHeight, cz, canopyWidth, 0.22, canopyDepth, '#3a4249'])
    k.boxes.push([cx, cy + canopyHeight + 0.12, cz, canopyWidth + 0.14, 0.05, canopyDepth + 0.14, '#596168'])
    for (const dx of [-4.5, -1.5, 1.5, 4.5]) {
      glow.lit.push([cx + dx, cy + canopyHeight - 0.12, cz - 0.1, 0.72, 0.03, 0.18, '#fff4d6'])
    }
    heads.push([cx - 3, cy + 2.9, cz - 0.5], [cx + 3, cy + 2.9, cz - 0.5])

    for (const [lx, lz] of courtyardLanterns) {
      k.boxes.push([lx, cy + 0.4, lz, 0.38, 0.8, 0.38, '#53565a'])
      k.boxes.push([lx, cy + 1.98, lz, 0.31, 2.36, 0.31, '#eae0c2'])
      glow.lit.push([lx, cy + 1.98, lz, 0.325, 2.34, 0.325, '#fff6d4'])
      k.boxes.push([lx, cy + 3.21, lz, 0.38, 0.1, 0.38, '#383b40'])
      heads.push([lx, cy + 2.15, lz])
    }

    k.boxes.push([ix, cy + 1.45, iz, 0.16, 2.9, 0.58, '#383e48'])
    glow.lit.push([ix - 0.09, cy + 1.85, iz, 0.03, 1.45, 0.46, '#dce6f7'])
    for (const [bx, bz] of trashBins) {
      k.boxes.push([bx, cy + 0.52, bz, 0.52, 1.04, 0.86, '#3b3f44'])
      k.boxes.push([bx, cy + 1.06, bz, 0.56, 0.06, 0.9, '#2b2e32'])
    }
    glow.lit.push([243.15, cy + 1.75, -37.2, 0.08, 3.1, 2.5, '#f2f7ff'])
    heads.push([244.0, cy + 2.2, -37.2])

    const dLen = drainStripXEnd - drainStripXStart
    k.slab([(drainStripXStart + drainStripXEnd) / 2, drainStripZ, dLen, 0.34], '#36393c', 0.166, 0.024)
  }

  return {
    medallions,
    kit: k,
    glow,
    stakesGeo: detail.geometry(),
    heads,
    trees,
    pavilionBaseY: baseY,
    archWorldPos: toW(archU, 0, 0),
    benchWorldPos: toW(-2.18, 0, 0.92),
    pillarWorldPos,
  }
}

export function LibraryToCanteenZone({ night }: { night: boolean }) {
  const layout = useMemo(() => buildStaticLayout(), [])
  const approach = useMemo(buildPavilionApproach, [])
  const shellGeo = useMemo(() => buildFoldedShellGeometry(), [])
  const roofSkinGeo = useMemo(() => buildPavilionRoofSkinGeometry(), [])
  const archGeo = useMemo(() => buildBrickArchGeometry(), [])
  const fiveArchBenchGeo = useMemo(() => buildFiveArchBenchGeometry(), [])
  const steelBenchesGeo = useMemo(() => buildSteelTubeBenchesGeometry(), [])
  const pillarTex = useMemo(() => createCoreValuesPillarTexture(), [])
  const medallionTextures = useMemo(
    () => layout.medallions.map((m) => createMedallionTexture(m.text)),
    [layout.medallions],
  )

  useEffect(() => {
    return () => {
      for (const geometry of Object.values(approach)) geometry.dispose()
      shellGeo.dispose()
      roofSkinGeo.dispose()
      archGeo.dispose()
      fiveArchBenchGeo.dispose()
      steelBenchesGeo.dispose()
      pillarTex.dispose()
      for (const t of medallionTextures) t.dispose()
    }
  }, [approach, shellGeo, roofSkinGeo, archGeo, fiveArchBenchGeo, steelBenchesGeo, pillarTex, medallionTextures])

  const {
    center: [px, pz],
    yaw,
  } = foldedPavilion
  const rc = Math.cos(redMedallionCluster.yaw),
    rs = Math.sin(redMedallionCluster.yaw)

  return (
    <group>
      <mesh geometry={approach.paving} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#bcbdbb" repeat={[0.52, 0.52]} />
      </mesh>
      <mesh geometry={approach.border} receiveShadow>
        <CampusSurface id="concrete_pavement" color="#818484" repeat={[0.48, 0.48]} />
      </mesh>
      <mesh geometry={approach.steps} receiveShadow>
        <CampusSurface id="concrete_pavement" vertices double repeat={[0.42, 0.42]} />
      </mesh>
      <mesh geometry={approach.lawn} receiveShadow>
        <TerrainSurface />
      </mesh>
      {/* Smoothly filleted M-shaped satin-aluminum folded pavilion shell */}
      <mesh
        geometry={shellGeo}
        position={[px, layout.pavilionBaseY, pz]}
        rotation={[0, yaw, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={night ? '#ccd1d5' : '#e4e7e8'} roughness={0.34} metalness={0.28} />
      </mesh>

      {/* Standing-seam slate-grey top roof skin defining the sculpted M-profile from above */}
      <mesh
        geometry={roofSkinGeo}
        position={[px, layout.pavilionBaseY, pz]}
        rotation={[0, yaw, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={night ? '#5d6369' : '#73797f'} roughness={0.44} metalness={0.36} />
      </mesh>

      {/* Red-brick barrel-vault arch booth nestled under the north gable */}
      <mesh geometry={archGeo} position={layout.archWorldPos} rotation={[0, yaw, 0]} castShadow receiveShadow>
        <CampusSurface id="red_brick" color="#975d51" repeat={[1.12, 1.04]} />
      </mesh>

      {/* True hollow 5-arch red-brick bench inside the south bay */}
      <mesh geometry={fiveArchBenchGeo} position={layout.benchWorldPos} rotation={[0, yaw, 0]} castShadow receiveShadow>
        <CampusSurface id="red_brick" color="#905747" repeat={[1.12, 1.04]} />
      </mesh>

      {/* Mirror-polished bent hairpin stainless-steel ribbed bench cluster in the oval lawn island */}
      <mesh geometry={steelBenchesGeo} castShadow receiveShadow>
        <PolishedMetal />
      </mesh>

      {/* Central Socialist Core Values monolith faces (front & back) with gold Party emblem & vertical text */}
      {([-1, 1] as const).map((face) => (
        <mesh
          key={`pillar-${face}`}
          position={[
            layout.pillarWorldPos[0] + rs * 0.142 * face,
            layout.pillarWorldPos[1],
            layout.pillarWorldPos[2] + rc * 0.142 * face,
          ]}
          rotation={[0, redMedallionCluster.yaw + (face < 0 ? Math.PI : 0), 0]}
        >
          <planeGeometry args={[0.55, 2.68]} />
          <meshStandardMaterial map={pillarTex} roughness={0.38} metalness={0.18} />
        </mesh>
      ))}

      {/* Ornate openwork circular cream-gold & crimson medallions mounted proud of each red portal frame */}
      {layout.medallions.map((m, idx) =>
        ([-1, 1] as const).map((face) => (
          <mesh
            scale={[local(1), 1, 1]}
            key={`med-${idx}-${face}`}
            position={[m.pos[0] + rs * 0.19 * face, m.pos[1], m.pos[2] + rc * 0.19 * face]}
            rotation={[0, m.angle + (face < 0 ? Math.PI : 0), 0]}
          >
            <circleGeometry args={[0.445, 64]} />
            <meshStandardMaterial
              map={medallionTextures[idx]}
              alphaTest={0.25}
              roughness={0.36}
              metalness={0.22}
            />
          </mesh>
        )),
      )}

      <SiteKit kit={layout.kit} />
      {/* Keep CampusSign imported for compatibility if needed */}
      {false && <CampusSign position={[0, 0, 0]} fontSize={0.2} color="#ffdb81">{''}</CampusSign>}

      <mesh geometry={layout.stakesGeo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} />
      </mesh>

      <TreeStand plants={layout.trees} range={220} species="Ash Small" />

      {night && (
        <>
          <SiteKit kit={layout.glow} />
          <PathLighting heads={layout.heads} radius={6.0} strength={1.5} />
        </>
      )}
    </group>
  )
}
