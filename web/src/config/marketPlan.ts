import { bounds, marketWalk, type Footprint } from './sitePlan'
import { boxGroundInteriorWalk, boxInnerFaces } from './boxGroundFacadePlan'
// From the north portal facing south, +X reads as left. Turning east
// towards the canteen puts the charging canopy north of the path.
export const charger = { x: 238.8, z: -181.25, span: 22.4, depth: 7.2, bays: 7, ground: 0.145 }
export const eastWalk = { z: -172.35, width: 4.75, from: 204, to: 256 }
export const chargingRow: Footprint = [charger.x, charger.z, charger.span, charger.depth]
export const streetBeds: Footprint[] = [
  [230.6, -175.87, 6.8, 1.49],
  [239.84, -175.87, 7.8, 1.49],
  [249.32, -175.87, 6.8, 1.49],
  [219.83, -167.87, 13.1, 3.12],
  [238.62, -167.87, 17.48, 3.12],
]
export const outdoorRows: Footprint[] = [
  [211.24, -159.67, 1.93, 8.52],
  [219.7, -159.67, 1.93, 8.52],
]
export const trikeSpaces: Footprint[] = [-161.89, -159.8, -157.71].map((z) => [215.66, z, 2.61, 1.23])

export const shopLane = 0.14,
  shopDeck = 0.62
export const westPods = [
  [-147.6, -133.6],
  [-121.7, -114.7],
] as const
export const hedgeRuns = [
  [-155.3, -149.76],
  [-148.04, -133.6],
  [-121.7, -114.7],
]
export const marketBeds: Footprint[] = hedgeRuns.map(([a, b]) => [206.82, (a + b) / 2, 1.76, b - a])
export const northHedge: Footprint = [213.18, -150.6, 10.96, 0.8]
export const shopRamps = [
  [-133.6, -131.4],
  [-123.9, -121.7],
  [-114.7, -112.5],
]
// The west approach climbs four granite treads, crosses a landing and
// steps up once more at the corner. The other three hedge breaks are ramps.
export const entry = { foot: 205.94, run: 0.27, count: 4, landingEnd: 207.7, z: -148.9, width: 1.72 }
export const entryRise = (shopDeck - shopLane) / (entry.count + 1)
export const aisleY = 0.23
export const terrace = { west: 209, east: 240.8, north: -145.5, south: -113.3, y: 4.14 }
export const stair = { top: 214.1, foot: 220.4, z: -130.5, width: 2.4, count: 22 }
export const stairRun = (stair.foot - stair.top) / stair.count
export const stairRise = (terrace.y - aisleY) / stair.count
export const lightwell = { west: 224.4, east: 230.6, north: -133.1, south: -124.7 }
export const upperShops: Footprint[] = [
  [215.8, -138.8, 5.6, 10.2],
  [215.5, -121.5, 5, 5.4],
  [225.2, -121.1, 9.6, 3.8],
  [234.4, -122, 5.8, 6.2],
  [236.4, -139, 7.2, 12.2],
]
export const tower: Footprint = [236.8, -116.5, 5.8, 6]
// 18–38s interior perspective: near 7–9 m between the real storefronts.
export const innerAisle = {...boxInnerFaces,innerTread:.60,outerTread:.28,westFloor:shopDeck,eastFloor:aisleY+.30} as const
// Frontages widen out at the open central lightwell, keeping its west stair accessible.
export const columns = [222.55,228.95].flatMap(x => [-144.15,-133.8,-125.5].map(z => [x,z]))
export const storefronts = [
  [innerAisle.west, 1, -147.65, -133.5],
  [innerAisle.west, 1, -124.4, -114.7],
  [innerAisle.east, -1, -145.5, -133.15],
  [innerAisle.east, -1, -124.45, -119.55],
]
export const southSteps = { x: 213.8, width: 5.2, top: -114.7, run: 0.38, count: 4 }
export const northPath = { west: 207.7, east: 218.8, end: 221.6, north: -150.2, south: -147.6 }

// Only the side stringers and tower occupy both levels. The stair can
// be entered from the east below, and from the west above.
const stairSides: Footprint[] = [-1, 1].map(s => [
  (stair.top + stair.foot) / 2, stair.z + s * stair.width / 2, stair.foot - stair.top, 0.08,
])
const stairPosts: Footprint[] = [stair.top - 0.12, stair.foot + 0.12].flatMap(x =>
  [-1, 1].map((side): Footprint => [x, stair.z + side * stair.width / 2, 0.4, 0.4]))
