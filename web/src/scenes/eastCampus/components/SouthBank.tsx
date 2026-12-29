import { curveStrip, surface } from '../../../service/landscapeGeometry'
import { clipPolygons2D as clip, multiPolygonToGroundShapes } from '../../../service/planarGeometry'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { GradePath, gradePath } from '../../../engine/components/GradePath'
import { DoubleSide, PlaneGeometry, LatheGeometry, Vector2, ExtrudeGeometry, BufferGeometry, Float32BufferAttribute } from 'three'
import { Detail, DetailMesh, steel, tile } from '../../../engine/components/CampusDetail'
import { bridgeHeight, shore, shoreGrade } from '../../../config/axisLevels'
import { westTrail } from '../../../config/lakePlan'
import { southBasin, terraceLevels, terraceSeats, southWalls } from '../../../config/southTerrace'
import type { XYZ } from '../../../config/planScale'
import type { Point } from '../../../config/sitePlan'

const l = new Detail(),
  p = l.poles,
  k = l.pieces
export const southBankCollisionKit=k
const bronze = '#594534',
  dark = '#352f2a',
  light = '#806048'
// The two seated figures share one bicycle. Measurements below are local to the rear hub.
function bicycle(x: number, z: number) {
  const point = ([a, b, c]: XYZ): XYZ => [x - a, b + 0.386 + shoreGrade(x, z), z - c]
  const rod = (a: XYZ, b: XYZ, r: number, t = r, col = bronze) => p.stem(point(a), point(b), r, t, col, 9)
  const oval = (a: XYZ, w: number, h: number, d: number, c = bronze) =>
    l.round.push([...point(a), w, h, d, c])
  for (const u of [0, 1.18]) {
    const rim = (i: number): XYZ => [
      u + 0.305 * Math.sin((i * Math.PI) / 16),
      0.358 * Math.cos((i * Math.PI) / 16),
      0,
    ]
    for (let i = 0; i < 32; i++) {
      rod(rim(i), rim(i + 1), 0.027, 0.027, dark)
      if (!(i % 2)) rod(rim(i), [u, 0, 0], 0.005)
    }
    rod([u, 0, -0.08], [u, 0, 0.08], 0.051)
  }
  const crank: XYZ = [0.52, 0.02, 0],
    seat: XYZ = [0.39, 0.54, 0],
    fork: XYZ = [1.03, 0.47, 0],
    bar: XYZ = [0.99, 0.761, 0]
  for (const [a, b] of [
    [[0, 0, 0], seat],
    [seat, crank],
    [crank, [0, 0, 0]],
    [seat, fork],
    [crank, fork],
    [[1.18, 0, 0], bar],
    [
      [0, 0, 0],
      [-0.07, 0.45, 0],
    ],
    [
      [-0.18, 0.45, 0],
      [0.33, 0.45, 0],
    ],
  ] as [XYZ, XYZ][])
    rod(a, b, 0.024)
  rod([0.99, 0.76, -0.28], [0.99, 0.76, 0.28], 0.023)
  oval(seat, 0.147, 0.046, 0.097, dark)
  for (const s of [-1, 1]) {
    const pedal: XYZ = [0.52 + s * 0.084, 0.02 + s * 0.177, 0.13 * s],
      knee: XYZ = [0.76, 0.43 + s * 0.138, 0.119 * s]
    rod(crank, pedal, 0.017)
    rod([0.4, 0.69, 0.074 * s], knee, 0.111, 0.078, dark)
    rod(knee, pedal, 0.082, 0.047, dark)
    oval(pedal, 0.124, 0.052, 0.06)
    const a = 0.11 * s
    rod([a, 0.55, 0.03], [a - 0.04, 0.42, 0.32], 0.088, 0.07)
    rod([a - 0.04, 0.42, 0.32], [a - 0.119, 0.015, 0.39], 0.074, 0.04)
    oval([a - 0.115, 0, 0.439], 0.053, 0.046, 0.1)
  }
  function head(a: number, b: number, c: number, hair: boolean) {
    oval([a, b, c], 0.109, 0.15, 0.109, light)
    oval([a, b + 0.083, c - 0.019], 0.12, 0.087, 0.117, dark)
    if (hair) oval([a - 0.09, b - 0.018, c - 0.066], 0.092, 0.178, 0.086, dark)
    oval([a + 0.035, b - 0.016, c + 0.097], 0.019, 0.03, 0.027, light)
    rod([a, b - 0.209, c], [a, b - 0.101, c], 0.062)
  }
  rod([0.39, 0.59, 0], [0.59, 1.08, 0], 0.139, 0.196)
  oval([0.581, 1.064, 0], 0.158, 0.123, 0.206)
  head(0.654, 1.316, 0.016, false)
  rod([0, 0.51, 0], [0, 1.04, 0.01], 0.128, 0.147)
  oval([0, 1.036, 0], 0.192, 0.113, 0.117)
  head(0.008, 1.271, 0.022, true)
  function arm(a: XYZ, b: XYZ, c: XYZ) {
    rod(a, b, 0.076, 0.054)
    rod(b, c, 0.055, 0.033, light)
    oval(c, 0.042, 0.061, 0.049)
  }
  arm([0.586, 1.086, 0.145], [0.742, 0.831, 0.226], [0.99, 0.76, 0.24])
  arm([0.586, 1.086, -0.14], [0.924, 1.316, -0.24], [1.18, 1.615, -0.26])
  arm([-0.14, 1.04, 0], [-0.456, 1.23, 0.04], [-0.722, 1.424, 0.124])
  arm([0.124, 1.065, 0.04], [0.288, 1.17, 0.08], [0.467, 1.115, 0.117])
}
bicycle(294.94, 52.8)
const tents = [
  [294, 67],
  [299, 78],
]
const tarp = new PlaneGeometry(1, 1, 22, 22)
const pos = tarp.attributes.position
for (let i = 0; i < pos.count; i++) {
  const u = pos.getX(i) * 2,
    v = pos.getY(i) * 2
  pos.setXYZ(
    i,
    u * (2.48 + 0.84 * v * v),
    2.19 + 1.18 * u * v - 0.38 * (u * u + v * v),
    v * (2.14 + 0.81 * u * u),
  )
}
tarp.computeVertexNormals()
for (const [x, z] of tents) {
  const ground = shoreGrade(x, z) + 0.27
  for (const s of [-1, 1]) {
    p.stem(
      [x + s * 3.32, shoreGrade(x + s * 3.32, z + s * 2.95), z + s * 2.95],
      [x + s * 3.32, ground + 2.61, z + s * 2.95],
      0.026,
      0.022,
      steel,
    )
    for (const a of [-1, 1])
      p.stem(
        [x + s * 3.32, ground + 1.43 + 1.18 * s * a, z + a * 2.95],
        [x + s * 4.1, shoreGrade(x + s * 4.1, z + a * 3.8), z + a * 3.8],
        0.012,
        0.011,
        steel,
      )
    const h = shoreGrade(x + s * 0.75, z)
    const chair = l.facade(x + s * 0.75, z, Math.PI + s * 0.23)
    k.solid([x + s * 0.75, z, 0.82, 0.88, Math.PI + s * 0.23], h, 1.1)
    for (let i = -3; i <= 3; i++) {
      chair.box(i * 0.094, h + 0.367, 0, 0.084, 0.056, 0.61, '#873c30')
      chair.box(i * 0.094, h + 0.703, -0.37, 0.084, 0.73, 0.058, '#983d2b', k.boxes, 0, -0.23)
    }
    for (const a of [-1, 1]) {
      chair.box(0.34 * a, h + 0.29, 0, 0.054, 0.58, 0.076, dark)
      chair.box(0.34 * a, h + 0.58, 0, 0.12, 0.055, 0.68, dark)
      chair.box(0.34 * a, h + 0.19, -0.17, 0.055, 0.42, 0.068, dark, k.boxes, 0, 0.76)
    }
  }
}
// Rising footpath with a recessed drain along its planted edge.
const walk: Point[] = [
  [297, 44.8],
  [297, 46.6],
  [298.32, 49.6],
  [301, 54],
  [305.5, 61],
  [311, 68.4],
  [313, 71],
  [316, 73],
  [319.17, 73],
]
const courtLink = surface(
  clip(
    'difference',
    [
      [
        [294, 47.865],
        [298, 47.865],
        [299.7, 52.135],
        [294, 52.135],
      ],
    ],
    curveStrip(walk, 3.54, 0.28),
  ),
  (x, z) => shoreGrade(x, z) + 0.114 + 0.01 * Math.max(0, 295 - x),
  0.38,
)
const pavement = gradePath(walk, [
  [-1.62, 1.62, 0.114, '#d7d6d1'],
  [-1.77, -1.62, 0.114, '#787a73'],
  [1.62, 1.77, 0.114, '#787a73'],
])
const drain = gradePath(
  [
    [293.5, 45.3],
    [294.75, 50],
    [298, 57],
    [303.5, 65.3],
    [308, 71],
    [312, 75],
    [318, 76],
  ],
  [
    [-0.19, 0.19, 0.06, '#3c4245'],
    [-0.28, -0.19, 0.105, '#62605d'],
    [0.19, 0.28, 0.105, '#62605d'],
  ],
)
for (const [x, z] of [
  [293.05, 47],
  [295.55, 54],
  [300.96, 63],
  [308.5, 72.55],
])
  p.lamp(x, shoreGrade(x, z) + 0.08, z, 3.33)
