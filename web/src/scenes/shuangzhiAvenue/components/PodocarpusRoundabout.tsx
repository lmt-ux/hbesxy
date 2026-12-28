import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createNoise2D } from 'simplex-noise'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ring } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Plantings, type Placement } from '../../../engine/schoolKit/Plantings'
import { grassBlades } from '../../../engine/schoolKit/grassAssets'

function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function moundHeight(dx: number, dz: number, noise: (x: number, y: number) => number) {
  const r = Math.hypot(dx, dz)
  const t = Math.min(1, r / 5.98)
  // Smooth bell-shaped landscaped turf mound matching reference image
  const bell = Math.pow(Math.max(0, Math.cos(t * Math.PI * 0.5)), 1.22)
  const undul =
    (noise(dx * 0.34, dz * 0.34) * 0.07 + noise(dx * 0.72 + 4.1, dz * 0.72 - 2.3) * 0.035) * (1 - t * t)
  return 0.3 + 1.02 * bell + undul
}

const islandNoise = createNoise2D(seeded(260100))
function islandHeight(dx: number, dz: number) {
  return moundHeight(dx, dz, islandNoise)
}

function buildCurbGeometry() {
  // Smooth 96-segment bevelled circular granite curb enclosing the mound
  const pts = [
    new THREE.Vector2(6.38, 0.11),
    new THREE.Vector2(6.36, 0.25),
    new THREE.Vector2(6.29, 0.39),
    new THREE.Vector2(6.21, 0.415),
    new THREE.Vector2(5.96, 0.415),
    new THREE.Vector2(5.9, 0.37),
    new THREE.Vector2(5.88, 0.24),
  ]
  const g = new THREE.LatheGeometry(pts, 96)
  g.computeVertexNormals()
  return g
}

