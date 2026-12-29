import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { aisleY, lightwell, perimeter, stair, stairRise, stairRun, terrace } from '../../../config/marketPlan'
import { metresPerUnit as M } from '../../../config/planScale'

// 40.2–48.8s: the 22-tread box-market flight. Keep all original building
// datums, voids and clear widths; distinguish yellow diamond stair mesh
// from the black square balcony mesh, each with full height-aware guards.
const k=new Kit()
export const boxStairKit=k
const y=terrace.y,a=stair.z-stair.width/2,b=stair.z+stair.width/2
const yellow='#e9bd13',yellowShade='#d5a81a',iron='#443932'
const slopedPanels:T.BufferGeometry[]=[],upperPanels:T.BufferGeometry[]=[]
const panelPitch=.052 // metre wire lattice from the video; image estimate
function rail(x0:number,z0:number,x1:number,z1:number,y0=y,y1=y,flight=false){
  const dx=x1-x0,dz=z1-z0,dy=y1-y0,span=Math.hypot(dx,dz)
  const length=Math.hypot(span,dy),x=(x0+x1)/2,z=(z0+z1)/2,mid=(y0+y1)/2
  const yaw=Math.atan2(-dz,dx),roll=Math.atan2(dy,span),n=Math.max(1,Math.ceil(span/1.52))
  const segments=Math.max(1,Math.ceil(Math.abs(dy)/.16))
  for(let j=0;j<segments;j++){
    const u=j/segments,v=(j+1)/segments,t=(u+v)/2
    // Screen itself is solid to a visitor, but the floor beneath a guard
    // at y=4.14 remains open. Follow each raked screen segment's height.
    k.solid([x0+dx*t,z0+dz*t,span/segments,.065,yaw],Math.min(y0+dy*u,y0+dy*v)+.13,
      Math.abs(dy)/segments+1)
  }
  // Thick rectangular powder-coated tubes in the close view, not a thin
  // single round rod. The lower rail and intermediate uprights frame the
  // wire panel; retain the existing net railing clearance.
  k.steel.push([x,mid+1.10,z,length+.041,.064,.055,yellow,yaw,0,roll])
  k.steel.push([x,mid+.13,z,length,.047,.048,yellowShade,yaw,0,roll])
  for(let i=0;i<=n;i++){
    const t=i/n,px=x0+dx*t,pz=z0+dz*t,base=y0+dy*t
    k.steel.push([px,base+.56,pz,.055,1.13,.055,i%5===3?yellowShade:yellow])
    if(!flight){
      k.steel.push([px,base+.016,pz,.11,.032,.11,'#927027'])
      for(const u of [-1,1])for(const v of [-1,1])
        k.metal.push([px+u*.031,base+.035,pz+v*.031,.014,.018,.014,'#85817a'])
    }
  }
  const panel=new T.BufferGeometry()
  panel.setAttribute('position',new T.Float32BufferAttribute([
    x0,y0+.153,z0,x1,y1+.153,z1,x1,y1+1.065,z1,x0,y0+1.065,z0
  ],3))
  const U=span*M/panelPitch
  // Use metric global vertical coordinates so the diamond pattern does not
  // stretch into slanted thin rectangles on the raked staircase.
  panel.setAttribute('uv',new T.Float32BufferAttribute([
    0,(y0+.153)/panelPitch,U,(y1+.153)/panelPitch,
    U,(y1+1.065)/panelPitch,0,(y0+1.065)/panelPitch
  ],2))
  panel.setIndex([0,1,2,0,2,3]);panel.computeVertexNormals()
  ;(flight?slopedPanels:upperPanels).push(panel)
}
for(const [x0,z0,x1,z1] of [...perimeter(terrace),...perimeter(lightwell)]){
  rail(x0,z0,x1,z1)
  k.steel.push([(x0+x1)/2,y-.16,(z0+z1)/2,x1-x0||.105,.31,z1-z0||.105,iron])
}
// Upper floor guard at the EAST stair void edge, required to prevent
// falling into the stairwell. Only the WEST arrival at stair.top is open.
rail(stair.foot,a,stair.foot,b)
for(const z of [a,b]){
  rail(stair.top,z,stair.foot,z)
  const inner=z===a?z+.095:z-.095
  rail(stair.top,inner,stair.foot,inner,y,aisleY,true)
  const rise=y-aisleY,run=stair.foot-stair.top
  k.steel.push([(stair.top+stair.foot)/2,(y+aisleY)/2-.035,z,
    Math.hypot(run,rise),.235,.09,'#70635a',0,0,-Math.atan2(rise,run)])
  k.metal.push([stair.foot-.09,aisleY+.018,z,.32,.036,.22,'#5b554e'])
}

