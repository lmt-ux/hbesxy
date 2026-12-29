import { arcadeY, shoreGrade } from '../../config/axisLevels'
import { sportsGrade, westRoadX } from '../../config/sportsPlan'
import type { Footprint, Point } from '../../config/sitePlan'

const clamp=(t:number)=>Math.max(0,Math.min(1,t))
function blend(a:number,b:number,t:number){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

// Align the top nosing to the built plaza and the bottom landing to the
// photographed roadside forecourt. Dimensions are a fit to the video, not a survey.
export const stadiumVergeStair={x:460.15,half:1.55,foot:-24,stepStart:-22.55,crest:-19.5,lowerY:1.24,upperY:arcadeY,steps:6}
const v=stadiumVergeStair
export const stadiumVergeTree:Point=[464.92,-21.02]
export const stadiumVergeObstacles:Footprint[]=[
 ...[-1,1].map(s=>[v.x+s*(v.half+.14),(v.foot+v.crest)/2,.28,v.crest-v.foot] as Footprint),
 [...stadiumVergeTree,.38,.38],
]
// Shared surveyed-street edge; keep both meshes on this line so the join is
// not a disconnected rectangle ending in grass, or a cover over the sidewalk.
export function stadiumSidewalkBackX(z:number){
 const grade=(westRoadX(z+.25)-westRoadX(z-.25))/.5
 return westRoadX(z)-(3.7+2.15)*Math.hypot(1,grade)
}
// Continue the existing parking lane with two parallel straight edges.
// The original 6.55 plan-unit width is retained all the way to the road,
// which has a diagonal termination at the existing sidewalk.
export const stadiumLaneStart=432
export function lowerNorth(_x:number){return -30.55}
export function lowerSouth(_x:number){return v.foot}
export function withinStadiumVergeApron(x:number,z:number){
 return x>=stadiumLaneStart&&x<=stadiumSidewalkBackX(z)+.014&&z>=lowerNorth(x)-.0001&&z<=lowerSouth(x)+.0001
}
const groundAtRoad=(z:number)=>shoreGrade(472,z)+sportsGrade(472,z)
export function stadiumVergeApronHeight(x:number,z:number){
 // Near the parking return the original lane is +.12; the landing is flat
 // across the stair's entire width (never tip it up into a single vertex).
 const fall=.004*(z-v.foot)*blend(444,454,x)
 const approach=mix(.12,v.lowerY,blend(444,457.5,x))+fall
 const road=groundAtRoad(z)+.225
 return mix(approach,road,blend(v.x+v.half+.30,stadiumSidewalkBackX(z),x))
}
export const stadiumVergeTread=(i:number)=>mix(v.lowerY,v.upperY,clamp(i/v.steps))
export const treadRun=(v.crest-v.stepStart-.34)/v.steps
export const stadiumVergeTerrainX=[432,438,444,447.5,451.5,454.5,457.5,v.x-v.half-.40,v.x-v.half,v.x,v.x+v.half,v.x+v.half+.40,463.8,465,466.6]
export const stadiumVergeTerrainZ=[-33,-31,-30.55,-29.25,-28,-26,-24.5,v.foot,-23.55,-23.05,v.stepStart-0.04,v.stepStart,v.stepStart+1.1,v.crest-.95,v.crest-.34,v.crest]

// Regrade the ENTIRE two shoulders to the same cross-section as the tread
// void and apron. Bury the paved layers continuously; tie back to existing
// grade at the roadside, parking threshold, unaltered plaza and broad lawn.
export function stadiumVergeGroundCut(x:number,z:number,old:number) {
 if(x<=431.8||z<=-33.45||z>=v.crest||x>=stadiumSidewalkBackX(z)+.06) return old
 const south=lowerSouth(x), north=lowerNorth(x),base=stadiumVergeApronHeight(x,Math.min(z,south))
 const atToe=base-.17, f=clamp((z-south)/(v.crest-south))
 const turf=mix(atToe,v.upperY-.14,f)
 const walkBase=v.lowerY+(v.upperY-v.lowerY)*clamp((z-v.stepStart)/(v.steps*treadRun))-.13
 const inSlot=(1-blend(v.half+.10,v.half+.40,Math.abs(x-v.x)))*blend(v.foot-.25,v.foot,z)
 const bank=z<=south?base-.17:mix(turf,Math.min(turf,walkBase),inSlot)
 const shoulder=blend(north-3,north-.25,z)*blend(431.8,434.5,x)*(1-blend(stadiumSidewalkBackX(z)-.9,stadiumSidewalkBackX(z)+.025,x))
 return mix(old,bank,shoulder)
}
export function stadiumVergeWalk(x:number,z:number,_ground?:(x:number,z:number)=>number) {
 if(Math.abs(x-v.x)<=v.half&&z>=v.foot&&z<=v.crest){
  return stadiumVergeTread(Math.ceil((z-v.stepStart)/treadRun-1e-7))
 }
 if(withinStadiumVergeApron(x,z))return stadiumVergeApronHeight(x,z)
 // The pavement and roadside walk are flush; don't fall to the default
 // grass-walking offset immediately across their shared edge.
 if(z>=lowerNorth(x)&&z<=v.foot&&x>=stadiumSidewalkBackX(z)&&x<=stadiumSidewalkBackX(z)+2.13){return groundAtRoad(z)+.225}
 return undefined
}
