import {
  apron,
  balls,
  delivery,
  kiosk,
  lot,
  parked,
  plazaLane as lane,
  plazaTrees,
  rearLane,
  scooterRows,
} from '../../../config/postLane'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { ParkedCars } from '../../../engine/components/ParkedCar'
import { Streetscape } from '../../../engine/components/Streetscape'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CANTEEN_PALETTE } from '../../../config/canteenOuter'
import type { Footprint } from '../../../config/sitePlan'

export const postParking = new Parking()
const k = postParking.pieces,
  detail = new Streetscape(k)
const white = '#e6e3d7',
  curb = CANTEEN_PALETTE.curbTop,
  steel = '#565957',
  coal = '#292d30'
function hedge([x, z, w, d]: Footprint, red = false) {
  k.slab([x, z, w, d], curb, 0.193, 0.17)
  k.slab([x, z, w - 0.21, d - 0.21], '#687039', 0.226, 0.04)
  const nx = Math.ceil(w / 0.53),
    nz = Math.ceil(d / 0.53)
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      if (i > 0 && j > 0 && i < nx - 1 && j < nz - 1) continue
      const a = x + w * ((i + 0.5) / nx - 0.5),
        b = z + d * ((j + 0.5) / nz - 0.5)
      k.foliage.push([
        a,
        0.348,
        b,
        0.336,
        0.19 + 0.065 * Math.sin(a * b),
        0.33,
        red ? '#65403a' : (i + j) % 3 ? '#44532d' : '#566433',
        a,
      ])
    }
}
function grate(x: number, z: number, y: number) {
  k.slab([x, z, 0.59, 0.42], steel, y + 0.009, 0.026)
  for (let j = -3; j <= 3; j++) k.slab([x + j * 0.069, z, 0.034, 0.36], coal, y + 0.018, 0.023)
}
function sycamore(x: number, z: number, h: number, baseY = 0.24) {
  // Chamfered cool-grey granite tree pit curb + dense trimmed green groundcover + whitewashed trunk w/ yellow band (reference image/212735)
  const w = 1.74
  const wallT = 0.14
  k.slab([x, z - w / 2 + wallT / 2, w, wallT], CANTEEN_PALETTE.curbFace, baseY + 0.18, 0.18)
  k.slab([x, z + w / 2 - wallT / 2, w, wallT], CANTEEN_PALETTE.curbFace, baseY + 0.18, 0.18)
  k.slab([x - w / 2 + wallT / 2, z, wallT, w], CANTEEN_PALETTE.curbFace, baseY + 0.18, 0.18)
  k.slab([x + w / 2 - wallT / 2, z, wallT, w], CANTEEN_PALETTE.curbFace, baseY + 0.18, 0.18)
  k.slab([x, z - w / 2 + wallT / 2, w + 0.03, wallT + 0.02], CANTEEN_PALETTE.curbTop, baseY + 0.195, 0.035)
  k.slab([x, z + w / 2 - wallT / 2, w + 0.03, wallT + 0.02], CANTEEN_PALETTE.curbTop, baseY + 0.195, 0.035)
  k.slab([x - w / 2 + wallT / 2, z, wallT + 0.02, w + 0.03], CANTEEN_PALETTE.curbTop, baseY + 0.195, 0.035)
  k.slab([x + w / 2 - wallT / 2, z, wallT + 0.02, w + 0.03], CANTEEN_PALETTE.curbTop, baseY + 0.195, 0.035)
  k.slab([x, z, w - wallT * 2, w - wallT * 2], '#3c5126', baseY + 0.13, 0.06)
  for (let ix = -1; ix <= 1; ix++)
    for (let iz = -1; iz <= 1; iz++) {
      if (ix === 0 && iz === 0) continue
      k.foliage.push([
        x + ix * 0.44,
        baseY + 0.26,
        z + iz * 0.44,
        0.38,
        0.24 + 0.05 * Math.sin(x + ix + iz),
        0.38,
        (ix + iz) % 2 ? '#345224' : '#44632c',
        ix + iz,
      ])
    }
  detail.tree(x, baseY + 0.12, z, h, false, '#d8be28', true)
}
// The west lane passes the canopy and turns around the planting bed to the post office.
k.roads.push([
  (rearLane.west + rearLane.east) / 2,
  0.056,
  rearLane.z,
  rearLane.east - rearLane.west,
  0.094,
  rearLane.width,
  '#6c6b68',
])
k.pave([271.5, -149, 15, 66], '#b2b3af', 0.125, 0.135)
k.pave([271.5, -184.05, 15, 4.1], '#b9b9b5', apron, 0.155)
k.pave([307, -184.05, 56, 4.1], '#bdbcb6', apron, 0.155)
k.pave([253.6, -162.6, 4.8, 13.5], '#b4b2ab', 0.108, 0.125)
for (let i = 0; i < 10; i++) k.slab([256.4 + i * 0.8, -165.1, 0.419, 3.25], '#e8e3d4', 0.111, 0.027)
for (const z of [-160.4, -150.6, -140.6, -129.2, -119.2]) sycamore(265.06, z, 7.6 + 0.63 * Math.cos(z))
hedge([253.7, -182.42, 4.44, 9.56])
hedge([245, -186.62, 12.9, 1.35])
// Rounded northwest corner below the post-office windows (143631).
hedge([271.64, -174.23, 14.07, 9.62])
hedge([274.14, -181.48, 9.07, 4.94])
k.disk(269.61, -179.03, 4.99, 0.207, curb)
k.disk(269.61, -179.03, 4.84, 0.222, '#627034')
hedge([269.44, -192.95, 7.28, 1.94])
detail.tree(267.04, 0.23, -193.06, 6.1, true, '#ceb343', true)
detail.tree(268.92, 0.23, -181.79, 4.5, true)

