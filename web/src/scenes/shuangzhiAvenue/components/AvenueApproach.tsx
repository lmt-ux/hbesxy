import { fenceLines } from '../../westGate/gatePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { DoubleSide, PlaneGeometry } from 'three'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { ParkedCars } from '../../../engine/components/ParkedCar'
import { Streetscape } from '../../../engine/components/Streetscape'
import { westGrade as grade } from '../../../config/westGrade'

const lot = new Parking(),
  k = lot.pieces,
  detail = new Streetscape(k)
const cars = [1, 2, 3, 4, 7, 9, 11, 12, 13].map((i) => {
  const z = -84.95 + i * 2.1
  return {
    x: 96,
    y: grade(96, z) + 0.115,
    z,
    yaw: -Math.PI / 2,
    color: ['#dadbd7', '#27303b', '#f4f4ee', '#707a85'][i % 4],
  }
})
for (let i = 0; i < 54; i++) {
  const z = -85.5 + i
  if (i % 4 === 0 || i % 9 === 2 || i > 45) lot.scooter(88.38, grade(88.38, z) + 0.115, z, -Math.PI / 2, i)
  if (z > -54 && z < -47 && i % 3 === 0) lot.scooter(93.65, grade(93.65, z) + 0.115, z, Math.PI / 2, i + 4)
  k.slab([87.45, z, 0.16, 0.99], '#aaa99f', grade(87.45, z) + 0.255, 0.31)
}
for (const z of [-40, -61, -80]) {
  k.disk(90.85, z, 0.3, grade(90.85, z) + 0.14, '#5c5955')
  k.disk(90.85, z, 0.26, grade(90.85, z) + 0.147, '#787873')
  for (let i = -5; i <= 5; i++)
    k.slab([87.75, z + i * 0.073, 0.27, 0.037], '#353637', grade(87.75, z) + 0.139, 0.023)
}
for (const side of [-1, 1])
  for (const end of [-1, 1]) {
    const x = 92.36 + side * 0.37
    k.slab([x, -80 + end * 0.64, 0.081, 1.53, -side * end * 0.524], '#f2eee3', grade(x, -80) + 0.143, 0.02)
  }
for (const x of [26, 40, 54, 68, 82]) {
  for (const s of [-1, 1]) {
    k.slab([x + s * 0.36, -108.55, 0.63, 0.052], '#473e45', grade(x, -108.55) + 4.5, 1.66)
    k.slab([x + s * 0.36, -108.55, 0.64, 0.056], '#c4c7c6', grade(x, -108.55) + 4.5, 0.32)
  }
}
for (const x of [23, 33, 43, 53, 63, 73, 83])
  detail.tree(x, grade(x, -110.1), -110.1, 7.8, true, '#577344', true)
