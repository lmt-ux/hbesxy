import {
  courtCenter,
  courtDepth,
  dorm15,
  dorm16,
  dorm17,
  office,
  officeNorth,
  laneZ,
  laneWidth,
  lawn,
} from '../../../config/courtyard'
import { CourtyardGarden } from './CourtyardGarden'
import { useMemo } from 'react'
import { CampusSign } from '../../../engine/components/CampusSign'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { lowerCourt } from '../../../config/courtProfile'
import { CampusSurface } from '../../../engine/components/CampusSurface'

interface DormTowerSpec {
  id: '15' | '16' | '17'
  x: number
  z: number
  w: number
  d: number
  baseY: number
  doorSide: 'north' | 'south' | 'east'
  doorOffsetAlongWall: number
  hasRamp: boolean
  rampDir: 1 | -1
}

const FLOOR_COUNT = 6
const FLOOR_H = 3.12
const EAVES_H = FLOOR_COUNT * FLOOR_H // 18.72 m
const UPPER_TERRACE_Y = 0
const LOWER_PLAZA_Y = lowerCourt

const DORM_TOWERS: DormTowerSpec[] = [
  {
    id: '15',
    x: dorm15[0],
    z: dorm15[1],
    w: dorm15[2],
    d: dorm15[3],
    baseY: UPPER_TERRACE_Y,
    doorSide: 'north',
    doorOffsetAlongWall: 6,
    hasRamp: true,
    rampDir: 1,
  },
  {
    id: '17',
    x: dorm17[0],
    z: dorm17[1],
    w: dorm17[2],
    d: dorm17[3],
    baseY: UPPER_TERRACE_Y,
    doorSide: 'south',
    doorOffsetAlongWall: 6,
    hasRamp: true,
    rampDir: -1,
  },
  {
    id: '16',
    x: dorm16[0],
    z: dorm16[1],
    w: dorm16[2],
    d: dorm16[3],
    baseY: LOWER_PLAZA_Y,
    doorSide: 'east',
    doorOffsetAlongWall: 0,
    hasRamp: false,
    rampDir: 1,
  },
]

const WALL_BEIGE = '#e2cca7'
const WALL_SEAM = '#baa483'
const DARK_LOUVER = '#464a50'
const LOUVER_SLAT = '#787268'
const TOP_BAND_GREY = '#565b62'
const CORNICE_GREY = '#8a8e94'
const FRAME_DARK = '#2a3540'
const GLASS_DAY = '#3e5e79'
const GLASS_NIGHT = '#ffd285'
const STONE_LIGHT = '#d6d2c7'
const STONE_DARK = '#959289'