export const sharedMarketBounds = [tower, ...stairSides].flatMap(bounds)
const groundParts: Footprint[] = [
  northHedge, ...stairPosts,
  // Four ground-floor shop shells now have real lintels, piers, walls and
  // closed glazing/door leaves. Do not fill their verified open entrances with AABBs.
  [220.4, -116.2, 3.4, 3.5], [229, -116.2, 6.2, 3.4],
  // The transverse beam at the stair head is at Y≈4.0, not a ground-to-sky wall.
  [208.76, -145.52, 0.51, 1.24],
  [237.2, -125.55, 0.38, 0.76],
  // New independent counters, bins and structural columns register real solids.
  // Dining tables and chairs register their own distinct, height-aware solids.
]
export const marketGroundBounds = groundParts.flatMap(bounds)
const upperParts: Footprint[] = [
  ...upperShops,
  [212.56, -119.5, 0.61, 1.02], [218, -132.4, 0.36, 0.72], [212.65, -142.4, 0.6, 1],
  [238.9, -133, 0.12, 0.12], [238.9, -125.2, 0.12, 0.12],
  // Upper furniture and the elevated stair-head guard are height-aware solids.
  [(lightwell.west + lightwell.east) / 2, (lightwell.north + lightwell.south) / 2,
    lightwell.east - lightwell.west, lightwell.south - lightwell.north],
]
export function perimeter({ west, east, north, south }: typeof lightwell) {
  return [[west, north, east, north], [west, south, east, south],
    [west, north, west, south], [east, north, east, south]]
}
for (const [x0, z0, x1, z1] of perimeter(terrace))
  upperParts.push([(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 || 0.1, z1 - z0 || 0.1])
export const marketUpperBounds = upperParts.flatMap(bounds)

export function frontageHeight(x: number, z: number, eyeY = 0) {
  if (x < 199 || x > terrace.east || z < -169 || z > -109) return
  const walkZ = marketWalk.z + marketWalk.bays * marketWalk.pitch / 2
  const dz = Math.abs(z - walkZ)
  if (dz <= 8.575 && Math.abs(x - marketWalk.x) <= 2.38) return 0.28
  for (let i = 0; i < 3; i++) {
    const edge = marketWalk.x + marketWalk.halfWidth + 0.66 + i * 0.36
    if (dz <= 8.63 + i * 0.16 && Math.abs(x - edge) <= 0.19) return 0.26 - i * 0.055
  }
  if (x >= stair.top && x <= stair.foot && Math.abs(z - stair.z) <= stair.width / 2) {
    const n = Math.min(stair.count, 1 + Math.floor((stair.foot - x) / stairRun))
    return aisleY + stairRise * n
  }
  if (eyeY > terrace.y + 0.4 && x >= terrace.west && x <= terrace.east &&
      z >= terrace.north && z <= terrace.south &&
      !(x > lightwell.west && x < lightwell.east && z > lightwell.north && z < lightwell.south))
    return terrace.y
  if (z >= northPath.north && z <= northPath.south) {
    if (x >= entry.foot && x < entry.landingEnd && Math.abs(z - entry.z) <= entry.width / 2)
      return shopLane + entryRise * Math.min(entry.count, 1 + Math.floor((x - entry.foot) / entry.run))
    if (z >= -148.25 && x >= 209.2 && x <= northPath.east) return shopDeck + 0.105
    if (x >= northPath.west && x <= northPath.end)
      return shopDeck - (shopDeck - aisleY) * Math.max(0, (x - northPath.east) / (northPath.end - northPath.east))
  }
  const southRun = z - southSteps.top
  if (Math.abs(x - southSteps.x) <= southSteps.width / 2 && southRun >= 0 && southRun < southSteps.count * southSteps.run)
    return shopDeck - Math.floor(southRun / southSteps.run) * (shopDeck - aisleY) / southSteps.count
  if (x > 209.2 && x <= terrace.east && z >= -150.2 && z <= -112.5) {
    for (const [edge, dir, a, b] of storefronts) {
      const u = (x - edge) * dir
      if (z >= a && z <= b) {
        if (u >= 0 && u <= innerAisle.innerTread+innerAisle.outerTread)
          return aisleY + (u < innerAisle.innerTread ? .30 : .15)
      }
    }
    const actualRoom=boxGroundInteriorWalk(x,z)
    if(actualRoom!==undefined)return actualRoom
    if (x >= 218.65 && x <= 222.15 && Math.abs(z + 113.9) <= 0.425) return aisleY + 0.18
    return aisleY
  }
  if (x >= 207.7 && x <= 209.2 && z >= -131.4 && z <= -123.9) return aisleY
  if (x <= 209.2) {
    if (x >= 205.94) {
      const t = Math.min(1, (x - 205.94) / 1.76)
      if (shopRamps.some(([a, b]) => z >= a && z <= b)) return shopLane + (shopDeck - shopLane) * t
      if (westPods.some(([a, b]) => z >= a && z <= b))
        return shopDeck + (x >= 208.76 ? 0.26 : x >= 208.44 ? 0.13 : 0)
    }
    if (x <= 201.26 && z >= -152.5 && z <= -126.2) {
      if (x <= 199.98 && z >= -138.1 && z <= -133.3) return 0.265 + (z + 138.1) * 0.065
      if (x <= 200.2 && Math.abs(z + 132.45) <= 0.85) return 0.577
      if (x <= 200.32 && Math.abs(z + 132.45) <= 1.14) return 0.421
      if (x <= 200.08 && (Math.abs(z + 143) < 3.1 || Math.abs(z + 129.1) < 1.8))
        return x <= 199.82 ? 0.577 : 0.421
      return 0.265
    }
    return shopLane
  }
}
