import type { Footprint } from './sitePlan'
// Shared south campus road contract fitted to video A/B and orthophoto 18.
// All survey-plan dimensions are estimated; horizontal unit is 1.2 metres.
export const gymSouthRoadCenter = 117
export const gymSouthRoadHalf = 3.2
export const gymSouthRoadNorth = gymSouthRoadCenter - gymSouthRoadHalf
export const gymSouthRoadSouth = gymSouthRoadCenter + gymSouthRoadHalf
export const gymSouthRoadWest = 378
export const gymSouthRoadSeam = 484.5
export const gymSouthRoadEast = 545.5
export const gymSouthRoadLift = .105
export const gymSouthTeeX = 403
export const gymSouthWallZ = 121.75
export const gymSouthTeeHalf = 5.8
export const gymSouthSpeedBumps = [466.5, 411] as const
export const gymSouthWallRuns: [number,number][] = [[378,395.35],[410.65,484.5]]
export const gymSouthLampXs = [396.5,413,429.5,446,462.5]
export const gymSouthWallPierXs = Array.from({length:30},(_,i)=>gymSouthRoadSeam-5*(i+1))
  .filter(x=>gymSouthWallRuns.some(([a,b])=>x>=a+.3&&x<=b-.28))
export const gymSouthWallTreePlan = gymSouthWallRuns.flatMap(([a,b])=>
  Array.from({length:Math.max(0,Math.ceil((b-a-3)/5.3))},(_,i)=>a+1.6+i*5.3)
    .filter(x=>x<b-1.4).map(x=>({x:x+.33*Math.sin(x*1.31),z:gymSouthWallZ-.73,base:x})))
