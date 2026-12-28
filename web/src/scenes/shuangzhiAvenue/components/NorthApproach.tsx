import { DeliveryCab } from '../../../engine/components/DeliveryCab'
import {
  backLaneZ,
  divider,
  northFlights,
  northSteps as stair,
  perimeter,
  planeTrees,
} from '../../../config/northRoute'
import { courtFloor, lowerCourt } from '../../../config/courtProfile'
import { westGrade as grade } from '../../../config/westGrade'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { CampusSign } from '../../../engine/components/CampusSign'
import { NorthPaving } from './NorthPaving'
import { Streetscape } from '../../../engine/components/Streetscape'

const lot = new Parking(),
  k = lot.pieces,
  detail = new Streetscape(k),
  evergreens: Plant[] = []
const steel = '#545857',
  trim = '#a6a6a0',
  white = '#e6e4d9'

// Photos 12 and 11. Stone nosings over the same gradient as the walking camera.
for (const flight of northFlights) {
  const count = flight.steps || 1,
    pitch = (flight.end - flight.start) / count
  for (let j = 0; j < count; j++) {
    const x = stair.foot + flight.start + (j + 0.5) * pitch
    const top = flight.low + ((flight.high - flight.low) * (j + 1)) / count
    k.pave([x, stair.z, pitch, stair.width], flight.steps ? '#adaea8' : '#8f918f', top, 0.28)
    if (flight.steps) k.slab([x - pitch / 2 + 0.027, stair.z, 0.054, stair.width], white, top + 0.005, 0.034)
  }
}
k.pave([122.45, -164.75, 2.75, 5.5], '#b5b6b0', courtFloor, 0.18)
// Staggered joints on the cut below the west end of 17.
for (let i = 0; i < 7; i++) {
  const x = 126.1 + i * 1.2,
    top = courtFloor + ((i + 1) * 3.04) / 7
  k.slab([x, -161.05, 1.21, 7.92], '#b7b2aa', top, top - courtFloor + 0.18)
  k.slab([x - 0.54, -161.05, 0.16, 7.92], '#cec8bc', top + 0.04, 0.055)
  for (let j = 0; j < 6; j++)
    k.slab([x - 0.61, -164.9 + j * 1.31 + (i % 2) * 0.71, 0.022, 0.019], '#716f68', top, 0.44)
}
k.pave([123.28, stair.z, 4.44, stair.width], '#babcb8', courtFloor, 0.18)
k.pave([135.45, stair.z, 3.1, stair.width], '#bcbcb6', 0.12, 0.2)
for (const s of [-1, 1]) {
  const z = stair.z + s * 2.48
  for (const { start, end, low, high } of northFlights) {
    const x = stair.foot + (start + end) / 2,
      pitch = -Math.atan2(high - low, end - start)
    for (const [dy, h, w, color] of [
      [-0.17, 0.86, 0.33, '#96958f'],
      [0.29, 0.07, 0.39, '#dbdad3'],
    ] as const)
      k.boxes.push([
        x,
        (low + high) / 2 + dy,
        z,
        w,
        h,
        Math.hypot(high - low, end - start) + 0.03,
        color,
        Math.PI / 2,
        pitch,
      ])
  }
}
for (const x of [134.1, 135.1, 136.1]) {
  detail.stem([x, 0, stair.z - 2.68], [x, 0.47, stair.z - 2.68], 0.037, 0.037, steel)
}
for (let j = 0; j < 14; j++)
  for (const h of [0.16, 0.48])
    detail.stem(
      [134 + j * 0.155, h, stair.z - 2.68],
      [134 + (j + 1) * 0.155, h, stair.z - 2.68],
      0.035,
      0.035,
      j % 2 ? white : '#a4312c',
    )
k.slab([142, -179, 14, 0.32], '#837f75', 0.44, 1.2)
k.slab([142, -179, 14, 0.4], '#cccac1', 0.51, 0.09)

