import {
  BufferGeometry,
  Float32BufferAttribute,
  DoubleSide,
  TubeGeometry,
  CatmullRomCurve3,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { charger as c, streetBeds, eastWalk } from '../../../config/marketPlan'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { CampusSign } from '../../../engine/components/CampusSign'

export const chargingParking = new Parking()
const k = chargingParking.pieces
const trees: Plant[] = []
const start = c.x - c.span / 2,
  pitch = c.span / c.bays
const offWhite = '#d2d3ca'
k.pave([c.x, c.z, c.span + 2.4, c.depth + 1.3], '#b5b5ac', c.ground, 0.15)
// Each butterfly span drains toward its own row of Y posts. Share material and geometry
// between all transverse ribs and both runs of charging points.
const ribs: BufferGeometry[] = [],
  sails: BufferGeometry[] = []
for (const side of [-1, 1]) {
  const z = c.z + side * 1.8
  const arc = (x: number, t: number) =>
    new Vector3(x, 2.53 + 0.52 * Math.sin((Math.abs(t) * Math.PI) / 2), z + t * 1.8)
  const vs: number[] = [],
    ix: number[] = []
  for (let j = 0; j <= 20; j++) {
    const t = j / 10 - 1
    vs.push(...arc(start - 0.28, t).toArray(), ...arc(start + c.span + 0.28, t).toArray())
    const q = 2 * j
    if (j !== 20) ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(vs, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  sails.push(g)
  k.boxes.push([c.x, 3.02, z + 1.8 * side, c.span + 0.64, 0.077, 0.09, '#adada3'])
  k.boxes.push([c.x, 1.05, c.z + side * 0.28, c.span, 0.204, 0.126, '#737b77'])
  for (let i = 0; i <= c.bays; i++) {
    const x = start + pitch * i
    const curve = new CatmullRomCurve3(Array.from({ length: 9 }, (_, j) => arc(x, j / 4 - 1)))
    ribs.push(new TubeGeometry(curve, 19, 0.068, 7, false))
    k.boxes.push([x, 1.35, z, 0.144, 2.42, 0.144, offWhite])
    for (const s of [-1, 1]) {
      k.boxes.push([x, 2.456, z + s * 0.414, 0.112, 1.18, 0.097, offWhite, 0, s * 0.785])
      if (i === 0 || i === c.bays)
        for (let j = 1; j < 6; j++) {
          const p = arc(x, (s * j) / 6)
          k.boxes.push([x + (i === 0 ? -0.069 : 0.069), p.y, p.z, 0.014, 0.039, 0.039, '#4d4a44'])
        }
    }
    if (side === 1 && i % 2 === 0) {
      k.boxes.push([x, 1.71, z + 0.128, 0.48, 0.74, 0.069, '#22649a'])
      k.boxes.push([x, 2.53, z + 1.39, 0.23, 0.18, 0.37, offWhite, 0, 0.26])
      k.boxes.push([x, 2.476, z + 1.575, 0.142, 0.112, 0.024, '#343c3e', 0, 0.26])
      k.boxes.push([x, 2.726, z + 1.37, 0.063, 0.47, 0.06, offWhite])
    }
    if (i === c.bays) continue
    const px = x + 0.5 * pitch
    k.boxes.push([px, 1.293, c.z + side * 0.35, 0.677, 0.594, 0.23, '#d1d3ce'])
    k.boxes.push([px, 1.388, c.z + side * 0.476, 0.521, 0.186, 0.035, '#264d5b'])
    for (let j = 0; j < 3; j++) {
      const a = px + (j - 1) * 0.197
      k.boxes.push([a, 1.137, c.z + side * 0.471, 0.121, 0.133, 0.06, '#333b3a'])
      k.lit.push([a, 1.384, c.z + side * 0.5, 0.092, 0.058, 0.02, j === 1 ? '#ffae68' : '#65efb9'])
      if ((i * 7 + j + side) % 13 !== 0)
        chargingParking.scooter(px + (j - 1) * 0.923, c.ground, z, side === 1 ? Math.PI : 0, i * 3 + j)
    }
    k.slab([x + 0.15, z, 0.038, 2.76], '#e6e4d8', c.ground + 0.014, 0.024)
  }
}
export const roof = mergeGeometries(sails),
  frame = mergeGeometries(ribs)
// Disconnect cabinets attach to the centre line, above the scooter rows.
for (const i of [0, 3, 6]) {
  const x = start + i * pitch
  k.boxes.push([x, 1.971, c.z + 0.12, 0.514, 0.736, 0.412, '#c9cac5'])
  k.boxes.push([x, 1.962, c.z + 0.345, 0.461, 0.673, 0.058, '#dadad0'])
  k.boxes.push([x + 0.143, 1.913, c.z + 0.381, 0.028, 0.149, 0.021, '#455258'])
  k.boxes.push([x, 2.384, c.z + 0.14, 0.582, 0.078, 0.503, '#878d8a'])
}
k.boxes.push([c.x, 2.365, c.z + 0.052, 2.22, 0.397, 0.087, '#eae9da'])
// Two staggered rows of leaves along the larger planting beds on the
// right-hand side of the approach. No foliage is placed on the alley paving.
const avenue = eastWalk
k.boxes.push([c.x, 3.02, c.z, c.span + 0.61, 0.081, 0.112, offWhite])
for (let i = 0; i <= c.bays; i++) {
  const x = start + pitch * i
  k.boxes.push([x, 2.097, c.z, 0.08, 1.89, 0.08, '#787b76'])
  k.boxes.push([x, 1.05, c.z, 0.08, 0.074, 0.69, '#787b76'])
  if (i % 3 === 0) {
    const px = x + pitch * 0.5
    for (const s of [-1, 1])
      k.boxes.push([px + s * 0.282, 1.34, c.z + 2.24, 0.03, 1.11, 0.034, '#303436', 0, -0.28])
    k.boxes.push([px, 1.94, c.z + 1.91, 0.85, 0.078, 1.52, i === 0 ? '#345b78' : '#35363b', 0, 0.064])
  }
}
for (const x of [226.1, 235.04, 244.91, 253.7]) {
  k.pave([x, -176.29, 1.64, 3.21], '#c2bcb0', 0.131)
}
for (let i = 0; i < 4; i++) chargingParking.bollard(255.43, 0.12, avenue.z + (i - 1.5) * 1.31)
for (const [x, z, w, d] of streetBeds) {
  k.slab([x, z, w, d], '#b8b2a3', 0.207, 0.176)
  k.slab([x, z, w - 0.25, d - 0.27], '#5c7238', 0.228, 0.048)
  const n = Math.floor(w / 0.56)
  for (let j = 0; j < n; j++) {
    const px = x - w / 2 + ((j + 0.5) * w) / n + Math.sin(j * 5.3) * 0.09
    const hVar = 0.44 + 0.09 * Math.sin(j * 7.1)
    k.foliage.push([
      px,
      0.44 + hVar * 0.18,
      z + Math.cos(j * 4.7) * 0.12,
      0.74 + (j % 3) * 0.09,
      hVar,
      d * 0.54,
      z < -174 ? (j % 2 ? '#596b36' : '#4a5e2d') : j % 2 ? '#456b2e' : '#537b37',
      j * 0.73,
    ])
  }
  if (z > -174) {
    for (const s of [-1, 1])
      for (let j = 0; j < n; j++) {
        const phase = j * 2.399963 + s,
          px = x - w / 2 + ((j + 0.5) * w) / n + Math.cos(phase) * 0.11
        k.foliage.push([
          px,
          0.46 + 0.05 * Math.cos(phase),
          z + s * (0.64 + 0.12 * Math.sin(phase)),
          0.66 + (j % 3) * 0.08,
          0.42 + (j % 2) * 0.08,
          0.68,
          ['#3e6329', '#4f7634', '#5c843c'][j % 3],
          phase,
        ])
      }
  }
  for (let j = 0; j < Math.round(w / 5.5); j++) {
    const px = x - w / 2 + ((j + 0.5) * w) / Math.round(w / 5.5)
    if (z < -174) continue
    trees.push([px, 0.22, z, 7.42 + 0.563 * Math.cos(px), 4.46, px])
    k.boxes.push([px, 0.845, z, 0.197, 1.26, 0.195, '#dfdfcd'])
  }
}
for (const x of [232.7, 247.28]) {
  k.boxes.push([x, 2.21, -175.44, 0.106, 4.15, 0.106, '#a5a69e'])
  k.disk(x, -175.44, 0.25, 4.33, '#a6aaa9')
  k.disks.push([x, 4.177, -175.44, 0.173, 0.218, 0.173, '#edead6'])
}
for (const side of [-1, 1]) {
  k.boxes.push([233.75 + 0.24 * side, 0.605, -174.54, 0.433, 0.945, 0.45, '#838b8c'])
  k.boxes.push([233.75 + 0.24 * side, 0.875, -174.306, 0.312, 0.175, 0.026, '#222e33'])
}
export function ChargingCourt() {
  return (
    <group name="charging-court">
      <mesh geometry={roof} castShadow receiveShadow>
        <meshStandardMaterial color="#e8e3d2" roughness={0.79} side={DoubleSide} />
      </mesh>
      <mesh geometry={frame} castShadow>
        <meshStandardMaterial color="#aeafa4" metalness={0.29} roughness={0.55} />
      </mesh>
      {[0, 2, 4, 6].map((i) => (
        <CampusSign
          key={i}
          position={[start + i * pitch, 1.71, c.z + 1.97]}
          fontSize={0.103}
          color="#ffffff"
          lineHeight={1.4}
        >
          {'充电完毕\n请驶离'}
        </CampusSign>
      ))}
      <StreetParking layout={chargingParking} />
      <TreeStand plants={trees} />
      <CampusSign position={[c.x, 2.38, c.z + 0.113]} color="#264b7b" fontSize={0.209}>
        电动车充电区
      </CampusSign>
    </group>
  )
}
