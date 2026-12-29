import { gymSouthRoadNorth, gymSouthRoadY } from './southCampusRoadPlan'
import type { Footprint } from './sitePlan'

type Rect={x0:number,x1:number,z0:number,z1:number}
export const gymFrontageWalk:Rect={x0:394.5,x1:471.1,z0:111.7,z1:gymSouthRoadNorth}
export const gymEastParking:Rect={x0:446.5,x1:464.0,z0:107.7,z1:111.7}
export const gymWestParking:Rect={x0:407.5,x1:422.5,z0:107.7,z1:111.7}
export const gymCourtyard:Rect={x0:426.3,x1:442.1,z0:101,z1:104.15}
export const gymEntryRamp={z0:104.15,z1:111.7,x0:431.1,x1:436.9,shift:3.8}
export const gymCourtyardY=1.22
export const gymFrontagePlants:Rect[]=[
 {x0:400.5,x1:407.2,z0:103.9,z1:111.7},
 {x0:422.65,x1:426.3,z0:103.9,z1:111.7},
 {x0:442.1,x1:446.5,z0:104.35,z1:111.7},
 {x0:446.5,x1:460.85,z0:103.35,z1:107.7},
 {x0:464.0,x1:470.7,z0:106.2,z1:111.7},
]
export const gymFrontageCarPlan=[
 {x:450.25,z:109.70,yaw:Math.PI+.04,color:'#323941'},
 {x:452.75,z:109.70,yaw:0.025,color:'#dedfd9'},
 {x:455.25,z:109.70,yaw:Math.PI-.035,color:'#f1f1eb'},
 // Preserve the two existing western cars; only align to the same new parking plane.
 {x:418.2,z:109.70,yaw:Math.PI,color:'#f0efea'},
 {x:412.2,z:109.70,yaw:0,color:'#2b3036'},
]
export const gymFrontageTreePlan=[
 {x:444.35,z:109.3,height:7.35,spread:3.3,seed:414},
 {x:464.85,z:109.7,height:6.65,spread:3.0,seed:473},
 {x:468.40,z:108.15,height:6.4,spread:2.9,seed:710},
 {x:424.35,z:109.3,height:7.0,spread:3.3,seed:205},
 {x:403.80,z:109.15,height:7.2,spread:3.3,seed:113},
]
export const gymFrontageHydrant={x:465.20,z:111.00}
export const gymEquipment={x:443.75,z:102.92,w:1.35,d:.82}
export const gymBin={x:441.5,z:103.4,w:.70,d:.47}
const unit=(t:number)=>Math.max(0,Math.min(1,t))
const smooth=(t:number)=>{const q=unit(t);return q*q*(3-2*q)}
const has=(r:Rect,x:number,z:number)=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1
// North edge of the main road is a shared datum; the 1.3cm/m crossfall
// across paving drains outward to the curb without steepening stall floors.
export function gymFrontageY(x:number,z:number) {
 return gymSouthRoadY(x,gymSouthRoadNorth)+.135+.012*(gymSouthRoadNorth-z)
}
export function gymEntryRampBounds(z:number){
 const t=unit((z-gymEntryRamp.z0)/(gymEntryRamp.z1-gymEntryRamp.z0))
 return {x0:gymEntryRamp.x0+gymEntryRamp.shift*t,x1:gymEntryRamp.x1+gymEntryRamp.shift*t,t}
}
export function gymEntryRampY(x:number,z:number){
 const {t}=gymEntryRampBounds(z),endX=x+gymEntryRamp.shift*(1-t)
 return gymCourtyardY+(gymFrontageY(endX,gymEntryRamp.z1)-gymCourtyardY)*t
}
// The filmed apron is paved across its full width, not a grass wedge on either
// side of the accessible ramp. Crossfall tapers into the original ramp without
// changing the door threshold, shared sidewalk or the tested central slope.
export function gymEntrySideApronY(x:number,z:number){
 const b=gymEntryRampBounds(z)
 const left=x<=(b.x0+b.x1)/2,sideX=left?gymCourtyard.x0:gymCourtyard.x1,edgeX=left?b.x0:b.x1
 const edgeY=gymEntryRampY(edgeX,z)
 const outerY=gymCourtyardY+(gymFrontageY(sideX,gymEntryRamp.z1)-gymCourtyardY)*b.t
 const t=unit((x-sideX)/(edgeX-sideX))
 return outerY+(edgeY-outerY)*t
}
export function gymFrontageBedY(x:number,z:number){return gymFrontageY(x,z)+.035}
export function gymFrontageWalkY(x:number,z:number):number|undefined{
 if(has(gymCourtyard,x,z))return gymCourtyardY
 if(z>=gymEntryRamp.z0&&z<=gymEntryRamp.z1){
  const b=gymEntryRampBounds(z)
  if(x>=b.x0&&x<=b.x1)return gymEntryRampY(x,z)
  if(x>=gymCourtyard.x0&&x<=gymCourtyard.x1)return gymEntrySideApronY(x,z)
 }
 if(has(gymFrontageWalk,x,z)||has(gymEastParking,x,z)||has(gymWestParking,x,z))return gymFrontageY(x,z)
}
function rectMargin(r:Rect,x:number,z:number){
 return Math.max(r.x0-x,x-r.x1,r.z0-z,z-r.z1,0)
}
// Only excavate/seat the filmed door apron, ramp, sidewalk, parking and
// planted pockets. The sports ground and gym building stay untouched.
export function gymFrontageTerrainY(x:number,z:number,old:number){
 if(x<394.0||x>471.3||z<101||z>gymSouthRoadNorth)return old
 const walk=gymFrontageWalkY(x,z)
 if(walk!==undefined)return walk-.11
 for(const b of gymFrontagePlants)if(has(b,x,z))return gymFrontageBedY(x,z)-.07
 if(z>=gymEntryRamp.z0-.22&&z<=gymEntryRamp.z1){
  const {x0,x1}=gymEntryRampBounds(z),d=Math.max(x0-x,x-x1,0)
  // A narrow 0.35-plan shoulder below the ramp edge stops coarse
  // terrain triangles from clipping the oblique paved strip.
  if(d<.79){
   const t=smooth(1-(d-.35)/.44),base=gymEntryRampY(Math.min(x1,Math.max(x0,x)),z)-.11
   return old+(Math.min(old,base)-old)*t
  }
 }
 const d=rectMargin(gymCourtyard,x,z)
 if(d<.32)return old+(Math.min(old,gymCourtyardY-.11)-old)*smooth(1-d/.32)
 return old
}
export const gymFrontageTerrainX=[
 394.5,400.5,407.2,407.5,422.5,422.65,426.25,426.3,442.1,442.15,446.5,460.85,464,470.7,471.1,
 ...Array.from({length:22},(_,i)=>430.7+i*.5),
]
export const gymFrontageTerrainZ=[
 101,101.035,102.9,103.35,103.9,104.11,104.15,104.35,106.2,107.7,111.65,111.7,gymSouthRoadNorth,
 ...Array.from({length:15},(_,i)=>104.55+i*.5)
]
// Static obstacle envelopes correspond to the actual tree trunks, guard box,
// hydrant and occupied parking stalls; preserve a continuous walking lane.
export const gymFrontageObstacles:Footprint[]=[
 ...gymFrontageCarPlan.map(({x,z,yaw}):Footprint=>[x,z,1.75,3.40,yaw]),
 ...gymFrontageTreePlan.map(({x,z}):Footprint=>[x,z,.30,.30]),
 [gymFrontageHydrant.x,gymFrontageHydrant.z,.32,.32],
 [gymEquipment.x,gymEquipment.z,gymEquipment.w,gymEquipment.d],
 [gymBin.x,gymBin.z,gymBin.w,gymBin.d],
 [426.31,102.6,.15,3.025],
]