function addWallFenestration(
  kit: Kit,
  cx: number,
  baseY: number,
  cz: number,
  span: number,
  normalAxis: 'x' | 'z',
  normalSign: 1 | -1,
  wallOffset: number,
  night: boolean,
  doorHoleCenter?: number,
) {
  const bayWidth = 3.85
  const bayCount = Math.max(3, Math.floor((span - 1.2) / bayWidth))
  const usedSpan = bayCount * bayWidth

  for (let b = 0; b < bayCount; b++) {
    const bayCenter = (b + 0.5) * bayWidth - usedSpan / 2
    const alongBay = (
      localAlong: number,
      yCenter: number,
      bw: number,
      bh: number,
      depth: number,
      color: string,
      yaw = 0,
    ) => {
      const batch = color === GLASS_DAY ? kit.glass : color === GLASS_NIGHT ? kit.lit : kit.boxes
      if (normalAxis === 'z') {
        batch.push([
          cx + bayCenter + localAlong,
          baseY + yCenter,
          cz + normalSign * wallOffset,
          bw,
          bh,
          depth,
          color,
          yaw,
        ])
      } else {
        batch.push([
          cx + normalSign * wallOffset,
          baseY + yCenter,
          cz + bayCenter + localAlong,
          depth,
          bh,
          bw,
          color,
          yaw,
        ])
      }
    }

    // Each storey has a separate louver panel.

    for (let f = 0; f < FLOOR_COUNT; f++) {
      const fy = f * FLOOR_H + FLOOR_H * 0.52
      alongBay(bayWidth * 0.37, fy, 0.61, 2.62, 0.23, DARK_LOUVER)
      for (let s = -6; s <= 6; s++) {
        alongBay(bayWidth * 0.37, fy + s * 0.19, 0.55, 0.047, 0.28, LOUVER_SLAT)
      }
    }

    // Vertical beige panel seam lines
    alongBay(-bayWidth * 0.48, EAVES_H * 0.5, 0.045, EAVES_H - 0.3, 0.05, WALL_SEAM)

    for (let f = 0; f < FLOOR_COUNT; f++) {
      const skipDoor = f === 0 && doorHoleCenter !== undefined && Math.abs(bayCenter - doorHoleCenter) < 4.1
      if (skipDoor) continue

      const yWin = f * FLOOR_H + 1.76
      const isLit = night && (b * 5 + f * 3) % 4 === 0
      const glassColor = isLit ? GLASS_NIGHT : GLASS_DAY

      // Wide double/triple window + narrow casement window matching 15/16/17 dorm facade rhythm
      alongBay(-0.88, yWin, 1.62, 1.72, 0.12, FRAME_DARK)
      alongBay(-0.88, yWin, 1.48, 1.56, 0.15, glassColor)
      alongBay(-0.88, yWin, 0.06, 1.6, 0.17, FRAME_DARK)
      alongBay(-0.88, yWin + 0.43, 1.5, 0.055, 0.17, FRAME_DARK)

      // Narrow vertical window next to louver column
      alongBay(0.45, yWin, 0.6, 1.72, 0.12, FRAME_DARK)
      alongBay(0.45, yWin, 0.46, 1.56, 0.15, glassColor)
      if ((f * 7 + b * 3) % 5 < 2) {
        const u = bayCenter + 0.49,
          v = normalSign * (wallOffset + 0.25)
        for (const [depth, width, height, color] of [
          [0.075, 0.55, 1.52, FRAME_DARK],
          [0.085, 0.47, 1.41, glassColor],
        ] as const) {
          const horizontal = normalAxis === 'z'
          kit.boxes.push([
            cx + (horizontal ? u : v),
            baseY + yWin,
            cz + (horizontal ? v : u),
            horizontal ? width : depth,
            height,
            horizontal ? depth : width,
            color,
            normalSign * 0.72,
          ])
        }
      }
    }
  }
}

function addEntrancePortico(kit: Kit, spec: DormTowerSpec) {
  const { x, z, w, d, baseY, doorSide, doorOffsetAlongWall, hasRamp, rampDir } = spec
  const porticoW = 7.4
  const porticoH = 3.8
  const porticoD = 2.05

  const place = (
    along: number,
    out: number,
    y: number,
    sw: number,
    sh: number,
    sd: number,
    color: string,
    yaw = 0,
  ) => {
    if (doorSide === 'north') {
      kit.boxes.push([x + along, baseY + y, z - d / 2 - out, sw, sh, sd, color, yaw])
    } else if (doorSide === 'south') {
      kit.boxes.push([x + along, baseY + y, z + d / 2 + out, sw, sh, sd, color, yaw])
    } else {
      kit.boxes.push([x + w / 2 + out, baseY + y, z + along, sd, sh, sw, color, yaw])
    }
  }

  // Portico landing + frame pillars + grey cantilevered cornice fascia
  place(doorOffsetAlongWall, porticoD * 0.55, 0.11, porticoW + 0.6, 0.22, porticoD + 1.2, STONE_LIGHT)
  place(
    doorOffsetAlongWall - porticoW / 2 + 0.45,
    porticoD * 0.48,
    porticoH * 0.48,
    0.9,
    porticoH - 0.35,
    porticoD,
    WALL_BEIGE,
  )
  place(
    doorOffsetAlongWall + porticoW / 2 - 0.45,
    porticoD * 0.48,
    porticoH * 0.48,
    0.9,
    porticoH - 0.35,
    porticoD,
    WALL_BEIGE,
  )
  place(
    doorOffsetAlongWall,
    porticoD * 0.52,
    porticoH - 0.32,
    porticoW + 0.45,
    0.82,
    porticoD + 0.3,
    WALL_BEIGE,
  )
  place(
    doorOffsetAlongWall,
    porticoD * 0.56,
    porticoH + 0.15,
    porticoW + 0.8,
    0.35,
    porticoD + 0.55,
    '#666b72',
  )

  // Dark glass lobby doorway + transom + center double doors
  place(doorOffsetAlongWall, 0.14, 1.5, 4.9, 2.8, 0.2, FRAME_DARK)
  place(doorOffsetAlongWall, 0.2, 1.46, 4.5, 2.55, 0.08, '#385469')
  place(doorOffsetAlongWall, 0.24, 1.2, 0.1, 2.1, 0.1, '#a9b1b8')
  place(doorOffsetAlongWall, 0.24, 2.3, 4.6, 0.08, 0.1, '#a9b1b8')

  // Blue notice plaque beside the lobby
  place(doorOffsetAlongWall + (doorSide === 'south' ? 4.3 : -4.3), 0.12, 1.7, 0.85, 0.58, 0.06, '#23599c')

  // Accessibility wheelchair ramp with stainless handrails (matching photos 15 & 17)
  if (hasRamp) {
    const rampLen = 4.8
    const rampCenter = doorOffsetAlongWall + rampDir * (porticoW / 2 + rampLen * 0.5)
    place(rampCenter, 0.82, 0.13, rampLen, 0.2, 1.55, STONE_LIGHT)
    for (const rSide of [-0.72, 0.72]) {
      place(rampCenter, 0.82 + rSide, 0.92, rampLen, 0.055, 0.055, '#c8cfd6')
      place(rampCenter, 0.82 + rSide, 0.58, rampLen, 0.045, 0.045, '#c8cfd6')
      for (const p of [-2.2, -0.75, 0.75, 2.2]) {
        place(rampCenter + p, 0.82 + rSide, 0.55, 0.05, 0.84, 0.05, '#c8cfd6')
      }
    }
  }
}

