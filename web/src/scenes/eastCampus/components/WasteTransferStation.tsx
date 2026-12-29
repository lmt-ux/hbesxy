import { BoxGeometry, Color, Float32BufferAttribute, Shape, ExtrudeGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { getRoundedBoxGeometry } from '../../../engine/schoolKit/geometry'
import { strip, surface } from '../../../service/landscapeGeometry'
import { station, stationYard, stationRampStart } from '../transferStationPlan'
import { northDormNorthEdge } from './NorthDormWestLane'
import { terrainService } from '../../../service/terrainService'
import { clipPolygons2D } from '../../../service/planarGeometry'
import type { Point } from '../../../config/sitePlan'

const half = station.width / 2
const rear = -station.depth / 2
const front = station.depth / 2
const height = 6.94
const frame = new Kit()
const trim = new Kit()
const facade = '#c7c4b7'
const edge = '#504f47'
const metal = '#545856'
const openingCenters = [-(half + 0.08) / 2, (half + 0.08) / 2]
const put = (kit: Kit, x: number, y: number, z: number, w: number, h: number, d: number, color: string) =>
  kit.boxes.push([x, y, z, w, h, d, color])

const roadEdgeXs=Array.from({length:129},(_,i)=>600.5+(634.98-600.5)*i/128)
const roadEdge=strip(roadEdgeXs.map((x):Point=>[x,northDormNorthEdge(x)]),roadEdgeXs.map((x):Point=>[x,-188]))
const stationPavingHeight=(x:number,z:number)=>{
 const end=northDormNorthEdge(x)
 const t=Math.max(0,Math.min(1,(z-stationRampStart)/(end-stationRampStart)))
 return station.floor*(1-t)+(terrainService.getHeight(x,end)+.111)*t
}
const paving=surface(clipPolygons2D('difference',[[stationYard]],roadEdge),stationPavingHeight,.47)

function padStrip(x0: number, z0: number, x1: number, z1: number) {
  return strip(
    [
      [x0, z0],
      [x1, z0],
    ],
    [
      [x0, z1],
      [x1, z1],
    ],
  )
}
const paintHeight = (x: number, z: number) => stationPavingHeight(x, z) + 0.011
const marks = surface(
  [
    // One L-shaped turning limit in each loading bay.
    ...openingCenters.flatMap((u) => {
      const cx = station.x + u,
        left = cx - 3.2,
        right = cx + 3.2
      const end = -191.05,
        start = -197.42,
        size = 0.075
      return [
        padStrip(left, start, left + size, end),
        padStrip(right - size, start, right, end),
        padStrip(left + size, end - size, left + 1.0, end),
        padStrip(right - 1.0, end - size, right - size, end),
      ]
    }),
    padStrip(603.1, -201.85, 610.5, -201.775),
    padStrip(603.1, -198.04, 610.5, -197.965),
    padStrip(603.1, -201.775, 603.175, -198.04),
    padStrip(610.425, -201.775, 610.5, -198.04),
  ],
  paintHeight,
  0.42,
)
const channel = surface([padStrip(613.15, -197.64, 633.66, -197.43)], paintHeight, 0.42)
const drainSlots = surface(
  Array.from({ length: 136 }, (_, i) => {
    const x = 613.24 + i * 0.15
    return padStrip(x, -197.619, x + 0.043, -197.448)
  }),
  (x, z) => stationPavingHeight(x, z) + 0.018,
  Infinity,
)

// Loadbearing frame and infill. The central partition separates the two full
// loading bays and the doors are recessed inside the surrounding pilasters.
for (const x of [-half + 0.25, 0, half - 0.25]) {
  frame.walls.push([x, 3.16, front - 0.26, 0.49, 6.32, 0.58, facade])
  frame.paving.push([x, 0.66, front - 0.25, 0.511, 1.32, 0.605, '#737e7b'])
  put(trim, x, 1.335, front + 0.059, 0.515, 0.067, 0.046, '#a4aaa4')
}
for (const s of [-1, 1]) {
  frame.walls.push([s * (half - 0.195), 3.24, 0, 0.36, 6.48, station.depth - 0.22, facade])
  frame.paving.push([s * (half - 0.19), 0.64, 0, 0.386, 1.28, station.depth - 0.25, '#778584'])
}
frame.walls.push([0, 2.62, -0.34, 0.2, 5.24, station.depth - 0.83, '#9f9d91'])
frame.walls.push([0, 1.67, rear + 0.12, station.width - 0.22, 3.34, 0.18, '#acaca1'])
frame.walls.push([0, 5.68, rear + 0.12, station.width - 0.22, 2.32, 0.18, '#575c55'])
frame.paving.push([0, 0.63, rear + 0.23, station.width - 0.74, 1.26, 0.07, '#6d7a74'])
for (const x of openingCenters) {
  const clear = half - 0.56
  frame.walls.push([x - clear * 0.36, 3.93, rear + 0.12, clear * 0.28, 1.19, 0.18, '#acaca1'])
  frame.walls.push([x + clear * 0.36, 3.93, rear + 0.12, clear * 0.28, 1.19, 0.18, '#acaca1'])
  frame.glass.push([x, 3.95, rear + 0.14, clear * 0.44, 1.08, 0.11, '#6f797d'])
  for (const d of [-1, 1]) {
    put(trim, x + d * clear * 0.22, 3.95, rear + 0.22, 0.075, 1.15, 0.07, metal)
    put(trim, x, 3.95 + d * 0.55, rear + 0.22, clear * 0.44, 0.067, 0.07, metal)
  }
  for (let i = -2; i <= 2; i++) put(trim, x + i * 0.256, 3.96, rear + 0.23, 0.032, 1.06, 0.064, metal)
  for (const y of [3.74, 4.11]) put(trim, x, y, rear + 0.245, clear * 0.42, 0.026, 0.047, metal)

  // The interior reads darker than the sunlit portal. The recessed wall
  // and small pale bay sign retain actual openings and window visibility.
  put(trim,x,2.18,rear+.24,clear-.15,2.78,.045,'#4c534e')
  put(trim,x,5.24,rear+.27,clear-.16,.96,.055,'#515652')
  put(trim,x,5.23,front-.72,.98,.37,.052,'#d3d2c5')
  // Industrial roll-up guides and the rolled section above the open bay.
  for (const s of [-1, 1]) {
    put(trim, x + (s * clear) / 2, 2.91, front - 0.18, 0.088, 5.62, 0.14, metal)
    put(trim, x + (s * clear) / 2, 2.91, front - 0.245, 0.104, 5.58, 0.044, '#818782')
  }
  put(trim, x, 5.87, front - 0.24, clear + 0.15, 0.28, 0.27, metal)
  for (let i = 0; i < 6; i++) put(trim, x, 5.45 + i * 0.062, front - 0.225, clear, 0.041, 0.091, '#6b726d')
  for (const v of [-3.3, -0.85, 1.59]) {
    put(frame, x, 5.85, v, clear, 0.34, 0.31, '#9c9c91')
    put(trim, x, 5.646, v + 0.14, 1.33, 0.073, 0.22, '#747b77')
    put(trim, x, 5.607, v + 0.14, 1.22, 0.024, 0.16, '#e1ddd0')
  }
  put(trim, x, 0.034, front - 0.25, clear, 0.03, 0.105, '#5c615c')
}
frame.walls.push([0, 6.2, front - 0.13, station.width, 0.6, 0.37, facade])

// Concrete parapet with drip edge, a lower recessed fascia, and a slight fall
// on the waterproof roof. Narrow seams mark construction joints at the lip.
const roofDeck = getRoundedBoxGeometry(station.width + 0.73, 0.28, station.depth + 0.65, 0.058, 2)
const fascia = getRoundedBoxGeometry(station.width + 0.55, 0.17, station.depth + 0.49, 0.035, 2)
const roofSeal = getRoundedBoxGeometry(station.width + 0.36, 0.078, station.depth + 0.28, 0.025, 2)
for (let i = -9; i <= 9; i++) put(trim, i * 1.16, height - 0.05, front + 0.331, 0.023, 0.16, 0.027, '#77756a')
for (const x of [-half + 0.14, half - 0.14]) {
  for (const y of [1.12, 3.61, height - 0.38]) put(trim, x, y, rear + 0.1, 0.134, 0.068, 0.16, '#636961')
  trim.cylinders.push([x, (height - 0.25) / 2, rear - 0.092, 0.119, height - 0.25, 0.119, '#6e766c'])
}
for (let i = -3; i <= 3; i++) put(trim, i * 0.5, 0.017, front + 0.41, 0.032, 0.029, 0.24, '#4d5450')

const containers = [
  { x: -6.75, z: 1.2, w: 2.08, d: 2.12, h: 1.62, color: '#537447', lid: '#353e34' },
  { x: -3.35, z: 1.08, w: 3.47, d: 2.86, h: 1.92, color: '#638631', lid: '#384735' },
  { x: 3.9, z: 1.44, w: 4.45, d: 2.58, h: 1.51, color: '#965545', lid: '#7e5043' },
  { x: 7.4, z: -2.4, w: 1.45, d: 1.23, h: 1.28, color: '#3e5456', lid: '#394344' },
  { x: -17.65, z: 2.27, w: 2.64, d: 1.75, h: 1.3, color: '#626f47', lid: '#343b33' },
  { x: -14.6, z: 2.27, w: 2.24, d: 1.63, h: 1.3, color: '#527052', lid: '#343b33' },
]
const bins = mergeGeometries(
  containers.map(({ x, z, w, d, h, color }) => {
    const profile = new Shape()
    profile.moveTo(-w * 0.46, 0.14)
    profile.quadraticCurveTo(-w * 0.42, 0.15, -w * 0.41, 0.23)
    profile.lineTo(-w * 0.49, h - 0.08)
    profile.quadraticCurveTo(-w * 0.49, h, -w * 0.43, h)
    profile.lineTo(w * 0.43, h)
    profile.quadraticCurveTo(w * 0.49, h, w * 0.49, h - 0.08)
    profile.lineTo(w * 0.42, 0.21)
    profile.quadraticCurveTo(w * 0.42, 0.15, w * 0.36, 0.14)
    profile.closePath()
    const g = new ExtrudeGeometry(profile, {
      depth: d - 0.075,
      bevelThickness: 0.035,
      bevelSize: 0.033,
      bevelSegments: 2,
      steps: 1,
      curveSegments: 6,
    })
    g.translate(x, 0, z - d / 2 + 0.04)
    const c = new Color(color)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < g.attributes.position.count; i++) c.toArray(colors, i * 3)
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    return g
  }),
)
const binDetails = new Kit()
for (const { x, z, w, d, h, color, lid } of containers) {
  put(binDetails, x, h + 0.034, z, w + 0.09, 0.093, d + 0.04, lid)
  put(binDetails, x, 0.24, z + d / 2, w * 0.79, 0.082, 0.093, lid)
  for (const s of [-1, 1]) {
    put(binDetails, x + s * w * 0.38, h * 0.57, z + d / 2 + 0.033, 0.09, h * 0.59, 0.084, color)
    put(binDetails, x + s * w * 0.35, h + 0.088, z + d / 2 - 0.22, 0.234, 0.068, 0.12, lid)
    for (const a of [-1, 1])
      binDetails.cylinders.push([
        x + s * w * 0.343,
        0.157,
        z + a * d * 0.348,
        0.244,
        0.088,
        0.244,
        '#2d312b',
        0,
        Math.PI / 2,
      ])
  }
  put(binDetails, x, h * 0.71, z + d / 2 + 0.079, w * 0.25, 0.12, 0.032, '#b2b5a5')
}
const threshold = new BoxGeometry(station.width - 0.32, 0.036, 0.12)

