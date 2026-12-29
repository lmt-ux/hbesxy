import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'
import type { Point } from '../../../config/sitePlan'
import { terrainService } from '../../../service/terrainService'
import { surface, strip } from '../../../service/landscapeGeometry'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { CampusSign } from '../../../engine/components/CampusSign'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { Streetscape } from '../../../engine/components/Streetscape'
import { CorridorConcrete } from './ChongdeCorridor'
import { scooterHoods } from './CourtyardVehicles'
import { metresPerUnit as M } from '../../../config/planScale'

// Video 101–136 seconds. Dimensions are photo/orthophoto estimates,
// not an independent survey. West to east: Dorm #1 end at x449, #4/#5
// court at z=-114, #8/#9 branch at x545.
export const southCourt = { from:451.85,to:542.15,north:-116.5,south:-111.5,walkNorth:-118.2,parkSouth:-109.24 } as const
const p=southCourt,ground=terrainService.getHeight
const roadY=(x:number,z:number)=>ground(x,z)+.12
const walkY=(x:number,z:number)=>ground(x,z)+.225
const road=surface([strip([[p.from,p.north],[p.to,p.north]],[[p.from,p.south],[p.to,p.south]])],roadY,.43)
const apron=surface([strip([[460.8,p.south],[533.9,p.south]],[[460.8,p.parkSouth],[533.9,p.parkSouth]])],roadY,.43)
const sidewalk=surface([strip([[453.05,p.walkNorth],[539.9,p.walkNorth]],[[453.05,p.north],[539.9,p.north]])],walkY,.4)
const kit=new Kit(),street=new Streetscape(kit),parking=new Parking()
export const dormSouthCourtKit=kit
const hash=(n:number)=>{const t=Math.sin(n*161.913+19.828)*43758.5453;return t-Math.floor(t)}
type Mesh={p:number[];c:number[];i:number[]}
const mesh=():Mesh=>({p:[],c:[],i:[]})
const curb=mesh(),mark=mesh(),joint=mesh(),crack=mesh(),cloth=mesh(),grate=mesh()
type P3=[number,number,number]
function quad(m:Mesh,pts:P3[],hex:string,scale=1) {
 const i=m.p.length/3,col=new Color(hex).multiplyScalar(scale)
 for(const v of pts){m.p.push(...v);m.c.push(col.r,col.g,col.b)}
 m.i.push(i,i+1,i+2,i,i+2,i+3)
}
function geo(m:Mesh) {
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(m.p,3)).setAttribute('color',new Float32BufferAttribute(m.c,3))
 g.setIndex(m.i);g.computeVertexNormals();g.computeBoundingSphere();return g
}
// Small rounded corner returns plus mitred, lightly chamfered granite kerbs.
// Split at every .45 plan unit so abrupt existing terrain breaks cannot leave a slit.
function kerbLine(points:Point[],width=.14,raised=.105) {
 let i0=0
 for(let j=1;j<points.length;j++){
  const [x,z]=points[j-1],[xx,zz]=points[j],distance=Math.hypot(xx-x,zz-z)
  const n=Math.max(1,Math.ceil(distance/.42)),nx=(zz-z)/distance,nz=(x-xx)/distance
  for(let i=0;i<n;i++,i0++){
   let a=i/n,b=(i+1)/n,gap=Math.min(.005/distance,.35/n);a+=gap;b-=gap
   const A:[number,number]=[x+(xx-x)*a,z+(zz-z)*a],B:[number,number]=[x+(xx-x)*b,z+(zz-z)*b]
   const slice=(s:Point)=>[[-width/2,-.018],[-width/2,raised-.023],[-width/2+.023,raised],[width/2-.023,raised],[width/2,raised-.023],[width/2,-.018]].map(([u,h])=>{const cx=s[0]+nx*u,cz=s[1]+nz*u;return [cx,roadY(cx,cz)+h,cz] as P3})
   const sa=slice(A),sb=slice(B),tone=.91+.09*hash(i0+66)
   for(let k=1;k<sa.length;k++)quad(curb,[sa[k-1],sb[k-1],sb[k],sa[k]],k===3?'#c2c0b6':'#9c9c94',tone)
  }
 }
}
kerbLine([[453.05,p.north],[539.9,p.north]])
kerbLine([[453.05,p.walkNorth],[539.9,p.walkNorth]],.09,.115)
kerbLine([[453.05,p.south],[459.65,p.south],[460.2,-110.72],[460.8,p.parkSouth],[533.9,p.parkSouth],[534.45,-110.72],[535.0,p.south],[539.9,p.south]])
// In the 102–110 s north–south uphill shot there is short lawn edge,
// not the old longitudinal parking/oversized sidewalk. Existing central
// x545 road stays a single mesh; new kerbs terminate before both crossings.
const arc=(cx:number,cz:number,r:number,a:number,b:number)=>Array.from({length:13},(_,i):Point=>[cx+Math.cos(a+(b-a)*i/12)*r,cz+Math.sin(a+(b-a)*i/12)*r])
kerbLine([[542.11,-145.5],[542.11,-118.2]])
kerbLine([[547.89,-145.5],[547.89,-118.2]])
kerbLine(arc(540.6,-118.2,1.51,0,Math.PI/2))
kerbLine(arc(549.4,-118.2,1.51,Math.PI,Math.PI/2))
// Fill the two junction returns below their rounded kerbs, keeping the same
// surface grade as the vertical and transverse drive; no triangular lawn hole.
const cornerWest:Point[]=[[542.15,-116.5],[542.15,-118.2],...arc(540.6,-118.2,1.51,0,Math.PI/2),[540.60,-116.5]]
const cornerEast:Point[]=[[547.85,-116.5],[547.85,-118.2],...arc(549.4,-118.2,1.51,Math.PI,Math.PI/2),[549.4,-116.5]]
const returns=surface([[cornerWest],[cornerEast]],roadY,.25)

