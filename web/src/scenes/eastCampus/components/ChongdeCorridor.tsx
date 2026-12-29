import { BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, RepeatWrapping, RGBAFormat, SRGBColorSpace } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { corridorEdges, corridorY, avenueBikes, bedBack, courtBank, courtBedY, eastWalkWidth, westLawnY, westVergeBack, eastWallJoinX } from '../../../config/northCurve'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { eastDormWallSection } from '../../../config/eastDormPlan'
import { scooterHoods } from './CourtyardVehicles'
import { ChongdeBank } from './ChongdeBank'
import { ChongdeAvenueTrees } from './ChongdeAvenueTrees'

// Survey-aligned cross sections. Faces are wound up, UVs are in plan units.
type Edge=(x:number)=>number
type Height=(x:number,z:number,t:number)=>number
function band(a:number,b:number,left:Edge,right:Edge,y:Height,cols=3,step=.62){
 const p:number[]=[],uv:number[]=[],idx:number[]=[]
 const n=Math.max(1,Math.ceil((b-a)/step))
 for(let i=0;i<=n;i++){const x=a+(b-a)*i/n,l=left(x),r=right(x)
  for(let j=0;j<=cols;j++){const t=j/cols,z=l+(r-l)*t
   p.push(x,y(x,z,t),z);uv.push(x,-z)
   if(i&&j){const k=i*(cols+1)+j;idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)}
  }
 }
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3)).setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
const dorm:Edge=x=>corridorEdges(x).dorm,court:Edge=x=>corridorEdges(x).court
// A single road surface keeps the asphalt grain and crown continuous from
// the Y junction, through the old concrete stretch, to the east bend.
const asphalt=band(467.2,639,dorm,court,corridorY,8)
const center=(x:number)=>(dorm(x)+court(x))/2
const paint=(x:number,z:number)=>corridorY(x,z)+.012
// The west junction retains its original markings; the filmed dorm corridor
// beyond the cross-joint is unmarked apart from the short scooter bay line.
const stripe=mergeGeometries([
 band(467.2,477.5,x=>court(x)-.23,x=>court(x)-.132,paint,1,.20),
 band(467.2,477.5,x=>dorm(x)+.132,x=>dorm(x)+.23,paint,1,.20),
])
const dashes:BufferGeometry[]=[]
for(let x=470.28;x+1.87<477.5;x+=3.74){
  dashes.push(band(x,x+1.87,u=>center(u)-.061,u=>center(u)+.061,paint,1,.20))
}
dashes.push(band(513.03,519.15,x=>dorm(x)+1.58,x=>dorm(x)+1.685,paint,1,.20))
const yellow=mergeGeometries(dashes)
const hood=scooterHoods([avenueBikes[0],avenueBikes[1]])
const walkway=band(554.5,632,x=>dorm(x)-eastWalkWidth(x),dorm,(x)=>corridorY(x,dorm(x))+.093)
const lawn=band(467.2,542.15,westVergeBack,dorm,westLawnY,16,.32)
// Fold the planted strip neatly into the new tapering concrete toe wall.
const plantEnd=556.0
const plantedBack=(x:number)=>x<eastWallJoinX?bedBack(x):Math.max(court(x)+.02,eastDormWallSection(x).wallFront-.04)
const plantedY=(x:number,z:number)=>x<eastWallJoinX?courtBedY(x,z):corridorY(x,court(x))+.082+.075*Math.max(0,Math.min(1,(z-court(x))/Math.max(.3,plantedBack(x)-court(x))))
const beds=mergeGeometries([[467.2,courtBank.start],[courtBank.start,courtBank.end],[courtBank.end,523.4],[534.6,eastWallJoinX],[eastWallJoinX,plantEnd]].map(([a,b])=>
 band(a,b,court,plantedBack,plantedY,4)))
