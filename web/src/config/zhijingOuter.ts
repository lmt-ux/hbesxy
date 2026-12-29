import { sundialCorner } from './sundialCorner'
import type { Point } from './sitePlan'
import { exhibit, exhibitPoint, exhibitYaw } from './sitePlan'

/**
 * Parametric configuration for the Zhijing Building outer zone (至精楼外侧修正).
 * Covers the east/north/northwest outer plazas, curved stone walkways, terrain
 * elevation transitions, retaining arcs, light columns, vertical display totems,
 * and the Party History timeline wall (中国共产党的光辉历程).
 *
 * Coordinate convention (plan units; 1 unit = 1.2 m horizontal, Y in metres):
 * +X east, +Z south, -Z north.
 * Zhijing Building east face: x = 175, z ∈ [-82, -30].
 * Library NW Annex north face: z = -45, x ∈ [227, 243].
 */

export interface CurvedPathSpec {
  id: string
  points: Point[]
  width: number
  lift?: number
}

// Compact granite junction apron bridging Library West Forecourt & East Road sidewalk cleanly
// into ExhibitionWalk, keeping the green lawn between ExhibitionWalk and Library NW Annex open grass.
export const outerPlazaPolygon: Point[] = [
  [187.5, -27.5],
  [195.0, -27.5],
  [195.0, -29.2],
  [187.5, -35.0],
]

// Curved dark-stone walkways visible in Photo 1 & Photo 2 branching around the
// triangular wedge lawn towards Zhijing East Wing and North Courtyard.
export const outerCurvedWalks: CurvedPathSpec[] = [
  {
    id: 'zhijing-east-curve',
    points: [
      [204.0, -37.5],
      [198.5, -44.5],
      [192.0, -50.5],
      [184.0, -54.5],
      [176.8, -56.0],
    ],
    width: 5.2,
  },
  {
    id: 'zhijing-ne-arc',
    points: [
      [184.0, -54.5],
      [183.5, -64.0],
      [186.5, -73.0],
      [194.5, -80.0],
    ],
    width: 3.8,
  },
]

// Slim curved brushed-steel "Spirit of the CPC" totems ("中国共产党人精神谱系")
// lining the NW edge of ExhibitionWalk past the bronze tree-branch pergola (Video 00:15–00:19).
export const outerDisplayTotems: { pos: Point; yaw: number; title: string }[] = [
  { pos: [207.88, -54.55], yaw: exhibitYaw, title: '长征精神' },
  { pos: [213.63, -60.11], yaw: exhibitYaw, title: '遵义会议精神' },
  { pos: [219.38, -65.67], yaw: exhibitYaw, title: '延安精神' },
  { pos: [225.13, -71.23], yaw: exhibitYaw, title: '西柏坡精神' },
]

// The nine narrow freestanding boards share the same real red L-frame / gray panel model.
export const walkDisplayTotems: { pos: Point; yaw: number; title: string }[] = [
  { pos: exhibitPoint(13.5, 5.15), yaw: exhibitYaw + Math.PI, title: '伟大建党精神' },
  { pos: exhibitPoint(22.0, 5.15), yaw: exhibitYaw + Math.PI, title: '井冈山精神' },
  { pos: exhibitPoint(30.5, 5.15), yaw: exhibitYaw + Math.PI, title: '抗美援朝精神' },
  { pos: exhibitPoint(60.5, -5.15), yaw: exhibitYaw, title: '两弹一星精神' },
  { pos: exhibitPoint(68.5, -5.15), yaw: exhibitYaw, title: '脱贫攻坚精神' },
]

// From the west annex door, the path runs north into the diagonal exhibition walk.
// Solve the two edges independently, so the connector forms a flush T rather than ending in the flowerbed.
const connectorX = 223.75
const connectorWidth = 2.65
const edgeZ = (x: number) => exhibit.z - (x - exhibit.x) * Math.tan(exhibitYaw) + (exhibit.halfWidth-.015) / Math.cos(exhibitYaw)
export const annexExhibitConnector = {
  x: connectorX,
  width: connectorWidth,
  startZ: -27.9,
  left: [connectorX-connectorWidth/2, edgeZ(connectorX-connectorWidth/2)] as Point,
  right: [connectorX+connectorWidth/2, edgeZ(connectorX+connectorWidth/2)] as Point,
}

// A single set of slim exhibit lamps, off the through-walk and clear of the new T opening.
export const exhibitionLanternPositions: Point[] = [
  exhibitPoint(7.0,-4.65),exhibitPoint(24.6,-4.65),exhibitPoint(40.5,-4.65),
  exhibitPoint(56.5,-4.65),exhibitPoint(72.5,-4.65),
  exhibitPoint(7.0,4.65),exhibitPoint(37.8,4.65),
]