// Photos 10 & 12. These elevations have recessed glazing, vent stacks
// between the bays and flush service doors instead of lobby porticoes.
function addRearElevation(k: Kit, spec: DormTowerSpec, night: boolean) {
  const { x, z, w, d, baseY } = spec,
    north = z - d / 2
  const n = spec.id === '16' ? 2 : 8,
    bay = w / n,
    dark = '#232932'
  const panel = (
    u: number,
    y: number,
    width: number,
    h: number,
    offset: number,
    depth: number,
    color: string,
  ) => {
    k.boxes.push([u, baseY + y, north - offset, width, h, depth, color])
  }
  for (let i = 0; i < n; i++) {
    const center = x - w / 2 + (i + 0.5) * bay,
      door = spec.id === '16' ? i === 0 : i % 3 === 0
    for (const side of [-1, 1]) {
      panel(center + side * (bay / 2 - 0.28), 7.96, 0.54, 15.88, 0.106, 0.36, '#d6c09c')
      panel(center + side * 1.41, 7.96, 0.34, 15.88, 0.072, 0.27, '#dfcaa9')
    }
    for (let f = 0; f < 6; f++) {
      const at = f * FLOOR_H,
        inset = f === 5 ? -0.16 : 0
      panel(center, at + 3.03, bay, 0.024, inset + 0.289, 0.018, '#8d7b61')
      const glass = night && (i + f) % 4 === 1 ? '#fdd896' : f < 2 ? '#263336' : '#364c60'
      for (const dx of [-2.03, 0, 2.04]) {
        const isDoor = !dx && door && !f
        const h = isDoor ? 2.62 : 1.61,
          b = isDoor ? 0.12 : at + 0.97
        const width = dx ? 0.93 : 2.13
        panel(center + dx, b + h / 2, width, h, inset + 0.112, 0.185, dark)
        panel(center + dx, b + h / 2, width - 0.1, h - 0.12, inset + 0.211, 0.024, glass)
        panel(center + dx, b + h - 0.42, width, 0.046, inset + 0.234, 0.023, dark)
        if (!dx)
          for (const side of [-1, 1])
            panel(center + side * 0.43, b + h / 2, 0.047, h, inset + 0.24, 0.036, dark)
        if (dx < 0 && (f + i) % 3 === 1) {
          k.boxes.push([
            center + dx + 0.065,
            baseY + b + 0.56,
            north - inset - 0.436,
            0.89,
            1.07,
            0.058,
            dark,
            0.5,
          ])
          k.glass.push([
            center + dx + 0.038,
            baseY + b + 0.56,
            north - inset - 0.472,
            0.81,
            0.97,
            0.038,
            glass,
            0.5,
          ])
        }
      }
      const vent = center + bay / 2 - 0.88
      panel(vent, at + 1.75, 0.74, 2.45, inset + 0.145, 0.24, dark)
      for (let j = 0; j < 18; j++)
        panel(vent, at + 0.59 + j * 0.132, 0.7, 0.048, inset + 0.282, 0.055, '#53504a')
    }
  }
  panel(x + w / 2 - 0.55, 7.96, 1.12, 15.9, 0.34, 0.18, '#58595c')
  panel(x, 3.49, w + 0.42, 0.31, 0.39, 0.17, '#555962')
}
// End elevations visible from the lawn and the lower drive (03, 11–13, 16).
function stairBay(k: Kit, spec: DormTowerSpec, side: number, night: boolean) {
  const { x, z, w, d, baseY } = spec
  const alongX = spec.id === '16'
  const span = alongX ? w : d
  const panel = (
    u: number,
    h: number,
    width: number,
    height: number,
    out: number,
    depth: number,
    color: string,
  ) => {
    const v = side * ((alongX ? d : w) / 2 + out)
    k.boxes.push([
      x + (alongX ? u : v),
      baseY + h,
      z + (alongX ? v : u),
      alongX ? width : depth,
      height,
      alongX ? depth : width,
      color,
    ])
  }
  const bay = 5.1
  panel(0, 9.38, bay, 18.76, 0.39, 1.12, '#878481')
  for (let i = 1; i < 18; i++) {
    const h = i * 1.04
    panel(0, h, span, 0.017, h > 15.9 ? -0.15 : 0.01, 0.02, '#968870')
    panel(0, h, bay, 0.017, 0.957, 0.016, '#615e5b')
  }
  for (let i = 1; i < span; i++) {
    const u = i - span / 2
    panel(u, 7.95, 0.016, 15.9, Math.abs(u) < 2.55 ? 0.956 : 0.008, 0.02, '#8a7c6c')
  }
  for (const h of [3.47, 15.74, 18.83]) {
    panel(0, h, span + 0.52, 0.24, 0.18, 0.48, '#55565a')
    panel(0, h + 0.09, bay + 0.55, 0.28, 0.72, 1.08, '#686968')
    panel(0, h + 0.24, bay + 0.68, 0.065, 0.75, 1.15, '#bbb9ae')
  }
  for (let floor = 0; floor < 6; floor++)
    for (const u of [-1.17, -0.39, 0.39, 1.17]) {
      const y = floor * FLOOR_H + 1.72
      panel(u, y, 0.42, 2.46, 0.977, 0.067, '#202930')
      panel(u, y, 0.335, 2.34, 1.018, 0.021, night && floor % 3 === 1 ? '#e7ca93' : '#41576a')
      panel(u, y + 0.25, 0.39, 0.055, 1.04, 0.03, '#202930')
    }
}