hedge([275.3, -181.17, 6.92, 1.4], true)
hedge([252.26, -167.45, 4.45, 1.85])
detail.tree(270.2, 0.226, -176.9, 5.6, true)
detail.tree(276.21, 0.226, -172.15, 5.1, true)
detail.tree(249, 0.226, -186.51, 7)
for (let i = 0; i <= 16; i++) {
  const a = (i * Math.PI) / 32
  const x = 269.61 - 4.95 * Math.cos(a),
    z = -179.03 - 4.95 * Math.sin(a)
  k.slab([x, z, 0.143, 0.51, -a], curb, 0.239, 0.13)
  k.foliage.push([x + 0.25, 0.37, z + 0.21, 0.48, 0.29, 0.48, '#48552f'])
}
for (const [x, z] of balls) postParking.bollard(x, 0.129, z)
for (let j = 0; j < 2; j++) {
  const x = 253 + j * 0.59
  k.boxes.push([x, 0.64, -165.57, 0.58, 1.03, 0.57, '#404b49'])
  k.boxes.push([x, 1.15, -165.57, 0.6, 0.064, 0.61, coal])
  k.boxes.push([x, 1.014, -165.88, 0.47, 0.138, 0.055, coal])
}
// Two opposing rows, with breaks for vehicles entering from the service lane.
k.slab([306.9, -200.19, 67.8, 16.57], '#a7a7a1', 0.119, 0.13)
for (let i = 0; i < 22; i++) k.slab([274 + i * 3, -200.2, 0.024, 16.35], '#797975', 0.124, 0.013)
for (const z of lot.rows)
  for (let i = 0; i <= lot.count; i++) {
    const x = lot.first + (i - 0.5) * lot.pitch
    k.slab([x, z, 0.061, 4.44], white, 0.131, 0.021)
  }
