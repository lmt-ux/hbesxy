import { BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Vector3, Vector2, CatmullRomCurve3, type MeshStandardMaterial } from 'three'
import type { Point } from '../../../config/sitePlan'
import { terrainService } from '../../../service/terrainService'
import { dormCoveredBikeSolid } from '../../../config/dormCollisionPlan'
import { surface } from '../../../service/landscapeGeometry'
import { getPbrTextureSet } from '../../../service/pbrTextureService'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { CampusSign } from '../../../engine/components/CampusSign'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Streetscape } from '../../../engine/components/Streetscape'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { scooterHoods } from './CourtyardVehicles'

// Dorm 12/13 east entry: fitted to the existing road mouth at x445.35,
// its continuation to the inter-dorm court at x417.6, and the actual lawn edge.
// North/negative z is the line of cars; south/positive z is the scooter row.
export const dormEntryApronEdge: Point[] = [
  [445.35,-68.18],[442.8,-67.64],[440.25,-65.7],[438.45,-62.5],[437.15,-58.4],
  [435.35,-54.0],[433.55,-51.32],[430.7,-50.7],[424.0,-50.7],[417.6,-50.7],
  [417.6,-54.45],[417.6,-60.15],[417.6,-65.38],[422.3,-65.45],[428.2,-65.45],
  [432.9,-65.56],[434.6,-66.12],[436.6,-67.41],[438.6,-68.73],
  [440.9,-70.4],[443.3,-73.02],[445.35,-73.57],
]
const ground=terrainService.getHeight
const pavingY=(x:number,z:number)=>ground(x,z)+.114
// Same brushed-concrete finish all the way through from the mouth to the
// inter-dorm passage. Retain fine normal detail and soften the overly mottled albedo.
const concreteUV: Point[]=[[357.4,-59.98],[417.6,-59.98],[417.6,-54.56],[357.4,-54.56]]
export const dormCourtConcrete=surface([[concreteUV]],()=>.122,.75)
const subtleConcrete=(shader:Parameters<MeshStandardMaterial['onBeforeCompile']>[0])=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
#ifdef USE_MAP
 vec3 grain=texture2D(map,vMapUv).rgb;
 float light=dot(grain,vec3(.2126,.7152,.0722));
 diffuseColor.rgb*=mix(1.0,clamp(light/.231,.80,1.2),.34);