export function WasteTransferStation() {
  return (
    <>
      <mesh geometry={paving} receiveShadow>
        <CampusSurface id="dirty_concrete" color="#bcb9ae" repeat={[0.46, 0.46]} />
      </mesh>
      <mesh geometry={marks} receiveShadow>
        <meshStandardMaterial color="#b7a35e" roughness={0.93} />
      </mesh>
      <mesh geometry={channel} receiveShadow>
        <meshStandardMaterial color="#666963" roughness={0.73} />
      </mesh>
      <mesh geometry={drainSlots}>
        <meshStandardMaterial color="#414744" roughness={0.82} />
      </mesh>
      <group
        position={[station.x, station.floor, station.z]}
        scale={[1, 0.96, 1]}
        name="waste-transfer-station"
      >
        <SiteKit kit={frame} />
        <SiteKit kit={trim} />
        <SiteKit kit={binDetails} />
        <mesh geometry={roofDeck} position={[0, height, 0]} castShadow receiveShadow>
          <CampusSurface id="concrete_pavement" color="#9c9b8d" repeat={[1.4, 0.86]} />
        </mesh>
        <mesh geometry={fascia} position={[0, height - 0.142, 0]} receiveShadow>
          <CampusSurface id="concrete_pavement" color={edge} repeat={[1.64, 0.95]} />
        </mesh>
        <mesh
          geometry={roofSeal}
          position={[0, height + 0.157, -0.025]}
          rotation={[0.004, 0, 0]}
          receiveShadow
        >
          <CampusSurface id="asphalt_02" color="#7a7d73" repeat={[0.95, 0.61]} />
        </mesh>
        <mesh geometry={bins} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.67} metalness={0.17} />
        </mesh>
        <mesh geometry={threshold} position={[0, 0.014, front + 0.31]}>
          <meshStandardMaterial color="#747770" roughness={0.67} />
        </mesh>
        <CampusSign position={[0, 6.235, front + 0.07]} fontSize={0.48} color="#262624">
          垃 圾 中 转 站
        </CampusSign>
        <CampusSign position={[0, 3.14, front + 0.052]} fontSize={0.3} color="#993d31">
          {'垃\n圾\n分\n拣\n中\n心'}
        </CampusSign>
      </group>
    </>
  )
}
