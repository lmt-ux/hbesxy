import { useMemo } from 'react'
import { ZhishanParkingLane } from './ZhishanParkingLane'
import { zhishanLane } from '../../../config/zhishanParkingPlan'
import { BufferGeometry, Color, Float32BufferAttribute, DoubleSide } from 'three'
import { Detail, DetailMesh, stone, steel, tile } from '../../../engine/components/CampusDetail'
import { CampusSign } from '../../../engine/components/CampusSign'
import { GradePath, gradePath } from '../../../engine/components/GradePath'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { TreeStand } from '../../../engine/components/TreeStand'
import { shore } from '../../../config/axisLevels'

import { fitLibraryWing, galleryLift } from './libraryLevels'

const dark = '#43494e'
function southWing(l: Detail, x: number) {
  const k = l.pieces
  // Full-height passage centred at z=38, shared by the two wings.
  k.walls.push(
    [x, 2.39, 32.6, 16, 4.78, 7.2, stone],
    [x, 2.39, 42.4, 16, 4.78, 5.2, stone],
    [x, 7.49, 37, 16, 5.66, 16, stone],
  )
  k.pave([x, 38, 16, 3.6], '#bcb9b0', 0.54, 0.54)
  for (let i = -3; i <= 3; i++)
    k.boxes.push(
      [x + i * 2, 4.63, 38, 0.73, 0.045, 0.29, '#f5efd4'],
      [x + i * 2, 2.25, 36.22, 1.53, 1.17, 0.056, i % 2 ? '#997659' : '#869392'],
    )
  for (const s of [-1, 1]) {
    const { box, pane, canopy, ac } = l.facade(x + 8 * s, 38, (s * Math.PI) / 2)
    for (let j = 0; j < 3; j++) box(0, 0.13 + j * 0.07, 1.125 - j * 0.45, 5, 0.26 + j * 0.14, 0.45, tile)
    for (const a of [-1, 1]) {
      const length = a * s === 1 ? 7.2 : 5.2
      pane(a * (length / 2 + 1.8), 2.52, 0.076, length - 1.22, 4.18, Math.round(length))
      box(a * 2.26, 2.46, 0.095, 0.85, 4.42, 0.21, stone)
      box(1.7 * a, 1.76, -0.59, 0.088, 2.47, 1.29, '#233542', k.glass)
      box(1.6 * a, 1.67, -1.06, 0.041, 0.89, 0.049, '#d0c2a2')
      box(1.77 * a, 2.55, 0.09, 0.074, 4.26, 0.11, steel)
      if (x === 277 && s === 1) {
        box(a * 2.272, 2.21, 0.218, 0.723, 1.3, 0.064, '#254579')
        box(a * 2.272, 2.19, 0.258, 0.637, 1.05, 0.025, '#eee7ce')
      }
    }
    pane(0, 3.84, 0.06, 3.53, 1.64, 4)
    canopy(4.59, 4.21, 1.36)
    for (let i = -5; i <= 5; i++) {
      const u = i * 1.38 + s
      pane(u, 7.49, 0.06, 0.737, 4.13, 1)
      box(u, 7.28, 0.132, 0.73, 0.064, 0.082, steel)
      if ((i + 5) % 3 === 0) box(u, 6.4, 0.25, 0.68, 0.82, 0.064, '#4a5e68', k.glass, 0, -0.32)
      if (s === 1 && x === 277 && i % 4 === 0) ac(u + 0.64, 6.94, 0.36)
    }
    for (let i = 0; i < 9; i++) box(s, 5 + i * 0.621, 0.019, 16, 0.013, 0.024, '#bfb19d')
    for (let i = -8; i <= 8; i++) box(s + i, 7.48, 0.018, 0.014, 5.4, 0.02, '#bfb19d')
    if (x === 235 && s < 0) continue
    const end = l.facade(x, 37 + s * 8, s > 0 ? 0 : Math.PI)
    end.pane(0, 2.47, 0.065, 14.79, 4.23, 15)
    for (let j = -5; j <= 5; j++) end.pane(j * 1.37, 7.45, 0.068, 0.76, 4.15, 1)
  }
  k.slab([x, 37, 16.43, 16.45], stone, 5.13, 0.52)
  k.slab([x, 37, 16.11, 16.11], steel, 11.67, 1.39)
  for (let j = -7; j <= 7; j++) {
    for (const s of [-1, 1])
      k.boxes.push(
        [x + j, 11, 37 + s * 8.07, 0.063, 1.42, 0.09, '#736e64'],
        [x + s * 8.07, 11, 37 + j, 0.09, 1.42, 0.063, '#736e64'],
      )
  }
  if (x !== 235) k.slab([x, 37, 18.6, 18.7], dark, 11.98, 0.35)
  k.walls.push([x, 13.88, 37, 15.32, 3.6, 15.31, stone])
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    if (x === 235 && a === Math.PI) continue
    const f = l.facade(x + 7.66 * Math.sin(a), 37 + 7.66 * Math.cos(a), a)
    for (let i = -5; i <= 5; i++) f.pane(i * 1.32, 13.88, 0.078, 0.88, 2.45, 2)
  }
  k.slab([x, 37, 17.64, 17.68], dark, 15.85, 0.25)
  if (x === 235) k.slab([x, 37, 18.45, 18.45], dark, 16.22, 0.5)
  else k.slab([x, 37, 18.73, 18.81], '#83817a', 12.08, 0.105)
}
function library(l: Detail) {
  for (const x of [235, 277]) southWing(l, x)
  const { box, pane, canopy } = l.facade(256, 28, 0)
  box(0, 14.1, -0.18, 40, 28.2, 0.54, stone)
  pane(0, 2.28, 0.163, 37, 4.17, 38)
  for (const s of [-1, 1])
    for (const i of [3.34, 10.81, 17.91]) box(s * i, 2.3, 0.49, 1.21, 4.55, 0.89, '#b5ac99')
  pane(0, 1.67, 0.297, 4.98, 3.02, 6)
  canopy(4.26, 7.62, 2.18)
  box(0, 4.63, 0.68, 40, 0.72, 1.35, stone)
  for (let bay = -2; bay <= 2; bay++) {
    const u = bay * 7.62
    for (let i = 0; i < 6; i++) {
      const y = 6.61 + 3.74 * i
      for (let j = -1; j <= 1; j++) pane(u + j * 1.98, y, 0.183, 1.77, 2.91, 2, true)
      box(u, y + 1.79, 0.48, 6.28, 0.77, 0.87, stone)
    }
    for (const s of [-1, 1]) box(u + s * 0.99, 16.22, 0.79, 0.235, 22.77, 1.08, stone)
    box(u - 3.8, 16.22, 0.69, 1.64, 22.98, 1.34, stone)
  }
  box(19, 16.22, 0.69, 1.64, 22.98, 1.34, stone)
  box(0, 28.22, 0.92, 41, 0.42, 2.77, dark)
  for (let j = 0; j < 26; j++) box(0, 5 + j * 0.867, 1.372, 39.71, 0.012, 0.017, '#bdae98')
}
function sharedRow(l: Detail, x: number, z: number, count: number, heading: number) {
  const k = l.pieces
  for (let i = 0; i < count; i++) {
    if (i % 10 === 6) continue
    const a = x + Math.cos(heading) * i * 0.78,
      b = z - Math.sin(heading) * i * 0.78
    const index = k.boxes.length
    l.scooter(a, 0.127, b, heading, 4 * i + 1)
    for (let j = index; j < k.boxes.length; j++) {
      const part = k.boxes[j]
      if (part[4] === 0.37 || part[4] === 0.45 || part[4] === 0.364) part[6] = i % 5 ? '#2d9486' : '#337898'
    }
    const { box } = l.facade(a, b, heading)
    box(0, 1.227, 0.39, 0.62, 0.112, 0.24, '#26789c')
    box(0, 0.986, 0.7, 0.41, 0.256, 0.324, '#263739')
  }
}
function parasol(l: Detail) {
  const x = 261.3,
    z = 42,
    p = l.poles,
    k = l.pieces
  k.disk(x, z, 1.88, 0.202, '#928776')
  k.solid([x, z, 1.56, 1.56], shore.level + 0.202)
  p.stem([x, 0.19, z], [x, 2.47, z], 0.062, 0.047, steel)
  p.stem([x, 2.47, z], [x, 2.93, z], 1.84, 0.091, '#e8d6b1', 20)
  p.stem([x, 0.89, z], [x, 0.966, z], 0.78, 0.78, '#8b543a', 18)
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2,
      { box } = l.facade(x, z, angle)
    k.solid([x + Math.sin(angle) * 1.38, z + Math.cos(angle) * 1.38, 1.39, 0.37, angle], shore.level + 0.202, 0.45)
    for (let j = 0; j < 3; j++) box(0, 0.574, 1.27 + j * 0.114, 1.39, 0.065, 0.103, '#854029')
    for (const a of [-1, 1]) box(a * 0.48, 0.405, 1.36, 0.098, 0.436, 0.11, steel)
    for (let j = 0; j < 8; j++) {
      const radial = (t: number) => 0.66 - 0.344 * Math.sin((Math.PI * t) / 8)
      p.stem(
        [x + Math.sin(angle) * radial(j), 0.2 + j * 0.29, z + Math.cos(angle) * radial(j)],
        [x + Math.sin(angle) * radial(j + 1), 0.49 + j * 0.29, z + Math.cos(angle) * radial(j + 1)],
        0.054,
        0.054,
        '#6d3827',
      )
    }
  }
}
function court(l: Detail) {
  const k = l.pieces,
    p = l.poles
  k.pave([256, 40, 6.2, 22.8], tile, 0.127)
  k.pave([256, 38, 26, 5], tile, 0.123)
  k.pave([256, 30.7, 27, 3.8], tile, 0.124)
  for (const s of [-1, 1]) {
    const x = 256 + s * 8
    l.grid(x, 44.47, 9.65, 7.46)
    sharedRow(l, s < 0 ? 244.2 : 263.33, 41.91, s < 0 ? 10 : 7, Math.PI * 2)
    for (let i = 0; i < 7; i++) l.scooter(x - 2.76 + i * 0.94, 0.123, 34.78, Math.PI, i + 3 * s + 5)
    for (const j of [-1, 1])
      for (let i = 0; i < 11; i++) {
        const u = 256 + s * (4.4 + i * 0.74)
        k.foliage.push([u, 0.71, 33.38 + j * 0.22, 0.57, 0.72, 0.48, '#4f6538'])
      }
    p.tree(256 + s * 11, 0.1, 33.4, 5.93, false, '#c6ab42')
    p.lamp(256 + s * 14, 0.1, 46.67)
  }
  parasol(l)
  l.bin(270, 0.1, 46.66)
  // The lakeside path owns this threshold and clips it to the trail.
  for (const s of [-1, 1]) {
    k.slab([286, 38 + s * 4.53, 1.45, 3.84], '#8d8479', 0.49, 0.49)
    for (let j = 0; j < 8; j++) {
      k.foliage.push([
        286,
        0.835,
        38 + s * (2.94 + j * 0.47),
        0.68,
        0.56,
        0.5,
        j % 3 ? '#53653d' : '#667b49',
        j,
      ])
    }
  }
  k.pave([259.5, 50, 69, 4.27], tile, 0.124)
  l.grid(234.41, 46.34, 17.88, 2.73)
  sharedRow(l, 226.64, 46.57, 20, 0)
  l.grid(255.5, 53.2, 60, 2)
  for (let i = 0; i < 10; i++) {
    const x = 225.71 + 6.35 * i
    if (Math.abs(x - 256) > 2 && (i === 0 || i >= 3)) p.tree(x, 0.09, 53.84, 6.8 + (i % 3), false, '#e2c647')
    if (i % 3 === 0) p.lamp(x + 1.43, 0.12, 52.93, 3.7)
  }
  l.bin(274, 0.11, 52.79)
  for (const x of [231, 237, 247, 252, 267, 281]) {
    p.tree(x, 0.1, 47.83, 6.17, false, '#e2ce48')
  }
}
function utility(l: Detail) {
  const p = l.poles,
    k = l.pieces
  k.pave([218, 60, 17, 9], '#9e9788', 0.76, 0.76)
  for (let i = 0; i < 4; i++)
    k.pave([212, 54.287 + i * 0.347, 2, 0.35], tile, 0.19 + i * 0.19, 0.19 + i * 0.19)
  k.slab([220, 60, 10.9, 7.18], '#536762', 3.98, 0.156)
  k.boxes.push(
    [220, 2.32, 63.41, 10.69, 3.18, 0.164, '#386353'],
    [225.31, 2.32, 60, 0.18, 3.18, 7, '#446954'],
  )
  for (let i = 0; i < 46; i++) k.boxes.push([225.42, 2.31, 56.55 + i * 0.15, 0.07, 3.17, 0.052, '#78a08c'])
  for (let i = 0; i <= 4; i++) {
    const x = 214.73 + i * 2.635
    p.stem([x, 0.76, 56.62], [x, 3.94, 56.62], 0.059, 0.055, '#858686')
    if (i < 4)
      for (const s of [-1, 1])
        p.stem([x + 1.31 + 1.31 * s, 1.32, 56.62], [x + 1.31 - 1.31 * s, 3.93, 56.62], 0.039, 0.04, '#8a8c86')
  }
  k.boxes.push([224, 1.45, 57.73, 1.49, 1.29, 1.28, '#e1dfcd'])
  for (let j = -4; j <= 4; j++)
    k.boxes.push(
      [224 + j * 0.18, 1.45, 57.076, 0.032, 1.32, 0.029, steel],
      [224, 1.45 + j * 0.15, 57.061, 1.48, 0.029, 0.023, steel],
    )
  for (const x of [216, 218.31]) {
    const { box } = l.facade(x, 54.68, Math.PI)
    for (let i = -9; i <= 9; i++) box(i * 0.103, 1.1, 0, 0.018, 2.06, 0.023, '#85827a')
    for (let i = 0; i < 15; i++) box(0, 0.15 + i * 0.133, 0.01, 1.97, 0.02, 0.027, '#62645e')
    box(0, 2.22, 0, 2.04, 0.113, 1.25, '#96968b', k.boxes, 0, 0.19)
    for (const s of [-1, 1]) p.stem([x + s, 0, 54.64], [x - s, 2.16, 54.64], 0.033, 0.033, '#a3a09b')
  }
  k.slab([221.6, 54.52, 1.36, 1.91], '#827761', 0.32, 0.29)
  for (const s of [-1, 1])
    p.stem([221.6 + s * 0.61, 0.32, 55.38], [221.6 + s * 0.61, 1.09, 55.95], 0.029, 0.028, steel)
  for (let i = 0; i < 75; i++) {
    const x = 209.98 + i * 0.059
    p.stem([x, 0, 60], [x + 0.086 * Math.sin(i), 0.94 + 0.177 * Math.cos(i), 60], 0.036, 0.028, '#7d5e40')
    k.foliage.push([
      x,
      0.36 + Math.sin(i * 0.15) * 0.25,
      61.13 + Math.sin(i) * 0.48,
      0.73,
      0.74,
      0.96,
      i % 2 ? '#79533b' : '#a57e54',
      i,
    ])
  }
}
// Striated cut rock with two benches and a planted crest.
function escarpment(l: Detail) {
  const k = l.pieces,
    p = l.poles,
    geo = new BufferGeometry(),
    verts: number[] = [],
    colors: number[] = [],
    idx: number[] = []
  const color = new Color()
  for (const [start, width] of [
    [242, 12],
    [258, 28],
  ]) {
    for (let i = 0; i <= 110; i++) {
      const u = i / 110,
        x = start + width * u,
        f = Math.pow(Math.sin(Math.PI * u), 0.46),
        h = (8.88 + 1.32 * Math.sin(x * 0.55)) * f
      const noise = 0.34 * Math.sin(89 * i) + 0.19 * Math.cos(i * 1.8)
      const profile = [
        [55.38, 0],
        [55.8, 0.56],
        [56.94, h * 0.4],
        [57.34, h * 0.47],
        [59.26, h * 0.49],
        [61.12, h * 0.91],
        [61.85, h],
        [67, h * 0.96],
        [76, 0],
      ]
      for (const [j, [z, y]] of profile.entries()) {
        const a = verts.length / 3
        verts.push(x, y + noise * 0.45 * f, z + Math.min(1, j / 2) * (noise + 1.18 * Math.cos(x * 0.33)))
        color
          .set(j === 4 || j >= 6 ? '#6e743d' : i % 4 ? '#764f39' : '#634332')
          .multiplyScalar(0.83 + 0.22 * Math.sin(i * 3.7 + j))
        colors.push(color.r, color.g, color.b)
        if (i && j) idx.push(a - 10, a - 1, a, a - 10, a, a - 9)
      }
      if (i % 7 === 0) {
        p.tree(x, h - 0.46, 64, 5 + (i % 4))
        for (let a = 0; a < 6; a++) {
          k.foliage.push([
            x + Math.cos(a),
            h + 2.4 + 0.71 * Math.sin(a),
            64 + Math.sin(a),
            1.3,
            1.48,
            1.11,
            a % 2 ? '#465c39' : '#53643f',
            a,
          ])
        }
        for (let j = 0; j < 5; j++)
          k.foliage.push([x + 0.45 * j, h * 0.5, 58.82 + Math.cos(x * 0.33), 0.62, 0.59, 0.62, '#77804a', j])
      }
    }
    k.slab([start + width / 2, 54.91, width, 0.54], '#7c7363', 0.62, 0.62)
    k.slab([start + width / 2, 54.91, width, 0.64], '#bdb5a4', 0.71, 0.1)
  }
  geo.setAttribute('position', new Float32BufferAttribute(verts, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
function west(l: Detail) {
  const k = l.pieces,
    p = l.poles
  k.pave([202, 43.5, 2.19, 27], tile, 0.137)
  k.pave([196.4, 49, 16.79, 1.86], tile, 0.139)
  k.slab([197, 66, 18, 13], '#886848', 0.051)
  // The former isolated grass-paver row is replaced by the surveyed
  // double-sided Zhishan parking avenue below.
  for (let j = 0; j < 5; j++) {
    const z = 32.66 + j * 4.75
    p.tree(199, 0.1, z, 7 + (j % 3), true)
    p.tree(205, 0.1, z, 7 + (j % 3))
    // East raised leaf-covered tree pool owns these first three trunk
    // positions. Keep the later existing grove beyond its southern edge.
    if (z > 44.65) p.tree(191, 0.1, z, 7.13, true)
    for (const x of z>44.65?[191,199,205]:[199,205]) k.disk(x,z,.56,.053,'#42382c')
    if (j < 4) {
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI * 0.5
        k.foliage.push([
          206.21 + 0.31 * Math.cos(angle),
          0.46,
          z + 2 + 0.31 * Math.sin(angle),
          0.83,
          0.73,
          0.83,
          i % 2 ? '#365829' : '#497239',
          angle,
        ])
      }
    }
    if (j % 2 === 0) p.lamp(206.72, 0.1, z, 3.34)
  }
  k.boxes.push(
    [216, -1.91, 29, 18, 4.36, 0.66, '#5b584e'],
    [216, 0.78, 29, 18, 0.94, 0.122, '#63828b'],
    [216, 1.3, 29, 18, 0.083, 0.18, steel],
  )
  for (let i = 0; i < 21; i++) k.boxes.push([207 + i * 0.9, 0.78, 29, 0.047, 1.04, 0.177, steel])
}
const approach = gradePath(
  [
    [zhishanLane.east, 57],
    [204, 57],
    [207, 56.35],
    [217, 51.15],
    [222, 50],
    [225.15, 50],
  ],
  [[-2.14, 2.14, 0.13, tile]],
)
function build(night: boolean) {
  const l = new Detail(night)
  const upper = new Detail(night),
    shed = new Detail(night)
  library(l)
  fitLibraryWing(l.pieces, 4.74, 5.12)
  court(l)
  // Old protruding readingRoom & partial lakeWindows replaced by authentic full-height LibraryEastFacade
  utility(shed)
  fitLibraryWing(upper.pieces, 0, 3.2)
  west(upper)
  // Trim south retaining wall to x = 276 (Main Library east wall) so the east lakeside forecourt is open & flat
  upper.pieces.boxes.push([250, -2.02, 27.7, 52, 4.28, 0.55, '#7a7367'])

  const lawnTrees = upper.pieces.trees.splice(0)
  return { upper, shed, l, lawnTrees, cliff: escarpment(l) }
}
export function SouthCourt({ night }: { night: boolean }) {
  const { upper, shed, l, cliff, lawnTrees } = useMemo(() => build(night), [night])
  return (
    <>
      <GradePath parts={approach} />
      <ZhishanParkingLane />
      <DetailMesh layout={upper} />
      <TreeStand plants={lawnTrees} limewash />
      <group position={[0, shore.level, 0]}>
        <group position={[15, 0, 0]}>
          <DetailMesh layout={shed} />
        </group>
        <DetailMesh layout={l} />
        {/* 南侧两座图书馆配楼补齐实拍航拍中的蓝灰色四坡屋顶 */}
        {[235, 277].map((x) => (
          <PitchedRoof
            key={`south-annex-roof-${x}`}
            x={x}
            z={37}
            y={galleryLift + (x === 235 ? 16.35 : 15.98)}
            upturn={x === 235 ? 0.06 : undefined}
            w={18.6}
            d={18.6}
            rise={2.05}
            run={3.35}
            color="#31465e"
          />
        ))}
        <mesh geometry={cliff} receiveShadow castShadow>
          <meshStandardMaterial vertexColors side={DoubleSide} />
        </mesh>
        {['财务处\n校园卡', '就业服务中心'].map((name, i) => (
          <CampusSign
            key={name}
            position={[285.29, 2.19, 38 + (i === 0 ? 1 : -1) * 2.272]}
            rotation={[0, Math.PI / 2, 0]}
            fontSize={0.142}
            maxWidth={0.58}
            color="#183768"
          >
            {name}
          </CampusSign>
        ))}
      </group>
    </>
  )
}
export function ZhishanEast({ night }: { night: boolean }) {
  const l = useMemo(() => {
    const layout = new Detail(night)
    const { box, pane, ac } = layout.facade(38, 0, Math.PI / 2)
    for (let i = -5; i <= 5; i++) {
      const u = i * 4.48,
        v = Math.abs(i) > 3 ? 0.78 : 0.06
      box(u, 7.7, v - 0.42, 4.47, 15.4, 0.98, stone)
      for (let j = 0; j < 4; j++) {
        for (let a = -1; a <= 1; a++) pane(u + a * 1.27, 2.32 + j * 3.73, v + 0.15, 0.96, 2.53, 2)
        if (Math.abs(i) >= 4) ac(u - 0.78, 1.4 + j * 3.73, v + 0.61)
      }
      box(u + 2, 7.79, v + 0.34, 0.43, 15.43, 0.56, stone)
      pane(u, 16.97, 0.128, 4.17, 2.78, 4)
      if (i % 2 === 0) ac(u + 0.55, 16.29, 0.53)
    }
    box(0, 15.36, 0.71, 51, 0.34, 1.71, dark)
    box(0, 18.94, 0.69, 53.4, 0.44, 2.15, dark)
    return layout
  }, [night])
  return <DetailMesh layout={l} />
}