// Stepped boundary, capped piers, ridge tiles and hoops, continuing behind the shelter.
perimeter.forEach(([x, z, w, , yaw = 0], i) => {
  const y = grade(x, z),
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  k.slab([x, z, w, 0.24, yaw], white, y + 1.82, 2.45)
  k.slab([x, z, w, 0.29, yaw], '#444748', y + 0.24, 0.88)
  k.slab([x, z, w, 0.44, yaw], steel, y + 1.92, 0.16)
  for (let j = 0; j < 28; j++) {
    const u = w * ((j + 0.5) / 28 - 0.5)
    k.boxes.push([x + u * c, y + 1.933, z - u * s, 0.036, 0.054, 0.46, '#717575', yaw])
  }
  const a = x + (w * c) / 2,
    b = z - (w * s) / 2
  k.slab([a, b, 0.39, 0.4, yaw], trim, y + 2.13, 2.86)
  k.slab([a, b, 0.52, 0.52, yaw], '#babbb6', y + 2.23, 0.12)
  if (i % 2 === 0) detail.lamp(a, y + 2.23, b, 0.72, true)
  for (let j = 0; j < 8; j++)
    for (let m = 0; m < 10; m++) {
      const hoop = (t: number): [number, number, number] => {
        const u = w * ((j + 0.5) / 8 - 0.5) + 0.234 * Math.cos(t)
        return [x + u * c, y + 2.087 + 0.216 * Math.sin(t), z - u * s]
      }
      detail.stem(hoop((m * Math.PI) / 5), hoop(((m + 1) * Math.PI) / 5), 0.008, 0.008, '#666764', 3)
    }
  if (x < 247) {
    if (i % 4 === 1) {
      const lx = x - 1.55 * s,
        lz = z - 1.55 * c,
        h = grade(lx, lz)
      detail.stem([lx, h, lz], [lx, h + 6.7, lz], 0.093, 0.048, '#c2c7ca')
      for (let j = 0; j < 8; j++) {
        const point = (t: number): [number, number, number] => [
          lx,
          h + 6.7 + 1.52 * Math.sin(t),
          lz - 1.52 * (1 - Math.cos(t)),
        ]
        detail.stem(point((j * Math.PI) / 16), point(((j + 1) * Math.PI) / 16), 0.048, 0.048, '#c2c7ca')
      }
      k.slab([lx, lz - 1.78, 0.22, 0.65], '#46546b', h + 8.26, 0.105)
      for (const side of [-1, 1])
        k.slab([lx, lz + 0.41 * side, 0.052, 0.65], side === 1 ? '#196ca3' : '#e6e6e4', h + 4.3, 1.72)
    }
  }
})
for (const x of [155, 156.6]) k.slab([x, -184.5, 0.095, 0.094], '#b8babc', 2.6, 4.7)
k.slab([155.8, -184.5, 1.94, 0.085], '#17568f', 2.7, 0.85)

