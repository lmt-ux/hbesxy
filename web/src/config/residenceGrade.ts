import { bikeCourt, bikeFront } from './axisLevels'
import { northRoadEdge } from './northCurve'
import { bounds, type Footprint } from './sitePlan'

// Relative metres. 1/2 stand above the shop ceiling; 14/7/11 face
// Chongde North Road at the lower datum. East row (4/5/6, 8/9/10) sits closer
// to Chongde South Road so 4/8 align with the wide avenue ~2 m below the stadium.
export const levels = { shops: 0, upper: 4.53, middle: 2.48, north: 0 }
export const eastLevels = {
  chongdeSouth: 0.6,
  eastSouthDorm: 0.7,
  eastCourtLane: 1.18,
  eastMidDorm: 1.65,
  eastNorthDorm: 0.85,
}
export const footway = 0.12
export interface ResidenceStair {
  x: number
  z: number
  axis: 'east' | 'north'
  width: number
  from: number
  to: number
  run: number
  landing: number
  steps: number
}
// Entrance faces west. The shop floor and parking slab overlap in plan.
export const mall = {
  front: 366,
  end: 407,
  z: -127.5,
  half: 4.45,
  floor: footway,
  deck: levels.upper + footway,
  balls: [-2.82, -0.89, 0.89, 2.82],
  portalHalf: 3.1,
  kiosk: [381, -127.5, 2.5, 2.38] as Footprint,
}
const outdoorRise = (levels.upper - levels.middle) * 0.17 + levels.middle
export const outdoor: ResidenceStair = {
  x: 369.56,
  z: -161,
  axis: 'east',
  width: 5.6,
  from: footway,
  to: outdoorRise + footway,
  run: 2.72,
  landing: 0,
  steps: 8,
}
export const corner: ResidenceStair = {
  axis: 'north',
  x: 438,
  z: -98.65,
  width: 3.48,
  from: footway,
  to: mall.deck,
  run: 4.48,
  landing: 1.64,
  steps: 14,
}
export const residenceStairs = [outdoor, corner]
export function stairRatio(s: ResidenceStair, d: number) {
  return 0.5 * (unit(d / s.run) + unit((d - s.run - s.landing) / s.run))
}
const unit = (t: number) => Math.min(1, Math.max(0, t))
const ramp = (v: number, a: number, b: number) => unit((v - a) / (b - a))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
// Chongde South Road falls from the west approach toward the east curve (reference image).
// The north stadium stair landing stays on the original 0.60 m datum.
export function chongdeSouthGrade(x: number) {
  const flat = eastLevels.chongdeSouth
  if (x <= 468) return 0.94
  if (x < 523) return mix(0.94, flat, ramp(x, 468, 523))
  if (x <= 536) return flat
  if (x < 624) return mix(flat, 0.3, ramp(x, 536, 624))
  return 0.3
}
export const terraceX = [
  374.8,
  375,
  mall.end,
  mall.end + 0.22,
  434,
  435,
  436,
  436.26,
  439.74,
  440,
  444.15,
  444.65,
  446,
  449,
  453,
  459,
  462,
  465,
  522,
  523.5,
  534.5,
  536,
  541,
  545,
  549,
  556,
  625,
  635,
  643,
  653,
]
export const terraceZ = [
  -186.5, -185.5, -185, -184.8, -174, -173.5, -168, -166, -164, -161, -158, -156.5, -155, -154, -151, -148,
  -145, -139, -138.5, -132.15, -131.95, -130, -126, -123.05, -122.85, -121.5, -116.5, -114, -111.5, -109.25,
  -105.16, -105, -104.89, -104.5, -104, -103.13, -98.68, -98.65, -98.57, -91.5, -91, -87.6, -87.4, -87, -86.8, -85, -84.5,
  -82.08, -82, -81.5, -81.2, -80.2, -79.8, -77.2,
]
function eastTerraceHeight(z: number) {
  const { chongdeSouth, eastSouthDorm, eastCourtLane, eastMidDorm, eastNorthDorm } = eastLevels
  if (z >= -80.2 || z <= -185.5) return 0
  const nz = -z
  if (nz <= 81.2) return chongdeSouth * ramp(nz, 80.2, 81.2)
  if (nz <= 86.8) return chongdeSouth
  if (nz <= 87.6) return mix(chongdeSouth, eastSouthDorm, ramp(nz, 86.8, 87.6))
  if (nz <= 104.5) return eastSouthDorm
  if (nz <= 111.5) return mix(eastSouthDorm, eastCourtLane, ramp(nz, 104.5, 111.5))
  if (nz <= 116.5) return eastCourtLane
  if (nz <= 121.5) return mix(eastCourtLane, eastMidDorm, ramp(nz, 116.5, 121.5))
  if (nz <= 138.5) return eastMidDorm
  if (nz <= 156.5) return mix(eastMidDorm, eastNorthDorm, ramp(nz, 138.5, 156.5))
  if (nz <= 173.5) return eastNorthDorm
  return mix(eastNorthDorm, 0, ramp(nz, 173.5, 185.5))
}
// 1, 2 stand on the upper datum above the commercial street; 3 sits on the middle terrace.
// 4/8 sit level with wide Chongde South Road (0.60–0.70 m), ~2 m below the stadium.
// 5/9 sit at 1.65 m, 6/10 at 0.85 m, and 14/7/11 at Chongde North Road (0 m).
export function residenceGrade(x: number, z: number) {
  if (x <= 374.8 || x >= 653 || z <= -185.5 || z >= -80.2) return 0
  const { upper, middle, north } = levels
  const nWest = 0.83 * ramp(-z, 154, 158) + 0.17 * ramp(-z, 164, 166)
  const dropWest = mix(ramp(-z, 184.8, 185.5), ramp(-z, 174, 185.5), ramp(x, 435, 445))
  let westHeight = mix(mix(upper, middle, nWest), north, dropWest)
  const west = ramp(x, 374.8, 375)
  const oldEdge = ramp(-z, 104.89, 105)
  const cornerEdge = ramp(-z, 91.0, 91.5)
  const edge = x < 439.74 ? oldEdge : x < 440 ? mix(oldEdge, cornerEdge, ramp(x, 439.74, 440)) : cornerEdge
  const roadRamp449 = ramp(-z, 80.2, 126)
  const eastMask = x <= 444.15 ? edge : mix(edge, roadRamp449, ramp(x, 444.15, 444.65))
  westHeight *= west * eastMask

  // Excavate under the parking slab. The vertical cuts stay behind shop walls.
  westHeight *= Math.max(
    ramp(x, mall.end, mall.end + 0.22),
    ramp(Math.abs(z - mall.z), mall.half, mall.half + 0.2),
  )
  if (x >= 434.0 && x <= 436.25 && z >= -104.5 && z <= -98.5) westHeight = 0
  if (x >= 436 && x <= 440 && z >= -109.25) {
    const insideStair = x >= 436.15 && x <= 439.85 && z <= -98.5
    const stairH = upper * stairRatio(corner, corner.z - z)
    westHeight = mix(
      westHeight,
      insideStair ? Math.max(0, stairH - 0.28) : stairH,
      1 - ramp(Math.abs(x - corner.x), 1.88, 2),
    )
  }

  const eastCol = ramp(x, 453, 465)
  let height = mix(westHeight, eastTerraceHeight(z), eastCol)
  if (x >= 462 && x <= 624 && z <= northRoadEdge(x) + 0.2 && z >= -86.95) {
    const along = ramp(z, -86.95, -86.35) * ramp(northRoadEdge(x) + 0.2 - z, 0, 0.4)
    height = mix(height, chongdeSouthGrade(x), along)
  }
  return height * (1 - ramp(x, 625, 635))
}
// The avenue turns from a 1:14 to a 7:23 heading at the stadium.
// Start each pavement where it touches the existing paved area on that side.
const shopEdge = -100.55
const westHalf = 3.7 * Math.hypot(1, 1 / 14)
const eastHalf = 3.7 * Math.hypot(1, 7 / 23)
const ease = (v: number, a: number, b: number) => {
  const t = ramp(v, a, b)
  return t * t * (3 - 2 * t)
}
// A quadratic fillet keeps the entire inside corner on the asphalt.
function fillet(a: number, b: number, width: number) {
  const d = Math.max(0, width - Math.abs(a - b))
  return Math.max(a, b) + d * d / (4 * width)
}
export const stadiumApproach = (x: number) => -89 + (x - 426) * 7 / 23
const southKerb = (x: number) => stadiumApproach(x) + eastHalf
export const shopStart = 403 + 14 * (shopEdge + 96 + westHalf)
export const courtStart = bikeCourt.east
const courtInset = southKerb(courtStart) - bikeFront(courtStart)
export function approachSection(x: number, shops: boolean) {
  if (shops) {
    const edge = fillet(-96 + (x - 403) / 14 - westHalf, stadiumApproach(x) - eastHalf, 0.7)
    const back = fillet(shopEdge, edge - 1.45 * eastHalf / 3.7, 0.36)
    return { edge, back, y: mix(0.144, 0.225, ease(x, 406, 412)) }
  }
  const edge = southKerb(x) - courtInset * (1 - ease(x, courtStart, courtStart + 4))
  const t = 1 - ramp(x, courtStart, courtStart + 1.55)
  const back = edge + 1.65 * eastHalf / 3.7 + 1.55 * (1 - Math.sqrt(1 - t * t))
  return { edge, back, y: mix(footway, 0.225, ease(x, courtStart, courtStart + 5)) }
}

