import { BufferGeometry, DataTexture, Float32BufferAttribute, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { surface } from '../../../service/landscapeGeometry'
import { terrainService } from '../../../service/terrainService'
import type { Point } from '../../../config/sitePlan'
import { stadiumVergeApronHeight as height, stadiumVergeStair as s, stadiumVergeTread, stadiumVergeTree, stadiumSidewalkBackX, lowerNorth, lowerSouth,treadRun,stadiumLaneStart } from '../stadiumPlazaApproachPlan'

const ground=(x:number,z:number)=>terrainService.getHeight(x,z)
const samples=(a:number,b:number,step:number,fn:(v:number)=>Point)=>Array.from({length:Math.ceil((b-a)/step)+1},(_,i)=>fn(a+(b-a)*i/Math.ceil((b-a)/step)))
const north=samples(stadiumLaneStart,stadiumSidewalkBackX(lowerNorth(stadiumLaneStart)),.40,x=>[x,lowerNorth(x)])
const south=samples(stadiumLaneStart,stadiumSidewalkBackX(s.foot),.40,x=>[x,lowerSouth(x)])

// Closed fronts, not a zero-thickness blue sheet suspended over the grass.
function skirt(line:Point[]){
 const p:number[]=[],uv:number[]=[],idx:number[]=[]
 line.forEach(([x,z],i)=>{
  const top=height(x,z);p.push(x,top,z,x,Math.min(ground(x,z)-.08,top-.14),z)
  uv.push(x+z,top,x+z,top-.18)
  if(i){const k=2*i;idx.push(k-2,k,k-1,k,k+1,k-1)}
 })
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
const edges=mergeGeometries([skirt(north),skirt(south.slice().reverse())])!

// Fine mineral grain on the vertical granite faces and coping; the actual
// campus concrete_pavement PBR set supplies both horizontal flagstone fields.
function stone(shade:number,noise:number,seed:number){
 const n=128,data=new Uint8Array(n*n*4);const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let j=0;j<n*n;j++){const k=j*4,c=shade+(random()-.5)*2*noise+(random()>.976?-noise*.85:0);data[k]=c+2;data[k+1]=c+2;data[k+2]=c;data[k+3]=255}
 const t=new DataTexture(data,n,n);t.colorSpace=SRGBColorSpace;t.wrapS=t.wrapT=RepeatWrapping;t.minFilter=LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t
}
const wallStone=stone(162,26,818),capStone=stone(213,16,713)
const details=new Kit()
// One solid section: the upper edges are bevels in the mesh, not coplanar
// painted strips. This removes the dotted white comb seen from the high camera.
function stairSection(){
 const p:number[]=[],uv:number[]=[],ids:number[]=[]
 const face=(a:number[],b:number[],c:number[],d:number[],horizontal:boolean)=>{
  const k=p.length/3
  for(const v of [a,b,c,d]){p.push(...v);uv.push(v[0],horizontal?-v[2]:v[1])}
  ids.push(k,k+1,k+2,k,k+2,k+3)
 }
  const x0=s.x-s.half,x1=s.x+s.half
 // Short, level bottom landing completes the stair connection without
 // widening the lane or recreating the old flare. Flush at the road edge.
 face([x1,s.lowerY,s.foot],[x0,s.lowerY,s.foot],[x0,s.lowerY,s.stepStart],[x1,s.lowerY,s.stepStart],true)
 for(let i=0;i<s.steps;i++){
  const a=s.stepStart+i*treadRun, b=i===s.steps-1?s.crest:s.stepStart+(i+1)*treadRun
  const top=stadiumVergeTread(i+1),prev=i?stadiumVergeTread(i):s.lowerY,bevel=.014
  face([x1,prev,a],[x0,prev,a],[x0,top-bevel,a],[x1,top-bevel,a],false)
  face([x1,top-bevel,a],[x0,top-bevel,a],[x0,top,a+bevel],[x1,top,a+bevel],true)
  face([x1,top,a+bevel],[x0,top,a+bevel],[x0,top,b],[x1,top,b],true)
 }
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return g
}
const treads=stairSection()
function retaining(cap:boolean){
 const p:number[]=[],uv:number[]=[],idx:number[]=[]
 const zs=[s.foot-.065,s.foot+.09,s.stepStart+.09,s.crest-.51,s.crest]
 const level=[s.lowerY+.15,s.lowerY+.20,s.lowerY+.20,s.upperY+.355,s.upperY+.355]
 for(const side of [-1,1]){
  const center=s.x+side*(s.half+.14),w=cap?.34:.28
  const ring=(z:number,i:number)=>{
   const top=level[i]+(cap?.054:0),base=cap?level[i]:Math.min(ground(center,z)-.15,s.lowerY-.1)
   return [[center-w/2,base,z],[center+w/2,base,z],[center+w/2,top,z],[center-w/2,top,z]]
  }
  const quad=(a:number[],b:number[],c:number[],d:number[])=>{
   const k=p.length/3
   for(const t of [a,b,c,d]){p.push(...t);uv.push(t[2]*2.4+t[0]*1.8,t[1]*2.5+t[0]*.8)}
   idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  for(let i=0;i<zs.length-1;i++){
   const a=ring(zs[i],i),b=ring(zs[i+1],i+1)
   for(let j=0;j<4;j++){const n=(j+1)%4;quad(a[j],a[n],b[n],b[j])}
   if(i===0)quad(a[0],a[3],a[2],a[1]);if(i===zs.length-2)quad(b[0],b[1],b[2],b[3])
  }
 }
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
const walls=retaining(false),caps=retaining(true)
details.slab([455.5,s.crest+.165,23,.33],'#888b87',s.upperY+.012,.04)
for(const dz of [.026,.061,.096]) details.slab([455.5,s.crest+dz,23,.014],'#414640',s.upperY+.016,.009)
for(let x=444.35;x<467;x+=.93)details.slab([x,s.crest+.20,.009,.25],'#6f736c',s.upperY+.014,.008)
for(const [x,z] of [[455.9,-21.45],[465.4,-22.25]] as const){
 const y=ground(x,z)
 details.cylinders.push([x,y+.105,z,.22,.21,.22,'#435046'],[x,y+.214,z,.22,.019,.22,'#68766a'])
}
const [tx,tz]=stadiumVergeTree
const soilRing=Array.from({length:33},(_,i):Point=>[tx+Math.cos(i*Math.PI/16)*.52,tz+Math.sin(i*Math.PI/16)*.47])
const soil=surface([[soilRing]],(x,z)=>ground(x,z)+.024,.15)
const trees:Plant[]=[[tx,ground(tx,tz)-.035,tz,5.5,2.25,5.8]]
export function StadiumPlazaApproach(){
 return <group name="stadium-terrace-and-landing">
  <mesh geometry={edges} receiveShadow><CampusSurface id="concrete_pavement" color="#a7a8a1" repeat={[.38,.38]} double/></mesh>
  <mesh geometry={treads} castShadow receiveShadow><CampusSurface id="concrete_pavement" color="#c9c9bf" repeat={[.33,.33]}/></mesh>
  <mesh geometry={walls} castShadow receiveShadow><meshStandardMaterial map={wallStone} roughness={.90}/></mesh>
  <mesh geometry={caps} castShadow receiveShadow><meshStandardMaterial map={capStone} roughness={.84}/></mesh>
  <mesh geometry={soil} receiveShadow><meshStandardMaterial color="#79705a" roughness={.97}/></mesh>
  <SiteKit kit={details}/><TreeStand plants={trees} limewash/>
 </group>
}