for (const [x, z] of [
  [289, 55],
  [295.2, 60],
  [295.3, 74],
  [289, 78],
  [299, 72.65],
]) {
  for (let i = 0; i < 38; i++) {
    const u = Math.sin(i * 2.39),
      v = Math.cos(i * 2.39),
      r = 1.75 * (0.3 + i / 54),
      y = shoreGrade(x, z) + 1.58 + 1.57 * Math.abs(Math.sin(i * 0.8))
    p.stem(
      [x + u * 0.47, shoreGrade(x, z) - 0.16, z + v * 0.47],
      [x + u * r, y, z + v * r],
      0.026,
      0.009,
      '#747138',
    )
    k.foliage.push([x + u * r, y, z + v * r, 0.517, 0.89, 0.48, ['#72833d', '#829145', '#5c7935'][i % 3], i])
  }
}
for (let i = 0; i < 11; i++) k.tree(283 + Math.sin(i) * 1.4, 52 + i * 3.55, 2.13, true)
for (const [x, z] of [
  [313, 64],
  [309, 55],
  [303, 48],
]) {
  const h = shoreGrade(x, z)
  p.tree(x, h, z, 8, false, '#ecc646')
}
const lampG = shoreGrade(317.3, 76.52)
p.stem([317.3, lampG, 76.52], [317.3, lampG + 3.24, 76.52], 0.074, 0.051, '#e2dfd6')
k.boxes.push([317.3, lampG + 3.24, 76.52, 0.92, 0.075, 0.085, '#f6f4e9'])
for (const s of [-1, 1])
  k.boxes.push([317.3 + s * 0.37, lampG + 3.36, 76.52, 0.19, 0.19, 0.48, '#d7d5cd', s * 0.79, -0.29])
