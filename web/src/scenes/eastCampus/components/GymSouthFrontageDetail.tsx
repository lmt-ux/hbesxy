import { BufferGeometry, Color, Float32BufferAttribute, DoubleSide } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Point } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { SiteKit, Kit } from '../../../engine/components/SiteKit'
import { Streetscape } from '../../../engine/components/Streetscape'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { terrainService } from '../../../service/terrainService'
import { strip, surface } from '../../../service/landscapeGeometry'
import { gymSouthRoadNorth, gymSouthRoadY } from '../../../config/southCampusRoadPlan'
import {
 gymFrontageWalk,gymEastParking,gymWestParking,gymCourtyard,gymEntryRamp,gymCourtyardY,gymEntryRampBounds,gymEntryRampY,gymEntrySideApronY,
 gymFrontageY,gymFrontageBedY,gymFrontagePlants,gymFrontageCarPlan,gymFrontageTreePlan,gymFrontageHydrant,gymEquipment,gymBin,
} from '../../../config/gymSouthFrontagePlan'

type Rect={x0:number,x1:number,z0:number,z1:number}
function rect(r:Rect){return strip([[r.x0,r.z0],[r.x1,r.z0]],[[r.x0,r.z1],[r.x1,r.z1]])}
function rounded(r:Rect,rr=.30):Point[]{
 const radius=Math.min(rr,(r.x1-r.x0)/4,(r.z1-r.z0)/4)
 const centers: [number,number,number][]=[
  [r.x0+radius,r.z0+radius,Math.PI],[r.x1-radius,r.z0+radius,Math.PI*1.5],
  [r.x1-radius,r.z1-radius,0],[r.x0+radius,r.z1-radius,Math.PI*.5],
 ]
 const p:Point[]=[]
 for(const [x,z,a] of centers)for(let i=0;i<=5;i++){
   const t=a+i*Math.PI/10;p.push([x+Math.cos(t)*radius,z+Math.sin(t)*radius])
 }
 return [...p,p[0]]
}
const walk=surface([rect({...gymFrontageWalk,z1:gymSouthRoadNorth-.18})],gymFrontageY,.53)
const apron=surface([rect(gymCourtyard)],()=>gymCourtyardY,.52)
const ramp=(()=>{
 const a:Point[]=[],b:Point[]=[]
 for(let i=0;i<=28;i++){
  const z=gymEntryRamp.z0+(gymEntryRamp.z1-gymEntryRamp.z0)*i/28,q=gymEntryRampBounds(z)
  a.push([q.x0,z]);b.push([q.x1,z])
 }
 return surface([strip(a,b)],gymEntryRampY,.37)
})()
const sideAprons=(()=>{
 const a:Point[]=[],b:Point[]=[],c:Point[]=[],d:Point[]=[]
 for(let i=0;i<=28;i++){
  const z=gymEntryRamp.z0+(gymEntryRamp.z1-gymEntryRamp.z0)*i/28,edge=gymEntryRampBounds(z)
  a.push([gymCourtyard.x0,z]);b.push([edge.x0,z]);c.push([edge.x1,z]);d.push([gymCourtyard.x1,z])
 }
 return surface([strip(a,b),strip(c,d)],gymEntrySideApronY,.37)
})()
const soil=surface(gymFrontagePlants.map(b=>[rounded(b,.36)]),gymFrontageBedY,.62)
// Only a low rounded stone lip around the dense groundcover. Its buried
// cheek seals the cut/fill at the parking and sidewalk without floating turf.
const edgeP:number[]=[],edgeI:number[]=[]
for(const r of gymFrontagePlants){
 const ring=rounded(r,.36),cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2
 for(let i=0;i+1<ring.length;i++){
  const a=ring[i],b=ring[i+1],base=edgeP.length/3
  for(const [x,z] of [a,b]){
   const dx=cx-x,dz=cz-z,n=Math.hypot(dx,dz)||1
   const y=gymFrontageBedY(x,z)
   edgeP.push(x,y-.22,z,x,y+.025,z,x+dx/n*.065,y+.022,z+dz/n*.065)
  }
  edgeI.push(base,base+3,base+1,base+1,base+3,base+4,base+1,base+4,base+2,base+2,base+4,base+5)
 }
}
const planterEdge=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(edgeP,3))
planterEdge.setIndex(edgeI);planterEdge.computeVertexNormals()
const paverTurf=surface([rect(gymEastParking),rect(gymWestParking)],(x,z)=>gymFrontageY(x,z)-.04,.55)