for (const z of [-141, -148, -155]) {
  detail.tree(85, grade(85, z), z, 4.8)
}
// Follow the masonry/railing transition across the far end of the lawn.
k.path(
  [
    [72, -150],
    [77, -152.3],
    [81, -154],
    [84, -155.5],
    [88.9, -157.3],
  ],
  1.84,
  '#d8d6c9',
  0.121,
)
// Corner masts tension two opposing high points and two low points.
const sails = [
  [36, -127],
  [66, -142],
].map(([x, z], index) => {
  const geo = new PlaneGeometry(8, 5.4, 24, 16),
    pos = geo.attributes.position
  const y = grade(x, z)
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / 4,
      v = pos.getY(i) / 2.7
    pos.setXYZ(
      i,
      x + 4 * u * (0.88 + 0.12 * v * v),
      y + 2.56 + 1.32 * u * v + 0.24 * (u * u + v * v),
      z - 2.7 * v * (0.84 + 0.16 * u * u),
    )
  }
  geo.computeVertexNormals()
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const px = x + a * 4,
        pz = z - b * 2.7
      const top = y + 3.04 + 1.32 * a * b
      detail.stem([px, grade(px, pz), pz], [px, top, pz], 0.042, 0.032, '#464545')
      const ax = px + a * 0.86,
        az = pz - b * 0.65
      detail.stem([px, top, pz], [ax, grade(ax, az) + 0.1, az], 0.013, 0.013, '#afa592')
      k.disk(ax, az, 0.08, grade(ax, az) + 0.12, '#635a51')
    }
  // Slatted garden table and folding seats under each membrane.
  k.solid([x,z,.936,1.86],y,.79)
  for (let j = -3; j <= 3; j++) k.slab([x + j * 0.135, z, 0.126, 1.86], '#906244', y + 0.79, 0.085)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const cx = x + a * 1.08,
        cz = z + b * 0.53
      const paint = index ? '#a73c2b' : '#43332b'
      k.solid([cx,cz,.56,.59],y,.92)
      k.slab([x + a * 0.36, z + b * 0.74, 0.06, 0.06], '#353536', y + 0.73, 0.76)
      k.slab([cx, cz, 0.56, 0.59], paint, y + 0.45, 0.066)
      for (let j = -2; j <= 2; j++) k.slab([cx + a * 0.27, cz + j * 0.12, 0.06, 0.097], paint, y + 0.92, 0.48)
      for (const side of [-1, 1])
        for (const d of [-1, 1])
          detail.stem(
            [cx - d * 0.24, y, cz + side * 0.24],
            [cx + d * 0.24, y + 0.45, cz + side * 0.24],
            0.022,
            0.022,
            '#424140',
          )
    }
  return geo
})
for (let i = 0; i < 30; i++) {
  const z = -138.5 + i
  for (const x of [89.35, 92.65]) {
    const rise = grade(x, z + 0.5) - grade(x, z - 0.5)
    k.boxes.push([x, grade(x, z) + 0.06, z, 0.145, 0.31, 0.99, '#a2a19c', 0, -Math.atan(rise)])
  }
}
for (const z of [-34, -46, -53, -63, -70, -77]) {
  const x = z < -55 ? 98.48 : 96.2,
    y = grade(x, z)
  detail.stem([x, y, z], [x, y + 2.45, z], 0.105, 0.07, '#e3e0cd')
  for (let j = 0; j < 7; j++)
    k.foliage.push([
      x + Math.sin(j) * 0.67,
      y + 2.78 + 0.24 * Math.cos(j * 4),
      z + Math.cos(j) * 0.65,
      1.07,
      1.05,
      1.12,
      j % 2 ? '#465e30' : '#354d2d',
    ])
}
for (const s of [-1, 1]) {
  const path: [number, number][] = []
  for (let i = 0; i <= 12; i++) {
    const t = (i * Math.PI) / 24
    const x = 91 + s * (1.65 + 1.85 * (1 - Math.cos(t))),
      z = -109 + 3.75 * Math.sin(t)
    path.push([x, z])
    const yaw = s * Math.atan2(1.85 * Math.sin(t), 3.75 * Math.cos(t))
    k.slab(
      [x, z, 0.15, Math.hypot(1.85 * Math.sin(t), 3.75 * Math.cos(t)) * 0.14, yaw],
      '#babbb6',
      grade(x, z) + 0.22,
      0.25,
    )
  }
  k.path(
    path.map(([x, z]) => [x - s * 0.18, z + 0.055]),
    0.09,
    '#eeeade',
    0.138,
  )
}
// Span the wedge between the public-road fence and the north sidewalk.
// Drape over the same graded surface as the paths, leaving the loop clear.
const fence = fenceLines.find((line) => line[line.length - 1][1] < 0)!.filter(([x]) => x >= 0)
function lawnEdge(x: number) {
  const i = fence.findIndex(([u]) => u >= x)
  if (i < 1) return -160.8 - (x - 82) * 0.37
  const [a, b] = fence[i - 1],
    [u, v] = fence[i]
  return b + ((v - b) * (x - a)) / (u - a)
}
const lawn = new PlaneGeometry(1, 1, 148, 80)
const vertices = lawn.attributes.position
for (let i = 0; i < vertices.count; i++) {
  const x = 4 + (vertices.getX(i) + 0.5) * 85.25
  const north = Math.max(-157.8, lawnEdge(x))
  const z = -109 + (vertices.getY(i) + 0.5) * (north + 109)
  vertices.setXYZ(i, x, grade(x, z) + 0.037, z)
  lawn.attributes.uv.setXY(i, x, -z)
}
lawn.computeVertexNormals()
// West-facing service pipes, paired condenser grilles and low hedge.
for (const z of [-36, -47, -58]) {
  for (let f = 0; f < 5; f++) {
    const y = 1.17 + f * 3.65
    k.boxes.push([98.76, y, z, 0.41, 0.67, 0.89, '#ccc7b6'])
    lot.round.push([98.54, y, z, 0.033, 0.258, 0.224, '#505554'])
    for (let j = -3; j <= 3; j++) k.boxes.push([98.502, y + j * 0.061, z, 0.019, 0.014, 0.46, '#adafa9'])
    for (const d of [-1, 1]) k.boxes.push([98.72, y - 0.37, z + d * 0.31, 0.59, 0.047, 0.057, '#737675'])
  }
  detail.stem([98.87, 0, z + 0.52], [98.87, 18.9, z + 0.52], 0.049, 0.049, '#ccbea5')
}
for (let i = 0; i < 44; i++) {
  const z = -63.2 + i * 0.72
  if (z < -54 || Math.abs(z + 39.5) < 1.8) continue
  k.foliage.push([97.9, grade(97.9, z) + 0.38, z, 0.48, 0.4, 0.55, i % 3 ? '#425831' : '#566538'])
}
// Stone walk from the recessed west entrance to the drive.
for (let i = 0; i < 12; i++) {
  const x = 94.5 + (i + 0.5) * 0.375
  k.pave([x, -39.5, 0.375, 2.52], i % 4 ? '#c6bcb0' : '#958c82', grade(x, -39.5) + 0.13, 0.17)
}
for (const z of [-52.4, -31.2]) {
  const x = 94.1,
    y = grade(x, z) + 0.12
  k.slab([x, z, 0.17, 0.17], '#dedad1', y + 0.88, 0.88)
  for (let j = 0; j < 9; j++)
    k.slab([x - 0.16 * j, z, 0.16, 0.07], j % 2 ? '#b54234' : '#ebe4cd', y + 0.81, 0.1)
}
for (let i = 0; i < 15; i++) {
  const z = -86 + i * 2.1
  k.slab([98.04, z + 1.05, 0.14, 2.09], '#ccc7b9', grade(98, z) + 0.24, 0.22)
  for (const d of [-1, 1])
    k.slab([97.48, z + 1.05 + 0.45 * d, 0.15, 0.52], '#575650', grade(97.48, z) + 0.23, 0.12)
}
for (const z of [-41.1, -37.9]) detail.lamp(96.2, grade(96.2, z), z, 1.22)
// Bend the curb around both corners of the parking inset.
for (const [cx, cz, direction] of [
  [96, -52.98, 1],
  [96, -87.52, -1],
]) {
  const points: [number, number][] = []
  for (let i = 0; i <= 12; i++) {
    const t = (i * Math.PI) / 24
    const x = cx - 1.5 * Math.cos(t),
      z = cz - direction * 1.5 * Math.sin(t)
    points.push([x, z])
    k.slab([x, z, 0.145, 0.2, -direction * t], '#b6b4ab', grade(x, z) + 0.24, 0.25)
  }
  k.path(
    points.map(([x, z]) => [x - 0.13, z - direction * 0.12]),
    0.085,
    '#f2efe1',
    0.143,
  )
}
const fittings = detail.geometry()
export function AvenueApproach({ night, lighting }: { night: boolean; lighting: boolean }) {
  return (
    <group>
      <mesh geometry={lawn} receiveShadow>
        <CampusSurface id="grass_ground" color="#71954a" repeat={[0.55, 0.55]} />
      </mesh>
      <StreetParking layout={lot} />
      <ParkedCars cars={cars} isNight={night} enableLighting={lighting} />
      <mesh geometry={fittings} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      {sails.map((g, i) => (
        <mesh key={i} geometry={g} castShadow receiveShadow>
          <meshStandardMaterial color={i ? '#efe2c8' : '#b99178'} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}
