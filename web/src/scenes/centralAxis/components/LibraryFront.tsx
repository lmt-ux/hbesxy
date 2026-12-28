import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { library } from '../../../config/axisLevels'
import { Detail, DetailMesh } from '../../../engine/components/CampusDetail'
import { Courses, LibraryStone } from './LibraryStone'
import { ReportHalls } from './ReportHalls'

const west = -Math.PI / 2
const frame = '#28343f',
  reveal = '#151f27'
const cladding = new Courses()
const wing = cladding.face(235.28, 0, west)
const portal = cladding.face(234.92, 0, west)
const sides = [-1, 1]
for (const s of sides) {
  const zone = (a: number, b: number, low: number, high: number, cols: number, rows: number) =>
    wing(Math.min(a * s, b * s), Math.max(a * s, b * s), low, high, cols, rows, 0.76)
  zone(13.8, 27, 2.46, 3.78, 14, 1)
  zone(13.8, 27, 17.92, 19.5, 14, 2)
  zone(13.8, 14.76, 3.78, 17.92, 1, 13)
  for (let i = 0; i < 4; i++) zone(15.22 + 0.94 * i, 15.7 + 0.94 * i, 3.78, 17.92, 1, 13)
  zone(18.98, 27, 3.78, 17.92, 9, 13)
  portal(s * 8.46 - 1.03, s * 8.46 + 1.03, 0, 4.68, 2, 4, 0.99)
}
portal(-9.49, 9.49, 4.68, 6.96, 18, 2, 0.99)

function plaque() {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 1440
  const ctx = canvas.getContext('2d')!
  ctx.font = 'bold 323px KaiTi,STKaiti,serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(15,11,7,.55)'
  ctx.shadowOffsetX = 11
  ctx.shadowOffsetY = 9
  ctx.shadowBlur = 7
  ctx.fillStyle = '#251e19'
  Array.from('圖書館').forEach((c, i) => ctx.fillText(c, 187, 245 + i * 460))
  const map = new CanvasTexture(canvas)
  map.anisotropy = 8
  map.colorSpace = SRGBColorSpace
  return map
}

// Reading rooms sit behind one continuous pane so chairs, curtains and the
// ceiling lights move relative to the mullions when walking up the stairs.
function readingRoom(l: Detail, y: number, warm: boolean) {
  const k = l.pieces,
    lit = l.night ? k.lit : k.boxes
  const hue = warm ? '#fff0d2' : '#e4f6ff'
  const { box } = l.facade(236, 0, west)
  box(0, y + 1.59, -3.88, 27.6, 3.22, 0.15, l.night ? (warm ? '#b09978' : '#8a9fad') : '#96a4a9', lit)
  box(0, y - 0.08, -2.12, 27.6, 0.18, 3.66, '#4d5155')
  box(0, y + 3.07, -2.12, 27.6, 0.09, 3.66, l.night ? (warm ? '#d2bd9b' : '#bac5c8') : '#dfdcd3', lit)
  for (let j = -3; j <= 3; j++) {
    const z = j * 3.7
    box(z, y + 0.76, -1.55, 2.86, 0.085, 0.82, '#977453')
    for (const t of sides) {
      box(z + t * 1.26, y + 0.37, -1.55, 0.084, 0.74, 0.71, frame)
      for (const a of sides) {
        box(z + t * 0.72, y + 0.52, -1.55 + a * 0.56, 0.49, 0.079, 0.45, '#40362d')
        box(z + t * 0.72, y + 0.74, -1.55 + a * 0.78, 0.48, 0.52, 0.056, '#3c4750')
        box(z + t * 0.72, y + 0.25, -1.55 + a * 0.59, 0.065, 0.54, 0.17, frame)
      }
      box(z + t * 0.76, y + 2.73, -1.8, 0.022, 0.65, 0.025, frame)
      box(z + t * 0.76, y + 2.43, -1.8, 0.51, 0.165, 0.52, hue, lit)
      box(z + t * 0.76, y + 2.535, -1.8, 0.57, 0.045, 0.59, '#817664', k.steel)
      box(z + t * 0.76, y + 2.326, -1.8, 0.47, 0.041, 0.49, '#e7e4cf', lit)
      box(z + t * 0.76, y + 2.84, -3.35, 0.94, 0.075, 0.18, hue, lit)
    }
    // Drapes between groups of study tables.
    if (j < 3)
      for (let d = 0; d < 5; d++)
        box(
          z + 1.59 + 0.103 * d,
          y + 1.52,
          -0.38 + 0.045 * (d % 2),
          0.13,
          3.04,
          0.13,
          d % 2 ? '#756251' : '#a39380',
        )
  }
  for (const s of sides) box(s * 12.12, y + 1.54, -0.19, 3.27, 3.12, 0.17, l.night ? '#18252f' : '#374f64')
}

