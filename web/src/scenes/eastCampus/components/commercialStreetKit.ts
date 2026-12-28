import { Kit } from '../../../engine/components/SiteKit'
import { Parking } from '../../../engine/components/StreetParking'
import { Streetscape } from '../../../engine/components/Streetscape'
import { addAcUnit } from '../../../engine/schoolKit'
import { addNorthDorm } from './NorthDormBuilder'
import {
  addCanopy,
  addShop,
  addSign,
  put,
  type BadgeItem,
  type Facade,
  type FacadeOutput,
  type ShopSpec,
  type SignItem,
} from './streetFacade'

export interface CommercialStreetData {
  kit: Kit
  parking: Parking
  detailGeometry: ReturnType<Streetscape['geometry']>
  signs: SignItem[]
  badges: BadgeItem[]
}

// West-facing plaza rows.
const NORTH_W: Facade = { axis: 'w', plane: 366.9, start: -155.9 }
const SOUTH_W: Facade = { axis: 'w', plane: 366.9, start: -123.0 }
// South-facing corner wing (双创 wall + 湾村糕点 + 德宇文印 + 水果大卖场).
const CORNER_S: Facade = { axis: 's', plane: -103.4, start: 370.5 }
// End walls.
const NORTH_N: Facade = { axis: 'n', plane: -155.9, start: 366.9 }
const RETURN_S: Facade = { axis: 's', plane: -105.0, start: 366.9 }
const CORNER_W: Facade = { axis: 'w', plane: 370.5, start: -105.0 }

const northShops: ShopSpec[] = [
  {
    name: '元昌医药',
    sub: '24H 便民药房',
    w: 6.8,
    wall: '#1f6f8e',
    frame: '#15596f',
    signBg: '#1f72c8',
    signFg: '#ffffff',
    subFg: '#e7f4ea',
    accent: '#f2d24b',
    glassDay: '#8fb7ad',
    glassNight: '#c9f0e2',
    door: 'r',
    maxFont: 0.56,
    logo: { color: '#f5faf8', ring: '#1f72c8', glyph: '+', glyphColor: '#1f72c8', glyphSize: 0.34 },
    posters: [
      { u: 2.15, y: 1.9, w: 0.56, h: 0.8, color: '#e9f4ec', accent: '#209078' },
      { u: 4.25, y: 1.9, w: 0.56, h: 0.8, color: '#e9f4ec', accent: '#209078' },
    ],
    planter: 'l',
  },
  {
    name: '袁记云饺',
    sub: '现包云饺 · 广式风味',
    w: 7.4,
    wall: '#1a6a48',
    frame: '#16543a',
    signBg: '#1c7d50',
    signFg: '#ffffff',
    subFg: '#ffe6a6',
    accent: '#f4c64c',
    glassDay: '#dcae70',
    glassNight: '#ffd390',
    door: 'r',
    board: true,
    maxFont: 0.56,
    logo: { color: '#f7f2e8', ring: '#1c7d50', glyph: '袁', glyphColor: '#b3402f' },
    posters: [
      { u: 1.85, y: 1.9, w: 0.52, h: 0.72, color: '#e7d4a6', accent: '#1e7d52' },
      { u: 4.1, y: 1.9, w: 0.52, h: 0.72, color: '#e7d4a6', accent: '#1e7d52' },
    ],
    planter: 'l',
  },
  {
    name: '联合一百 校园超市',
    sub: 'UNION 100 · 校园超市',
    w: 9.2,
    wall: '#8a2f28',
    frame: '#70241e',
    signBg: '#f4f0e3',
    signFg: '#b3251f',
    subFg: '#8f4138',
    accent: '#e05a2b',
    glassDay: '#c9dde2',
    glassNight: '#f0faf8',
    glow: 'cool',
    door: 'double',
    maxFont: 0.56,
    logo: { color: '#f7c73a', ring: '#e05a2b', glyph: '1', glyphColor: '#ffffff', glyphSize: 0.36 },
    posters: [
      { u: 1.85, y: 1.8, w: 0.5, h: 0.66, color: '#f7ede1', accent: '#c53227' },
      { u: 4.45, y: 1.8, w: 0.5, h: 0.66, color: '#f7ede1', accent: '#c53227' },
      { u: 6.85, y: 1.8, w: 0.5, h: 0.66, color: '#f7ede1', accent: '#c53227' },
    ],
    planter: 'r',
  },
]

