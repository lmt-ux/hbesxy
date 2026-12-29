import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BufferGeometry, Color, Float32BufferAttribute, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace } from 'three'
import { getRoundedBoxGeometry } from '../../../engine/schoolKit/geometry'
import { surface } from '../../../service/landscapeGeometry'
import { clipPolygons2D as clip } from '../../../service/planarGeometry'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { northPavilion as p, northPavilionWalk as w, pavilionPlatform, pavilionForecourt, pavilionNorthApron, pavilionBay, pavilionPierOffset,
  pavilionBaseSize, pavilionWalkY, pavilionJoinPlan, pavilionJoinCore, pavilionJoinY, pavilionFurniture } from '../../../config/northPavilionPlan'
const k=new Kit(),world=new Kit()
const floorPlan=clip('union',pavilionPlatform,pavilionForecourt,pavilionNorthApron)
const floor=surface(floorPlan,()=>p.y,.26)
// Close the exposed paving edges where the planted bed and the lower
// pavement meet the landing. Keep the upper surface flush at the path.
for(const [rim] of floorPlan){
  for(let i=1;i<rim.length;i++){
    const [x,z]=rim[i-1],[a,b]=rim[i]
    world.slab([(a+x)/2,(b+z)/2,Math.hypot(a-x,b-z),.025,Math.atan2(z-b,a-x)],
      '#bab8ae',p.y-.002,.17)
  }
}
const join=surface(clip('difference',pavilionJoinPlan,pavilionJoinCore,pavilionPlatform,pavilionForecourt,pavilionNorthApron),(_x,z)=>pavilionJoinY(z),.24)
const core=surface(clip('difference',pavilionJoinCore,pavilionPlatform,pavilionForecourt,pavilionNorthApron),(_x,z)=>pavilionJoinY(z),.24)
// Mipmapped grain keeps the recessed vertical lines continuous at a distance.
function finish(wood:boolean){
  const n=256, tex=new Uint8Array(n*n*4)
  let seed=317
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<n;i++){
    const grain=rand()*9
    const seam=[32,64,128,192,224].includes(i)
    for(let j=0;j<n;j++){
      const r=rand()
      const phase=(i*19+j*0.12)*Math.PI*2/n + .9*Math.sin(2*Math.PI*j/n+i*.12)
      const stripe=.026*Math.sin(phase)+.013*Math.sin(phase*3)
      const shade=wood ? (seam ? .70 : .94)+(grain+6*r)/255+stripe
        : r<.16 ? .51+rand()*.24 : r>.89 ? 1.1 : .84+rand()*.17
      const c=Math.min(255,Math.round(244*shade))
      tex.set([c,c,c,255],(j*n+i)*4)
    }
  }
  const t=new DataTexture(tex,n,n,RGBAFormat)
  t.colorSpace=SRGBColorSpace;t.wrapS=t.wrapT=RepeatWrapping
  t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.needsUpdate=true
  return t
}
const granite=finish(false),timber=finish(true)
const stones:BufferGeometry[]=[], posts:BufferGeometry[]=[]
const {width:baseW,depth:baseD}=pavilionBaseSize
const {u:bayU,v:bayV}=pavilionBay
const cap=.87,roofY=3.70
// Four continuous pink granite plinths, each carrying two separate square shafts.
for(const [u,v] of pavilionPierOffset){
  function part(parts:BufferGeometry[],z:number,bottom:number,top:number,w:number,d:number,color:string){
    const g=getRoundedBoxGeometry(w,top-bottom,d,.009,2).clone()
    const tint=new Color(color),count=g.attributes.position.count,colors=new Float32Array(count*3)
    for(let i=0;i<count;i++)tint.toArray(colors,3*i)
    g.setAttribute('color',new Float32BufferAttribute(colors,3))
    g.translate(u,(bottom+top)/2,z)
    parts.push(g)
  }
  part(stones,v,0,.115,baseW,baseD,'#dfcebf')
  part(stones,v,.115,.615,baseW-.106,baseD-.10,'#ffdbcc')
  part(stones,v,.615,.665,baseW-.042,baseD-.042,'#ffe7d4')
  part(stones,v,.665,.764,baseW-.076,baseD-.07,'#ebd1bf')
  part(stones,v,.764,cap,baseW-.01,baseD-.01,'#ffebdb')
  for(const side of [-1,1]){
    // A narrow joint at the centre of each stone facing.
    k.boxes.push([u,.365,v+side*(baseD-.10)/2,.004,.49,.003,'#c2a99d'])
    k.boxes.push([u+side*(baseW-.106)/2,.365,v,.003,.49,.004,'#c2a99d'])
    const q=v+side*.351
    part(posts,q,cap,cap+.125,.62,.60,'#713c37')
    part(posts,q,cap+.125,roofY,.55,.53,'#87473e')
    part(posts,q,roofY-.132,roofY,.61,.59,'#683731')
  }
}
const stoneGeo=mergeGeometries(stones),postGeo=mergeGeometries(posts)
for(const g of [...stones,...posts])g.dispose()

