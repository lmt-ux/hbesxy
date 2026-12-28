import { PathLighting } from '../../../engine/components/PathLighting'
import type { XYZ } from '../../../config/planScale'
import { TreeStand, Plant } from '../../../engine/components/TreeStand'
import { useMemo } from 'react'
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { terrainService } from '../../../service/terrainService'
import { lamps } from '../shuangzhiAvenue.config'

const poles = mergeGeometries(
  lamps.map(([x, y, z, angle]) => {
    const path = new CatmullRomCurve3(
      [
        [0, 0],
        [0, 4.86],
        [-0.04, 5.55],
        [-0.32, 6.04],
        [-0.86, 6.36],
        [-1.98, 6.65],
      ].map(([u, h]) => new Vector3(u, h, 0)),
    )
    return new TubeGeometry(path, 26, 0.07, 9, false).rotateY(angle).translate(x, y, z)
  }),
)
function lightAt([x, y, z, a]: (typeof lamps)[number]): XYZ {
  return [x - 1.97 * Math.cos(a), y + 6.55, z + 1.97 * Math.sin(a)]
}
const emitters = lamps.map(lightAt)
function lights(night: boolean) {
  const k = new Kit()
  for (const [x, y, z, a] of lamps) {
    const [u, , v] = lightAt([x, y, z, a])
    k.boxes.push([x, y + 0.18, z, 0.22, 0.38, 0.22, '#b8bfc1'])
    k.boxes.push([u, y + 6.66, v, 0.31, 0.1, 0.94, '#45494e', a - Math.PI / 2, -0.25])
    k.boxes.push([u, y + 6.595, v, 0.26, 0.036, 0.83, night ? '#fff2b9' : '#ece8dd', a - Math.PI / 2, -0.25])
  }
  return k
}
const trees = new Kit()
const avenueTrees: Plant[] = []
function planeTree(x: number, z: number, i: number) {
  const y = terrainService.getHeight(x, z),
    scale = 0.91 + 0.13 * Math.cos(i * 37)
  avenueTrees.push([x, y, z, 10.24 * scale, 7.35 * scale, i * 2.41])
  trees.cylinders.push([x, y + 0.73, z, 0.36, 1.46, 0.36, '#dddac8'])
  trees.disk(x, z, 1.12, y + 0.095, '#6b8d44')
}
for (const [i, x] of [
  23, 33, 43, 53, 63, 73, 83, 99, 109, 119, 140, 151, 162, 173, 186, 195, 213, 223, 233, 243,
].entries()) {
  if(x>83) planeTree(x, -110.1, i)
  if (x < 122 || x > 147) planeTree(x, -87.5, i + 27)
}
for (const [i, z] of [-42, -54, -66, -78, -90].entries()) planeTree(-5.7, z, 50 + i)
// Zhijing north courtyard & flanking lawn shrubs/trees are now modeled in ZhijingNorth.tsx.
for (const [x, z] of [
  [-16, -66],
  [-17, -83],
  [-14, -96],
])
  trees.tree(x, z, 2.2)
// Rounded clipped shrub balls lining the lawn edge behind the blue slow lane (per avenue photos).
// Leave gaps at the two cross streets, Zhijing north entrance forecourt (x=122..152), and roundabout.
for (const [from, to] of [
  [26, 80],
  [100, 120],
  [154, 194],
  [212, 242],
]) {
  for (let i = 0, x = from; x <= to; x += 6.4, i++) {
    const jitter = Math.sin(i * 4.7 + from) * 0.5
    const z = -89.85 + jitter
    const y = terrainService.getHeight(x, z)
    const r = 0.86 + 0.24 * Math.abs(Math.sin(i * 2.3 + from))
    const color = ['#3f6a32', '#4c7a3a', '#59853f'][i % 3]
    trees.foliage.push([x, y + r * 0.58, z, r, r * 0.92, r, color, i * 1.7])
    trees.disk(x, z, r * 0.9, y + 0.085, '#5b7d3f', r * 0.8)
  }
}
export function AvenueProps({ isNight }: { isNight: boolean }) {
  const heads = useMemo(() => lights(isNight), [isNight])
  return (
    <group>
      <mesh geometry={poles} castShadow>
        <meshStandardMaterial color="#e6e8e9" metalness={0.22} roughness={0.51} />
      </mesh>
      <SiteKit kit={heads} />
      {isNight && <PathLighting heads={emitters} />}
      <SiteKit kit={trees} />
      <TreeStand plants={avenueTrees} />
    </group>
  )
}
