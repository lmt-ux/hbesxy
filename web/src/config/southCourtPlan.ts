import { local } from './planScale'
import { shoreGrade } from './axisLevels'
import { gymSouthRoadY,gymSouthRoadNorth } from './southCampusRoadPlan'
import type { Footprint,Point } from './sitePlan'

// Orthophotos 18/22 + video A/B. Horizontal dimensions are estimated; the
// original regulation track is intentionally left unmoved. The north row is
// shifted west only as far as necessary to avoid that retained track.
export const southCourtFloor=.42
export const southCourtSoil=.28
export const southCourtWest=484
export const southCourtEast=546.4
export const southCourtEnd=110.2
export const southBadmintonNorth=34.0
const northBase=58.6
const R=local(36.5+8*1.22), C=-6+local(200-Math.PI*36.8)/2
export const southCourtNorth=(x:number)=>{
 if(x>=498.65&&x<=516.2)return southBadmintonNorth
 const dx=x-560
 return Math.max(northBase, Math.abs(dx)<R?C+Math.sqrt(Math.max(0,R*R-dx*dx))+.32:northBase)
}
const curveN=Math.ceil((southCourtEast-516.2)/.30)
const curved:Point[]=Array.from({length:curveN+1},(_,i)=>[516.2+(southCourtEast-516.2)*i/curveN,northBase] as Point)
// At the old track edge the lower playing deck stops outside the running lanes.
for(const p of curved){const x=p[0]+1e-6,dx=x-560;p[1]=Math.max(northBase,Math.abs(dx)<R?C+Math.sqrt(R*R-dx*dx)+.32:northBase)}
export const southCourtOutline:Point[]=[
 [southCourtWest,northBase],[498.65,northBase],[498.65,southBadmintonNorth],[516.2,southBadmintonNorth],
 ...curved,[southCourtEast,southCourtEnd],[southCourtWest,southCourtEnd],[southCourtWest,northBase]
]
// One safe auxiliary stepped connection from the established higher promenade
// to the newly corrected lower south-court terrace. This connection is fitted,
// not a survey of unseen construction; its clear width remains 2.6 plan units.
export const southCourtStair={x:493.7,half:1.3,start:49.5,end:55.12,landingEnd:northBase,top:3.72,bottom:southCourtFloor,count:21}
export const southCourtStepY=(z:number)=>{
 const s=southCourtStair
 if(z<=s.start)return s.top
 if(z>=s.end)return s.bottom
 return s.top-(s.top-s.bottom)*Math.ceil((z-s.start)/(s.end-s.start)*s.count)/s.count
}
const unit=(t:number)=>Math.max(0,Math.min(1,t))
const soft=(t:number)=>{const a=unit(t);return a*a*(3-2*a)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function southCourtWalk(x:number,z:number):number|undefined{
 const junction=southJunctionWalk(x,z);if(junction!==undefined)return junction
 const oldWalk=oldAxisSidewalkWalk(x,z);if(oldWalk!==undefined)return oldWalk
 const s=southCourtStair
 if(Math.abs(x-s.x)<=s.half&&z>=s.start&&z<=s.landingEnd)return southCourtStepY(z)
 if(x>=southCourtWest&&x<=southCourtEast&&z>=southCourtNorth(x)&&z<=southCourtEnd)return southCourtFloor
}
export function southCourtGround(x:number,z:number,old:number){
 old=oldAxisSidewalkGround(x,z,junctionTerrain(x,z,old))
 if(x<482.85||x>southCourtEast+4.5||z<southBadmintonNorth-.65||z>gymSouthRoadNorth)return old
 const stair=southCourtStair
 if(Math.abs(x-stair.x)<=stair.half+.28&&z>=stair.start&&z<=stair.landingEnd)
  return Math.min(old,southCourtStepY(z)-.24)
 const insideX=soft((x-482.85)/(southCourtWest-482.85))*(1-soft((x-southCourtEast)/4.5))
 const edge=southCourtNorth(Math.max(southCourtWest,Math.min(southCourtEast,x)))
 const insideZ=soft((z-edge+.65)/.65)
 const floor=z<=southCourtEnd?southCourtSoil:
    mix(southCourtSoil,gymSouthRoadY(x,gymSouthRoadNorth)-.105,unit((z-southCourtEnd)/(gymSouthRoadNorth-southCourtEnd)))
 return mix(old,floor,insideX*insideZ)
}
export const southCourtTerrainX=[470.55,471.1,473.3,477,480.7,482.85,482.9,484,492.4,493.7,495,498.65,516.2,521.45,546.4,550.9,...curved.map(p=>p[0])]
export const southCourtTerrainZ=[100,110.7,111.6,111.7,113.8,33.35,34.0,35,49.5,55.12,57.95,58.6,70.7,96.5,110.2,113.8,...curved.map(p=>p[1])]
export const southCourtFenceFloor=(x:number,z:number,u:number,v:number,upper:number)=>{
 const mx=(x+u)/2,mz=(z+v)/2
 return mx>=southCourtWest-.01&&mx<=southCourtEast+.01&&mz>=southCourtNorth(mx)-.035&&mz<=southCourtEnd+.04?southCourtFloor:upper
}
export const southCourtTransitionBarriers:Footprint[]=[
 [492.2,54.0,.18,9.15],[495.2,54.0,.18,9.15],
 [488.2,northBase,8.4,.18],[496.83,northBase,3.65,.18],
 ...(Array.from({length:Math.ceil((southCourtEast-516.2)/.42)},(_,i)=>{
   const x=516.2+(southCourtEast-516.2)*(i+.5)/Math.ceil((southCourtEast-516.2)/.42)
   return [x,southCourtNorth(x)+.04,.44,.16] as Footprint
 })),
]

// B 10.6–16.97s: a true tangent quarter-arc at the common z117 road.
// Northbound widths preserve the existing 7.4-plan campus avenue. The
// photographed corner radius is estimated from the paving and camera.
export const junctionStart=100,junctionEnd=gymSouthRoadNorth
export const junctionWest=(z:number)=>{
 if(z<=111.6)return 473.3
 const q=unit((z-111.6)/2.2)
 return 471.1+2.2*Math.sqrt(Math.max(0,1-q*q))
}
export const junctionEast=(z:number)=>{
 if(z<=111.6)return 480.7
 const q=unit((z-111.6)/2.2)
 return 482.9-2.2*Math.sqrt(Math.max(0,1-q*q))
}
export function southJunctionY(x:number,z:number){
 const n=1.498888888888889+.0035*unit((477-x)/3.7)
 return mix(n,gymSouthRoadY(x,junctionEnd),soft((z-junctionStart)/(junctionEnd-junctionStart)))
}
export function junctionWestBack(z:number) {
 return 470.55+.55*soft((z-110.9)/.8)
}
export function southJunctionSidewalkY(x:number,z:number){
 const normal=southJunctionY(x,z)+.135
 const approach=gymSouthRoadY(x,junctionEnd)+.135+.012*(junctionEnd-z)
 const f=soft((473.3-x)/2.2)*soft((z-110.6)/1.1)
 return mix(normal,approach,f)
}
export const southJunctionWalk=(x:number,z:number):number|undefined=>{
 if(z<junctionStart||z>junctionEnd)return
 const w=junctionWest(z),e=junctionEast(z)
 if(x>=w&&x<=e)return southJunctionY(x,z)
 if(x>=junctionWestBack(z)&&x<w || x>e&&x<=Math.min(484,e+2.0))return southJunctionSidewalkY(x,z)
}
function junctionTerrain(x:number,z:number,old:number){
 if(z<junctionStart||z>junctionEnd)return old
 const w=junctionWest(z),e=junctionEast(z)
 const blend=soft((x-w+2.7)/2.7)*(1-soft((x-e)/2.5))
 const walk=southJunctionWalk(x,z)
 return mix(old,(walk??southJunctionY(x,z))-.105,blend)
}
export const southJunctionTrees:Point[]=[[469.9,103.9],[470.0,108.4],[483.4,102.4],[483.2,108.2]]
export const southJunctionBin:Point=[471.88,111.10]
export const southJunctionBarriers:Footprint[]=[
 ...southJunctionTrees.map(([x,z]):Footprint=>[x,z,.23,.23]),
 [southJunctionBin[0],southJunctionBin[1],.44,.40]
]

// Original northbound sidewalks follow the existing avenue's longitudinal
// support, not the lowered court soil beyond their back edge. Preserve the
// grade, then match the B section exactly at z=100.
export function oldAxisSidewalkY(x:number,z:number){
 const base=shoreGrade(477,z)+.24
 const target=southJunctionSidewalkY(x,100)
 return base+(target-(shoreGrade(477,100)+.24))*soft((z-97)/3)
}
function oldAxisRange(x:number):[number,number]|undefined{
 if(x>=470.55&&x<=473.3)return [470.55,473.3]
 if(x>=480.7&&x<=482.85)return [480.7,482.85]
}
export function oldAxisSidewalkWalk(x:number,z:number):number|undefined {
 if(z>=58.6&&z<=100&&oldAxisRange(x))return oldAxisSidewalkY(x,z)
}
function oldAxisSidewalkGround(x:number,z:number,old:number){
 if(z<58.6||z>100)return old
 const bounds=oldAxisRange(x);if(!bounds)return old
 const edge=Math.min(x-bounds[0],bounds[1]-x)
 return mix(old,oldAxisSidewalkY(x,z)-.135,soft(edge/.22))
}