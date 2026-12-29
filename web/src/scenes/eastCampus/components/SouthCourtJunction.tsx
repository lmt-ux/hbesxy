import { BufferGeometry, DoubleSide, Float32BufferAttribute, Color } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Point } from '../../../config/sitePlan'
import type { Polygon } from 'polygon-clipping'
import { southCourtFloor,junctionStart,junctionEnd,junctionWest,junctionEast,southJunctionY,southJunctionSidewalkY,junctionWestBack,southJunctionTrees,southJunctionBin } from '../../../config/southCourtPlan'
import { gymSouthRoadY } from '../../../config/southCampusRoadPlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { CorridorAsphalt } from './ChongdeCorridor'
import { Kit,SiteKit } from '../../../engine/components/SiteKit'
import { Streetscape } from '../../../engine/components/Streetscape'
import { getRoundedBoxGeometry } from '../../../engine/schoolKit/geometry'
import { strip,surface } from '../../../service/landscapeGeometry'
import { terrainService } from '../../../service/terrainService'

const y=southJunctionY
const pts=(a:number,b:number,step=.23)=>Array.from({length:Math.ceil((b-a)/step)+1},(_,i)=>a+(b-a)*i/Math.ceil((b-a)/step))
const zs=pts(junctionStart,junctionEnd,.18)
const west=zs.map((z):Point=>[junctionWest(z),z])
const east=zs.map((z):Point=>[junctionEast(z),z])
const pavement=surface([strip(west,east)],y,.36)
const westBack=zs.map((z):Point=>[junctionWestBack(z),z])
const eastBack=zs.map((z):Point=>[Math.min(484,junctionEast(z)+2),z])
const sidewalk=surface([strip(westBack,west),strip(east,eastBack)],southJunctionSidewalkY,.35)
const curbs:BufferGeometry[]=[]
for(const line of [west,east]){
 for(let i=0;i<line.length-1;i++){
  const [x,z]=line[i],[u,v]=line[i+1],dx=u-x,dz=v-z,d=Math.hypot(dx,dz),mx=(x+u)/2,mz=(z+v)/2
  if(d<.001)continue
  const g=getRoundedBoxGeometry(.18,.155,d+.012,.023,1).clone()
  g.rotateY(Math.atan2(dx,dz));g.translate(mx,y(mx,mz)+.068,mz);curbs.push(g)
 }
}
const curbMesh=mergeGeometries(curbs)
const kit=new Kit(),streets=new Streetscape(kit)
const box=(x:number,yy:number,z:number,w:number,h:number,d:number,c:string)=>kit.boxes.push([x,yy,z,w,h,d,c])
const yellow:Polygon[]=[],white:Polygon[]=[]
function paintLine(out:Polygon[],points:Point[],w:number){
 const a:Point[]=[],b:Point[]=[]
 for(let i=0;i<points.length;i++){
 const p=points[i],lo=points[Math.max(0,i-1)],hi=points[Math.min(points.length-1,i+1)],d=Math.hypot(hi[0]-lo[0],hi[1]-lo[1])||1
 const nx=(hi[1]-lo[1])*w/(2*d),nz=(lo[0]-hi[0])*w/(2*d)
 a.push([p[0]+nx,p[1]+nz]);b.push([p[0]-nx,p[1]-nz])
 }
 out.push(strip(a,b))
}
for(let z=100.15;z<110.6;z+=2.75)paintLine(yellow,[[477,z],[477,Math.min(110.6,z+1.35)]],.125)
// Forward readable "20", as seen in the right northbound lane; no floating text sprite.
const glyph=(x:number,z:number,a:number,b:number):Point=>[x+a*.90,z+b*2.35]
const two:Point[]=[[0,.0],[-.39,-.02],[-.38,-.43],[.36,-.43],[.40,-.12],[.26,.0],[-.39,.36],[-.39,.46],[.40,.46]].map(([a,b])=>glyph(478.15,105.65,a,b))
paintLine(white,two.slice(2),.105)
const zero:Point[]=Array.from({length:33},(_,i)=>{
 const a=i*Math.PI/16
 return glyph(479.18,105.65,.39*Math.cos(a),.46*Math.sin(a))
})
paintLine(white,zero,.105)
const yellowMesh=surface(yellow,(x,z)=>y(x,z)+.011,.18)
const whiteMesh=surface(white,(x,z)=>y(x,z)+.012,.17)
// Flush storm-water grate just before the inner bend, aligned to the common
// horizontal road. The two speed strips are supplied exactly once by that road.
const gx=469.95,gz=114.08,gy=gymSouthRoadY(gx,gz)
box(gx,gy+.006,gz,.85,.022,.43,'#555b5b')
for(let j=0;j<10;j++)box(gx-.35+j*.078,gy+.020,gz,.032,.013,.35,'#333a3c')
for(const dz of [-.185,.185])box(gx,gy+.018,gz+dz,.81,.014,.034,'#969d9a')
// Small dark street waste bin placed on the inside tiled sidewalk.
const [bx,bz]=southJunctionBin,by=y(bx,bz)+.135
const trash=getRoundedBoxGeometry(.43,.93,.39,.043,2)
box(bx,by+.09,bz,.48,.11,.44,'#414646')
box(bx,by+.94,bz,.49,.09,.45,'#293032')
box(bx,by+.72,bz+.201,.28,.20,.025,'#151b1b')
box(bx,by+.58,bz+.208,.23,.023,.023,'#828b8a')
box(bx,by+.39,bz+.206,.083,.09,.020,'#a9aea9')
const soil=surface([strip(pts(100,110.1,.35).map((z):Point=>[482.85,z]),pts(100,110.1,.35).map((z):Point=>[484,z]))],
 (x,z)=>{
  const t=Math.max(0,Math.min(1,(x-482.85)/1.15))
  return (y(482.85,z)+.07)*(1-t)+southCourtFloor*t+.009
 },.34)
