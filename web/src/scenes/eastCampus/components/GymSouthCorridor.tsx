import { BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Point } from '../../../config/sitePlan'
import {
  gymSouthRoadWest, gymSouthRoadNorth, gymSouthRoadSouth, gymSouthRoadSeam,
  gymSouthRoadY, gymSouthWallZ, gymSouthSpeedBumps, gymSouthTeeX, gymSouthWallRuns, gymSouthWallPierXs, gymSouthWallTreePlan, gymSouthLampXs,
} from '../../../config/southCampusRoadPlan'
import { gymFrontageY } from '../../../config/gymSouthFrontagePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { strip, surface } from '../../../service/landscapeGeometry'
import { terrainService } from '../../../service/terrainService'
import { GymSouthFrontageDetail } from './GymSouthFrontageDetail'

// Video A 00:22.5–00:44.5. One uninterrupted road, no invented centerline.
// The light new concrete begins at x484.5; the old worn grey road ends here.
const west=gymSouthRoadWest,east=gymSouthRoadSeam,north=gymSouthRoadNorth,south=gymSouthRoadSouth
const ground=(x:number,z:number)=>terrainService.getHeight(x,z)
const samples=(a:number,b:number,step=.5)=>{
 const n=Math.max(1,Math.ceil((b-a)/step))
 return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
}
const rect=(x0:number,x1:number,z0:number,z1:number)=>strip([[x0,z0],[x1,z0]],[[x0,z1],[x1,z1]])
const xs=[...new Set([...samples(west,east,.55),415,422.5,426,430,434,440,445,460,470,477,480])].sort((a,b)=>a-b)
export const gymSouthRoadMesh=surface([strip(xs.map(x=>[x,north]),xs.map(x=>[x,south]))],gymSouthRoadY,.60)

// Shrink-cracks and seams remain irregular and subtle: they are not painted
// lane markings. 00:25–00:41 clearly shows old longitudinal concrete joints.
const crackParts:BufferGeometry[]=[]
function crack(points:Point[],w=.017){
 const p:number[]=[],uv:number[]=[],ix:number[]=[]
 for(let i=0;i<points.length;i++){
  const [x,z]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/len,nz=(b[0]-a[0])/len
  for(const s of [-1,1]){
   const u=x+s*w*nx/2,v=z+s*w*nz/2
   p.push(u,gymSouthRoadY(u,v)+.004,v);uv.push(u,-v)
  }
  if(i){const k=i*2;ix.push(k-2,k,k-1,k-1,k,k+1)}
 }
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3)).setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals();crackParts.push(g)
}
for(const [a,b,cz] of [[379,406,117.14],[406.3,430,117.30],[430.3,460,117.15],[460.3,484.28,117.22]]){
 const pts=samples(a,b,.72).map((x):Point=>[x,cz+.07*Math.sin(x*.9)+.05*Math.sin(x*1.73)])
 crack(pts,.023)
}
for(const [x,i] of [389.8,403.5,417.6,430.8,443.3,454.7,468.9,480.8].map((x,i)=>[x,i])){
 const pts=samples(north+.12,south-.12,.55).map((z):Point=>[x+.13*Math.sin(z*1.5+i)+.055*Math.sin(z*4.8+i),z])
 crack(pts,.015)
}
for(const pts of [[[421.9,117.34],[422.25,117.95],[422.15,118.43],[423.25,119.16]],[[453.3,117.13],[454.1,116.37],[454.32,115.76]],[[473.4,117.1],[472.4,117.84],[472.62,118.51],[472.1,119.16]]] as Point[][])crack(pts,.021)
const cracks=mergeGeometries(crackParts)!

