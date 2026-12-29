import { useMemo } from 'react'
import { shoreGrade, terraceLift } from '../../../config/axisLevels'
import { Detail, DetailMesh, stone, steel, tile } from '../../../engine/components/CampusDetail'
import { CampusSign } from '../../../engine/components/CampusSign'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { labBlocks } from '../../../config/sitePlan'

const grey = '#8a8880',
  line = '#6f6558',
  yellow = '#e5ba49'
function ends(l: Detail, x: number, z: number, side: number) {
  const { box, pane, canopy } = l.facade(x, z, (Math.PI / 2) * side)
  for (let i = -8; i <= 8; i++) box(i * 0.9, 8.9, 0.024, 0.017, 17.8, 0.02, line)
  for (let j = 1; j <= 17; j++) box(0, j, 0.026, 15.5, 0.016, 0.023, line)
  box(0, 14.28, 0.34, 15.56, 0.24, 0.44, '#d7c29c')
  for (const s of [-1, 1]) {
    for (let f = 0; f < 5; f++) {
      if (!f && s === -1) {
        // Recessed entrance (reference image): black-framed 4-pane transom over double doors.
        box(-5.75, 1.78, 0.055, 2.62, 3.24, 0.07, '#233037', l.pieces.glass)
        box(-5.75, 3.44, 0.16, 2.9, 0.14, 0.42, '#3a3f40')
        for (const u of [-1.31, 1.31]) box(-5.75 + u, 1.78, 0.13, 0.09, 3.24, 0.16, '#2a2f30')
        for (const y of [0.18, 2.68, 3.4]) box(-5.75, y, 0.13, 2.62, 0.09, 0.16, '#2a2f30')
        for (const u of [-0.655, 0, 0.655]) box(-5.75 + u, 3.06, 0.13, 0.075, 0.76, 0.15, '#2a2f30')
        for (const h of [-1, 1]) {
          box(-5.75 + h * 0.98, 1.37, 0.61, 1.14, 2.44, 0.074, '#233035', l.pieces.glass, -h * 1.03)
          box(-5.75 + h * 0.7, 1.33, 1.11, 0.045, 0.91, 0.05, '#ded9ca')
        }
        // White tile vestibule, dark mat and planter-wall drainpipe.
        box(-5.75, 0.065, 0.92, 2.86, 0.075, 1.5, '#e8e5dc')
        box(-5.75, 0.115, 2.12, 3.1, 0.03, 1.05, '#4b4e4f')
        box(-7.25, 8.7, 0.18, 0.145, 17.2, 0.145, '#d8c9a8')
        for (const y of [1.5, 6.1, 12.4]) box(-7.25, y, 0.21, 0.24, 0.07, 0.12, '#c9ba99')
        continue
      }
      pane(s * 5.85, 2.02 + 3.48 * f, 0.064, 2.34, 2.15, 2)
    }
    // Split ridge on either side of the stairwell glazing.
    box(4.36 * s, 19.74, 0.97, 0.33, 0.32, 7.37, '#756e64', l.pieces.boxes, Math.PI / 2, s * 0.336)
    for (let j = 0; j < 28; j++) {
      const u = 1.07 + j * 0.242,
        h = 3.2 - 0.35 * u
      box(s * u, 18.02 + h / 2, 0.69, 0.248, h, 0.58, stone)
    }
    box(s * 1.06, 18.5, 0.97, 0.16, 5.18, 0.17, stone)
  }
  pane(0, 10.1, 1, 1.88, 19.67, 2)
  for (let i = 1; i <= 6; i++) box(0, i * 3.04, 1.07, 1.93, 0.15, 0.11, steel)
  for (let i = 1; i <= 3; i++) {
    const y = 3.53 * i
    box(0, y, 1.13, 3.63, 0.56, 1.34, stone)
    box(0, y + 0.94, 1.8, 3.44, 0.06, 0.07, steel)
    for (let j = -10; j <= 10; j++) box(j * 0.17, y + 0.57, 1.8, 0.031, 0.75, 0.038, steel)
    for (const s of [-1, 1]) box(s * 1.71, y + 0.94, 1.36, 0.06, 0.055, 0.87, steel)
  }
  canopy(13.9, 3.68, 1.71)
  box(0, 0.13, 1.62, 3.34, 0.16, 1.65, '#999990')
}
function blocks(l: Detail) {
  const k = l.pieces
  for (const f of labBlocks) {
    const [x, z, w, d] = f,
      med = z > 73,
      mainSide = med ? -1 : 1
    k.walls.push([x, 8.95, z, w, 17.9, d, stone])
    k.slab([x, z, w + 1.44, d + 1.52], '#58585a', 18.22, 0.37)
    // Dark-slate roof parapet flashing trim capping the lab cornice
    for (const ps of [-1, 1]) {
      k.boxes.push([x, 18.3, z + ps * (d / 2 + 0.78), w + 1.62, 0.16, 0.14, '#363c42'])
      k.boxes.push([x + ps * (w / 2 + 0.74), 18.3, z, 0.14, 0.16, d + 1.66, '#363c42'])
    }
    k.slab([x, z, w + 0.52, d + 0.45], '#aa9f8c', 14.23, 0.28)
    // 建筑基座连续低矮绿篱（实拍照片中建筑墙脚绿化带）
    for (const he of [-1, 1]) {
      const hz = z + he * (d / 2 + 0.55)
      for (let i = -10; i <= 10; i++) {
        if (he === mainSide && Math.abs(i) < 3) continue
        const u = i * 2.5
        k.foliage.push([
          x + u,
          0.58,
          hz,
          1.5,
          0.62,
          0.68,
          i % 2 ? '#4f7a3c' : '#5d8745',
          i * 1.3 + he,
        ])
      }
    }
    for (const end of [-1, 1]) ends(l, x + (end * w) / 2, z, end)
    // 两侧长边都按实拍做完整立面（窗套、石材分缝、空调百叶/格栅、开启窗扇），
    // 主入口门廊与雨棚只放在主立面上，避免背面变成通用方窗灰墙。
    for (const side of [-1, 1]) {
      const primary = side === mainSide
      const { box, pane, canopy, ac } = l.facade(x, z + (side * d) / 2, side > 0 ? 0 : Math.PI)
      for (let j = 1; j <= 17; j++) box(0, j, 0.024, w, 0.019, 0.024, line)
      for (let j = -26; j <= 26; j++) box(j, 9, 0.024, 0.014, 17.9, 0.02, line)
      for (let i = -10; i <= 10; i++) {
        const u = i * 2.53
        for (let j = 0; j < 5; j++) {
          if (primary && Math.abs(i) < 3 && j < 2) continue
          const y = 2 + j * 3.51
          if (j === 4 && med) {
            pane(u, y, 0.077, 2.15, 2.25)
            if (i % 2 === 0) ac(u, y - 0.83, 0.42)
            continue
          }
          pane(u, y, 0.074, med ? 1.54 : 1.8, 2.2, 2)
          // Subtle slightly-tilted open casement window sash on select upper bays
          if (j >= 1 && (i + j + (med ? 1 : 0)) % 7 === 0) {
            box(u + 0.36, y - 0.1, 0.22, 0.58, 1.12, 0.045, '#5b7385', l.pieces.glass, 0.26)
          }
          if (med) {
            box(u + 1.11, y - 0.22, 0.23, 0.34, 3.55, 0.51, stone)
            if (j && i % 3 !== 1) ac(u + 0.18, y - 1.06, 0.41)
          } else if (j) {
            box(u, y - 1.62, 0.34, 1.9, 0.96, 0.64, '#555957')
            for (let m = -2; m <= 2; m++)
              box(u, y - 1.62 + m * 0.155, 0.67, 1.98, 0.055, 0.075, '#9fa19b')
          }
        }
      }
      if (!primary) continue
      if (med) {
        for (const a of [-18.8, -12.57, -6.3, 0, 6.3, 12.57, 18.8]) box(a, 11.13, 0.47, 0.69, 5.72, 0.5, grey)
        box(0, 14.16, 0.5, 46, 0.87, 0.66, grey)
        for (const a of [-18.8, -12.57, 12.57, 18.8]) box(a, 3.3, 0.47, 0.69, 6.6, 0.5, grey)
      }
      for (const a of [-6.27, 6.27]) box(a, 3.96, 0.54, 1.03, 7.92, 1.08, med ? grey : '#d3c9b8')
      box(0, 7.66, 0.54, 13.57, 1.37, 1.11, med ? grey : '#d3c9b8')
      for (let i = -6; i <= 6; i++) box(i, 7.67, 1.103, 0.016, 1.33, 0.019, med ? '#807e76' : '#b8b1a4')
      for (let j = 0; j < 4; j++) {
        const u = (j - 1.5) * 2.94
        pane(u, 2.07, 0.14, 2.51, 3.38, 4)
        pane(u, 5.48, 0.14, 2.46, 2.58, 4)
        for (const v of [-0.13, 0.13]) box(u + v, 1.46, 0.27, 0.041, 0.92, 0.05, '#ded9c8')
        if (med) ac(u + 0.73, 4.46, 0.49)
        if (j < 3) box(u + 1.47, 3.5, 0.32, 0.44, 6.98, 0.69, stone)
      }
      canopy(3.98, 13.86, 2.37)
      // Entrance canopy diagonal steel tension tie-rods & warm soffit LED strip
      for (const tx of [-5.2, -1.8, 1.8, 5.2]) {
        box(tx, 5.18, 1.15, 0.052, 0.052, 3.05, '#d6dce0', l.pieces.boxes, 0, -0.78)
      }
      box(0, 3.74, 1.72, 11.4, 0.045, 0.15, l.night ? '#ffe3a8' : '#e4dac4', l.night ? l.pieces.lit : l.pieces.boxes)
      for (let i = 0; i < 2; i++)
        box(0, 0.135 + i * 0.085, 1.41 - i * 0.22, 13.93, 0.17 + i * 0.17, 2.83 - i * 0.44, tile)
    }
  }
}