export const belowDeck = (eyeY: number) => eyeY < levels.upper
export function residenceWalk(x: number, z: number, eyeY = Infinity): number | undefined {
  for (const s of residenceStairs) {
    const east = s.axis === 'east',
      d = east ? x - s.x : s.z - z
    if (d >= 0 && d <= s.run * 2 + s.landing && Math.abs(east ? z - s.z : x - s.x) <= s.width / 2)
      return mix(s.from, s.to, stairRatio(s, d))
  }
  if (x >= 359 && x <= mall.end && Math.abs(z - mall.z) <= mall.half && (x < 375 || belowDeck(eyeY)))
    return mall.floor
  if (x >= 375 && x <= 446 && z >= -137 && z <= -121) return mall.deck
  if (x >= 344 && x < 375 && z >= -169 && z <= -102) return footway
  if (x >= shopStart && x < 435 && z >= shopEdge && z < -80.2) {
    const shops = z < stadiumApproach(x)
    if (shops || x >= courtStart) {
      const { edge, back, y } = approachSection(x, shops)
      if (shops ? z >= back && z <= edge : z >= edge && z <= back) return y
    }
  }
  // Hand off the north stadium staircase footprint to sportsWalk seamlessly
  if (Math.abs(x - 529) <= 5.5 && z >= -81.2) return undefined
  if (x >= 375 && x <= 643 && z >= -211 && z <= -80.2) return residenceGrade(x, z) + footway
}
export const residenceWalls: Footprint[] = [
  [374.92, -174.4, 0.27, 21.2],
  [374.92, -155.6, 0.27, 5.2],
  [372.28, -163.89, 5.44, 0.18],
  [372.28, -158.11, 5.44, 0.18],
  [405, -185.11, 60, 0.34],
  [410.9, -104.42, 49.1, 0.63],
  [435.76, -101.85, 0.26, 6.4],
  [439.84, -94.9, 0.5, 7.5],
  [442.23, -91.25, 4.98, 0.5],
  [444.4, -108.63, 0.5, 34.75],
  [439.92, -102.45, 0.24, 12.85],
  [436.08, -103.96, 0.24, 10.54],
  [366.36, -131.48, 1, 1.76],
  [366.36, -123.52, 1, 1.76],
  [369.62, -156.87, 0.36, 2.32],
  [369.86, -130.73, 7.04, 0.26],
  [369.86, -124.27, 7.04, 0.26],
]
// Only the active floor contributes obstacles to a walking camera.
const shopWalls: Footprint[] = [
  mall.kiosk,
  [mall.end, mall.z, 0.48, 9],
  ...[-1, 1].map((s): Footprint => [390, mall.z + s * 4.1, 34, 1.2]),
  ...mall.balls.map((v): Footprint => [364, mall.z + v, 0.39, 0.39]),
]
export const indoorBounds = shopWalls.flatMap(bounds)
export const deckBounds = bounds([375.05, -129, 0.2, 16])