function buildMoundGeometry() {
  const noise = islandNoise
  const radial = 80
  const rings = 24
  const maxR = 5.98
  const pos: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  const idx: number[] = []
  const tint = (dx: number, dz: number) => {
    const n = noise(dx * 0.55, dz * 0.55)
    const dry = noise(dx * 1.3 + 2.2, dz * 1.1 - 1.4)
    const g = 0.42 + n * 0.08
    return [0.34 + dry * 0.08, g, 0.18 + n * 0.04] as const
  }

  // Center vertex
  pos.push(0, moundHeight(0, 0, noise), 0)
  uvs.push(0.5, 0.5)
  colors.push(...tint(0, 0))

  for (let ri = 1; ri <= rings; ri++) {
    const r = (maxR * ri) / rings
    for (let si = 0; si < radial; si++) {
      const a = (si / radial) * Math.PI * 2
      const dx = Math.cos(a) * r
      const dz = Math.sin(a) * r
      pos.push(dx, moundHeight(dx, dz, noise), dz)
      uvs.push(0.5 + dx / (maxR * 2), 0.5 + dz / (maxR * 2))
      colors.push(...tint(dx, dz))
    }
  }
  for (let si = 0; si < radial; si++) {
    const next = (si + 1) % radial
    idx.push(0, 1 + next, 1 + si)
  }
  for (let ri = 1; ri < rings; ri++) {
    const rowA = 1 + (ri - 1) * radial
    const rowB = 1 + ri * radial
    for (let si = 0; si < radial; si++) {
      const next = (si + 1) % radial
      idx.push(rowA + si, rowA + next, rowB + next)
      idx.push(rowA + si, rowB + next, rowB + si)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function buildCloudPadGeometry() {
  const noise = createNoise2D(seeded(442757))
  const g = new THREE.IcosahedronGeometry(1, 2)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const dir = v.clone().normalize()
    const tuft =
      0.86 +
      0.16 * noise(dir.x * 3.1 + 1.2, dir.z * 3.1 - 0.7) +
      0.09 * noise(dir.x * 6.5 - 2.0, dir.y * 5.2 + dir.z * 4.8)
    // Classic pruned bonsai cloud pad: softly flattened bottom, lush domed top
    const yScale = dir.y < 0 ? 0.55 : 0.92
    p.setXYZ(i, v.x * tuft, v.y * yScale * tuft, v.z * tuft)
  }
  g.computeVertexNormals()
  return g
}

function makeBoulder(
  seed: number,
  sx: number,
  sy: number,
  sz: number,
  tx: number,
  ty: number,
  tz: number,
  yaw = 0,
  monolith = false,
) {
  const noise = createNoise2D(seeded(seed))
  const g = new THREE.IcosahedronGeometry(1, 4)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const dir = v.clone().normalize()
    let d =
      0.92 +
      0.12 * noise(dir.x * 2.1 + 0.4, dir.z * 2.1 + dir.y * 1.4) +
      0.05 * noise(dir.x * 5.4 - 1.3, dir.y * 4.8 + dir.z * 3.2) +
      0.025 * noise(dir.x * 11.2, dir.z * 10.6)
    let y = v.y
    if (monolith) {
      // Slightly wider seated base & rounded dome top matching reference image
      const taper = y > 0 ? 1 - y * 0.16 : 1 + Math.abs(y) * 0.12
      v.x *= taper
      v.z *= taper
      // Iconic subtle recessed dimple on the south-facing side of the monolith stone
      const dimpleDist = Math.hypot(dir.x + 0.08, dir.y - 0.18, dir.z - 0.96)
      if (dimpleDist < 0.28) {
        d -= (1 - dimpleDist / 0.28) * 0.22
      }
    }
    if (y < -0.58) y = -0.58 + (y + 0.58) * 0.25
    p.setXYZ(i, v.x * sx * d, y * sy * d, v.z * sz * d)
  }
  g.rotateY(yaw)
  g.translate(tx, ty, tz)
  g.computeVertexNormals()
  return g.index ? g.toNonIndexed() : g
}

function makeBranch(points: [number, number, number][], rStart: number, rEnd: number, segs = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)))
  const geo = new THREE.TubeGeometry(curve, segs, 1, 9, false)
  const p = geo.attributes.position
  const tmp = new THREE.Vector3()
  const c = new THREE.Vector3()
  const radialSegs = 9
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const radius = rStart + (rEnd - rStart) * Math.pow(t, 0.85)
    curve.getPointAt(t, c)
    for (let j = 0; j <= radialSegs; j++) {
      const idx = i * (radialSegs + 1) + j
      tmp.fromBufferAttribute(p, idx).sub(c).normalize().multiplyScalar(radius).add(c)
      p.setXYZ(idx, tmp.x, tmp.y, tmp.z)
    }
  }
  geo.computeVertexNormals()
  return geo.toNonIndexed()
}

interface PadSpec {
  pos: [number, number, number]
  scale: [number, number, number]
  rotY: number
  color: string
}

function makeArcRing(
  rIn: number,
  rOut: number,
  aStart: number,
  aEnd: number,
  yBase: number,
  height: number,
  segs = 40,
) {
  const shape = new THREE.Shape()
  for (let i = 0; i <= segs; i++) {
    const a = aStart + ((aEnd - aStart) * i) / segs
    const x = Math.cos(a) * rOut
    const z = Math.sin(a) * rOut
    if (i === 0) shape.moveTo(x, -z)
    else shape.lineTo(x, -z)
  }
  for (let i = segs; i >= 0; i--) {
    const a = aStart + ((aEnd - aStart) * i) / segs
    shape.lineTo(Math.cos(a) * rIn, -Math.sin(a) * rIn)
  }
  shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
  g.rotateX(-Math.PI / 2)
  g.translate(0, yBase, 0)
  g.computeVertexNormals()
  return g.index ? g.toNonIndexed() : g
}

