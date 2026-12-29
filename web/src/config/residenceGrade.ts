import { shopLine, shopBikes } from './shopLawn'
import { dormPublicStairTop } from './dormCollisionPlan'
import { bikeCourt, bikeFront } from './axisLevels'
import { northRoadEdge, corridorEdges, corridorY, westCorridorWalk, chongdeSouthGrade } from './northCurve'
import { bounds, sceneDorms, type Footprint } from './sitePlan'
import { dormBranch,dormBranchY,dormEastWalkY,dormJunctionZ,eastDormTerrainY,onDormEastWalk } from './eastDormPlan'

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
// Block 1 east gable. Local offsets from the end of the upper dormitory.
export const dormOneStair = { dx: 1.34, dz: -1.1, width: 1.42, run: 2.1, count: 6, landing: 0.88 }
export function stairRatio(s: ResidenceStair, d: number) {
  return 0.5 * (unit(d / s.run) + unit((d - s.run - s.landing) / s.run))
}
const unit = (t: number) => Math.min(1, Math.max(0, t))
const ramp = (v: number, a: number, b: number) => unit((v - a) / (b - a))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
// Chongde South Road falls from the west approach toward the east curve (reference image).
// The north stadium stair landing stays on the original 0.60 m datum.
export { chongdeSouthGrade } from './northCurve'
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
  // Dense survey-estimate breakpoints for the short west dorm roadway correction.
  438, 439.5, 440.5, 441, 441.5, 442.5, 443, 443.5, 445, 445.5, 446.15, 447.35, 448.5, 449, 450.4, 451.85, 452.6, 453.05, 453.1, 454.6, 457, 459.25, 460, 463.5, 465, 539.9, 542.15,
  ...Array.from({length:28},(_,i)=>(43535+i*40)/100),
  435.35,436.15,436.7,437.25,438.75,446.068,446.4,
].sort((a,b)=>a-b)
export const terraceZ = [
  -186.5, -185.5, -185, -184.8, -174, -173.5, -168, -166, -164, -161, -158, -156.5, -155, -154, -151, -148,
  -145, -139, -138.5, -132.15, -131.95, -130, -126, -123.05, -122.85, -121.5, -116.5, -114, -111.5, -109.25,
  -105.16, -105, -104.89, -104.5, -104, -103.13, -98.68, -98.65, -98.57, -91.5, -91, -87.6, -87.4, -87, -86.8, -85, -84.5,
  -82.08, -82, -81.5, -81.2, -80.2, -79.8, -77.2,
  ...Array.from({length:35},(_,i)=>-165+i*.97),
  -163.5,-162,-161,-148,-146,-134,-132,-130,-128.8,-126.2,-126,-124,-121.55,-121,-120,-118.2,-118,-117.35,-116.5,-116.0,-115.9,-115.2,-115,-114,-112,-111.5,-109.24,-109,-106,-105,-103,-100,-97,-95,-93.5,-92.8,-91.36,-91.3,-91.25,-90.8,
  ...Array.from({length:40},(_,i)=>-130+i),
  ...Array.from({length:44},(_,i)=>-158.3681666667+i*.5),
  -158.3681666667,-156.4,-155.14,-154.5,-153.86,-152.7,-152.06,-150.8,-136.75,
].sort((a,b)=>a-b)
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
// Integrate a continuously varying longitudinal slope with short linear
// acceleration/deceleration shoulders. The endpoints and tangents are exact,
// avoiding an abrupt vertical break at the two photographed junctions.
function easedGrade(s:number,a:number,b:number,y0:number,y1:number,d0:number,d1:number,edge:number) {
  const d=Math.min(b-a,Math.max(0,s-a)),length=b-a
  const mid=(y1-y0-edge*(d0+d1)/2)/(length-edge)
  if(d<edge)return y0+d0*d+(mid-d0)*d*d/(2*edge)
  if(d>length-edge){const r=length-d;return y1-d1*r-(mid-d1)*r*r/(2*edge)}
  return y0+edge*(d0+mid)/2+mid*(d-edge)
}
// Correct the excessive last rise of the #4/#5 courtyard (129–134s)
// without lowering the established #1/#2 parking platform. Model datums
// are fitted estimates: road walkY at z=-114 is 2.10; z=-130 stays 4.65.
const westSouthJunctionY=2.10
const westSouthEntryY=levels.upper*ramp(90.8,80.2,126)+footway
function correctedWestAxis(nz:number){
 const oldSlope=levels.upper/(126-80.2)
 if(nz<=114)return easedGrade(nz,90.8,114,westSouthEntryY,westSouthJunctionY,oldSlope,.06,2)
 // Keep the T-junction's northern arrival nearly level rather than
 // applying the uphill profile to one side of its driveway.
 if(nz<=116.5)return easedGrade(nz,114,116.5,westSouthJunctionY,2.22,.06,.08,.60)
 return easedGrade(nz,116.5,130,2.22,levels.upper+footway,.08,0,1.2)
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

  // In video 19–25 the lane is edged by an open sloped lawn, not the
  // former continuous vertical wall. Preserve both stair and short corner
  // walls by blending only outside x440, with smooth tapered ends.
  if(x>440 && x<446.15 && z>-126 && z<-91.25){
    const sm=(t:number)=>t*t*(3-2*t)
    const edgeWeight=sm(ramp(z,-126,-121))*(1-sm(ramp(z,-91.36,-91.25)))
    const slopeWeight=sm(ramp(x,440,446.15))
    const shoulder=mix(upper*cornerEdge,upper*roadRamp449,slopeWeight)
    westHeight=mix(westHeight,shoulder,edgeWeight)
  }

  const eastCol = ramp(x, 453, 465)
  let height = mix(westHeight, eastTerraceHeight(z), eastCol)
  // Video 00:34–01:25: the western dorm drive descends gradually by the
  // #5/#6 junction rather than the old abrupt 35% grade. Keep building
  // pads, the commercial deck and the #2/#3 courtyard datum untouched.
  // Levels are estimated from the footage + previous plan, not measured.
  if(x>438 && x<465 && z>-165 && z<-132) {
    const nz=-z,d=Math.max(0,Math.min(16,nz-132))
    // Integrated two-metre eased shoulders; constant grade through most
    // of the 16-unit slope so it is neither a step nor a steep sine bump.
    const travel=d<2?d*d/4:d>14?14-(16-d)**2/4:d-1
    const northEnd=mix(upper,middle,.83+.17*.5)
    const target=nz<=161?mix(upper,2.8285,travel/14):
      mix(2.8285,northEnd,ramp(nz,162,165)**3)
    const oldAxis=mix(upper,middle,nWest)
    const gentle=(v:number)=>v*v*(3-2*v)
    const side=gentle(ramp(x,438,445.5))*(1-ramp(x,453.1,465))
    height+=(target-oldAxis)*side
  }
  // The older model lifted the entire west tip of the 4/5 lane to 3.46 m,
  // so the right sidewalk appeared to fold upward. Keep the route around
  // two metres here, then distribute the genuine uphill climb over the
  // full approach to the original elevated parking deck at z=-130.
  const sm=(t:number)=>t*t*(3-2*t)
  if(x>440 && x<465 && z>-130 && z<-90.8){
    const nz=-z,oldAxis=levels.upper*roadRamp449
    const target=correctedWestAxis(nz)-footway
    // Use the actual west parking mouth. Its upper paved deck and
    // x436–440 stairs remain at 4.65 m; blend only the driveway width.
    const parkingNear=sm(ramp(nz,122,126.2))
    const westFade=sm(ramp(x,mix(440,446.15,parkingNear),mix(445.5,449,parkingNear)))
    height+=(target-oldAxis)*westFade*(1-ramp(x,453,465))
  }
  // A single cross section drives the westbound driveway AND its raised
  // north sidewalk/parking apron. Match the small crossfall, keep both
  // adjacent dorm foundations and their doors at the original height.
  if(x>451.85 && x<542.15 && z>-121.55 && z<-105) {
    const lane=mix(westSouthJunctionY-footway,eastLevels.eastCourtLane,ramp(x,451.85,465))
    // The first few metres fan gently into the z-gradient of the x449
    // axis. Its full width is untouched by the courtyard side slope.
    const t=Math.max(0,Math.min(8.15,x-451.85))
    const eased=t<.75?t*t/1.5:t>7.4?7.4-(8.15-t)**2/1.5:t-.375
    const axisBlend=1-eased/7.4
    const axisDeviation=correctedWestAxis(-z)-westSouthJunctionY
    // The slab footway outside the carriageway continues its adjacent
    // edge's cross section, rather than adopting the higher northbound
    // lane beyond the mouth. Blend this only in the grass corner.
    const edgeZ=Math.max(-116.5,Math.min(-111.5,z))
    const outside=correctedWestAxis(-z)-correctedWestAxis(-edgeZ)
    const section=lane+(axisDeviation-outside*sm(ramp(x,451.85,453.05)))*axisBlend-.014*Math.abs(z+114)*(1-axisBlend)
    const eastFade=1-sm(ramp(x,539.9,542.15))
    const zMix=sm(ramp(z,-121.55,-118.2))*(1-sm(ramp(z,-109.24,-105)))
    height=mix(height,section,zMix*eastFade)
  }
  if (x >= 462 && x <= 624 && z <= northRoadEdge(x) + 0.2 && z >= -86.95) {
    const along = ramp(z, -86.95, -86.35) * ramp(northRoadEdge(x) + 0.2 - z, 0, 0.4)
    height = mix(height, chongdeSouthGrade(x), along)
  }
  // 42.5–45.5s / orthophoto: the small side path actually crosses this
  // grass strip toward Dorm #2's EAST-side footway, not the -161 road.
  // The profile is confined to the surveyed-plan narrow path envelope.
  // Do not lower the #2 footing x<=435 or the upper parking deck.
  const footNorth=-158.3681666667,footSouth=-136.75
  const footGround=(v:number)=>mix(2.8285,4.53,ramp(v,footNorth,footSouth))
  if(z>=footNorth&&z<=footSouth&&x>435.35&&x<438.75){
    const w=sm(ramp(x,435.35,436.15))*(1-sm(ramp(x,437.25,438.75)))
    height=mix(height,footGround(z),w)
  }
  if(x>435.35&&x<446.40&&z>-156.4&&z<-150.8){
    const t=ramp(x,436.7,446.068),cz=mix(-154.5,-152.7,t)
    const w=sm(ramp(x,435.35,436.15))*(1-sm(ramp(x,446.068,446.4)))*(1-sm(ramp(Math.abs(z-cz),.64,1.6)))
    height=mix(height,mix(footGround(z),2.8285,t),w)
  }
  const natural=height*(1-ramp(x,625,635))
  // The loop shoulder already fades out to the east, but its old coarse
  // terrace would reappear through the asphalt for ~5 m near station 626.
  if (x>=616 && x<=639) {
    const e=corridorEdges(x), edgeDistance=Math.max(e.dorm-z,z-e.court,0)
    if(edgeDistance<1.45) {
      const cut=Math.min(natural,corridorY(x,z)-.165)
      return mix(natural,cut,ramp(x,616,621)*(1-ramp(edgeDistance,.15,1.45)))
    }
  }
  return natural
}
// The avenue turns from a 1:14 to a 7:23 heading at the stadium.
// Start each pavement where it touches the existing paved area on that side.
const shopEdge = shopLine.apron
const westHalf = 3.7 * Math.hypot(1, 1 / 14)

