import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { PlaneGeometry, Color, Shape, ShapeGeometry, Float32BufferAttribute } from 'three'
import { clearance, curveStrip, strip, surface } from '../../../service/landscapeGeometry'
import { clipPolygons2D as clip } from '../../../service/planarGeometry'
import type { Polygon } from 'polygon-clipping'
import { SiteKit, Kit } from '../../../engine/components/SiteKit'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { PathLighting } from '../../../engine/components/PathLighting'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { Streetscape } from '../../../engine/components/Streetscape'
import { benchPoint, pavilionSteps, stairBankY, redMedallionCluster, steelTubeSculpture } from '../../../config/libraryToCanteen'
import { westTrail } from '../../../config/lakePlan'
import { shoreGrade } from '../../../config/axisLevels'
import { exhibitPoint, exhibitYaw, type Point } from '../../../config/sitePlan'
import { LanternColumns } from './LanternColumns'
import type { XYZ } from '../../../config/planScale'

const grove: Plant[] = []
const lot = new Parking(),
  k = lot.pieces,
  detail = new Streetscape(k),
  glow = new Kit()
const heads: XYZ[] = [],
  paths: Polygon[] = []
function walk(points: Point[], width: number) {
  paths.push(curveStrip(points, width))
}
// Authentic Library North Garden walkways matching 03_satellite_library_ruqin_lake_roundabout.jpg
// and Videos 1–3: ONE continuous open green lawn between the NE Annex, three-petal plaza, red medallions
// & M-shaped pavilion (NO fake cross-path behind the pavilion!), plus the smooth angled oval capsule loop
// around the stainless-steel ribbed bench island.
walk(
  [
    [259, -85.95],
    [258, -76],
    [256, -65],
    [256, -54.9],
  ],
  10,
)
walk(
  [
    [249, -87],
    [252, -78],
    [255, -73],
    [260, -68],
  ],
  6.4,
)
// The two long sides of the grass island flank the four rows of seats.
// Build the dark edging from the same centre lines as the light stone paths.
const trims: Polygon[] = []
function gardenWalk(points: Point[], width = 2.64, spacing = 0.22) {
  paths.push(curveStrip(points, width, spacing))
  trims.push(curveStrip(points, width + 0.28, spacing))
}
const stairZ = pavilionSteps.wall - pavilionSteps.width / 2
gardenWalk([
  [260, -68.5], [266, -68.55], [272, -68.96],
  [279, -70.24], [285.8, -71.52], [288.4, stairZ], [pavilionSteps.start, stairZ],
], pavilionSteps.width)
gardenWalk([
  [267.8, -68.65], [267.75, -72.3], [268.7, -75.95], [271, -78.25],
  [274.8, -79.56], [280, -80.55], [284.15, -81.13], [286.9, -80.16],
  [287.62, -77.75], [287.67, -74.92], [287.5, stairZ],
])
// Tangent returns at the three-way junction, including the dark edging.
gardenWalk([[283, -71], [284.72, -71.38], [286.12, -71.92],
  [287.08, -72.96], [287.56, -74.37], [287.66, -75.9]])
gardenWalk([[287.62, -75.52], [287.68, -74.12], [288.08, -72.84],
  [288.94, -72.01], [289.86, stairZ]], 2.48)