// Every parking paver has a real perforated eight-sided grass pocket. The
// stone rim bevels toward the pocket; green turf underneath is not painted on.
const p:number[]=[],c:number[]=[],idx:number[]=[]
const seedHash=(v:number)=>{const q=Math.sin(v*73.3148+13.9)*43758.2841;return q-Math.floor(q)}
const stone=new Color('#a2a49a'),soilTone=new Color('#646b55')
function vertex(x:number,y:number,z:number,C:Color,shade:number){
 const i=p.length/3;p.push(x,y,z);c.push(C.r*shade,C.g*shade,C.b*shade);return i
}
function quad(a:number,b:number,c:number,d:number){idx.push(a,c,b,a,d,c)}
for(const box of [gymWestParking,gymEastParking]){
 const nx=Math.round((box.x1-box.x0)/.235),nz=Math.round((box.z1-box.z0)/.235)
 const sx=(box.x1-box.x0)/nx,sz=(box.z1-box.z0)/nz
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const x=box.x0+(i+.5)*sx,z=box.z0+(j+.5)*sz,seed=23+i*8.37+j*92.1
  const ax=sx*.5-.005,az=sz*.5-.005,k=.030,innerX=sx*.31,innerZ=sz*.31
  const oct=(a:number,b:number,r:number):Point[]=>[[-a,-b+r],[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r]]
  const tint=.88+.18*seedHash(seed),r1=oct(ax,az,k),r2=oct(innerX,innerZ,.025),r3=oct(innerX*.94,innerZ*.94,.023)
  const ring=(a:Point[],h:number,C:Color,v:number)=>a.map(([u,w])=>vertex(x+u,gymFrontageY(x+u,z+w)+h,z+w,C,tint*v))
  const outer=ring(r1,-.001,stone,1),lip=ring(r2,-.002,stone,.95),inset=ring(r3,-.030,soilTone,.97)
  for(let v=0;v<8;v++){const n=(v+1)%8;quad(outer[v],outer[n],lip[n],lip[v]);quad(lip[v],lip[n],inset[n],inset[v])}
 }
}
const grateBlocks=new BufferGeometry()
grateBlocks.setAttribute('position',new Float32BufferAttribute(p,3))
grateBlocks.setAttribute('color',new Float32BufferAttribute(c,3));grateBlocks.setIndex(idx);grateBlocks.computeVertexNormals()
const stallLines:BufferGeometry[]=[]
for(const r of [gymEastParking,gymWestParking]){
 const n=Math.round((r.x1-r.x0)/2.5),pitch=(r.x1-r.x0)/n
 for(let i=0;i<=n;i++){
  const x=r.x0+i*pitch
  const a=Math.max(r.x0,x-.033),b=Math.min(r.x1,x+.033)
  stallLines.push(surface([rect({x0:a,x1:b,z0:r.z0+.05,z1:r.z1-.045})],(x,z)=>gymFrontageY(x,z)+.007,.38))
 }
}
const stallPaint=mergeGeometries(stallLines)