function paintLine(m:Mesh,points:Point[],w:number,hex:string,lift=.008) {
 for(let j=1;j<points.length;j++){
  const [x,z]=points[j-1],[xx,zz]=points[j],d=Math.hypot(xx-x,zz-z);if(d<1e-6)continue
  const nx=(zz-z)/d*w/2,nz=(x-xx)/d*w/2
  const at=(u:number,v:number):P3=>[u,roadY(u,v)+lift,v]
  quad(m,[at(x+nx,z+nz),at(xx+nx,zz+nz),at(xx-nx,zz-nz),at(x-nx,z-nz)],hex,.88+.11*hash(j+x))
 }
}
// The real slab joints are subdued hairlines, not a tiled or asphalt texture.
for(let i=0;i<18;i++){
 const x=454.5+i*4.95
 if(x>p.to-.3)break
 paintLine(joint,[[x-.025,p.north+.1],[x+.04,-114.12],[x+.015,p.south]],.010,'#95968c',.006)
}
for(const z of [-143.7,-138.7,-133.7,-128.7,-123.7,-118.7])paintLine(joint,[[542.24,z],[544.95,z+.031],[547.76,z-.02]],.013,'#99988f',.008)
function fissure(x:number,z:number,length:number,angle:number,seed:number) {
 let pt:Point=[x,z]
 const n=Math.ceil(length/.22),steps:Point[]=[pt]
 for(let j=0;j<n;j++){
  const a=angle+.45*Math.sin(j*.73+seed)+.29*(hash(seed+j)-.5)
  pt=[pt[0]+length/n*Math.cos(a),pt[1]+length/n*Math.sin(a)];steps.push(pt)
 }
 for(let i=1;i<steps.length;i++){
  const w=.008+.014*hash(seed+i)
  paintLine(crack,[steps[i-1],steps[i]],w,'#625e55',.014)
  if(i%8===2){const a=angle+(.75+hash(i+seed))*(i%3===0?-1:1),s=steps[i];paintLine(crack,[s,[s[0]+.29*Math.cos(a),s[1]+.29*Math.sin(a)],[s[0]+.56*Math.cos(a+.22),s[1]+.56*Math.sin(a+.22)]],w*.67,'#827a6c',.012)}
 }
}
// Visible repaired shrinkage cracks in the westbound court, spaced/irregular.
fissure(478.6,-114.7,4.5,.2,31);fissure(490.3,-114.0,2.6,-.58,53)
fissure(513.5,-115.6,5.1,.33,77);fissure(537.3,-113.1,2.4,-.78,86)
function drain(x:number,z:number,angle=0) {
 const ca=Math.cos(angle),sa=Math.sin(angle),at=(u:number,v:number,h=.015):P3=>{const X=x+u*ca-v*sa,Z=z+u*sa+v*ca;return [X,roadY(X,Z)+h,Z]}
 quad(grate,[at(-.29,-.22),at(.29,-.22),at(.29,.22),at(-.29,.22)],'#3b3c39')
 for(const v of [-.215,.215])quad(grate,[at(-.29,v-.022,.019),at(.29,v-.022,.019),at(.29,v+.022,.019),at(-.29,v+.022,.019)],'#777873')
 for(let j=0;j<9;j++){const u=-.249+j*.0623;quad(grate,[at(u-.012,-.19,.022),at(u+.012,-.19,.022),at(u+.012,.19,.022),at(u-.012,.19,.022)],'#858781',.86+.10*hash(j))}
}
for(const x of [463.8,479.4,500.6,524.2,538.8])drain(x,p.north+.35)
drain(542.58,-132.6,Math.PI*.5)
const colors=['#ece7dc','#92abc2','#df9fa4','#d9d4c2','#bfd3c5','#8b8f96','#e9e3e3','#af605d','#ece2bc','#323d43']
const hoods:Parameters<typeof scooterHoods>[0]=[]
function draped(x:number,z:number,y:number,yaw:number,seed:number) {
 const tint=new Color(['#d4d1c8','#b4bcc0','#d5c3bd','#c9c5c1','#c2c6bb'][seed%5])
 const rows=[[.14,.31,.8,0],[.32,.38,.88,0],[.63,.38,.79,.05],[.96,.34,.61,.13],[1.19,.35,.35,.29],[1.37,.20,.16,.32],[1.41,.02,.02,.32]]
 const rings=24,start=cloth.p.length/3
 for(let j=0;j<rows.length;j++){
  const [h,w,d,off]=rows[j]
  for(let k=0;k<rings;k++){
    const a=k/rings*Math.PI*2,f=1+.08*Math.sin(a*7+seed+h*2)+.055*Math.sin(a*4-seed*.3)
    const u=Math.cos(a)*w*f/M,v=(Math.sin(a)*d*f+off)/M
    cloth.p.push(x+u*Math.cos(yaw)+v*Math.sin(yaw),y+h+(j===0?.04*Math.sin(a*5+seed):0),z+v*Math.cos(yaw)-u*Math.sin(yaw))
    const c=tint.clone().multiplyScalar(.89+.1*Math.sin(a*7+seed+h*5)+.065*Math.cos(a*4-h*3));cloth.c.push(c.r,c.g,c.b)
    if(j){const q=start+j*rings+k,next=start+j*rings+(k+1)%rings;cloth.i.push(q-rings,q,next,q-rings,next,next-rings)}
  }
 }
 for(const off of [-.54,.54]){
   const tx=x+off*Math.sin(yaw)/M,tz=z+off*Math.cos(yaw)/M
   parking.wheels.push([tx,y+.224,tz,.224,.117,.224/M,'#303234',yaw])
   parking.wheels.push([tx,y+.224,tz,.132,.125,.132/M,'#a2a6a4',yaw])
 }
}
// Dense one-sided line in 117–135. Count estimated from travel length and
// visible rows: it is intentionally non-uniform. Leave real gaps around the walks.
let count=0
for(let x=461.45,i=0;x<533.4;x+=.87+.21*hash(i*3+17),i++){
 if([3,17,18,39,62].includes(i))continue
 const z=-110.37+.15*Math.sin(i*2.21),seed=92+i*7,y=roadY(x,z),yaw=(i%9===1?Math.PI:0)+.18*Math.sin(i*2.03)
 paintLine(mark,[[x-.43,-111.43],[x-.43,-109.40]],.042,'#c2ae4d')
 if(i%5===1||i%13===8)draped(x,z,y,yaw,seed)
 else {
  parking.scooter(x,y,z,yaw,seed,colors[(i*7)%colors.length])
  if(i%3===0||i%11===4)hoods.push({x,z,y,yaw,seed})
 }
 count++
}
// Curved approach toward the drying lawn at second junction: sparse parking.
for(const [x,z,a] of [[538.2,-119.8,.5],[539.1,-119.1,.4],[550.8,-118.9,2.7],[551.7,-118.1,2.4],[552.6,-117.4,2.5],[539.2,-110.0,.37],[538.1,-109.9,.1]] as const){
 const y=ground(x,z)+.13,seed=150+Math.round(x*7+z*2)
 parking.scooter(x,y,z,a,seed,colors[Math.abs(seed)%colors.length]);if(hoods.length%2===0)hoods.push({x,z,y,yaw:a,seed})
}
export const southCourtScooterCount=count
// Slender benches outside the clear tiled walkway. Existing south-east trailer
// and white-trunk trees remain in ResidenceTerraces, rather than duplicating them.
for(const [x,z] of [[477.5,-117.96],[500.2,-117.96],[522.9,-117.96]]) {
 // Place the bench legs on the raised tiled edge (not in the grassy verge).
 const y=walkY(x,z)
 kit.solid([x,z,1.54,.45],y)
 for(let j=0;j<5;j++)kit.boxes.push([x,y+.46,z-.15+j*.075,1.54,.045,.064,j%2?'#96714d':'#a68053'])
 for(let j=0;j<4;j++)kit.boxes.push([x,y+.63+j*.067,z-.21,1.54,.047,.055,j%2?'#96714d':'#a68053'])
 for(const d of [-.61,.61]){street.stem([x+d,y+.02,z-.15],[x+d,y+.45,z-.15],.027,.027,'#454b48',6);street.stem([x+d,y+.02,z+.15],[x+d,y+.46,z+.15],.027,.027,'#454b48',6);street.stem([x+d,y+.36,z-.12],[x+d,y+.86,z-.23],.025,.025,'#454b48',6)}
}
// 132–137s: low dense ivy on the real west-facing embankment in front
// of #1's elevated entry, with an organic feathered margin instead of a
// long vertical wall. Keep the stairs at x<=439.81 and the drive clear.
const ivy=mesh()
let leafNo=0
for(let x=440.22;x<=445.2;x+=.24)for(let z=-118.18;z<=-109.38;z+=.23){
 const envelope=Math.sin(Math.PI*(z+118.5)/9.6)
 const width=3.2+envelope*1.45+.3*Math.sin(z*1.7)
 if(x>440.22+width||hash(leafNo+54)>.95){leafNo++;continue}
 const u=x+.12*(hash(leafNo*2+8)-.5),v=z+.12*(hash(leafNo*3+21)-.5)
 for(let j=0;j<4;j++){
  const t=leafNo*7+j,angle=hash(t+16)*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle)
  const L=.12+.13*hash(t+4),w=.035+.038*hash(t+1)
  const h=.055+.18*hash(leafNo+8)+.07*hash(t+3),y=ground(u,v)+h+(.06+envelope*.05)
  const c=['#354b31','#4a6139','#546d42','#3c5733','#65774c'][Math.floor(hash(t+47)*5)]
  const t0:[number,number,number]=[u,y,v],t1:[number,number,number]=[u+dx*L*.48-dz*w,y+.035,v+dz*L*.48+dx*w],t2:[number,number,number]=[u+dx*L,y+.018,v+dz*L],t3:[number,number,number]=[u+dx*L*.48+dz*w,y+.023,v+dz*L*.48-dx*w]
  quad(ivy,[t0,t1,t2,t3],c,.85+.19*hash(t+98))
 }
 leafNo++
}
const ivyG=geo(ivy)
// The stainless vending caravan at the west end is rounded in the
// 130–134s footage, not the old cuboid booth with a floating green roof.
const trailerX=462.5,trailerZ=-120.2,trailerY=ground(trailerX,trailerZ)+.10
const trailer=mesh(),shellColor=new Color('#c3c9cb')
const rings=[[-1.78,.05],[-1.73,.42],[-1.57,.80],[-1.25,1],[1.25,1],[1.57,.80],[1.73,.42],[1.78,.05]]
const slices=36
const signed=(a:number)=>Math.sign(a)*Math.pow(Math.abs(a),.68)
for(let i=0;i<rings.length;i++){
 const [u,k]=rings[i]
 for(let j=0;j<slices;j++){
  const a=j/slices*2*Math.PI,x=trailerX+u,z=trailerZ+.90*k*signed(Math.cos(a)),y=trailerY+1.27+.92*k*signed(Math.sin(a))
  trailer.p.push(x,y,z)
  const c=shellColor.clone().multiplyScalar(.91+.075*Math.sin(a)+.018*Math.sin(i*2.6+j*.7))
  trailer.c.push(c.r,c.g,c.b)
  if(i){const n=i*slices+j,next=i*slices+(j+1)%slices;trailer.i.push(n-slices,n,next,n-slices,next,next-slices)}
 }
}
const trailerG=geo(trailer)
const capMetal='#d0d3d4',win='#343c41'
// Lower running rails and recessed wheel arches, a clear glass hatch
// and slim aluminium seams. The plan footprint is unchanged.
kit.slab([trailerX,trailerZ,3.20,1.58],'#494e50',trailerY+.45,.19)
for(const x of [-.63,.63])for(const side of [-1,1]){
 const z=trailerZ+side*.79
 parking.wheels.push([trailerX+x,trailerY+.255,z,.255,.125,.255/M,'#272a2b',0])
 parking.wheels.push([trailerX+x,trailerY+.255,z,.145,.132,.145/M,'#a0a6a6',0])
}
kit.boxes.push([trailerX-.02,trailerY+1.58,trailerZ+.902,1.82,.66,.055,capMetal])
kit.boxes.push([trailerX-.02,trailerY+1.58,trailerZ+.934,1.70,.53,.035,win])
kit.boxes.push([trailerX,trailerY+1.59,trailerZ+.957,.039,.53,.032,'#bfc5c5'])
kit.boxes.push([trailerX-.02,trailerY+1.18,trailerZ+.96,1.91,.05,.21,capMetal])
for(const h of [.66,.86,1.03]){
 street.stem([trailerX-1.4,trailerY+h,trailerZ+.862],[trailerX+1.4,trailerY+h,trailerZ+.862],.009,.009,'#8d9698',6)
}
kit.boxes.push([trailerX+1.72,trailerY+1.29,trailerZ,.045,.52,.85,win])
kit.boxes.push([trailerX+1.75,trailerY+1.29,trailerZ,.038,.48,.81,'#626e71'])
kit.solid([trailerX,trailerZ,3.6,1.9],trailerY+.2,2.0)
// Dark narrow screening behind the vendor appears in the close ground
// view. Keep it on the grass side, away from the tiled path and benches.
for(let x=464.6;x<469.8;x+=.116){
 const z=-120.62,y=ground(x,z)
 kit.boxes.push([x,y+.87,z,.081,1.74,.074,'#555858'])
}
for(const x of [464.55,467.2,469.85]){
 const z=-120.62,y=ground(x,z)
 kit.boxes.push([x,y+.93,z,.092,1.86,.12,'#3e4243'])
}
for(const h of [.22,1.59]){
 const a:[number,number,number]=[464.55,ground(464.55,-120.62)+h,-120.62],b:[number,number,number]=[469.85,ground(469.85,-120.62)+h,-120.62]
 street.stem(a,b,.037,.037,'#424748',8)
}

