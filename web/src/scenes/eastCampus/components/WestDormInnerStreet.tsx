import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { CampusSign } from '../../../engine/components/CampusSign'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { Streetscape } from '../../../engine/components/Streetscape'
import { terrainService } from '../../../service/terrainService'
import { residenceGrade } from '../../../config/residenceGrade'
import { dormCoveredBikeSolid, dormTwoStairLayout, dormTwoStairStations } from '../../../config/dormCollisionPlan'
import { metresPerUnit as M, type XYZ } from '../../../config/planScale'
import { strip, surface } from '../../../service/landscapeGeometry'
import { CorridorConcrete } from './ChongdeCorridor'

// Photo-fit of clip 31e3ba96... 47–95 s. Local plan dimensions are estimates
// calibrated against the mapped 2/3, 5/6 and 9/10 dorm footprints, not a survey.
// Own only the horizontal streets. The adjoining agents own the x449 and x545
// north/south roads; no overlap at x446.15 / x451.85 / x542.15.
export const westDormInnerStreets = [
  { x0:375, x1:446.15, z0:-163.5, z1:-158.5 },
  { x0:451.85, x1:542.15, z0:-150.5, z1:-145.5 },
] as const
const ground=(x:number,z:number)=>terrainService.getHeight(x,z)
const roadY=(x:number,z:number)=>ground(x,z)+.12
const walkY=(x:number,z:number)=>ground(x,z)+.225
const rect=(a:number,b:number,z0:number,z1:number)=>strip([[a,z0],[b,z0]],[[a,z1],[b,z1]])
const roads=surface(westDormInnerStreets.map(({x0,x1,z0,z1})=>rect(x0,x1,z0,z1)),roadY,.48)
// The right-hand scooter apron beside #5 is at the same grade as the drive.
const southApron=surface([rect(466.6,532.4,-145.5,-143.26)],roadY,.48)
const northAprons=surface([
  rect(379.4,439.0,-167.12,-165.25), rect(440.4,440.8,-167.12,-165.25), // #3 parking behind the raised pedestrian band
  rect(466.4,534.0,-155.14,-152.24), // #6 parking and separate open walkway
],walkY,.42)
const sidewalks=surface([
  rect(378.8,439.0,-165.25,-163.57), rect(440.4,444.95,-165.25,-163.57),
  rect(453.05,540.8,-152.24,-150.57),
],walkY,.42)

const grassGrid=surface([rect(439.0,440.4,-167.12,-163.57)],walkY,.35)
const parking=new Parking(), k=parking.pieces, streets=new Streetscape(k)
const evergreen:Plant[]=[]
const hash=(n:number)=>{ const s=Math.sin(n*73.39+.81)*43758.5453;return s-Math.floor(s) }
const greys=['#8c8980','#a5a299','#a09c92','#929086','#b0ada4']
const trunkColors=['#6b6158','#756a5f','#85786d','#554d46']
const paintColors=['#e5e0d4','#ece8dc','#d5d1c6']
const green='#2a9a5e'
const steel='#4e5559'
function beam(a:XYZ,b:XYZ,w:number,d:number,color=steel) {
  const dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1]
  const l=Math.hypot(dx,dz)
  if(l<1e-5){k.boxes.push([a[0],(a[1]+b[1])/2,a[2],w,Math.abs(dy),d,color]);return}
  // Box local x points along the span. The terrain datum is sampled at both ends.
  // Horizontal plan and vertical height have different scales in the parent group.
  k.boxes.push([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
    Math.hypot(l,dy/M),w,(d/M),color,-Math.atan2(dz,dx),0,Math.atan2(dy/M,l)])
}
function kerb(a:number,b:number,z:number,side:-1|1,top=.225){
  // Individual weathered concrete kerb pieces with real top and cheek.
  // Never continue across the perpendicular road throat.
  const n=Math.ceil((b-a)/.71)
  for(let i=0;i<n;i++){
    const x0=a+(b-a)*i/n,x1=a+(b-a)*(i+1)/n
    const pz=z+side*.066,ya=ground(x0,pz)+top-.082,yb=ground(x1,pz)+top-.082
    beam([x0+.003,ya,pz],[x1-.003,yb,pz],.164,.158,greys[i%greys.length])
  }
}
kerb(378.8,444.95,-163.5,-1)
kerb(378.8,444.95,-158.5,1,.206)
kerb(453.05,540.8,-150.5,-1)
kerb(453.05,466.6,-145.5,1,.206)
kerb(466.6,532.4,-143.26,1,.206)
kerb(532.4,540.95,-145.5,1,.206)
// Narrow chamfered sidewalk/parking entrances at the ends are outside the road.
for(const [x,z] of [[379.0,-165.6],[440.5,-165.6],[466.5,-153.72],[533.7,-153.72]] as const){
  k.slab([x,z,.48,1.72],'#a09d94',walkY(x,z),.11)
}