for (let i = 0; i < 12; i++) {
  const x = 276 + i * 4.76
  k.slab([x, -190.94, 0.084, 1.84], white, 0.119, 0.022)
  k.slab([x + 0.29, -190.06, 0.63, 0.082], white, 0.119, 0.022)
  if (i % 3 === 0) grate(x + 1, -191.59, 0.112)
}
k.boxes.push([307, 1.13, -208.52, 68, 2.21, 0.24, '#d0d0c7'])
k.boxes.push([307, 2.32, -208.52, 68, 0.18, 0.46, steel])
for (let i = 0; i < 18; i++) {
  const x = 273 + 4 * i
  k.boxes.push([x, 1.28, -208.52, 0.49, 2.56, 0.46, curb])
  k.slab([x, -208.52, 0.63, 0.63], steel, 2.66, 0.145)
  if (i % 2) detail.lamp(x, 2.61, -208.52, 0.92, true)
}
for (const x of [272, 293.7, 314.6, 334.8]) {
  const z = -192.41
  detail.stem([x, 0, z], [x, 5.71, z], 0.078, 0.049, white)
  for (let j = 0; j < 8; j++) {
    const arc = (i: number): [number, number, number] => [
      x,
      4.72 + 1.41 * Math.sin((i * Math.PI) / 16),
      z + 1.13 * (1 - Math.cos((i * Math.PI) / 16)),
    ]
    detail.stem(arc(j), arc(j + 1), 0.043, 0.043, white)
  }
  k.boxes.push([x, 6.13, z + 1.41, 0.228, 0.108, 0.69, steel])
  k.lit.push([x, 6.07, z + 1.41, 0.19, 0.04, 0.59, '#fff8df'])
}
// Low planting strip changes into a delivery apron directly at the two entrances.
for (const [x, w] of [
  [282.06, 5.84],
  [310.88, 19.17],
]) {
  k.slab([x, -184.23, w, 3.66], '#757642', 0.175, 0.055)
  k.slab([x, -186.014, w, 0.134], curb, 0.207, 0.092)
  for (let j = 0; j < Math.floor(w / 2.22); j++) {
    const a = x - w / 2 + 1.27 + j * 2.27
    detail.stem([a, 0.172, -184.3], [a, 0.75, -184.3], 0.047, 0.028, '#48372b')
    for (const s of [-1, 0, 1])
      k.foliage.push([
        a + s * 0.21,
        0.73 - Math.abs(s) * 0.096,
        -184.3,
        0.31,
        0.217,
        0.319,
        s ? '#4d572d' : '#627039',
      ])
  }
}
for (const x of [285.28, 300.83]) {
  detail.tree(x, apron, -185.24, 3.42)
  for (let j = 0; j < 8; j++)
    k.foliage.push([
      x + 0.39 * Math.sin(j * 2.4),
      2.56 + Math.cos(j) * 0.27,
      -185.24 + 0.4 * Math.cos(j * 2.4),
      0.55,
      0.514,
      0.5,
      j % 2 ? '#3d522c' : '#57643a',
    ])
}
for (const [x, z] of delivery) {
  postParking.deliveryTrike(x, apron, z, false, '#19513b')
  k.boxes.push([x + 0.515, 1.283, z, 1.27, 1.44, 1.076, '#174636'])
  k.boxes.push([x + 0.515, 1.28, z - 0.544, 1.106, 0.823, 0.017, '#d3dbba'])
  for (let i = 0; i < 4; i++)
    k.boxes.push([x + 0.18 + 0.23 * i, 1.212, z - 0.561, 0.182, 0.192, 0.017, i % 2 ? '#99aa61' : '#6b987a'])
  k.boxes.push([x + 0.515, 1.55, z - 0.559, 1.1, 0.145, 0.018, '#358580'])
}
for (const x of [318.25, 319.13]) {
  detail.stem([x, 0.18, -185.35], [x, 1.49, -185.35], 0.033, 0.033, coal)
  for (let j = 0; j < 5; j++) k.boxes.push([x, 0.22 + 0.218 * j, -185.35, 0.066, 0.109, 0.066, '#e5ba44'])
}
k.boxes.push([318.69, 1.54, -185.35, 1.36, 0.78, 0.068, '#204779'])
detail.stem([319.07, 1.54, -185.39], [319.07, 1.54, -185.41], 0.252, 0.252, '#b43127', 24)
detail.stem([319.07, 1.54, -185.415], [319.07, 1.54, -185.43], 0.214, 0.214, '#204779', 24)
k.boxes.push([319.07, 1.54, -185.44, 0.03, 0.055, 0.5, '#bd392e', Math.PI / 2, -0.78])
for (let i = 0; i < 5; i++)
  postParking.scooter(kiosk[0] - 3.07 + i * 1.56, 0.114, -185.89, Math.PI / 2, 2 + 4 * i)