// Long rear facade, transverse door landings and the lifted strip of turf.
for (const x of [146.5, 167.5, 188.5, 98.5]) {
  const lower = x < 120,
    start = lower ? -160.27 : -173.62,
    depth = lower ? 5.27 : 3.62,
    y = lower ? courtFloor : 0.12
  for (let j = 0; j < 16; j++)
    k.pave([x, start + (depth * (j + 0.5)) / 16, 2.56, depth / 16], j % 2 ? '#777973' : '#acada6', y, 0.15)
}
for (let j = 0; j < 130; j++) {
  const x = 137 + j * 0.524,
    z = backLaneZ(Math.max(144, x)) - 2.88
  const y = grade(x, z)
  if (x < 144) continue
  k.slab([x, z, 0.56, 0.985], '#765238', y + 0.037, 0.12)
  if (j % 3)
    k.foliage.push([
      x,
      y + 0.073,
      z - 0.22,
      0.34,
      0.09 + 0.06 * Math.sin(j),
      0.27,
      j % 2 ? '#62502f' : '#73663b',
      j,
    ])
}
for (const [x, z] of [
  [157, -178.1],
  [170.9, -178.1],
  [193, -178.1],
  [228, -174.33],
  [228, -170.36],
  [106, -160.64],
]) {
  const y = x < 120 ? courtFloor : 0.136
  k.slab([x, z, 1.01, 0.34], '#353b3c', y + 0.005, 0.03)
  for (let j = -7; j <= 7; j++) k.slab([x + j * 0.065, z, 0.026, 0.33], steel, y + 0.011, 0.02)
}
for (const [x, z] of [
  [108, -156.9],
  [116, -164.6],
  [158, -172.4],
  [176.4, -172],
  [181, -181],
  [196, -171.6],
]) {
  k.disk(x, z, 0.34, grade(x, z) + 0.03, '#585b54')
}
planeTrees.forEach(([x, z], i) =>
  detail.tree(
    x,
    z < -174 && x > 227 ? 0.22 : grade(x, z),
    z,
    4.55 + Math.sin(i * 4) * 0.63,
    i >= 12 && i < 21,
    i >= 21 ? '#ba342e' : '',
  ),
)
for (const [x, z] of [
  [113.7, -159.1],
  [136, -174.3],
  [152, -172.62],
  [170, -172.6],
  [186, -172.6],
  [198, -170.6],
  [214, -169],
  [224.1, -169],
  [231, -169],
  [242, -169],
  [246.7, -169],
])
  detail.lamp(x, grade(x, z), z)
detail.hydrant(93.45, grade(93.45, -111), -111)
detail.lamp(93.34, grade(93.34, -128), -128)
detail.hydrant(110.4, lowerCourt, -158.5)
detail.hydrant(199.2, 0, -170.83)
// Twin second red fire hydrant beside Dorm 16 north-east entrance plinth (Video B 00:29–00:32)
detail.hydrant(199.2, 0, -169.92)
evergreens.push(
  [104.5, lowerCourt, -157.3, 5.4, 3.56, 1],
  [162, grade(162, -181), -181, 5.7, 3.56, 2],
  [253.55, 0, -182, 6.7, 4.1, 3],
)

// Photos 6–3. The separator stops short of the driveway to the double canopy.
k.slab([216.7, -180.52, 20.4, 11.34], '#a5a6a0', 0.117, 0.134)
k.slab(divider, '#c1bcb1', 0.575, 0.48)
k.slab([216.5, -175.32, 13.04, 0.34], '#d5d3c8', 0.603, 0.041)
for (let j = 0; j < 18; j++) {
  const x = 207.6 + j * 1.02
  k.slab([x, -184, 0.044, 2.5], '#deaf48', 0.127, 0.016)
  if (j > 6 && j < 17) lot.scooter(x + 0.51, 0.117, -184, 0, j)
}
k.slab([216.27, -182.75, 17.38, 0.046], '#deaf48', 0.126, 0.019)
k.slab([216.27, -185.25, 17.38, 0.046], '#deaf48', 0.126, 0.019)
lot.deliveryTrike(221.77, 0.117, -177.04, false, '#209399')
lot.scooter(219.76, 0.117, -177.04, Math.PI / 2, 1)
k.slab([224.78, -174.82, 3.51, 0.98], '#b9b7b0', 0.123, 0.13)
k.slab([215, -172.35, 0.25, 4.21], '#686a66', 0.134, 0.03)
for (const x of [252.62, 254.76]) {
  detail.stem([x, 0, -176.4], [x, 4.85, -176.4], 0.084, 0.055, white)
  if (x < 254) detail.stem([x, 4.54, -176.4], [x, 4.94, -176.4], 0.09, 0.286, '#bcc2c2')
  else {
    k.boxes.push([x, 4.81, -176.1, 0.12, 0.1, 0.6, white])
    k.boxes.push([x, 4.74, -175.81, 0.21, 0.2, 0.42, white, 0, 0.27])
  }
}
// Looking south down the promenade (photo 1). Leave both crossings open.
for (const [x, rows] of [
  [244.35, [-155, -145, -138, -119]],
  [252.24, [-162.5, -152.5, -142.5, -123, -115]],
] as const) {
  for (const z of rows) {
    k.slab([x, z, 2.37, 2.37], '#bcbab0', 0.212, 0.109)
    k.slab([x, z, 2.13, 2.13], '#505f32', 0.252, 0.055)
    for (let j = -2; j <= 2; j++)
      for (let i = -2; i <= 2; i++) {
        if (Math.abs(j) !== 2 && Math.abs(i) !== 2) continue
        k.foliage.push([
          x + 0.42 * i,
          0.335,
          z + 0.42 * j,
          0.328,
          0.218,
          0.31,
          (j + i) % 3 ? '#455a2c' : '#596838',
        ])
      }
    detail.tree(x, 0.25, z, 6.66 + 0.7 * Math.sin(z), false, '#d8a73c')
  }
}
for (const z of [-148.8, -144.75, -140.7]) detail.hydrant(246.3, 0.136, z)
for (let j = 0; j < 13; j++) lot.scooter(255.23, 0.11, -155 + j * 0.927, -Math.PI / 2, j)
k.slab([255.32, -149.36, 1.86, 12.48], '#a6a49d', 0.11, 0.13)