// Enclosed folded-steel stair: its stepped top is exact at each of the
// 22 tread centres. Narrow, worn nosing strips are sub-centimetre details.
const profile=new T.Shape()
profile.moveTo(stair.top,aisleY);profile.lineTo(stair.foot,aisleY)
for(let i=0;i<stair.count;i++){
  const x=stair.foot-i*stairRun,top=aisleY+(i+1)*stairRise
  profile.lineTo(x,top-.02);profile.lineTo(x-.02,top);profile.lineTo(x-stairRun,top)
  k.metal.push([x-.014,top-.009,stair.z,.04,.024,stair.width-.04,i%5===1?'#bab8af':'#c9c7bd'])
  // Side skirt, darkened along the riser and knocked-back bolt heads.
  for(const side of [-1,1]){
    const z=stair.z+side*(stair.width/2+.008),h=top-aisleY-.12
    k.steel.push([x-stairRun/2,aisleY+h/2,z,.062,h,.028,'#6a5950'])
    k.cylinders.push([x-stairRun/2,top-.12,z+side*.046,.04,.024,.04,'#b4aba0',0,Math.PI/2])
  }
}
profile.closePath()
export const boxStairFlight=new T.ExtrudeGeometry(profile,{depth:stair.width,bevelEnabled:false}).translate(0,0,a)
const {position,uv,normal}=boxStairFlight.attributes
const shade:number[]=[]
const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
const pal=(v:number)=>Math.round(clamp(v,0,255))
const rnd=(x:number,z:number,s=0)=>{
  const v=Math.sin(x*127.1+z*311.7+s*74.7)*43758.5453123
  return v-Math.floor(v)
}
function noise(x:number,z:number,period:number,seed=0,periodZ=period){
  const X=Math.floor(x),Z=Math.floor(z),fx=x-X,fz=z-Z
  const f=fx*fx*(3-2*fx),g=fz*fz*(3-2*fz)
  const mod=(v:number,p=period)=>(v%p+p)%p
  const r00=rnd(mod(X),mod(Z,periodZ),seed),r10=rnd(mod(X+1),mod(Z,periodZ),seed)
  const r01=rnd(mod(X),mod(Z+1,periodZ),seed),r11=rnd(mod(X+1),mod(Z+1,periodZ),seed)
  return T.MathUtils.lerp(T.MathUtils.lerp(r00,r10,f),T.MathUtils.lerp(r01,r11,f),g)
}
// Each face has metre UVs. 4 diamonds per 0.216 m plate tile. Across
// the risers the raised lozenges have dark relief and small oxidised marks.
const plateTile=.216
for(let i=0;i<position.count;i++){
  const x=position.getX(i),h=position.getY(i),z=position.getZ(i)
  // Continuous distance along the folded run; no texture sliding on the steps.
  const s=(stair.foot-x)*M+h
  uv.setXY(i,Math.abs(normal.getZ(i))>.9?(stair.foot-x)*M/plateTile:s/plateTile,
    Math.abs(normal.getZ(i))>.9?h/plateTile:z*M/plateTile)
  const step=Math.floor((stair.foot-x)/stairRun)
  const c=(normal.getY(i)>.6?1.0:.85)+.07*rnd(step,Math.round(z*5),22)
  shade.push(c,c,c)
}
boxStairFlight.setAttribute('color',new T.Float32BufferAttribute(shade,3))
uv.needsUpdate=true
function texture(bytes:Uint8Array,w:number,h:number,srgb=false,repeat=true){
  const tex=new T.DataTexture(new Uint8Array(bytes),w,h,T.RGBAFormat)
  if(srgb)tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
const N=256,plateColor=new Uint8Array(N*N*4),plateBump=new Uint8Array(N*N*4),plateRough=new Uint8Array(N*N*4)
for(let v=0;v<N;v++)for(let u=0;u<N;u++){
  const cx=Math.floor(u/64),cy=Math.floor(v/64),x=u%64-32,z=v%64-32
  const dir=(cx+cy)%2?1:-1
  const long=(x+z*dir)/Math.SQRT2,short=(x-z*dir)/Math.SQRT2
  const d=Math.abs(long)/25+Math.abs(short)/5.2
  const relief=clamp((1-d)*1.8)
  const weather=noise(u/N*8,v/N*8,8,5)*.54+noise(u/N*27,v/N*27,27,7)*.26+rnd(u,v,8)*.20
  const rust=clamp((weather-.49)*2.4)
  const streak=noise(u/N*16,v/N*4,16,17,4)
  const worn=relief*(.52+.48*noise(u/N*4,v/N*4,4,3))
  const dark=relief*(.38+.62*streak)
  const level=10*(rnd(u,v,9)-.5)+12*(weather-.5)-8*dark
  const silver=12*worn
  const baseR=170*(1-rust)+139*rust,baseG=165*(1-rust)+112*rust,baseB=154*(1-rust)+86*rust
  const idx=(v*N+u)*4
  plateColor.set([pal(baseR+level+silver),pal(baseG+level+silver),pal(baseB+level+silver),255],idx)
  const height=pal(30+relief*193+7*weather)
  plateBump.set([height,height,height,255],idx)
  const rough=pal(205+28*rust-29*worn)
  plateRough.set([rough,rough,rough,255],idx)
}
const plateMap=texture(plateColor,N,N,true),grip=texture(plateBump,N,N),roughMap=texture(plateRough,N,N)
for(const x of [stair.top,stair.foot])
  k.steel.push([x+(x===stair.top?-.07:.07),y-.16,stair.z,.14,.31,stair.width,iron])

// Final riser below the wood-plank landing: the frame at 46s has peeled,
// chalky blue-grey primer over oxidised brown steel. This flush decal
// stays on the vertical face, clear of the walking surface and rail.
const lastRiserX=stair.foot-(stair.count-1)*stairRun
const chipH=Math.max(.05,stairRise-.044)
const chipBottom=y-stairRise+.012,chipTop=chipBottom+chipH
const chippedStrip=new T.BufferGeometry()
chippedStrip.setAttribute('position',new T.Float32BufferAttribute([
  lastRiserX+.002,chipBottom,a+.035,lastRiserX+.002,chipBottom,b-.035,
  lastRiserX+.002,chipTop,b-.035,lastRiserX+.002,chipTop,a+.035
],3))
chippedStrip.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
chippedStrip.setIndex([0,2,1,0,3,2]);chippedStrip.computeVertexNormals()
const W=512,H=128,chip=new Uint8Array(W*H*4)
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const u=i/W,v=j/H
  const broken=.51*noise(u*14,v*5,64,71)+.32*noise(u*40,v*13,64,73)+.17*rnd(i,j,75)
  const wear=clamp((broken-.48)*9)
  const drip=8*(noise(u*50,v*2,64,79)-.5)
  const bare=[119,98,83],paint=[184,197,199]
  chip.set([pal(T.MathUtils.lerp(bare[0],paint[0],wear)+drip),
    pal(T.MathUtils.lerp(bare[1],paint[1],wear)+drip),
    pal(T.MathUtils.lerp(bare[2],paint[2],wear)+drip),255],(j*W+i)*4)
}
const chipMap=texture(chip,W,H,true,false)
// Rivet/fastener heads at the actual high riser, flush with the panel.
for(let i=1;i<=5;i++){
  const z=a+(b-a)*i/6
  k.metal.push([lastRiserX+.006,chipTop-.02,z,.011,.017,.017,'#858984'])
}