// Artistic bronze-brown tree-branch steel pergola ("树枝仿生金属廊架") positioned cleanly
// right beside the NW edge of ExhibitionWalk (Video 00:02, 00:06, 00:07).
export const wedgePergola = {
  center: [199.48, -47.41] as Point,
  length: 11.2,
  width: 2.9,
  height: 3.16,
  yaw: exhibitYaw,
}

// North-South asphalt road along the east side of Zhijing Building (Photos 9–15),
// connecting Sundial/Library West Plaza north edge (z=-28) to Shuangzhi Avenue (z=-92).
// CRITICAL ELEVATION DROP (Photos 10–15):
// The east road & sidewalk sit at plaza datum (~+0.15 m), while Zhijing East Wing's
// ground-floor apron & 106 entrance sit SUNKEN ~1.55 m LOWER (~-1.40 m), connected by
// a sloped green grass embankment (x ∈ [175.91, 179.45]) and a 10-step granite stair at z = -37.5.
export const zhijingEastRoad = {
  xCenter: 182.6,
  asphaltWidth: 5.8,
  zStart: -92.0,
  bermStart: -89.5,
  zEnd: sundialCorner.wallZ,
  rampLength: 1.62,
  bermEnd: -30.6,
  bermWestX: 175.91,
  bermEastX: 179.45,
  sunkenDrop: -1.55, // Zhijing east apron sits 1.55 m BELOW the east road curb (10 granite steps)
  stairZ: -37.5,
  stairWidth: 4.9,
  corridorWidth: 3.2,
  corridorBack: 163.5,
  stairSteps: 10,
  stairTopX: 179.65,
  stairFootX: 176.65,
  sidewalkX: 186.8,
  sidewalkWidth: 2.4,
  grateZs: [-42.5, -62.0, -78.5],
  hydrantPos: [189.2, -51.5] as Point,
  bermHydrantPos: [177.14, -32.5] as Point,
  bermTreeZs: [-32.82, -42.1, -47.6, -53.2, -58.9, -64.5, -70.2, -75.8, -81.3, -86.4],
  bermLampZs: [-43.5, -60.2, -77.3],
}

const road = zhijingEastRoad
export const entranceRun = (road.stairTopX - road.stairFootX) / road.stairSteps
export const entranceRisers = Array.from({ length: road.stairSteps }, (_, i) =>
  road.stairFootX + (road.stairSteps - 1 - i) * entranceRun,
)

// Continuous raised dark-granite planter along the north edge of Library West Forecourt
// with yellow diagonal e-scooter parking bays along its north apron (Photo 8).
export const westPlazaNorthPlanter = {
  xStart: 194.5,
  xEnd: 220.5,
  zCenter: -24.4,
  depth: 3.2,
  height: 0.56,
  scooterBayZ: -27.1,
}

// NW Library Annex west-side walkway, double-tier Photinia/holly foundation hedge,
// entrance canopy, and NW corner curved shrub bed (Photos 4 & 6).
export const annexWestZone = {
  walkwayCenter: [connectorX, -37.2] as Point,
  walkwayWidth: connectorWidth,
  walkwayLength: 18.6,
  hedgeX: 226.05,
  hedgeZStart: -44.6,
  hedgeZEnd: -29.8,
  canopyCenter: [226.15, -36.8] as Point,
  cornerBedCenter: [225.4, -45.5] as Point,
  lawnTrees: [
    [220.4, -32.2],
    [218.2, -35.8],
    [219.6, -40.5],
    [215.8, -33.4],
  ] as Point[],
}

// White-trunk deciduous trees with tripod wooden stakes in the open NW wedge lawn
// (kept strictly clear of wedgePergola & ExhibitionWalk — Video 00:01, 00:15–00:17).
export const wedgeLawnTrees: Point[] = [
  [194.2, -53.8],
  [191.0, -57.2],
  [189.2, -62.0],
  [196.5, -59.0],
  [202.2, -60.5],
  [190.0, -45.2],
  [193.2, -42.5],
  [189.1, -39.5],
]

// Party History timeline wall ("中国共产党的光辉历程": 1921 中共一大 → 2022 中共二十大)
// running cleanly parallel along the SE edge of ExhibitionWalk (Video 00:18–00:24):
// +u points NE toward the red title monolith, -v points NW out onto ExhibitionWalk.
export const partyHistoryWall = {
  center: [234.41, -65.97] as Point,
  length: 17.6,
  height: 2.27,
  depth: 0.25,
  yaw: exhibitYaw,
  plinthHeight: 0.045,
  plinthDepth: 0.50,
}

export function wallPoint(u: number, v: number): Point {
  const { center: [x, z], yaw } = partyHistoryWall
  return [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)]
}

