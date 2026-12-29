import { lakeDatum, westTrail } from './lakePlan'
import type { Point } from './sitePlan'

// The folded pavilion opens east. The garden path stays on the upper level
// until the turn beside the north wall (second clip, 00:11–00:18).
export const foldedPavilion = {
  center: [292.25, -66] as Point,
  baseY: lakeDatum.pavilionTurf + 0.114,
  width: 8.8,
  depth: 3.12,
  sideHeight: 2.38,
  peakHeight: 3.38,
  valleyHeight: 2.58,
  shellThick: 0.19,
  yaw: Math.PI / 2,
}

const [px, pz] = foldedPavilion.center
const wall = pz - foldedPavilion.width / 2
export const pavilionSteps = {
  start: px - 1.85,
  run: 0.445,
  count: 4,
  top: 0.128,
  width: 2.64,
  wall,
  south: pz + foldedPavilion.width / 2 + 0.48,
}
const stair = pavilionSteps
export const landingX = stair.start + stair.count * stair.run
export const treadY = (i: number) =>
  stair.top + (foldedPavilion.baseY - stair.top) * i / stair.count

function smooth(a: number, b: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// The kerb sweeps in as it descends, then runs straight to the lakeside walk.
export function stairEdge(x: number) {
  return wall - stair.width + 0.36 * smooth(stair.start, landingX, x)
}

export function pavilionBankCut(x: number, z: number, baseH: number): number {
  if (x < 288.5 || x > 296.4 || z < -76 || z > -58) return baseH
  // Leave a rolling bank behind the open bay. Clear the full depth of the
  // stonework including the half cells of the coarse terrain grid at its ends.
  const across = smooth(288.5, 290, x)
  const along = smooth(-76, -73.5, z) * (1 - smooth(-61, -58, z))
  return baseH + Math.min(0, foldedPavilion.baseY - 0.14 - baseH) * across * along
}

// The turf falls away more gently as it fans out from the stone edging.
export function stairBankY(x: number, z: number) {
  const distance = Math.max(0, stairEdge(x) - z)
  const t = smooth(stair.start, landingX + 0.38 * distance, x)
  return 0.076 - 0.795 * t
}

export function pavilionWalk(x: number, z: number): number | undefined {
  if (x < 288.5 || x > 296.4 || z < -76 || z > -58) return undefined
  const edge = stairEdge(x)
  if (x >= stair.start && x < landingX && z >= edge && z < wall) {
    return treadY(Math.floor((x - stair.start) / stair.run))
  }
  if (x >= (z < wall ? landingX : stair.start) && z >= edge && z <= stair.south && x <= westTrail(z) - 1.06) {
    return foldedPavilion.baseY
  }
  if (z < edge && z >= -75 && x >= stair.start && x <= landingX + 1.2) return stairBankY(x, z)
  if (z >= wall && z <= stair.south && x < stair.start) return pavilionBankCut(x, z, 0) + 0.1
  return undefined
}

// Lakeside verge trees, shoreline boulders, 3 short black bollard lights, dome shrub, multi-stemmed crape myrtle
// & upward tree spotlights between westTrail and Ruqin Lake water (Video 3: 00:00–00:14).
export const pavilionSurroundings = {
  postLamp: [293.75, -73.62] as Point,
  vergeBollards: [
    [298.05, -60.4],
    [298.05, -67.6],
    [298.05, -72.6],
  ] as Point[],
  bankSpotlights: [
    [298.5, -63.8],
    [298.5, -66.8],
    [298.4, -72.2],
  ] as Point[],
  vergeTrees: [
    { pos: [298.9, -60.6] as Point, height: 5.7, crown: 4.4 },
    { pos: [298.65, -64.1] as Point, height: 4.75, crown: 3.8 },
    { pos: [298.65, -73.0] as Point, height: 4.6, crown: 3.6 },
  ],
  domeShrub: [298.95, -68.4] as Point,
  crapeMyrtle: [299.0, -70.6] as Point,
  shoreBoulder: [299.35, -68.9] as Point,
}

// Long axes run across the lawn. Positive v points back towards the library.
export const steelTubeSculpture = {
  center: [279, -75.3] as Point,
  yaw: -Math.PI / 2 + 0.19,
  pitch: 0.089,
  tiers: [
    { u: 0.12, v: 3.72, count: 63, height: 0.48, depth: 0.56 },
    { u: -0.3, v: 1.23, count: 66, height: 0.5, depth: 0.58 },
    { u: 0.34, v: -1.29, count: 62, height: 0.49, depth: 0.56 },
    { u: -0.18, v: -3.78, count: 61, height: 0.48, depth: 0.56 },
  ],
}

export function benchPoint(u: number, v: number): Point {
  const { center: [x, z], yaw } = steelTubeSculpture
  return [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)]
}

// Six staggered portals face the approach from the north courtyard.
export const redMedallionCluster = {
  center: [279.65, -64.72] as Point,
  yaw: -2.31,
  slabs: [
    { u: -2.1, v: 0.04, h: 1.36, frameH: 1.84, text: '富强\n民主' },
    { u: -1.27, v: 0.2, h: 1.03, frameH: 1.5, text: '文明\n和谐' },
    { u: -0.49, v: 0.02, h: 1.65, frameH: 2.15, text: '自由\n平等' },
    { u: 0.25, v: 0.48, h: 0.9, frameH: 1.38, text: '公正\n法治' },
    { u: 0.98, v: 0.02, h: 1.68, frameH: 2.18, text: '爱国\n敬业' },
    { u: 1.88, v: 0.16, h: 1.28, frameH: 1.78, text: '诚信\n友善' },
  ],
}

// Corner tall glowing light column facing the roundabout south-east apron (Photos 5 & 6)
export const roundaboutCornerLantern = {
  pos: [264.4, -83.6] as Point,
  yaw: 0.45,
}

// Library North Courtyard architectural details (Photos 7 & 8):
// - Wide cantilevered dark-metal entrance canopy over Main Library north doors (x = 256, z = -28.8)
// - Symmetrical courtyard light columns, NE Annex corner info sign, corner trash bins & foreground drain strip
export const northCourtyardDetails = {
  canopyCenter: [256.0, -28.9] as Point,
  canopyWidth: 13.8,
  canopyDepth: 2.35,
  canopyHeight: 3.45,
  drainStripZ: -67.8,
  drainStripXStart: 245.5,
  drainStripXEnd: 274.5,
  infoSignPos: [269.1, -43.4] as Point,
  trashBins: [
    [269.3, -44.2],
    [242.4, -44.2],
  ] as Point[],
  courtyardLanterns: [] as Point[],
}
