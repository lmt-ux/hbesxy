import { southStair, standHeight, standWalls, shelterZ } from './standPlan'
import { local } from './planScale'
import { southCourtEnd,southCourtEast,southBadmintonNorth,southCourtTransitionBarriers,southJunctionBarriers,southCourtWalk } from './southCourtPlan'
import { arcadeY, plateau } from './axisLevels'
import { bankY, courtBank, onCourtBank, northFenceZ, northWallZ } from './northCurve'
import { residenceGrade } from './residenceGrade'
import { eastDormFenceZ, eastDormTerrainY, eastDormWallBarriers } from './eastDormPlan'
import type { Footprint, Point } from './sitePlan'

export const lane = local(1.22),
  inner = local(36.5),
  straight = local(200 - Math.PI * 36.8)
export const radius = inner + 8 * lane
export const track: Footprint = [560, -6, radius * 2, straight + 2 * radius]
export const entry = { foot: 484, top: 493, steps: 20, rise: 3.58, half: 5.8 }
export const floor = entry.rise + 0.14
export const northEntry = {
  x: 529,
  half: 5.5,
  foot: -81.2,
  top: -77.2,
  steps: 18,
  from: 0.72,
  to: floor,
}
export const westStand: Footprint = [509, -6, 14, 74]
export const eastHall: Footprint = [605.6, -29, 12.4, 74]
// Orthophotos 17 and 22: three lanes, with the triangular table area to their west.
export const northCourts: Point[] = [483.7, 498.7, 513.7].map((x) => [x, -65.45])
export const northPostOffset = local(15.18)
export const courtAisles = northCourts.map(([x]) => x - 7.5)
export const courtBenches: Footprint[] = [
  ...courtAisles.map((x): Footprint => [x + 0.43, -64.35, 0.36, 1.85]),
  [489.2, -79.36, 1.85, 0.36],
  [505.4, -79.36, 1.85, 0.36],
  [519.7, -51.88, 1.85, 0.36],
]
export const southCourts: Point[] = [[499.6,70.7],[514.0,70.7],[528.4,70.7],[508.5,96.5],[524,96.5],[539,96.5]]
export const tennis: Point[] = [
  [559, 95],
  [575, 95],
]
export const badminton: Point[] = [40.1, 51.8].flatMap((z) =>
  [503.7, 511.4].map((x): Point => [x, z]),
)
export const volley: Point[] = [
  [482, -45.4],
  [596, 95],
]
// Rounded NW corner arc of the north basketball court retaining wall:
// smoothly wraps from northWallZ(467.2) around to x = 460.8 at z = -74.8,
// then follows the side of the table area towards the charging bays.
export const nwWallCurve = {
  p0: [467.2, northWallZ(467.2)] as Point,
  p1: [463.4, -81.05] as Point,
  p2: [460.8, -78.6] as Point,
  p3: [460.8, -74.8] as Point,
  westX: 460.8,
  westSouthZ: -50.5,
}

export function nwWallPoint(t: number): Point {
  const u = 1 - t
  const { p0, p1, p2, p3 } = nwWallCurve
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ]
}

export function nwWallTangent(t: number): Point {
  const u = 1 - t
  const { p0, p1, p2, p3 } = nwWallCurve
  const dx =
    3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0])
  const dz =
    3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1])
  const len = Math.hypot(dx, dz) || 1
  return [dx / len, dz / len]
}

// Minimum X of the curved NW rubble wall for a given Z (used by sportsGrade).
function nwWallMinX(z: number) {
  if (z >= nwWallCurve.p3[1]) return bankWallX(z)
  if (z <= nwWallCurve.p0[1]) return nwWallCurve.p0[0]
  // Monotonic in z along the quarter-arc: binary search t in [0, 1].
  let lo = 0,
    hi = 1
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) * 0.5
    if (nwWallPoint(mid)[1] < z) lo = mid
    else hi = mid
  }
  return nwWallPoint((lo + hi) * 0.5)[0]
}