const southShops: ShopSpec[] = [
  {
    name: '塔斯汀 · 中国汉堡',
    sub: 'TASITING · 手擀现烤中国汉堡',
    w: 6.8,
    wall: '#c2332b',
    frame: '#9c221d',
    signBg: '#de3a2e',
    signFg: '#ffffff',
    subFg: '#ffd9a1',
    accent: '#ffb03b',
    glassDay: '#d7a25f',
    glassNight: '#ffcf82',
    door: 'double',
    pilaster: '#a0211c',
    maxFont: 0.6,
    logo: { color: '#fbefe0', ring: '#c92822', glyph: 'T', glyphColor: '#c92822', glyphSize: 0.38 },
    posters: [
      { u: 1.55, y: 1.95, w: 0.58, h: 0.84, color: '#f5e3c6', accent: '#c92822' },
      { u: 4.95, y: 1.95, w: 0.58, h: 0.84, color: '#f5e3c6', accent: '#c92822' },
    ],
    board: true,
  },
  {
    name: 'LAWSON 中百罗森',
    sub: 'LAWSON STATION · 24H',
    w: 4.8,
    wall: '#eef0f2',
    frame: '#1a54aa',
    signBg: '#1a55ad',
    signFg: '#ffffff',
    subFg: '#dbe8ff',
    accent: '#7fb0ff',
    glassDay: '#c4d8e4',
    glassNight: '#e8f3fb',
    glow: 'cool',
    door: 'double',
    pilaster: '#e2e5e8',
    maxFont: 0.44,
    logo: { color: '#eef4fb', ring: '#1a55ad', glyph: '罗', glyphColor: '#1a55ad', glyphSize: 0.32 },
    poster: { u: 0.78, y: 1.85, w: 0.46, h: 0.64, color: '#e7f0fb', accent: '#1a55ad' },
  },
  {
    name: '校园网服务中心',
    sub: '中国移动 · 校园宽带 · 5G',
    w: 6.4,
    wall: '#2c3239',
    frame: '#1e2328',
    signBg: '#242b33',
    signFg: '#ffffff',
    subFg: '#aebfe0',
    accent: '#3f8cff',
    glassDay: '#93b4ca',
    glassNight: '#cfe6f5',
    glow: 'cool',
    door: 'r',
    maxFont: 0.54,
    logo: { color: '#2f8cff', ring: '#eaf2ff', glyph: '网', glyphColor: '#ffffff', glyphSize: 0.32 },
    vertical: { text: '校\n园\n网\n宽\n带', bg: '#1f6fe0', fg: '#ffffff' },
    posters: [
      { u: 2.3, y: 1.9, w: 0.52, h: 0.72, color: '#e8eef7', accent: '#2f7ae0' },
      { u: 4.9, y: 1.9, w: 0.52, h: 0.72, color: '#e8eef7', accent: '#2f7ae0' },
    ],
  },
]

// South-facing row on the corner wing: matches the reference row
// (双创 wall → 湾村糕点 → 德宇文印 → 水果大卖场 → ResidenceTerraces row eastward).
const cornerShops: [number, ShopSpec][] = [
  [
    4.25,
    {
      name: '湾村糕点',
      sub: 'PASTRY · 现烤烘焙',
      w: 4.3,
      wall: '#b6463a',
      frame: '#8a3028',
      signBg: '#4b3a36',
      signFg: '#f7efe0',
      subFg: '#ffd9c2',
      accent: '#c94a35',
      glassDay: '#dcae6f',
      glassNight: '#ffd58f',
      door: 'l',
      maxFont: 0.5,
      poster: { u: 2.35, y: 1.9, w: 0.56, h: 0.78, color: '#f6e7c8', accent: '#a83a2d' },
    },
  ],
  [
    8.6,
    {
      name: '德宇文印',
      sub: '打印 · 复印 · 登记照',
      w: 3.7,
      wall: '#383e44',
      frame: '#252a2f',
      signBg: '#2f3338',
      signFg: '#ffd23a',
      subFg: '#e8d9a8',
      accent: '#ffd23a',
      glassDay: '#3c5363',
      glassNight: '#4d7fa8',
      glow: 'coolDim',
      door: 'l',
      maxFont: 0.56,
      vertical: { text: '打\n印\n复\n印\n登\n记\n照', bg: '#1e74e2', fg: '#ffffff' },
      poster: { u: 1.95, y: 1.8, w: 0.5, h: 0.66, color: '#e9e4d2', accent: '#1e74e2' },
    },
  ],
  [
    12.35,
    {
      name: '水果大卖场',
      sub: '新鲜 · 美味 · 天天低价',
      w: 3.6,
      wall: '#2464b7',
      frame: '#1b4f97',
      signBg: '#1f61c9',
      signFg: '#ffffff',
      subFg: '#ffe27a',
      accent: '#ffd240',
      glassDay: '#cfd9dd',
      open: true,
      produce: true,
      maxFont: 0.46,
    },
  ],
]