// 3) Clean curved pedestrian walk from Shuangzhi Ave crosswalk & roundabout NE apron into the oval loop
gardenWalk(
  [
    [277, -96],
    [277.6, -90.0],
    [279.8, -85.2],
    [281.5, -80.82],
  ],
  2.9,
)
gardenWalk(
  [
    [260, -84.0],
    [266.0, -82.5],
    [271.5, -80.8],
    [275.5, -79.7],
  ],
  2.8,
)
// 4) Clean straight pedestrian walk hugging the NE Annex north facade down to Ruqin Lake westTrail
gardenWalk(
  [
    [268, -48.4],
    [278, -48.4],
    [288, -48.4],
    [westTrail(-48.4), -48.4],
  ],
  2.7, 0.5,
)
walk(
  [
    [194, -69],
    [204, -77],
    [218, -80],
    [233, -84],
    [248, -88],
  ],
  3,
)
walk(
  [
    [206, -91.6],
    [210, -81],
    [215, -73],
    [222, -62],
  ],
  2.85,
)
walk(
  [
    [228, -91.6],
    [231, -83],
    [236, -74],
  ],
  2.6,
)
// Old curved NW Annex lawn path removed; the single straight shortcut path is modeled in ExhibitionWalk.tsx.
walk(
  [
    [220, -59],
    [236, -58],
    [248, -60],
  ],
  3.1,
)
walk(
  [
    [194, -54],
    [208, -57],
    [213, -60],
    [220, -65],
  ],
  2.5,
)
// Mark the lake access across the eight-unit carriageway, leaving the traffic lane clear.
for (let i = 0; i < 10; i++) k.slab([277, -103.6 + 0.8 * i, 3.1, 0.41], '#f7f3e7', 0.136, 0.03)
for (const z of [-103.86, -96.14]) k.slab([286.6, z, 15.6, 0.104], '#f6f1dd', 0.127, 0.026)
for (const x of [274.4, 279.6]) k.slab([x, x < 277 ? -98 : -102, 0.19, 3.6], '#eee9dc', 0.13, 0.028)
const edge = (u: number) =>
  Array.from({ length: 347 }, (_, i): Point => {
    const z = -91 + i * 0.25
    return [westTrail(z) + u, z]
  })
export const westWalk = strip(edge(-0.78), edge(0.78))
const allPaths = clip('difference', clip('union', paths[0], ...paths.slice(1)), westWalk)
const edging = clip('difference', clip('union', trims[0], ...trims.slice(1)), allPaths, westWalk)
const pathHeight = (x: number, z: number) =>
  shoreGrade(x, z) + 0.114 + 0.014 * Math.min(1, Math.max(0, (294 - x) / 2))

// Narrow cross-strips end at the inner kerb. Keep planting and lighting
// clear of these links, including the spaces directly in front of each bench.
const links = steelTubeSculpture.tiers.map(({ v }) =>
  curveStrip([benchPoint(-4.55, v - 0.65), benchPoint(4.55, v - 0.65)], 0.72))