// Whitewashed winter trunks, irregular tapered branches and sparse fine crown leaves.
let seed=651
const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const lp:number[]=[],lc:number[]=[]
for(let i=0;i<southJunctionTrees.length;i++){
 const [x,z]=southJunctionTrees[i],base=i>=2?y(482.85,z)*.58+southCourtFloor*.42:terrainService.getHeight(x,z)+.03,h=6.8+rng()*1.7,rr=.10+rng()*.04,az=rng()*6.283
 const spine=(t:number):[number,number,number]=>[x+.27*t*t*Math.cos(az),base+h*t,z+.29*t*t*Math.sin(az)]
 streets.stem([x,base-.06,z],spine(1.15/h),rr,rr*.94,'#efeee7',9)
 let prev=spine(1.15/h)
 for(const t of [.31,.48,.65,.83,1]){
 const p=spine(t);streets.stem(prev,p,rr*(1-(prev[1]-base)/h)+.004,rr*(1-t)+.003,'#5e5446',8);prev=p
 }
 for(let j=0;j<11;j++){
 const t=.25+j*.058+rng()*.015,r=spine(t),a=az+j*2.399+rng()*.34,l=(1-t)*2.7+.35
 const m:[number,number,number]=[r[0]+Math.cos(a)*l*.41,r[1]+.52,r[2]+Math.sin(a)*l*.41]
 const e:[number,number,number]=[r[0]+Math.cos(a)*l,r[1]+1.05+(1-t)*1.30,r[2]+Math.sin(a)*l]
 streets.stem(r,m,.045*(1-t)+.009,.025,'#645748',6);streets.stem(m,e,.025,.006,'#5e5446',6)
 for(let b=1;b<=5;b++){
 const k=b/6,p:[number,number,number]=[m[0]+(e[0]-m[0])*k,m[1]+(e[1]-m[1])*k,m[2]+(e[2]-m[2])*k]
 const t0=a+(b%2?1:-1)*(.38+rng()*.75),q:[number,number,number]=[p[0]+Math.cos(t0)*(.4+rng()*.45),p[1]+.29+rng()*.58,p[2]+Math.sin(t0)*(.4+rng()*.44)]
 streets.stem(p,q,.009,.0024,'#605546',4)
 if((j+i)%4!==0)for(let leaf=0;leaf<12;leaf++){
 const pos=[q[0]+(rng()-.5)*.46,q[1]+(rng()-.5)*.32,q[2]+(rng()-.5)*.46],a=rng()*6.283,w=.024+rng()*.018,l=.06+rng()*.06
 const col=new Color(['#857c44','#9c9254','#6d7749','#b3a56b'][leaf%4])
 for(const [u,v] of [[0,0],[.5,-1],[1,0],[0,0],[1,0],[.5,1]]){
 lp.push(pos[0]+Math.cos(a)*u*l-Math.sin(a)*v*w,pos[1]+.025*Math.sin(u*3),pos[2]+Math.sin(a)*u*l+Math.cos(a)*v*w);lc.push(col.r,col.g,col.b)
 }
 }
 }
 }
}
const canopy=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(lp,3)).setAttribute('color',new Float32BufferAttribute(lc,3));canopy.computeVertexNormals()
const trunk=streets.geometry()
export function SouthCourtJunction(){return <group name="surveyed-gym-south-left-turn">
 <mesh geometry={pavement} receiveShadow><CorridorAsphalt/></mesh>
 <mesh geometry={sidewalk} receiveShadow><CampusSurface id="precast_stone_paving" color="#aaa9a1" repeat={[.88,.88]} double/></mesh>
 <mesh geometry={curbMesh} castShadow receiveShadow><CampusSurface id="concrete_pavement" color="#b9b5a8" repeat={[.8,.8]}/></mesh>
 <mesh geometry={soil} receiveShadow><CampusSurface id="leafy_grass" color="#8d986f" repeat={[.72,.72]} double/></mesh>
 <mesh geometry={yellowMesh} receiveShadow><meshStandardMaterial color="#d8b255" roughness={.94} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>
 <mesh geometry={whiteMesh} receiveShadow><meshStandardMaterial color="#ecece3" roughness={.93} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>
 <SiteKit kit={kit}/>
 <mesh geometry={trash} position={[bx,by+.48,bz]} castShadow receiveShadow><meshStandardMaterial color="#3c4141" roughness={.87}/></mesh>
 <mesh geometry={trunk} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.93}/></mesh>
 <mesh geometry={canopy} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.96} side={DoubleSide}/></mesh>
 </group>}