// Blackened drain grates have holes, a frame and recessed bars. All sit in
// the road at the photographed sidewalk edge rather than floating above it.
function grate(x:number,z:number){
  const y=roadY(x,z)
  k.boxes.push([x,y+.004,z,.48,.022,.35,'#5d5e59'])
  k.boxes.push([x,y+.019,z,.408,.018,.279,'#1d2325'])
  for(let i=0;i<7;i++) k.boxes.push([x-.18+i*.06,y+.031,z,.024,.020,.282,'#6f7474'])
  for(const s of [-1,1]) k.boxes.push([x,y+.031,z+s*.123,.417,.025,.027,'#666c6e'])
}
for(const x of [389.6,410.9,430.6,441.25])grate(x,-163.17)
// Open grass-paver crossing visible beside the first parking bays (50 s).
for(let x=439.04;x<=440.39;x+=.23){
 for(let z=-167.04;z<-163.58;z+=.34){
  k.slab([x,z,.178,.27],'#b7b5a8',walkY(x,z)+.019,.04)
 }
}
for(const x of [460.7,478.5,498.9,518.8,538.6])grate(x,-150.17)

// Old concrete transverse controls and occasional hairline repairs; thin
// terrain-conforming strips, not raised black rods.
const jointP:number[]=[],jointC:number[]=[],jointI:number[]=[]
function seam(a:number,b:number,z0:number,z1:number,seed:number,wide:number,color:string) {
  const n=Math.max(2,Math.ceil(Math.hypot(b-a,z1-z0)/.42)),c=new Color(color)
  const dx=b-a,dz=z1-z0,ln=Math.hypot(dx,dz),ux=-dz/ln,uz=dx/ln
  const first=jointP.length/3
  for(let i=0;i<=n;i++){
    const t=i/n,jit=(hash(seed+i*8.3)-.5)*.11*Math.sin(Math.PI*t)
    const x=a+dx*t+ux*jit,z=z0+dz*t+uz*jit
    const w=(wide*(.5+hash(seed+i)*.86))/2
    for(const s of [-1,1]){
      const px=x+s*ux*w,pz=z+s*uz*w
      jointP.push(px,roadY(px,pz)+.008,pz)
      jointC.push(c.r,c.g,c.b)
    }
    if(i){const j=first+i*2;jointI.push(j-2,j-1,j,j-1,j+1,j)}
  }
}
for(const [a,b,z] of [[379,444,-161],[454,540,-148]] as const)
  for(let x=a+2.2;x<b;x+=5.8)seam(x,x+.10*(hash(x)-.5),z-2.45,z+2.45,x,.016,'#8b8981')
seam(463.5,466.15,-145.62,-148.0,11,.021,'#76766e')
seam(489.7,492.5,-150.25,-149.1,35,.017,'#88867f')
seam(431.3,434.75,-162.7,-160.2,62,.018,'#949087')
const joints=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(jointP,3)).setAttribute('color',new Float32BufferAttribute(jointC,3))
joints.setIndex(jointI);joints.computeVertexNormals()

// The conspicuous green steel barriers run just behind the scooter apron at
// #3 and #6. Leave clear gaps at the building doors and walk crossings.
function guard(a:number,b:number,z:number) {
  const railH=.82
  for(let x=a;x<b-.4;x+=2.2){
    const q=Math.min(b,x+2.2)
    beam([x,walkY(x,z)+railH,z],[q,walkY(q,z)+railH,z],.084,.062,green)
    const y=ground(x,z),top=walkY(x,z)+railH
    k.boxes.push([x,(y+top)/2,z,.073,top-y,.073,green])
    k.slab([x,z,.19,.18],'#bebeb3',ground(x,z)+.04,.06)
  }
  const y=ground(b,z),top=walkY(b,z)+railH
  k.boxes.push([b,(y+top)/2,z,.073,top-y,.073,green])
}
guard(381.0,401.3,-167.12)
guard(409.1,438.93,-167.12)
guard(466.8,491.4,-155.24)