const stones = clip('difference', clip('union', links[0], ...links.slice(1)), allPaths, edging)
export const gardenPaths = clip('union', allPaths, stones)
const benchPaving = surface(stones, () => 0.016)
const islandZone: Polygon = [[[264, -86], [292, -86], [292, -65], [264, -65], [264, -86]]]
const curbHeight = (x: number, z: number) => pathHeight(x, z) - 0.012
const pathCurbing = surface(clip('difference', edging, islandZone), curbHeight, 0.52)
const islandCurb = surface(clip('intersection', edging, islandZone), curbHeight, 0.52)
const paving = surface(clip('difference', allPaths, islandZone), pathHeight, 0.52)
const gardenPaving = surface(clip('intersection', allPaths, islandZone), pathHeight, 0.52)
const uv = gardenPaving.attributes.uv
const across = Math.cos(steelTubeSculpture.yaw), along = -Math.sin(steelTubeSculpture.yaw)
for (let i = 0; i < uv.count; i++) {
  const x = uv.getX(i), y = uv.getY(i)
  uv.setXY(i, x * along + y * across, y * along - x * across)
}
export const gardenObjects: Point[] = []
function plantSite(x: number, z: number, margin: number): Point {
  for (let i = 0; i < 480; i++) {
    const r = 0.29 * Math.sqrt(i),
      a = i * 2.399963
    const pos: Point = [x + Math.cos(a) * r, z + Math.sin(a) * r]
    if (
      redMedallionCluster.slabs.some(({ u, v }) => {
        const { center: [cx, cz], yaw } = redMedallionCluster
        return (
          Math.hypot(
            pos[0] - cx - u * Math.cos(yaw) - v * Math.sin(yaw),
            pos[1] - cz + u * Math.sin(yaw) - v * Math.cos(yaw),
          ) <
          margin + 0.85
        )
      }) ||
      (Math.abs(pos[0] - steelTubeSculpture.center[0]) < margin + 4.75 &&
        Math.abs(pos[1] - steelTubeSculpture.center[1]) < 3.65 + margin) ||
      pos[0] > 292.2 ||
      pos[1] < -93 ||
      clearance(pos, gardenPaths) < margin ||
      gardenObjects.some(([u, v]) => Math.hypot(u - pos[0], v - pos[1]) < 1.85)
    )
      continue
    gardenObjects.push(pos)
    return pos
  }
  throw Error('No clear planting site at ' + x + ',' + z)
}
// Stone panels in plan coordinates. Round each corner along its two adjoining edges.
const panels: { geometry: ShapeGeometry; color: string }[] = []
function panel(points: Point[], y: number, color: string, r = 0.05) {
  const shape = new Shape()
  const mid = (i: number, j: number) =>
    points[i].map((v, k) => v + (points[(i + j + points.length) % points.length][k] - v) * r)
  points.forEach(([x, z], i) => {
    const [a, b] = mid(i, -1),
      [c, d] = mid(i, 1)
    if (!i) shape.moveTo(a, -b)
    else shape.lineTo(a, -b)
    shape.quadraticCurveTo(x, -z, c, -d)
  })
  shape.closePath()
  const geometry = new ShapeGeometry(shape, 10)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, y, 0)
  panels.push({ geometry, color })
}
panel(
  [
    [242, -28],
    [270, -28],
    [270, -46],
    [275, -52],
    [270, -68],
    [257, -77],
    [239, -64],
    [238, -51],
    [243, -45],
  ],
  0.145,
  '#85827d',
)
panel(
  [
    [243, -28],
    [269, -28],
    [269, -45],
    [243, -45],
  ],
  0.149,
  '#bbb9b1',
)
panel(
  [
    [251, -44],
    [262, -44],
    [258, -37],
    [254, -36],
  ],
  0.154,
  '#434445',
  0.29,
)
const inset: Point[] = [
  [265, -51],
  [273, -59],
  [264, -69],
  [252, -59],
]
function shrink(points: Point[], scale: number): Point[] {
  const center = (axis: number) => points.reduce((v, p) => v + p[axis], 0) / points.length
  return points.map(([x, z]) => [x * scale + center(0) * (1 - scale), z * scale + center(1) * (1 - scale)])
}
panel(inset, 0.15, '#3b3d3f')
panel(shrink(inset, 0.978), 0.153, '#838584')
for (const petal of [
  [
    [263, -59],
    [265, -54],
    [270, -59],
    [268, -61],
  ],
  [
    [262, -59],
    [263, -55],
    [256, -59],
    [259, -61],
  ],
  [
    [267, -62],
    [264, -67],
    [260, -62],
  ],
] as Point[][]) {
  panel(petal, 0.156, '#36383a', 0.33)
  panel(shrink(petal, 0.915), 0.159, '#7d807f', 0.33)
}
for (let i = 0; i <= 19; i++) {
  const t = 0.41 + i * 0.119
  lot.bollard(260 + 14.52 * Math.cos(t), 0.23, -100 + 14.52 * Math.sin(t))
}
for (let i = 0; i < 18; i++) {
  const t = (i * Math.PI) / 9
  k.slab([260 + 10.3 * Math.cos(t), -100 + 10.3 * Math.sin(t), 0.104, 1.55, -t], '#f2f2ee', 0.132, 0.018)
}
const gardenBases: XYZ[] = []
const exhibitBases: XYZ[] = []
function lantern(px: number, pz: number) {
  const [x, z] = plantSite(px, pz, 0.54)
  const islandLamp = px >= 270 && pz > -83 && pz < -60
  const y = shoreGrade(x, z) + (islandLamp ? 0 : 0.06)
  if (px >= 264 && !islandLamp) {
    const trim = '#262729'
    k.slab([x, z, 0.32, 0.32], '#bfbdb6', y + 0.81, 1.06)
    k.slab([x, z, 0.43, 0.43], '#dedbd2', y + 0.88, 0.08)
    k.slab([x, z, 0.29, 0.29], '#f0cf74', y + 3.52, 2.64)
    for (const dx of [-0.145, 0.145])
      for (const dz of [-0.145, 0.145])
        k.slab([x + dx, z + dz, 0.048, 0.048], trim, y + 3.52, 2.66)
    for (const top of [0.94, 3.57]) k.slab([x, z, 0.36, 0.36], trim, y + top, 0.08)
    glow.lit.push([x, y + 2.2, z, 0.295, 2.53, 0.295, '#ffebad'])
    heads.push([x, y + 2.2, z])
    return
  }
  gardenBases.push([x, y, z])
  heads.push([x, y + 1.9, z])
}
for (const [x, z] of [
  [198, -70],
  [204, -74],
  [212, -79],
  [220, -82.8],
  [229, -85.6],
  [238, -87.5],
  [214, -71],
  [251, -72],
  [249, -78],
  [266, -86],
  [271, -67],
  [274, -85],
  [284, -83],
  [287.45, -69.42],
  [281.82, -68.46],
  [273.7, -81.87],
  [290.45, -77.8],
  [285.23, -62.68],
  [278, -53],
  [288, -53],
  [275, -91],
  [285, -88],
])
  lantern(x, z)