function addDormTower(kit: Kit, spec: DormTowerSpec, night: boolean) {
  const { x, z, w, d, baseY, doorSide, doorOffsetAlongWall } = spec

  // Ground granite plinth + 1F..5F beige core + 6F dark-grey recessed attic band + deep eaves
  kit.boxes.push([x, baseY + 0.24, z, w + 0.35, 0.48, d + 0.35, STONE_DARK])
  kit.walls.push([x, baseY + 7.95, z, w, 15.9, d, WALL_BEIGE])
  kit.boxes.push([x, baseY + 3.52, z, w + 0.65, 0.34, d + 0.65, CORNICE_GREY])
  kit.boxes.push([x, baseY + 17.3, z, w - 0.32, 2.95, d - 0.32, TOP_BAND_GREY])
  kit.boxes.push([x, baseY + EAVES_H + 0.15, z, w + 2.0, 0.46, d + 2.0, '#6a6f77'])

  if (spec.id === '16') stairBay(kit, spec, -1, night)
  else if (spec.id === '17') addRearElevation(kit, spec, night)
  else
    addWallFenestration(
      kit,
      x,
      baseY,
      z,
      w,
      'z',
      -1,
      d / 2,
      night,
      doorSide === 'north' ? doorOffsetAlongWall : undefined,
    )
  if (spec.id === '16') stairBay(kit, spec, 1, night)
  else
    addWallFenestration(
      kit,
      x,
      baseY,
      z,
      w,
      'z',
      1,
      d / 2,
      night,
      doorSide === 'south' ? doorOffsetAlongWall : undefined,
    )
  if (spec.id !== '16') stairBay(kit, spec, -1, night)
  else addWallFenestration(kit, x, baseY, z, d, 'x', -1, w / 2, night, undefined)
  addWallFenestration(
    kit,
    x,
    baseY,
    z,
    d,
    'x',
    1,
    w / 2,
    night,
    doorSide === 'east' ? doorOffsetAlongWall : undefined,
  )

  addEntrancePortico(kit, spec)
}