function addBench(k: Kit, x: number, z: number, yBase: number) {
  const wood = '#b68859'
  const woodDark = '#9c6f44'
  const steel = '#2f3437'
  for (const [i, dx] of [-0.18, -0.06, 0.06, 0.18].entries())
    k.boxes.push([x + dx, yBase + 0.46, z, 0.095, 0.045, 1.92, i % 2 ? woodDark : wood])
  for (const dy of [0.27, 0.42]) k.boxes.push([x + 0.25, yBase + 0.46 + dy, z, 0.045, 0.115, 1.92, wood])
  for (const dz of [-0.78, 0.78]) {
    k.boxes.push([x, yBase + 0.415, z + dz, 0.5, 0.05, 0.07, steel])
    for (const dx of [-0.19, 0.19]) k.boxes.push([x + dx, yBase + 0.22, z + dz, 0.055, 0.43, 0.065, steel])
    k.boxes.push([x + 0.245, yBase + 0.62, z + dz, 0.05, 0.45, 0.06, steel])
    k.boxes.push([x + 0.125, yBase + 0.59, z + dz, 0.29, 0.045, 0.055, steel])
  }
}

function addTreePit(
  k: Kit,
  detail: Streetscape,
  x: number,
  z: number,
  y: number,
  size: number,
  height: number,
  seed = 0,
) {
  const h = size / 2
  for (const [dx, dz, w, d] of [
    [0, h + 0.03, size + 0.16, 0.13],
    [0, -h - 0.03, size + 0.16, 0.13],
    [h + 0.03, 0, 0.13, size + 0.16],
    [-h - 0.03, 0, 0.13, size + 0.16],
  ])
    k.boxes.push([x + dx, y + 0.06, z + dz, w, 0.115, d, '#8b8984'])
  k.boxes.push([x, y + 0.02, z, size - 0.06, 0.04, size - 0.06, '#372f28'])
  const r = h - 0.1
  const ring: [number, number, number, number][] = [
    [-r, -r, 0.42, 0.3],
    [r, -r, 0.42, 0.3],
    [-r, r, 0.42, 0.3],
    [r, r, 0.42, 0.3],
    [0, -r - 0.03, 0.5, 0.26],
    [0, r + 0.03, 0.5, 0.26],
    [-r - 0.03, 0, 0.5, 0.26],
    [r + 0.03, 0, 0.5, 0.26],
  ]
  const greens = ['#4d7437', '#5b8243', '#426634', '#557b3f']
  ring.forEach(([dx, dz, s, tall], i) => {
    k.foliage.push([x + dx, y + 0.16 + (i % 2) * 0.03, z + dz, s, tall, s, greens[(i + seed) % greens.length]])
  })
  detail.tree(x, y + 0.02, z, height)
}

function addTrashBin(k: Kit, x: number, z: number, yBase: number) {
  k.cylinders.push([x, yBase + 0.42, z, 0.42, 0.78, 0.42, '#3f4a45'])
  k.cylinders.push([x, yBase + 0.84, z, 0.47, 0.075, 0.47, '#2b3230'])
  k.boxes.push([x, yBase + 0.52, z + 0.18, 0.2, 0.07, 0.03, '#1e2421'])
}