function buildRoundaboutAssets() {
  const ground = (dx: number, dz: number) => islandHeight(dx, dz)

  const curbGeo = buildCurbGeometry()
  const moundGeo = buildMoundGeometry()
  const padGeo = buildCloudPadGeometry()

  const trunks: THREE.BufferGeometry[] = []
  const wraps: THREE.BufferGeometry[] = []
  const pads: PadSpec[] = []
  const uplightPositions: [number, number, number][] = []

  const addPadCluster = (
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    hueShift: number,
  ) => {
    // Rich layered Podocarpus cloud pad = 1 wide base cushion + 2 overlapping crown tufts
    const tones = ['#2e5b24', '#396b2b', '#447831', '#4f8536', '#5d913e']
    const baseIdx = Math.max(0, Math.min(3, Math.floor(hueShift)))
    pads.push({
      pos: [cx, cy, cz],
      scale: [rx * 0.38, ry * 0.55, rz * 0.38],
      rotY: (cx * 3.1 + cz * 1.7) % 6.28,
      color: tones[baseIdx],
    })
    pads.push({
      pos: [cx + rx * 0.24, cy + ry * 0.34, cz - rz * 0.16],
      scale: [rx * 0.68, ry * 0.85, rz * 0.66],
      rotY: cx + 1.1,
      color: tones[Math.min(4, baseIdx + 1)],
    })
    pads.push({
      pos: [cx - rx * 0.28, cy + ry * 0.28, cz + rz * 0.18],
      scale: [rx * 0.58, ry * 0.78, rz * 0.58],
      rotY: cz + 2.3,
      color: tones[Math.min(4, baseIdx + 1)],
    })
  }

  // 1. Tall Iconic Central 6.6 m Podocarpus Specimen (reference image)
  {
    const px = -0.1,
      pz = -0.35,
      base = ground(px, pz)
    trunks.push(
      makeBranch(
        [
          [px, base - 0.15, pz],
          [px + 0.08, base + 1.1, pz + 0.06],
          [px - 0.06, base + 2.5, pz - 0.04],
          [px + 0.04, base + 4.1, pz + 0.05],
          [px - 0.04, base + 5.6, pz - 0.02],
          [px, base + 6.45, pz],
        ],
        0.21,
        0.045,
        20,
      ),
    )
    // Teal protective trunk wrap band visible at lower base of real specimen
    const wrap = new THREE.CylinderGeometry(0.185, 0.205, 1.35, 16)
    wrap.translate(px + 0.03, base + 0.62, pz + 0.02)
    wraps.push(wrap.toNonIndexed())
    uplightPositions.push([px + 0.65, ground(px + 0.65, pz + 0.55) + 0.04, pz + 0.55])

    const tiers: [number, number, number, number, number, number][] = [
      // [ox, oy, oz, rx, ry, rz]
      [-1.08, 1.85, 0.42, 0.88, 0.36, 0.76],
      [1.02, 2.02, -0.32, 0.84, 0.34, 0.74],
      [0.35, 2.38, 0.92, 0.78, 0.32, 0.7],
      [-0.65, 2.86, -0.78, 0.82, 0.35, 0.72],
      [0.95, 3.22, 0.28, 0.8, 0.34, 0.72],
      [-1.05, 3.68, 0.24, 0.84, 0.35, 0.74],
      [0.24, 4.18, -0.72, 0.76, 0.33, 0.68],
      [-0.58, 4.65, 0.42, 0.72, 0.32, 0.64],
      [0.56, 5.12, 0.14, 0.66, 0.31, 0.58],
      [-0.22, 5.62, -0.18, 0.58, 0.3, 0.52],
      [0.02, 6.22, 0.02, 0.54, 0.36, 0.5],
    ]
    tiers.forEach(([ox, oy, oz, rx, ry, rz], idx) => {
      trunks.push(
        makeBranch(
          [
            [px, base + oy - 0.18, pz],
            [px + ox * 0.55, base + oy - 0.06, pz + oz * 0.55],
            [px + ox, base + oy + 0.02, pz + oz],
          ],
          0.075 * (1 - idx * 0.045),
          0.026,
          8,
        ),
      )
      addPadCluster(px + ox, base + oy + 0.12, pz + oz, rx, ry * 1.35, rz, idx / 3)
    })
  }

  // 2. Four Sweeping Flanking Sculpted Bonsai 罗汉松
  const flanking: {
    x: number
    z: number
    h: number
    leanX: number
    leanZ: number
    pads: [number, number, number, number, number, number][]
  }[] = [
    {
      x: -2.65,
      z: 0.78,
      h: 2.85,
      leanX: -0.45,
      leanZ: 0.35,
      pads: [
        [-1.02, 1.15, 0.25, 0.78, 0.3, 0.66],
        [0.42, 1.38, 0.68, 0.72, 0.28, 0.62],
        [-0.35, 1.72, -0.62, 0.68, 0.28, 0.58],
        [-0.85, 2.08, 0.15, 0.66, 0.28, 0.58],
        [0.18, 2.38, -0.1, 0.62, 0.28, 0.54],
        [-0.38, 2.75, 0.22, 0.58, 0.32, 0.52],
      ],
    },
    {
      x: 2.55,
      z: 0.55,
      h: 2.95,
      leanX: 0.42,
      leanZ: 0.22,
      pads: [
        [0.96, 1.18, 0.22, 0.8, 0.3, 0.66],
        [-0.38, 1.46, 0.62, 0.72, 0.28, 0.6],
        [0.48, 1.82, -0.58, 0.68, 0.28, 0.58],
        [0.72, 2.18, 0.18, 0.65, 0.28, 0.56],
        [-0.12, 2.48, -0.12, 0.6, 0.28, 0.52],
        [0.34, 2.86, 0.12, 0.58, 0.32, 0.52],
      ],
    },
    {
      x: -1.35,
      z: -2.35,
      h: 3.15,
      leanX: -0.22,
      leanZ: -0.35,
      pads: [
        [-0.88, 1.35, -0.18, 0.72, 0.29, 0.64],
        [0.62, 1.62, -0.36, 0.68, 0.28, 0.58],
        [-0.18, 2.05, 0.46, 0.64, 0.28, 0.56],
        [0.25, 2.45, -0.25, 0.62, 0.28, 0.54],
        [-0.35, 2.82, -0.1, 0.56, 0.28, 0.5],
        [-0.12, 3.12, -0.22, 0.5, 0.3, 0.46],
      ],
    },
    {
      x: 1.55,
      z: -2.15,
      h: 2.75,
      leanX: 0.28,
      leanZ: -0.24,
      pads: [
        [0.82, 1.25, -0.24, 0.7, 0.28, 0.6],
        [-0.55, 1.52, -0.18, 0.64, 0.27, 0.56],
        [0.28, 1.92, 0.38, 0.62, 0.27, 0.54],
        [-0.18, 2.28, -0.22, 0.56, 0.27, 0.5],
        [0.26, 2.65, -0.18, 0.52, 0.28, 0.48],
      ],
    },
  ]

  flanking.forEach((p, fi) => {
    const base = ground(p.x, p.z)
    trunks.push(
      makeBranch(
        [
          [p.x, base - 0.14, p.z],
          [p.x + p.leanX * 0.4, base + p.h * 0.38, p.z + p.leanZ * 0.4],
          [p.x + p.leanX * 0.85, base + p.h * 0.72, p.z + p.leanZ * 0.85],
          [p.x + p.leanX, base + p.h, p.z + p.leanZ],
        ],
        0.125,
        0.036,
        14,
      ),
    )
    if (fi < 2) {
      const wrap = new THREE.CylinderGeometry(0.115, 0.13, 0.72, 12)
      wrap.translate(p.x + p.leanX * 0.12, base + 0.34, p.z + p.leanZ * 0.12)
      wraps.push(wrap.toNonIndexed())
    }
    uplightPositions.push([p.x * 0.78, ground(p.x * 0.78, p.z * 0.78) + 0.04, p.z * 0.78])
    p.pads.forEach(([ox, oy, oz, rx, ry, rz], idx) => {
      trunks.push(
        makeBranch(
          [
            [p.x + p.leanX * (oy / p.h), base + oy - 0.14, p.z + p.leanZ * (oy / p.h)],
            [p.x + ox, base + oy + 0.02, p.z + oz],
          ],
          0.046,
          0.02,
          7,
        ),
      )
      addPadCluster(p.x + ox, base + oy + 0.1, p.z + oz, rx, ry * 1.35, rz, 0.4 + idx * 0.55)
    })
  })

  // 3. Sculpted Natural Landscape Boulders (iconic upright monolith stone + 3 low mossy boulders)
  const monolithPos: [number, number] = [-0.25, 2.45]
  const monolithBase = ground(...monolithPos)
  uplightPositions.push([
    monolithPos[0] + 0.15,
    ground(monolithPos[0] + 0.15, monolithPos[1] + 0.85) + 0.04,
    monolithPos[1] + 0.85,
  ])
  const boulders = [
    makeBoulder(7711, 0.62, 0.92, 0.54, monolithPos[0], monolithBase + 0.34, monolithPos[1], -0.22, true),
  ]

  // 4. Outer curved bevelled granite curbs, white painted edge lines & spherical granite bollards
  // Openings cleanly match the 4 roads (West, East, North, South).
  const arcDefs: [number, number, boolean][] = [
    [-Math.PI / 2 + 0.34, -0.3358, true], // NE: Canteen SW corner (meets straight south curb z=-104.72 flush!)
    [-Math.PI + 0.38, -Math.PI / 2 - 0.34, true], // NW: Box Plaza SE corner
    [0.34, Math.PI - 0.38, false], // S/SE: Library Garden (already has south bollards)
  ]
  const outerCurbGeos: THREE.BufferGeometry[] = []
  const outerCapGeos: THREE.BufferGeometry[] = []
  const gutterGeos: THREE.BufferGeometry[] = []
  const bollardPositions: [number, number][] = []
  for (const [a0, a1, addBollards] of arcDefs) {
    outerCurbGeos.push(makeArcRing(14.22, 14.66, a0, a1, 0.114, 0.126, 36))
    outerCapGeos.push(makeArcRing(14.26, 14.64, a0, a1, 0.232, 0.022, 36))
    gutterGeos.push(makeArcRing(14.06, 14.19, a0, a1, 0.125, 0.008, 36))
    if (addBollards) {
      const n = 5
      for (let i = 0; i < n; i++) {
        const a = a0 + 0.14 + ((a1 - a0 - 0.28) * i) / (n - 1)
        bollardPositions.push([14.78 * Math.cos(a), 14.78 * Math.sin(a)])
      }
    }
  }

  return {
    curbGeo,
    moundGeo,
    padGeo,
    trunkGeo: mergeGeometries(trunks),
    wrapGeo: mergeGeometries(wraps),
    boulderGeo: mergeGeometries(boulders),
    outerCurbGeo: mergeGeometries(outerCurbGeos),
    outerCapGeo: mergeGeometries(outerCapGeos),
    gutterGeo: mergeGeometries(gutterGeos),
    bollardPositions,
    pads,
    uplightPositions,
    needles: buildNeedleCards(pads),
    grass: buildIslandGrass(),
    shrubs: islandShrubs(),
    clumps: islandClumps(),
    rocks: islandRocks(),
  }
}

function needleTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const c = canvas.getContext('2d')!
  c.clearRect(0, 0, 128, 128)
  for (let i = 0; i < 140; i++) {
    const x = 64 + Math.cos(i * 1.7) * (18 + (i % 9) * 3.2)
    const y = 70 + Math.sin(i * 2.1) * (16 + (i % 7) * 3.4)
    c.fillStyle = i % 3 === 0 ? '#7eaa48' : i % 3 === 1 ? '#4f7c30' : '#679640'
    c.beginPath()
    c.ellipse(x, y, 5.5 + (i % 4), 3.2 + (i % 3), i * 0.4, 0, Math.PI * 2)
    c.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function needleGeometry() {
  const g = new THREE.BufferGeometry()
  const p = [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0, 0, 0, -0.5, 0, 0, 0.5, 0, 1, 0.5, 0, 1, -0.5]
  const uv = [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  g.computeVertexNormals()
  return g
}

interface NeedleCard {
  pos: [number, number, number]
  scale: [number, number, number]
  rot: [number, number, number]
  color: string
}

function buildNeedleCards(pads: PadSpec[]) {
  const cards: NeedleCard[] = []
  pads.forEach((pad, pi) => {
    const count = 62
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + pi * 0.37
      const ring = 0.15 + (i % 6) * 0.16
      const reach = 1.7
      const dx = Math.cos(a) * pad.scale[0] * ring * reach
      const dz = Math.sin(a) * pad.scale[2] * ring * reach
      const dy = pad.scale[1] * ((i % 5) * 0.16 - 0.18)
      cards.push({
        pos: [pad.pos[0] + dx, pad.pos[1] + dy, pad.pos[2] + dz],
        scale: [0.7 + (i % 4) * 0.08, 0.24 + (i % 3) * 0.04, 0.64],
        rot: [-1.15 + (i % 3) * 0.12, a, ((i % 3) - 1) * 0.1],
        color: i % 3 === 0 ? '#86ad4c' : i % 3 === 1 ? '#5c8a34' : '#719c3e',
      })
    }
  })
  return cards
}

function buildIslandGrass() {
  const items: { pos: [number, number, number]; scale: number; yaw: number; color: string }[] = []
  const tones = ['#7d9a42', '#8eaa4c', '#6f8c38', '#9bb456', '#759640']
  let seed = 9041
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 1680; i++) {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand()) * 5.72
    const dx = Math.cos(a) * r
    const dz = Math.sin(a) * r
    if (Math.hypot(dx + 0.25, dz - 2.45) < 0.85) continue
    items.push({
      pos: [dx, islandHeight(dx, dz) - 0.01, dz],
      scale: 0.2 + rand() * 0.12,
      yaw: rand() * Math.PI * 2,
      color: tones[Math.floor(rand() * tones.length)],
    })
  }
  return items
}

