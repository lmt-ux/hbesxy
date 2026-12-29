import { BufferGeometry, Float32BufferAttribute, DataTexture, RepeatWrapping, LinearFilter,
  LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { aisleY, innerAisle, lightwell } from '../../../config/marketPlan'

// The real arcade is paved with dark honed rectangular stone, not pale plaza
// concrete. A running bond, irregular worn bevels and damp mineral sheen remain
// visible at close camera range; the open atrium reads brighter than the roofed lanes.
type Patch = [x0:number,x1:number,z0:number,z1:number]
const extents:Patch=[209.2,240.8,-147.6,-113.3]
const darkPatches:Patch[]=[
  [innerAisle.west,innerAisle.east,-147.6,lightwell.north],
  [209.2,lightwell.west,lightwell.north,lightwell.south],
  [lightwell.east,240.8,lightwell.north,lightwell.south],
  [innerAisle.west,innerAisle.east,lightwell.south,-119.55],
  [222.2,225.8,-119.55,-113.3],
]
const lightPatches:Patch[]=[[lightwell.west,lightwell.east,lightwell.north,lightwell.south]]
const divisions=(values:number[])=>[...new Set(values)].sort((a,b)=>a-b)
const xs=divisions([extents[0],extents[1],...darkPatches.flatMap(p=>p.slice(0,2)),...lightPatches.flatMap(p=>p.slice(0,2))])
const zs=divisions([extents[2],extents[3],...darkPatches.flatMap(p=>p.slice(2)),...lightPatches.flatMap(p=>p.slice(2))])
const inside=([a,b,c,d]:Patch,x:number,z:number)=>x>=a&&x<=b&&z>=c&&z<=d
const groups:Patch[][]=[[],[],[]]
for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
  const p:Patch=[xs[i],xs[i+1],zs[j],zs[j+1]], x=(p[0]+p[1])/2,z=(p[2]+p[3])/2
  groups[darkPatches.some(p=>inside(p,x,z))?0:lightPatches.some(p=>inside(p,x,z))?1:2].push(p)
}
export const boxPlazaPavingPatches=groups
export const boxPlazaPavingY=aisleY+.004
function geometry(patches:Patch[],y:number,pitch=.5):BufferGeometry{
  const positions:number[]=[],uv:number[]=[],indices:number[]=[]
  for(const [a,b,c,d] of patches){
    const n=positions.length/3
    for(const [x,z] of [[a,c],[a,d],[b,d],[b,c]]){
      positions.push(x,y,z);uv.push((x-209.2)/(pitch*8),(z+147.6)/(.29*8))
    }
    indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
  return g
}

// Texture includes stone micrograin, broad mineral flecks, dark narrow joints,
// rounded bevel highlights and correlated wetness. No artificial painted puddles.
function stoneMaps(light=0){
  const n=512, data=new Uint8Array(n*n*4), rough=new Uint8Array(n*n*4), relief=new Uint8Array(n*n*4)
  let seed=73919
  const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  const stone=Array.from({length:64},()=>[random()*15-7.5,random()])
  const clamp=(v:number)=>Math.max(0,Math.min(255,Math.round(v)))
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const row=y>>6, u=(x+(row%2?32:0))%n, i=u>>6, bx=u%64,by=y%64
    const edge=Math.min(bx,63-bx,by,63-by),[tone,phase]=stone[row*8+i]
    const noise=(random()-.5)*13+6*Math.sin(x*.19+y*.31+phase*17)*Math.sin(y*.13-x*.22)+2*Math.sin(x*.7+y*.9)
    const damp=.5+.5*Math.sin(x*.024+Math.cos(y*.041)*2+phase)
    const base=119+light+tone+noise-9*damp, v=edge===0?56:edge===1?base+14:base
    const o=(y*n+x)*4
    data.set([clamp(v+2),clamp(v+1),clamp(v-2),255],o)
    const r=edge===0?194:clamp(103+45*(1-damp)+noise)
    rough.set([r,r,r,255],o)
    const h=edge===0?45:edge===1?148:clamp(200+noise*.7)
    relief.set([h,h,h,255],o)
  }
  const texture=(data:Uint8Array,colour=false)=>{
    const t=new DataTexture(new Uint8Array(data),n,n);t.wrapS=t.wrapT=RepeatWrapping
    if(colour)t.colorSpace=SRGBColorSpace
    t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true
    return t
  }
  return {map:texture(data,true),roughnessMap:texture(rough),bumpMap:texture(relief)}
}
const maps=stoneMaps(), plazaMaps=stoneMaps(40)
export const boxPlazaPavingGeometries=groups.map((p,i)=>geometry(p,boxPlazaPavingY,i===2?.56:.5))
const ground=boxPlazaPavingGeometries
const trim=.15
const atriumTrims:Patch[]=[
 [lightwell.west-trim,lightwell.west+trim,lightwell.north-trim,lightwell.south+trim],
 [lightwell.east-trim,lightwell.east+trim,lightwell.north-trim,lightwell.south+trim],
 [lightwell.west+trim,lightwell.east-trim,lightwell.north-trim,lightwell.north+trim],
 [lightwell.west+trim,lightwell.east-trim,lightwell.south-trim,lightwell.south+trim],
]
const trimGeo=geometry(atriumTrims,boxPlazaPavingY+.001)
export function BoxPlazaGroundPaving(){
  return <>
    <mesh geometry={ground[0]} receiveShadow>
      <meshPhysicalMaterial {...maps} color="#b7b5b0" roughness={.56} bumpScale={.014} clearcoat={.42} clearcoatRoughness={.24} envMapIntensity={1.18}/>
    </mesh>
    <mesh geometry={ground[1]} receiveShadow>
      <meshPhysicalMaterial {...maps} color="#d5d1c7" roughness={.71} bumpScale={.01} clearcoat={.16} clearcoatRoughness={.4} envMapIntensity={.75}/>
    </mesh>
    <mesh geometry={ground[2]} receiveShadow>
      <meshStandardMaterial map={plazaMaps.map} bumpMap={plazaMaps.bumpMap} color="#e4dfd7" roughness={.81} bumpScale={.008}/>
    </mesh>
    <mesh geometry={trimGeo} receiveShadow>
      <meshStandardMaterial color="#a9a69b" roughness={.68} bumpMap={maps.bumpMap} bumpScale={.003}/>
    </mesh>
  </>
}