// Outdoor #2 north-face stair flights visible from 50 through 60 seconds.
// Upper ends are on the existing building datum; their footings follow the
// grass grade. They are open, with thin treads, twin stringers and rail bars.
function exteriorStair(station:(typeof dormTwoStairStations)[number]) {
  const {highX,z,run,lowX,w,low,high,rise,n,pitch,landing}=dormTwoStairLayout(
    station,ground,residenceGrade(405,-145)+3.28)
  const top=(t:number)=>low+rise*t
  for(let i=0;i<n;i++){
    const x=lowX+(i+.5)*pitch,y=top((i+1)/n)
    k.slab([x,z,pitch+.018,w],'#949a9b',y,.105)
    k.boxes.push([x-pitch/2+.025,y-.037,z,.052,.05,w,'#626c70'])
  }
  for(const s of [-1,1]){
    const zz=z+s*(w/2-.035)
    beam([lowX,low-.10,zz],[highX,high-.10,zz],.20,.13,'#7b8284')
    for(const h of [.19,.64,1.03])streets.stem([lowX,low+h,zz],[highX+.06,high+h,zz],.023,.023,'#aab0b2',8)
    for(let i=0;i<=n;i++){
      const t=i/n,x=lowX+run*t
      streets.stem([x,top(t)-.02,zz],[x,top(t)+1.03,zz],i%3===0?.025:.011,i%3===0?.025:.011,'#9ea7a8',6)
    }
    for(const t of [.34,.79]){
      const x=lowX+run*t,y=ground(x,zz)
      k.boxes.push([x,(y+top(t)-.12)/2,zz,.091,Math.max(.11,top(t)-.12-y),.091,'#747c7f'])
      k.slab([x,zz,.34,.34],'#b8b7ad',y+.055,.11)
    }
  }
  // Upper landing reaches the north wall; a slim dark door is seated on it.
  k.slab([landing.x,landing.z,landing.w,landing.d],'#909798',landing.y,.15)
  k.boxes.push([highX+.46,high+1.08,-153.07,.82,2.16,.07,'#43515d'])
  k.boxes.push([highX+.46,high+1.04,-153.115,.69,1.95,.03,'#a8b0b0'])
}
for(const station of dormTwoStairStations)exteriorStair(station)
export const westDormInnerKit=k

