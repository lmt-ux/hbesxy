import { library, forecourt } from './axisLevels'
import { courtFloor, courtSteps, courtToLawn, parcelStairZ, stepProfile, terraceSteps } from './courtProfile'
import { northFlights, northSteps } from './northRoute'
import { courtToAvenue, stairs, upperDriveGrade, westGrade, westLevel } from './westGrade'
import { entry, entryRise, shopLane, southSteps, shopDeck, aisleY } from './marketPlan'
import { escalator, apron } from './postLane'

const clamp = (v:number, lo:number, hi:number)=>Math.max(lo,Math.min(hi,v))
const inSpan = (v:number,a:number,b:number)=>v>=a-1e-8&&v<=b+1e-8
const treadIndex = (u:number,run:number,count:number)=>clamp(Math.floor(u/run+1e-8),0,count-1)

// Existing driving-school staircase. Keep the exact rendered tread centers,
// levels, width and spacing; the tiny head landing meets the local upper bank.
export const schoolStair = { x:51,width:1.35,firstZ:113.4,lastZ:122,count:16,depth:.58,rise:4.15/15,firstY:upperDriveGrade(51)+.21,landingEnd:123.2 } as const
export const schoolPitch=(schoolStair.lastZ-schoolStair.firstZ)/(schoolStair.count-1)
export const schoolFirst=schoolStair.firstZ-schoolStair.depth/2
export const schoolLast=schoolStair.lastZ+schoolStair.depth/2
export const schoolTop=(i:number)=>schoolStair.firstY+i*schoolStair.rise
export const schoolLandingY=(x:number,z:number)=>{
  const t=clamp((z-schoolLast)/(schoolStair.landingEnd-schoolLast),0,1)
  // At this narrow west-side landing the existing southern flank adds a
  // small rise above westGrade. Match the same smooth terrain term at its end.
  const u=clamp((schoolStair.landingEnd-122)/18,0,1)
  const groundEnd=westGrade(x,schoolStair.landingEnd)+9*u*u*(3-2*u)
  return schoolTop(schoolStair.count-1)*(1-t)+groundEnd*t
}

// Walking surface only; never turn a whole flight into a solid obstacle.
// Model and camera use identical plan coordinates and metre-valued Y.
export function westCampusWalk(x:number,z:number,eyeY=0):number|undefined{
  // Entrance plaza: the three individual flights with the actual two landings.
  if(inSpan(x,stairs.start,stairs.end)&&stairs.lanes.some(([center,width])=>Math.abs(z-center)<=width/2)){
    let y=westLevel+.12
    for(const from of stairs.flights){
      if(x<from)return y
      if(x<from+stairs.count*stairs.tread)return y+stairs.riser*(treadIndex(x-from,stairs.tread,stairs.count)+1)
      y+=stairs.count*stairs.riser
    }
    return y
  }
  // Library forecourt: five treads, level landing, then five treads; three distinct lanes.
  const p=forecourt, v=Math.abs(z), inner=p.planter-p.depth/2,outer=inner+p.depth
  if(inSpan(x,p.start,p.end)&&(v<=inner||inSpan(v,outer,p.half))){
    const flight=p.count*p.run
    if(x<p.start+flight)return library.base+p.rise*(treadIndex(x-p.start,p.run,p.count)+1)
    if(x<p.end-flight)return library.base+p.count*p.rise
    return library.base+p.rise*(p.count+treadIndex(x-(p.end-flight),p.run,p.count)+1)
  }
  // Library grand steps: the last courses narrow around the upper side platforms.
  const f=library
  if(inSpan(x,f.west,f.landing)&&v<=28){
    if(x<=f.west)return f.base
    const run=(f.landing-f.west)/f.steps
    const i=treadIndex(x-f.west,run,f.steps)
    if(f.west+(i+.5)*run>=227&&v>24.4)return f.y
    return f.base+(f.y-f.base)*(i+1)/f.steps
  }
  // Six steps beside the western driving-school apron and teaching wing.
  // Each visible tread extends 0.015 plan units beyond its nominal course.
  // At overlaps the higher nosing is the actual highest surface.
  if(inSpan(x,92.385,95.215)&&Math.abs(z-89.2)<=3)return -.72+.14*(treadIndex(x-92.385,2.8/6,6)+1)
  const s=schoolStair
  if(Math.abs(x-s.x)<=s.width/2&&inSpan(z,schoolFirst,s.landingEnd)){
    if(z>=schoolLast)return schoolLandingY(x,z)
    return schoolTop(treadIndex(z-schoolFirst,schoolPitch,s.count))
  }
  // Three 19-riser courtyard stairways and the fourth at the northern gate.
  const c=courtSteps,t=terraceSteps,n=northSteps
  if(Math.abs(x-c.x)<=c.width/2&&inSpan(z,c.foot,c.top))return stepProfile(courtToAvenue,z-c.foot,true)
  if((Math.abs(z-t.z)<=t.width/2||Math.abs(z-parcelStairZ)<=2.5)&&inSpan(x,t.footX,t.topX))return stepProfile(courtToLawn,x-t.footX,true)
  if(Math.abs(z-n.z)<=n.width/2&&inSpan(x,121.06,137)){
    if(x<n.foot)return courtFloor
    if(x>n.foot+n.length)return .12
    return stepProfile(northFlights,x-n.foot,true)
  }
  // BOX PLAZA: outside steps use the extended fourth tread, not an invented fifth.
  if(Math.abs(z-entry.z)<=entry.width/2&&inSpan(x,entry.foot,entry.landingEnd)){
    if(x>=entry.landingEnd)return shopDeck
    return shopLane+entryRise*(treadIndex(x-entry.foot,entry.run,entry.count)+1)
  }
  const ss=southSteps
  if(Math.abs(x-ss.x)<=ss.width/2&&inSpan(z,ss.top,ss.top+ss.count*ss.run))
    return z>=ss.top+ss.count*ss.run?aisleY:shopDeck-(shopDeck-aisleY)*treadIndex(z-ss.top,ss.run,ss.count)/ss.count
  // Canteen's east escalator: two physical 1.23-wide runs separate from the middle rail.
  const e=escalator,end=e.foot+e.run
  if([-1,1].some(side=>Math.abs(x-(e.x+side*e.width/4))<=.615)&&inSpan(z,e.foot,end))
    return apron+e.rise*(treadIndex(z-e.foot,e.run/e.count,e.count)+1)/e.count
  // Do not lift people passing underneath the upper landing.
  if(eyeY>apron+e.rise+.4&&Math.abs(x-e.x)<=1.925&&inSpan(z,end,end+2.575))return apron+e.rise
  return undefined
}
