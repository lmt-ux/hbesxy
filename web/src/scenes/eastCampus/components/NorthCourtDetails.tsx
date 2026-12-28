import { BufferGeometry, DoubleSide, CatmullRomCurve3, CylinderGeometry, PlaneGeometry, Quaternion, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { courtAisles, courtBenches, floor, northCourts, northPostOffset, tables } from '../../../config/sportsPlan'
import { local } from '../../../config/planScale'
import type { Kit } from '../../../engine/components/SiteKit'

const uprights: BufferGeometry[] = [], cords: BufferGeometry[] = [], rings: BufferGeometry[] = []
const legs: BufferGeometry[] = [], arches: BufferGeometry[] = [], boards: BufferGeometry[] = []
const white = '#eaece6', frame = '#16794e'
const up = new Vector3(0, 1, 0)

function rod(parts: BufferGeometry[], a: Vector3, b: Vector3, radius: number) {
  const dir = b.clone().sub(a)
  const g = new CylinderGeometry(radius, radius, dir.length(), 6, 1, true)
  g.applyQuaternion(new Quaternion().setFromUnitVectors(up, dir.normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  parts.push(g)
}

// Fixed outdoor tables have a pair of long arched runners visible from the courts.
for (const [x, z] of tables) {
  for (const s of [-1, 1]) {
    const points = Array.from({ length: 13 }, (_, i) => {
      const t = i / 6 - 1
      return new Vector3(x + s * 0.43, floor + 0.71 - 0.665 * t * t, z + 0.94 * t)
    })
    arches.push(new TubeGeometry(new CatmullRomCurve3(points), 18, 0.028, 7))
    for (const sign of [-1, 1])
      rod(arches, points[6 + sign * 4], new Vector3(x + s * 0.43, floor + 0.72, z + sign * 0.89), 0.018)
  }
}

for (const [x, z, w, d] of courtBenches) {
  const alongZ = w < d
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      const curve = [0.025, 0.085, 0.22, 0.35, 0.415].map((y, i) => {
        const u = side * [0.15, 0.082, 0.032, 0.072, 0.15][i]
        return new Vector3(x + (alongZ ? u : s * 0.65), floor + y, z + (alongZ ? s * 0.65 : u))
      })
      legs.push(new TubeGeometry(new CatmullRomCurve3(curve), 10, 0.024, 6))
    }
  }
}
for (const [x, z] of northCourts) {
  for (const s of [-1, 1]) {
    const board = z + s * local(12.8)
    const pane = new PlaneGeometry(local(1.8), 1.05)
    pane.translate(x, floor + 3.475, board)
    boards.push(pane)
    const rimZ = z + s * local(12.425)
    const ring = new TorusGeometry(local(0.225), 0.013, 6, 36)
    ring.rotateX(Math.PI / 2)
    rings.push(ring.translate(x, floor + 3.05, rimZ))
    const knot = (i: number, row: number) => {
      const a = (i + row * 0.5) * Math.PI / 6
      const radius = local(0.225 - row * 0.022)
      return new Vector3(x + Math.cos(a) * radius, floor + 3.05 - 0.1 * row, rimZ + Math.sin(a) * radius)
    }
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 4; j++) {
        const top = knot(i, j)
        rod(cords, top, knot(i, j + 1), 0.0045)
        rod(cords, top, knot(i - 1, j + 1), 0.0045)
      }
    }
    const joint = new Vector3(x, floor + 3.29, (board + z + s * northPostOffset) / 2)
    rod(uprights, joint, new Vector3(x, floor + 3.94, z + s * northPostOffset), 0.034)
    for (const side of [-1, 1])
      rod(uprights, joint, new Vector3(x + side * 0.57, floor + 3.93, board), 0.028)
  }
}

export function addNorthCourts(k: Kit) {
  for (const [x, z, w, d] of courtBenches) {
    const alongZ = w < d
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * 0.094
      k.slab([x + (alongZ ? off : 0), z + (alongZ ? 0 : off), alongZ ? 0.083 : w, alongZ ? d : 0.083],
        i % 2 ? '#d8ac55' : '#e4be6c', floor + 0.46, 0.05)
    }
    for (const s of [-1, 1])
      k.slab([x + (alongZ ? 0 : s * 0.65), z + (alongZ ? s * 0.65 : 0),
        alongZ ? 0.36 : 0.08, alongZ ? 0.08 : 0.36], '#252928', floor + 0.04, 0.04)
  }
  for (const [x, z] of northCourts) {
    for (const s of [-1, 1]) {
      const post = z + s * northPostOffset
      const board = z + s * local(12.8)
      k.slab([x, post, 0.42, 0.43], frame, floor + 0.05, 0.05)
      k.slab([x, post, 0.195, 0.22], frame, floor + 3.97, 3.97)
      k.slab([x, (post + board) / 2, 0.13, Math.abs(post - board)], frame, floor + 3.35, 0.12)
      k.slab([x, board - s * 0.078, 0.14, 0.18], '#a84930', floor + 3.07, 0.068)
      for (const side of [-1, 1]) {
        k.slab([x + side * 0.73, board, 0.04, 0.052], frame, floor + 4, 1.05)
        k.slab([x, board, 1.5, 0.052], side < 0 ? frame : white, floor + 3.495 + side * 0.505, 0.04)
        k.slab([x + side * 0.246, board - s * 0.03, 0.029, 0.021], white, floor + 3.47, 0.41)
        k.slab([x, board - s * 0.03, 0.52, 0.021], white, floor + 3.28 + side * 0.19, 0.029)
      }
    }
  }
  // The paired masts flank the grate. Each is fixed to a small bolted baseplate.
  for (const x of courtAisles) {
    for (const z of [-74.8, -65.65, -53.5]) {
      for (const s of [-1, 1]) {
        const u = x + s * 0.32
        k.slab([u, z, 0.3, 0.29], '#c4c1ae', floor + 0.041, 0.041)
        k.cylinders.push([u, floor + 3.24, z, 0.104, 6.48, 0.104, white])
        for (const dx of [-0.1, 0.1])
          for (const dz of [-0.1, 0.1])
            k.cylinders.push([u + dx, floor + 0.071, z + dz, 0.025, 0.064, 0.025, '#484642'])
        k.boxes.push([u + s * 0.32, floor + 6.46, z, 0.88, 0.056, 0.052, white, 0, 0, 0.64 * s])
        k.boxes.push([u + s * 0.71, floor + 6.73, z, 0.32, 0.078, 0.42, '#40484c', 0, 0, 0.32 * s])
        k.boxes.push([u + s * 0.72, floor + 6.685, z, 0.28, 0.022, 0.37, '#e5e3d5', 0, 0, 0.32 * s])
      }
    }
  }
}

const parts = [
  [mergeGeometries(arches), '#a24039'],
  [mergeGeometries(legs), '#242728'],
  [mergeGeometries(uprights), frame],
  [mergeGeometries(rings), '#c94b31'],
  [mergeGeometries(cords), '#e1ded4'],
] as const
const glass = mergeGeometries(boards)

export function NorthCourtDetails() {
  return (
    <>
      {parts.map(([geometry, color]) => (
        <mesh key={color} geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial color={color} roughness={0.52} />
        </mesh>
      ))}
      <mesh geometry={glass}>
        <meshStandardMaterial color="#c2dfdc" transparent opacity={0.27} roughness={0.23} side={DoubleSide} depthWrite={false} />
      </mesh>
    </>
  )
}