// Refined white FORLAND / JDL box delivery truck on the NW spur (Video B 00:26–00:31)
k.pave([209.6, -166.38, 5.4, 7.91], '#b6b7af', 0.128, 0.14)
const van = 209.92
k.boxes.push([van, 0.655, -165.93, 1.49, 0.29, 4.19, '#36393c'])
k.boxes.push([van, 1.674, -165.36, 1.7, 1.88, 3.18, '#f0f1ec'])
// Subtle cargo box corrugated seams & JDL logistics red side branding band
for (let rz = -166.7; rz <= -164.0; rz += 0.45) {
  k.boxes.push([van, 1.68, rz, 1.72, 1.76, 0.035, '#e2e4de'])
}
for (const side of [-1, 1]) {
  k.boxes.push([van + side * 0.86, 1.78, -165.36, 0.025, 0.46, 2.35, '#d63228'])
  k.boxes.push([van + side * 0.86, 1.78, -165.36, 0.032, 0.16, 1.45, '#f6f6f2'])
  // Rear corner trim & taillights
  k.boxes.push([van + side * 0.62, 0.88, -163.75, 0.28, 0.14, 0.05, '#c42e24'])
}
k.boxes.push([van, 1.68, -163.76, 0.04, 1.82, 0.04, '#8d9296'])
for (const side of [-1, 1]) {
  for (let i = 0; i < 8; i++)
    k.boxes.push([van + side * 0.85, 0.885, -166.72 + i * 0.388, 0.019, 0.072, 0.195, '#a6433a'])
}
// Curved granite curb + dense dwarf-bamboo nose + smooth spherical stone bollard beside truck (Video B 00:26–00:31)
lot.bollard(212.25, 0.13, -169.08)
for (let i = 0; i <= 16; i++) {
  const a = (i * Math.PI) / 32
  const cx = 214.9 - 2.68 * Math.sin(a)
  const cz = -166.72 - 2.58 * Math.cos(a)
  k.boxes.push([cx, 0.24, cz, 0.26, 0.26, 0.36, '#b4b2a8', a])
}
for (let i = 0; i <= 14; i++) {
  const a = (i * Math.PI) / 28
  k.foliage.push([
    214.9 - 2.38 * Math.sin(a),
    0.5,
    -166.72 - 2.28 * Math.cos(a),
    0.72,
    0.5,
    0.72,
    i % 2 ? '#3e5a28' : '#4e6c32',
  ])
}
const geometry = detail.geometry()
export function NorthApproach() {
  return (
    <group name="dorm-to-box-plaza">
      <NorthPaving />
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      <StreetParking layout={lot} />
      <DeliveryCab variant="north" x={van} y={0.128} z={-165.93} />
      <TreeStand plants={evergreens} />
      <CampusSign position={[155.8, 2.42, -184.451]} fontSize={0.26} color="#ffffff">
        公交车站
      </CampusSign>
    </group>
  )
}
