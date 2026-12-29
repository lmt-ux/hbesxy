import { mall } from '../../../config/residenceGrade'
import { StreetParking, Parking } from '../../../engine/components/StreetParking'
import { Streetscape } from '../../../engine/components/Streetscape'
import { CampusSign } from '../../../engine/components/CampusSign'
import type { XYZ } from '../../../config/planScale'

const parking = new Parking(),
  k = parking.pieces,
  detail = new Streetscape(k)
const { front, end, z, floor, deck, kiosk } = mall
const wall = '#686e72',
  iron = '#353a40',
  ivory = '#ece8de',
  warm = '#fff0c8'
const west: XYZ = [0, -Math.PI / 2, 0]

// A flush asphalt apron and continuous porcelain floor, independent of the car park above.
k.slab([362.5, z, 7, 6.58], '#575a5e', floor, 0.13)
for (const v of mall.balls) parking.bollard(364, floor, z + v)
for (const side of [-1, 1]) {
  k.slab([362.5, z + side * 3.08, 7, 0.087], ivory, floor + 0.004, 0.012)
  parking.scooter(365.25, floor, z + side * 2.65, side * 1.32, side < 0 ? 0 : 4)
  k.boxes.push([366.36, 2.1, z + 3.98 * side, 1, 4.17, 1.76, wall])
  k.boxes.push([369.86, 2.1, z + (mall.portalHalf + 0.55) * side, 7.04, 4.17, 1.1, wall])
}
k.slab([(front + end) / 2, z, end - front, 8.7], '#bab5a9', floor, 0.142)
for (let i = 1; i < 52; i++) k.slab([front + i * 0.788, z, 0.008, 8.6], '#858278', floor + 0.002, 0.009)
for (let i = -5; i <= 5; i++)
  k.slab([(front + end) / 2, z + i * 0.78, end - front, 0.008], '#858278', floor + 0.002, 0.009)
k.slab([370.5, z, 9.03, 9.7], wall, deck - 0.008, 0.46)
k.boxes.push([366.3, 4.02, z, 0.825, 0.94, 9.44, wall])
k.boxes.push([end, 2.15, z, 0.48, 4.33, 9.1, '#493e36'])
k.slab([386.45, z, 40.84, 8.35], '#333439', 4.193, 0.18)
// Repeated suspended frames, exposed ducts and pendants.
for (let j = 0; j < 13; j++) {
  const x = 368 + j * 3
  k.boxes.push([x, 3.88, z, 0.22, 0.29, 8.03, iron])
  for (const side of [-1, 1]) {
    k.lit.push([x, 3.29, z + side * 1.71, 1.94, 0.042, 0.074, warm])
    k.lit.push([x + side * 0.94, 3.29, z, 0.065, 0.042, 3.4, warm])
    for (const dir of [-1, 1]) k.boxes.push([x + dir * 0.89, 3.64, z + side * 1.68, 0.015, 0.69, 0.015, iron])
    for (const offset of [-0.78, 0.72]) {
      k.disk(x + offset, z + side * 2.71, 0.115, 3.55, iron)
      k.lit.push([x + offset, 3.491, z + side * 2.71, 0.122, 0.014, 0.12, warm])
    }
  }
}
for (const v of [-2.25, -0.84, 0.84, 2.25])
  detail.stem([366.5, 3.68, z + v], [406.8, 3.68, z + v], 0.053, 0.053, '#55565a')