function addCourtyardOfficeWing(kit: Kit) {
  const [cx, cz, w, d] = office
  const y = UPPER_TERRACE_Y

  // 3-step wide granite entrance plinth facing west into courtyard (x = 183.6..186.0)
  kit.slab([184.9, cz, 2.5, d + 0.4], STONE_LIGHT, y + 0.42, 0.16)
  kit.slab([184.3, cz, 2.0, d + 0.4], STONE_LIGHT, y + 0.28, 0.14)
  kit.slab([183.7, cz, 1.6, d + 0.4], STONE_LIGHT, y + 0.14, 0.14)

  // Cream stone body + heavy grey projecting flat roof fascia (4.85 m high matching 005111220)
  kit.walls.push([cx, y + 2.45, cz, w - 0.35, 4.5, d, WALL_BEIGE])
  kit.boxes.push([cx - 0.25, y + 4.82, cz, w + 1.15, 0.56, d + 0.9, '#696e75'])

  // Seven glazed bays, divided by eight stone piers.
  const baySpan = (d - 0.82) / 7
  for (let i = 0; i <= 7; i++) {
    const pz = cz - 3.5 * baySpan + i * baySpan
    kit.boxes.push([186.1, y + 2.5, pz, 0.72, 4.45, 0.72, WALL_BEIGE])
    kit.boxes.push([185.75, y + 3.9, pz, 0.1, 0.04, 0.74, WALL_SEAM])
  }

  for (let b = 0; b < 7; b++) {
    const zPos = cz - 3 * baySpan + b * baySpan
    kit.boxes.push([186.106, y + 2.4, zPos, 0.16, 3.7, baySpan - 0.65, FRAME_DARK])
    kit.glass.push([186.009, y + 2.4, zPos, 0.048, 3.48, baySpan - 0.785, '#395569'])
    for (const dm of [-0.709, 0, 0.709]) {
      kit.boxes.push([185.957, y + 2.4, zPos + dm, 0.08, 3.55, 0.055, FRAME_DARK])
    }
    kit.boxes.push([185.955, y + 3.02, zPos, 0.08, 0.065, baySpan - 0.65, FRAME_DARK])
  }

  // East glass doors exiting toward Box Plaza container promenade
  for (const bz of [-5.6, 0, 5.6]) {
    kit.boxes.push([198.9, y + 2.4, cz + bz, 0.12, 3.7, 2.6, FRAME_DARK])
    kit.boxes.push([198.95, y + 2.4, cz + bz, 0.06, 3.48, 2.4, '#395569'])
  }

  // 3 wide cantilevered steel-and-glass canopies over bays 1, 3, 5 (matched to 005111220)
  for (const bIdx of [-2, 0, 2]) {
    const czDoor = cz + bIdx * baySpan
    kit.slab([184.7, czDoor, 2.4, 3.1], '#8ca5b4', y + 3.75, 0.06)
    for (const dz of [-1.52, -0.5, 0.5, 1.52]) {
      kit.boxes.push([184.7, y + 3.7, czDoor + dz, 2.45, 0.08, 0.07, '#545b63'])
    }
    kit.boxes.push([183.52, y + 3.72, czDoor, 0.08, 0.09, 3.15, '#545b63'])
  }

  // Only the four planting beds between the three office doors carry foliage.
  for (const i of [-3, -1, 1, 3]) {
    const z = cz + i * baySpan
    kit.slab([184.3, z, 1.12, 2.04], '#96978e', y + 0.51, 0.25)
    for (const d of [-0.62, 0, 0.62])
      kit.foliage.push([184.3, y + 0.728, z + d, 0.53, 0.336, 0.473, '#729040'])
  }

  // The lane photo (81b82b9d) shows a flush cream panel wall opposite the
  // dorm louvers. Keep the opening to the courtyard clear below the eave.
  for (let i = 0; i <= 10; i++)
    kit.boxes.push([cx + (i - 5) * 1.25, 2.38, officeNorth - 0.009, 0.019, 4.28, 0.02, WALL_SEAM])
  for (let i = 1; i <= 4; i++)
    kit.boxes.push([cx, 0.17 + i * 0.91, officeNorth - 0.01, w - 0.35, 0.019, 0.024, WALL_SEAM])
  kit.slab([cx, officeNorth - 0.018, w - 0.28, 0.114], '#827f78', 0.29, 0.171)
  for (let i = 0; i < 6; i++) {
    const z = laneZ + ((i - 2.5) * laneWidth) / 6
    kit.slab([193.49, z - laneWidth / 12, 14.04, 0.012], '#9d9c97', 0.123, 0.013)
    for (let j = 0; j < 11; j++)
      kit.slab([186.81 + j * 1.24 + (i % 2) * 0.62, z, 0.012, laneWidth / 6], '#a3a29d', 0.124, 0.013)
  }
  kit.pave([193.49, laneZ, 14.06, laneWidth], '#c9c7c0', 0.12, 0.19)
  kit.pave([199.72, cz, 1.57, d], '#c9c7c0', 0.12, 0.19)
}