function addRedWall(k: Kit, out: FacadeOutput, f: Facade) {
  const c = 2.1
  put(k, 'boxes', f, c, 2.28, 0.16, 4.2, 4.3, 0.28, '#a4332c')
  for (const u of [0.15, 4.05]) {
    put(k, 'boxes', f, u, 2.28, 0.23, 0.28, 4.36, 0.36, '#8d2923')
    put(k, 'boxes', f, u, 0.33, 0.27, 0.34, 0.66, 0.44, '#5a554f')
    put(k, 'metal', f, u, 4.49, 0.23, 0.32, 0.055, 0.42, '#b7c0c5')
  }
  put(k, 'boxes', f, c, 0.36, 0.25, 3.7, 0.48, 0.33, '#5b5650')
  put(k, 'boxes', f, c, 0.66, 0.29, 3.74, 0.08, 0.38, '#7d766d')
  // framed white display board
  put(k, 'boxes', f, c, 2.2, 0.4, 3.62, 2.58, 0.12, '#3e3833')
  put(k, 'boxes', f, c, 2.2, 0.47, 3.44, 2.4, 0.05, '#ece9df')
  put(k, 'boxes', f, c, 3.22, 0.5, 3.12, 0.26, 0.035, '#b1322b')
  addSign(out, f, '创新创业教育中心 · 创新创业孵化基地', c, 3.22, 0.53, 0.145, '#ffffff')
  const cols = [1.04, 2.1, 3.16]
  const heads = ['01 教育实践', '02 孵化服务', '03 成果展示']
  heads.forEach((t, i) => addSign(out, f, t, cols[i], 3.0, 0.5, 0.085, '#8e2e27'))
  const tiles = [
    ['#b98e62', '#6e93a8', '#c7a879', '#8fa478'],
    ['#a86c5b', '#7b8fa3', '#d0b487', '#9a7c5e'],
    ['#6d8a96', '#b4956f', '#889b6e', '#b27e60'],
  ]
  cols.forEach((cu, ci) => {
    for (let r = 0; r < 3; r++)
      put(k, 'boxes', f, cu, 2.7 - r * 0.38, 0.502, 0.84, 0.3, 0.02, tiles[r][ci])
    const widths = [0.82, 0.64, 0.76, 0.52]
    widths.forEach((w, i) =>
      put(k, 'boxes', f, cu - (0.82 - w) / 2, 1.6 - i * 0.135, 0.5, w, 0.042, 0.015, i === 0 ? '#b9b3a7' : '#c7c1b5'),
    )
  })
  // wall title, downlights above the board
  addSign(out, f, '创新创业孵化基地', c, 3.86, 0.35, 0.24, '#fff4e4')
  for (const u of [1.1, 2.1, 3.1]) {
    put(k, 'boxes', f, u, 3.58, 0.58, 0.36, 0.05, 0.18, '#332f2b')
    put(k, 'lit', f, u, 3.545, 0.58, 0.28, 0.03, 0.12, '#fff0c8')
  }
}

function addNorthEndWall(k: Kit, out: FacadeOutput) {
  const f = NORTH_N
  put(k, 'boxes', f, 4.3, 2.15, 0.05, 8.6, 4.25, 0.12, '#3a4045')
  for (let i = 1; i < 6; i++)
    put(k, 'boxes', f, (8.6 * i) / 6, 2.2, 0.115, 0.035, 3.9, 0.02, '#2b3035')
  put(k, 'boxes', f, 4.3, 0.33, 0.14, 8.6, 0.66, 0.28, '#55534e')
  put(k, 'boxes', f, 4.3, 0.7, 0.16, 8.6, 0.08, 0.32, '#74716a')
  put(k, 'metal', f, 4.3, 4.22, 0.12, 8.72, 0.06, 0.22, '#b9c2c8')
  // service door
  put(k, 'boxes', f, 1.4, 1.25, 0.16, 1.05, 2.25, 0.12, '#262b30')
  put(k, 'boxes', f, 1.4, 1.22, 0.23, 0.9, 2.1, 0.03, '#3d464e')
  put(k, 'metal', f, 1.78, 1.2, 0.26, 0.04, 0.34, 0.04, '#cfd5d7')
  put(k, 'boxes', f, 1.4, 2.55, 0.28, 1.2, 0.09, 0.28, '#353b40')
  // louver grille
  put(k, 'metal', f, 6.6, 2.7, 0.2, 1.25, 1.0, 0.08, '#6b747a')
  for (let i = 0; i < 5; i++)
    put(k, 'boxes', f, 6.6, 2.34 + i * 0.18, 0.245, 1.15, 0.045, 0.03, '#3c4449')
  // vertical red identity blade near the corner
  put(k, 'boxes', f, 7.75, 2.55, 0.3, 0.44, 1.9, 0.16, '#1e2429')
  put(k, 'lit', f, 7.75, 2.55, 0.385, 0.36, 1.78, 0.035, '#b2332b')
  addSign(out, f, '双\n创\n商\n业\n街', 7.75, 2.55, 0.42, 0.19, '#fff2dd', { lineHeight: 1.08 })
}