// East plaza paving split cleanly around plazaLane (x = 350 ± 2.1, asphalt y = 0.115) with ZERO overlap!
// - West of plazaLane north of z=-126 (x=335..347.8): unified y = 0.24 flush with Canteen South Plaza
// - East of plazaLane (x=352.2..358.8): clean raised sidewalk at y = 0.18 (6.5 cm curb above asphalt)
k.pave([367.27, -170.5, 14.66, 32.1], CANTEEN_PALETTE.plazaMain, 0.11, 0.121)
k.pave([333, -180, 4.1, 4.09], CANTEEN_PALETTE.plazaBand, 0.171, 0.181)
k.pave([359.4, -185.98, 30.6, 1.29], CANTEEN_PALETTE.plazaMain, 0.119, 0.13)
k.pave([388, -192.71, 78, 2.63], CANTEEN_PALETTE.plazaMain, 0.126, 0.14)
k.pave([344.2, -200.02, 9.63, 16.19], CANTEEN_PALETTE.plazaMain, 0.085, 0.09)
k.pave([341.98, -189.76, 4.2, 4.41], CANTEEN_PALETTE.plazaBand, 0.074, 0.102)
k.pave([350, -177.45, 30, 17.26], CANTEEN_PALETTE.plazaMain, apron, 0.151)
// West Canteen East-Sidewalk (x = 335.0..347.8, z = -168.82..-126.0, top y = 0.24 matching Canteen South Plaza!)
k.pave([341.4, -147.41, 12.8, 42.82], CANTEEN_PALETTE.plazaMain, 0.24, 0.16)
// East Commercial-Side Sidewalk (x = 352.2..358.8, z = -168.82..-104.2, top y = 0.18!)
k.pave([355.5, -136.51, 6.6, 64.62], CANTEEN_PALETTE.plazaMain, 0.18, 0.15)
// Diagonal geometric medium-grey granite accent diamonds & flush square utility covers outside 食堂东门 (reference image)
for (let i = 0; i < 6; i++) {
  k.slab([341.8, -163.5 + i * 2.1, 1.15, 1.15, Math.PI / 4], CANTEEN_PALETTE.plazaBand, 0.248, 0.014)
}
for (const [mx, mz] of [
  [340.5, -155.2],
  [341.3, -155.2],
  [340.8, -159.4],
]) {
  k.slab([mx, mz, 0.72, 0.72], '#52575c', 0.251, 0.016)
  k.slab([mx, mz, 0.62, 0.62], '#656a70', 0.255, 0.012)
}
const mid = (lane.north + lane.south) / 2,
  depth = lane.south - lane.north