export function dormEnvelope(night: boolean) {
  const k = new Kit()
  for (const spec of DORM_TOWERS) addDormTower(k, spec, night)
  addCourtyardOfficeWing(k)

  return k
}
// 16 栋东侧入口的实拍细节：绿色集装箱、成排电动车（对照 双至大道_至精楼北段/02_shuangzhi_zhijing_north_signpost_bldg16.jpg）
const entryLot = new Parking()
for (let i = 0; i < 6; i++) {
  entryLot.scooter(112.25, LOWER_PLAZA_Y + 0.13, -140.7 - i * 0.92, Math.PI / 2, i + 3)
}
const entryKit = new Kit()
{
  const base = LOWER_PLAZA_Y + 0.12
  const cx = 114.25,
    cz = -146.2
  entryKit.boxes.push([cx, base + 1.28, cz, 2.5, 2.56, 5.4, '#3d6b5c'])
  for (let i = -6; i <= 6; i++)
    entryKit.boxes.push([cx + 1.28, base + 1.28, cz + i * 0.4, 0.06, 2.42, 0.14, '#2f584b'])
  entryKit.boxes.push([cx, base + 2.59, cz, 2.58, 0.08, 5.48, '#dde5e0'])
  entryKit.boxes.push([cx, base + 0.05, cz, 2.56, 0.1, 5.46, '#31574c'])
  entryKit.boxes.push([cx - 1.27, base + 1.28, cz, 0.06, 2.42, 5.3, '#2f584b'])
}

export function Dorm151617Compound({ night }: { night: boolean }) {
  const staticKit = useMemo(() => dormEnvelope(night), [night])

  return (
    <group>
      <SiteKit kit={staticKit} />
      <SiteKit kit={entryKit} />
      <StreetParking layout={entryLot} />

      <CourtyardGarden night={night} />
      <mesh position={[164.45, UPPER_TERRACE_Y + 0.01, courtCenter]} receiveShadow>
        <boxGeometry args={[44.1, 0.22, courtDepth]} />
        <CampusSurface id="precast_stone_paving" color="#d5d2ca" repeat={[12, 6]} />
      </mesh>

      {/* Central textured courtyard lawn */}
      <mesh position={[lawn[0], UPPER_TERRACE_Y + 0.135, lawn[1]]} receiveShadow>
        <boxGeometry args={[lawn[2], 0.06, lawn[3]]} />
        <CampusSurface id="grass_ground" color="#84a35b" repeat={[7, 2.5]} />
      </mesh>

      {/* 统一学校风格曲坡蓝瓦屋顶 + 檐口细部（替代原直线四坡顶） */}
      {DORM_TOWERS.map((s) => (
        <PitchedRoof
          key={s.id}
          x={s.x}
          z={s.z}
          w={s.w + 1.8}
          d={s.d + 1.8}
          y={s.baseY + EAVES_H + 0.33}
          rise={2.65}
          color="#35557a"
          curve={1.24}
          upturn={0.2}
        />
      ))}

      {/* Raised building numbers above each portico (15 / 17 / 16) */}
      <CampusSign
        position={[175.5, UPPER_TERRACE_Y + 3.58, dorm15[1] - dorm15[3] / 2 - 2.49]}
        rotation={[0, Math.PI, 0]}
        fontSize={0.62}
        color="#d9b462"
      >
        15
      </CampusSign>
      <CampusSign
        position={[177, UPPER_TERRACE_Y + 3.58, dorm17[1] + dorm17[3] / 2 + 2.49]}
        rotation={[0, 0, 0]}
        fontSize={0.62}
        color="#d9b462"
      >
        17
      </CampusSign>
      <CampusSign
        position={[dorm16[0] + dorm16[2] / 2 + 2.49, LOWER_PLAZA_Y + 3.58, -134]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.62}
        color="#d9b462"
      >
        16
      </CampusSign>
    </group>
  )
}