const ease = (v: number, a: number, b: number) => {
  const t = ramp(v, a, b)
  return t * t * (3 - 2 * t)
}
// A quadratic fillet keeps the entire inside corner on the asphalt.
function fillet(a: number, b: number, width: number) {
  const d = Math.max(0, width - Math.abs(a - b))
  return Math.max(a, b) + d * d / (4 * width)
}
// Keep the bicycle court and the zebra crossing fixed while opening the lawn.
export const stadiumApproach = (x: number) =>
  -89 + (x - 426) * 7 / 23 + 2.75 * ease(x, 403, 423) * (1 - ease(x, 425, 441.5))
const approachHalf = (x: number) =>
  3.7 * Math.hypot(1, (stadiumApproach(x+.01) - stadiumApproach(x-.01)) / .02)
const southKerb = (x: number) => stadiumApproach(x) + approachHalf(x)
export const shopStart = 403 + 14 * (shopEdge + 96 + westHalf)
export const courtStart = bikeCourt.east
const courtInset = southKerb(courtStart) - bikeFront(courtStart)
export function approachSection(x: number, shops: boolean) {
  const eastHalf = approachHalf(x)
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

export const lawnBack = (x: number) => approachSection(x, true).back
export const lawnFront = (x: number) => x <= shopLine.east ? shopEdge : -98.7
export const lawnStart = 404.4
export const lawnEnd = 436.19
export function lawnHeight(x: number, z: number) {
  const front = lawnFront(x)
  const { back, y } = approachSection(x, true)
  return mix(shopLine.y, y, ramp(z, front, Math.max(front+.001, back)))
}
export const lawnTrees = [413, 416.7, 419.55, 424.2, 432.4, 435.1].map(x => ({x, z: lawnBack(x)-.85}))
const mapX = 426.56
export const lawnMap = {x: mapX, z: lawnBack(mapX)-.67,
  yaw: -Math.atan(lawnBack(mapX+.5)-lawnBack(mapX-.5))}
export const belowDeck = (eyeY: number) => eyeY < levels.upper
export function residenceWalk(x: number, z: number, eyeY = Infinity): number | undefined {
  // The actual north lip of the raised parking deck is z=-136.75.
  // Do not apply the previous coarse -137 deck cutoff to the narrow
  // newly surveyed #2 side walk before it has reached that lip.
  if(x>=436.22&&x<=437.18&&z>=-158.3681666667&&z<-136.75)
    return residenceGrade(x,z)+footway

  // East end of Dorm #1: upper passage remains at mall.deck while the
  // photo-fitted short flight leads to its cantilevered landing.
  if (eyeY >= 5.8) {
    const one = dormOneStair
    const [cx, cz, width] = sceneDorms[1]
    const endX = cx + width / 2, startZ = cz + one.dz
    if (x >= endX && x <= endX + 2.7 && z >= startZ && z <= startZ + 5)
      return levels.upper + one.landing
    if (Math.abs(x - endX - one.dx) <= one.width / 2 && z >= startZ - one.run && z < startZ) {
      const i = Math.min(one.count, 1 + Math.floor((startZ - z) * one.count / one.run))
      return levels.upper + mix(one.landing, footway, i / one.count)
    }
  }
  for (const s of residenceStairs) {
    const east = s.axis === 'east',
      d = east ? x - s.x : s.z - z
    if (d >= 0 && d <= s.run * 2 + s.landing && Math.abs(east ? z - s.z : x - s.x) <= s.width / 2)
      return dormPublicStairTop(s, d)
  }
  if (x >= 359 && x <= mall.end && Math.abs(z - mall.z) <= mall.half && (x < 375 || belowDeck(eyeY)))
    return mall.floor
  if (x >= 375 && x <= 446 && z >= -137 && z <= -121) return mall.deck
  if (x >= 344 && x < 375 && z >= -169 && z <= -102) return footway
  if (x >= shopLine.west && x <= shopLine.east && z >= shopLine.face && z <= shopEdge) return shopLine.y
  if (x >= lawnStart && x <= lawnEnd && z >= lawnFront(x) && z <= lawnBack(x)) return lawnHeight(x,z)
  if (x >= shopStart && x <= lawnEnd && z >= shopEdge && z < -80.2) {
    const shops = z < stadiumApproach(x)
    if (shops || x >= courtStart) {
      const { edge, back, y } = approachSection(x, shops)
      if (shops ? z >= back && z <= edge : z >= edge && z <= back) return y
    }
  }
  // Walking and the visible asphalt share the same crown; include the east
  // bend, which leaves the rectangular dorm-terrace region near the track.
  const corridor = westCorridorWalk(x,z)
  if(corridor !== undefined) return corridor
  // The original straight x=545 driveway ends exactly at the new shared
  // asphalt road. Its final few metres use the same support height as the
  // visible paving, including the small transition off the courtyard lawn.
  if(x>=dormBranch.west && x<=dormBranch.east && z>=dormJunctionZ(x)-3 && z<dormJunctionZ(x))
    return dormBranchY(x,z,eastDormTerrainY(x,z,residenceGrade(x,z)))
  if(onDormEastWalk(x,z)) return dormEastWalkY(x,z,eastDormTerrainY(x,z,residenceGrade(x,z)))
  // Hand off the north stadium staircase footprint to sportsWalk seamlessly
  if (Math.abs(x - 529) <= 5.5 && z >= -81.2) return undefined
  // The north footway beside the westbound #4/#5 courtyard is elevated over its drive.
  if(x>=453.05 && x<=539.9 && z>=-118.2 && z<=-116.5) return residenceGrade(x,z)+.225
  if (x >= 375 && x <= 643 && z >= -211 && z <= -80.2) return residenceGrade(x, z) + footway
}
export const residenceWalls: Footprint[] = [
  [374.92, -174.4, 0.27, 21.2],
  [374.92, -155.6, 0.27, 5.2],
  [372.28, -163.89, 5.44, 0.18],
  [372.28, -158.11, 5.44, 0.18],
  [405,-185.31,60,.72],
  // Photo-aligned sorting stations and electrical cabinets outside the carriageway.
  [427.4,-186.45,6.02,.83],
  [442.8,-185.66,5.12,.83],
  [535.1,-190.18,5.72,.83],
  [501.1,-202.3,1.44,1.84],
  [502.7,-202.3,1.33,1.84],
  [465,-143.91,4.84,.79],
  [459.7,-173,2.99,1.22],
  [465.47,-165.8,1.14,4.18],
  [427.47,-201.15,1.03,3.12],
  ...[499.12,504.40,509.68,514.96,520.24,525.52,530.80].map((x):Footprint=>[x,-154.95,.35,.36]),
  ...[425.18,428.12,395.18,398.12].flatMap(x=>[-.575,.575].map((v):Footprint=>[x,-154.56+v,.091,.091])),

  [(shopLine.west + shopLine.east)/2, shopLine.face-.26, shopLine.east-shopLine.west, .94],
  [433.9, -104.42, .3, .56],
  [435.13, -103.94, 2.16, 1.54],
  // East end of #1: ground-level equipment room, real platform edge
  // rails / columns and stair side rails. Keep x438 promenade open.
  [436,-107.45,2.12,3.23],
  [437.625,-111.6,.15,5.0],
  [436.35,-109.17,2.70,.14],
  [437.22,-113.48,.35,.35],
  [437.22,-109.70,.35,.35],
  [435.67,-115.15,.044,2.10],
  [437.01,-115.15,.044,2.10],
  [434.63, -102.1, 1.5, .65],
  [lawnMap.x+1.01,lawnMap.z,.11,.11],
  [417.65,lawnBack(417.65)-.48,.16,.16],
  [lawnMap.x, lawnMap.z, 1.68, .18, lawnMap.yaw],
  ...lawnTrees.map(({x,z}):Footprint => [x,z,.32,.32]),
  ...shopBikes.map(({x,z,yaw}):Footprint => [x,z,.63,1.5,yaw]),
  [439.84, -94.9, 0.5, 7.5],
  [442.23, -91.25, 4.98, 0.5],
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
