import { BufferGeometry, Float32BufferAttribute, Color, DoubleSide } from 'three'
import { section } from '../../../config/lakePlan'
import { bridgeHeight, eastBankRise, shore } from '../../../config/axisLevels'
import { arcade } from '../waterfrontPlan'
import { terraceLift } from '../../../config/axisLevels'

type Pt = [number, number, number]
const coords:number[] = [], colors:number[]=[]
const tint = new Color()
function quad(a:Pt,b:Pt,c:Pt,d:Pt, color:string) {
  tint.set(color)
  for (const p of [a,b,c,a,c,d]) { coords.push(...p);colors.push(tint.r,tint.g,tint.b) }
}
const noise=(i:number)=>{ const n=Math.sin(i*127.1+31.69)*43758.5453; return n-Math.floor(n) }
// Raised east-bank capstones follow the same signed normal and cross-section
// as the underlying pebble shelf. A sunk plinth is visible between stones.
function stonePt(z:number,q:number,h:number):Pt {
  const x=section(z,2), slope=(section(z+0.05,2)-section(z-0.05,2))/0.1
  const width=0.5+0.16*Math.sin(z*0.63+1.1)+0.08*Math.sin(z*1.57+0.4)
  const u=q*width / Math.hypot(1,slope)
  const e=eastBankRise(z)
  return [x+u,shore.water+0.112+e*(0.72+(q-0.56)*0.34)+h,z-slope*u]
}
for (const [from,to] of [[10.0,22.1]]) {
  let z=from, i=0
  while(z < to-0.16) {
    const slope=(section(z+0.1,2)-section(z-0.1,2))/0.2
    const stop=Math.min(to,z+(0.65+0.34*noise(i+4))/Math.hypot(1,slope))
    const end=stop-0.018
    if(end<=z) break
    const front=0.51-0.06*noise(i+3), back=1.01+0.025*noise(i+12)
    const height=0.024+noise(i+39)*0.022, col=['#aea999','#b9b3a3','#aaa898','#b4b0a2','#c0b9a8'][i%5]
    const a=stonePt(z,front,height),b=stonePt(end,front,height),c=stonePt(end,back,height),d=stonePt(z,back,height)
    // A low water-facing chamfer catches the sky above the fluvial gravel.
    const af=stonePt(z,front-0.035,height-0.032),bf=stonePt(end,front-0.035,height-0.032)
    const al=stonePt(z,front-0.035,height-0.13),bl=stonePt(end,front-0.035,height-0.13)
    quad(a,b,c,d,col);quad(af,bf,b,a,col);quad(al,bl,bf,af,'#9f9b8d')
    quad(stonePt(z,back,-0.06),al,a,d,col)
    quad(bl,stonePt(end,back,-0.06),c,b,col)
    z=stop;i++
  }
}
// Flush ashlar coping joints read on the pedestrian side instead of turning
// the low granite parapets into lines of upright posts.
for (let n=1;n<15;n++) {
  const x=shore.bridgeStart+(shore.bridgeEnd-shore.bridgeStart)*n/15
  for (const side of [-1,1]) {
    const z0=side*(shore.bridgeHalf-0.315),z1=side*(shore.bridgeHalf+0.105)
    const h=bridgeHeight(x)
    quad([x-0.009,h+0.964,z0],[x+0.009,h+0.964,z0],[x+0.009,h+0.964,z1],[x-0.009,h+0.964,z1],'#938f83')
  }
}
// Visible radial brick courses on the seven front bays, not repeated photo decals.
for(const [cx,cz,yaw] of arcade.slice(0,7)) {
  const co=Math.cos(yaw),si=Math.sin(yaw)
  const at=(r:number,t:number,z:number):Pt=>{
    const u=r*Math.cos(t)
    return [cx+u*co+z*si,terraceLift+0.14+2.42+r*Math.sin(t),cz-u*si+z*co]
  }
  for(const side of [-1,1]) for(let j=0;j<23;j++){
    const lo=Math.PI*j/23+0.0038,hi=Math.PI*(j+1)/23-0.0038,mid=(lo+hi)/2
    const face=side*(0.382+(j===11?0.022:0)), back=side*0.361
    const col=['#884e43','#945949','#895244','#9a5b4d','#8d5147'][j%5]
    for(const [l,h] of [[lo,mid],[mid,hi]]) {
      quad(at(1.66,l,face),at(1.86,l,face),at(1.86,h,face),at(1.66,h,face),col)
      quad(at(1.66,l,back),at(1.66,l,face),at(1.66,h,face),at(1.66,h,back),'#79463a')
    }
  }
}
const masonry=new BufferGeometry()
masonry.setAttribute('position',new Float32BufferAttribute(coords,3))
masonry.setAttribute('color',new Float32BufferAttribute(colors,3))
masonry.computeVertexNormals()
export function LakeMasonry(){
  return <mesh geometry={masonry} castShadow receiveShadow>
    <meshStandardMaterial vertexColors roughness={0.92} side={DoubleSide}/>
  </mesh>
}