function entrance(l: Detail) {
  const k = l.pieces,
    lit = l.night ? k.lit : k.boxes
  const { box } = l.facade(236, 0, west)
  box(0, 2.96, -3.86, 53.9, 5.93, 0.16, l.night ? '#dec09b' : '#afa595', lit)
  box(0, 0.028, -1.84, 54, 0.056, 3.8, '#958d7a')
  box(0, 4.49, -2, 14.9, 0.12, 3.76, l.night ? '#f4dcca' : '#cbbda4', lit)
  for (const s of sides) {
    box(s * 6.52, 1.91, -2.28, 0.48, 3.82, 3.4, '#cbbfaf')
    for (let j = 0; j < 6; j++) {
      const z = s * (2 + j * 4.25)
      box(z, 2.98, -2.42, 0.33, 5.96, 0.45, '#c6b69e')
      box(z, 2.28, -2.37, 1.94, 0.07, 0.27, '#ffedcd', lit)
      if (Math.abs(z) > 10) {
        box(z, 1.18, -3.61, 3.09, 2.34, 0.12, l.night ? '#7d7167' : '#726960', lit)
        for (let j = 0; j < 5; j++) box(z, 0.24 + j * 0.44, -3.42, 3, 0.066, 0.37, '#493927')
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 13; i++) {
            const h = 0.24 + 0.08 * Math.sin(3 * j + 7 * i)
            box(
              z - 1.335 + 0.22 * i,
              0.277 + 0.44 * j + h / 2,
              -3.365,
              0.195,
              h,
              0.195,
              ['#694942', '#697079', '#414944', '#907453'][(j * 3 + i) % 4],
            )
          }
      }
      box(z, 2.55, -2.37, 0.023, 0.55, 0.024, frame)
    }
    for (const z of [8.0, 8.94]) box(s * z, 2.9, 0.48, 0.11, 5.8, 0.86, '#978976')
    for (const z of [3.55, 7.36]) box(z * s, 2.34, 0.18, 0.7, 4.68, 0.29, frame, k.steel)
    box(s * 3.55, 2.35, 0.35, 0.41, 0.18, 0.028, l.night ? '#64ffc4' : '#267557', lit)
    // Side returns of the glass entrance vestibule
    for (let j = 0; j < 4; j++) box(7.48 * s, 1.58, 0.52 * j, 0.09, 3.16, 0.08, frame)
    box(s * 7.48, 1.56, 0.91, 0.052, 3.1, 1.74, '#344957', k.steel)
  }
  for (let i = -4; i <= 4; i++) {
    const z = i * 1.62
    box(z, 1.16, 1.17, 0.042, 2.28, 0.078, frame, k.steel)
    box(z, 1.16, -2.87, 0.066, 2.32, 0.12, '#60594e')
    for (const s of sides) {
      box(z + s * 0.79, 1.56, 1.17, 0.066, 3.12, 0.091, frame, k.steel)
      const p = z + s * 0.121
      l.poles.stem([234.69, 0.81, p], [234.69, 1.54, p], 0.019, 0.019, '#efe1c4', 10)
      for (const y of [0.865, 1.48]) box(p, y, 1.25, 0.04, 0.038, 0.12, '#c9b797', k.metal)
    }
  }
  for (const y of [0.09, 2.24, 3.12]) box(0, y, 1.17, 14.65, 0.108, 0.12, frame, k.steel)
  box(0, 2.26, -2.87, 14.7, 0.105, 0.15, frame)
  box(0, 3.36, 2.12, 18.42, 0.16, 3.93, '#46545b', k.steel)
  box(0, 3.33, 4.09, 18.58, 0.37, 0.145, '#2c353e', k.steel)
  box(0, 3.53, 4.1, 18.62, 0.035, 0.18, '#939799', k.metal)
  for (let i = -8; i <= 8; i++) box(i * 1.12, 3.24, 2.12, 0.058, 0.12, 3.86, frame, k.steel)
  for (const z of [-8.33, -5, -1.65, 1.65, 5, 8.33]) {
    box(z, 5.64, 1.115, 0.195, 0.224, 0.09, frame, k.steel)
    box(z, 3.49, 3.92, 0.145, 0.14, 0.16, frame, k.steel)
    l.poles.stem([234.87, 5.64, z], [232.08, 3.51, z], 0.036, 0.036, '#747774', 12)
    box(z, 3.25, 2.98, 1.54, 0.041, 0.12, '#ffe7bf', lit)
  }
}