const details=street.geometry(),hoodMesh=scooterHoods(hoods)
const curbG=geo(curb),markG=geo(mark),jointG=geo(joint),crackG=geo(crack),clothG=geo(cloth),grateG=geo(grate)
export const southCourtMeshes={road,apron,sidewalk,curb:curbG,mark:markG}
export function DormSouthCourtWalk(){
 return <group name="dorm-4-5-video-101-136-seconds">
  <mesh name="Westbound courtyard concrete" geometry={road} receiveShadow><CorridorConcrete/></mesh>
  <mesh geometry={returns} receiveShadow><CorridorConcrete/></mesh>
  <mesh name="One-sided scooter apron" geometry={apron} receiveShadow><CorridorConcrete/></mesh>
  <mesh name="North continuous slab footpath" geometry={sidewalk} receiveShadow><CampusSurface id="precast_stone_paving" color="#b5b4af" repeat={[.66,.66]} double/></mesh>
  <mesh geometry={curbG} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={.91} side={DoubleSide}/></mesh>
  {[markG,jointG,crackG,grateG].map((g,i)=><mesh key={i} geometry={g} receiveShadow><meshStandardMaterial vertexColors roughness={.92} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>)}
  <StreetParking layout={parking}/>
  <mesh geometry={clothG} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.98} side={DoubleSide}/></mesh>
  <mesh geometry={hoodMesh} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.8} side={DoubleSide}/></mesh>
  <mesh geometry={details} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.72}/></mesh>
  <mesh geometry={ivyG} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={.98} side={DoubleSide}/></mesh>
  <mesh geometry={trailerG} receiveShadow castShadow><meshStandardMaterial vertexColors metalness={.38} roughness={.40} side={DoubleSide}/></mesh>
  <CampusSign position={[trailerX,trailerY+2.0,trailerZ+.90]} fontSize={.15} color="#414a4d">{"东北烤冷面"}</CampusSign>
  <SiteKit kit={kit}/>
 </group>
}