// Dark asphalt lane sits cleanly BELOW both granite sidewalks (top y = 0.115 m, matching reference image & 215817!)
k.roads.push([lane.x, 0.07, mid, lane.width, 0.09, depth, '#3e4145'])
k.roads.push([lane.x, 0.068, -181.6, lane.width, 0.094, 9.2, '#4a4d52'])
for (const s of [-1, 1]) {
  const x = lane.x + (s * lane.width) / 2
  const curbTopY = s < 0 ? 0.252 : 0.195
  // West straight curb stops at z=-110.9 where SE_PLAZA_CURVE sweeps seamlessly around the corner (reference image)
  const segSouth = s < 0 ? -110.9 : lane.south
  const segMid = (lane.north + segSouth) / 2
  const segLen = segSouth - lane.north
  // Crisp solid white road edge stripe on asphalt gutter + chamfered cool-grey granite roadside curb
  k.slab([x - s * 0.14, segMid, 0.09, segLen], '#f2f2ec', 0.125, 0.016)
  k.slab([x + s * 0.09, segMid, 0.18, segLen], CANTEEN_PALETTE.curbFace, curbTopY - 0.014, curbTopY - 0.115)
  k.slab([x + s * 0.1, segMid, 0.16, segLen], CANTEEN_PALETTE.curbTop, curbTopY, 0.024)
  for (const z of [-165, -148, -133, -115]) grate(x - s * 0.48, z, 0.118)
}
for (const [x, z] of plazaTrees) sycamore(x, z, 7.71 + Math.sin(x + z), x < 350 ? (z < -168 ? 0.14 : 0.24) : 0.18)
for (const z of [-158, -139, -119]) for (const x of [345.7, 354.3]) detail.lamp(x, x < 350 ? 0.24 : 0.18, z, 3.96)
for (const [x, z, w, d] of scooterRows) {
  const horizontal = w > d,
    count = Math.floor(Math.max(w, d) / 0.86)
  const y = horizontal ? 0.103 : x < 280 ? 0.125 : x < 350 ? (z < -168 ? 0.14 : 0.24) : 0.18
  for (let i = 0; i <= count; i++) {
    const u = i - count / 2
    const px = x + (horizontal ? u * 0.86 : 0),
      pz = z + (horizontal ? 0 : u * 0.86)
    k.slab([px, pz, horizontal ? 0.035 : 1.83, horizontal ? 1.81 : 0.035], '#e1b54f', y + 0.014, 0.018)
    if (i === count || i % 9 === 3) continue
    postParking.scooter(
      px + (horizontal ? 0.43 : 0),
      y,
      pz + (horizontal ? 0 : 0.43),
      horizontal ? 0 : x < 350 ? Math.PI / 2 : -Math.PI / 2,
      i + 2,
    )
  }
}
for (const [x, z] of [
  [342, -176.8],
  [343.29, -177.98],
  [342.5, -154.06],
]) {
  k.disk(x, z, 0.354, 0.152, '#565753')
  for (let i = -2; i <= 2; i++) k.slab([x + i * 0.086, z, 0.024, 0.5], coal, 0.159, 0.022)
}
k.slab([363, -178, 17, 10], '#71783f', 0.172, 0.11)
hedge([367, -182.45, 9.24, 1.12])
hedge([370.7, -177.8, 1.55, 8.5])
for (const z of [-182, -176, -171]) detail.tree(370.7, 0.23, z, 7.42)
detail.hydrant(358.6, 0.14, -172.3)
for (let j = 0; j < 35; j++) k.foliage.push([373.8, 1.27, -184 + j * 0.55, 0.8, 1.31, 0.68, '#364725'])
detail.stem([355, 0.14, -184.63], [355, 4.32, -184.63], 0.073, 0.055, white)
k.boxes.push([354.85, 4.18, -184.46, 0.54, 0.196, 0.21, '#e4dfd3', 0, 0.14])

postParking.deliveryTrike(339.82, 0.123, -170.34, false, '#974330')
for (let j = 0; j < 4; j++)
  k.slab([340.31, -170.34, 0.91 - 0.041 * j, 0.86], j % 2 ? '#a4a36e' : '#767444', 1.09 + j * 0.137, 0.15)
for (const x of [335.46, 338.46]) {
  detail.stem([x, 0.15, -179.2], [x, 0.94, -179.2], 0.032, 0.032, steel)
}
for (let i = 0; i < 19; i++) {
  const x = 335.46 + i / 6
  detail.stem([x, 0.19, -179.2], [x, 0.84, -179.2], 0.015, 0.015, steel)
}
for (const y of [0.22, 0.88]) detail.stem([335.46, y, -179.2], [338.46, y, -179.2], 0.028, 0.028, steel)
const geometry = detail.geometry()
export function PostStreet({ night, enableLighting }: { night: boolean; enableLighting: boolean }) {
  return (
    <group name="食堂后路停车场与双创东广场">
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      <StreetParking layout={postParking} />
      <ParkedCars cars={parked} isNight={night} enableLighting={enableLighting} />
      <CampusSign
        position={[318.46, 1.54, -185.406]}
        rotation={[0, Math.PI, 0]}
        fontSize={0.26}
        color="#ffffff"
      >
        {'禁止\n停车'}
      </CampusSign>
    </group>
  )
}