// Wide pale square-slab walkway, with aligned slender joints (not a dark
// checkered road texture). All seams stay on the plane of the actual pavers.
const joints:BufferGeometry[]=[]
const w0=gymFrontageWalk.x0,w1=gymFrontageWalk.x1,v0=gymFrontageWalk.z0,v1=gymSouthRoadNorth-.18
const seamY=(x:number,z:number)=>gymFrontageY(x,z)+.002
for(let j=1;j<4;j++){
 const z=v0+(v1-v0)*j/4
 joints.push(surface([rect({x0:w0,x1:w1,z0:z-.006,z1:z+.006})],seamY,1.1))
}
for(let row=0;row<4;row++){
 const za=v0+(v1-v0)*row/4,zb=v0+(v1-v0)*(row+1)/4
 for(let x=w0+.50+(row%2)*.26;x<w1-.02;x+=.56){
  joints.push(surface([rect({x0:x-.006,x1:x+.006,z0:za,z1:zb})],seamY,.56))
 }
}
const tileJoints=mergeGeometries(joints)

// Explicit curb with beveled proud grey top and slotted construction joints,
// stopping exactly on the agreed x471.1 interface to the turning sidewalk.
const curbPos:number[]=[],curbI:number[]=[],curbCol:number[]=[]
const curbColor=new Color('#b8b9b0')
function curbPart(x0:number,x1:number){
 const v=curbPos.length/3
 for(const x of [x0,x1]){
  const z=gymSouthRoadNorth,yt=gymFrontageY(x,z),yb=gymSouthRoadY(x,z)-.04
  for(const [zz,y,t] of [[z-.18,yt,.97],[z-.025,yt+.006,1.03],[z,yt-.023,.92],[z,yb,.83]]){
   curbPos.push(x,y,zz);curbCol.push(curbColor.r*t,curbColor.g*t,curbColor.b*t)
  }
 }
 for(let j=0;j<3;j++){const a=v+j;curbI.push(a,a+4,a+1,a+1,a+4,a+5)}
}
for(let x=w0;x<w1-.001;){
 const b=Math.min(w1,x+.76+.05*Math.sin(x*.43))
 curbPart(x,b-.010);x=b
}
const curbGeo=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(curbPos,3)).setAttribute('color',new Float32BufferAttribute(curbCol,3))
curbGeo.setIndex(curbI);curbGeo.computeVertexNormals()
const k=new Kit(),street=new Streetscape(k)
// Retaining cheek where the higher, planted west terrace meets the lower
// entry court. The eastern lip is lower, so don't duplicate that wall.
{
 const x=gymCourtyard.x0,z=(gymCourtyard.z0+gymCourtyard.z1)/2
 const top=Math.max(gymCourtyardY+.06,gymFrontageBedY(x-.05,z))
 const h=top-gymCourtyardY+.085
 k.boxes.push([x-.075,gymCourtyardY-.085+h/2,z,.15,h,gymCourtyard.z1-gymCourtyard.z0,'#9fa09a'])
 k.boxes.push([x-.075,top+.026,z,.22,.052,gymCourtyard.z1-gymCourtyard.z0,'#c2c3b9'])
}
// Keep the actual campus utility box beside the east wing and two compact
// sorting-bin compartments near the entrance instead of cuboid scenery blobs.
{
 const {x,z,w,d}=gymEquipment,y=terrainService.getHeight(x,z)+.035
 k.boxes.push([x,y+.52,z,w-.15,1.04,d-.16,'#aab4b1'])
 k.boxes.push([x,y+1.10,z,w+.06,.08,d+.05,'#899a9f'])
 for(const j of [-1,1]){
  k.boxes.push([x+j*(w/2),y+.59,z+d*.5,.045,1.18,.045,'#68808b'])
  k.boxes.push([x+j*(w/2),y+.59,z-d*.5,.045,1.18,.045,'#68808b'])
 }
 for(let i=0;i<=Math.round(w/.115);i++){
  const u=x-w/2+w*i/Math.round(w/.115)
  k.boxes.push([u,y+.58,z+d*.5,.023,1.10,.025,'#74868c'])
 }
 for(const side of [-1,1])for(let j=0;j<5;j++)k.boxes.push([x+side*w*.5,y+.58,z-d/2+j*d/4,.025,1.1,.023,'#74868c'])
 for(const h of [.055,1.10])k.boxes.push([x,y+h,z+d*.5,w+.035,.033,.036,'#687b83'])
 const b=gymBin
 k.boxes.push([b.x,gymCourtyardY+.39,b.z,b.w,.78,b.d,'#41484a'])
 k.boxes.push([b.x,gymCourtyardY+.80,b.z,b.w+.04,.055,b.d+.04,'#818c8b'])
 for(const u of [-.17,.17]){
  k.boxes.push([b.x+u,gymCourtyardY+.56,b.z+b.d*.51,.25,.14,.012,'#26292c'])
  k.boxes.push([b.x+u,gymCourtyardY+.35,b.z+b.d*.51,.11,.12,.012,u<0?'#75966b':'#56748b'])
 }
}
const hyd=gymFrontageHydrant,hy=gymFrontageBedY(hyd.x,hyd.z)
street.hydrant(hyd.x,hy,hyd.z)
k.cylinders.push([hyd.x,hy+.045,hyd.z,.28,.09,.28,'#a22c29'])
for(const s of [-1,1])k.cylinders.push([hyd.x+s*.125,hy+.70,hyd.z,.185,.055,.185,'#c43c36',0,0,Math.PI*.5])
for(const x of [430.8,448.7,457.9]){
 const z=gymFrontageWalk.z0+.50
 k.disk(x,z,.255,gymFrontageY(x,z)+.014,'#777976')
 for(let i=-3;i<=3;i++)k.boxes.push([x+i*.057,gymFrontageY(x,z)+.0145,z,.012,.007,.34,'#60645e'])
}

