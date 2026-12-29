import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Point } from '../../../config/sitePlan'
import { terrainService } from '../../../service/terrainService'
import { clipPolygons2D } from '../../../service/planarGeometry'
import { strip, surface } from '../../../service/landscapeGeometry'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Streetscape } from '../../../engine/components/Streetscape'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CorridorConcrete } from './ChongdeCorridor'

// 31e3ba96...mp4 00:18–00:47 (and return at 02:17–02:27).
// Horizontal plan units = 1.2 m; altitudes are metres. Existing survey
// alignment is retained. Fillet radii, paint and verge details are photo estimates,
// not an independent topographical survey. No change to Chongde South asphalt.
export const westDormAxis={x:449,west:446.15,east:451.85,north:-186.6,south:-90.8}
const {x,west,east,north,south}=westDormAxis
const earth=(u:number,v:number)=>terrainService.getHeight(u,v)
const smooth=(a:number,b:number,t:number)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
export function westDormRoadY(u:number,v:number){return earth(u,v)+.111+.009*smooth(-186.6,-185.6,v)}
type Mouth={side:-1|1,z:number,half:number,r:number}
// The western -161 and eastern -148/-114 mouths abut the separately modelled
// courtyard streets at x=446.15/451.85, with a common face height of ground+.12.
export const westDormMouths:Mouth[]=[
  {side:-1,z:-161,half:2.5,r:1.2},
  {side:-1,z:-130,half:3.8,r:1.0},
  {side:1,z:-148,half:2.5,r:1.2},
  {side:1,z:-114,half:2.5,r:1.2},
]
const edgeX=(side:number)=>side===-1?west:east
function corner(m:Mouth,dir:-1|1):Point[]{
 const e=edgeX(m.side)
 return Array.from({length:13},(_,i)=>{
  const a=i*Math.PI/24
  return [e+m.side*m.r*(1-Math.cos(a)),m.z+dir*(m.half+m.r*(1-Math.sin(a)))] as Point
 })
}
const base:Point[]=[[west,north],[east,north],[east,south],[west,south],[west,north]]
const cornerPlans=westDormMouths.flatMap(m=>([-1,1] as const).map(dir=>{
 const line=corner(m,dir)
 return [[...line,[edgeX(m.side),m.z+dir*m.half] as Point,line[0]]]
}))
export const westDormDrivePlan=clipPolygons2D('union',[base],...cornerPlans)
const road=surface(westDormDrivePlan,westDormRoadY,.43)
const kit=new Kit(earth), streets=new Streetscape(kit)
const kerbParts:BufferGeometry[]=[]
function curb(line:Point[]){
 if(line.length<2)return
 const p:number[]=[],idx:number[]=[]
 for(let i=0;i<line.length;i++){
  const [u,v]=line[i],a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)]
  const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1, nx=-dz/d,nz=dx/d
  const y=westDormRoadY(u,v),h=.085
  for(const [w,bump] of [[-.082,-.075],[.082,-.075],[.082,h-.016],[.064,h],[-.064,h],[-.082,h-.016]]){
   p.push(u+nx*w,y+bump,v+nz*w)
  }
  if(i)for(let j=0;j<6;j++){
   const a=(i-1)*6+j,b=(i-1)*6+(j+1)%6,c=i*6+j,d=i*6+(j+1)%6
   idx.push(a,c,b,b,c,d)
  }
 }
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();kerbParts.push(g)
}
function sampled(a:number,b:number,e:number):Point[]{
 const n=Math.max(1,Math.ceil((b-a)/.25))
 return Array.from({length:n+1},(_,i)=>[e,a+(b-a)*i/n] as Point)
}
// Continuous dressed granite curbs stop only at the actual branch mouths.
// The new continuous west lawn was verified at 00:18–25; retain no speculative
// scooter parking aisle along this grass slope.
for(const side of [-1,1] as const){
 const breaks=westDormMouths.filter(m=>m.side===side).sort((a,b)=>a.z-b.z)
 let start=north+.05
 for(const m of breaks){
  const end=m.z-m.half-m.r
  if(end>start)curb(sampled(start,end,edgeX(side)))
  curb(corner(m,-1));curb(corner(m,1))
  start=m.z+m.half+m.r
 }
 if(south-.04>start)curb(sampled(start,south-.04,edgeX(side)))
}
const kerbs=mergeGeometries(kerbParts)!