// Lantern columns flanking the east curve & Party History wall ends.
export const outerLightColumns: { pos: Point; yaw: number }[] = [
  { pos: [188.54, -51.25], yaw: 0.92 },
  ...[[-9.35, -0.15], [9.35, -0.15]].map(([u, v]) => ({ pos: wallPoint(u, v), yaw: partyHistoryWall.yaw })),
]
export const wallSeats: { u: number; v: number; count: number; height: number }[] = []

// Telecom base-station equipment shelter & tower pedestal beside the north lawn tower (Photo 19).
export const telecomStation = {
  towerPos: [211.0, -74.0] as Point,
  shelterCenter: [213.8, -76.4] as Point,
  shelterSize: [2.45, 2.35, 2.05] as [number, number, number],
  yaw: 0.22,
  lawnTrees: [
    [206.2, -77.5],
    [209.5, -80.4],
    [214.8, -73.0],
    [203.8, -81.8],
  ] as Point[],
}

// Stepped ashlar stone retaining wall with double-tier trimmed hedge & linear slot drain
// at the west edge of Library West Forecourt overlooking Sundial Plaza (Photo 17).
export const forecourtEdgeWall = {
  wallX: 184.2,
  stepXStart: 181.2,
  stepXEnd: 184.2,
  wallHeight: 1.48,
  zSegments: [
    [-26.5, -14.5],
    [14.5, 26.5],
  ] as [number, number][],
  drainX: 184.65,
}

// Single finished profile for the paving, planting, utility covers and walking surface.
export function bermHeight(x: number, z = road.stairZ) {
  const { bermWestX, bermEastX, sunkenDrop } = zhijingEastRoad
  const t = Math.min(1, Math.max(0, (x - bermWestX) / (bermEastX - bermWestX)))
  // Round over the shoulder below the kerb. Beyond the north corner
  // the wall-side strip rises back onto the avenue lawn.
  const blend = Math.min(1, Math.max(0, (-z - 79.5) / 6.5))
  const base = (0.15 + sunkenDrop) * (1 - blend * blend * (3 - 2 * blend))
  const profile = t * (1.67 - 0.67 * t)
  const lip = 0.29 * Math.min(1, Math.max(0, (z - road.bermStart) / 2))
  return base + (lip - base) * profile
}

export function zhijingOuterGrade(x: number, z: number): number | undefined {
  const {
    bermEastX,
    sunkenDrop,
    stairZ,
    stairWidth,
    stairFootX,
    sidewalkX,
    sidewalkWidth,
    zEnd,
    zStart,
    rampLength,
    bermEnd,
  } = zhijingEastRoad
  if (
    x >= zhijingEastRoad.corridorBack &&
    x < stairFootX &&
    Math.abs(z - stairZ) <= (x < 175.44 ? road.corridorWidth : stairWidth) / 2
  )
    return 0.15 + sunkenDrop + 0.05 * Math.min(1, (stairFootX - x) / (stairFootX - 175.44))
  if (z < zStart || z > zEnd || x < 174.5 || x > sidewalkX + sidewalkWidth / 2) return undefined
  const ramp = Math.min(1, (zEnd - z) / rampLength)
  if (x >= sidewalkX - sidewalkWidth / 2) return 0.12 + 0.165 * ramp
  if (x >= bermEastX + 0.24) return 0.12 + 0.03 * ramp
  if (z < road.bermStart || z > bermEnd) return undefined
  if (Math.abs(z - stairZ) <= stairWidth / 2) {
    let level = 0.15
    for (const edge of entranceRisers) {
      if (x > edge) break
      level += sunkenDrop / road.stairSteps
    }
    return level
  }
  return bermHeight(x, z)
}

// Carves the base CampusEnvironmentScene terrain mesh cleanly beneath the sunken
// Zhijing East apron & 10-step granite staircase so zero flat grass pokes through.
export function zhijingOuterCut(x: number, z: number, baseH: number): number {
  const { bermEastX, sunkenDrop, stairZ, stairWidth, stairFootX, stairTopX } = zhijingEastRoad
  if (Math.abs(z - stairZ) < stairWidth / 2 + 0.21 && x >= 162 && x < 174.2) return baseH + sunkenDrop - 0.2
  if (z < -86 || z > -30.2 || x < 174.2 || x > stairTopX + 0.25) return baseH
  const fadeZ = Math.min(1, Math.max(0, Math.min(z + 86, -30.2 - z) / 0.34))
  let targetY: number
  if (Math.abs(z - stairZ) <= stairWidth / 2 + 0.65) {
    // Stay strictly below the sunken landing (x <= stairFootX) and linear 10-step flight
    const t = Math.min(1, Math.max(0, (x - stairFootX) / (stairTopX - stairFootX)))
    targetY = sunkenDrop * (1 - t) - 0.18
  } else {
    if (x > bermEastX + 0.25) return baseH
    targetY = bermHeight(x, z) - 0.36
  }
  return Math.min(baseH, baseH + targetY * fadeZ)
}