function islandShrubs(): Placement[] {
  const spots: [number, number, number][] = [
    [-3.4, 1.6, 1.15],
    [-2.1, 2.7, 0.95],
    [3.2, 1.8, 1.2],
    [2.2, -2.8, 1.05],
    [-1.6, -3.1, 1.1],
    [0.4, 3.3, 0.9],
    [-4.1, -0.6, 0.85],
    [4.0, -0.4, 0.9],
    [1.1, 2.2, 0.8],
    [-0.8, -1.4, 0.75],
    [3.6, -2.2, 0.82],
    [-3.0, -2.4, 0.88],
  ]
  return spots.map(([x, z, w], i) => [x, islandHeight(x, z) - 0.02, z, w, i * 0.7])
}

function islandClumps(): Placement[] {
  const items: Placement[] = []
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.2
    const r = 4.6 + (i % 3) * 0.28
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    items.push([x, islandHeight(x, z) - 0.01, z, 0.42 + (i % 4) * 0.06, a])
  }
  return items
}

function islandRocks(): Placement[] {
  return [
    [-2.25, islandHeight(-2.25, 1.85) - 0.04, 1.85, 1.15, 0.4],
    [2.08, islandHeight(2.08, 1.65) - 0.04, 1.65, 1.05, -0.6],
    [0.82, islandHeight(0.82, -2.05) - 0.03, -2.05, 0.92, 1.1],
  ]
}

