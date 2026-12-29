import { DoubleSide, BufferGeometry, Float32BufferAttribute, Color, CylinderGeometry, Vector3, Quaternion, CatmullRomCurve3, TubeGeometry, BoxGeometry, Matrix4, Shape, ExtrudeGeometry, ShapeGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { residenceGrade } from '../../../config/residenceGrade'
import { dormCoveredBikeSolid, dormRodSolids } from '../../../config/dormCollisionPlan'
import { CampusSign } from '../../../engine/components/CampusSign'
import { terrainService } from '../../../service/terrainService'
import { corridorEdges, eastWalkWidth } from '../../../config/northCurve'
import { eastDormWallSection } from '../../../config/eastDormPlan'
import { metresPerUnit as M } from '../../../config/planScale'

// The grass forecourt and the eastern stretch beside the white-roofed sports hall.
// Reference: the three walking clips (look both ways at the dorm junction).
const ground = (x:number,z:number) => terrainService.getHeight(x,z)
const hash = (n:number)=>{ const a=Math.sin(n*73.123+12.884)*14278.281;return a-Math.floor(a) }
const up=new Vector3(0,1,0)
const kit = new Kit()
export const dormCourtLandscapeKit=kit
const steel:BufferGeometry[]=[],plastic:BufferGeometry[]=[],lighting:BufferGeometry[]=[]
const clothesPos:number[]=[],clothesCol:number[]=[],clothesIndex:number[]=[]
function addRod(meshes:BufferGeometry[],a:Vector3,b:Vector3,r0:number,r1=r0,sides=8) {
  const v=b.clone().sub(a), l=v.length()
  if (l<1e-5) return
  const g=new CylinderGeometry(r1,r0,l,sides)
  const q=new Quaternion().setFromUnitVectors(up,v.normalize())
  g.applyMatrix4(new Matrix4().compose(a.clone().lerp(b,.5),q,new Vector3(1,1,1)))
  meshes.push(g)
}
function merge(list:BufferGeometry[]) {
  const g=mergeGeometries(list)
  if(!g)throw Error('Dorm landscape geometry had inconsistent attributes')
  for(const item of list)item.dispose()
  return g
}
type Rack={x:number,z:number,angle:number,len:number,width:number,h:number,fixed?:boolean,cloth?:number}
const rackPlan:Rack[]=[
  // Video 106–114 seconds: clustered on both lawn corners, not a solid paving slab.
  {x:535.45,z:-125.45,angle:.04,len:2.6,width:1.1,h:1.37},
  {x:537.95,z:-125.3,angle:.08,len:2.35,width:1.06,h:1.38},
  {x:535.3,z:-122.9,angle:.04,len:2.75,width:1.1,h:1.39},
  {x:538.1,z:-122.8,angle:-.11,len:2.65,width:1.12,h:1.34},
  {x:535.6,z:-120.0,angle:.03,len:3.6,width:1.12,h:1.61,fixed:true,cloth:1},
  {x:539.35,z:-120.1,angle:.48,len:2.5,width:1.03,h:1.33},
  {x:551.9,z:-124.3,angle:.05,len:2.8,width:1.14,h:1.37},
  {x:554.7,z:-122.3,angle:Math.PI/2,len:3.5,width:1.15,h:1.66,fixed:true,cloth:1},
  {x:552.05,z:-120.8,angle:.2,len:2.7,width:1.05,h:1.38},
  {x:553.1,z:-102.25,angle:.05,len:2.7,width:1.17,h:1.38},
  {x:553.25,z:-99.2,angle:.08,len:2.45,width:1.1,h:1.34},
  {x:552.8,z:-96.25,angle:-.12,len:2.9,width:1.13,h:1.4},
  {x:552.9,z:-93.0,angle:.13,len:2.42,width:1.14,h:1.35},
  {x:555.9,z:-102.2,angle:Math.PI*.42,len:2.72,width:1.13,h:1.43},
  {x:555.6,z:-98.6,angle:Math.PI*.51,len:2.55,width:1.22,h:1.38},
  {x:555.65,z:-95.55,angle:Math.PI*.49,len:2.75,width:1.16,h:1.43,cloth:1},
  {x:556.0,z:-92.15,angle:Math.PI*.56,len:2.65,width:1.1,h:1.32},
  {x:558.25,z:-100.45,angle:Math.PI*.5,len:4.2,width:1.15,h:1.67,fixed:true,cloth:3},
  {x:558.2,z:-95.85,angle:Math.PI*.5,len:4.2,width:1.15,h:1.67,fixed:true,cloth:2},
]
for(const x of [579.85,597.45,616.55]){
  const z=corridorEdges(x).dorm-eastWalkWidth(x)-.91
  if(z> -86.95) rackPlan.push({x,z,angle:0.045*Math.sin(x),len:2.2,width:.91,h:1.29})
}
const palette=['#bfc4bc','#dedad0','#7f959e','#b6c7b9','#b7797d','#b32843','#e3e1d4','#686b70']
function buildRack(r:Rack,key:number) {
  const c=Math.cos(r.angle),s=Math.sin(r.angle), y=ground(r.x,r.z)
  const at=(u:number,h:number,v:number)=>new Vector3(r.x+(u*c-v*s)/M,y+h,r.z+(u*s+v*c)/M)
  const foot=(u:number,v:number)=>{const p=at(u,0,v);p.y=ground(p.x,p.z)-.016;return p}
  const top=r.fixed?r.width*.34:r.width*.32
  const end=r.len*.5-.16,half=r.width*.5
  for(const u of [-end,end]){
    for(const side of [-1,1]) {
      const f=foot(u,side*half)
      const t=at(u,r.h,side*(r.fixed?top:-top))
      addRod(steel,f,t,r.fixed?.020:.014,r.fixed?.020:.013)
      kit.solids.push(...dormRodSolids(f,t,r.fixed?.020:.014))
      const cap=f.clone().lerp(t,.022)
      addRod(plastic,f.clone().add(new Vector3(0,.006,0)),cap,.020,.020,8)
      // Hinged scissor joint and a short safety brace rather than four unrelated rods.
      if(!r.fixed){
        const j=at(u,.66*r.h,0)
        addRod(steel,j.clone().add(new Vector3(.031*c,0,.031*s)),j.clone().add(new Vector3(-.031*c,0,-.031*s)),.028,.028,8)
        const braceA=at(u,.48*r.h,-top*.43),braceB=at(u,.48*r.h,top*.43)
        addRod(steel,braceA,braceB,.011)
        kit.solids.push(...dormRodSolids(braceA,braceB,.011))
      }
    }
    if(r.fixed) {
      const a=at(u,r.h,-top-.09),b=at(u,r.h,top+.09)
      addRod(steel,a,b,.020);kit.solids.push(...dormRodSolids(a,b,.020))
    }
  }
  const rails=r.fixed?[-top,0,top]:[-top,top]
  for(const v of rails){
    const a=at(-r.len*.5,r.h,v),b=at(r.len*.5,r.h,v)
    addRod(steel,a,b,.015,.015,10)
    kit.solids.push(...dormRodSolids(a,b,.015))
    for(const u of [-r.len*.5,r.len*.5]){
      addRod(plastic,at(u-.018,r.h,v),at(u+.018,r.h,v),.021,.021,8)
    }
  }
  if(r.fixed) for(const v of [-top*.83,top*.83]) {
    const a=at(-end,.40*r.h,v),b=at(end,.40*r.h,v)
    addRod(steel,a,b,.016);kit.solids.push(...dormRodSolids(a,b,.016))
  }
  // A handful of laundered towels/sheets, folded naturally over the far racks.
  for(let k=0;k<(r.cloth??0);k++){
    const count=r.cloth!,offset=(-.5+(k+.5)/count)*r.len*.83
    const w=Math.min(r.len/count*.78, .62+hash(key*5+k)*.61),len=.64+hash(key+k*17)*.44
    const color=new Color(key===8&&k===1? '#b93247':palette[(key*3+k)%palette.length])
    const rail=-top,cols=14,rows=22,start=clothesPos.length/3
    for(let j=0;j<=rows;j++){
      const t=j/rows,down=Math.abs(2*t-1),side=t<.5?-1:1
      for(let i=0;i<=cols;i++){
        const a=i/cols-.5,hem=(i===0||i===cols||j===0||j===rows),l=len*(side<0?1:.86)
        const pleats=Math.sin(a*22+key)*.016+Math.sin(a*43+key*2)*.009
        const fold=(.026+.06*down)*Math.sin(a*11+key)+.012*Math.sin(a*34+down*4)
        const p=at(offset+a*w*(1+.034*Math.sin(down*8+key)),r.h+.023-l*down-.027*Math.cos(a*6.28+key)*down,rail+side*(.014+pleats+down*fold))
        clothesPos.push(p.x,p.y,p.z)
        const col=color.clone().multiplyScalar((hem?.86:1)*(1+.079*Math.sin(a*22+key)+.05*Math.cos(a*40+key+down*2)))
        clothesCol.push(col.r,col.g,col.b)
        if(j<rows&&i<cols){const n=start+j*(cols+1)+i;clothesIndex.push(n,n+cols+1,n+1,n+1,n+cols+1,n+cols+2)}
      }
    }
    // Small peg clipped over each fabric's upper fold.
    for(const u of [offset-w*.36,offset+w*.36]) addRod(plastic,at(u,r.h-.02,rail),at(u,r.h+.045,rail),.010,.01,5)
  }
}
rackPlan.forEach(buildRack)

// Three evergreen sizes frame the photographed open lawn. The leaf canopy uses
// the project's real tree LOD; the taller winter roadside trees have authored limbs.
const evergreen:Plant[]=[]
const bare:{x:number,z:number,h:number,r:number,seed:number}[]=[]
const root=(x:number,z:number,h:number,spread:number,seed:number,isBare=false) => {
  if(isBare) bare.push({x,z,h,r:.12+hash(seed)*.04,seed})
  else evergreen.push([x,ground(x,z),z,h,spread,seed])
}
// Road-proof corridor at the lawn-facing #8 west gable. Keep x<551 clear for the footway.
root(550.85,-104.65,5.2,3.4,19,false)
root(550.75,-96.7,5.4,2.5,67,true)
root(557.3,-106.95,4.5,3.3,31,false)
root(558.4,-90.95,4.8,2.65,38,true)
root(538.85,-98.95,5.3,3.8,49,false)
root(538.3,-104.48,4.6,3.1,59,false)

// The avenue in the walking reference has sparse trunks, not an uninterrupted
// hedge. Plant each root on measured terrain; foliage never covers the path.
for(let i=0;i<7;i++){
  const x=574.1+i*7.6+.27*Math.sin(i*2.3)
  const z=corridorEdges(x).dorm-eastWalkWidth(x)-.82-.09*Math.sin(i*1.6)
  root(x,z,5.0+hash(i+12)*1.45,2.9+hash(i+42)*.68,80+i,true)
}
// On the athletics side the view has mostly bare/slender young trees rising
// from the low grass slope. Avoid the cap, leave the upper fence unobstructed.
for(let i=0;i<5;i++){
  const x=584.0+i*6.85+.25*Math.sin(i*2.9)
  const bank=eastDormWallSection(x)
  const z=Math.min(bank.crestZ-.58,bank.wallBack+1.38+.19*Math.sin(i))
  if(z<bank.wallBack+.48)continue
  root(x,z,5+hash(i+92)*1.9,2.8+hash(i+55)*.5,130+i,i%4!==2)
}

// Fine branching geometry, custom paint and age patterns at the root collar.
const woodPos:number[]=[],woodCol:number[]=[],woodIdx:number[]=[]
const woodColor=new Color('#544943'),whiteColor=new Color('#e3dfd0'),lightBark=new Color('#927f70')
function grow(points:Vector3[],rads:number[],seed:number,wash:number) {
  const curve=new CatmullRomCurve3(points,false,'centripetal'), n=(points.length-1)*(wash?7:4)
  const rings=rads[0]>.1?12:rads[0]>.032?8:5,frames=curve.computeFrenetFrames(n,false),start=woodPos.length/3
  const col=new Color()
  for(let i=0;i<=n;i++){
    const t=i/n,rc=t*(rads.length-1),j=Math.min(rads.length-2,Math.floor(rc)),R=rads[j]+(rads[j+1]-rads[j])*(rc-j)
    const p=curve.getPoint(t)
    for(let k=0;k<rings;k++){
      const a=k/rings*6.2831853,noise=1+.12*Math.sin(seed+a*3.0+t*5.0)+.068*Math.sin(a*7.-t*8.4)
      const q=p.clone().addScaledVector(frames.normals[i],Math.cos(a)*R*noise/M).addScaledVector(frames.binormals[i],Math.sin(a)*R*noise/M)
      woodPos.push(q.x,q.y,q.z)
      const edge=wash+.05*Math.cos(a*3+seed)+.037*Math.sin(5*a),paint=wash?1-Math.min(1,Math.max(0,(q.y-points[0].y-edge+.04)/.075)):0
      col.copy(woodColor).lerp(lightBark,.32+.18*Math.sin(a*5+t*9+seed)).lerp(whiteColor,paint*.95)
      col.multiplyScalar(.89+.11*hash(seed+k*1.1+i*.23))
      woodCol.push(col.r,col.g,col.b)
      if(i<n){const a0=start+i*rings+k,a1=start+i*rings+(k+1)%rings;woodIdx.push(a0,a1,a0+rings,a1,a1+rings,a0+rings)}
    }
  }
}
for(const {x,z,h,r,seed} of bare){
  const y=ground(x,z),a=hash(seed)*6.283
  const v=(u:number,t:number,w:number)=>new Vector3(x+(u*Math.cos(a)-w*Math.sin(a))/M,y+t*h,z+(u*Math.sin(a)+w*Math.cos(a))/M)
  const trunk=[v(0,-.014,0),v(.035,.15,.015),v(.10,.36,-.035),v(.24,.57,.06),v(.29,.78,.09),v(.43,1,.02)]
  grow(trunk,[r*1.12,r*.71,r*.57,r*.42,r*.22,.006],seed,.90+hash(seed+2)*.15)
  const curve=new CatmullRomCurve3(trunk)
  for(let j=0;j<8;j++){
    const t=.36+j*.077+hash(seed+j)*.026,src=curve.getPoint(t),b=a+j*2.399+hash(j+seed*3)*.48
    const length=(1.5+hash(seed+j*8)*.95)*(1-t*.46)
    const D=new Vector3(Math.cos(b)/M,.65+hash(j*4+seed)*.24,Math.sin(b)/M)
    const mid=src.clone().addScaledVector(D,length*.53);mid.y-=length*.12
    const end=src.clone().addScaledVector(D,length).add(new Vector3(Math.cos(b+.7)*.28/M,.10,Math.sin(b+.7)*.28/M))
    grow([src,mid,end],[r*.37*(1-t*.55),r*.17*(1-t*.4),.0028],seed+j,0)
    const bcurve=new CatmullRomCurve3([src,mid,end])
    for(let k=0;k<4;k++){
      const bsrc=bcurve.getPoint(.31+.17*k),fl=b+(k%2===0?1.0:-.87),len=.40+hash(seed+j+k*3)*.53
      const side=new Vector3(Math.cos(fl)/M,.72+hash(seed+8+k)*.24,Math.sin(fl)/M)
      const bmid=bsrc.clone().addScaledVector(side,len*.56),bend=bsrc.clone().addScaledVector(side,len)
      grow([bsrc,bmid,bend],[.018*(1-k*.11),.008,.0025],seed+k*2+j,0)
      if(k!==0){
        const spur=bmid.clone().add(new Vector3(Math.cos(fl-.57)*.22/M,.29,Math.sin(fl-.57)*.22/M))
        grow([bmid,spur],[.006,.0017],seed+k*9,0)
      }
    }
  }
}
function geo(p:number[],c:number[],i:number[]){
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('color',new Float32BufferAttribute(c,3));g.setIndex(i);g.computeVertexNormals();g.computeBoundingSphere();return g
}

// Footpath-side lights in the clip have a round bent white pole with small,
// rectangular flat luminaire. Lower porch lights are darker paired Y heads.
for(let i=0;i<6;i++){
  const x=572.65+i*9.5,z=corridorEdges(x).dorm-eastWalkWidth(x)-.18,y=ground(x,z)
  const poles=[new Vector3(x,y-.025,z),new Vector3(x,y+3.65,z),new Vector3(x,y+4.22,z+.10),new Vector3(x,y+4.7,z+.44),new Vector3(x,y+4.91,z+.93)]
  const g=new TubeGeometry(new CatmullRomCurve3(poles,false,'centripetal'),30,.048,10,false)
  // Geometry is authored in the same plan/world frame as the street.
  lighting.push(g)
  addRod(lighting,new Vector3(x,y,z),new Vector3(x,y+.46,z),.076,.07,12)
  lighting.push(new BoxGeometry(.19,.075,.43).translate(x,y+4.90,z+1.02))
}
function yardLamp(x:number,z:number){
  const y=ground(x,z),t=y+3.22
  addRod(plastic,new Vector3(x,y-.02,z),new Vector3(x,t-.48,z),.046,.039)
  for(const s of [-1,1])addRod(plastic,new Vector3(x,t-.48,z),new Vector3(x+s*.23,t,z),.026,.024,8)
  plastic.push(new CylinderGeometry(.24,.25,.048,18).scale(1.40,1,.75).translate(x,t+.025,z))
}
yardLamp(550.55,-94.1)
yardLamp(551.65,-107.3)
yardLamp(538.0,-101.4)

// Low clipped planting with separate bent leaf surfaces rather than smooth globes.
const hedgeP:number[]=[],hedgeC:number[]=[],hedgeI:number[]=[]
const hedgeColors=['#465e36','#5e7544','#718451','#3e5435','#82925b'].map(v=>new Color(v))
for(let j=0;j<8;j++){
  const cx=559.025+.09*Math.sin(j*1.4),cz=-105.2-j*.36,base=ground(cx,cz)
  for(let k=0;k<132;k++){
    const seed=710+j*97.3+k*3.9,a=hash(seed)*6.283,sk=hash(seed+19),r=Math.sqrt(hash(seed+8))
    const x=cx+Math.cos(a)*r*.31,z=cz+Math.sin(a)*r*.26
    const y=base+.105+(.35+.06*Math.sin(j))*(Math.sqrt(Math.max(0,1-r*r))*.76+sk*.21)
    const angle=hash(seed*2.4)*6.283,dx=Math.cos(angle),dz=Math.sin(angle),L=.034+.043*hash(seed+3),w=L*(.32+.11*hash(seed+.3))
    const p0=hedgeP.length/3
    for(const [u,v,h] of [[0,0,0],[L*.48,w,-.006],[L*.51,0,.012],[L*.48,-w,-.005],[L,0,.005+hash(seed+5)*.021]]){
      hedgeP.push(x+(u*dx-v*dz),y+h,z+(u*dz+v*dx))
      const col=hedgeColors[Math.floor(hash(seed+19)*hedgeColors.length)].clone().multiplyScalar(.93+.12*Math.sin(seed+u*15))
      hedgeC.push(col.r,col.g,col.b)
    }
    hedgeI.push(p0,p0+1,p0+2,p0,p0+2,p0+3,p0+1,p0+4,p0+2,p0+2,p0+4,p0+3)
  }
}
const hedgeMesh=geo(hedgeP,hedgeC,hedgeI)
// Small low maintenance enclosure seen beside the trees on the grassy bank.
{
  const x=594.7,band=eastDormWallSection(x),z=Math.min(band.crestZ-.5,band.wallBack+.93)
  const y=ground(x,z)
  if(z>band.wallBack+.4){
    kit.boxes.push([x,y+.20,z,.58,.40,.45,'#484748',.03])
    kit.boxes.push([x,y+.42,z,.63,.044,.49,'#b1a264',.03])
    kit.boxes.push([x+.15,y+.23,z-.235,.21,.15,.016,'#d6d4ca',.03])
  }
}
// The tiny garden sign sits entirely in the grass just past the junction.
const signX=550.65,signZ=-92.55,signY=ground(signX,signZ)
addRod(plastic,new Vector3(signX,signY,signZ),new Vector3(signX+.055,signY+.55,signZ),.024,.021,7)
const signAngle=-.70, signShape=new Shape()
signShape.moveTo(-.17,-.078);signShape.quadraticCurveTo(-.21,-.055,-.185,.012)
signShape.quadraticCurveTo(-.172,.062,-.128,.075);signShape.quadraticCurveTo(-.105,.14,-.051,.128)
signShape.quadraticCurveTo(0,.16,.051,.128);signShape.quadraticCurveTo(.105,.14,.128,.075)
signShape.quadraticCurveTo(.172,.062,.185,.012);signShape.quadraticCurveTo(.21,-.055,.17,-.078)
signShape.quadraticCurveTo(.04,-.111,0,-.096);signShape.quadraticCurveTo(-.04,-.111,-.17,-.078)
const signBody=new ExtrudeGeometry(signShape,{depth:.028,bevelEnabled:false,curveSegments:8})
const signFront=new ShapeGeometry(signShape,10).scale(.935,.92,1).translate(0,.0,.031)
// Dark flush inspection lids in the maintained lawn by the building.
for(const [x,z] of [...[575.2,596.1,620.5].map(x=>[x,corridorEdges(x).dorm-eastWalkWidth(x)-.39]),[550.8,-105.9]]){
  const y=ground(x,z)+.014
  kit.boxes.push([x,y-.02,z,.56,.045,.51,'#68685b',hash(x)*.16])
  for(let k=0;k<5;k++)kit.boxes.push([x-.17+k*.084,y+.003,z,.009,.009,.38,'#57594f',hash(x)*.16])
}
// Long one-sided scooter rows in the second clip, never filling the drive
// or interrupting the opposite sidewalk. Actual campus scooter LODs are reused.
const parking = new Parking()
const coverP:number[]=[],coverC:number[]=[],coverI:number[]=[]
const scooterColors=['#cbd9d0','#c7b4be','#eee2d1','#779cb0','#282e35','#c48187','#ddd8c6','#536d70','#a0a7ab']
let bikeIndex=0
for(const [a,b] of [[-173,-153],[-108,-94]]){
  for(let z=a+.60;z<b-.5;z+=.96){
    const i=bikeIndex++,x=540.61+.11*Math.sin(i*.71),pz=z+.07*Math.sin(i*3.2)
    if(i%14===8)continue
    const y=residenceGrade(x,pz)+.105,yaw=(i%8===1?-Math.PI*.5:Math.PI*.5)+.16*Math.sin(i*2.8)
    if(i%8!==5 && i%10!==7){
      parking.scooter(x,y,pz,yaw,i+43,scooterColors[(i*7)%scooterColors.length])
      continue
    }
    // Pale weather covers follow the mirror, saddle and tyre profile, with a
    // wind-curved sewn hem and softly irregular fabric folds in the photograph.
    const col=new Color(['#d3d2cd','#b7c0c7','#c8c4c0','#e0ddd3'][i%4]),n=18,start=coverP.length/3
    const profile=[[.13,.29,.78,.015],[.28,.36,.89,0],[.55,.33,.81,.02],[.81,.29,.68,.10],[1.08,.35,.47,.24],[1.26,.29,.22,.31],[1.32,.08,.08,.32],[1.325,.004,.004,.32]]
    for(let j=0;j<profile.length;j++){
      const [h,w,d,o]=profile[j]
      for(let k=0;k<n;k++){
        const t=k/n*Math.PI*2,fold=1+.068*Math.sin(t*7+i+h*2)+.043*Math.sin(t*4-i+.4)
        const u=w*Math.cos(t)*fold,v=d*Math.sin(t)*fold+o
        coverP.push(x+(u*Math.cos(yaw)+v*Math.sin(yaw))/M,y+h+(j===0?.035*Math.cos(t*3+i):0),pz+(v*Math.cos(yaw)-u*Math.sin(yaw))/M)
        const c=col.clone().multiplyScalar(.89+.10*Math.sin(t*7+i+h*5)+.09*Math.cos(t*3))
        coverC.push(c.r,c.g,c.b)
        if(j<profile.length-1){const a0=start+j*n+k,a1=start+j*n+(k+1)%n;coverI.push(a0,a0+n,a1,a1,a0+n,a1+n)}
      }
    }
    kit.solids.push(dormCoveredBikeSolid(x,pz,y,yaw,coverP,start))
    for(const v of [-.57,.57]){
      const tx=x+v*Math.sin(yaw)/M,tz=pz+v*Math.cos(yaw)/M
      parking.wheels.push([tx,y+.224,tz,.224,.117,.224/M,'#262729',yaw])
      parking.wheels.push([tx,y+.224,tz,.129,.126,.129/M,'#a9a9a6',yaw])
    }
  }
}
const bikeCovers=geo(coverP,coverC,coverI)
const bareGeometry=geo(woodPos,woodCol,woodIdx),fabric=geo(clothesPos,clothesCol,clothesIndex)
const steelGeo=merge(steel),plastics=merge(plastic),poles=merge(lighting)
export function DormCourtLandscape(){
  return <group name="dorm-8-photo-landscape">
    <mesh name="stainless drying frames with braces" geometry={steelGeo} castShadow receiveShadow><meshStandardMaterial color="#c5c8c4" roughness={.42} metalness={.5}/></mesh>
    <mesh geometry={plastics} castShadow receiveShadow><meshStandardMaterial color="#444746" roughness={.84}/></mesh>
    <mesh geometry={poles} castShadow receiveShadow><meshStandardMaterial color="#eeeae1" roughness={.55} metalness={.14}/></mesh>
    <mesh name="sparse draped laundry" geometry={fabric} castShadow receiveShadow><meshStandardMaterial side={DoubleSide} vertexColors roughness={.99}/></mesh>
    <mesh name="limewashed deciduous avenue trees" geometry={bareGeometry} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.95}/></mesh>
    <StreetParking layout={parking}/>
    <mesh name="weather covers over parked scooters" geometry={bikeCovers} castShadow receiveShadow><meshStandardMaterial side={DoubleSide} vertexColors roughness={.97}/></mesh>
    <mesh geometry={hedgeMesh} castShadow receiveShadow><meshStandardMaterial vertexColors side={DoubleSide} roughness={.93}/></mesh>
    <TreeStand plants={evergreen} limewash/>
    <SiteKit kit={kit}/>
    <group position={[signX+.055,signY+.54,signZ]} rotation={[0,signAngle,0]}>
      <mesh geometry={signBody} castShadow><meshStandardMaterial color="#b29a74" roughness={.92}/></mesh>
      <mesh geometry={signFront}><meshStandardMaterial color="#594638" roughness={.94}/></mesh>
      <CampusSign position={[0,.02,.035]} fontSize={.044} color="#e5ddc5">{'爱护草坪'}</CampusSign>
    </group>
  </group>
}