for (const x of [320.9, 323.62]) {
  const bg = shoreGrade(x, 77)
  p.stem([x, bg, 77], [x, bg + 0.83, 77], 0.18, 0.16, '#533f30')
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4,
      r = 1.25 + 0.18 * Math.sin(i)
    k.foliage.push([
      x + Math.sin(a) * r * 0.59,
      bg + 0.92 + Math.sin(i) * 0.19,
      77 + Math.cos(a) * r * 0.59,
      0.11,
      0.12,
      0.83,
      '#385430',
      a,
      -0.36 + 0.42 * Math.cos(i),
    ])
  }
}

const y = shore.level
// Circular brick-lined water basin + sweeping curved granite waterfront amphitheater promenade
// & dual-tier curved grey granite hillside retaining walls (matching reference image).
const annulus = (profile: number[][]) =>
  new LatheGeometry(
    profile.map(([r, h]) => new Vector2(southBasin.radius - (3.28 - r), h)),
    128,
  )
const brickLiner = annulus([
  [2.9, -0.18],
  [2.9, 0.29],
  [3.18, 0.29],
  [3.18, -0.18],
])
const coping = annulus([
  [2.81, 0.254],
  [2.79, 0.27],
  [2.79, 0.36],
  [2.81, 0.378],
  [3.26, 0.378],
  [3.28, 0.36],
  [3.28, 0.27],
  [3.26, 0.254],
  [2.81, 0.254],
])