function IslandBushes({ items }: { items: Placement[] }) {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 2)
    const p = g.attributes.position
    const v = new THREE.Vector3()
    const noise = createNoise2D(seeded(3311))
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const n = 0.82 + 0.22 * noise(v.x * 2.4, v.z * 2.4 + v.y)
      p.setXYZ(i, v.x * n, Math.max(-0.15, v.y) * 0.72 * n, v.z * n)
    }
    g.computeVertexNormals()
    return g
  }, [])
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    items.forEach(([x, y, z, w, yaw], i) => {
      for (const lobe of [0, 1]) {
        const k = i * 2 + lobe
        dummy.position.set(x + (lobe ? 0.22 : -0.08), y + w * (lobe ? 0.2 : 0.3), z + (lobe ? -0.12 : 0.06))
        dummy.scale.set(w * (lobe ? 0.3 : 0.42), w * (lobe ? 0.26 : 0.34), w * (lobe ? 0.28 : 0.4))
        dummy.rotation.set(0, yaw + lobe, 0)
        dummy.updateMatrix()
        ref.current.setMatrixAt(k, dummy.matrix)
        ref.current.setColorAt(k, color.set(k % 2 ? '#5a8434' : '#6d9840'))
      }
    })
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [items])
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length * 2]} castShadow receiveShadow frustumCulled>
      <meshStandardMaterial roughness={0.88} />
    </instancedMesh>
  )
}

