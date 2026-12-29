import { corridorEdges, corridorY, northFenceZ, northWallTop, northWallZ } from './northCurve'
import { local } from './planScale'
import type { Footprint } from './sitePlan'

// Eastern Chongde South Road, east of the older high masonry retaining wall.
// reference image and the new clips show a low grey concrete toe wall
// followed by a planted sloping shoulder, not a tall sheer rubble face.
export const eastDormWallStart = 550
export const eastDormWallEnd = 638
const unit=(t:number)=>Math.max(0,Math.min(1,t))
const ease=(a:number,b:number,v:number)=>{const t=unit((v-a)/(b-a));return t*t*(3-2*t)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const fieldRadius=local(36.5+8*1.22)
const northTurn=-6-local(200-Math.PI*36.8)/2
const playingGrade=3.58
export function trackNorthAt(x:number) {
  return Math.abs(x-560)<fieldRadius
    ? northTurn-Math.sqrt(fieldRadius**2-(x-560)**2)
    : Infinity
}
const joinGap=northWallZ(eastDormWallStart)-corridorEdges(eastDormWallStart).court
export function eastDormWallSection(x:number) {
  const {court}=corridorEdges(x)
  const lowMix=ease(550,559,x)
  const wallZ=court+mix(joinGap,.32,ease(550,558,x))
  const half=mix(.31,.16,lowMix)
  const wallFront=wallZ-half,wallBack=wallZ+half
  const road=corridorY(x,court)
  const bottom=road-.21
   const available=Math.min(wallBack+mix(3.2,7.8,ease(578,610,x)),trackNorthAt(x)-.035)
  const crestZ=Math.max(wallBack+.024,available)
  const crestY=Math.max(road+.75,playingGrade*unit((616-x)/4))
  // The wall can only descend once sufficient lawn run opens up beside the
  // running track. Otherwise lower wall + unchanged playing level would
  // manufacture a nearly vertical grass cliff in the transitional bend.
  const maxBankRise=(crestZ-wallBack)*1.2*.76
  const top=Math.max(mix(northWallTop,road+.55,lowMix),crestY+.025-maxBankRise)
  return {wallZ,wallFront,wallBack,crestZ,crestY,top,bottom,road}
}
export function eastDormBankY(x:number,z:number) {
  const s=eastDormWallSection(x)
  const u=unit((z-s.wallBack)/(s.crestZ-s.wallBack))
  const rise=u*u*(3-2*u)
  const brow=.035*Math.sin(x*.45+z*.49)*Math.sin(Math.PI*u)*ease(574,587,x)*(1-ease(613,621,x))
  return mix(s.top-.095,s.crestY, .16*rise+.84*u)+brow
}
export function eastDormFenceZ(x:number) {
  const s=eastDormWallSection(x)
  return mix(northFenceZ(x),s.crestZ,ease(550,558,x))
}
// Absolute terrain height; convert back to the additive sports contribution
// in sportsGrade. Keep the new route below the old sport pad while leaving
// the existing track, halls, and the west / lake levels untouched.
export function eastDormTerrainY(x:number, z:number, old:number):number {
  if(x<537||x>639||z<-93||z>-65) return old
  const {dorm,court}=corridorEdges(x)
  const northBlend=ease(dorm-2.5,dorm-1.15,z)*ease(537,544,x)*(1-ease(638,639,x))
  const roadBed=corridorY(x,Math.min(court,Math.max(dorm,z)))-.125
  if(z<=court+.065) return mix(old,roadBed,northBlend)
  if(x<eastDormWallStart||x>eastDormWallEnd) return old
  const s=eastDormWallSection(x)
  if(z<=s.wallFront) return roadBed
  if(z<=s.wallBack) return mix(roadBed,s.top-.12,ease(s.wallFront,s.wallBack,z))
  if(z<=s.crestZ) return eastDormBankY(x,z)-.026
  const beyond=Math.min(1.25,Math.max(.08,trackNorthAt(x)-s.crestZ))
  if(z<s.crestZ+beyond) return mix(s.crestY-.026,old,ease(s.crestZ,s.crestZ+beyond,z))
  return old
}
// Stop pedestrians from entering the raised lawn/athletics enclosure over the
// toe wall; the distal low end retains the existing east-loop passage.
export const eastDormWallBarriers:Footprint[] = Array.from({length:Math.ceil((eastDormWallEnd-eastDormWallStart)/.25)},(_,i)=>{
  const a=eastDormWallStart+i*.25,b=Math.min(eastDormWallEnd,a+.25),wa=eastDormWallSection(a),wb=eastDormWallSection(b)
  const d=wb.wallZ-wa.wallZ, len=Math.hypot(b-a,d)
  return [(a+b)/2,(wa.wallZ+wb.wallZ)/2+.12,len+.018,Math.max(.14,Math.max(wa.wallBack-wa.wallFront,wb.wallBack-wb.wallFront)-.16),-Math.atan2(d,b-a)] as Footprint
})
export const eastDormTerrainX=Array.from({length:eastDormWallEnd-eastDormWallStart+1},(_,i)=>eastDormWallStart+i)
export const eastDormTerrainZ=Array.from({length:57},(_,i)=>-88+i*.36)

// Cloth-drying court junction: the right sidewalk and white kiosk apron
// used to be separate strips with a grass slit. The joined perimeter uses
// the SAME sampled chord as the main carriageway, not a fixed Z end.
export const dormBranch={west:542.15,east:547.85,walkEast:549.50,apronEast:550.10,apronFrom:-90.73}
const firstX=467.2,lastX=639,mainStep=(lastX-firstX)/Math.ceil((lastX-firstX)/.62)
function edgeSegment(x:number) {
 const i=Math.floor((x-firstX)/mainStep), a=firstX+i*mainStep,b=a+mainStep
 return {a,b,t:unit((x-a)/mainStep)}
}
export function dormJunctionZ(x:number){
 const {a,b,t}=edgeSegment(x)
 return mix(corridorEdges(a).dorm,corridorEdges(b).dorm,t)
}
export function dormJunctionY(x:number){
 const {a,b,t}=edgeSegment(x)
 return mix(corridorY(a,corridorEdges(a).dorm),corridorY(b,corridorEdges(b).dorm),t)
}
export function dormJunctionPoints(a:number,b:number):[number,number][] {
 const xs=[a]
 for(let i=Math.ceil((a-firstX)/mainStep);firstX+i*mainStep<b-1e-7;i++){
   const x=firstX+i*mainStep
   if(x>a+1e-7) xs.push(x)
 }
 xs.push(b)
 return xs.map(x=>[x,dormJunctionZ(x)])
}
export function dormBranchY(x:number,z:number,ground:number,lift=0){
 const end=dormJunctionZ(x)
 const y=ground+mix(.111,.12,ease(-185.6,-185.3,z))+lift*ease(-185.6,-185.3,z)
 return mix(y,dormJunctionY(x),ease(end-.55,end,z))
}
export function onDormEastWalk(x:number,z:number){
 const p=dormBranch
 return z>=-165 && z<=dormJunctionZ(x) && (z<=-150.5 || z>=-111.5) && x>=p.east && x<=(z>=p.apronFrom?p.apronEast:p.walkEast)
}
export function dormEastWalkY(x:number,z:number,ground:number){
 const end=dormJunctionZ(x)
 return mix(ground+.14,dormJunctionY(x),ease(end-2.7,end,z))
}
