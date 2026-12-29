import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Streetscape } from '../../../engine/components/Streetscape'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { terrainService } from '../../../service/terrainService'
import { CorridorConcrete } from './ChongdeCorridor'
import { scooterHoods } from './CourtyardVehicles'

// Video 03:56–04:43: Chongde North Road, westbound. The north faces are
// #11/#7/#14; the 2.6 m retained #3 lawn is on the south/left near the exit.
// X/Z are the existing orthophoto plan units (1 unit = 1.2 m).
// Station widths and prop spacing are estimates fitted to the footage, not surveys.
// The east approach is drawn in this single mesh as agreed with section 5.
const clamp=(t:number)=>Math.max(0,Math.min(1,t))
const ease=(x:number,a:number,b:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const rnd=(n:number)=>{const r=Math.sin(n*127.19+31.27)*43758.5453;return r-Math.floor(r)}
const ground=(x:number,z:number)=>terrainService.getHeight(x,z)
const roadY=(x:number,z:number)=>ground(x,z)+.111
const center=(x:number)=>-189+ease(x,452.1,459)+.55*ease(x,548.1,554)*(1-ease(x,590,600))
const stationWiden=(x:number)=>.45*ease(x,614,622)*(1-ease(x,634,639))
export const northDormNorthEdge=(x:number)=>center(x)-2.4-stationWiden(x)
export const northDormSouthEdge=(x:number)=>{
  if(x>=445.9&&x<=452.1)return -186.60
  if(x>=541.9&&x<=548.1)return -185.60
  const bay=.83*ease(x,368,375)*(1-ease(x,433,445.9))
  const forecourt=.73*ease(x,452.1,459)*(1-ease(x,533,541.9))
  return center(x)+2.4+bay+forecourt+stationWiden(x)
}
type Edge=(x:number)=>number
type Height=(x:number,z:number,t:number)=>number
function band(a:number,b:number,left:Edge,right:Edge,y:Height,cols=7,step=.32){
 const points:number[]=[],uv:number[]=[],idx:number[]=[]
 const xs=[a,...Array.from({length:Math.max(0,Math.ceil((b-a)/step)-1)},(_,i)=>a+(i+1)*(b-a)/Math.ceil((b-a)/step)),b]
 // Keep the adjoining street and curb breakpoints precisely, instead of a sample on either side.
 for(const x of [344,368,375,433,445.9,449,452.1,459,533,541.9,545,548.1,554,590,600,614,622,634,639,642])if(x>a&&x<b)xs.push(x)
 xs.sort((u,v)=>u-v)
 const uniq=xs.filter((x,i)=>i===0||x-xs[i-1]>1e-5)
 for(let i=0;i<uniq.length;i++){
   const x=uniq[i],lo=left(x),hi=right(x)
   for(let j=0;j<=cols;j++){
    const t=j/cols,z=lo+(hi-lo)*t
    points.push(x,y(x,z,t),z);uv.push(x,-z)
    if(i&&j){const k=i*(cols+1)+j;idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)}
   }
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(points,3))
 g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
const paving=band(344,642,northDormNorthEdge,northDormSouthEdge,roadY,9)
const kit=new Kit(ground), streets=new Streetscape(kit),parking=new Parking()
const hoods:Parameters<typeof scooterHoods>[0]=[]
const sidewalkParts:BufferGeometry[]=[],kerbParts:BufferGeometry[]=[],bays:BufferGeometry[]=[]
const northWalkY=(x:number,z:number)=>roadY(x,z)+.093
const southWalkY=(x:number,z:number)=>roadY(x,z)+.093
function northWalk(a:number,b:number,facade:number) {
 const edge=northDormNorthEdge
 sidewalkParts.push(band(a,b,()=>facade,edge,northWalkY,5))
 kerbParts.push(band(a,b,x=>edge(x)-.13,edge,(x,z,t)=>roadY(x,z)+.093-.029*(t>.88?1:0),5))
 kerbParts.push(band(a,b,x=>edge(x)-.009,edge,(x,z,t)=>roadY(x,z)+.006+.062*(1-t),1))
}
northWalk(349.05,426.95,-193.96)
northWalk(435.05,498.95,-191.59)
northWalk(528.05,545,-191.59)
function southWalk(a:number,b:number) {
 const edge=northDormSouthEdge
 sidewalkParts.push(band(a,b,edge,x=>edge(x)+1.28,southWalkY,4))
 kerbParts.push(band(a,b,edge,x=>edge(x)+.12,(x,z,t)=>roadY(x,z)+.093-.03*(t<.15?1:0),5))
 kerbParts.push(band(a,b,edge,x=>edge(x)+.009,(x,z,t)=>roadY(x,z)+.006+.06*t,1))
}
southWalk(436.6,439.9)
southWalk(452.25,541.75)
// The 04:02–04:04 north-facing look reveals the actual vehicle court between #7 and #11.
// Its broad concrete apron joins the road edge without a curb across the mouth.
const courtA=500.1,courtB=526.85
bays.push(band(courtA,courtB,()=>-203.7,northDormNorthEdge,roadY,12))
const cars:Vehicle[]=[
 {x:516.2,z:-198.0,y:roadY(516.2,-198),yaw:.08,color:'#e8e8e4'},
 {x:523.2,z:-200.1,y:roadY(523.2,-200.1),yaw:.04,color:'#646b73'}
]
parking.deliveryTrike(522.0,roadY(522,-194.4),-194.4,true,'#dce1df')
function cabinet(x:number,z:number,w:number,d:number) {
 const y=roadY(x,z),h=1.70
 kit.boxes.push([x,y+.08,z,w+.19,.16,d+.19,'#adaeaa'],[x,y+.18+h/2,z,w,h,d,'#dadfdd'],[x,y+1.88,z,w+.14,.09,d+.15,'#434b51'])
 for(let i=0;i<7;i++)for(const s of [-1,1])kit.boxes.push([x+s*(w/2+.005),y+.58+i*.118,z,.025,.027,d*.79,'#717978'])
 kit.boxes.push([x+.19,y+1.25,z+d/2+.014,.03,.16,.04,'#404b4d'])
 kit.boxes.push([x,y+1.49,z+d/2+.012,.36,.16,.018,'#3f7092'])
}
cabinet(501.1,-202.3,1.25,1.65)
cabinet(502.7,-202.3,1.14,1.65)
const shades=['#b4b6ac','#e9e6df','#5a8c92','#b35756','#838a8d','#acb4bb','#c9b5bf','#383d45']
function rides(a:number,b:number,zAt:Edge,dir:number,seed:number,gaps:Array<[number,number]> = []){
 let i=0
 for(let x=a;x<b;x+=.83+.27*rnd(seed+i*23)){
   const j=i++,s=seed+j*17
   if(gaps.some(([u,v])=>x>u&&x<v)||rnd(s+9)<.105)continue
   const z=zAt(x)+(rnd(s+3)-.5)*.16,y=roadY(x,z)+.006
   const yaw=dir+(rnd(s+1)-.5)*.34
   parking.scooter(x,y,z,yaw,s,shades[Math.floor(rnd(s+5)*shades.length)])
   if(j%7===2 && Math.abs(s)%4!==2)hoods.push({x,y,z,yaw,seed:s})
 }
}
// Dense two-wheel rows face their parking edge and preserve a through lane.
rides(375.9,422.0,()=>-186.56,0,57,[[380.6,382.0],[401.6,403.5]])
rides(438.2,445.5,x=>northDormNorthEdge(x)+.86,Math.PI,89,[[441.0,443.2]])
rides(453.0,496.8,x=>northDormNorthEdge(x)+.89,Math.PI,97,[[465.6,467.4],[482.0,483.7]])
rides(529.0,544.45,x=>northDormNorthEdge(x)+.84,Math.PI,141,[[532.0,538.4]])
rides(468.0,486.5,x=>northDormSouthEdge(x)-.75,0,181,[[472.5,474.5],[480.0,482.7]])
// 04:14–04:17 westbound: sparse additional row near the #6 / #3 grass corner.
// Keep the actual x449 junction mouth completely clear.
rides(454.2,465.5,x=>northDormSouthEdge(x)-.77,0,211,[[458.1,459.3],[462.6,463.2]])
// A distinctive muted-magenta umbrella at the western exit (04:38).
// Locate it on an existing ordinary scooter, rather than duplicating a vehicle.
const canopyP:number[]=[],canopyC:number[]=[],canopyI:number[]=[]
const umbrellaTarget=[...parking.vehicles.open,...parking.vehicles.box]
 .filter(v=>v.x>376&&v.x<382&&Math.abs(v.z+186.56)<.22&&!hoods.some(h=>Math.abs(h.x-v.x)<.06))
 .sort((a,b)=>Math.abs(a.x-378.7)-Math.abs(b.x-378.7))[0]
if(umbrellaTarget){
 const {x,y,z}=umbrellaTarget,rows=6,sides=32
 streets.stem([x,y+1.06,z],[x,y+2.025,z],.019,.015,'#50575a',6)
 for(let j=0;j<=rows;j++)for(let i=0;i<=sides;i++){
  const r=j/rows,a=2*Math.PI*i/sides
  const p=canopyP.length/3
  canopyP.push(x+.62*r*Math.cos(a),y+2.03-.24*r*r-.026*(1-Math.cos(i*Math.PI/4))*r,z+.46*r*Math.sin(a))
  const tint=new Color(i%8<4?'#b6416b':'#ad3c67').multiplyScalar(1-.17*r)
  canopyC.push(tint.r,tint.g,tint.b)
  if(i&&j)canopyI.push(p-sides-2,p-1,p,p-sides-2,p,p-sides-1)
 }
}
const umbrella=new BufferGeometry()
umbrella.setAttribute('position',new Float32BufferAttribute(canopyP,3))
umbrella.setAttribute('color',new Float32BufferAttribute(canopyC,3))
umbrella.setIndex(canopyI);umbrella.computeVertexNormals()

const paint:BufferGeometry[]=[]
function yellow(a:number,b:number,z:Edge){
 paint.push(band(a,b,x=>z(x)-.021,x=>z(x)+.021,(x,q)=>roadY(x,q)+.007,1,.33))
}
yellow(375.6,422.2,()=>-187.44)
yellow(453,497.0,x=>northDormNorthEdge(x)+1.67)
yellow(529,544.6,x=>northDormNorthEdge(x)+1.67)
yellow(454.1,465.5,x=>northDormSouthEdge(x)-1.52)
yellow(468,486.4,x=>northDormSouthEdge(x)-1.50)
const bins: {x:number,z:number,len:number,side:number}[]=[
 {x:427.4,z:-186.45,len:5.9,side:-1},
 {x:442.8,z:-185.66,len:5.0,side:-1},
 {x:535.1,z:-190.18,len:5.6,side:1},
]
for(const {x,z,len,side} of bins){
 const y=roadY(x,z),pitch=len/8,d=.66
 // Close-set metal bank, individual apertures and hinged sorting panels; shallow shelter roof.
 kit.boxes.push([x,y+.035,z,len+.10,.07,.82,'#878b89'],[x,y+.92,z,len,1.78,d,'#41474a'])
 for(let i=0;i<8;i++){
  const q=x+(i-3.5)*pitch,front=z+side*(d/2+.008)
  const tint=i===3||i===4?'#48765b':'#555c60'
  kit.boxes.push([q,y+.51,front,pitch-.035,.80,.035,tint])
  kit.boxes.push([q,y+1.34,front,pitch-.077,.34,.036,'#24292c'])
  kit.boxes.push([q,y+1.10,front+side*.028,pitch-.09,.045,.07,'#858d8e'])
  kit.boxes.push([q,y+.71,front+side*.026,pitch*.27,.20,.015,'#a6b3ae'])
  kit.boxes.push([q,y+.36,front+side*.026,pitch*.43,.075,.015,'#a3aaa8'])
  kit.boxes.push([q+pitch*.31,y+.56,front+side*.04,.023,.09,.032,'#c0c1bb'])
  kit.boxes.push([q+pitch*.47,y+.92,front,pitch*.035,1.75,.05,'#353e42'])
 }
 kit.boxes.push([x,y+1.88,z,len+.16,.17,.74,'#42494e'])
 kit.boxes.push([x,y+2.035,z+side*.07,len+.28,.075,1.03,'#929da0',0,side*.09])
 for(const off of [-len*.48,-len*.16,len*.16,len*.48]){
  streets.stem([x+off,y+1.72,z-side*.36],[x+off,y+2.015,z+side*.49],.022,.022,'#4f595d',6)
 }
}
// 04:25–04:36. Large irregular fitted flagstones, shallow relief and recessed
// mortar. Generate clipped Voronoi cells in 2D, not rows of protruding cubes.
type P=[number,number]
const wallFace=-185.66, wallTop=2.60, wallBase=.105
kit.boxes.push([405,(wallTop+wallBase)/2,-185.29,60,wallTop-wallBase,.64,'#7a776a'])
kit.boxes.push([405,wallTop-.04,-185.36,60,.09,.73,'#8b8b7e'])
const wallPos:number[]=[],wallUV:number[]=[],wallCol:number[]=[],wallIx:number[]=[]
const cellW=.58,cellH=.36,nx=Math.ceil(60/cellW),ny=Math.ceil((wallTop-wallBase)/cellH)
const seedPoint=(i:number,j:number):P=>[375+(i+.5)*cellW+(rnd(i*337+j*13)-.5)*cellW*.67,wallBase+(j+.5)*cellH+(rnd(i*71+j*257+11)-.5)*cellH*.76]
function clipCell(poly:P[],a:P,b:P){
 const dx=b[0]-a[0],dy=b[1]-a[1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2
 const dist=(p:P)=>(p[0]-mx)*dx+(p[1]-my)*dy
 const out:P[]=[]
 for(let k=0;k<poly.length;k++){
  const u=poly[k],v=poly[(k+1)%poly.length],d=dist(u),e=dist(v)
  if(d<=0)out.push(u)
  if((d>0)!==(e>0)){const t=d/(d-e);out.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t])}
 }
 return out
}
const tones=['#858273','#8b897c','#969487','#77776c','#a29e8e','#8d8b80','#696c63']
function wallVertex(x:number,y:number,z:number,c:Color,tint=1){
 const n=wallPos.length/3
 wallPos.push(x,y,z);wallUV.push(x,y);wallCol.push(c.r*tint,c.g*tint,c.b*tint);return n
}
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
 const seed=i*367+j*211,a=seedPoint(i,j)
 let poly:P[]=[[375,wallBase],[435,wallBase],[435,wallTop-.045],[375,wallTop-.045]]
 for(let jj=j-2;jj<=j+2;jj++)for(let ii=i-2;ii<=i+2;ii++){
  if(ii===i&&jj===j)continue;poly=clipCell(poly,a,seedPoint(ii,jj))
 }
 if(poly.length<3)continue
 const c= new Color(tones[Math.floor(rnd(seed+11)*tones.length)])
 const cx=poly.reduce((s,p)=>s+p[0],0)/poly.length,cy=poly.reduce((s,p)=>s+p[1],0)/poly.length
 const outer=poly.map(([x,y])=>wallVertex(cx+(x-cx)*.94,cy+(y-cy)*.94,wallFace-.011,c,.72))
 const inner=poly.map(([x,y],k)=>wallVertex(cx+(x-cx)*.83,cy+(y-cy)*.81,wallFace-.036-rnd(seed+k)*.012,c,.91+rnd(seed+k+104)*.14))
 const mid=wallVertex(cx,cy,wallFace-.051-rnd(seed+61)*.012,c)
 for(let k=0;k<poly.length;k++){
  const l=(k+1)%poly.length
  wallIx.push(mid,inner[l],inner[k],outer[k],inner[k],inner[l],outer[k],inner[l],outer[l])
 }
}
const wall=new BufferGeometry()
wall.setAttribute('position',new Float32BufferAttribute(wallPos,3));wall.setAttribute('uv',new Float32BufferAttribute(wallUV,2));wall.setAttribute('color',new Float32BufferAttribute(wallCol,3))
wall.setIndex(wallIx);wall.computeVertexNormals()
// Hanging ivy hugs the actual stone face: ragged tips, narrow stems, distinct
// small leaf pairs. Keep the lowest stone visible near the east corner.
const vineP:number[]=[],vineC:number[]=[],vineI:number[]=[]
const leafTone=['#536a37','#71864b','#3d572e','#647942','#899257'].map(c=>new Color(c))
for(let i=0;i<420;i++){
 const seed=i*31+7,x=375.18+(59.62*i)/419
 const drop=(.43+1.52*rnd(seed+2)+.38*Math.sin(x*.55)**2)*(.92+.08*Math.cos(x*.27))
 const depth=Math.min(2.18,drop)*(x>425?.57:1),rows=4+Math.ceil(depth/.12)
 const start=wallTop+.06+.15*rnd(seed+2),z0=wallFace-.055
 for(let j=0;j<rows;j++){
  const f=j/rows,h=start-f*depth,q=x+Math.sin(j*.79+seed)*.13
  if(j>0)streets.stem([q,h,z0-.025],[x+Math.sin((j-1)*.79+seed)*.13,start-(j-1)/rows*depth,z0-.024],.009,.007,'#65713c',4)
  for(const s of [-1,1]){
   if(rnd(seed+j*7+s)<.12)continue
   const u=q+s*(.04+.068*rnd(seed+j*23)),v=h+.041*(rnd(seed+j*37)-.5),z=z0-.034*rnd(seed+j*47)
   const rx=.036+.046*rnd(seed+j+s),ry=.055+.04*rnd(seed+j*19+s),c=leafTone[(i+j*3+4+s)%leafTone.length]
   const k=vineP.length/3
   vineP.push(u-rx,v,z,u,v-ry,z-.012,u+rx,v,z,u,v+ry,z+.013,u,v,z-.031)
   for(const m of [.79,.91,1,.96,1.07])vineC.push(c.r*m,c.g*m,c.b*m)
   vineI.push(k,k+1,k+4,k+1,k+2,k+4,k+2,k+3,k+4,k+3,k,k+4)
  }
 }
}
const vine=new BufferGeometry()
vine.setAttribute('position',new Float32BufferAttribute(vineP,3));vine.setAttribute('color',new Float32BufferAttribute(vineC,3));vine.setIndex(vineI);vine.computeVertexNormals()
// Winter broadleaf branches and a few evergreens on lawn, distinct shapes and whitewash.
// All installations are outside the lane or building footprints.
const greenery:Plant[]=[]
function winter(x:number,z:number,h:number,seed:number){
 const y=ground(x,z),tint='#777063',r=.07+.045*rnd(seed)
 const a:[number,number,number]=[x,y,z],b:[number,number,number]=[x+.018,y+1.13,z-.011],c:[number,number,number]=[x+.05,y+h*.58,z+.06]
 streets.stem(a,b,r,r*.82,'#e0dfd6',9);streets.stem(b,c,r*.81,r*.53,tint,8)
 for(let i=0;i<6;i++){
  const ang=seed*.27+i*2.39,dy=.22+rnd(seed+i*13)*.36
  const u:[number,number,number]=[x+.04,y+h*(.35+dy*.35),z]
  const v:[number,number,number]=[x+Math.cos(ang)*h*.19,u[1]+h*.25,z+Math.sin(ang)*h*.19]
  const w:[number,number,number]=[v[0]+Math.cos(ang+.22)*h*.12,y+h*(.75+.15*rnd(seed+i*9)),v[2]+Math.sin(ang+.22)*h*.12]
  streets.stem(u,v,r*.43,r*.24,tint,6);streets.stem(v,w,r*.23,.012,'#655e50',5)
  for(let k=0;k<3;k++){
   const f=.27+.23*k,q:[number,number,number]=[v[0]+(w[0]-v[0])*f,v[1]+(w[1]-v[1])*f,v[2]+(w[2]-v[2])*f]
   const a2=ang+(k%2?1:-1)*(.55+.3*rnd(seed+i+k))
   const end:[number,number,number]=[q[0]+Math.cos(a2)*(.36+.22*k),q[1]+.52+.25*rnd(seed+k*33),q[2]+Math.sin(a2)*(.36+.22*k)]
   streets.stem(q,end,.011,.0035,'#716759',5)
  }
 }
 streets.stem(c,[x+.17,y+h,z-.14],r*.46,.012,tint,5)
}
for(const [i,x] of [438.0,455.3,464.1,475.5,487.3,497.0,507.2,518.8,532.8].entries()){
 const z=northDormSouthEdge(x)+2.22
 if(i%4===2)greenery.push([x,ground(x,z),z,4.1+1.3*rnd(i),3.0,i*2.4])
 else winter(x,z,5.35+1.5*rnd(i+70),i+180)
 if(i%3===1)streets.hydrant(x+.65,ground(x+.65,z-.53),z-.53)
}
for(const [i,x] of [381.0,393.6,406.1,419.3,432.3].entries()){
 const z=-184.3
 if(i%2===0)greenery.push([x,Math.max(wallTop,ground(x,z)),z,4.9,3.4,i*.68])
 else winter(x,z,6.7,i+47)
}
streets.hydrant(439.9,roadY(439.9,-191.2)+.093,-191.2)
streets.hydrant(508.8,roadY(508.8,-201.2),-201.2)
// Recessed drain grilles at the actual low edges, not obstacles across the corridor.
function drain(x:number,z:number){
 const y=roadY(x,z)+.004
 kit.boxes.push([x,y,z,.42,.012,.39,'#505450'])
 for(let j=0;j<8;j++)kit.boxes.push([x-.175+j*.05,y+.008,z,.014,.009,.34,'#a0a19a'])
}
for(const x of [354.0,367.4,386.6,411.0,434.15,464.55,487.9,512.4,540.9])drain(x,northDormNorthEdge(x)+.21)
for(const x of [470.2,492.1,531.8])drain(x,northDormSouthEdge(x)-.19)
// Flush circular services in the wide #14 pedestrian strip seen repeatedly
// around 04:24–04:39. Dark covers have a restrained rim.
for(let x=351.6;x<427;x+=6.42){
 const z=-193.12+.26*Math.sin(x*.5),y=northWalkY(x,z)
 kit.disk(x,z,.25,y+.008,'#666862')
 kit.disk(x,z,.215,y+.011,'#85877f')
 for(let i=0;i<5;i++)kit.boxes.push([x+(i-2)*.064,y+.012,z,.011,.008,.33,'#6d716b'])
}
// Faint weathered transverse expansion joints and one broken longitudinal
// hairline: concrete is not tiled in a checkerboard, nor a glossy uniform slab.
const seamP:number[]=[],seamC:number[]=[],seamIx:number[]=[]
function seam(points:P[],w:number,shade:string){
 const c=new Color(shade)
 for(let i=0;i<points.length-1;i++){
  const [x,z]=points[i],[u,v]=points[i+1],d=Math.hypot(u-x,v-z)||1,dx=(v-z)/d*w/2,dz=-(u-x)/d*w/2
  const k=seamP.length/3
  for(const [a,b] of [[x+dx,z+dz],[x-dx,z-dz],[u-dx,v-dz],[u+dx,v+dz]]){
   seamP.push(a,roadY(a,b)+.003,b);seamC.push(c.r,c.g,c.b)
  }
  seamIx.push(k,k+1,k+2,k,k+2,k+3)
 }
}
for(let i=0,x=436.1;x<639;i++,x+=4.3+rnd(i+15)*1.45){
 if(i%7===3)continue
 const l=northDormNorthEdge(x)+.07,r=northDormSouthEdge(x)-.09,p:P[]=[]
 for(let j=0;j<=8;j++)p.push([x+(rnd(i*31+j)-.5)*.095,l+(r-l)*j/8])
 seam(p,.010+i%3*.002,'#938e83')
}
for(let x=454,i=0;x+14.04<639;x+=15.6,i++){
 const p:P[]=[]
 for(let j=0;j<=9;j++)p.push([x+j*1.56,center(x+j*1.56)+.07*Math.sin(i*2+j*.88)])
 seam(p,.012,'#9a958c')
}
const seams=new BufferGeometry()
seams.setAttribute('position',new Float32BufferAttribute(seamP,3));seams.setAttribute('color',new Float32BufferAttribute(seamC,3))
seams.setIndex(seamIx);seams.computeVertexNormals()
const sidewalk=mergeGeometries(sidewalkParts),kerbs=mergeGeometries(kerbParts),aprons=mergeGeometries(bays),lines=mergeGeometries(paint),hoodGeo=scooterHoods(hoods)
const details=streets.geometry()
export const northDormWestMeshes={road:paving,sidewalk,kerbs,wall,vine}
export const northDormWestStats={scooters:Object.values(parking.vehicles).reduce((s,v)=>s+v.length,0),hoods:hoods.length,sortingStations:bins.length,wallCells:nx*ny}
export function NorthDormWestLane(){
 return <group name="Chongde North Road / dorm north-west photo fit">
  <mesh name="Continuous north concrete road" geometry={paving} receiveShadow><CorridorConcrete/></mesh>
  <mesh name="North service court" geometry={aprons!} receiveShadow><CorridorConcrete/></mesh>
  <mesh geometry={sidewalk!} receiveShadow><CampusSurface id="precast_stone_paving" color="#c4c3bb" repeat={[.61,.61]} double/></mesh>
  <mesh geometry={kerbs!} receiveShadow castShadow><meshStandardMaterial color="#9f9d94" roughness={.97} side={DoubleSide}/></mesh>
  <mesh geometry={lines!} receiveShadow><meshStandardMaterial color="#b9a973" roughness={.92} side={DoubleSide}/></mesh>
  <mesh geometry={seams} receiveShadow><meshStandardMaterial vertexColors roughness={.94} side={DoubleSide}/></mesh>
  <mesh name="Dorm 3 fitted flagstone retaining wall" geometry={wall} receiveShadow castShadow><CampusSurface id="concrete_pavement" color="#d9d5c9" repeat={[1.35,1.35]} vertices double/></mesh>
  <mesh name="Retaining wall hanging ivy" geometry={vine} receiveShadow><meshStandardMaterial vertexColors roughness={.92} side={DoubleSide}/></mesh>
  <mesh geometry={details} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.91}/></mesh>
  <SiteKit kit={kit}/><StreetParking layout={parking}/>
  <ParkedCars cars={cars} isNight={false}/>
  <TreeStand plants={greenery} limewash/>
  <mesh geometry={hoodGeo!} castShadow receiveShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={.82}/></mesh>
  {umbrellaTarget&&<mesh geometry={umbrella} castShadow receiveShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={.88}/></mesh>}
  {bins.map(({x,z,len,side},i)=><CampusSign key={i} position={[x,roadY(x,z)+1.90,z+side*.39]} rotation={[0,side===1?0:Math.PI,0]} fontSize={.105} color="#e2e6df" maxWidth={len*.78}>垃圾分类投放点</CampusSign>)}
 </group>
}