export function PodocarpusRoundabout({ night }: { night: boolean }) {
  const [rx, rz] = ring
  const assets = useMemo(buildRoundaboutAssets, [])
  const padMeshRef = useRef<THREE.InstancedMesh>(null!)
  const needleMeshRef = useRef<THREE.InstancedMesh>(null!)
  const grassMeshRef = useRef<THREE.InstancedMesh>(null!)
  const needles = useMemo(needleTexture, [])
  const needleGeo = useMemo(needleGeometry, [])
  const grassGeo = useMemo(() => grassBlades(6), [])

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    assets.pads.forEach((pad, i) => {
      dummy.position.set(...pad.pos)
      dummy.scale.set(...pad.scale)
      dummy.rotation.set(0, pad.rotY, 0)
      dummy.updateMatrix()
      padMeshRef.current.setMatrixAt(i, dummy.matrix)
      padMeshRef.current.setColorAt(i, color.set(pad.color))
    })
    padMeshRef.current.instanceMatrix.needsUpdate = true
    if (padMeshRef.current.instanceColor) padMeshRef.current.instanceColor.needsUpdate = true
    padMeshRef.current.computeBoundingSphere()

    assets.needles.forEach((card, i) => {
      dummy.position.set(...card.pos)
      dummy.scale.set(...card.scale)
      dummy.rotation.set(...card.rot)
      dummy.updateMatrix()
      needleMeshRef.current.setMatrixAt(i, dummy.matrix)
      needleMeshRef.current.setColorAt(i, color.set(card.color))
    })
    needleMeshRef.current.instanceMatrix.needsUpdate = true
    if (needleMeshRef.current.instanceColor) needleMeshRef.current.instanceColor.needsUpdate = true
    needleMeshRef.current.computeBoundingSphere()

    assets.grass.forEach((tuft, i) => {
      dummy.position.set(...tuft.pos)
      dummy.scale.set(tuft.scale * 1.2, tuft.scale, tuft.scale * 1.2)
      dummy.rotation.set(0, tuft.yaw, 0)
      dummy.updateMatrix()
      grassMeshRef.current.setMatrixAt(i, dummy.matrix)
      grassMeshRef.current.setColorAt(i, color.set(tuft.color))
    })
    grassMeshRef.current.instanceMatrix.needsUpdate = true
    if (grassMeshRef.current.instanceColor) grassMeshRef.current.instanceColor.needsUpdate = true
    grassMeshRef.current.computeBoundingSphere()
  }, [assets])

  return (
    <group position={[rx, 0, rz]}>
      {/* Smooth 96-segment bevelled circular granite curb */}
      <mesh geometry={assets.curbGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#d5d2c8" roughness={0.68} />
      </mesh>
      {/* Organic sculpted campus turf mound using normalized PBR CampusSurface */}
      <mesh geometry={assets.moundGeo} receiveShadow>
        <CampusSurface id="grass_ground" repeat={[4.2, 4.2]} color="#8aa056" vertices />
      </mesh>
      <instancedMesh
        ref={grassMeshRef}
        args={[grassGeo, undefined, assets.grass.length]}
        receiveShadow
        frustumCulled
      >
        <meshStandardMaterial roughness={0.9} side={THREE.DoubleSide} />
      </instancedMesh>
      <Plantings name="shrub_03" items={assets.shrubs} />
      <Plantings name="grass_medium_02" items={assets.clumps} />
      <Plantings name="rock_07" items={assets.rocks} />
      <IslandBushes items={assets.shrubs} />
      {/* Curved gnarled Podocarpus trunks & spreading branches */}
      <mesh geometry={assets.trunkGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#524032" roughness={0.92} />
      </mesh>
      {/* Teal protective trunk wraps matching real photos */}
      <mesh geometry={assets.wrapGeo} castShadow>
        <meshStandardMaterial color="#3b8a78" roughness={0.85} />
      </mesh>
      {/* Natural sculpted monolith & river boulders */}
      <mesh geometry={assets.boulderGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#8c877c" roughness={0.92} />
      </mesh>
      {/* Instanced lush cloud-pruned foliage pads */}
      <instancedMesh
        ref={padMeshRef}
        args={[assets.padGeo, undefined, assets.pads.length]}
        castShadow
        receiveShadow
        frustumCulled
      >
        <meshStandardMaterial roughness={0.84} metalness={0.0} />
      </instancedMesh>
      <instancedMesh
        ref={needleMeshRef}
        args={[needleGeo, undefined, assets.needles.length]}
        castShadow
        receiveShadow
        frustumCulled
      >
        <meshStandardMaterial
          map={needles}
          alphaTest={0.35}
          transparent
          side={THREE.DoubleSide}
          roughness={0.86}
        />
      </instancedMesh>
      {/* Outer curved bevelled granite curbs & white painted gutter edge lines */}
      <mesh geometry={assets.outerCurbGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#8f9498" roughness={0.82} />
      </mesh>
      <mesh geometry={assets.outerCapGeo} receiveShadow>
        <meshStandardMaterial color="#c4c7c4" roughness={0.72} />
      </mesh>
      <mesh geometry={assets.gutterGeo}>
        <meshBasicMaterial color="#f0f0ea" polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* Polished spherical grey granite bollards along NE (Canteen SW) & NW (Box Plaza SE) arcs */}
      {assets.bollardPositions.map(([bx, bz], i) => (
        <group key={i} position={[bx, 0.23, bz]}>
          <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.24, 0.28, 0.12, 16]} />
            <meshStandardMaterial color="#969a9d" roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <sphereGeometry args={[0.27, 18, 14]} />
            <meshStandardMaterial color="#c8cac6" roughness={0.48} metalness={0.05} />
          </mesh>
        </group>
      ))}
      {/* Warm night accent uplight fixtures */}
      {assets.uplightPositions.map(([ux, uy, uz], idx) => (
        <group key={idx} position={[ux, uy, uz]}>
          <mesh>
            <cylinderGeometry args={[0.11, 0.13, 0.08, 12]} />
            <meshStandardMaterial color="#3a3f44" metalness={0.65} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.015, 12]} />
            {night ? (
              <meshBasicMaterial color="#ffe3a4" />
            ) : (
              <meshStandardMaterial color="#d8d4c8" roughness={0.3} />
            )}
          </mesh>
        </group>
      ))}
    </group>
  )
}
