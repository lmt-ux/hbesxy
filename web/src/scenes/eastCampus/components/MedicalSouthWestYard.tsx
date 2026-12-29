import { BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, RepeatWrapping, RGBAFormat, SRGBColorSpace } from 'three'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Streetscape } from '../../../engine/components/Streetscape'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { terrainService } from '../../../service/terrainService'
import { strip, surface } from '../../../service/landscapeGeometry'
import type { Point } from '../../../config/sitePlan'
import { local } from '../../../config/planScale'
import { medicalSouthWest as plan, medicalSouthRoadY as roadY, medicalWestYardOutline, medicalYardY as yardY, medicalParkingY as parkingY, medicalFrontageY as frontageY, medicalWestLink, medicalWestLinkY } from '../../../config/medicalSouthWestPlan'

// A 00:44.5–01:04: westbound after the south-campus T-junction.
// The existing medical lab footprint/floor is intentionally not modified.
const {roadStart,roadEnd,north,south,wallWest,wallEast,wallZ}=plan
const ground=(x:number,z:number)=>terrainService.getHeight(x,z)
const rect=(x0:number,x1:number,z0:number,z1:number)=>strip([[x0,z0],[x1,z0]],[[x0,z1],[x1,z1]])
const rand=(s:number)=>{const q=Math.sin(s*127.1+8.13)*43758.5453;return q-Math.floor(q)}
const geom=(p:number[],idx:number[],uv?:number[],col?:number[])=>{
 const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3))
 if(uv)g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 if(col)g.setAttribute('color',new Float32BufferAttribute(col,3))
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g
}
const road=surface([rect(roadStart,roadEnd,north,south)],roadY,.55)
const yard=surface([[medicalWestYardOutline]],yardY,.44)
const link=surface([rect(medicalWestLink.west,medicalWestLink.east,medicalWestLink.from,medicalWestLink.to)],medicalWestLinkY,.24)
const pavers=surface([rect(plan.grassParkingWest,plan.grassParkingEast,plan.grassParkingBack,north)],parkingY,.38)
const footway=surface([
 rect(338.05,375.5,106.3,108.65),
 rect(326.2,328.65,106.3,108.65),
 rect(375.5,378,111.75,north),
 [[ [318.10,107.51],[324.4,107.51],[324.65,108.1],[323.8,108.42],[318.35,108.20] ]],
 ],(x,z)=>x<322.4?yardY(x,z)+.085:frontageY(x,z),.36)