// The phone video shows smooth but aged pale concrete with local, fine slab
// seams; do not use dark asphalt or a paving tile grid inside the residences.
const lines:BufferGeometry[]=[]
function trace(points:Point[],width:number,lift=.006):BufferGeometry{
 const p:number[]=[],idx:number[]=[]
 for(let i=0;i<points.length;i++){
  const [u,v]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
  const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1
  const k=width*.5*(.83+.17*Math.sin(9.2*i+v))
  for(const s of [-1,1]){
   const px=u-dz/d*k*s,pz=v+dx/d*k*s
   p.push(px,westDormRoadY(px,pz)+lift,pz)
  }
  if(i){const j=2*i;idx.push(j-2,j,j-1,j-1,j,j+1)}
 }
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g
}
const vary=(i:number)=>{const v=Math.sin(i*78.291+17.39)*43758.5453;return v-Math.floor(v)}
// Hand-fit longitudinal cracks: 00:28 and 00:37–41. Fine, tapering, not a
// mechanically repeated texture or thick black outline.
for(const [a,b,offset,seed] of [[-151.0,-126.8,-.19,28],[-161.0,-151.6,.32,55],[-111.6,-99.3,.34,17]]){
 const n=Math.ceil((b-a)/.41)
 const pts=Array.from({length:n+1},(_,i):Point=>[x+offset+.16*Math.sin(i*.52+seed)+.067*(vary(i+seed)-.5),a+(b-a)*i/n])
 lines.push(trace(pts,.015+.007*vary(seed)))
}
const joints=[-95.5,-100.95,-106.7,-111.35,-117.85,-124.55,-130.7,-137.15,-143.8,-150.6,-156.4,-162.0,-169.05,-176.25,-182.85]
for(const [i,v] of joints.entries()){
 const n=25,full=i%5!==2
 const start=full?west+.032:x+.07,end=full?east-.032:east-.45
 let t=(vary(i+42)-.5)*.17
 lines.push(trace(Array.from({length:n+1},(_,j):Point=>[start+(end-start)*j/n,v+t*j/n+.015*Math.sin(j*.71+i)]),i%3===0?.009:.005))
}
const seams=mergeGeometries(lines)!
const paints:BufferGeometry[]=[]
// Yellow dashes seen climbing from dark asphalt into the dorms; beyond the
// top of the rise, the internal lanes do not have a through centre line.
for(let v=-94.1;v> -123.1;v-=4.5){
 const a=v-1.75,b=v
 paints.push(trace(Array.from({length:9},(_,i):Point=>[x+.04,a+(b-a)*i/8]),.12,.012))
}
const yellow=mergeGeometries(paints)!

// Clear the actual branch mouths for the planting plan. Winter grass is
// colored on the single continuous terrain mesh (no overlapping lawn patch).
function onOpening(side:number,z:number,pad=0){
 return westDormMouths.some(m=>m.side===side&&Math.abs(z-m.z)<m.half+m.r+pad)
}
// Video 00:42.50–45.50 and original orthophoto 17 show the pale path
// CROSSING the lawn toward the east gable of #2, south of the -161 road.
// It is not a diagonal corner shortcut to that carriageway. The narrow
// facade-side path is visible continuing along #2 and reaching its parking
// apron. Plan position/width are fitted estimates, not a measured survey.
const axisCurbHalf=.082
const innerCurbOuterZ=-158.5+.066+.158/(2*1.2)
export const westDormFootpathFit={
 east:[west-axisCurbHalf,-152.7] as Point,
 west:[436.7,-154.5] as Point,
 width:1.18,
 side:{x:436.7,width:.96,north:innerCurbOuterZ,south:-136.75},
}
const {east:near,west:far,width,side}=westDormFootpathFit
const dx=far[0]-near[0],dz=far[1]-near[1],span=Math.hypot(dx,dz)
const ux=dx/span,uz=dz/span,half=width/2
const a:Point=[near[0]-1.2*ux,near[1]-1.2*uz],b:Point=far
const shifted=(p:Point,s:number):Point=>[p[0]-uz*half*s,p[1]+ux*half*s]
const lawnCross=strip([shifted(a,-1),shifted(b,-1)],[shifted(a,1),shifted(b,1)])
const rect=(u0:number,u1:number,v0:number,v1:number)=>strip([[u0,v0],[u1,v0]],[[u0,v1],[u1,v1]])
const facadeWalk=rect(side.x-side.width/2,side.x+side.width/2,side.north-.3,side.south+.3)
const lawnPathOutline=clipPolygons2D('union',lawnCross,facadeWalk)
// The main and horizontal road curb footprints are preserved; the side walk
// is cut to the outside of the low stone curb and the unchanged parking apron.
const westernBranchWithKerb=rect(375,west,-163.5,innerCurbOuterZ)
const mainStraightKerb=rect(west-axisCurbHalf,west+axisCurbHalf,-157.3,-150)
const deckFace=rect(375,446.12,-136.75,-121.21)
const westTurn=westDormMouths.find(m=>m.side===-1&&m.z===-161)!
function turnKerbFootprint(line:Point[]){
 const sides=(s:number)=>line.map(([u,v],i):Point=>{
  const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)]
  const tx=b[0]-a[0],tz=b[1]-a[1],d=Math.hypot(tx,tz)||1
  return [u-tz/d*axisCurbHalf*s,v+tx/d*axisCurbHalf*s]
 })
 return strip(sides(-1),sides(1))
}
const turnKerb=turnKerbFootprint(corner(westTurn,1))
export const westDormLawnExclusion=clipPolygons2D('union',westDormDrivePlan,westernBranchWithKerb,mainStraightKerb,turnKerb,deckFace)
export const westDormLawnPathPlan=clipPolygons2D('difference',lawnPathOutline,westDormLawnExclusion)
// Both pedestrian bands use the continuous local terrain + footway datum.
// Union first then tessellate once: no crossing faces or raised triangular tips.
export const westDormLawnPathGeometry=surface(westDormLawnPathPlan,(u,v)=>terrainService.getWalkHeight(u,v,6),.20)
const lawnPath=westDormLawnPathGeometry