function addReturnWall(k: Kit, out: FacadeOutput, f: Facade) {
  put(k, 'boxes', f, 1.8, 2.15, 0.05, 3.6, 4.25, 0.14, '#2f353b')
  for (const u of [0.9, 1.8, 2.7])
    put(k, 'boxes', f, u, 2.2, 0.12, 0.035, 3.9, 0.02, '#22272c')
  put(k, 'boxes', f, 1.8, 0.33, 0.15, 3.6, 0.66, 0.24, '#4f4f4c')
  put(k, 'boxes', f, 1.8, 0.7, 0.17, 3.6, 0.08, 0.3, '#6f6c65')
  put(k, 'metal', f, 1.8, 4.2, 0.12, 3.68, 0.055, 0.22, '#b9c2c8')
  // slim blue China Mobile blade lightbox
  put(k, 'boxes', f, 0.62, 2.5, 0.16, 0.42, 1.5, 0.16, '#1c2126')
  put(k, 'lit', f, 0.62, 2.5, 0.25, 0.34, 1.4, 0.04, '#1f6fe0')
  put(k, 'metal', f, 0.62, 3.29, 0.16, 0.46, 0.035, 0.2, '#b8c0c4')
  addSign(out, f, '中\n国\n移\n动', 0.62, 2.5, 0.29, 0.17, '#ffffff', { lineHeight: 1.08 })
}

function addCornerWestCladding(k: Kit, f: Facade) {
  put(k, 'boxes', f, 0.8, 2.15, 0.04, 1.6, 4.25, 0.1, '#2f353b')
  put(k, 'boxes', f, 0.8, 0.33, 0.12, 1.6, 0.66, 0.24, '#4f4f4c')
  put(k, 'metal', f, 0.8, 4.22, 0.1, 1.68, 0.06, 0.2, '#b9c2c8')
  // warm vertical edge light at the corner
  put(k, 'lit', f, 1.48, 2.2, 0.11, 0.035, 2.6, 0.03, '#ffe0a4')
}

function addCornerTotem(k: Kit) {
  const x = 365.85,
    z = -104.55,
    y = 0.125
  k.boxes.push([x, y + 0.14, z, 0.94, 0.28, 0.46, '#4e4c48'])
  k.boxes.push([x, y + 1.55, z, 0.78, 2.5, 0.26, '#2d3944'])
  k.metal.push([x, y + 2.83, z, 0.86, 0.05, 0.34, '#3d4348'])
  k.lit.push([x, y + 1.68, z + 0.145, 0.64, 2.16, 0.03, '#ece7d9'])
  k.lit.push([x, y + 2.66, z + 0.17, 0.58, 0.16, 0.035, '#c2372e'])
  k.boxes.push([x, y + 2.08, z + 0.18, 0.36, 0.5, 0.02, '#b3322a'])
  k.boxes.push([x, y + 1.22, z + 0.18, 0.42, 0.1, 0.02, '#3b4b57'])
  k.boxes.push([x, y + 0.97, z + 0.18, 0.42, 0.045, 0.02, '#6c7a86'])
  k.lit.push([x, y + 0.3, z + 0.23, 0.5, 0.03, 0.03, '#ffe3ae'])
}