export const standBank = { fence: -40.8, curb: 492.95, stairs: -6.2, court: 473.6 }
// Survey the playing edge once. The wall, path and road share its change of direction.
export const westSideline: Point[] = [
  [462, nwWallCurve.p3[1]], [462, -72.15], [462.18, -70.6], [462.64, -68.98],
  [463.52, -66.65], [464.6, -64], [469.9, nwWallCurve.westSouthZ],
  [standBank.court, standBank.fence],
]
const fenceInset = westSideline[0][0] - nwWallCurve.westX
const roadToWall = 7.5
export const westRoad: Point[] = [
  [449.5, -81.8],
  [451.8, -78.2],
  ...westSideline.slice(1).map(([x, z]): Point => [x - fenceInset - roadToWall, z]),
  [466.6, -36.5],
  [469.8, -28.8],
  [472.9, -21.8],
  [475.4, -15.6],
  [477.0, -10.0],
  [477.0, 109.0],
]
export function westRoadX(z: number) {
  const pts = westRoad
  if (z <= pts[0][1]) return pts[0][0]
  if (z >= pts[pts.length - 1][1]) return pts[pts.length - 1][0]
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i],
      [x1, z1] = pts[i + 1]
    if (z >= z0 && z <= z1) {
      const t = (z - z0) / (z1 - z0 || 1)
      return x0 + (x1 - x0) * t
    }
  }
  return 477
}
export function westSlopeFoot(z: number) {
  return westRoadX(z) + 6.8
}
export function courtEdgeX(z: number) {
  return westRoadX(Math.max(westSideline[1][1], Math.min(z, standBank.fence))) + roadToWall + fenceInset
}
export function bankWallX(z: number) {
  if (z <= standBank.fence) return courtEdgeX(z) - fenceInset
  const t = ramp((z - standBank.fence) / 8)
  return westRoadX(z) + roadToWall + (6.94 - roadToWall) * t * t * (3 - 2 * t)
}
function onBank(x: number, z: number) {
  return z > standBank.fence && z <= standBank.stairs && x < standBank.curb
}
// Spread the rise to the west entrance over the charging lane. Subtract the
// existing terrace lift so the road, wall toe and lawn share one elevation.
function westApronLift(z: number) {
  if (z <= standBank.fence || z >= -19.5) return 0
  const t = (z - standBank.fence) / (-19.5 - standBank.fence)
  return Math.max(0, (arcadeY - 0.14) * t * t * (3 - 2 * t) - plateau(477, z))
}
export function bankHeight(x: number, z: number) {
  const wall = bankWallX(z)
  const top = floor - 0.065
  if (z <= standBank.fence) return top
  const blend = ramp((z - standBank.fence) / 12)
  const fall = blend * blend * (3 - 2 * blend)
  const toe = top + (plateau(wall - 0.8, z) + westApronLift(z) + 1.39 - top) * fall
  const width = 8.2 + 0.85 * Math.sin(z * 0.29) + 0.4 * Math.cos(z * 0.52)
  const t = ramp((x - wall) / width)
  const rise = t * (1.14 + t * (0.72 - 0.86 * t))
  const ripple = 0.032 * Math.sin(x * 0.81 + z * 0.48) + 0.021 * Math.cos(z * 0.95 - x * 0.46)
  const lawn = toe + (top - toe) * rise + ripple * ramp((standBank.curb - x) / 2) * t * fall
  // Blend into the stair cheek.
  const stair = ramp((z - standBank.stairs + 4) / 4)
  const cheek = arcadeY + (top - arcadeY) * ramp((x - entry.foot) / (entry.top - entry.foot))
  return lawn + (cheek - lawn) * stair * stair
}
// The long edges face the basketball courts. The rows narrow with the diagonal fence.
export const tables: Point[] = [
  [465.25, -70.85], [468.25, -70.65], [471.32, -70.52], [474.32, -70.4],
  [468.92, -64.71], [473.55, -64.56],
  [471.34, -60.02],
  [471.8, -55.17], [474.63, -55.38],
]
export const courts = [...northCourts, ...southCourts]
function curvedNorthFence(x0: number, x1: number, step = 3.15) {
  const segs: [number, number, number, number][] = []
  for (let x = x0; x < x1 - 0.08; x += step) {
    const nx = Math.min(x1, x + step)
    const at=(p:number)=>p<=550?northFenceZ(p):eastDormFenceZ(p)
    segs.push([x, at(x), nx, at(nx)])
  }
  return segs
}
// One perimeter: the court and tables share the same playing surface.
// The inward normal points east at the west end, south at the north end.
export const westCourtEdge: Point[] = [
  [467.2, northFenceZ(467.2)],
  ...Array.from({ length: 6 }, (_, i): Point => {
    const t = (i + 1) / 7
    const [x, z] = nwWallPoint(t), [tx, tz] = nwWallTangent(t)
    const inset = 0.63 + 0.57 * t
    return [x + tz * inset, z - tx * inset]
  }),
  ...westSideline,
]
function fenceRun(points: Point[]) {
  const spans: [number, number, number, number][] = []
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [u, v] = points[i]
    const n = Math.ceil(Math.hypot(u - x, v - z) / 2.95)
    for (let j = 0; j < n; j++) {
      const dx = (u - x) / n, dz = (v - z) / n
      spans.push([x + j * dx, z + j * dz, x + (j + 1) * dx, z + (j + 1) * dz])
    }
  }
  return spans
}
export const fences: [number, number, number, number][] = [
  ...curvedNorthFence(467.2, 523.5),
  ...fenceRun(westCourtEdge),
  ...curvedNorthFence(534.5, 556),
  ...curvedNorthFence(556, 606),
  [standBank.court, standBank.fence, standBank.curb, standBank.fence],
  [standBank.curb, standBank.fence, standBank.curb, -51],
  [standBank.curb, -51, 494.8, -51],
  [498, -51, 521.8, -51],
  [521.8, northFenceZ(521.8), 521.8, -73],
  [521.8, -70, 521.8, -51],
  [484,35.0,484,58.6],
  [484,58.6,484,southCourtEnd],
  [484, 35.0, 498.65, 35.0],
  // Perimeter chain-link fence enclosing the 4 south badminton courts (with north & south gate openings)
  [498.65,southBadmintonNorth,502.2,southBadmintonNorth],
  [505.2,southBadmintonNorth,516.2,southBadmintonNorth],
  [516.2,southBadmintonNorth,516.2,58.6],
  [498.65,58.6,506.0,58.6],
  [509.0,58.6,516.2,58.6],
  [498.65,southBadmintonNorth,498.65,58.6],
  [491.5,61,491.5,83.7],
  [491.5,83.7,498.65,84.4],
  [498.65,84.4,498.65,southCourtEnd],
  [484,southCourtEnd,southCourtEast,southCourtEnd],
  [southCourtEast,southCourtEnd,southCourtEast,68.2],
]
export const sportsBarriers: Footprint[] = [
  ...standWalls,
  ...southCourtTransitionBarriers,
  ...southJunctionBarriers,
  ...[-1, 1].flatMap((side): Footprint[] => [
    [(entry.foot + entry.top) / 2, side * (entry.half + 0.22), entry.top - entry.foot, 0.5],
    [northEntry.x + side * (northEntry.half + 0.22), (northEntry.top + northEntry.foot) / 2,
      0.52, northEntry.top - northEntry.foot],
    [northEntry.x + side * 4.5, -76, 0.08, 2.1],
    [northEntry.x + side * (northEntry.half - 0.2), -77.12, 0.1, 0.1],
  ]),
  [534.7, -76.2, 0.88, 2.25],
  [543.4, -79.4, 10.9, 0.05],
  ...shelterZ.map((z): Footprint => [485.15, z, 0.79, 2.32]),
  ...[-1, 1].map((s): Footprint => [(southStair.start + southStair.end) / 2,
    southStair.z + s * (southStair.width / 2 + 0.2), southStair.end - southStair.start, 0.38]),
  eastHall,
  ...fences.flatMap(([x,z,u,v]):Footprint[]=>{
    // On the grass shoulder a long diagonal AABB can obstruct a large
    // wedge of the adjoining road, even with a correctly placed wire fence.
    const n=x>=556&&u<=606.01&&z<-65&&v<-65
      ? Math.ceil(Math.hypot(u-x,v-z)/.45) : (z>80&&x===491.5&&u===498.65?Math.ceil(Math.hypot(u-x,v-z)/.45):1)
    return Array.from({length:n},(_,i)=>{
      const f=(i+.5)/n
      return [x+(u-x)*f,z+(v-z)*f,Math.abs(u-x)/n+.07,Math.abs(v-z)/n+.07]
    })
  }),
  ...tables.map(([x, z]): Footprint => [x, z, local(1.525), local(2.74)]),
  ...eastDormWallBarriers,
  ...courtBenches,
  ...courts.flatMap(([x, z]) =>
    [-1, 1].map((s): Footprint => [x, z + s * local(15.18), 0.43, 0.46]),
  ),
  ...tennis.map(([x, z]): Footprint => [x, z, 10, 0.09]),
  ...badminton.map(([x, z]): Footprint => [x, z, 5.85, 0.09]),
  ...volley.map(([x, z]): Footprint => (x === 482 ? [x, z, 0.09, 8.6] : [x, z, 8.6, 0.09])),
]
const ramp = (t: number) => Math.min(1, Math.max(0, t))
function originalSportsGrade(x: number, z: number) {
  if (x <= 454 || x >= 616 || z <= northWallZ(x) - 0.22 || z >= 130) return 0
  // The fine-grained shoulder covers the coarse ground mesh along the diagonal.
  // Keep its long triangles clear of the sidewalk and the foot of the wall.
  if (z > -70 && z <= standBank.fence && x <= standBank.curb) {
    // The last terrain column under the toe is at 473.4, the volleyball line at 474.5.
    const rampStart = Math.min(bankWallX(z) + 3.8 * ramp((z + 70) / 5), 473.45)
    return entry.rise * ramp((x - rampStart) / 1.05)
  }
  if (onBank(x, z)) {
    // Leave clearance for the detailed surface without lifting the charging apron.
    const run = x - bankWallX(z)
    // The terrain grid has diagonal spans of up to 5 units across the bend.
    if (run <= 5) {
      const verge = ramp((x - 454) / 7) * (1 - ramp((run - 1) / 4))
      return westApronLift(z) * verge
    }
    return Math.max(0, bankHeight(x, z) - plateau(x, z) - 0.27) * ramp((run - 5) / 3.2)
  }
  const main = ramp((x - entry.foot) / (entry.top - entry.foot))
  // Behind the curved NW rubble retaining wall (z <= -51), terrain steps cleanly up to court grade.
  // South of z = -51, terrain transitions smoothly to the grass bank behind the gray concrete wall.
  let north = 0
  if (z <= -33) {
    if (z <= nwWallCurve.westSouthZ) {
      const wallX = nwWallMinX(z)
      north = ramp((x - (wallX - 0.15)) / 1.35)
    } else {
      const foot = westSlopeFoot(z)
      // Ensure full court elevation is reached cleanly by x = 473.4 (west edge of volleyball apron)
      const crestX = Math.min(473.4, foot + 10.0)
      const t = ramp((x - foot) / Math.max(1.2, crestX - foot))
      north = t * t * (3 - 2 * t) * ramp((-z - 33) / 8)
    }
  }
  // South courts terrace steps up cleanly behind the x = 484 retaining wall strictly SOUTH of the z = 31.4..35.0 staircase.
  const south = ramp((x - 483.6) / 1.4) * ramp((z - 35.0) / 1.8)
  let h =
    entry.rise *
    Math.max(north, main, south) *
    ramp((616 - x) / 4) *
    ramp((z - northWallZ(x) + (x>=467.2 && x<courtBank.start ? -.035 : .27)) / .5) *
    ramp((123.6 - z) / 1.6)
  // Grandstand west apron: road & scooter bay stay low, then the lawn climbs smoothly behind the concrete wall.
  const slopeFoot = westSlopeFoot(z),
    crest = 493.2
  const onStairs = Math.abs(z) <= entry.half + 0.35 && x >= entry.foot - 0.2 && x <= entry.top + 0.4
  if (!onStairs && z >= -51.0 && z <= 35.5 && x > slopeFoot - 0.2 && x < crest + 1.4) {
    const along = ramp((z + 51.0) / 3.0) * ramp((35.5 - z) / 2.2)
    const rise = ramp((x - slopeFoot) / Math.max(1.5, crest - slopeFoot))
    const eased = rise * rise * (3 - 2 * rise)
    h = Math.max(h, entry.rise * eased * along)
  }
  // Never double-stack plateau(x, z) + sportsGrade(x, z) above the stadium floor (eliminates the 5.5 m hump at x = 484, z = 19..121).
  if (z >= -24 && z <= 121.5 && x < 493.5) {
    const p = plateau(x, z)
    if (p > 0.001) h = Math.min(h, Math.max(0, entry.rise - p))
  }
  // Notch through the north embankment for the stadium staircase (reference image–144923):
  // stepped cut below the treads, flanked by grass banks that climb back to the plateau.
  const sx = northEntry.x,
    sh = northEntry.half,
    foot = northEntry.foot,
    top = northEntry.top
  const dxS = Math.abs(x - sx)
  if (dxS <= sh + 3.4 && z >= foot - 3.6 && z <= top + 0.9) {
    const zt = ramp((z - (foot - 3.6)) / 3.1) * ramp((top + 0.9 - z) / 0.8)
    const tn = ramp((z - foot) / (top - foot))
    const floor =
      Math.max(0, northEntry.from + (northEntry.to - northEntry.from) * tn - 0.36) -
      (dxS <= sh + 0.1 ? 0.46 * ramp((-z - 79.85) / 1.35) : 0)
    const bank = ramp((dxS - (sh + 0.2)) / 2.8)
    const target = floor * (1 - bank) + h * bank
    h = h + (target - h) * zt
  }
  return h
}
export function sportsGrade(x:number,z:number) {
  // Keep coarse terrain below the recessed soil, including the stair cheek.
  if(onCourtBank(x)&&z>=courtBank.toe&&z<=courtBank.crest)
    return bankY(x,z)-.16-residenceGrade(x,z)
  const original=originalSportsGrade(x,z)
  if(x<537||x>639||z<-93||z>-65) return original
  const residence=residenceGrade(x,z)
  return eastDormTerrainY(x,z,original+residence)-residence
}
export function sportsWalk(x: number, z: number) {
  const lower=southCourtWalk(x,z);if(lower!==undefined)return lower
  // The retired high south apron never overrides the corrected road, gravel or wall foot.
  if(x>=484&&x<=southCourtEast&&z>southCourtEnd&&z<=123.6)return undefined
  const stand = standHeight(x, z)
  if (stand !== undefined) return floor + stand
  const s = southStair
  if (Math.abs(z - s.z) <= s.width / 2 && x >= 480.3 && x < 493.2) {
    if (x < s.start) return arcadeY + 0.04
    if (x >= s.end) return floor
    return southTread(Math.floor((x - s.start) / (s.end - s.start) * s.count))
  }
  if (z > -70 && z <= standBank.fence && x >= bankWallX(z) && x <= standBank.curb)
    return x >= courtEdgeX(z) ? floor : bankHeight(x, z)
  if (onBank(x, z) && x >= bankWallX(z)) return bankHeight(x, z)
  if (
    Math.abs(x - northEntry.x) <= northEntry.half &&
    z >= northEntry.foot &&
    z <= northEntry.top
  )
    return (
      northEntry.from +
      ((northEntry.to - northEntry.from) *
        Math.ceil(((z - northEntry.foot) / (northEntry.top - northEntry.foot)) * northEntry.steps)) /
        northEntry.steps
    )
  if (x >= 522 && x <= 536 && z >= -77.2 && z <= -64) return floor
  if (x >= entry.foot && x <= entry.top && Math.abs(z) <= entry.half)
    return (
      arcadeY +
      ((floor - arcadeY) * Math.ceil(((x - entry.foot) / (entry.top - entry.foot)) * entry.steps)) /
        entry.steps
    )
  if (x >= 462 && x <= 612 && z >= (x>=550?eastDormFenceZ(x):northFenceZ(x)) && z <= 122 && sportsGrade(x, z) === entry.rise)
    return floor
}

export function southTread(i: number) {
  const low = arcadeY + 0.04
  return low + (floor - low) * (i + 1) / southStair.count
}