// Merged vegetation geometry. Tiny folded leaves follow irregular clusters
// rather than the earlier spherical foliage blobs; thin living bamboo stems
// run beside the glazing and do not spill into the parking aisles.
const vp:number[]=[],vc:number[]=[],vi:number[]=[]
const leafPalette=['#657f3e','#839652','#4e7136','#92a465','#6a8545','#557640'].map(v=>new Color(v))
const barkPalette=['#74695b','#776e63','#594f46','#8f7e6b']
function leaf(x:number,y:number,z:number,a:number,len:number,w:number,lift:number,tone:Color){
 const k=vp.length/3,dx=Math.cos(a),dz=Math.sin(a),mx=x+dx*len*.48,mz=z+dz*len*.48
 vp.push(x,y,z,mx-dz*w,y+lift*.72,mz+dx*w,mx,y+lift+.009,mz,mx+dz*w,y+lift*.64,mz-dx*w,x+dx*len,y+lift*.52,z+dz*len)
 for(const h of [.68,.89,1.06,.82,1.0])vc.push(tone.r*h,tone.g*h,tone.b*h)
 vi.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
}
for(const [i,b] of gymFrontagePlants.entries()){
 for(let x=b.x0+.16;x<b.x1-.15;x+=.25)for(let z=b.z0+.16;z<b.z1-.15;z+=.24){
  const seed=x*41+z*13+i*319.3,u=x+(seedHash(seed)-.5)*.13,v=z+(seedHash(seed+2)-.5)*.13
  const y=gymFrontageBedY(u,v),shape=Math.sin(x*.58+z*.72),h=.19+seedHash(seed+4)*.075+.045*shape
  for(let j=0;j<11;j++){
   const a=seedHash(seed+j*19)*Math.PI*2,r=.028+.11*seedHash(seed+j*3.1),px=u+Math.cos(a)*r,pz=v+Math.sin(a)*r
   if(px<b.x0+.04||px>b.x1-.04||pz<b.z0+.04||pz>b.z1-.04)continue
   leaf(px,y+h*(.6+.49*seedHash(seed+j*9)),pz,a+.65,.065+.055*seedHash(seed+j+44),.020+.014*seedHash(seed*j+7),.019+.034*seedHash(seed+j*11),leafPalette[(i+j+Math.floor(seed))%leafPalette.length])
  }
 }
}
function bamboo(x:number,z:number,seed:number){
 for(let k=0;k<4;k++){
  const u=x+(seedHash(seed+k*9)-.5)*.36,v=z+(seedHash(seed+k*23)-.5)*.30,y=gymFrontageBedY(u,v)
  const h=1.77+seedHash(seed+k*41)*.84,a=seedHash(seed+k*15)*6.283
  const tip=[u+Math.cos(a)*.16,y+h,v+Math.sin(a)*.14] as [number,number,number]
  const mid=[u+Math.cos(a)*.08,y+h*.54,v+Math.sin(a)*.08] as [number,number,number]
  street.stem([u,y-.045,v],mid,.018,.014,'#8c9956',7)
  street.stem(mid,tip,.014,.007,'#b2b978',7)
  for(let j=0;j<6;j++){
    const t=.36+j*.10,px=u+(tip[0]-u)*t,pz=v+(tip[2]-v)*t,py=y+t*h
    const theta=a+j*2.399,dx=Math.cos(theta),dz=Math.sin(theta),l=.18+.15*seedHash(seed+k+j*17)
    street.stem([px,py,pz],[px+dx*l,py+.12,pz+dz*l],.007,.002,'#809151',5)
    for(let m=0;m<7;m++){
      const v=m/7,tx=px+dx*l*v,tz=pz+dz*l*v,ty=py+.12*v
      leaf(tx,ty,tz,theta+(m%2?1:-1)*(.7+.21*seedHash(seed+m)),.11+.07*seedHash(seed+j+m),.015+.003*seedHash(seed+m),.022,leafPalette[(j+m)%leafPalette.length])
    }
  }
 }
}
for(let x=443.0;x<446.1;x+=.64)bamboo(x,105.25,x*8)
for(let x=447.0;x<460.2;x+=.68)bamboo(x,104.08,x*8)
for(let x=401.0;x<406.7;x+=.75)bamboo(x,104.66,x*8)
for(let x=423.1;x<425.8;x+=.72)bamboo(x,104.78,x*8)
// Slender real winter trunks with a light limewashed lower bark and a yellow
// maintenance band at the top of the paint, as seen on the first tree in B.
for(const t of gymFrontageTreePlan){
 const {x,z,height:h,seed}=t,y=gymFrontageBedY(x,z),a=seedHash(seed)*6.283,r=.103+seedHash(seed+2)*.034
 const at=(f:number):[number,number,number]=>[x+.30*f*f*Math.cos(a)+.08*Math.sin(f*5)*f,y+h*f,z+.24*f*f*Math.sin(a)]
 const w=1.12/h
 street.stem([x,y-.06,z],at(w),r*1.23,r*.87,'#ece9dd',14)
 street.stem(at(w*.97),at(w+.047/h),r*.88,r*.87,'#d7d454',14)
 let last=w
 for(const v of [.24,.36,.52,.65,.77,.89,1]){
  street.stem(at(last),at(v),Math.max(.004,r*(1-last)),Math.max(.003,r*(1-v)),barkPalette[seed%barkPalette.length],10)
  last=v
 }
 for(let k=0;k<12;k++){
  const f=.30+k*.048,base=at(f),ang=a+k*2.399+seedHash(seed+k)*.50
  const span=(.8+(1-f)*1.55)*(.76+.48*seedHash(seed+k*8)),rise=.65+(1-f)*1.28
  const elbow:[number,number,number]=[base[0]+Math.cos(ang)*span*.45,base[1]+rise*.42,Math.max(101.25,base[2]+Math.sin(ang)*span*.45)]
  const tip:[number,number,number]=[base[0]+Math.cos(ang+.13)*span,base[1]+rise,Math.max(101.25,base[2]+Math.sin(ang+.13)*span)]
  street.stem(base,elbow,r*(1-f)*.49,.026,barkPalette[k%4],8)
  street.stem(elbow,tip,.026,.003,barkPalette[k%4],6)
  for(let j=0;j<6;j++){
   const f=j*.14+.13,px=elbow[0]+(tip[0]-elbow[0])*f,pz=elbow[2]+(tip[2]-elbow[2])*f,py=elbow[1]+(tip[1]-elbow[1])*f
   const theta=ang+(j%2?1:-1)*(.55+.48*seedHash(seed+j)),l=.24+.40*seedHash(seed+k*j+3)
   const end:[number,number,number]=[px+Math.cos(theta)*l,py+.41+seedHash(seed+j)*.16,Math.max(101.25,pz+Math.sin(theta)*l)]
   street.stem([px,py,pz],end,.009,.002,barkPalette[k%4],5)
   if(seedHash(seed+k*31+j*7)>.50)for(let m=0;m<7;m++){
    const angle=seedHash(seed+j*m*2+37)*6.283,ss=.14*seedHash(seed+k*m)
    leaf(end[0]+Math.cos(angle)*ss,end[1]+seedHash(seed+j+m)*.09,end[2]+Math.sin(angle)*ss,angle,.045+.037*seedHash(seed+k*m+9),.016,.023,leafPalette[(k+m)%leafPalette.length])
   }
  }
 }
}
const leaves=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(vp,3)).setAttribute('color',new Float32BufferAttribute(vc,3))
leaves.setIndex(vi);leaves.computeVertexNormals()
const stems=street.geometry()
const cars:Vehicle[]=gymFrontageCarPlan.map(b=>({...b,y:gymFrontageY(b.x,b.z)+.007}))
export const gymFrontageMeshSet={walk,apron,ramp,sideAprons,paverTurf,grateBlocks,soil}
export function GymSouthFrontageDetail(){
 return <group name="gym-south-frontage-photo-fit">
  <mesh geometry={walk} receiveShadow><CampusSurface id="concrete_pavement" color="#b6b8ae" repeat={[.70,.70]} double/></mesh>
  <mesh geometry={tileJoints} receiveShadow><meshStandardMaterial color="#8c9088" roughness={.97} side={DoubleSide} polygonOffset polygonOffsetFactor={-1}/></mesh>
  <mesh geometry={apron} receiveShadow><CampusSurface id="concrete_pavement" color="#b7b7b0" repeat={[.64,.64]} double/></mesh>
  <mesh geometry={ramp} receiveShadow><CampusSurface id="concrete_pavement" color="#b9b9b0" repeat={[.55,.55]} double/></mesh>\n  <mesh geometry={sideAprons} receiveShadow><CampusSurface id="concrete_pavement" color="#b9b9b0" repeat={[.55,.55]} double/></mesh>
  <mesh geometry={paverTurf} receiveShadow><CampusSurface id="grass_worn" color="#71884a" repeat={[1,1]} double/></mesh>
  <mesh geometry={grateBlocks} receiveShadow><meshStandardMaterial vertexColors roughness={.95} side={DoubleSide}/></mesh>
  <mesh geometry={stallPaint} receiveShadow><meshStandardMaterial color="#e9e9df" roughness={.87} side={DoubleSide} polygonOffset polygonOffsetFactor={-1}/></mesh>
  <mesh geometry={curbGeo} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={.95} side={DoubleSide}/></mesh>
  <mesh geometry={soil} receiveShadow><CampusSurface id="grass_ground" color="#789153" repeat={[1,1]} double/></mesh>\n  <mesh geometry={planterEdge} receiveShadow><meshStandardMaterial color="#b3b5a8" roughness={.96} side={DoubleSide}/></mesh>
  <mesh geometry={leaves} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={.90} side={DoubleSide}/></mesh>
  <mesh geometry={stems} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={.86}/></mesh>
  <SiteKit kit={k}/>
  <ParkedCars cars={cars} isNight={false} style="wagon"/>
 </group>
}