for (const s of [-1, 1])
  for (const u of [9.5, 40.98, 65.6]) {
    const [x, z] = exhibitPoint(u, s * 4.7)
    exhibitBases.push([x, 0, z])
    heads.push([x, 2.58, z])
  }
// The young deciduous trees have an open crown, so the pavilion remains visible through the grove.
function gardenTree(x: number, y: number, z: number, h: number, seed: number) {
  const bark = '#554333'
  const trunk = (t: number): XYZ => [x + 0.24 * t * Math.sin(seed), y + h * t, z + 0.17 * t]
  detail.stem([x, y - 0.18, z], trunk(1.16 / h), 0.155, 0.11, '#eee9db', 9)
  detail.stem(trunk(1.16 / h), trunk(1.24 / h), 0.115, 0.11, '#c8af36', 9)
  detail.stem(trunk(1.24 / h), trunk(1), 0.11, 0.009, bark, 8)
  for (let i = 0; i < 3; i++) {
    const a = seed + i * Math.PI * 2 / 3
    const u = x + Math.cos(a) * 0.96, v = z + Math.sin(a) * 0.96
    const foot = x > 290 && z < -73 ? stairBankY(u, v) : shoreGrade(u, v)
    detail.stem([u, foot - 0.15, v], trunk(2.3 / h), 0.042, 0.03, '#604a36')
  }
  for (let j = 0; j < 13; j++) {
    const a = seed + j * 2.4, t = 0.29 + j * 0.048
    const length = h * (1 - t) * (0.47 + 0.1 * Math.sin(a * 7))
    const [u, v, w] = trunk(t)
    const bud = (r: number, dy: number, turn = 0): XYZ =>
      [u + length * r * Math.cos(a + turn), v + length * dy, w + length * r * Math.sin(a + turn)]
    const fork = bud(0.47, 0.52), tip = bud(0.76, 1.07, 0.1)
    const radius = 0.052 * (1 - t)
    detail.stem(trunk(t), fork, radius, radius * 0.7, bark, 5)
    detail.stem(fork, tip, radius * 0.72, 0.012, bark, 5)
    detail.stem(tip, bud(0.85, 1.48), 0.012, 0.003, bark, 4)
    for (const side of [-1, 1]) {
      const twig = bud(0.78, 0.82 + side * 0.2, side * 0.38)
      detail.stem(fork, twig, radius * 0.49, 0.009, bark, 4)
      detail.stem(twig, bud(0.9, 1.18 + side * 0.19, side * 0.45), 0.009, 0.003, bark, 4)
      detail.stem(tip, bud(0.98, 1.24, side * 0.24), 0.009, 0.003, bark, 4)
    }
  }
}
for (const [i, [px, pz]] of [
  [199, -84],
  [204, -85],
  [216, -87],
  [222, -86],
  [222, -75],
  [226, -76],
  [217, -69],
  [207, -66],
  [201, -60],
  [204, -71],
  [200, -76],
  [208, -82],
  [233.5, -47.2],
  [240.5, -47.2],
  [272, -57],
  [276, -54],
  [282, -55],
  [284, -60],
  [286, -65],
  [289, -55],
  [289, -62],
  [272, -74],
  [274, -79],
  [268, -87],
  [273, -89],
  [284, -88],
  [289, -85],
  [290.5, -74.81],
  [275.14, -65.02],
  [283.48, -67.86],
  [287.67, -66.5],
  [284.96, -78.22],
  [277.97, -60.86],
  [269.6, -80.42],
  [272, -51],
  [279, -51],
  [246.5, -47.2],
  [245, -68],
  [285, -51],
].entries()) {
  const h = 6.35 + 1.45 * Math.sin(i * 15)
  const [x, z] = plantSite(px, pz, 1.05),
    y = shoreGrade(x, z)
  if (px >= 265 && pz <= -52) {
    gardenTree(x, y, z, h * 1.22, i * 1.92)
    continue
  }
  grove.push([x, y, z, h * 1.34, 6.12 + Math.sin(i), i * 1.92])
  k.disk(x, z, 0.78, y + 0.046, '#70583b')
}
for (const [x, z, r, d] of [
  [222, -74, 5.2, 2.5],
  [216, -86, 4.8, 2.1],
]) {
  k.disk(x, z, r, d * 0.01 + 0.052, '#647e36', d)
  for (let j = 0; j < 18; j++) {
    const t = (j * Math.PI) / 9
    k.foliage.push([x + r * Math.sin(t), 0.32, z + d * Math.cos(t), 0.89, 0.37, 0.67, '#536b31', t])
  }
}
// Slender pole and screened antenna crown between the display walk and avenue.
const poleX = 211,
  poleZ = -74