// A rough old strip of pale cement marks the actual asphalt-to-gravel threshold.
const lipA:Point[]=[],lipB:Point[]=[]
for(let i=0;i<=18;i++){
 const z=north+(south-north)*i/18
 lipA.push([roadStart-.34-.05*rand(i+3),z])
 lipB.push([roadStart+.08-.035*rand(i+37),z])
}
const lip=surface([strip(lipA,lipB)],(x,z)=>(x<roadStart?yardY(x,z):roadY(x,z))+.006,.21)
// Hollow-grid, pale concrete with a textured grass/soil aperture. UVs stay on
// world coordinates; no repeated large square tiles on the carriageway.
const dim=128,pix=new Uint8Array(dim*dim*4)
for(let j=0;j<dim;j++)for(let i=0;i<dim;i++){
 const u=i%32,v=j%32,s=i+j*dim,cell=Math.floor(i/32)+Math.floor(j/32)*4
 const d=Math.min(u,31-u,v,31-v),hole=d>5
 const n=rand(s*3.11),grain=(n-.5)*29,edge=d===6||d===5
 let c=hole?[83,103,59]:[172,173,161]
 if(hole && rand(s+12)<.25)c=[107,104,78]
 if(hole&&edge)c=[72,84,55]
 if(!hole&&d===5)c=[145,147,132]
 for(let k=0;k<3;k++)pix[s*4+k]=Math.min(255,Math.max(0,c[k]+grain+(rand(cell+27)-.5)*11))
 pix[s*4+3]=255
}
const paverMap=new DataTexture(pix,dim,dim,RGBAFormat)
paverMap.colorSpace=SRGBColorSpace;paverMap.wrapS=paverMap.wrapT=RepeatWrapping;paverMap.repeat.set(1.5,1.5);paverMap.anisotropy=4;paverMap.needsUpdate=true
const kit=new Kit(ground), streets=new Streetscape(kit), trikes=new Parking()
const cars:Vehicle[]=[],trees:Plant[]=[]
const poses=[328.65,331.43,336.8,339.6,342.45,345.3,350.92,353.7,356.52,362.05,368.02,373.52]
const tones=['#a3a09b','#474b4c','#b9bec0','#303538','#8d9291','#eff1ee','#626971','#d0ceca','#2d3237','#838786','#ecece7','#b3b1ad']
for(const [i,x] of poses.entries()){
 const z=111.02+.18*Math.sin(i*2.7),yaw=(rand(i+10)-.5)*.18
 cars.push({x,z,y:parkingY(x,z)+.013,yaw,color:tones[i]})
 // The back of the stall is against the planted margin, not a wall or the road.
 if(i%3===0)kit.boxes.push([x,parkingY(x,109.04)+.025,109.04,.90,.05,.13,'#8f938c'])
}
for(const [i,x,z,yaw] of [[0,307.9,111.2,.06],[1,311.05,111.15,-.07],[2,315.1,111.55,.05],[3,318.65,111.25,.15]]){
 cars.push({x,z,y:yardY(x,z)+.010,yaw,color:['#e5e6e1','#aaaeb0','#30363b','#edefe9'][i]})
}
// Chamfered low stone curb. A tyre can enter an actual driveway or parking
// stall; it cannot encounter a continuous tall concrete obstruction.
const cp:number[]=[],ci:number[]=[]
function curbSegment(a:Point,b:Point,top:(x:number,z:number)=>number,side=1){
 const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*side,nz=dx/l*side
 const rings:number[][]=[]
 const n=Math.max(1,Math.ceil(l/.35))
 for(let i=0;i<=n;i++){
  const t=i/n,x=a[0]+dx*t,z=a[1]+dz*t,y=top(x,z)
  const prof=[[-.055,y-.09],[.075,y-.09],[.075,y-.025],[.05,y],[-.031,y],[-.055,y-.035]]
  rings.push(prof.map(([o,h])=>{const k=cp.length/3;cp.push(x+nx*o,h,z+nz*o);return k}))
 }
 for(let i=1;i<rings.length;i++)for(let k=0;k<6;k++){const j=(k+1)%6,a=rings[i-1],b=rings[i];ci.push(a[k],b[k],a[j],a[j],b[k],b[j])}
}
curbSegment([326.2,north],[375.5,north],(x,z)=>roadY(x,z)+.091,-1)
curbSegment([375.5,north],[378,north],(x,z)=>roadY(x,z)+.108,-1)
curbSegment([322.7,south],[372.4,south],(x,z)=>roadY(x,z)+.073,1)
curbSegment([372.4,south],[377.4,south],(x,z)=>roadY(x,z)+.060,1)
for(let i=1;i<medicalWestYardOutline.length-1;i++){
 const a=medicalWestYardOutline[i],b=medicalWestYardOutline[i+1]
 if(a[1]<111&&b[1]<111)continue
 curbSegment(a,b,(x,z)=>yardY(x,z)+.069,1)
}
const kerbs=geom(cp,ci)
// The taller medical-lab hedge is unchanged. The brick fence follows the
// south roadside and is interrupted by the real grassy opening at the T.
const wp:number[]=[],wi:number[]=[],wu:number[]=[],wc:number[]=[]
const wallBase=(x:number)=>roadY(x,south)-.062
const wallTop=(x:number)=>wallBase(x)+1.80+.065*Math.sin(x*.22)
function wallQuad(a:[number,number,number],b:[number,number,number],c:[number,number,number],d:[number,number,number],t:number){
 const k=wp.length/3
 const tone=new Color('#d6c5ae').multiplyScalar(t)
 for(const [x,y,z] of [a,b,c,d]){wp.push(x,y,z);wu.push(x,y);wc.push(tone.r,tone.g,tone.b)}
 wi.push(k,k+1,k+2,k,k+2,k+3)
}
for(let a=wallWest;a<wallEast-1e-4;a+=.64){
 const b=Math.min(wallEast,a+.64),a0=wallBase(a)-.09,a1=wallTop(a),b0=wallBase(b)-.09,b1=wallTop(b)
 const t=.86+.12*rand(a*3.7)
 wallQuad([a,a0,wallZ-.19],[b,b0,wallZ-.19],[b,b1,wallZ-.19],[a,a1,wallZ-.19],t)
 wallQuad([b,b0,wallZ+.19],[a,a0,wallZ+.19],[a,a1,wallZ+.19],[b,b1,wallZ+.19],t*.94)
 wallQuad([a,a1,wallZ-.19],[b,b1,wallZ-.19],[b,b1,wallZ+.19],[a,a1,wallZ+.19],1)
}
const wall=geom(wp,wi,wu,wc)
for(let x=wallWest+.12;x<wallEast;x+=.72){
 const len=Math.min(.72,wallEast-x),u=x+len/2,y=wallTop(u)
 kit.boxes.push([u,y+.039,wallZ,len-.009,.086,.48,'#a09f93'])
}
const piers=[321.3,326.9,337.4,347.9,358.4,369.1,372.4]
for(const x of piers){
 const y=wallBase(x),end=x===372.4||x===321.3,h=end?2.05:1.89,w=end?.64:.42
 kit.walls.push([x,y+h/2,wallZ,w,h,.53,end?'#b9b8ad':'#c2b39d'])
 kit.boxes.push([x,y+h+.04,wallZ,w+.13,.105,.63,'#d2d2c7'])
}
const hedgeOutline=surface([rect(322.0,372.35,120.33,121.64)],(x)=>roadY(x,south)-.018,.28)
const lp:number[]=[],li:number[]=[],lc:number[]=[]
const greens=['#476335','#5d7842','#6d824a','#456239','#758754'].map(c=>new Color(c))
for(let i=0;i<460;i++){
 const x=322.1+(50.18*i)/459
 for(let j=0;j<6;j++){
  const z=120.52+(j+.4)*.17,y=roadY(x,south)-.018
  for(let k=0;k<4;k++){
   const seed=i*59+j*13+k,a=rand(seed)*6.28,h=.16+.24*rand(seed+2),l=.15+.26*rand(seed+7),w=.024+.026*rand(seed+8),dx=Math.cos(a),dz=Math.sin(a)
   const xx=x+(rand(seed+12)-.5)*.17,zz=z+(rand(seed+3)-.5)*.13,c=greens[(i+j+k)%greens.length],m=lp.length/3
   lp.push(xx,y,zz,xx+dx*l*.48-dz*w,y+h*.76,zz+dz*l*.48+dx*w,xx+dx*l*.48,y+h,zz+dz*l*.48,xx+dx*l*.48+dz*w,y+h*.74,zz+dz*l*.48-dx*w,xx+dx*l,y+h*.48,zz+dz*l)
   for(const f of [.64,.86,1,.76,.93])lc.push(c.r*f,c.g*f,c.b*f)
   li.push(m,m+1,m+2,m,m+2,m+3,m+1,m+4,m+2,m+2,m+4,m+3)
  }
 }
}
const hedge=geom(lp,li,undefined,lc)
function winter(x:number,z:number,h:number,seed:number,y=ground(x,z)){
 const trunk=.075+.04*rand(seed),b:[number,number,number]=[x+.02,y+1.04,z-.013]
 streets.stem([x,y,z],b,trunk,trunk*.83,'#dcdbd2',8)
 streets.stem(b,[x+.10,y+h*.69,z+.08],trunk*.81,.025,'#71675b',7)
 for(let j=0;j<6;j++){
  const a=seed*.4+j*2.39,bh=y+h*(.35+.23*rand(seed+j)),u:[number,number,number]=[x+.055,bh,z],v:[number,number,number]=[x+Math.cos(a)*h*.15,bh+h*.23,z+Math.sin(a)*h*.15]
  const w:[number,number,number]=[v[0]+Math.cos(a+.3)*h*.12,y+h*(.74+.17*rand(j+seed)),v[2]+Math.sin(a+.3)*h*.12]
  streets.stem(u,v,trunk*.4,trunk*.22,'#6c6255',5);streets.stem(v,w,trunk*.23,.008,'#6c6255',5)
 }
}
for(const [i,x] of [326.5,332.2,337.7,343.2,349.3,354.6,360.3,365.7,370.05].entries()){
 const z=121.38,base=roadY(x,south)-.02
 if(i%3===2)trees.push([x,base,z,4.8+rand(i)*1.4,3.1,i*.51])
 else winter(x,z,5.2+rand(i+37)*1.2,i+91,base)
}
for(const [i,x,z] of [[0,310.55,108.30],[1,320.0,108.35],[2,355.9,105.6]])trees.push([x,x<322.4?medicalYardYProxy(x,z)-.08:ground(x,z),z,5.9+rand(i+4),4.0,i*2.1])
function medicalYardYProxy(x:number,z:number){return x<322.4?yardY(x,z):frontageY(x,z)}
function whiteLight(x:number,z:number,y:number){
 const tint='#e0e2df'
 streets.stem([x,y-.035,z],[x,y+4.23,z],.061,.042,tint,10)
 streets.stem([x,y+.025,z],[x,y+.16,z],.108,.072,'#c7c9c5',10)
 const path:[number,number,number][]=[]
 for(let i=0;i<=7;i++){const t=i/7;path.push([x,y+4.23+.62*Math.sin(t*Math.PI*.49),z+1.02*(1-Math.cos(t*Math.PI/2))])}
 for(let i=1;i<path.length;i++)streets.stem(path[i-1],path[i],.038,.028,tint,8)
 kit.boxes.push([x,y+4.84,z+1.09,.18,.075,.43,'#c8cecc'])
}
for(const x of [334.5,349.8,365.25])whiteLight(x,north-.20,parkingY(x,north-.2))
whiteLight(320.7,113.65,yardY(320.7,113.65)+.055)
streets.lamp(376.05,roadY(376.05,south)-.02,121.44,2.65)
// Prefabricated low utility house and corrugated blue field shed, fitted to
// the video/orthophoto; the main teaching building is left entirely intact.
function smallHouse(x:number,z:number,w:number,d:number,base:number,h:number,clad:string,roof:string,blue=false){
 const front=z+d/2,back=z-d/2
 kit.boxes.push([x,base-.095,z,w+.04,.19,d+.04,'#b9bcb3'])
 kit.walls.push([x,base+h/2,z,w,h,d,clad])
 kit.boxes.push([x,base+.14,z,w+.10,.26,d+.10,blue?'#a1aaa5':'#c2c3bc'])
 kit.boxes.push([x,base+h-.075,z,w+.22,.15,d+.22,'#babebc'])
 const rise=.24,run=(d+.36)/2,ang=Math.atan2(rise,run)
 for(const s of [-1,1]){
  const zc=z+s*run/2
  kit.boxes.push([x,base+h+rise*.5+.055,zc,w+.42,.075,Math.hypot(run,rise),roof,0,s*ang])
  for(let u=x-w/2-.11;u<=x+w/2+.1;u+=.22)
   kit.boxes.push([u,base+h+rise*.5+.097,zc,.018,.025,Math.hypot(run,rise),blue?'#768d93':'#879293',0,s*ang])
 }
 kit.boxes.push([x,base+h+rise+.10,z,w+.44,.064,.15,roof])
 for(const zz of [front+.017,back-.017]){
  const side=zz>z?1:-1
  for(let u=x-w/2+.44;u<x+w/2-.20;u+=blue?.33:1.04)
   kit.boxes.push([u,base+h*.53,zz,blue?.027:.017,h-.22,.025,blue?'#95b3bb':'#e0e1da'])
  // Recess-looking window frames with separate glazing and crossbars.
  for(const u of [x-w*.29,x+w*.27]){
   kit.boxes.push([u,base+1.60,zz+side*.025,1.33,1.11,.075,'#707a7b'])
   kit.glass.push([u,base+1.60,zz+side*.075,1.20,.99,.045,'#637b86'])
   for(const a of [-.62,.62])kit.boxes.push([u+a,base+1.60,zz+side*.105,.045,1.12,.05,'#d0d5d1'])
   kit.boxes.push([u,base+1.60,zz+side*.104,.043,.99,.05,'#d0d5d1'],[u,base+1.60,zz+side*.104,1.22,.043,.05,'#d0d5d1'])
   kit.boxes.push([u,base+1.025,zz+side*.095,1.42,.065,.19,'#cdd1cc'])
  }
 }
 kit.boxes.push([x+.36,base+1.09,front+.065,1.08,2.18,.11,'#8eaaa9'])
 kit.glass.push([x+.36,base+1.58,front+.13,.71,.68,.035,'#547078'])
 kit.boxes.push([x+.77,base+1.04,front+.157,.045,.14,.035,'#4b5557'])
 kit.boxes.push([x+.36,base+.06,front+.37,1.30,.12,.62,'#bfc1bb'])
 for(const s of [-1,1])kit.boxes.push([x+s*(w/2-.05),base+h*.50,front+.06,.09,h,.10,'#c7ccca'])
}
smallHouse(321.2,104.65,6.5,4.5,2.03,2.64,'#e1e2dd','#687c88',false)
smallHouse(333,104.1,7.8,4.4,2.08,2.61,'#a4c4c9','#64848e',true)
// Thin local retaining cheek prevents a raised house pad from spilling into
// the retained lower side passage. It never encroaches x317.45 road edge.
for(let z=101.6;z<107.3;z+=.32){
 const len=Math.min(.32,107.3-z),v=z+len/2,base=medicalWestLinkY(317.45,v)-.085,top=2.06,h=Math.max(.09,top-base)
 kit.walls.push([317.72,base+h/2,v,.20,h,len+.005,'#b9b9ae'])
 kit.boxes.push([317.72,top+.025,v,.23,.06,len-.006,'#bfbfb2'])
}
// Blue corrugated enclosure on the far left of the terminal parking yard.
const blueFront=120.75
for(let x=305.4;x<322.6;x+=1.65){
 const len=Math.min(1.65,322.6-x),xc=x+len/2,y=yardY(xc,blueFront-.20)-.03
 kit.boxes.push([xc,y+.87,blueFront,len-.028,1.74,.078,Math.floor(x)%2?'#3279b3':'#4788be'])
 for(let j=1;j<len/.14;j++)kit.boxes.push([x+j*.14,y+.87,blueFront-.047,.024,1.68,.037,'#6f9fc5'])
 kit.boxes.push([x+.026,y+.92,blueFront,.082,1.84,.13,'#607c91'])
 kit.boxes.push([xc,y+1.76,blueFront,len,.052,.115,'#7799a9'])
}
// Blue sanitation carts, lined along the temporary screen. Existing detailed
// trike geometry/LOD is reused, but tyres and north-facing heading are fitted.
for(let i=0;i<5;i++){
 const x=308.75+i*1.62,z=118.81+.078*Math.sin(i*2),y=yardY(x,z)+.012,yaw=Math.PI+.06*Math.sin(i)
 trikes.vehicles.trike.push({x,y,z,yaw,color:i%2?'#3275b4':'#2468a8'})
 const at=(u:number,v:number)=>[x+local(u*Math.cos(yaw)+v*Math.sin(yaw)),z+local(v*Math.cos(yaw)-u*Math.sin(yaw))]
 for(const [u,v] of [[0,1.115],[-.54,-.706],[.54,-.706]]){
  const [wx,wz]=at(u,v)
  trikes.wheels.push([wx,y+.266,wz,.266,.118,local(.266),'#282d30',yaw])
  trikes.wheels.push([wx,y+.266,wz,.151,.126,local(.151),'#b5b8b9',yaw])
 }
 // A white rectangular sanitation label on the rear equipment carrier.
 kit.boxes.push([x,y+.72,z+.60,.69,.25,.02,'#e0e3e2'])
 kit.boxes.push([x,y+.72,z+.614,.51,.07,.018,'#5c87b7'])
}
// The actual red roadside equipment boxes have legs, small handles and roof
// lips. Place on the grass-side limit, not along the traffic lane.
for(const x of [308.70,311.70,318.90,320.00]){
 const z=109.25,y=yardY(x,z)+.05
 for(const a of [-.135,.135])kit.boxes.push([x+a,y+.15,z,.046,.30,.30,'#aa2525'])
 kit.boxes.push([x,y+.58,z,.37,.62,.35,'#bc292d'])
 kit.boxes.push([x,y+.91,z,.42,.07,.39,'#d23c3e'])
 kit.boxes.push([x,y+.60,z+.177,.29,.50,.015,'#c32c2e'])
 kit.boxes.push([x+.104,y+.63,z+.197,.045,.11,.035,'#782528'])
 kit.boxes.push([x,y+.74,z+.194,.15,.045,.014,'#efe1dc'])
}
// Thin, irregular, shallow road cracks and expansion controls, sampled on
// the actual shared top face. They are not black strips or tile boundaries.
const jp:number[]=[],ji:number[]=[],jc:number[]=[]
function line(points:Point[],w:number,tint:string,yAt=roadY){
 const color=new Color(tint)
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i],l=Math.hypot(c-a,d-b)||1,nx=(b-d)/l*w*.5,nz=(c-a)/l*w*.5,k=jp.length/3
  for(const [x,z] of [[a+nx,b+nz],[a-nx,b-nz],[c-nx,d-nz],[c+nx,d+nz]]){
   jp.push(x,yAt(x,z)+.004,z);jc.push(color.r,color.g,color.b)
  }
  ji.push(k,k+1,k+2,k,k+2,k+3)
 }
}
for(let i=0,x=326.1;x<377.5;i++,x+=7.2+rand(i+2)*2.1){
 const p:Point[]=[]
 for(let j=0;j<=12;j++)p.push([x+Math.sin(j*1.7+i)*.072+rand(i*23+j)*.027,north+.08+(south-north-.16)*j/12])
 line(p,.013+(i%3)*.003,'#827e76')
}
for(let i=0,x=327;x<374;i++,x+=13.1){
 const p:Point[]=[]
 for(let j=0;j<12;j++)p.push([Math.min(377.7,x+j*1.24),117+.07*Math.sin(j*.92+i)+.045*(rand(j*43+i)-.5)])
 line(p,.012,'#8a8880')
}
const joints=geom(jp,ji,undefined,jc)
const damp=surface([
 [[[344.0,114.12],[348.4,114.05],[355.8,114.32],[359.5,115.15],[356.0,115.24],[352.7,114.76],[344.1,114.66]]],
 [[[334.0,119.58],[337.7,119.38],[340.0,119.53],[342.0,119.91],[336.8,120.07]]]
 ],(x,z)=>roadY(x,z)+.003,.28)
