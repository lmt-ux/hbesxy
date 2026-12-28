import { useMemo } from 'react'
import { Detail, DetailMesh } from '../../../engine/components/CampusDetail'
import { CampusSign } from '../../../engine/components/CampusSign'
import { Courses, LibraryStone } from './LibraryStone'

const stone = new Courses(),
  frame = '#28313a'
const sides = [-1, 1]
for (const side of sides) {
  // The doors are at the west ends of both annexes. The glazed bays run towards the main hall.
  const face = stone.face(227, side * 28.3, side < 0 ? 0 : Math.PI)
  const strip = (u: number, v: number, y: number, top: number, n: number, rows: number) =>
    face(side < 0 ? u : -v, side < 0 ? v : -u, y, top, n, rows, 0.53)
  strip(0, 1, 0, 6.0, 1, 5)
  strip(1, 3.24, 2.56, 3.11, 3, 1)
  strip(1, 3.24, 5.42, 6, 3, 1)
  for (let j = 0; j < 4; j++) {
    const u = 3.24 + j * 1.36
    strip(u, u + 0.75, 0, 5.42, 1, 4)
    strip(u, u + 1.36, 5.42, 6, 2, 1)
  }
  strip(8.68, 10, 0, 6, 2, 5)
}

function makeHalls(night: boolean) {
  const l = new Detail(night),
    k = l.pieces
  for (const side of sides) {
    const north = side < 0,
      z = side * 28.3
    const { box, ac } = l.facade(227, z, north ? 0 : Math.PI)
    const part = (
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      col: string,
      batch = k.boxes,
      yaw = 0,
      pitch = 0,
    ) => box(-side * u, y, v, w, h, d, col, batch, yaw, pitch)
    part(5, 4.15, -0.61, 10, 8.3, 0.15, '#242b31')
    const glazing = (u: number, low: number, top: number, w: number, rows: number, cols: number) => {
      const h = top - low,
        y = low + h / 2
      part(u, y, -0.095, w, h, 0.08, '#254253', k.steel)
      for (let j = 0; j <= rows; j++)
        part(u, low + (h * j) / rows, -0.043, w, 0.057, 0.055, '#54616b', k.steel)
      for (let j = 0; j <= cols; j++)
        part(u - w / 2 + (j * w) / cols, y, -0.04, 0.049, h, 0.068, frame, k.steel)
    }
    glazing(2.12, 3.11, 5.42, 2.24, 2, 3)
    for (let i = 0; i < 4; i++) {
      const u = 4.295 + 1.36 * i
      glazing(u, 0.06, 5.42, 0.61, 6, 1)
      if (i < 2)
        for (const y of [1.4, 4.08]) {
          part(u, y, 0.035, 0.58, 0.83, 0.044, '#4a5b67', k.steel, 0, -0.16)
          part(u, y, 0.067, 0.486, 0.705, 0.04, '#213444', k.steel, 0, -0.16)
        }
    }
    for (let i = 0; i < 3; i++) {
      const u = 1.96 + 2.82 * i
      glazing(u, 6.03, 7.87, 2.06, 2, 2)
      part(u + 1.41, 6.94, -0.16, 0.73, 1.88, 0.27, '#736f66')
    }
    part(0.36, 6.94, -0.16, 1.12, 1.88, 0.27, '#736f66')
    part(4.33, 8.07, 0.25, 11.05, 0.4, 1.48, '#374554', k.steel)
    for (let i = 0; i < 12; i++) {
      part(-1.12 + i * 0.94, 8.06, 1, 0.025, 0.412, 0.035, '#182329')
      if (i % 2 === 0)
        part(-0.65 + i * 0.94, 7.858, 0.64, 0.109, 0.032, 0.11, '#fff1cb', night ? k.lit : k.boxes)
    }
    part(5, -0.17, -0.4, 10, 0.34, 1.42, '#a39c8e')
    part(5, 0.054, 0.028, 10, 0.108, 0.109, frame)
    part(2.12, 0.04, 0.079, 2.3, 0.078, 0.44, '#81766c')
    const center = 1.76
    part(2.863, 1.28, -0.062, 0.74, 2.55, 0.056, '#dcdcd4')
    part(center, 1.32, -0.49, 1.45, 2.57, 0.072, north ? '#251e1c' : '#52463f')
    if (!north) {
      part(center + 0.31, 1.09, -0.414, 0.6, 2.18, 0.044, '#a99c86')
      part(center, 0.11, -0.19, 1.4, 0.076, 0.48, '#746354')
      part(center - 0.21, 1.11, -0.4, 0.071, 2.21, 0.035, '#27242a')
    }
    part(center, 2.34, -0.2, 1.42, 0.25, 0.047, night ? '#e9cc9e' : '#918477', night ? k.lit : k.steel)
    for (const dir of sides) {
      const angle = north ? 0 : -dir * 1.09
      const u = center + dir * (0.706 - 0.348 * Math.cos(angle))
      const v = 0.348 * Math.abs(Math.sin(angle)) - 0.042
      part(center + dir * 0.724, 1.3, -0.049, 0.08, 2.56, 0.16, '#39201b')
      part(u, 1.123, v, 0.69, 2.19, 0.058, '#5a3024', k.boxes, side * angle)
      part(
        u - dir * 0.235 * Math.cos(angle) - 0.067 * Math.sin(angle),
        1.12,
        v + 0.235 * Math.abs(Math.sin(angle)) + 0.067 * Math.cos(angle),
        0.035,
        0.41,
        0.036,
        '#c1b7aa',
        k.metal,
      )
    }
    part(center, 2.225, -0.025, 1.51, 0.075, 0.09, '#361a12')
    if (north) {
      ac(0.49, 1.07, 0.28)
      ac(9.24, 2.45, 0.27)
      part(0.5, 0.56, 0.28, 0.81, 0.36, 0.39, '#d3d1c7')
      part(6.8, 0.37, 0.29, 0.63, 0.72, 0.42, '#a1acaa')
    } else {
      // Individual umbrella slots, tubular uprights, and a cone beside the open door.
      for (const u of [0.11, 0.91]) part(u, 0.745, 0.31, 0.041, 1.49, 0.41, frame)
      for (let j = 0; j <= 9; j++) {
        part(0.51, 0.13 + j * 0.142, 0.31, 0.79, 0.03, 0.39, '#8b9292', k.steel)
        for (let a = 0; a < 6; a++)
          part(0.18 + a * 0.132, 0.19 + j * 0.142, 0.49, 0.101, 0.086, 0.03, '#293338')
      }
      part(3.44, 0.047, 0.53, 0.36, 0.094, 0.36, '#a03123')
      for (const [a, b, col] of [
        [0.09, 0.31, '#c33720'],
        [0.31, 0.406, '#f3eadd'],
        [0.406, 0.623, '#c33720'],
      ] as const)
        l.poles.stem(
          [230.44, a, z - 0.53],
          [230.44, b, z - 0.53],
          0.157 - a * 0.194,
          0.157 - b * 0.194,
          col,
          16,
        )
      part(2.86, 2.28, 0.012, 0.68, 0.216, 0.06, '#174375')
    }
  }
  return l
}
export function ReportHalls({ night }: { night: boolean }) {
  const layout = useMemo(() => makeHalls(night), [night])
  return (
    <>
      <DetailMesh layout={layout} />
      <LibraryStone courses={stone} night={night} />
      <CampusSign position={[229.12, 2.84, -28.26]} fontSize={0.356} color="#191816">
        学术报告厅
      </CampusSign>
      <CampusSign
        position={[229.86, 2.28, 28.241]}
        rotation={[0, Math.PI, 0]}
        color="#f3f5ff"
        fontSize={0.096}
      >
        多功能报告厅
      </CampusSign>
    </>
  )
}