function wireTexture(diamond:boolean){
  const N=64,pixels=new Uint8Array(N*N*4)
  const dist=(v:number)=>{const x=((v%N)+N)%N;return Math.min(x,N-x)}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const d=diamond?Math.min(dist(i+j),dist(i-j))/Math.SQRT2:Math.min(dist(i),dist(j))
    const alpha=pal(clamp(2.15-d)*255)
    pixels.set([255,255,255,alpha],(j*N+i)*4)
  }
  return texture(pixels,N,N)
}
const diamond=wireTexture(true),square=wireTexture(false)
const flightScreens=mergeGeometries(slopedPanels)!,upperScreens=mergeGeometries(upperPanels)!
export const boxStairGeometryStats={steps:stair.count,slopedPanels:slopedPanels.length,
  balconyPanels:upperPanels.length,solidGuards:k.solids.length}
export function BoxPlazaStairDetail(){
  return <group name="Actual 22 steel steps and fitted yellow/black safety lattice">
    <SiteKit kit={k}/>
    <mesh name="Closed 22 tread checked steel flight" geometry={boxStairFlight} castShadow receiveShadow>
      <meshStandardMaterial attach="material-0" color="#71675c" roughness={.83} metalness={.27}/>
      <meshStandardMaterial attach="material-1" map={plateMap} bumpMap={grip} bumpScale={.0022}
        roughnessMap={roughMap} roughness={.98} metalness={.35} vertexColors/>
    </mesh>
    <mesh name="Weathered high riser primer strip" geometry={chippedStrip} receiveShadow>
      <meshStandardMaterial map={chipMap} roughness={.79} metalness={.27} side={T.DoubleSide}/>
    </mesh>
    <mesh name="Yellow diamond stair screens" geometry={flightScreens} receiveShadow>
      <meshStandardMaterial map={diamond} color="#d4ad14" side={T.DoubleSide} alphaTest={.19}
        alphaToCoverage roughness={.67} metalness={.18}/>
    </mesh>
    <mesh name="Dark square balcony and lightwell lattice" geometry={upperScreens} receiveShadow>
      <meshStandardMaterial map={square} color="#383a33" side={T.DoubleSide} alphaTest={.19}
        alphaToCoverage roughness={.63} metalness={.42}/>
    </mesh>
  </group>
}