// Camera passes the first and second low black/yellow rubber strips at
// 00:29.2 and 00:44.1. The bevel follows the real road, including crossfall.
const bumpParts:[BufferGeometry[],BufferGeometry[]]=[[],[]]
for(const x of gymSouthSpeedBumps){
 const z0=north+.11,z1=south-.11,n=Math.ceil((z1-z0)/.51),step=(z1-z0)/n
 for(let i=0;i<n;i++){
  const a=z0+i*step+.013,b=z0+(i+1)*step-.013
  const p:number[]=[],ix:number[]=[]
  for(const [dx,y] of [[-.20,0],[-.14,.028],[-.07,.050],[.07,.050],[.14,.028],[.20,0]]){
   for(const z of [a,b])p.push(x+dx,gymSouthRoadY(x+dx,z)+y+.004,z)
  }
  for(let l=0;l<5;l++){const k=l*2;ix.push(k,k+2,k+1,k+1,k+2,k+3)}
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
  bumpParts[i%2].push(g)
 }
}
const bumpBlack=mergeGeometries(bumpParts[0])!,bumpYellow=mergeGeometries(bumpParts[1])!
const southWallRuns=gymSouthWallRuns
const wallZ=gymSouthWallZ
// Main curb is continuous except for the true T mouth, with a narrow bed to
// the brick wall. The frontage agent owns the north-side granite curb.
const curbParts:BufferGeometry[]=[]
for(const [a,b] of [[west,gymSouthTeeX-7.7],[gymSouthTeeX+7.7,east]]){
 const p:number[]=[],ix:number[]=[]
 for(const [i,x] of samples(a,b,.5).entries()){
  const y=gymSouthRoadY(x,south)
  for(const [z,t] of [[south,-.035],[south+.18,-.035],[south+.18,.075],[south+.156,.10],[south+.024,.10],[south,.075]])p.push(x,y+t,z)
  if(i)for(let j=0;j<6;j++){const k=(i-1)*6,o=(j+1)%6;ix.push(k+j,k+6+j,k+o,k+o,k+6+j,k+6+o)}
 }
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();curbParts.push(g)
}
const southCurbs=mergeGeometries(curbParts)!
const shoulder=surface(southWallRuns.map(([a,b])=>rect(a,b,south+.18,wallZ-.16)),(x,z)=>ground(x,z)+.008,.66)

// Real weathered brick wall and pilasters, separate cap and properly wrapped
// masonry UVs. The wall is longitudinally graded (no floating long beam).
function wallShell(a:number,b:number,half:number,low:number,high:number){
 const pos:number[]=[],uv:number[]=[],idx:number[]=[]
 const xx=samples(a,b,.65)
 for(let side=0;side<4;side++){
  const profile=[[-half,low],[half,low],[half,high],[-half,high]]
  const p0=profile[side],p1=profile[(side+1)%4],vStart=pos.length/3
  for(const [i,x] of xx.entries()){
   const y=ground(x,wallZ)
   for(const [dz,h] of [p0,p1]){pos.push(x,y+h,wallZ+dz);uv.push(x,h+dz)}
   if(i){const k=vStart+(i-1)*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}
  }
 }
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pos,3)).setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals();return g
}
const masonry=mergeGeometries(southWallRuns.map(([a,b])=>wallShell(a,b,.13,-.04,1.95)))!
const coping=mergeGeometries(southWallRuns.map(([a,b])=>wallShell(a,b,.19,1.95,2.03)))!
const pierParts:BufferGeometry[]=[],capParts:BufferGeometry[]=[]
const wallTrees:Plant[]=[]
for(const x of gymSouthWallPierXs){
 const y=ground(x,wallZ)
 pierParts.push(new BoxGeometry(.47,2.19,.46).translate(x,y+1.095,wallZ))
 capParts.push(new BoxGeometry(.59,.10,.57).translate(x,y+2.24,wallZ))
 capParts.push(new BoxGeometry(.48,.06,.46).translate(x,y+2.32,wallZ))
}
const piers=mergeGeometries(pierParts)!,caps=mergeGeometries(capParts)!
for(const {x:u,z,base:x} of gymSouthWallTreePlan){
 const h=4.9+.85*Math.sin(x*.84),spread=2.45+.52*Math.cos(x*.6)
 wallTrees.push([u,ground(u,z),z,h,spread,x*.57])
}
// Low, individually tapered strap-leaf groundcover against the wall (no
// artificial spherical hedges). Vary blade size/color within every tuft.
const leafPos:number[]=[],leafCol:number[]=[],leafIndex:number[]=[]
const rand=(v:number)=>{const q=Math.sin(v*127.1+19.2)*43758.5453;return q-Math.floor(q)}
const palettes=['#405328','#556b37','#73834f','#485f30','#76834c'].map(c=>new Color(c))
for(const [a,b] of southWallRuns)for(let x=a+.18;x<b-.15;x+=.23){
 for(let j=0;j<11;j++){
  const seed=x*37+j*13.8,z=south+.27+rand(seed+2)*1.0,u=x+(rand(seed+3)-.5)*.22
  const y=ground(u,z)+.012,h=.20+.22*rand(seed+4),w=.019+.016*rand(seed+5),th=rand(seed+6)*Math.PI*2
  const dx=Math.cos(th),dz=Math.sin(th),bend=.13+.12*rand(seed+9),base=leafPos.length/3
  const col=palettes[Math.floor(rand(seed+10)*palettes.length)]
  const n=[[-w,0,0],[w,0,0],[-w*.62,h*.65,bend*.35],[w*.62,h*.65,bend*.35],[0,h,bend]]
  for(const [s,v,t] of n){leafPos.push(u-dz*s+dx*t,y+v,z+dx*s+dz*t);leafCol.push(col.r,col.g,col.b)}
  leafIndex.push(base,base+1,base+2,base+1,base+3,base+2,base+2,base+3,base+4)
 }
}
const leaves=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(leafPos,3)).setAttribute('color',new Float32BufferAttribute(leafCol,3))
leaves.setIndex(leafIndex);leaves.computeVertexNormals()