// Directory on the left, smile mural on the right, viewed looking east.
function medallion(x: number, h: number, v: number, r: number, color: string) {
  detail.stem([x, h, z + v], [x, h, z + v - Math.sign(v) * 0.012], r, r, color, 48)
}
medallion(369.78, 1.83, -3.096, 1.51, '#b0b733')
medallion(369.78, 1.83, -3.081, 0.46, ivory)
for (let i = 0; i < 13; i++) {
  const a = (i * 2 * Math.PI) / 13,
    x = 369.78 + 1.24 * Math.cos(a),
    y = 1.83 + 1.24 * Math.sin(a)
  medallion(x, y, -3.078, 0.218, i % 3 ? ivory : '#b3382d')
  medallion(x, y, -3.063, 0.123, ['#e8b02d', '#872e29', '#388869', '#bcb4a3'][i % 4])
}
const smile = 368.75
medallion(smile, 1.56, 3.096, 1.66, '#f6ad22')
for (const dir of [-1, 1]) {
  parking.round.push([smile + dir * 0.59, 2.02, z + 3.066, 0.137, 0.266, 0.027, '#241e22'])
  parking.round.push([smile + dir * 0.59 - 0.047, 2.12, z + 3.033, 0.021, 0.046, 0.008, ivory])
}
const curve = (t: number): XYZ => [smile + 0.88 * Math.sin(t), 1.63 - 0.95 * Math.cos(t), z + 3.056]
for (let i = -12; i < 12; i++) detail.stem(curve(i * 0.101), curve((i + 1) * 0.101), 0.045, 0.045, '#221e20')
k.slab([373.03, z - 2.95, 0.26, 0.29], '#daa229', 1.32, 1.2)

// Interior shopfront depths and the rear closure are estimates. Both aisles stay open.
const colors = ['#735045', '#305841', '#6d342b', '#5f5548', '#974632', '#414846']
for (const side of [-1, 1])
  for (let j = 0; j < 6; j++) {
    const x = 376 + j * 5.65,
      v = z + side * 3.5
    k.boxes.push([x, 2.14, v + side * 0.61, 5.69, 4.24, 1.22, colors[j]])
    k.glass.push([x, 1.5, v, 5.21, 2.63, 0.06, side < 0 ? '#38484b' : '#886852'])
    k.boxes.push([x, 3.06, v - side * 0.053, 5.56, 0.62, 0.15, side < 0 ? iron : colors[j]])
    for (let i = -2; i <= 2; i++) {
      k.boxes.push([x + i * 1.28, 1.5, v - side * 0.062, 0.055, 2.71, 0.067, '#9f9d90'])
      if (side > 0) {
        k.lit.push([x + i * 0.964, 2.46, v - 0.104, 0.91, 0.49, 0.078, i % 2 ? warm : '#e3eddd'])
        k.boxes.push([x + i * 0.964, 2.45, v - 0.15, 0.63, 0.22, 0.035, colors[(i + j + 2) % 6]])
      }
    }
    if (side > 0) {
      k.boxes.push([x, 0.59, v - 0.12, 4.98, 0.94, 0.29, '#775747'])
      k.boxes.push([x, 1.1, v - 0.16, 5, 0.086, 0.35, ivory])
      for (const dir of [-1, 1]) k.lit.push([x + dir * 2.59, 1.5, v - 0.085, 0.058, 2.69, 0.032, warm])
    }
  }
const [cx, cz, w, d] = kiosk
k.slab(kiosk, '#9d3728', 1.08, 0.97)
k.slab([cx, cz, w + 0.18, d + 0.18], ivory, 1.13, 0.08)
k.lit.push([cx - w / 2 - 0.03, 0.57, z, 0.048, 0.79, 1.09, '#ffcd23'])
k.boxes.push([cx, 2.73, z, w + 0.23, 0.53, d + 0.28, '#513f39'])
k.lit.push([cx - w / 2 - 0.135, 2.72, z, 0.06, 0.47, 2.32, '#ffebc6'])
for (const side of [-1, 1])
  for (const dir of [-1, 1]) k.boxes.push([cx + dir * 1.17, 1.8, cz + side * 1.08, 0.062, 1.46, 0.062, iron])