// Realistic whitewashed mixed trees: evergreen canopy clusters use existing
// LOD trees; winter trees use deterministic tapering forks, with no ball crown.
function tree(x:number,z:number,h:number,seed:number,bare=false){
  const y=ground(x,z)
  if(!bare){evergreen.push([x,y,z,h,h*(.62+.16*hash(seed)),seed]);return}
  const col=trunkColors[seed%trunkColors.length],paint=paintColors[seed%paintColors.length]
  const trunk=(t:number):XYZ=>[x+.24*t*t*Math.sin(seed),y+h*t,z+.20*t*t*Math.cos(seed)]
  const base=trunk(0),wash=trunk(1.05/h)
  const rootR=.10+.035*hash(seed)
  streets.stem(base,wash,rootR,rootR*.79,paint,10)
  let from=1.05/h
  for(const t of [.38,.56,.73,.86,1]){
    if(t<=from)continue
    streets.stem(trunk(from),trunk(t),rootR*(1-from)*.95,Math.max(.003,rootR*(1-t)),col,8)
    from=t
  }
  for(let j=0;j<8;j++){
    const t=.28+j*.079+hash(seed+j)*.035,src=trunk(t)
    const az=seed+j*2.399,reach=1.1+hash(seed+j*2)*1.0
    const span=reach*(1-.38*t)/M
    const middle:XYZ=[src[0]+Math.cos(az)*span*.48,src[1]+reach*.54,src[2]+Math.sin(az)*span*.48]
    const end:XYZ=[src[0]+Math.cos(az+.22)*span,src[1]+reach*.91,src[2]+Math.sin(az+.22)*span]
    streets.stem(src,middle,.037*(1-t*.5),.017,col,8)
    streets.stem(middle,end,.017,.0035,col,6)
    for(let l=0;l<4;l++){
      const f=.3+l*.19,branch:XYZ=[middle[0]+(end[0]-middle[0])*f,middle[1]+(end[1]-middle[1])*f,middle[2]+(end[2]-middle[2])*f]
      const ang=az+(l%2===0?.95:-.9),r=.36+hash(seed+j*7+l)*.44
      const tip:XYZ=[branch[0]+Math.cos(ang)*r/M,branch[1]+r*.85,branch[2]+Math.sin(ang)*r/M]
      streets.stem(branch,tip,.0085,.0017,col,5)
    }
  }
}
for(const [x,z,h,s,b] of [
 [438.6,-157.0,5.1,25,true],[433.0,-156.3,4.6,30,false],[420.5,-157.0,5.9,31,true],
 [414.0,-156.6,4.8,32,false],[406.5,-157.5,4.9,33,true],[394.0,-157.25,4.8,34,false],
 [385.0,-157.1,5.4,36,true],
 [438.3,-167.8,4.9,40,false],[427.9,-167.7,4.55,41,false],[417.4,-167.8,4.6,42,false],
 [394.8,-167.8,4.6,43,false],[384.3,-167.7,4.5,44,false],
 [456.8,-153.37,5.1,50,true],[463.4,-154.5,5.8,51,true],[474.1,-155.8,5.3,52,false],
 [485.7,-155.9,5.6,53,false],[496.4,-155.75,5.5,54,false],[535.0,-155.5,5.5,55,true],
 [457.65,-141.7,5.6,60,true],[469.5,-141.1,5.8,61,true],[479.8,-141.0,6.3,62,true],
 [491.3,-141.0,6.1,63,true],[502.7,-140.4,5.7,64,true],[515.0,-141.15,6.1,65,true],
 [526.6,-140.8,5.5,66,true],[536.9,-142.7,5.1,67,true]
] as const)tree(x,z,h,s,b)
// Rounded clipped shrubs are built from dense, varied leaf clusters rather
// than pristine geometric spheres. Bush position follows the real corner.
function shrub(x:number,z:number,rx:number,rz:number,h:number,seed:number){
  const y=ground(x,z)
  for(let i=0;i<95;i++){
    const a=hash(seed+i*2.91)*Math.PI*2,r=Math.sqrt(hash(seed+i*8.2))
    const xx=x+rx*r*Math.cos(a),zz=z+rz*r*Math.sin(a)
    const yy=y+.15+h*(Math.sqrt(1-r*r)*(.55+.34*hash(seed+i*4.1))+.08)
    const size=.20+.16*hash(seed+i*1.9)
    k.foliage.push([xx,yy,zz,size,size*.80,size,['#71804b','#526d37','#82934c','#647b40'][i%4]])
  }
}
for(const [x,z] of [[385.8,-165.9],[388.1,-165.9],[391.4,-165.9],[399.0,-165.9]] as const)
 shrub(x,z,1.08,.56,.65,Math.floor(x))
shrub(455.9,-152.75,1.0,.86,1.07,130)
shrub(458.1,-153.2,.72,.58,.79,131)
for(const [x,z] of [[460.0,-142.1],[472.9,-140.6],[489.5,-140.8],[536.8,-141.1]] as const)
 shrub(x,z,.54,.48,.55,Math.floor(x+z))

function yardLamp(x:number,z:number,perforated=false) {
  const y=ground(x,z),h=3.30,t=y+h
  streets.stem([x,y-.03,z],[x,t-.41,z],.066,.056,'#33393d',10)
  k.boxes.push([x,y+.10,z,.19,.20,.19,'#5a6060'])
  if(perforated)for(let i=0;i<15;i++)for(const s of [-1,1])
    k.boxes.push([x+s*.048,y+.45+i*.15,z-.062,.021,.029,.013,'#c5c7bd'])
  for(const s of [-1,1])streets.stem([x,t-.44,z],[x+s*.24,t-.06,z],.035,.026,'#43494b',8)
  k.cylinders.push([x,t,z,.72,.078,.47,'#555d5d'])
  k.cylinders.push([x,t-.045,z,.62,.035,.39,'#e0dfce'])
}
for(const [x,z] of [[436.4,-156.7],[422.0,-156.7],[402.4,-156.2],[389.0,-156.7],[434.2,-167.55],[410.8,-167.6],[463.0,-152.55],[477.7,-152.63],[489.8,-152.62],[536.5,-152.72]] as const)
 yardLamp(x,z,Math.floor(x)%2===0)