detail.stem([poleX, 0, poleZ], [poleX, 30.0, poleZ], 0.37, 0.16, '#898b89', 12)
for (let j = 0; j < 24; j++) {
  const t = (j * Math.PI) / 12
  detail.stem(
    [poleX + 0.63 * Math.sin(t), 26.0, poleZ + 0.63 * Math.cos(t)],
    [poleX + 0.63 * Math.sin(t), 31.0, poleZ + 0.63 * Math.cos(t)],
    0.069,
    0.069,
    '#acada8',
  )
}
for (const y of [26.0, 28.5, 31.0]) k.disk(poleX, poleZ, 0.74, y, '#747778')
detail.stem([poleX, 30.0, poleZ], [poleX, 33.0, poleZ], 0.085, 0.034, '#939495')
// Warm low lights and the cooler entrance pools remain visible at aerial distance.
const doors: XYZ[] = [
  [267, 1.7, -37],
  [245, 1.7, -37],
]
for (let i = 0; i < 6; i++) {
  const t = (i * Math.PI) / 3
  const arm = (r: number, y: number): XYZ => [poleX + Math.sin(t) * r, y, poleZ + Math.cos(t) * r]
  detail.stem(arm(0, 31.0), arm(1.5, 32.2), 0.085, 0.063, '#9fa3a5')
  detail.stem(arm(1.5, 32.2), arm(3.4, 32.6), 0.063, 0.049, '#a5a9a9')
  const [x, y, z] = arm(3.4, 32.6)
  k.boxes.push([x, y, z, 0.26, 0.15, 0.71, '#55575a', t])
}
for (let i = 0; i < 12; i++) {
  const t = (i * Math.PI) / 6
  glow.lit.push([260 + 6.2 * Math.cos(t), 0.47, -100 + 6.2 * Math.sin(t), 0.17, 0.09, 0.17, '#ffe0a3'])
}
for (const [x, z] of [
  [201, -82],
  [216, -87],
  [231, -50],
  [246, -74],
  [268, -84],
  [274, -66],
  [277, -63],
  [285.6, -74.8],
  [275, -53],
]) {
  heads.push([x, 0.41, z + 1])
  glow.lit.push([x, 0.22, z + 1, 0.23, 0.1, 0.23, '#ffcd74'])
}
// Feather the shadow under the garden, below all walking surfaces.
const fringe = new PlaneGeometry(110, 76, 55, 38)
fringe.rotateX(-Math.PI / 2)
fringe.translate(244, 0.036, -63)
const tint: number[] = []
const verts = fringe.getAttribute('position')
for (let i = 0; i < verts.count; i++) {
  const x = verts.getX(i),
    z = verts.getZ(i)
  const edge = Math.min(x - 189, 299 - x, z + 101, -25 - z)
  tint.push(0.008, 0.019, 0.004, Math.min(1, Math.max(0, edge / 13)) * 0.91)
}
fringe.setAttribute('color', new Float32BufferAttribute(tint, 4))
const branches = detail.geometry()
export function LibraryGarden({ night }: { night: boolean }) {
  return (
    <group>
      <TreeStand plants={grove} range={215} species="Ash Small" />
      {panels.map(({ geometry, color }, i) => (
        <mesh key={i} geometry={geometry} receiveShadow>
          <CampusSurface
            id="precast_stone_paving"
            color={night ? new Color(color).multiplyScalar(0.47).getStyle() : color}
            repeat={[0.35, 0.35]}
          />
        </mesh>
      ))}
      <mesh geometry={gardenPaving} receiveShadow>
        <CampusSurface id="concrete_pavement" color={night ? '#807972' : '#cacac7'} repeat={[0.65, 0.4]} />
      </mesh>
      <mesh geometry={benchPaving} receiveShadow>
        <CampusSurface id="stone_tiles" color="#8d8b85" repeat={[0.64, 0.64]} />
      </mesh>
      <mesh geometry={pathCurbing} receiveShadow>
        <CampusSurface id="precast_stone_paving" color={night ? '#3d3f40' : '#585a59'} repeat={[0.85, 0.85]} />
      </mesh>
      <mesh geometry={islandCurb} receiveShadow>
        <CampusSurface
          id="stone_tiles"
          color={night ? '#3d3f40' : '#656566'}
          repeat={[0.85, 0.85]}
        />
      </mesh>
      <mesh geometry={paving} receiveShadow>
        <CampusSurface
          id="precast_stone_paving"
          color={night ? '#746650' : '#b5aea0'}
          repeat={[0.33, 0.33]}
        />
      </mesh>
      <mesh geometry={branches} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      <StreetParking layout={lot} />
      <LanternColumns bases={exhibitBases} variant="exhibit" yaw={exhibitYaw} night={night} />
      <LanternColumns bases={gardenBases} variant="garden" night={night} />
      {night && (
        <>
          <SiteKit kit={glow} />
          <mesh geometry={fringe} renderOrder={1}>
            <meshBasicMaterial transparent vertexColors depthWrite={false} />
          </mesh>
          <PathLighting heads={heads} radius={5.6} strength={1.38} />
          <PathLighting heads={doors} radius={8} strength={2.5} cool />
        </>
      )}
    </group>
  )
}