// A dark curbside stormwater grate visible at the corner (00:43–44).
const drainX=446.40,drainZ=-153.85,drainY=westDormRoadY(drainX,drainZ)
kit.slab([drainX,drainZ,.30,.63], '#424744',drainY+.010,.022)
for(let j=0;j<10;j++)kit.slab([drainX,drainZ-.273+j*.06,.25,.019], '#232a28',drainY+.013,.012)

// The 00:19 corner shows a small white planted-lawn notice and two dark flush
// inspection/grate covers on the raised right shoulder. Keep their bases sunk
// to the local terrain. Their locations and scale are estimates from frames.
for(const [u,v,w,d] of [[454.45,-95.9,1.06,.65],[455.16,-95.7,.94,.58],[453.4,-102.5,.63,.43]]){
 const y=earth(u,v)
 kit.slab([u,v,w,d], '#3b3f3a', y+.025,.055)
 for(let i=0;i<5;i++)kit.slab([u-w*.39+i*w*.19,v,.014,d*.76],'#262b28',y+.028,.012)
}
const signX=453.7,signZ=-93.25,signY=earth(signX,signZ)
for(const s of [-.27,.27])streets.stem([signX+s,signY,signZ],[signX+s,signY+.55,signZ-.035],.021,.018,'#777d77',8)
kit.boxes.push([signX,signY+.50,signZ,.72,.27,.028,'#e3e4df',0,-.27])
kit.boxes.push([signX-.15,signY+.49,signZ+.018,.22,.13,.014,'#6eaf9b',0,-.27])

// Replace the continuous arbitrary line of dark Y-head fixtures with a few
// slim white roadway lamps and the grey utility pole visible near the 00:44 turn.
const lamps:[number,number,number][]=[
 [453.9,-101.9,4.9],[443.9,-137.5,5.1],[454.9,-152.7,5.1],[444.1,-169.7,4.9]
]
for(const [u,v,h] of lamps){
 const y=earth(u,v),dir=u>x?-1:1
 const bend=[ [u,y,v],[u,y+h-.99,v],[u+dir*.12,y+h-.55,v],[u+dir*.39,y+h-.19,v],[u+dir*.83,y+h,v] ] as [number,number,number][]
 for(let j=1;j<bend.length;j++)streets.stem(bend[j-1],bend[j],.046,.038,'#e7e7e3',10)
 streets.stem([u,y,v],[u,y+.34,v],.077,.065,'#d7dad5',12)
 kit.boxes.push([u+dir*.93,y+h+.035,v,.38,.078,.17,'#e0e3df'])
}
const boxX=444.37,boxZ=-151.65,boxY=earth(boxX,boxZ)
streets.stem([boxX,boxY,boxZ],[boxX,boxY+5.9,boxZ],.066,.052,'#b1b7b8',12)
kit.boxes.push([boxX,boxY+.61,boxZ,.29,1.22,.27,'#829098'])
kit.boxes.push([boxX,boxY+.62,boxZ+.141,.23,1.05,.014,'#9aa4aa'])