const details=streets.geometry()
export const medicalSouthWestMeshes={road,yard,link,pavers,footway,wall,kerbs,hedge}
export const medicalSouthWestStats={cars:cars.length,trikes:trikes.vehicles.trike.length,redFacilities:4}
export function MedicalSouthWestYard(){
 return <group name="Medical laboratory south-west lane and sanitation court">
  <mesh name="West campus concrete road" geometry={road} receiveShadow><CampusSurface id="dirty_concrete" color="#b2b5b1" repeat={[.16,.16]} double/></mesh>
  <mesh name="West side passage preserved grade connection" geometry={link} receiveShadow><CampusSurface id="concrete_pavement" color="#aeb0a4" repeat={[.52,.52]} double/></mesh>
  <mesh name="Terminal gravel hardstand" geometry={yard} receiveShadow><CampusSurface id="rocky_gravel" color="#bdb6a7" repeat={[.63,.63]} double/></mesh>
  <mesh geometry={lip} receiveShadow><CampusSurface id="concrete_pavement" color="#aaa7a0" repeat={[.76,.76]} double/></mesh>
  <mesh name="Permeable grass parking apron" geometry={pavers} receiveShadow><meshStandardMaterial map={paverMap} roughness={.93} side={DoubleSide}/></mesh>
  <mesh geometry={footway} receiveShadow><CampusSurface id="precast_stone_paving" color="#bfc0b6" repeat={[.75,.75]} double/></mesh>
  <mesh geometry={kerbs} castShadow receiveShadow><meshStandardMaterial color="#adada2" roughness={.93} side={DoubleSide}/></mesh>
  <mesh geometry={wall} castShadow receiveShadow><CampusSurface id="red_brick" color="#ddcbb8" repeat={[.63,.75]} vertices double/></mesh>
  <mesh geometry={hedgeOutline} receiveShadow><CampusSurface id="leafy_grass" color="#6e8454" repeat={[.8,.8]} double/></mesh>
  <mesh geometry={hedge} receiveShadow><meshStandardMaterial vertexColors roughness={.96} side={DoubleSide}/></mesh>
  <mesh geometry={joints} receiveShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={.98}/></mesh>
  <mesh geometry={damp} receiveShadow><meshStandardMaterial color="#777c79" roughness={.72} transparent opacity={.16} depthWrite={false} side={DoubleSide}/></mesh>
  <mesh geometry={details} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.87}/></mesh>
  <SiteKit kit={kit}/><TreeStand plants={trees} limewash/>
  <ParkedCars cars={cars} isNight={false}/><StreetParking layout={trikes}/>
 </group>
}