export const gymSouthWallObstacles:Footprint[]=[
 ...gymSouthWallRuns.map(([a,b]):Footprint=>[(a+b)/2,gymSouthWallZ,b-a,.26]),
 ...gymSouthWallPierXs.map((x):Footprint=>[x,gymSouthWallZ,.47,.46]),
 ...gymSouthWallTreePlan.map(({x,z}):Footprint=>[x,z,.21,.21]),
 ...gymSouthLampXs.map((x):Footprint=>[x,gymSouthRoadNorth-.38,.20,.20]),
]
// The original gym/platform floor is kept; the new road moves south to the
// surveyed straight alignment without inheriting the old terrain cliff.
const profile: [number,number][] = [
  [316,2.03],[325,2.065],[415,2.065],[422.5,1.965],[426,1.825],
  [430,1.665],[434,1.505],[440,1.265],[445,1.151],[460,.982],
  [470,.870],[477,.825],[480,.825],[484.5,.60],[500,.115],[545.5,.115],
]
const unit = (v:number)=>Math.max(0,Math.min(1,v))
const mix = (a:number,b:number,t:number)=>a+(b-a)*t
const smooth = (v:number)=>{ const t=unit(v);return t*t*(3-2*t) }
function gradeBase(x:number) {
  if(x<=profile[0][0])return profile[0][1]
  for(let i=1;i<profile.length;i++){
    const [x1,y1]=profile[i]
    if(x<=x1){const [x0,y0]=profile[i-1];return mix(y0,y1,(x-x0)/(x1-x0))}
  }
  return profile[profile.length-1][1]
}
export function gymSouthRoadY(x:number,z=gymSouthRoadCenter) {
  return gradeBase(x)-.018*(z-gymSouthRoadCenter)
}
export const eastGravelWest=484.0
export const eastGravelEast=545.2
export const eastGravelNorth=110.36
export const eastGravelSouth=gymSouthRoadNorth
export function eastGravelY(x:number,z:number){
 return mix(gymSouthRoadY(x,eastGravelSouth),.30,unit((eastGravelSouth-z)/(eastGravelSouth-eastGravelNorth)))
}
export function eastGravelWalk(x:number,z:number):number|undefined{
 if(x>=eastGravelWest&&x<=eastGravelEast&&z>=eastGravelNorth&&z<=eastGravelSouth)return eastGravelY(x,z)
}
export function eastGravelGround(x:number,z:number,old:number){
 const w=smooth((x-(eastGravelWest-.16))/.16)*(1-smooth((x-eastGravelEast)/.65))
 const h=smooth((z-(eastGravelNorth-.16))/.16)*(1-smooth((z-eastGravelSouth)/.12))
 return mix(old,eastGravelY(x,z)-.105,w*h)
}
// The short photographed apron visible beyond the east gate. Leave the
// court fence and gate itself in place; only blend the original abrupt turf.
export const eastGateApronWest=545.5
export const eastGateApronEast=550
export const gateApronNorth=(x:number)=>gymSouthRoadNorth+.20*smooth((x-eastGateApronWest)/.7)
export const gateApronSouth=(x:number)=>gymSouthRoadSouth-.20*smooth((x-eastGateApronWest)/.7)
export function gateApronY(x:number,z:number){
 return gymSouthRoadY(eastGateApronWest,z)+.03*smooth((x-eastGateApronWest)/4.5)
}
export function eastGateApronWalk(x:number,z:number):number|undefined{
 if(x>=eastGateApronWest&&x<=eastGateApronEast&&z>=gateApronNorth(x)&&z<=gateApronSouth(x))return gateApronY(x,z)
}
export function eastGateApronGround(x:number,z:number,old:number){
 // Strict local limits: the real apron ends at x550 and only the next
 // three units transition back to the original wooded ground.
 if(x<eastGateApronWest||x>553||z<gymSouthRoadNorth||z>gymSouthRoadSouth)return old
 const w=1-smooth((x-eastGateApronEast)/3)
 const h=(1-smooth((gateApronNorth(x)-z)/.20))*(1-smooth((z-gateApronSouth(x))/.20))
 return mix(old,gateApronY(x,z)-gymSouthRoadLift,w*h)
}
export const descentTop = gymSouthRoadSouth
export const descentBottom = 195
const curveEnd = 165
// Surveyed T is at x403. The curve becomes tangent to the established
// x383 descent before the gantry z166; valley apron and #18 stay untouched.
export function descentCenterX(z:number) {
  return mix(gymSouthTeeX,383,smooth((z-descentTop)/(curveEnd-descentTop)))
}
export const descentRoadHalf = 3.9
export const descentWalkHalf = 5.75
export const descentCurveEnd = curveEnd
// Offset scaled in the horizontal cross-section to preserve perpendicular
// clearance as the descent bends west, then ease into the original x383.
function descentScale(z:number) {
  const t=unit((z-descentTop)/(curveEnd-descentTop))
  const d=-20*6*t*(1-t)/(curveEnd-descentTop)
  return Math.sqrt(1+d*d)
}
export function descentOffsetX(z:number,offset:number) {
  return descentCenterX(z)+offset*descentScale(z)
}
export function descentRoadHalfAt(z:number){
  return descentRoadHalf*descentScale(z)+(gymSouthTeeHalf-descentRoadHalf)*(1-smooth((z-descentTop)/3.8))
}
export function descentWalkHalfAt(z:number){
  return descentRoadHalfAt(z)+(descentWalkHalf-descentRoadHalf)*descentScale(z)
}
const descentStartY = gymSouthRoadY(gymSouthTeeX,descentTop)
// Retain exact original lower valley grade from the 166 gantry onward.
const oldDropPerPlan=11.5/80
const oldRoadY=(z:number)=>.09-11.5*unit((z-115)/80)
const endY=oldRoadY(curveEnd)
export function descentRoadY(z:number) {
  if(z<=descentTop)return descentStartY
  if(z>=curveEnd)return oldRoadY(z)
  const s=z-descentTop,L=curveEnd-descentTop,e=2.5,f=3
  const d=(descentStartY-endY-oldDropPerPlan*f/2)/(L-(e+f)/2)
  if(s<e)return descentStartY-d*s*s/(2*e)
  if(s<=L-f)return descentStartY-d*(s-e/2)
  const v=s-(L-f),at=descentStartY-d*(L-f-e/2)
  return at-d*v+(d-oldDropPerPlan)*v*v/(2*f)
}
export function descentFootY(x:number,z:number){
  const d=Math.abs(x-descentCenterX(z)),half=descentRoadHalfAt(z)
  const lift=mix(.135,.03,smooth((z-descentTop)/(curveEnd-descentTop)))
  return descentRoadY(z)+lift*unit((d-half)/.5)
}
export function southCampusRoadWalk(x:number,z:number):number|undefined {
  if(x>=gymSouthRoadWest&&x<=gymSouthRoadEast&&z>=gymSouthRoadNorth&&z<=gymSouthRoadSouth)
    return gymSouthRoadY(x,z)
  if(z>descentTop&&z<=descentBottom&&Math.abs(x-descentCenterX(z))<=descentWalkHalfAt(z)) {
    return descentFootY(x,z)
  }
  return undefined
}
export function southCampusRoadGround(x:number,z:number,old:number) {
  // Road shoulders stay flush with one continuous earth surface, not overlays.
  // The northern frontage is left for the individual parking/court contract.
  const xw=smooth((x-(gymSouthRoadWest-2.5))/2.5)*(1-smooth((x-gymSouthRoadEast)/2.5))
  const zw=smooth((z-(gymSouthRoadNorth-3.0))/3.0)*(1-smooth((z-122.1)/6.0))
  let y=mix(old,gymSouthRoadY(x,z)-gymSouthRoadLift,xw*zw)
  if(z>=descentTop&&z<=curveEnd){
    const d=Math.abs(x-descentCenterX(z))
    const half=descentWalkHalfAt(z)
    const shoulder=1-smooth((d-half)/(12-half))
    const footY=descentRoadY(z)-mix(gymSouthRoadLift,.09,smooth((z-descentTop)/(curveEnd-descentTop)))
    // Fade to the original basin exactly at the downstream contract.
    const endFade=1-smooth((z-(curveEnd-6))/6)
    y=mix(y,footY,shoulder*endFade)
  }
  return y
}
// Survey breaks sampled by the tile builder; decimal arithmetic is rounded
// before Float32 packing to prevent coincident-but-distinct terrain vertices.
export const southCampusRoadTerrainX=[
  eastGravelWest-.16,eastGravelWest,eastGravelEast,eastGravelEast+.65,
  eastGateApronWest,eastGateApronWest+.7,548,549,eastGateApronEast,551,552,553,
  ...profile.map(([x])=>x),gymSouthTeeX-12,gymSouthTeeX-5.8,gymSouthTeeX,gymSouthTeeX+5.8,gymSouthTeeX+12,
  ...Array.from({length:117},(_,i)=>(31000+i*202)/100),
]
export const southCampusRoadTerrainZ=[
  eastGravelNorth-.16,eastGravelNorth,eastGravelSouth,
  gymSouthRoadNorth+.2,gymSouthRoadSouth-.2,
  gymSouthRoadNorth-3,gymSouthRoadNorth,gymSouthRoadCenter,gymSouthRoadSouth,122.1,128.1,
  ...Array.from({length:48},(_,i)=>(11000+i*200)/100),
  descentTop+2.4,descentBottom-2.4,descentBottom,
]

