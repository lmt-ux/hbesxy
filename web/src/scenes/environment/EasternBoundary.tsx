import * as THREE from 'three'
import { terrainService } from '../../service/terrainService'

// An independent strip for the highway outside the fields. Drape each edge on the terrain,
// sweeping cleanly outside the SE sports terrace (tennis/volleyball courts & south gate).
const route = new THREE.CatmullRomCurve3(
  [
    [650, -232],
    [650, -105],
    [644, -8],
    [636, 77],
    [626, 126],
    [585, 168],
    [522, 215],
    [462, 304],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
)
// The campus return lane and its wall sit inside this bend. Give the
// outside carriageway its own verge across the apartment frontage.
const outsideShift = (z: number) => {
  const u = Math.max(0, Math.min(1, (z + 266) / 38, (-17 - z) / 49))
  return 14.8 * u * u * (3 - 2 * u)
}
function centre(t: number) {
  const p = route.getPoint(t)
  p.x += outsideShift(p.z)
  return p
}
const boundaryPoints = Array.from({ length: 81 }, (_, i) => centre(i / 80))
export function onHighway(x: number, z: number) {
  return x > 435 && boundaryPoints.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 17 ** 2)
}
function strip(left: number, right: number, lift: number) {
  const vertices: number[] = [],
    indices: number[] = []
  const steps = 150
  for (let i = 0; i <= steps; i++) {
    const p = centre(i / steps),
      t = centre(Math.min(1, (i + 0.1) / steps))
        .sub(centre(Math.max(0, (i - 0.1) / steps)))
        .normalize()
    for (const offset of [left, right]) {
      const x = p.x + t.z * offset,
        z = p.z - t.x * offset
      vertices.push(x, terrainService.getHeight(x, z) + lift, z)
    }
    const v = i * 2
    if (i) indices.push(v - 2, v, v - 1, v - 1, v, v + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const roadway = strip(-9, 9, 0.21)
const median = strip(-0.8, 0.8, 0.29)
export function EasternBoundary() {
  return (
    <>
      <mesh geometry={roadway} receiveShadow>
        <meshLambertMaterial color="#82888a" />
      </mesh>
      <mesh geometry={median}>
        <meshLambertMaterial color="#b6bcb2" />
      </mesh>
    </>
  )
}