// White swan-neck luminaires follow the real north walkway; rectangular
// gutter grates sit inside the carriageway, never across the walking strip.
const lamps:BufferGeometry[]=[],gutter=new Kit(ground)
const lampXs=gymSouthLampXs
for(const x of lampXs){
 const z=north-.38,y=gymFrontageY(x,z)
 const pts=[[0,0],[0,.3],[0,4.4],[.12,5.10],[.52,5.55],[1.18,5.75]].map(([dz,dy])=>new Vector3(x,y+dy,z+dz))
 const tube=new TubeGeometry(new CatmullRomCurve3(pts),24,.055,8,false)
 lamps.push(tube.toNonIndexed()); const cylinder=new CylinderGeometry(.085,.11,.62,10).translate(x,y+.31,z);lamps.push(cylinder.toNonIndexed())
 lamps.push(new BoxGeometry(.28,.09,.56).translate(x,y+5.76,z+1.35).toNonIndexed())
}
const lampGeo=mergeGeometries(lamps)!
for(const x of [482,463.5,446.5,429.2,414.3,398.2]){
 const z=north+.39,y=gymSouthRoadY(x,z)
 gutter.slab([x,z,.79,.47],'#777b79',y+.008,.015)
 gutter.slab([x,z,.67,.37],'#353b3a',y+.013,.013)
 for(let j=-3;j<=3;j++)gutter.slab([x+j*.087,z,.032,.34],'#777c79',y+.023,.014)
}
export const gymSouthMiddleMeshSet={road:gymSouthRoadMesh,cracks,bumpBlack,bumpYellow,southCurbs,masonry,coping,shoulder,leaves}
export function GymSouthCorridor(){
 return <group name="video-A-south-road-middle">
  <mesh name="south-road-worn-cracked-concrete" geometry={gymSouthRoadMesh} receiveShadow>
   <CampusSurface id="dirty_concrete" color="#b2b5b1" repeat={[.16,.16]} double/>
  </mesh>
  <mesh geometry={cracks} receiveShadow><meshStandardMaterial color="#686e6c" roughness={.97} transparent opacity={.75} depthWrite={false} side={DoubleSide}/></mesh>
  <mesh name="2 rubber speed humps" geometry={bumpBlack} receiveShadow><meshStandardMaterial color="#343936" roughness={.98} side={DoubleSide}/></mesh>
  <mesh geometry={bumpYellow} receiveShadow><meshStandardMaterial color="#c8ad43" roughness={.91} side={DoubleSide}/></mesh>
  <mesh geometry={southCurbs} castShadow receiveShadow><meshStandardMaterial color="#a8aaa3" roughness={.96} side={DoubleSide}/></mesh>
  <mesh geometry={shoulder} receiveShadow><CampusSurface id="leafy_grass" color="#526b3c" repeat={[.64,.64]} double/></mesh>
  <mesh geometry={masonry} receiveShadow castShadow><CampusSurface id="red_brick" color="#b18a6d" repeat={[.75,.75]} double/></mesh>
  <mesh geometry={piers} receiveShadow castShadow><CampusSurface id="red_brick" color="#b18a6d" repeat={[.75,.75]} double/></mesh>
  <mesh geometry={coping} receiveShadow castShadow><meshStandardMaterial color="#696962" roughness={.95} side={DoubleSide}/></mesh>
  <mesh geometry={caps} receiveShadow castShadow><meshStandardMaterial color="#e2e3da" roughness={.94}/></mesh>
  <mesh geometry={leaves} receiveShadow><meshStandardMaterial vertexColors roughness={.94} side={DoubleSide}/></mesh>
  <TreeStand plants={wallTrees} species="Ash Small" limewash />
  <mesh geometry={lampGeo} castShadow><meshStandardMaterial color="#e6e9e6" roughness={.58} metalness={.18}/></mesh>
  <SiteKit kit={gutter}/>
  <GymSouthFrontageDetail/>
 </group>
}