function cctv(x:number,z:number) {
  const y=ground(x,z),t=y+4.8
  streets.stem([x,y-.02,z],[x,t,z],.06,.038,'#d6d7d0',10)
  for(const s of [-1,1]){
    streets.stem([x,t-.12,z],[x+s*.31,t-.12,z],.023,.023,'#babcb8')
    k.boxes.push([x+s*.36,t-.145,z,.28,.19,.21,'#d8d9d0',s*.26])
    k.boxes.push([x+s*.36,t-.15,z-.10,.16,.095,.026,'#353c40',s*.26])
  }
}
cctv(382.5,-157.15);cctv(459.5,-172.5);cctv(533.0,-141.4)
streets.hydrant(457.45,ground(457.45,-142.6),-142.6)
streets.hydrant(536.7,ground(536.7,-142.9),-142.9)
function bench(x:number,z:number,side:-1|1=1){
  const y=ground(x,z)
  k.solid([x,z,1.53,.68],y)
  for(const s of [-1,1]){
    const a=x+s*.65
    for(const zz of [z-.20,z+.20]) k.boxes.push([a,y+.205,zz,.062,.41,.068,'#303536'])
    beam([a,y+.40,z-side*.20],[a,y+.86,z-side*.31],.06,.065,'#303536')
  }
  for(let j=0;j<5;j++)k.boxes.push([x,y+.43,z-.22+j*.11,1.53,.060,.090,'#72523d'])
  for(let j=0;j<4;j++)k.boxes.push([x,y+.57+j*.085,z-side*(.26+j*.024),1.53,.063,.052,'#72523d'])
}
bench(458.3,-153.05,-1)
// Tall narrow blue courtyard fire-lane sign, seen in both directions.
const signX=442.0,signZ=-156.95,signY=ground(signX,signZ)
for(const s of [-1,1])k.boxes.push([signX,signY+.85,signZ+s*.32,.048,1.7,.052,'#9baab2'])
k.boxes.push([signX,signY+.96,signZ,.091,1.38,.76,'#5299b8'])
// Low green utility cabinet north of #6's gable, not in the drive.
{
  const x=459.7,z=-173.0,y=ground(x,z)
  k.slab([x,z,2.99,1.22],'#c2c1b5',y+.12,.19)
  k.boxes.push([x,y+.95,z,2.75,1.67,.99,'#345d5d'])
  k.boxes.push([x,y+1.82,z,2.85,.12,1.08,'#355354'])
  for(let j=0;j<3;j++){
    k.boxes.push([x-.91+j*.91,y+.94,z+.505,.825,1.44,.025,'#40686a'])
    k.boxes.push([x-.65+j*.91,y+.92,z+.54,.024,.14,.04,'#b0b6ae'])
  }
}
// Garbage classification shelter on the south side of the #5/#6 lane.
const garbageX=465.0,garbageZ=-143.91,
 garbageY=Math.max(...[-2.45,0,2.45].map(dx=>ground(garbageX+dx,garbageZ)))
{
  const x=garbageX,z=garbageZ,y=garbageY
  const bottom=Math.min(...[-2.45,0,2.45].map(dx=>ground(x+dx,z)))-.04
  k.slab([x,z,5.10,.94],'#c2c0b7',y+.11,y+.11-bottom)
  k.boxes.push([x,y+1.02,z,4.84,1.92,.79,'#454d50'])
  for(let i=0;i<8;i++){
    const u=x-2.08+i*.594
    k.boxes.push([u,y+1.48,z-.402,.49,.48,.034,'#1e292d'])
    for(const s of [-1,1])k.boxes.push([u+s*.239,y+1.48,z-.43,.029,.53,.043,'#50595a'])
    k.boxes.push([u,y+.62,z-.414,.55,1.03,.04,i===0||i===4?'#35885e':'#51585b'])
    k.boxes.push([u+.22,y+.92,z-.447,.025,.09,.035,'#a9afad'])
  }
  k.boxes.push([x,y+1.92,z-.42,4.87,.23,.11,'#404a4e'])
  for(let j=0;j<6;j++)
    beam([x-2.5+j,y+2.03,z+.43],[x-2.5+j,y+2.16,z-.77],.065,.075,'#42494c')
  k.boxes.push([x,y+2.155,z-.72,5.04,.064,.10,'#343b3d'])
}
const canopyP:number[]=[],canopyI:number[]=[]
function pane(a:XYZ,b:XYZ,c:XYZ,d:XYZ) {
 const i=canopyP.length/3;canopyP.push(...a,...b,...c,...d);canopyI.push(i,i+2,i+1,i,i+3,i+2)
}
// Long translucent polycarbonate shelter in front of #6. The rear column
// row stands on the parking apron, the open cantilevered roof projects over
// scooters, not over the through lane. Clips 83–95 s show clear rib spacing.
const shelter={from:498.8,to:532.3,back:-154.95,front:-152.63}
const roof=(x:number,z:number):XYZ=>[x,walkY(x,shelter.back)+2.80-(z-shelter.back)*.069,z]
for(let x=shelter.from+.32;x<shelter.to-.1;x+=5.28){
 const y=walkY(x,shelter.back),p=roof(x,shelter.back)
 k.boxes.push([x,(y+p[1])/2,shelter.back,.142,p[1]-y,.155,'#51585b'])
 k.slab([x,shelter.back,.35,.36],'#737b7d',y+.045,.07)
 beam([x,p[1]-.12,shelter.back],[x,roof(x,shelter.front)[1]-.12,shelter.front],.135,.135,'#4e5659')
 beam([x,p[1]-.74,shelter.back],[x,roof(x,shelter.back+1.03)[1]-.10,shelter.back+1.03],.075,.075,'#566064')
}
const ribN=Math.ceil((shelter.to-shelter.from)/1.20)
for(let i=0;i<=ribN;i++){
 const x=shelter.from+(shelter.to-shelter.from)*i/ribN
 beam(roof(x,shelter.back),roof(x,shelter.front),.083,.072,'#51585a')
 if(i<ribN){
  const b=shelter.from+(shelter.to-shelter.from)*(i+1)/ribN
  pane(roof(x,shelter.back),roof(b,shelter.back),roof(b,shelter.front),roof(x,shelter.front))
  for(const z of [shelter.back,shelter.front])beam(roof(x,z),roof(b,z),.10,.095,'#4f5659')
 }
}
pane([garbageX-2.53,garbageY+2.05,garbageZ+.42],[garbageX+2.53,garbageY+2.05,garbageZ+.42],[garbageX+2.53,garbageY+2.18,garbageZ-.77],[garbageX-2.53,garbageY+2.18,garbageZ-.77])
const canopy=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(canopyP,3))
canopy.setIndex(canopyI);canopy.computeVertexNormals()