function addRoofDetails(k: Kit, detail: Streetscape) {
  // Parapet copings around the podium roof edges.
  k.metal.push([366.6, 4.675, -144.2, 0.16, 0.055, 24.88, '#b9c2c8'])
  k.metal.push([371.3, 4.675, -156.6, 9.48, 0.055, 0.16, '#b9c2c8'])
  k.metal.push([366.6, 4.675, -114.0, 0.16, 0.055, 19.68, '#b9c2c8'])
  k.metal.push([371.3, 4.675, -104.2, 9.48, 0.055, 0.16, '#b9c2c8'])
  k.metal.push([378.5, 4.675, -103.1, 17.58, 0.055, 0.16, '#b9c2c8'])
  k.metal.push([387.25, 4.675, -106.6, 0.16, 0.055, 7.08, '#b9c2c8'])

  // Narrow green roof strip on the exposed corner-wing ledge above the 双创 wall row.
  k.slab([380.6, -103.78, 10.6, 1.25], '#667443', 4.712, 0.06)
  k.slab([380.6, -103.78, 10.76, 1.41], '#8b8a83', 4.685, 0.04)
  for (let i = 0; i < 5; i++) {
    const px = 380.6 + ((i + 0.5) / 5 - 0.5) * 10.6
    k.foliage.push([px, 4.79 + (i % 2) * 0.03, -103.78, 0.75, 0.38 + (i % 3) * 0.04, 0.82, ['#587a42', '#648a49', '#4c6c39', '#5d8445'][i % 4]])
  }

  // Upper row of condensers on the podium ledge right at the base of the dorm walls,
  // above and behind the lower row mounted on the canopy roof (matches sc00/sc01).
  const northLedge = [-152.9, -149.9, -146.4, -143.6, -140.9, -138.4]
  northLedge.forEach((z, i) =>
    addAcUnit(k, 367.25, 4.93, z, {
      yaw: Math.PI,
      color: i % 2 ? '#d0cec5' : '#c9c7be',
    }),
  )
  const southLedge = [-120.4, -117.8, -114.9, -112.0, -109.0, -106.4]
  southLedge.forEach((z, i) =>
    addAcUnit(k, 367.25, 4.93, z, {
      yaw: Math.PI,
      color: i % 2 ? '#c9c7be' : '#d2d0c7',
    }),
  )
  for (const x of [378.8, 382.8]) addAcUnit(k, x, 4.93, -103.85, { yaw: 0, color: '#c9c7be' })

  for (const [x, z] of [
    [366.42, -155.85],
    [366.42, -132.65],
    [366.42, -122.95],
    [366.42, -105.25],
  ] as const)
    detail.stem([x, 4.62, z], [x, 0.16, z], 0.048, 0.048, '#7c858b', 8)
}

function addWhitePole(k: Kit, detail: Streetscape, x: number, z: number, y: number) {
  detail.stem([x, y, z], [x, y + 0.42, z], 0.115, 0.075, '#d2d6d5', 10)
  detail.stem([x, y + 0.4, z], [x, y + 4.55, z], 0.062, 0.04, '#ecedeb', 10)
  k.boxes.push([x, y + 4.6, z, 0.54, 0.07, 0.2, '#3b4145'])
  k.lit.push([x, y + 4.555, z, 0.4, 0.03, 0.14, '#fff0c8'])
}

function addKiosk(k: Kit, out: FacadeOutput, night: boolean) {
  const x = 359.95,
    z = -155.95,
    y = 0.125
  const box = (dx: number, dy: number, dz: number, w: number, h: number, d: number, c: string) =>
    k.boxes.push([x + dx, y + dy, z + dz, w, h, d, c])
  box(0, 0.23, 0, 2.4, 0.46, 2.0, '#58554f')
  box(0, 1.3, 0, 2.3, 2.34, 1.9, '#f0c231')
  box(0, 2.47, 0, 2.46, 0.16, 2.06, '#c9961d')
  box(0, 2.41, 0, 2.62, 0.14, 2.22, '#e9e5da')
  box(0, 2.52, 0, 2.66, 0.04, 2.26, '#9aa1a4')
  for (const dx of [-1.07, 1.07]) box(dx, 1.42, 0.94, 0.11, 2.2, 0.13, '#d9a51d')
  box(0, 2.24, 0.94, 2.24, 0.12, 0.13, '#d9a51d')
  box(0, 0.86, 0.94, 2.24, 0.1, 0.13, '#d9a51d')
  k.glass.push([x, y + 1.5, z + 0.985, 1.86, 1.24, 0.05, night ? '#ffe1a0' : '#e4c184'])
  k.lit.push([x, y + 2.04, z + 1.03, 1.58, 0.05, 0.04, '#fff0c8'])
  const snacks = ['#d94b32', '#3f8a5e', '#e7b545', '#7c5aa8', '#d97b32', '#4e84b8']
  for (let i = 0; i < 6; i++)
    k.boxes.push([x - 0.68 + i * 0.27, y + 1.68 - (i % 2) * 0.2, z + 1.02, 0.2, 0.28, 0.025, snacks[i]])
  box(0, 0.82, 1.22, 2.14, 0.09, 0.56, '#e9e3d3')
  box(0, 0.77, 1.48, 2.18, 0.07, 0.06, '#b79a5e')
  box(0, 0.68, 1.2, 1.9, 0.22, 0.44, '#d5ae3a')
  box(0, 2.52, 1.08, 2.12, 0.52, 0.16, '#3a342b')
  k.lit.push([x, y + 2.52, z + 1.175, 1.96, 0.4, 0.035, '#f9d64a'])
  out.signs.push({
    text: '国联零食',
    position: [x, y + 2.56, z + 1.2],
    rotation: [0, 0, 0],
    fontSize: 0.23,
    color: '#5c2f12',
  })
  out.signs.push({
    text: 'GUOLIAN SNACKS · 零食 · 饮料',
    position: [x, y + 2.35, z + 1.2],
    rotation: [0, 0, 0],
    fontSize: 0.075,
    color: '#7a4a1c',
  })
  // side lit panel facing the plaza (west)
  k.boxes.push([x - 1.17, y + 1.6, z, 0.06, 1.25, 0.95, '#3a342b'])
  k.lit.push([x - 1.2, y + 1.6, z, 0.03, 1.08, 0.78, '#f6dc7a'])
  k.boxes.push([x - 1.215, y + 1.72, z, 0.02, 0.18, 0.56, '#b2402f'])
  out.signs.push({
    text: '零食 · 饮料',
    position: [x - 1.24, y + 2.06, z],
    rotation: [0, -Math.PI / 2, 0],
    fontSize: 0.17,
    color: '#5c2f12',
  })
  out.signs.push({
    text: '24H',
    position: [x - 1.24, y + 1.2, z],
    rotation: [0, -Math.PI / 2, 0],
    fontSize: 0.16,
    color: '#7a4a1c',
  })
  // east side service panel
  k.boxes.push([x + 1.17, y + 1.6, z, 0.06, 1.25, 0.95, '#3a342b'])
  k.lit.push([x + 1.2, y + 1.6, z, 0.03, 1.08, 0.78, '#f6dc7a'])
  k.slab([x, z + 1.28, 2.0, 0.5], '#8c8a84', y + 0.03, 0.06)
}