for (let i = -5; i <= 5; i++) {
  k.disk(cx - 1.03, z + i * 0.17, 0.073, 1.34, i % 2 ? ivory : '#b33d28')
  k.boxes.push([cx - 1.03, 1.23, z + i * 0.17, 0.11, 0.22, 0.11, i % 2 ? '#b03c27' : '#d99648'])
}
k.boxes.push([cx - 0.76, 1.57, z + 0.52, 0.27, 0.59, 0.61, iron])
k.boxes.push([cx - 0.92, 1.57, z + 0.52, 0.063, 0.39, 0.53, '#567480'])
for (const dir of [-1, 1]) {
  k.boxes.push([cx - 1.29, 0.62, z + dir * 0.88, 0.045, 0.68, 0.53, '#e6c293'])
  k.boxes.push([cx - 1.323, 0.62, z + dir * 0.88, 0.035, 0.48, 0.42, '#b75631'])
  for (let j = 0; j < 4; j++) {
    const v = z + dir * (0.23 + j * 0.243)
    k.boxes.push([
      cx - 1.25,
      2.36 + Math.abs(v - z) * 0.104,
      v,
      0.043,
      0.28,
      0.225,
      j % 2 ? '#c79a51' : '#b5a289',
    ])
  }
}
for (let j = 0; j < 6; j++) {
  const x = 375.4 + j * 5.65
  for (let i = 0; i < 6; i++) {
    const u = x + i * 0.344
    k.boxes.push([u, 1.34, z + 3.28, 0.243, 0.42, 0.16, ['#e7a357', '#bf6048', '#deb374'][i % 3]])
    k.boxes.push([u, 1.37, z + 3.188, 0.176, 0.13, 0.026, ivory])
  }
  k.boxes.push([x + 2, 1.54, z + 3.28, 0.65, 0.94, 0.09, iron])
  k.lit.push([x + 2, 1.54, z + 3.216, 0.53, 0.8, 0.045, j % 2 ? '#ffb54b' : '#ffd89d'])
  k.boxes.push([x + 2, 1.54, z + 3.173, 0.42, 0.47, 0.043, colors[j]])
}

// Backlit portal header over the arcade entrance.
k.boxes.push([365.86, 4.06, z, 0.07, 0.74, 8.8, '#2b343d'])
k.lit.push([365.82, 4.08, z, 0.04, 0.58, 8.5, '#243a4c'])
k.lit.push([365.8, 3.79, z, 0.025, 0.045, 8.5, '#ffe0a4'])
const details = detail.geometry()
export { k as indoorMarketGeometry }
export function IndoorMarket() {
  return (
    <group name="双创一层商街">
      <StreetParking layout={parking} />
      <mesh geometry={details} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      <CampusSign
        position={[375.92, 3.05, z + 3.352]}
        rotation={[0, Math.PI, 0]}
        color="#ffeebd"
        fontSize={0.271}
      >
        鲜 果
      </CampusSign>
      <CampusSign position={[cx - w / 2 - 0.172, 2.72, z]} rotation={west} color="#4e3331" fontSize={0.346}>
        甜啦啦
      </CampusSign>
      <CampusSign position={[cx - w / 2 - 0.062, 0.66, z]} rotation={west} color="#553131" fontSize={0.147}>
        TIANLALA
      </CampusSign>
      <CampusSign
        position={[371.77, 2.79, z + 3.068]}
        rotation={[0, Math.PI, 0]}
        color="#e9e8de"
        fontSize={0.226}
      >
        {'保持微笑\nKEEP SMILE'}
      </CampusSign>
      <CampusSign position={[369.78, 1.83, z - 3.052]} color="#37677d" fontSize={0.17}>
        双创
      </CampusSign>
      <CampusSign position={[365.775, 4.09, z]} rotation={west} color="#fff1d0" fontSize={0.34}>
        双创商业街 · 食光里
      </CampusSign>
      <CampusSign position={[365.775, 3.84, z]} rotation={west} color="#ffe0a4" fontSize={0.115}>
        SHIGUANGLI FOOD STREET
      </CampusSign>
    </group>
  )
}
