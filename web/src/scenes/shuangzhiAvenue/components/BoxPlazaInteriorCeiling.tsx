import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { PathLighting } from '../../../engine/components/PathLighting'
import { aisleY, columns, frontageHeight, innerAisle, lightwell, stair, storefronts } from '../../../config/marketPlan'
import type {XYZ} from '../../../config/planScale'

export const boxPlazaInteriorKit=new Kit()
const k=boxPlazaInteriorKit
const fixtures=new Kit(),heads:XYZ[]=[]
const steel='#353633',web='#4f4c44',brown='#5f5042', gold='#bca333'

// True two-tier storefront thresholds. The outside 0.28 and inside 0.60 are
// horizontal widths; actual riser tops are 0.38, 0.53 and the western room 0.62.
for(const [edge,dir,a,b] of storefronts){
  const mid=(a+b)/2,len=b-a
  k.pave([edge+dir*innerAisle.innerTread/2,mid,innerAisle.innerTread,len],'#aaa59a',aisleY+.30,.30)
  k.pave([edge+dir*(innerAisle.innerTread+innerAisle.outerTread/2),mid,innerAisle.outerTread,len],'#99958d',aisleY+.15,.15)
  k.metal.push([edge+dir*.035,aisleY+.303,mid,.045,.008,len,'#c3a72f'])
}

// Brown-painted H-section posts, not box-like decorative pylons. Base plates
// sit on the visible shop threshold or court according to the same walk plan.
for(const [x,z] of [...columns,[232.8,-125.1],[235.9,-125.1]]){
  const base=frontageHeight(x,z,aisleY+1.7)??aisleY
  const cap=3.73, h=cap-base, mid=base+h/2
  k.slab([x,z,.30,.37],'#a49e90',base+.12,.12)
  k.steel.push([x,base+.139,z,.22,.038,.28,'#655c4e'])
  k.steel.push([x,mid,z,.075,h,.23,brown])
  for(const s of [-1,1])k.steel.push([x+s*.1,mid,z,.046,h,.29,brown])
  for(const [dx,dz] of [[-.10,-.125],[-.10,.125],[.10,-.125],[.10,.125]])
    k.cylinders.push([x+dx,base+.15,z+dz,.023,.035,.023,'#6e6860'])
  // The realistic columns are registered automatically by SiteKit, with
  // one section-sized explicit solid filling the actual flange gap.
  k.solid([x,z,.246,.29],base,h)
}

type Patch=[number,number,number,number]
const {west,east}=innerAisle
const a=stair.z-stair.width/2,b=stair.z+stair.width/2
// Under the actual upper deck only. No soffit, beam or wire is allowed
// across the open lightwell or the footprint of the traversable stair flight.
export const boxPlazaCeilingPatches:Patch[]=[
  [west,east,-145.5,lightwell.north],
  [stair.foot,lightwell.west,lightwell.north,lightwell.south],
  [209.2,stair.foot,lightwell.north,a],
  [209.2,stair.foot,b,lightwell.south],
  [lightwell.east,240.8,lightwell.north,lightwell.south],
  [west,east,lightwell.south,-119.55],
  [222.2,225.8,-119.55,-113.3],
]
function beamX(x0:number,x1:number,z:number,y:number,h:number){
  const x=(x0+x1)/2,span=x1-x0
  k.steel.push([x,y,z,span,h-.045,.061,steel])
  for(const s of [-1,1])k.steel.push([x,y+s*(h-.024)/2,z,span,.026,.16,web])
}
function beamZ(x:number,z0:number,z1:number,y:number,h:number){
  const z=(z0+z1)/2,span=z1-z0
  k.steel.push([x,y,z,.061,h-.045,span,steel])
  for(const s of [-1,1])k.steel.push([x,y+s*(h-.024)/2,z,.16,.026,span,web])
}
for(const [x0,x1,z0,z1] of boxPlazaCeilingPatches){
  // Tight ribbed backing under wooden deck, followed by exposed joists.
  // Their shallow relief is visible from below; all are below y=3.903 floor.
  const midX=(x0+x1)/2,midZ=(z0+z1)/2,w=x1-x0,d=z1-z0
  k.steel.push([midX,3.883,midZ,w,.029,d,'#2e3030'])
  for(let z=z0+.16;z<z1-.09;z+=.315)
    k.steel.push([midX,3.855,z,w,.038,.075,'#4a4843'])
  for(let z=z0+.68;z<z1-.12;z+=1.18)beamX(x0,x1,z,3.74,.23)
  for(let x=x0+.47;x<x1-.12;x+=1.12)beamZ(x,z0,z1,3.79,.15)
  // Short transverse lateral gauge rods make the real open web pattern.
  for(let z=z0+.78;z<z1-.18;z+=1.18){
    for(let x=x0+.31;x<x1-.45;x+=.69)
      k.metal.push([x,3.712,z,.034,.026,.52,'#73716a',.15])
  }
  const n=Math.max(1,Math.round(d/3.1))
  for(let j=0;j<n;j++){
    const z=z0+(j+.5)*d/n
    k.metal.push([midX,3.61,z,.22,.063,1.24,'#4d4a43'])
    fixtures.lit.push([midX,3.572,z,.15,.023,1.14,'#faf0d4'])
    heads.push([midX,3.45,z])
  }
}
// Yellow-brown edge members at the actual two ends of the central lightwell.
for(const z of [lightwell.north-.11,lightwell.south+.11]){
  k.steel.push([(west+east)/2,3.72,z,east-west,.23,.20,gold])
  k.cylinders.push([(west+east)/2,3.56,z,.044,east-west,.044,'#dedad1',0,0,Math.PI/2])
}
for(const x of [lightwell.west-.10,lightwell.east+.10]){
  k.steel.push([x,3.76,(lightwell.north+lightwell.south)/2,.18,.22,lightwell.south-lightwell.north,gold])
}

// Real drain covers in the driving aisle with grating and fasteners, flush to
// the stone, not elevated trip bars. The circular cover marks the open court.
for(const [x,z] of [[224.1,-143.1],[224.08,-137.9],[224.05,-134.8]]){
  k.metal.push([x,aisleY+.007,z,.75,.013,.43,'#55534e'])
  for(let j=-6;j<=6;j++)k.metal.push([x+j*.051,aisleY+.014,z,.018,.006,.38,'#2d3030'])
}
k.cylinders.push([224.3,aisleY+.002,-129.05,.70,.018,.70,'#69645b'])
k.cylinders.push([224.3,aisleY+.012,-129.05,.625,.009,.625,'#514f49'])
for(const dx of [-.18,-.09,0,.09,.18])k.metal.push([224.3+dx,aisleY+.018,-129.05,.018,.003,.44,'#79746a'])

export function BoxPlazaInteriorCeiling({night=false}:{night?:boolean}){
  return <>
    <SiteKit kit={boxPlazaInteriorKit}/>
    <SiteKit kit={fixtures}/>
    {night&&<PathLighting heads={heads} radius={4.3} strength={1.15}/>}
  </>
}