// Use the same outline for paving, waterfront collision and walking height.
function buildCurvedPromenade() {
  const [deck, step1, step2] = terraceLevels.map(({ outline, height }) => {
    const slab = new ExtrudeGeometry(multiPolygonToGroundShapes([[outline]]), {
      depth: height + 0.09,
      bevelEnabled: false,
    })
    return slab.rotateX(-Math.PI / 2).translate(0, y - 0.09, 0)
  })

  // Smooth curved two-tier grey granite hillside retaining walls behind the promenade (reference image)
  const makeRetainingArc = (wall: (typeof southWalls)[number]) => {
    const segs = 40
    const v: number[] = [], uv: number[] = [], idx: number[] = []
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const z = wall.from + t * (wall.to - wall.from)
      const x = wall.x(z)
      const base = shoreGrade(x - 0.6, z) - 0.32
      const top = shoreGrade(x + 1.1, z) + 0.1
      const row = [
        [x - 0.22, base, z], [x - 0.22, top, z],
        [x + 0.24, top, z], [x + 0.24, base, z],
      ]
      for (let j = 0; j < 4; j++) {
        v.push(row[j][0], row[j][1], row[j][2])
        uv.push(t * 6, j * 0.4)
      }
      if (i > 0) {
        // These two visible low granite retaining ribbons are raw meshes;
        // match each real segment and height rather than blocking the slope.
        const prevZ=wall.from+(wall.to-wall.from)*(i-1)/segs,prevX=wall.x(prevZ)
        const prevBase=shoreGrade(prevX-.6,prevZ)-.32,prevTop=shoreGrade(prevX+1.1,prevZ)+.1
        const low=Math.min(prevBase,base),high=Math.max(prevTop,top)
        k.solid([(prevX+x)/2,(prevZ+z)/2,Math.hypot(x-prevX,z-prevZ)+.025,.46,Math.atan2(prevZ-z,x-prevX)],low,high-low)
        const a = (i - 1) * 4,
          b = i * 4
        for (let j = 0; j < 3; j++) idx.push(a + j, b + j, b + j + 1, a + j, b + j + 1, a + j + 1)
      }
    }
    // Close the exposed ends at the edges of the lawn.
    const last = segs * 4
    idx.push(0, 1, 2, 0, 2, 3, last, last + 2, last + 1, last, last + 3, last + 2)
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(v, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  const [lowerWall, upperWall] = southWalls.map(makeRetainingArc)
  return { deck, step1, step2, lowerWall, upperWall }
}
const promenade = buildCurvedPromenade()

for (const { x: bx, z: bz, yaw } of terraceSeats) {
  const { box } = l.facade(bx, bz, yaw)
  for (const s of [-1, 1]) box(s * 0.68, y + 0.456, 0, 0.089, 0.47, 0.43, steel)
  for (let i = -2; i <= 2; i++) box(0, y + 0.71, i * 0.088, 1.81, 0.059, 0.072, steel)
  for (let i = 0; i < 4; i++) box(0, y + 0.851 + i * 0.114, -0.216, 1.82, 0.085, 0.061, steel)
  for (const s of [-1, 1]) box(s * 0.65, y + 0.937, -0.246, 0.058, 0.57, 0.055, steel)
}
for (let i = 0; i < 11; i++) {
  const z = 4.57 + i * 3.03,
    x = westTrail(z) + 1.36
  k.boxes.push(
    [x, y + 0.44, z, 0.13, 0.68, 0.13, steel],
    [x, y + 0.787, z, 0.147, 0.129, 0.147, '#e9dbab'],
    [x, y + 0.891, z, 0.18, 0.084, 0.18, steel],
  )
}
for (const s of [-1, 1])
  for (let i = 0; i < 7; i++) {
    const x = 301 + 3 * i
    p.stem(
      [x, bridgeHeight(x) + 0.18, s * 3.24],
      [x, bridgeHeight(x) + 0.18, s * 3.264],
      0.086,
      0.086,
      steel,
      12,
    )
  }
l.bin(295.28, y + 0.11, 23)
for (const z of [11.5, 12.24, 12.98, 25]) p.hydrant(293.74, y + 0.13, z)
for (let i = 0; i < 6; i++) l.scooter(292.56, shoreGrade(292.56, 28 + i), 28 + i, Math.PI / 2, i)
p.stem([324, y, 35], [324, y + 3.45, 35], 0.06, 0.05, steel)
for (let i = 0; i < 3; i++)
  k.boxes.push([324, y + 3.2 - i * 0.31, 35, 1.32, 0.26, 0.067, '#2e658a', i * 0.65])
export function SouthBank() {
  return (
    <>
      <mesh geometry={courtLink} receiveShadow>
        <CampusSurface double id="precast_stone_paving" color={tile} repeat={[0.34, 0.34]} />
      </mesh>
      <mesh geometry={promenade.deck} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#d1cfc6" repeat={[0.38, 0.38]} />
      </mesh>
      <mesh geometry={promenade.step1} receiveShadow castShadow>
        <CampusSurface id="precast_stone_paving" color="#c4c3bb" repeat={[0.38, 0.38]} />
      </mesh>
      <mesh geometry={promenade.step2} receiveShadow castShadow>
        <CampusSurface id="precast_stone_paving" color="#b9b8b0" repeat={[0.38, 0.38]} />
      </mesh>
      <mesh geometry={promenade.lowerWall} receiveShadow castShadow>
        <CampusSurface id="concrete_pavement" color="#a9aca8" repeat={[0.5, 0.5]} double />
      </mesh>
      <mesh geometry={promenade.upperWall} receiveShadow castShadow>
        <CampusSurface id="concrete_pavement" color="#b2b5b0" repeat={[0.5, 0.5]} double />
      </mesh>
      <group position={[southBasin.x, y, southBasin.z]}>
        <mesh geometry={brickLiner} receiveShadow>
          <CampusSurface id="red_brick" color="#884f40" repeat={[11, 1]} double />
        </mesh>
        <mesh geometry={coping} castShadow receiveShadow>
          <CampusSurface id="concrete_pavement" color="#ded9ca" repeat={[11, 1]} double />
        </mesh>
      </group>
      <GradePath parts={pavement} />
      <GradePath parts={drain} />
      <DetailMesh layout={l} />
      {tents.map(([x, z]) => (
        <mesh key={x} geometry={tarp} position={[x, shoreGrade(x, z) + 0.27, z]} castShadow receiveShadow>
          <meshStandardMaterial color="#ddd0ac" side={DoubleSide} />
        </mesh>
      ))}
    </>
  )
}