function addPaving(k: Kit) {
  // Bright cool light-grey granite storefront promenades on the plaza side (top y = 0.18, flush with East plazaLane sidewalk)
  k.pave([362.7, -144.875, 8.4, 24.75], '#cfd3d6', 0.18, 0.15)
  k.pave([362.7, -114.15, 8.4, 18.3], '#cfd3d6', 0.18, 0.15)
  // Corner nook and the south sidewalk in front of the 双创 wall row (reference image curved SW corner apron!)
  k.pave([368.7, -104.25, 3.6, 1.8], '#cfd3d6', 0.18, 0.15)
  k.pave([376.7, -101.7, 19.6, 3.5], '#cfd3d6', 0.18, 0.15)
  // Raised bevelled granite curb along SW corner of 校园网服务中心 (reference image center!)
  k.pave([362.7, -102.6, 8.4, 4.8], '#cfd3d6', 0.18, 0.15)
  k.boxes.push([362.7, 0.15, -100.12, 8.4, 0.09, 0.2, '#94999e'])
  k.boxes.push([362.7, 0.19, -100.12, 8.4, 0.025, 0.22, '#c2c6ca'])
  // Dark stone threshold bands and inlays.
  k.boxes.push([366.62, 0.184, -144.2, 0.4, 0.007, 23.3, '#8f9499'])
  k.boxes.push([366.62, 0.184, -114.0, 0.4, 0.007, 17.9, '#8f9499'])
  k.boxes.push([378.5, 0.184, -103.1, 15.6, 0.007, 0.42, '#8f9499'])
  k.boxes.push([378.5, 0.184, -100.35, 15.6, 0.007, 0.16, '#9da2a7'])
  for (const z of [-154.6, -149.4, -143.4, -137.6, -132.9, -122.6, -116.5, -110.8, -105.3])
    k.boxes.push([362.65, 0.184, z, 8.0, 0.006, 0.07, '#9da2a7'])
  for (const x of [378.6, 382.8, 386.2])
    k.boxes.push([x, 0.184, -101.7, 0.06, 0.006, 3.3, '#9da2a7'])
}