// Seven timber courses wrap the corners, separated into two bands.
const frame='#773f34',edge='#482922'
const fasciaW=3.58,fasciaD=4.66,soffit=roofY+.54
k.slab([0,0,fasciaW-.075,fasciaD-.075],edge,soffit,.54)
for(let i=0;i<7;i++){
  const inset=i<3 ? .042 : 0
  const top=roofY+(i+1)*.075+(i>=3 ? .015 : 0)
  k.slab([0,0,fasciaW-inset,fasciaD-inset],i%2 ? '#743b31' : frame,top,.069)
}
// Closely spaced wooden transoms between the columns below the fascia.
function transom(u:number,v:number,span:number,alongZ:boolean){
  const yaw=alongZ ? Math.PI/2 : 0
  k.boxes.push([u,roofY-.371,v,span,.094,.145,edge,yaw])
  const count=Math.round(span/.064)
  for(let i=0;i<count;i++){
    const offset=span*((i+.5)/count-.5)
    k.boxes.push([u+(alongZ?0:offset),roofY-.162,v+(alongZ?offset:0),.029,.324,.073,frame,yaw])
  }
}
for(const sign of [-1,1]){
  transom(0,sign*(bayV+.351),2*bayU-.55,false)
  transom(sign*bayU,0,2*(bayV-.351)-.53,true)
}
// Square coffers under the dark timber soffit.
for(let i=-6;i<=6;i++)k.boxes.push([i*.19,roofY-.027,0,.032,.056,3.70,'#62372d'])
for(let i=-9;i<=9;i++)k.boxes.push([0,roofY-.028,i*.19,2.54,.058,.032,'#62372d'])
k.slab([0,0,5.08,5.82],'#422822',soffit+.115,.115)
k.slab([0,0,5.14,5.88],'#59463b',soffit+.155,.040)
for(let i=-8;i<=8;i++)k.slab([i*.295,0,.014,5.85],'#625c57',soffit+.17,.015)

// Two compartments with a shared projecting hood beside the lake-side pier.
const bin=pavilionFurniture.bin
k.slab([bin.u,bin.v,bin.width,bin.depth],'#424b51',.085,.085)
for(const s of [-1,1]){
  const z=bin.v+s*bin.depth/4
  k.boxes.push([bin.u,.455,z,bin.width-.014,.74,bin.depth/2-.012,'#667077'])
  k.boxes.push([bin.u-bin.width/2,.46,z,.015,.68,bin.depth/2-.04,'#a4adb2'])
  k.boxes.push([bin.u,.83,z,bin.width-.02,.02,.38,'#282e33'])
}
k.boxes.push([bin.u+.16,.94,bin.v,.054,.29,bin.depth,'#444d53'])
k.boxes.push([bin.u,1.079,bin.v,bin.width+.065,.047,bin.depth+.045,'#596269',0,0,-.1])

// Slab joints on the same axes as the piers.
for(let u=-p.halfWidth+.72;u<p.halfWidth-.08;u+=.72)k.slab([u,0,.008,p.halfDepth*2-.023],'#979990',.003,.007)
for(let v=-p.halfDepth+.72;v<p.halfDepth-.08;v+=.72)k.slab([0,v,p.halfWidth*2-.023,.009],'#979990',.003,.006)
// The existing dorm lane supplies the curb from z=-81 southward.
const curbCount=Math.ceil((-81-w.minZ)/.48)
const length=(-81-w.minZ)/curbCount
for(let i=0;i<curbCount;i++){
  const z=w.minZ+(i+.5)*length
  world.slab([w.minX-.043,z,.085,length],'#adb1ab',p.y+.004,p.y-pavilionWalkY(z)+.014)
}
export function NorthPavilionStructure(){
 return <group name="ruqin-north-red-pavilion">
  <mesh geometry={floor} receiveShadow><CampusSurface id="concrete_pavement" color="#c0c1bd" repeat={[.67,.67]} double/></mesh>
  <mesh geometry={join} receiveShadow><CampusSurface id="concrete_pavement" color="#b9bdb8" repeat={[.38,.38]} double/></mesh>
  <mesh geometry={core} receiveShadow><CampusSurface id="asphalt_02" color="#7c8588" repeat={[.5,.5]} double/></mesh>
  <SiteKit kit={world}/>
  <group position={[p.x,p.y,p.z]} rotation={[0,p.yaw,0]}>
    <SiteKit kit={k}/>
    <mesh geometry={stoneGeo} castShadow receiveShadow>
      <meshStandardMaterial vertexColors map={granite} roughness={.89}/>
    </mesh>
    <mesh geometry={postGeo} castShadow receiveShadow>
      <meshPhysicalMaterial vertexColors map={timber} roughness={.47} clearcoat={.24} clearcoatRoughness={.32}/>
    </mesh>
  </group>
 </group>
}