const northLanding=band(523.43,534.57,court,()=>-81.18,(x,_z,t)=>corridorY(x,court(x))*(1-t)+.72*t,3)
const curbs:BufferGeometry[]=[]
function kerb(a:number,b:number,edge:Edge,side:number){
 const l=(x:number)=>edge(x)+(side<0?-.115:0),r=(x:number)=>edge(x)+(side<0?0:.115)
 const h=(x:number,t:number)=>corridorY(x,edge(x))+.094-(t<.18||t>.82?.026:0)
 curbs.push(band(a,b,l,r,(x,_z,t)=>h(x,t),7))
 // Visible shoulder cheek with a small arris; no paper-thin painted boundary.
 const inner=(x:number)=>edge(x)-side*.014,outer=(x:number)=>edge(x)
 curbs.push(band(a,b,side===1?inner:outer,side===1?outer:inner,(x,_z,t)=>corridorY(x,edge(x))+.003+.065*(side===1?t:1-t),1))
}
kerb(467.2,542.15,dorm,-1);kerb(550.10,633.6,dorm,-1)
kerb(467.2,523.42,court,1);kerb(534.58,plantEnd,court,1)
const kerbs=mergeGeometries(curbs)
const joints:BufferGeometry[]=[]
function kerbJoints(a:number,b:number,edge:Edge,side:number){
 const left=(x:number)=>edge(x)+(side<0?-.091:.024),right=(x:number)=>edge(x)+(side<0?-.024:.091)
 for(let x=a+.58;x<b-.04;x+=.82+.05*Math.sin(x*.63)){
   joints.push(band(x-.007,x+.007,left,right,(u)=>corridorY(u,edge(u))+.096,1,.014))
 }
}
kerbJoints(467.2,542.15,dorm,-1);kerbJoints(550.10,633.6,dorm,-1)
kerbJoints(467.2,523.42,court,1);kerbJoints(534.58,plantEnd,court,1)
const curbJoints=mergeGeometries(joints)
const lids:BufferGeometry[]=[],slots:BufferGeometry[]=[]
for(const x of [481.65,501.2]){
 const cz=(u:number)=>dorm(u)-.49
 lids.push(band(x-.30,x+.30,u=>cz(u)-.19,u=>cz(u)+.19,(u,z)=>westLawnY(u,z)+.014,3,.16))
 for(let j=0;j<7;j++){
  const u=x-.23+j*.076
  slots.push(band(u-.010,u+.010,v=>cz(v)-.145,v=>cz(v)+.145,(v,z)=>westLawnY(v,z)+.016,1,.02))
 }
}
const lawnLids=mergeGeometries(lids),lidSlots=mergeGeometries(slots)
let seed=16453
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
// The real wall foot is a waist-low-to-ankle-height, tightly packed
// evergreen groundcover. Model small curved paired leaf blades on spreading
// shoots rather than the previous tall, angular grass ribbons.
const pp:number[]=[],cc:number[]=[],ix:number[]=[],tints=['#748a43','#849a4c','#6b873c','#95a85d','#506c35','#a0ac60','#658336'].map(c=>new Color(c))
function blade(x:number,y:number,z:number,angle:number,len:number,w:number,rise:number,C:Color){
 const dx=Math.cos(angle),dz=Math.sin(angle),base=pp.length/3
 const midX=x+dx*len*.48,midZ=z+dz*len*.48
 pp.push(x,y,z,midX-dz*w,y+rise*.79,midZ+dx*w,midX,y+rise+.008,midZ,midX+dz*w,y+rise*.73,midZ-dx*w,x+dx*len,y+rise*.58,z+dz*len)
 for(const k of [.67,.88,1.05,.83,1.01])cc.push(C.r*k,C.g*k,C.b*k)
 ix.push(base,base+1,base+2,base,base+2,base+3,base+1,base+4,base+2,base+2,base+4,base+3)
}
for(let x=467.4;x<plantEnd-.10;x+=.23){
 if(x>523.28&&x<534.71)continue
 const lo=court(x)+.12,hi=plantedBack(x)-.09
 for(let z=lo;z<hi;z+=.22){
  const px=x+(rand()-.5)*.13,pz=Math.max(lo,Math.min(hi,z+(rand()-.5)*.11))
  const py=plantedY(px,pz),a=rand()*6.283,variation=.82+.36*rand(),h=(.14+.11*rand())*variation
  // Two scales of foliage: short dark understorey and raised pale tips.
  for(let j=0;j<4;j++){
   const angle=a+j*2.399+rand()*.46,dx=Math.cos(angle),dz=Math.sin(angle),shoot=(.070+.058*rand())*variation
   for(let k=0;k<3;k++){
    const t=.24+k*.38,mx=px+dx*shoot*t,mz=pz+dz*shoot*t
    if(mz<lo-.02||mz>hi+.02)continue
    const C=tints[(rand()*tints.length)|0],len=(.052+.053*rand())*variation,w=(.014+.016*rand())*variation
    blade(mx,py+h*(.46+.48*t),mz,angle+(k%2?-1:1)*(.72+rand()*.48),len,w,.020+.034*rand(),C)
   }
   const C=tints[(rand()*tints.length)|0]
   blade(px+dx*shoot*.87,py+h*.86,pz+dz*shoot*.87,angle,.07+.04*rand(),.018+.010*rand(),.018+.025*rand(),C)
  }
 }
}
const leaves=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pp,3)).setAttribute('color',new Float32BufferAttribute(cc,3));leaves.setIndex(ix);leaves.computeVertexNormals()
// Fine mineral aggregate for the separate concrete branch and landing.
const side=128,data=new Uint8Array(side*side*4)
for(let i=0;i<side*side;i++){const x=i%side,z=(i/side)|0
 const v=229+5*Math.sin(x*Math.PI/64)*Math.cos(z*Math.PI/32)+rand()*12
 data[i*4]=v;data[i*4+1]=v-.9;data[i*4+2]=v-1.8;data[i*4+3]=255
}
const mineral=new DataTexture(data,side,side,RGBAFormat)
mineral.wrapS=mineral.wrapT=RepeatWrapping;mineral.repeat.set(.40,.40);mineral.colorSpace=SRGBColorSpace;mineral.needsUpdate=true
// Keep the separate north steps landing and dorm branches as concrete.
export function CorridorConcrete(){
 return <meshStandardMaterial color="#bcbab5" map={mineral} roughness={.97} metalness={0}/>
}
// Match the west Y-junction and the east bend in plan-space UVs.
export function CorridorAsphalt(){
 return <CampusSurface id="asphalt_02" color="#737e83" repeat={[0.15,0.15]} double/>
}
export function ChongdeCorridor(){return <group name="chongde-south-avenue">
 <mesh geometry={asphalt} receiveShadow><CorridorAsphalt/></mesh>
 <mesh geometry={stripe} receiveShadow><meshStandardMaterial color="#efebdc" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>
 <mesh geometry={yellow} receiveShadow><meshStandardMaterial color="#ebbb40" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>
 <mesh geometry={hood} receiveShadow castShadow><meshStandardMaterial vertexColors side={DoubleSide}/></mesh>
 <ChongdeBank/>
 <mesh geometry={lawn} receiveShadow><CampusSurface id="grass_worn" color="#dec98f" repeat={[.47,.47]} double/></mesh>
 <mesh geometry={beds} receiveShadow><CampusSurface id="leafy_grass" color="#829353" repeat={[.67,.67]} double/></mesh>
 <mesh geometry={leaves} receiveShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={1}/></mesh>
 <mesh geometry={northLanding} receiveShadow><CorridorConcrete/></mesh>
 <mesh geometry={walkway} receiveShadow><CampusSurface id="precast_stone_paving" color="#aaa9a1" repeat={[.75,.75]} double/></mesh>
 <mesh geometry={kerbs} receiveShadow><meshStandardMaterial color="#a7a69b" roughness={.93}/></mesh>
 <mesh geometry={curbJoints} receiveShadow><meshStandardMaterial color="#77766d" roughness={1} polygonOffset polygonOffsetFactor={-1}/></mesh>
 <mesh geometry={lawnLids} receiveShadow><meshStandardMaterial color="#62665f" roughness={.91}/></mesh>
 <mesh geometry={lidSlots} receiveShadow><meshStandardMaterial color="#383c3a" roughness={.93}/></mesh>
 <ChongdeAvenueTrees/>
 </group>}
