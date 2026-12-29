// Fit to 48.8–89.8 s of the December container-plaza reference. The original
// upper-deck footprint, lightwell, stair and all heights stay authoritative.
import { terrace, tower, upperShops } from '../../../config/marketPlan'
import type { Point } from '../../../config/sitePlan'

export type UpperCafe = { table: Point; mast: Point; chairAngles: readonly number[]; color: string }
export const upperCafeLayout: UpperCafe[] = [
  // 68–82 s: southern gallery facing east, two seats/parasols in front of tower.
  { table: [227.85,-115.45], mast: [227.85,-113.96], chairAngles:[Math.PI/2,Math.PI,-Math.PI/2], color:'#165fa0' },
  { table: [231.02,-115.45], mast: [231.02,-113.96], chairAngles:[Math.PI/2,Math.PI,-Math.PI/2], color:'#173b86' },
  // 82.75–88 s: continuous left turn, past the white/blue pod, into an open
  // eastern bridge area. Do not place a table in the narrow east side passage.
  { table: [238.03,-127.75], mast: [239.55,-127.75], chairAngles:[0,Math.PI,-Math.PI/2], color:'#1765a8' },
  { table: [238.03,-130.88], mast: [239.55,-130.88], chairAngles:[0,Math.PI,-Math.PI/2], color:'#1762a3' },
]
export const upperSoloChair = { point:[221.8,-114.85] as Point, yaw:-.14 }
export const cafeDimensions = { radius:1.48, poleBase:.66, seatRadius:.81, height:2.71, chairW:.48, chairD:.52, tableD:.88 }
export function upperCafeChairs(cafe:UpperCafe) {
  return cafe.chairAngles.map(yaw => ({ x:cafe.table[0]+Math.sin(yaw)*cafeDimensions.seatRadius,
    z:cafe.table[1]+Math.cos(yaw)*cafeDimensions.seatRadius,yaw }))
}
// The exposed west face itself is fixed; only the placement/proportion of its
// apertures is photographic. The painted pod panel fits its existing east face.
export const upperTowerWest = tower[0]-tower[2]/2
export const upperTowerWindows = [
 { z:tower[1], y:10.30, w:3.68, h:1.55 },
 { z:tower[1]-1.14, y:8.45, w:1.28, h:1.39 },
]
export const upperTowerDoor = { z:tower[1]+1.45, y:terrace.y+1.12, w:1.26, h:2.24 }
const [px,pz,pw,pd]=upperShops[3]
export const upperBluePanel = { x:px+pw/2+.075, z0:pz-pd/2+.06,
  z1:Math.min(pz+pd/2-.06,tower[1]-tower[3]/2-.05), bottom:terrace.y, blueHeight:1.32, smoothTop:terrace.y+2.78 }
// Furniture occupies rail-side pockets; these two 1.2-plan clear lanes are
// sampled before/after using the original upper geometry and collision masks.
export const upperClearLanes = [
  { x0:211.0,x1:230.6,z0:-118.25,z1:-117.05 },
  { x0:234.6,x1:235.8,z0:-132.38,z1:-125.6 },
]
