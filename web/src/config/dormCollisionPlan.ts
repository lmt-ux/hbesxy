import type { ResidenceStair } from './residenceGrade'
import { CAMERA_CONFIG } from './campusConfig'

// Only the exposed steel flights and their landings, not a dormitory interior.
// All x/z dimensions are mapped plan units; vertical dimensions are metres.
// The same layout drives visual treads and first-person movement.
export const dormTwoStairStations = [
  { highX: 429.5, z: -154.56 },
  { highX: 399.5, z: -154.56 },
] as const
type Height = (x:number,z:number)=>number
type Station = (typeof dormTwoStairStations)[number]
export function dormTwoStairLayout(station: Station, ground: Height, high: number) {
  const {highX,z}=station
  const run=6.55,lowX=highX-run,w=1.22
  const low=ground(lowX,z)+.12
  const rise=high-low,n=Math.max(16,Math.ceil(rise/.185)),pitch=run/n
  const landing={x:highX+.57,z:-153.83,w:1.18,d:1.75,y:high}
  return {highX,z,run,lowX,w,low,high,rise,n,pitch,landing}
}
export function dormTwoStairWalk(x:number,z:number,eyeY:number|undefined,ground: Height, high:number):number|undefined {
  const foot=eyeY===undefined?Infinity:eyeY-CAMERA_CONFIG.eyeHeight
  for(const station of dormTwoStairStations){
    const { highX,lowX,w,low,rise,n,pitch,landing }=dormTwoStairLayout(station,ground,high)
    let y:number|undefined
    if(Math.abs(x-landing.x)<=landing.w/2 && Math.abs(z-landing.z)<=landing.d/2){
      y=landing.y
    } else if(x>=lowX && x<=highX && Math.abs(z-station.z)<=w/2){
      // Tread i occupies [lowX+i*pitch, lowX+(i+1)*pitch]. Its upper face
      // is at low+(i+1)*rise/n, rather than a continuous ramp.
      const i=Math.min(n-1,Math.max(0,Math.floor((x-lowX)/pitch)))
      y=low+(i+1)*rise/n
    }
    // Select the surface on the active floor only. An elevated stair
    // overhead may not pull a ground-level visitor up through the mesh.
    if(y!==undefined && (!Number.isFinite(foot) || Math.abs(y-foot)<=.34))return y
  }
}
export function dormPublicStairTop(s:ResidenceStair,d:number):number {
  const pitch=s.run/s.steps,delta=(s.to-s.from)/(2*s.steps)
  if(d<0)return s.from
  if(d<s.run)return s.from+Math.min(s.steps,Math.floor(d/pitch)+1)*delta
  if(d<s.run+s.landing)return s.from+(s.to-s.from)/2
  if(d<s.run*2+s.landing)return s.from+(s.to-s.from)/2+
     Math.min(s.steps,Math.floor((d-s.run-s.landing)/pitch)+1)*delta
  return s.to
}


type Position = { x:number; y:number; z:number }
type Solid = import('../service/walkCollision').Solid

// Real rod footprints in the floor frame, segmented vertically so a visitor
// can occupy the open side of a raked rack without intersecting a tube.
export function dormRodSolids(a:Position,b:Position,r:number):Solid[]{
  const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,horizontal=Math.hypot(dx,dz)
  const n=Math.max(1,Math.ceil(Math.abs(dy)/.27))
  return Array.from({length:n},(_,i)=>{
    const t=(i+.5)/n
    const h=Math.abs(dy)/n+2*r
    return {area:[a.x+dx*t,a.z+dz*t,horizontal/n+2*r,2*r,Math.atan2(-dz,dx)],
      base:a.y+dy*t-h/2,height:h}
  })
}

// Covered scooters are custom fabric meshes, not VehicleBatch models.
// Use the generated vertices in their own rotated frame, never a guessed
// world AABB that would extend into the neighboring marked parking bay.
export function dormCoveredBikeSolid(x:number,z:number,y:number,yaw:number,vertices:number[],first:number):Solid {
  const c=Math.cos(yaw),s=Math.sin(yaw)
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity,maxY=y
  for(let i=first*3;i<vertices.length;i+=3){
    const dx=vertices[i]-x,dz=vertices[i+2]-z
    const u=dx*c-dz*s,v=dx*s+dz*c
    u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)
    maxY=Math.max(maxY,vertices[i+1])
  }
  const u=(u0+u1)/2,v=(v0+v1)/2
  return {area:[x+u*c+v*s,z+v*c-u*s,u1-u0,v1-v0,yaw],base:y,height:maxY-y}
}

