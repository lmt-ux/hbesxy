import { useMemo } from 'react'
import {
  BufferGeometry,
  Quaternion,
  CatmullRomCurve3,
  LatheGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  DoubleSide,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { courtCenter, lawn, islands, seats } from '../../../config/courtyard'
import { local } from '../../../config/planScale'

const garden = new Kit(),
  trees: Plant[] = []
const [x, z, w, d] = lawn
garden.slab([x, z, w + 0.64, d + 0.64], '#dad9cb', 0.146, 0.045)
garden.slab([169, z + 0.74, 0.78, 0.74], '#63615a', 0.17, 0.04)
for (const { x, z } of islands) {
  garden.slab([x, z, 2.02, 2.32], '#706557', 0.136, 0.021)
  trees.push([x, 0.131, z, 8.6, 5.6, x + z])
  for (const [a, b, pitch] of [
    [-0.21, 0.11, 0.134],
    [0.16, 0.14, -0.119],
    [0.03, -0.16, 0.047],
  ]) {
    const yaw = (x + z) * 1.379 + a * 9
    for (const [h, cy, color] of [
      [1.32, 0.774, '#e3e4d8'],
      [2.63, 2.69, '#665342'],
    ] as const) {
      garden.boxes.push([
        x + a + cy * Math.sin(yaw) * pitch,
        cy,
        z + b + cy * Math.cos(yaw) * pitch,
        0.129,
        h,
        0.129,
        color,
        yaw,
        pitch,
      ])
    }
  }
}
// Seats are short, dark plinths with thin stone caps adjacent to a tree opening.
for (const [x, z, w, d] of seats) {
  garden.slab([x, z, w - 0.13, d - 0.079], '#68665f', 0.482, 0.362)
  garden.slab([x, z, w, d], '#aaa79f', 0.552, 0.074)
}
const posts = [-1, 1].flatMap((s) => [150.8, 162, 176.92].map((x) => [x, courtCenter + s * 4.73]))
for (const [x, z] of posts) {
  garden.boxes.push([x, 1.619, z, 0.075, 3.03, 0.075, '#25282d'])
  garden.slab([x, z, 0.18, 0.18], '#363538', 0.76, 0.64)
  garden.disk(x, z, 0.21, 3.597, '#24272d')
}
const globes = new LatheGeometry([new Vector2(0.069, 3.08), new Vector2(0.187, 3.563)], 12)
const lanterns = mergeGeometries(posts.map(([x, z]) => globes.clone().translate(x, 0, z)))
// Steel horn sculpture, referenced by the reverse views 45904f06 and 48c5efa0.
export function instruments() {
  const pieces: BufferGeometry[] = []
  const bell = new LatheGeometry(
    [
      [0.394, 0],
      [0.371, 0.028],
      [0.249, 0.115],
      [0.143, 0.281],
      [0.084, 0.473],
      [0.067, 0.68],
    ].map(([x, y]) => new Vector2(x, y)),
    28,
  )
  function pipe(coords: number[][]) {
    const points = coords.map(([x, y, z]) => new Vector3(x, y, z))
    const path = new CatmullRomCurve3(points)
    pieces.push(new TubeGeometry(path, 48, 0.067, 12, false))
    for (const t of [0, 1]) {
      const delta = path.getTangent(t).multiplyScalar(t === 0 ? 1 : -1)
      const p = path.getPoint(t).addScaledVector(delta, -0.65)
      const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta)
      pieces.push(bell.clone().applyQuaternion(q).translate(p.x, p.y, p.z))
    }
  }
  pipe([
    [-0.44, 0.65, 0.39],
    [-0.44, 1.25, 0.39],
    [-0.44, 2.78, 0.35],
    [-0.44, 3.45, 0.81],
    [-0.44, 3.46, 1.37],
    [-0.44, 2.97, 1.77],
    [-0.44, 2.58, 1.77],
  ])
  pipe([
    [0.46, 0.65, 0.3],
    [0.46, 1, 0.3],
    [0.34, 1.43, 0.17],
    [0.21, 1.65, -0.32],
    [0.69, 1.65, -0.53],
    [0.97, 1.65, -0.53],
  ])
  pipe([
    [-0.75, 0.65, -0.47],
    [-0.75, 1.1, -0.47],
    [-0.68, 1.78, -0.71],
    [-0.58, 1.53, -1.21],
    [-0.58, 1.41, -1.46],
  ])
  return mergeGeometries(pieces)
}
export function CourtyardGarden({ night }: { night: boolean }) {
  const horns = useMemo(instruments, [])
  return (
    <group>
      <SiteKit kit={garden} />
      <TreeStand plants={trees} species="Aspen Small" />
      <mesh geometry={lanterns}>
        <meshBasicMaterial side={DoubleSide} color={night ? '#ffe4a4' : '#bfb79d'} />
      </mesh>
      <mesh geometry={horns} position={[158, 0.174, courtCenter]} scale={[local(1), 1, local(1)]} castShadow>
        <meshStandardMaterial metalness={0.56} roughness={0.21} color="#d6d4cd" side={DoubleSide} />
      </mesh>
    </group>
  )
}