// Varied compact scooters with occasional natural pale weather covers. Keep
// all vehicles out of the 5-plan-unit clear carriageway.
const coverP:number[]=[],coverC:number[]=[],coverI:number[]=[]
const scooterColors=['#e4e0d9','#b6cad1','#ddd8cd','#ad7a82','#353941','#d5c3c7','#126b63','#b53f3d']
function parked(x:number,z:number,y:number,heading:number,seed:number){
  if(seed%9!==5){
    parking.scooter(x,y,z,heading+.08*Math.sin(seed*3.2),seed,scooterColors[seed%scooterColors.length])
    return
  }
  const col=new Color(['#cdd1cc','#bbc3c9','#d8d3cb','#c9c6ba'][seed%4]),n=16,start=coverP.length/3
  const profile=[[.14,.30,.77,.014],[.27,.35,.86,0],[.53,.33,.80,.02],[.80,.28,.68,.10],[1.06,.32,.45,.24],[1.24,.25,.22,.29],[1.30,.004,.004,.31]]
  const a=heading+.08*Math.sin(seed*3.2)
  for(let j=0;j<profile.length;j++){
    const [h,w,d,o]=profile[j]
    for(let k=0;k<n;k++){
      const t=k/n*Math.PI*2,r=1+.06*Math.sin(t*7+seed+h*2)+.04*Math.cos(t*4-h*5)
      const u=w*Math.cos(t)*r,v=d*Math.sin(t)*r+o
      coverP.push(x+(u*Math.cos(a)+v*Math.sin(a))/M,y+h+(j===0?.03*Math.sin(t*3+seed):0),z+(v*Math.cos(a)-u*Math.sin(a))/M)
      const c=col.clone().multiplyScalar(.93+.10*Math.sin(t*7+h*6+seed));coverC.push(c.r,c.g,c.b)
      if(j<profile.length-1){const i=start+j*n+k,next=start+j*n+(k+1)%n;coverI.push(i,next,i+n,next,next+n,i+n)}
    }
  }
  k.solids.push(dormCoveredBikeSolid(x,z,y,a,coverP,start))
  for(const v of [-.57,.57]){
    const px=x+v*Math.sin(a)/M,pz=z+v*Math.cos(a)/M
    parking.wheels.push([px,y+.224,pz,.224,.117,.224/M,'#282a2b',a])
    parking.wheels.push([px,y+.224,pz,.132,.125,.132/M,'#9d9f9d',a])
  }
}
let seq=20
for(const [a,b] of [[393.0,402.3],[409.7,438.8]] as const)
 for(let x=a;x<b;x+=1.04){
   const s=seq++,z=-166.25+.08*Math.sin(s)
   if(s%9===0)continue
   parked(x,z,walkY(x,z),s%5===0?Math.PI:0,s)
 }