// Mixed broadleaf trees set back on the grass, not standing on the roadway;
// the variable stature/spacings follow the photographic silhouette, retaining
// openness at the mouths and keeping street signs visible.
const trees:Plant[]=[]
for(const [u,v,h,w,seed] of [
 [443.15,-95.5,5.4,3.45,1.8],[443.85,-103.55,4.75,2.9,.9],[444.25,-115.75,5.25,3.30,4.25],[443.7,-123.0,4.6,2.85,5.9],
 [454.6,-95.6,5.0,3.35,.10],[456.0,-104.8,5.95,4.2,1.4],
 [454.9,-109.1,4.5,2.65,3.2],[454.4,-120.9,6.15,4.35,5.2],
 [455.1,-135.1,5.8,4.0,2.1],[454.8,-142.2,4.55,3.1,4.3],
 [444.65,-137.8,5.5,3.8,.75],[444.1,-144.2,4.9,3.4,1.9],
 [443.8,-155.55,5.9,4.2,4.1],[455.0,-156.1,5.6,3.65,2.1],
 [454.8,-166.6,5.8,3.7,1.7],[444.1,-168.2,5.55,3.4,1.0],
 [455.2,-176.4,5.6,3.85,2.6],[444.65,-178.0,4.9,3.1,3.9]
] as const){
 if(!onOpening(u>x?1:-1,v,.30)){
  // 00:37 and 00:44 show several winter-dormant deciduous trees mixed
  // with evergreens. Use tapered, separately bent branch geometry here.
  if((u===443.8&&v===-155.55)||(u===454.8&&v===-142.2)||(u===443.85&&v===-103.55)){
   const base=earth(u,v),wash=1.0+.12*Math.sin(seed)
   const root:[number,number,number]=[u,base+.018,v]
   const whiteTop:[number,number,number]=[u+.035,base+wash,v-.028]
   streets.stem(root,whiteTop,.131,.098,'#e6e4d8',13)
   const top:[number,number,number]=[u+.19*Math.cos(seed),base+h*.72,v+.15*Math.sin(seed)]
   streets.stem(whiteTop,top,.098,.032,'#74685b',11)
   const tip:[number,number,number]=[top[0]+.12,base+h,top[2]+.17]
   streets.stem(top,tip,.032,.009,'#64584d',9)
   function branch(origin:[number,number,number],a:number,len:number,r:number,layer:number,key:number){
    const spread=.58+.15*Math.sin(key+seed),rise=.64+.16*Math.cos(key*.9)
    const v1:[number,number,number]=[origin[0]+Math.cos(a)*len*.44*spread,origin[1]+len*.47*rise,origin[2]+Math.sin(a)*len*.44*spread]
    const v2:[number,number,number]=[v1[0]+Math.cos(a+.25*Math.sin(key))*len*.56*spread,v1[1]+len*.53*rise,v1[2]+Math.sin(a+.25*Math.sin(key))*len*.56*spread]
    streets.stem(origin,v1,r,r*.65,'#695d51',layer===0?5:9)
    streets.stem(v1,v2,r*.65,Math.max(.0026,r*.31),'#62564a',layer===0?5:8)
    if(layer>0){
      branch(v1,a+.76,len*.63,r*.51,layer-1,key+17)
      branch(v2,a-.63,len*.56,r*.40,layer-1,key+37)
      if(layer===2)branch(v2,a+.16,len*.49,r*.34,layer-1,key+61)
    }
   }
   for(let j=0;j<7;j++){
    const t=.30+j*.072,origin:[number,number,number]=[u+(top[0]-u)*t,base+h*t,v+(top[2]-v)*t]
    branch(origin,seed+j*2.399,(1.5+.35*Math.sin(j*3.2+seed))*(1-.4*t),.042*(1-.6*t),2,j)
   }
  }else trees.push([u,earth(u,v),v,h,w,seed])
 }
}
const details=streets.geometry()

export const westDormRoadGeometry=road
export function WestDormApproach(){
 return <group name="dorm-west-axis-photo-concrete">
  <mesh name="x449 single continuous drive" geometry={road} receiveShadow><CorridorConcrete/></mesh>
  <mesh geometry={kerbs} castShadow receiveShadow><meshStandardMaterial color="#a6a69b" roughness={.94} side={DoubleSide}/></mesh>
  <mesh geometry={seams} receiveShadow><meshStandardMaterial color="#6d7069" opacity={.50} transparent depthWrite={false} roughness={1} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>
  <mesh geometry={yellow} receiveShadow><meshStandardMaterial color="#e4b92c" roughness={.9} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>
  <mesh name="west courtyard lawn shortcut" geometry={lawnPath} receiveShadow><CampusSurface id="concrete_pavement" color="#d8d3ca" repeat={[.65,.65]} double/></mesh>
  <SiteKit kit={kit}/>
  <TreeStand plants={trees} limewash/>
  <mesh geometry={details} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.83}/></mesh>
  <CampusSign position={[signX,signY+.51,signZ+.026]} fontSize={.059} color="#477263">爱护草坪</CampusSign>
 </group>
}