export function buildCommercialStreet(night: boolean): CommercialStreetData {
  const kit = new Kit()
  const parking = new Parking()
  const detail = new Streetscape(kit)
  const out: FacadeOutput = { signs: [], badges: [] }

  addNorthDorm(kit, 1, night)
  addNorthDorm(kit, 2, night)

  // Podium core volumes and roof fascias.
  kit.boxes.push([371.2, 2.24, -114.0, 8.6, 4.46, 18.0, '#eae9e4'])
  kit.slab([371.3, -114.0, 9.4, 19.6], '#5b6067', 4.65, 0.52)
  kit.boxes.push([378.5, 2.24, -106.5, 16.0, 4.46, 6.2, '#eae9e4'])
  kit.slab([378.5, -106.6, 17.5, 7.0], '#5b6067', 4.65, 0.52)
  kit.boxes.push([371.2, 2.24, -144.2, 8.6, 4.46, 23.4, '#eae9e4'])
  kit.slab([371.3, -144.2, 9.4, 24.8], '#5b6067', 4.65, 0.52)

  addPaving(kit)
  addRoofDetails(kit, detail)

  // West-facing rows.
  let u = 0
  northShops.forEach((s, i) => {
    addShop(kit, out, NORTH_W, u, s, night, i)
    u += s.w
  })
  addCanopy(kit, detail, NORTH_W, 0.18, 23.22)

  u = 0
  southShops.forEach((s, i) => {
    addShop(kit, out, SOUTH_W, u, s, night, i + 10)
    u += s.w
  })
  addCanopy(kit, detail, SOUTH_W, 0.18, 17.82)

  // South-facing corner wing: 双创 red wall, 湾村糕点, 德宇文印, 水果大卖场.
  addRedWall(kit, out, CORNER_S)
  cornerShops.forEach(([u0, s], i) => addShop(kit, out, CORNER_S, u0, s, night, i + 20))
  addCanopy(kit, detail, CORNER_S, 4.22, 15.9)

  // End walls between rows.
  addNorthEndWall(kit, out)
  addReturnWall(kit, out, RETURN_S)
  addCornerWestCladding(kit, CORNER_W)

  // South sidewalk: street trees, hydrants and the white lamp pole in front of the 双创 wall.
  addTreePit(kit, detail, 375.55, -100.85, 0.144, 1.55, 7.0, 1)
  addTreePit(kit, detail, 381.0, -100.85, 0.144, 1.55, 6.8, 2)
  for (const hx of [371.0, 371.85, 372.7]) detail.hydrant(hx, 0.144, -101.7)
  addWhitePole(kit, detail, 373.55, -101.7, 0.144)

  // Tall curved-arm white streetlight right at the SW corner curb of 校园网服务中心 (reference image center!)
  detail.stem([366.4, 0.18, -100.6], [366.4, 6.2, -100.6], 0.085, 0.052, '#e6e8ea')
  for (let j = 0; j < 7; j++) {
    const t0 = (j / 7) * (Math.PI * 0.45)
    const t1 = ((j + 1) / 7) * (Math.PI * 0.45)
    detail.stem(
      [366.4 + 1.35 * (1 - Math.cos(t0)), 6.15 + 1.25 * Math.sin(t0), -100.6],
      [366.4 + 1.35 * (1 - Math.cos(t1)), 6.15 + 1.25 * Math.sin(t1), -100.6],
      0.048,
      0.044,
      '#e6e8ea',
    )
  }
  kit.boxes.push([367.7, 7.42, -100.6, 0.65, 0.1, 0.24, '#50565c'])
  if (night) kit.lit.push([367.7, 7.35, -100.6, 0.52, 0.04, 0.18, '#fff7df'])

  // Plaza-side furniture and parked scooters.
  addBench(kit, 364.55, -144.2, 0.18)
  addBench(kit, 364.55, -140.4, 0.18)
  addTrashBin(kit, 364.45, -149.5, 0.18)
  addTrashBin(kit, 364.5, -104.9, 0.18)

  const scooterRows: [number, number, number, number][] = [
    [364.25, -152.6, Math.PI / 2, 1],
    [364.25, -151.75, Math.PI / 2, 2],
    [364.25, -147.6, Math.PI / 2, 5],
    [364.25, -146.75, Math.PI / 2, 6],
    [364.25, -134.7, -Math.PI / 2, 9],
    [364.25, -133.85, -Math.PI / 2, 10],
    [364.25, -121.65, Math.PI / 2, 13],
    [364.25, -120.8, Math.PI / 2, 14],
    [364.25, -112.35, -Math.PI / 2, 17],
    [364.25, -109.95, -Math.PI / 2, 18],
    [364.25, -109.1, -Math.PI / 2, 19],
    [364.25, -108.25, -Math.PI / 2, 22],
    [364.25, -106.85, -Math.PI / 2, 23],
  ]
  scooterRows.forEach(([x, z, heading, id]) => parking.scooter(x, 0.18, z, heading, id))
  parking.deliveryTrike(363.25, 0.18, -136.35, true, '#3b3e41')

  addKiosk(kit, out, night)
  addCornerTotem(kit)

  return { kit, parking, detailGeometry: detail.geometry(), signs: out.signs, badges: out.badges }
}