for(const [a,b] of [[468.1,487.8],[499.2,531.7]] as const)
 for(let x=a;x<b;x+=.91){
   const s=seq++,z=-153.62+.10*Math.sin(s)
   if(s%12===0)continue
   parked(x,z,walkY(x,z),s%6===0?Math.PI:0,s)
 }
for(let x=468.0;x<531.3;x+=1.05){
 const s=seq++,z=-144.32+.08*Math.cos(s)
 if(s%11===0)continue
 parked(x,z,roadY(x,z),s%7===0?0:Math.PI,s)
 const markX=x-.47
 if(markX>466.8)k.boxes.push([markX,roadY(markX,-144.38)+.009,-144.38,.044,.013,2.06,'#c7ac52'])
}
const cover=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(coverP,3)).setAttribute('color',new Float32BufferAttribute(coverC,3))
cover.setIndex(coverI);cover.computeVertexNormals()
const details=streets.geometry()

export function WestDormInnerStreet() {return <group name="dorm-north-inner-street-video-47-95s">
 <mesh name="west two unmarked concrete inner streets" geometry={roads} receiveShadow><CorridorConcrete/></mesh>
 <mesh name="south scooter parking concrete" geometry={southApron} receiveShadow><CorridorConcrete/></mesh>
 <mesh geometry={northAprons} receiveShadow><CorridorConcrete/></mesh>
 <mesh name="permeable grass paver crossing" geometry={grassGrid} receiveShadow><CampusSurface id="grass_worn" color="#b5b18a" repeat={[.71,.71]} double/></mesh>
 <mesh name="square tiled raised pedestrian paths" geometry={sidewalks} receiveShadow><CampusSurface id="large_square_paving" color="#bcb9ae" repeat={[.90,.90]} double/></mesh>
 <mesh geometry={joints} receiveShadow><meshStandardMaterial vertexColors roughness={.95} side={DoubleSide}/></mesh>
 <mesh name="metalwork, whitewashed trees and street furniture" geometry={details} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.78}/></mesh>
 <mesh name="ribbed translucent polycarbonate shelter panels" geometry={canopy} receiveShadow><meshStandardMaterial color="#c7d4d4" transparent opacity={.51} roughness={.31} metalness={.06} side={DoubleSide} depthWrite={false}/></mesh>
 <mesh name="soft scooter protection covers" geometry={cover} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.98} side={DoubleSide}/></mesh>
 <StreetParking layout={parking}/>
 <TreeStand plants={evergreen} limewash/>
 <CampusSign position={[signX+.051,signY+.99,signZ]} rotation={[0,Math.PI/2,0]} fontSize={.16} color="#e9f0f0" maxWidth={.70}>{'消防车通道\n严禁占用'}</CampusSign>
 <CampusSign position={[signX-.051,signY+.99,signZ]} rotation={[0,-Math.PI/2,0]} fontSize={.16} color="#e9f0f0" maxWidth={.70}>{'消防车通道\n严禁占用'}</CampusSign>
 <CampusSign position={[garbageX-1.17,garbageY+1.92,garbageZ-.485]} rotation={[0,Math.PI,0]} fontSize={.12} color="#eceee8">{'生活垃圾分类投放点'}</CampusSign>
 <CampusSign position={[garbageX+1.17,garbageY+1.92,garbageZ-.485]} rotation={[0,Math.PI,0]} fontSize={.12} color="#eceee8">{'生活垃圾分类投放点'}</CampusSign>
 {Array.from({length:8},(_,i)=><CampusSign key={i} position={[garbageX-2.08+i*.594,garbageY+.58,garbageZ-.45]} rotation={[0,Math.PI,0]} fontSize={.094} color="#e3e7df">{i===0||i===4?'厨余垃圾':'其他垃圾'}</CampusSign>)}
 </group>}