function facade(night: boolean) {
  const l = new Detail(night),
    k = l.pieces
  const { box } = l.facade(236, 0, west)
  for (const s of sides) {
    box(26.88 * s, 10.5, -2, 0.24, 21, 4, '#dbceb8')
    box(20.4 * s, 10.98, -0.48, 13.2, 17.04, 0.36, reveal)
    box(20.4 * s, 19.53, 0.36, 13.33, 0.085, 0.89, '#bfb6a4')
    box(20.4 * s, 2.42, 0.36, 13.19, 0.085, 0.83, frame)
    for (let i = 0; i < 5; i++) {
      const u = s * (14.99 + i * 0.94)
      box(u, 10.85, -0.1, 0.482, 14.18, 0.11, '#344552', k.steel)
      for (const a of sides) box(u + a * 0.226, 10.85, 0.289, 0.032, 14.14, 0.62, '#4e5355', k.steel)
      for (const y of [6.54, 9.95, 13.5, 16.54]) box(u, y, 0.011, 0.5, 0.067, 0.084, frame)
      if (night)
        for (const y of [4.12, 10.27, 13.82, 17.27]) box(u, y, -0.027, 0.38, 0.105, 0.046, '#cec4ac', k.lit)
    }
    for (let j = 0; j <= 13; j++) box(s * (13.8 + j * 1.01), 1.21, 0.023, 0.061, 2.47, 0.09, frame)
    box(s * 20.4, 0.62, 0.03, 13.2, 0.068, 0.115, frame)
    box(s * 20.4, 2.24, 0.03, 13.2, 0.059, 0.11, frame)
    box(s * 11.64, 4.35, -1.82, 4.22, 0.093, 3.57, '#fff7d9', night ? k.lit : k.boxes)
  }
  // Opaque inter-storey spandrels, a recessed clerestory and a slim folded soffit.
  for (const [bottom, top] of [
    [5.48, 9.69],
    [12.86, 13.38],
    [16.55, 19.23],
  ]) {
    box(0, (bottom + top) / 2, -0.19, 27.62, top - bottom, 0.24, '#2b4154', k.steel)
  }
  box(0, 20.02, -0.31, 54, 2.14, 0.34, '#18222c')
  for (let i = -13; i <= 13; i++) box(i * 2, 20.13, -0.095, 1.02, 1.55, 0.16, '#4b555e', k.steel)
  box(0, 21.17, 1.7, 57.52, 0.22, 4.48, '#23303c', k.steel)
  for (let j = -16; j <= 16; j++) box(j * 1.78, 21.03, 1.87, 0.045, 0.065, 4.01, '#50575d', k.steel)
  for (let i = -15; i <= 15; i++) {
    const a = Math.abs(i),
      bottom = a < 9 ? 4.68 : a < 11 ? 6.96 : 0
    box(i * 0.92, (19.49 + bottom) / 2, 0.023, 0.054, 19.49 - bottom, 0.113, frame, k.steel)
  }
  for (const y of [
    2.24, 3.46, 4.72, 5.46, 6.96, 8.33, 9.65, 11.15, 12.88, 13.38, 14.9, 16.56, 17.92, 19.26,
  ]) {
    if (y < 6.9) for (const s of sides) box(11.66 * s, y, 0.026, 4.3, 0.068, 0.095, frame, k.steel)
    else box(0, y, 0.026, 27.61, [9.65, 12.88, 16.56].includes(y) ? 0.14 : 0.062, 0.097, frame, k.steel)
  }
  readingRoom(l, 9.7, false)
  readingRoom(l, 13.39, true)
  entrance(l)
  return l
}

export function LibraryFront({ night }: { night: boolean }) {
  const layout = useMemo(() => facade(night), [night])
  const map = useMemo(plaque, [])
  return (
    <group position={[0, library.y, 0]}>
      <LibraryStone courses={cladding} night={night} />
      <DetailMesh layout={layout} />
      {[
        [235.986, 9.74, 54, 19.48],
        [234.83, 1.56, 14.59, 3.12],
      ].map(([x, y, w, h]) => (
        <mesh key={x} position={[x, y, 0]} rotation={[0, west, 0]}>
          <planeGeometry args={[w, h]} />
          <meshPhysicalMaterial
            color={night ? '#263d55' : '#527893'}
            transparent
            opacity={night ? 0.21 : 0.61}
            roughness={0.18}
            metalness={0.18}
            clearcoat={0.48}
            envMapIntensity={0.72}
            depthWrite={false}
          />
        </mesh>
      ))}
      <mesh position={[235.245, 12.46, 22.67]} rotation={[0, west, 0]}>
        <planeGeometry args={[1.38, 6.23]} />
        <meshBasicMaterial map={map} alphaTest={0.29} transparent depthWrite={false} />
      </mesh>
      <ReportHalls night={night} />
    </group>
  )
}