#endif
`)
}
const concreteKey=()=>'dorm-court-soft-brushed-concrete-v2'
const concreteNormals=new Vector2(.16,.16)
export function DormEntryConcrete(){
 const maps=getPbrTextureSet('dirty_concrete',.27,.27)
 return <meshStandardMaterial color="#c4c7c0" map={maps.map} normalMap={maps.normalMap} normalScale={concreteNormals}
   roughness={.94} emissive="#b0b3ac" emissiveIntensity={.055} side={DoubleSide} onBeforeCompile={subtleConcrete}
   customProgramCacheKey={concreteKey}/>
}
const kit=new Kit(ground),metal=new Streetscape(kit),bikes=new Parking()
export const dormEntryKit=kit
const trees:Plant[]=[]
const cars:Vehicle[]=[]
const bays: Point[]=[[417.59,-64.96],[432.39,-64.96],[432.39,-60.0],[417.59,-60.0]]
const bayGeom=surface([[bays]],(x,z)=>pavingY(x,z)+.008,.48)
// Keep the six real-size bays contiguous with the parking strip between the dorms.
// No isolated vehicles parked in the turning throat or on the road.
for(let i=0;i<=6;i++){
  const x=417.61+i*2.46
  kit.slab([x,-62.45,.055,4.83],'#d9d7c6',pavingY(x,-62.45)+.017,.014)
}
for(let i=0;i<6;i++){
  const x=418.84+i*2.46,z=-62.53+[.13,.04,-.09,.09,-.04,-.03][i]
  cars.push({x,z,y:pavingY(x,z)+.015,yaw:[-.045,.026,-.075,.04,-.055,-.02][i],color:['#dedad2','#9bada9','#f1efeb','#3d4548','#515d5e','#e0e7e8'][i]})
  // Small, staggered rear stop blocks; the smooth apron in front is unobstructed.
  for(const s of [-.53,.53])kit.slab([x+s,-64.74,.52,.15],'#9a9b91',pavingY(x,-64.74)+.062,.075)
}
const canopyPoses:Parameters<typeof scooterHoods>[0]=[]
const covered:{x:number,z:number,y:number,yaw:number,seed:number}[]=[]
// Earlier LakesideDorms has the first row up to x=425.6. Continue it at the
// shed end, plus the staggered second row on the grass side of that strip.
for(let i=0;i<6;i++){
  const x=426.55+i*.79,z=-53.53+.21*Math.sin(i*3.1),y=pavingY(x,z)
  if(i===4)covered.push({x,z,y,yaw:.13,seed:37})
  else {
    const yaw=.12+.22*Math.sin(i*7)
    bikes.scooter(x,y,z,yaw,63+i*11)
    if(i===1||i===3)canopyPoses.push({x,y,z,yaw,seed:57+i})
  }
}
for(let i=0;i<24;i++){
  const x=410.4+i*.8,z=-51.76+.11*Math.sin(i*2)
  if([3,8,17,22].includes(i)) continue // access gaps for the trees and walkway
  const y=pavingY(x,z),yaw=Math.PI+.14*Math.cos(i*2.7)
  if(i%5===1)covered.push({x,z,y,yaw,seed:i+17})
  else{
    bikes.scooter(x,y,z,yaw,83+i*3)
    if(i%4===1)canopyPoses.push({x,y,z,yaw,seed:31+i})
  }
}
const hoods=scooterHoods(canopyPoses)
const pv:number[]=[],pc:number[]=[],pi:number[]=[]
for(const {x,z,y,yaw,seed} of covered){
  const rows=[[.15,.38,.88,0],[.41,.39,.86,0],[.78,.35,.75,.03],
    [1.03,.31,.52,.16],[1.28,.32,.19,.35],[1.32,.20,.09,.35],[1.33,0,0,.35]]
  const n=24, tint=new Color(['#e2ded5','#b9bcb8','#b4c1c7','#c1b9aa'][seed%4])
  const first=pv.length/3
  for(let j=0;j<rows.length;j++){
    const [h,w,d,off]=rows[j]
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,f=1+.08*Math.sin(i*1.9+seed+j*.7)+.05*Math.cos(i*2.4)
      const u=w*Math.cos(a)*f,v=d*Math.sin(a)*f+off
      const p=pv.length/3,next=first+j*n+(i+1)%n
      pv.push(x+u*Math.cos(yaw)+v*Math.sin(yaw),y+h+(j===0?.02*Math.cos(a*6+seed):0),z+v*Math.cos(yaw)-u*Math.sin(yaw))
      pc.push(tint.r,tint.g,tint.b)
      if(j)pi.push(p-n,p,next,p-n,next,next-n)
    }
  }
  kit.solids.push(dormCoveredBikeSolid(x,z,y,yaw,pv,first))
  bikes.wheels.push([x,y+.21,z-.59,.19,.106,.18,'#383b3b',yaw])
}
const covers=new BufferGeometry()
covers.setAttribute('position',new Float32BufferAttribute(pv,3))
covers.setAttribute('color',new Float32BufferAttribute(pc,3))
covers.setIndex(pi);covers.computeVertexNormals()
// Painted motorcycle bays hug the south edge without yellow lines across the lane.
for(let x=425.95;x<431.05;x+=1.34)kit.slab([x,-53.62,.037,2.45],'#ad9e69',pavingY(x,-53.62)+.012,.014)

// Fitted granite kerb and the low, finely clipped planted verge seen when
// the real camera turns right. The curb follows the tangent, not a huge empty oval.
const pts:Point[]=[[417.9,-65.53],[423.4,-65.55],[428.75,-65.55],[432.95,-65.66],
  [434.6,-66.25],[436.65,-67.47],[438.8,-68.83],[440.65,-70.24],[442.0,-71.52]]
const spline=new CatmullRomCurve3(pts.map(([x,z])=>new Vector3(x,0,z)))
const row=spline.getSpacedPoints(Math.ceil(spline.getLength()/.24))
for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i],x=(a.x+b.x)/2,z=(a.z+b.z)/2,len=a.distanceTo(b),yaw=-Math.atan2(b.z-a.z,b.x-a.x)
  const y=pavingY(x,z)
  kit.slab([x,z,len+.003,.16,yaw],'#a3a59d',y+.10,.21)
  kit.slab([x,z,len+.003,.174,yaw],'#b5b7af',y+.112,.022)
  const tx=(b.x-a.x)/len,tz=(b.z-a.z)/len
  for(const side of [.26,.48]){
    const u=x+tz*side,v=z-tx*side
    const h=.30+.065*Math.sin(i*2.38+side)
    kit.foliage.push([u,ground(u,v)+h*.47+.10,v,.52+.09*Math.cos(i*2.78),h,.5+.06*Math.sin(i*5.1),['#476643','#526e41','#526c48','#3d5a37'][i%4]])
  }
}
// Recessed steel mesh fencing behind the low hedge; fine horizontal and
// vertical wires reveal the greenery and building behind.
const fencePts:Point[]=[[417.8,-68.10],[424.5,-68.12],[431.6,-68.6],[435.3,-70.1]]
for(let j=1;j<fencePts.length;j++){
  const a=fencePts[j-1],b=fencePts[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.16)
  const y0=ground(...a),y1=ground(...b)
  for(let h=.14;h<=1.3;h+=.13)metal.stem([a[0],y0+h,a[1]],[b[0],y1+h,b[1]],.0075,.0075,'#828c84',5)
  for(let i=0;i<=n;i++){
    const t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=ground(x,z)
    const post=i%11===0
    metal.stem([x,y-.03,z],[x,y+(post?1.39:1.28),z],post?.027:.0075,post?.027:.0075,post?'#7d8983':'#909891',post?8:5)
  }
}
for(const [x,z,h,w,a] of [[420.65,-67.65,5.7,3.7,2.5],[427.2,-67.75,5.9,4.15,1.1],[433.75,-69.3,6.1,4.0,5.5],[440.15,-72.36,7.3,3.2,2.25]]){
  trees.push([x,ground(x,z)-.05,z,h,w,a])
}
for(const [x,z] of [[436.9,-66.89],[440.58,-69.5]]){
  const y=pavingY(x,z)
  bikes.bollard(x,y,z)
}
// Tall, narrow, white louvred notice/utility cabinet behind the planted return.
const cx=439.24,cz=-71.04,cy=ground(cx,cz)+.04
kit.slab([cx,cz,1.53,.78],'#b5b7b0',cy+.1,.22)
kit.boxes.push([cx,cy+1.17,cz,1.32,2.13,.64,'#d7d9d4'])
for(const x of [cx-.66,cx+.66]){
  kit.boxes.push([x,cy+1.17,cz,.07,2.17,.72,'#4d5753'])
  for(let j=0;j<18;j++)kit.boxes.push([x,cy+.26+j*.106,cz+.358,.105,.019,.028,'#49534e'])
}
kit.boxes.push([cx,cy+1.2,cz+.333,1.13,1.76,.025,'#e4e5df'])
for(let j=0;j<22;j++)kit.boxes.push([cx,cy+.43+j*.072,cz+.353,1.12,.015,.025,'#a9b1aa'])
kit.boxes.push([cx,cy+.22,cz+.34,.46,.16,.038,'#444c49'])
kit.slab([cx,cz,1.42,.76],'#48524e',cy+2.255,.15)
kit.boxes.push([cx,cy+2.345,cz-.03,1.49,.075,.81,'#686d64',0,-.06])

// Six-bay waste sorting shelter with independent columns, an open deposit
// throat, recessed bins, a translucent sloping canopy and readable category strips.
const sx=431.65,sz=-53.12,sy=pavingY(sx,sz),ink='#485052'
const pitch=.78,span=pitch*6
kit.slab([sx,sz,1.86,span+.18],'#929993',sy+.018,.105)
kit.boxes.push([sx-.59,sy+1.14,sz,.16,2.28,span+.02,'#555d5c'])
kit.boxes.push([sx,sy+2.22,sz,1.21,.36,span+.035,'#596261'])
for(let i=0;i<=6;i++){
  const z=sz-span/2+i*pitch
  kit.boxes.push([sx+.55,sy+1.19,z,.065,2.38,.055,'#515956'])
  kit.boxes.push([sx-.57,sy+1.18,z,.055,2.36,.045,'#6d7570'])
  metal.stem([sx-.71,sy+2.58,z],[sx+1.11,sy+2.31,z],.025,.022,'#737d77',8)
}
for(let i=0;i<6;i++){
  const z=sz+(i-2.5)*pitch, col=i===2?'#4a9160':'#626c6d'
  kit.boxes.push([sx,.67+sy,z,1.08,1.31,pitch-.045,ink])
  kit.boxes.push([sx+.565,sy+.65,z,.038,1.18,pitch-.077,col])
  kit.boxes.push([sx+.585,sy+.74,z+.25,.026,.20,.045,'#333e40'])
  kit.boxes.push([sx+.08,sy+1.53,z,.19,.43,pitch-.077,'#343e40'])
  kit.boxes.push([sx+.55,sy+1.46,z,.055,.085,pitch-.067,'#606b69'])
  // Pale category icon and structured pictogram label group.
  const a=sx+.591
  for(const v of [-.095,.095]){
    metal.stem([a,sy+.49,z+v],[a,sy+.73,z+v],.008,.008,'#e0e3df',5)
    metal.stem([a,sy+.49,z-.095],[a,sy+.49,z+.095],.008,.008,'#e0e3df',5)
    metal.stem([a,sy+.73,z-.095],[a,sy+.73,z+.095],.008,.008,'#e0e3df',5)
  }
  for(let j=0;j<3;j++){
    const v=z+(j-1)*.14
    kit.boxes.push([a,sy+.26,v,.012,.09,.098,'#c6cec8'])
    kit.boxes.push([a+.006,sy+.26,v,.012,.073,.079,col])
  }
  // Small canopy lights tucked beneath its front lip.
  kit.boxes.push([sx+.5,sy+2.38,z,.35,.034,.22,'#d9e2dd',0,0,-.14])
}
const roof=new BoxGeometry(1.96,.035,span+.25)
const frames=metal.geometry()
export function DormEntryParking(){
  return <group name="dorm-12-13-fitted-entry">
    <mesh geometry={bayGeom} receiveShadow><CampusSurface id="concrete_pavers" color="#9fa39c" repeat={[.55,.55]} double/></mesh>
    <SiteKit kit={kit}/>
    <StreetParking layout={bikes}/>
    <ParkedCars cars={cars} isNight={false} style="mixed"/>
    <TreeStand plants={trees} limewash/>
    <mesh geometry={hoods} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.78} side={DoubleSide}/></mesh>
    <mesh geometry={covers} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.81} side={DoubleSide}/></mesh>
    <mesh geometry={frames} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.66}/></mesh>
    <mesh geometry={roof} position={[sx+.20,sy+2.45,sz]} rotation={[0,0,-.147]} receiveShadow>
      <meshStandardMaterial color="#adbcb8" transparent opacity={.54} roughness={.36} metalness={.1} side={DoubleSide}/>
    </mesh>
    <CampusSign position={[sx+.62,sy+2.23,sz]} rotation={[0,Math.PI/2,0]} fontSize={.185} color="#f4f4ed">
      生活垃圾分类投放点
    </CampusSign>
    {['其他垃圾','其他垃圾','厨余垃圾','可回收物','其他垃圾','其他垃圾'].map((t,i)=>(
      <CampusSign key={i} position={[sx+.607,sy+.40,sz+(i-2.5)*pitch]} rotation={[0,Math.PI/2,0]} fontSize={.080} color="#eef1eb">{t}</CampusSign>
    ))}
  </group>
}
