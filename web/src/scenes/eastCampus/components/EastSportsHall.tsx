import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshStandardMaterial,
  Quaternion,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { eastHall, floor, sportsGrade } from '../../../config/sportsPlan'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'

const [x, z, width, depth] = eastHall
const halfWidth = width / 2
const front = z - depth / 2
const back = z + depth / 2
const xF = x - halfWidth
const xB = x + halfWidth
const baseTop = floor + 1.72
const tierH = 2.0
const tierGap = 0.16
const yTop = baseTop + 0.16 + 3 * tierH + 2 * tierGap
const bayCount = 10
const pitch = depth / bayCount
const kit = new Kit()
const whiteFrame: BufferGeometry[] = []
const darkFrame: BufferGeometry[] = []
const ribs: BufferGeometry[] = []
const roofPieces: BufferGeometry[] = []
const fascia: BufferGeometry[] = []

function bar(target: BufferGeometry[], a: Vector3, b: Vector3, radius: number) {
  const axis = b.clone().sub(a)
  const g = new CylinderGeometry(radius, radius, axis.length(), 6)
  g.rotateZ(Math.PI / 2)
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), axis.normalize()))
  g.translate(...a.clone().lerp(b, 0.5).toArray())
  target.push(g)
}

function skin(rows: Vector3[][]) {
  const p: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const count = rows[0].length
  rows.forEach((row, j) =>
    row.forEach((v, i) => {
      p.push(v.x, v.y, v.z)
      uv.push(i / (count - 1), j / (rows.length - 1))
      const k = j * count + i
      if (i && j) indices.push(k - count - 1, k - count, k, k - count - 1, k, k - 1)
    }),
  )
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Three horizontal tensioned-fabric bands wrapping the field-facing grandstand,
// each bay gently cushioning outward between the white masts (reference image / 144943).
for (let tier = 0; tier < 3; tier++) {
  const yb = baseTop + 0.16 + tier * (tierH + tierGap)
  const rows: Vector3[][] = []
  for (let r = 0; r <= 5; r++) {
    const t = r / 5
    const row: Vector3[] = []
    for (let b = 0; b < bayCount; b++) {
      for (let s = 0; s < 6; s++) {
        const u = s / 6
        const pillow =
          Math.pow(Math.sin(Math.PI * t), 0.72) * (0.32 + 0.68 * Math.pow(Math.sin(Math.PI * u), 0.85))
        const scallop = 0.085 * Math.sin(Math.PI * u)
        row.push(new Vector3(xF - 0.24 * pillow, yb + t * (tierH + scallop * t), front + (b + u) * pitch))
      }
    }
    row.push(new Vector3(xF, yb + tierH, back))
    rows.push(row)
  }
  roofPieces.push(skin(rows))
}

// North and south return faces carry the same three rounded white bands.
for (const [end, dir] of [
  [front, -1],
  [back, 1],
] as const) {
  for (let tier = 0; tier < 3; tier++) {
    const yb = baseTop + 0.16 + tier * (tierH + tierGap)
    const rows: Vector3[][] = []
    for (let r = 0; r <= 4; r++) {
      const t = r / 4
      const row: Vector3[] = []
      for (let s = 0; s <= 12; s++) {
        const u = s / 12
        const bayU = (u * 2) % 1
        const pillow = Math.pow(Math.sin(Math.PI * t), 0.75) * (0.3 + 0.7 * Math.sin(Math.PI * (bayU === 0 ? 0 : bayU)))
        row.push(new Vector3(xF + width * u, yb + t * tierH, end + dir * (0.05 + 0.16 * pillow)))
      }
      rows.push(row)
    }
    roofPieces.push(skin(rows))
  }
}

// Repeated white tensile sail bays: each membrane billows between the perimeter
// masts with a peak mid-bay and saddles at the seams, climbing from the field-side
// eave up to the rear parapet.
const sailEdge = (u: number) => floor + 8.55 + 1.95 * u
const sailFold = (v: number) => 0.45 + 0.55 * (1 - Math.abs(2 * v - 1))
const sailHump = (u: number, v: number) => 2.4 * Math.pow(Math.sin(Math.PI * u), 0.85) * sailFold(v)
for (let b = 0; b < bayCount; b++) {
  const z0 = front + b * pitch
  const rows: Vector3[][] = []
  for (let r = 0; r <= 7; r++) {
    const v = r / 7
    const row: Vector3[] = []
    for (let c = 0; c <= 12; c++) {
      const u = c / 12
      const xx = xF - 0.55 + (width + 1.1) * u
      const frontCurl =
        0.45 * Math.pow(Math.sin(Math.PI * v), 1.4) * (0.5 + 0.5 * Math.sin(Math.PI * u)) * Math.pow(1 - u, 2)
      row.push(new Vector3(xx, sailEdge(u) + sailHump(u, v) + frontCurl, z0 + pitch * v))
    }
    rows.push(row)
  }
  roofPieces.push(skin(rows))
}

// Seam ribs across each bay boundary, front & rear eave tubes, and the masts +
// stay rigging that project above the sail roof.
for (let i = 0; i <= bayCount; i++) {
  const zs = front + i * pitch
  const seam = Array.from({ length: 13 }, (_, c) => {
    const u = c / 12
    return new Vector3(
      xF - 0.55 + (width + 1.1) * u,
      sailEdge(u) + 2.4 * 0.45 * Math.pow(Math.sin(Math.PI * u), 0.85) - 0.03,
      zs,
    )
  })
  ribs.push(new TubeGeometry(new CatmullRomCurve3(seam), 26, 0.032, 5, false))

  const frontTop = new Vector3(xF - 1.05, floor + 14.6, zs)
  const rearTop = new Vector3(xB + 1.2, floor + 14.3, zs)
  bar(whiteFrame, new Vector3(xF - 0.5, floor + 8.35, zs), frontTop, 0.064)
  bar(whiteFrame, new Vector3(xB + 0.4, floor + 9.6, zs), rearTop, 0.064)
  bar(darkFrame, new Vector3(xF - 0.5, floor + 8.35, zs), new Vector3(xF - 0.5, floor + 9.0, zs), 0.038)
  bar(darkFrame, new Vector3(xF - 0.5, floor + 9.0, zs), new Vector3(xF - 0.92, floor + 8.42, zs), 0.026)
  for (const side of [-1, 1]) {
    const zc = zs + side * pitch * 0.5
    if (zc < front - 0.1 || zc > back + 0.1) continue
    bar(whiteFrame, frontTop, new Vector3(xF - 0.55 + (width + 1.1) * 0.56, sailEdge(0.56) + sailHump(0.56, 0.5), zc), 0.022)
    bar(whiteFrame, rearTop, new Vector3(xF - 0.55 + (width + 1.1) * 0.9, sailEdge(0.9) + sailHump(0.9, 0.5), zc), 0.022)
  }
}
bar(fascia, new Vector3(xF - 0.57, floor + 8.53, front), new Vector3(xF - 0.57, floor + 8.53, back), 0.05)
bar(fascia, new Vector3(xB + 0.57, floor + 10.47, front), new Vector3(xB + 0.57, floor + 10.47, back), 0.05)

// Close the two sail gables above the facade bands.
for (const end of [front, back]) {
  const bottom = Array.from({ length: 9 }, (_, i) => new Vector3(xF + (width * i) / 8, floor + 8.14, end))
  const top = Array.from({ length: 9 }, (_, i) => {
    const x = xF + (width * i) / 8
    const u = (x - (xF - 0.55)) / (width + 1.1)
    return new Vector3(x, sailEdge(u) + 2.4 * 0.45 * Math.pow(Math.sin(Math.PI * u), 0.85) - 0.09, end)
  })
  roofPieces.push(skin([bottom, top]))
}

// Grey concrete base wall with service doors, pilasters and damp plinth.
kit.pave([x, z, width + 0.17, depth + 0.22], '#8d918c', floor + 0.51, floor - sportsGrade(x, z) + 0.53)
kit.boxes.push([xF + 0.2, (floor - 0.35 + baseTop) / 2, z, 0.42, baseTop - floor + 0.35, depth, '#898b85'])
kit.boxes.push([xF + 0.02, floor + 0.02, z, 0.12, 0.3, depth, '#6c706c'])
kit.boxes.push([xB - 0.02, (floor - 0.35 + yTop + 0.1) / 2, z, 0.34, yTop + 0.45 - floor, depth, '#c9c6b8'])
for (let tier = 0; tier < 2; tier++) {
  const y = baseTop + 0.16 + (tier + 1) * tierH + tier * tierGap + tierGap / 2
  kit.boxes.push([xF - 0.015, y, z, 0.07, 0.16, depth, '#6f7471'])
  kit.boxes.push([xB + 0.155, y, z, 0.06, 0.16, depth, '#8d9089'])
}
for (let i = 0; i <= bayCount; i++) {
  const pz = front + i * pitch
  kit.boxes.push([xF - 0.03, baseTop - 0.85, pz, 0.09, 1.56, 0.26, '#757973'])
  kit.boxes.push([xB + 0.15, yTop / 2 + floor / 2 + 0.25, pz, 0.24, yTop - floor + 0.3, 0.26, '#d3d0c1'])
}

// Two cream portal towers break the white bands, each with a dark service door at its foot.
for (const pz of [-51.2, -14.2]) {
  const bottom = floor - 0.35
  const top = yTop + 0.12
  kit.boxes.push([xF - 0.1, (bottom + top) / 2, pz, 0.38, top - bottom, 3.3, '#dbd7c7'])
  for (const s of [-1, 1]) kit.boxes.push([xF - 0.3, (bottom + top) / 2, pz + s * 1.72, 0.1, top - bottom, 0.14, '#c2beaf'])
  kit.boxes.push([xF - 0.31, floor + 1.22, pz, 0.09, 2.28, 1.78, '#252b2e'])
  kit.glass.push([xF - 0.36, floor + 1.34, pz, 0.06, 1.88, 1.48, '#3a4a4d'])
  for (const s of [-1, 1]) kit.boxes.push([xF - 0.33, floor + 1.3, pz + s * 0.58, 0.06, 1.92, 0.055, '#565f62'])
  kit.boxes.push([xF - 0.31, floor + 2.5, pz, 0.12, 0.12, 1.96, '#c9c5b6'])
  kit.boxes.push([xF - 0.29, top - 0.35, pz, 0.16, 0.16, 3.42, '#cbc7b8'])
}

// Stepped concrete bleachers rising inside the stand.
for (let r = 0; r < 9; r++) {
  const bx = xF + 1.65 + r * 1.02
  const top = floor + 2.25 + r * 0.58
  kit.boxes.push([bx, (top + floor - 0.3) / 2, z, 1.02, top - floor + 0.3, depth - 1.3, '#9c9e98'])
}

const panels = mergeGeometries(roofPieces)
const structure = mergeGeometries(whiteFrame)
const bracing = mergeGeometries(darkFrame)
const seams = mergeGeometries(ribs)
const eaves = mergeGeometries(fascia)
const canvas = new MeshStandardMaterial({ color: '#f0eee5', side: DoubleSide, roughness: 0.78 })
const whiteSteel = new MeshStandardMaterial({ color: '#f2f0e9', roughness: 0.52, metalness: 0.08 })
const steel = new MeshStandardMaterial({ color: '#7f8585', roughness: 0.58, metalness: 0.22 })

export function EastSportsHall() {
  return (
    <>
      <SiteKit kit={kit} />
      <mesh geometry={panels} material={canvas} castShadow receiveShadow />
      <mesh geometry={seams} castShadow>
        <meshStandardMaterial color="#d9d7ca" roughness={0.74} />
      </mesh>
      <mesh geometry={structure} material={whiteSteel} castShadow />
      <mesh geometry={bracing} material={steel} castShadow />
      <mesh geometry={eaves} material={whiteSteel} castShadow />
    </>
  )
}
