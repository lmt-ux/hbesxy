import { BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, RepeatWrapping, RGBAFormat, SRGBColorSpace } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { corridorEdges, corridorY, avenueBikes, bedBack, courtBank, courtBedY, eastWalkWidth, westLawnY, westVergeBack } from '../../../config/northCurve'
import { CampusSurface } from '../../../engine/components/CampusSurface'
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
const stripe=band(467.2,633.6,x=>court(x)-.23,x=>court(x)-.132,paint,1,.20)
const dashes:BufferGeometry[]=[]
for(let x=470.28;x+1.87<633.6;x+=3.74){
  dashes.push(band(x,x+1.87,u=>center(u)-.061,u=>center(u)+.061,paint,1,.20))
}
const yellow=mergeGeometries(dashes)
const hood=scooterHoods([avenueBikes[0]])
const walkway=band(554.5,632,x=>dorm(x)-eastWalkWidth(x),dorm,(x)=>corridorY(x,dorm(x))+.093)
const lawn=band(467.2,542.15,westVergeBack,dorm,westLawnY,16,.32)
const beds=mergeGeometries([[467.2,courtBank.start],[courtBank.start,courtBank.end],[courtBank.end,523.4],[534.6,556]].map(([a,b])=>
 band(a,b,court,bedBack,courtBedY,4)))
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
kerb(467.2,523.42,court,1);kerb(534.58,633.6,court,1)
const kerbs=mergeGeometries(curbs)
let seed=16453
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
// Dense narrow arching leaves with 3-D folded profiles, rather than clipped balls.
const pp:number[]=[],cc:number[]=[],ix:number[]=[],tints=['#556e36','#789543','#68853b','#8d9c50','#476730','#82934a'].map(c=>new Color(c))
for(let x=468;x<555.9;x+=.17){
 if(x>523.3&&x<534.7)continue
 const lo=court(x)+.16,hi=bedBack(x)-.14
 for(let z=lo;z<hi;z+=.17){const px=x+(rand()-.5)*.18,pz=z+(rand()-.5)*.12
  const py=courtBedY(px,pz),scale=.9+.36*rand(),rot=rand()*6.28
  for(let j=0;j<7;j++){const a=rot+j*2.38+rand()*.45,dx=Math.cos(a),dz=Math.sin(a),w=(.012+rand()*.012)*scale
   const h=(.19+rand()*.17)*scale,len=(.20+rand()*.18)*scale,b=pp.length/3,mx=px+dx*len*.46,mz=pz+dz*len*.46
   pp.push(px,py,pz,mx-dz*w,py+h*.84,mz+dx*w,mx,py+h,mz,mx+dz*w,py+h*.86,mz-dx*w,px+dx*len,py+h*.51,pz+dz*len)
   const C=tints[Math.floor(rand()*tints.length)]
   for(const k of [.48,.80,1,.72,.94])cc.push(C.r*k,C.g*k,C.b*k)
   ix.push(b,b+1,b+2,b,b+2,b+3,b+1,b+4,b+2,b+2,b+4,b+3)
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
 <ChongdeAvenueTrees/>
 </group>}