export function build(night: boolean) {
  const l = new Detail(night),
    k = l.pieces,
    p = l.poles,
    cars: Vehicle[] = []
  blocks(l)
  const car = (x: number, z: number, yaw: number, i: number) =>
    cars.push({ x, z, y: 0.12, yaw, color: ['#efefeb', '#e9e8e4', '#454b52', '#d0d1d0'][i % 4] })
  for (const side of [-1, 1]) {
    const z = 73 + side * 6.52
    k.pave([352, z, 56, 6.28], tile, 0.12)
    k.pave([352, 73 + side * 2.98, 56, 0.89], '#999c99', 0.127)
    for (const t of [-1, 1]) {
      const u = 352 + t * 17.4
      l.grid(u, 73 + side * 5.5, 19.6, 4.7)
      for (let i = 0; i < 6; i++) {
        const a = 352 + t * (8.45 + 3.32 * i)
        if (side === 1 && i < 4) {
          for (let j = 0; j < 3; j++) l.scooter(a + t * j * 0.91, 0.13, 77.35, Math.PI, i + j + (t + 1) * 3)
          k.slab([a + t * 0.95, 76.34, 3.37, 0.064], yellow, 0.139, 0.012)
        } else if (i !== 2 && (i !== 4 || side === 1)) car(a, 73 + 5.48 * side, side < 0 ? 0 : Math.PI, i)
        if (i % 2 === 0) {
          p.tree(a, 0.12, 73 + side * 8.3, 7 + i * 0.5, false, '#e5c45a')
          for (let j = 0; j < 4; j++)
            k.foliage.push([a - 0.93 + 0.6 * j, 0.68, 73 + side * 8.23, 0.58, 0.61, 0.48, '#657447'])
        }
      }
    }
  }
  l.deliveryTrike(359, 0.13, 78.95, false, '#a3392b')
  p.hydrant(343, 0.13, 69.4)
  k.pave([383.25, 56.75, 8.5, 27.5], tile, 0.109)
  k.pave([383.25, 88.25, 8.5, 25.5], tile, 0.109)
  for (const z of [55, 90]) {
    p.stem([379.16, 0.12, z + 7.35], [379.16, 17.83, z + 7.35], 0.078, 0.078, '#d3cbb7')
    k.slab([379.88, z + 5.75, 1.36, 2.78], '#99948b', 0.127)
    for (let j = 0; j < 6; j++) k.slab([379.21 + j * 0.24, z + 5.75, 0.015, 2.78], '#797976', 0.133, 0.015)
  }
  for (const z of [55, 90]) {
    for (const s of [-1, 1]) {
      k.slab([385, z + 3.3 * s, 8.4, 0.069], yellow, 0.127, 0.01)
      for (let i = 0; i < 8; i++)
        l.scooter(
          381.31 + i * 0.82,
          0.115,
          z + s * (4.39 + 0.08 * Math.sin(i)),
          s > 0 ? Math.PI : 0,
          i + (s + 1) * 5,
        )
    }
  }
  for (let j = 0; j < 4; j++) {
    const u = 374 + j * 2.72
    k.boxes.push(
      [u, 1.64, 65.4, 2.68, 1.48, 0.13, steel],
      [u, 1.65, 65.48, 2.46, 1.28, 0.04, '#ece9d8'],
      [u, 2.17, 65.51, 2.46, 0.22, 0.03, '#b32829'],
      [u, 2.43, 65.4, 2.74, 0.1, 0.5, steel],
    )
    for (let i = -1; i <= 1; i++)
      k.boxes.push([u + i * 0.77, 1.68, 65.52, 0.64, 0.48, 0.025, i === 1 ? '#628792' : '#b24b3a'])
    for (const a of [-1, 1]) k.boxes.push([u + a * 1.16, 1, 65.4, 0.07, 2, 0.08, steel])
  }
  k.boxes.push(
    [361, 1.52, 65, 2, 2.86, 0.16, '#faf6f0'],
    [361, 2.42, 65.11, 0.68, 0.21, 0.06, '#ba2220'],
    [361, 2.42, 65.11, 0.21, 0.68, 0.06, '#ba2220'],
  )
  for (const z of [58, 84]) {
    k.slab([397, z, 2.12, 15.2], '#e4c04b', 0.116, 0.018)
    k.pave([397, z, 1.99, 15], tile, 0.119)
    for (let i = 0; i < 16; i++)
      if (i % 7 !== 0) l.scooter(397, 0.12, z - 6.8 + i * 0.88, -Math.PI / 2, i + z)
  }
  const dy = (x: number, z: number) => shoreGrade(x, z) - terraceLift
  const westCar = (x: number, z: number, yaw: number, i: number) =>
    cars.push({ x, z, y: 0.12 + dy(x, z), yaw, color: ['#efefeb', '#e9e8e4', '#454b52', '#d0d1d0'][i % 4] })
  for (const z of [71.77, 74.23]) l.bollard(319, 0.12 + dy(319, z), z)
  for (let j = -17; j <= 17; j++) {
    const gz = 73 + j * 0.124
    k.boxes.push([319.53, 0.108 + dy(319.53, gz), gz, 0.43, 0.018, 0.06, steel])
  }
  for (let j = 0; j < 6; j++) westCar(311, 82.4 + j * 2.64, Math.PI / 2, j)
  const gridY = dy(308.22, 90)
  k.slab([308.22, 90, 10.9, 22], '#78805a', 0.098 + gridY)
  for (let j = -5.45; j <= 5.45; j += 0.28)
    k.boxes.push([308.22 + j, 0.103 + dy(308.22 + j, 90), 90, 0.083, 0.022, 22, '#b3b1a1'])
  for (let j = -11; j <= 11; j += 0.27)
    k.boxes.push([308.22, 0.104 + gridY, 90 + j, 10.9, 0.02, 0.08, '#a5a696'])
  for (const x of [302, 313.55])
    for (let i = 0; i <= 20; i++) k.foliage.push([x, 0.49 + dy(x, 80 + i), 80 + i, 0.74, 0.68, 0.8, '#48643d'])
  p.lamp(318, 0.1 + dy(318, 77), 77, 4)
  p.lamp(322, 0.1 + dy(322, 69), 69, 4)
  // Open lattice mast with cross-braced steel legs and dish receivers.
  const mx = 317.82,
    mz = 100,
    mBase = dy(mx, mz)
  for (let j = 0; j < 11; j++) {
    const r = 1.31 - 0.088 * j,
      h = mBase + j * 2.55
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const origin: [number, number, number] = [mx + a * r, h, mz + b * r]
        for (const flip of [1, -1])
          p.stem(
            origin,
            [mx + a * (r - 0.088) * flip, h + 2.55, mz + b * (r - 0.088)],
            flip === 1 ? 0.067 : 0.033,
            0.04,
            '#737876',
          )
        p.stem(origin, [mx + a * r, h, mz - b * r], 0.039, 0.039, grey)
        p.stem(origin, [mx + a * (r - 0.088), h + 2.55, mz - b * (r - 0.088)], 0.031, 0.031, grey)
      }
  }
  for (const a of [-1, 1]) {
    k.boxes.push([mx + a * 0.94, mBase + 27, mz, 0.37, 2.42, 0.4, '#e0ddd3'])
    l.round.push([mx + a * 1.18, mBase + 22 + a, mz, 0.32, 0.79, 0.68, '#cccac2'])
  }
  return { l, cars }
}
export function LabStreet({ night }: { night: boolean }) {
  const { l, cars } = useMemo(() => build(night), [night])
  return (
    <>
      <DetailMesh layout={l} />
      <ParkedCars cars={cars} isNight={night} enableLighting={false} />
      <CampusSign position={[352, 7.66, 81.11]} rotation={[0, Math.PI, 0]} fontSize={0.89} color="#dba442">
        基 础 医 学 实 验 楼
      </CampusSign>
      <CampusSign position={[361, 1.47, 65.14]} rotation={[0, 0, 0]} fontSize={0.237} color="#aa211e">
        {'红十字应急救护\n实训教室'}
      </CampusSign>
    </>
  )
}
