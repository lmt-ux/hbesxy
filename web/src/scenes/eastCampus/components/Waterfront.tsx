import { useLayoutEffect } from 'react'
import { registerSolids, type Solid } from '../../../service/walkCollision'
import { islet } from '../../../config/lakePlan'
import { boardwalkRailSolids } from '../waterfrontPlan'
import { LakeIsletGarden, isletSoilY, isletRockLight } from './LakeIsletGarden'
import { LakeSpecimens } from './LakeSpecimens'
import { FlowerBeds, type Posy } from '../../../engine/schoolKit/FlowerBeds'
import { northLanding, westTrail } from '../../../config/lakePlan'
import { SummerGroundCover, type GroundPatch } from '../../../engine/schoolKit/GroundCover'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { decks, deckHalfAt, deckX, lake, onDeck, section, boardwalkRailPoint } from '../../../config/lakePlan'
import { shore, shoreGrade, eastBankRise, bridgeWalkHeight } from '../../../config/axisLevels'
import type { Point } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { Plantings, type Placement } from '../../../engine/schoolKit/Plantings'

const level = shore.level
const rails: T.BufferGeometry[] = [],
  piers: T.BufferGeometry[] = [],
  decksGeo: T.BufferGeometry[] = []
function sweep(rows: T.Vector3[][], loop = false) {
  const p: number[] = [],
    uv: number[] = [],
    ix: number[] = []
  let length = 0
  const n = rows[0].length
  for (let i = 0; i < rows.length + Number(loop); i++) {
    const row = rows[i % rows.length]
    if (i) length += row[0].distanceTo(rows[i - 1][0])
    let u = 0
    for (let j = 0; j < n; j++) {
      if (j) u += row[j].distanceTo(row[j - 1])
      p.push(...row[j].toArray())
      uv.push(u, length)
      const k = i * n + j
      if (i && j) ix.push(k - n - 1, k - 1, k, k - n - 1, k, k - n)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}
const naturalReach=(z:number)=>T.MathUtils.smoothstep(z,-48,-44)*(1-T.MathUtils.smoothstep(z,-11,-8))
const beadWidth=(z:number)=>.52+.15*Math.sin(z*1.13)+.075*Math.sin(z*3.02)
function beadHeight(x:number,z:number,off:number,width:number){
  const ground=shoreGrade(x,z),water=shore.water
  const m=T.MathUtils.smoothstep(off/Math.max(.18,width),0,1)
  return T.MathUtils.lerp(water+.01,Math.max(water+.019,ground+.016),m)
    + .012*Math.sin(z*4.95+off*8)*Math.sin(Math.PI*m)
}

function bank(ring: Point[], inner: boolean) {
  const wet: T.Vector3[][] = [],
    stone: T.Vector3[][] = [],
    pebble: T.Vector3[][] = []
  ring.forEach(([x, z], i) => {
    const a = ring[(i + ring.length - 1) % ring.length],
      b = ring[(i + 1) % ring.length]
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const k = (inner ? -1 : 1) / Math.hypot(dx, dz)
    // Bury the curved shoreline under the two arms of the north granite landing.
    const underApron = z < northLanding.edge + 0.2 ||
      (z < northLanding.end + 0.2 && x > northLanding.inner - 0.4)
    const reach=inner?0:naturalReach(z)
    const at=(u:number,y:number)=>{
      const px=x+u*dz*k,pz=z-u*dx*k
      const grade=beadHeight(px,pz,u,beadWidth(z))
      const shelf=u<-.004 ? shore.water+y : grade
      return new T.Vector3(px,T.MathUtils.lerp(shore.water+y,shelf,reach)-(underApron?.18:0),pz)
    }
    const w = inner
      ? 0.28 + 0.07 * Math.sin(z * 1.7 + x * 0.9)
      : 0.5 + 0.16 * Math.sin(z * 0.63 + 1.1) + 0.08 * Math.sin(z * 1.57 + 0.4)
    const raised = !inner && i <= ring.length/2 ? eastBankRise(z) : 0
    wet.push([at(-0.04, -0.11), at(-0.04, 0.022), at(-0.005, 0.05)])
    pebble.push([at(-0.005, 0.05), at(0.07, 0.072), at(0.16, 0.08+raised*0.3), at(w * 0.56, 0.09+raised*0.72)])
    stone.push([at(w * 0.56, 0.09+raised*0.72), at(w * 0.82, 0.112+raised*0.83), at(w, 0.114+raised*0.86), at(w + 0.05, 0.028+raised*0.80), at(w + 0.085, -0.085+raised*0.70)])
  })
  return { wet: sweep(wet, true), stone: sweep(stone, true), pebble: sweep(pebble, true) }
}
const shorelines = [bank(lake, false)]
const cap = mergeGeometries(shorelines.map((b) => b.stone))
const wet = mergeGeometries(shorelines.map((b) => b.wet))
const pebble = mergeGeometries(shorelines.map((b) => b.pebble))
// Discontinuous fluvial gravel following each bank normal; no continuous
// bright masonry face below the east specimen. One instanced draw per bank.
const lowBeach=([1,2] as const).map(side=>{
  const points:[number,number,number,number,number,number][]=[]
  const hash=(n:number)=>{const u=Math.sin(n*127.143+side*94.6)*43758.54;return u-Math.floor(u)}
  const sign=side===1?-1:1
  for(let i=0;i<510;i++){
    const z=-47.7+i*.078+(hash(i+79)-.5)*.063
    const f=naturalReach(z)
    const slope=(section(z+.04,side)-section(z-.04,side))/.08, den=Math.hypot(1,slope)
    for(let j=0;j<4;j++){
      const id=i*4+j
      if(hash(id+33)>.57*f || (side===1&&z>=-37.75&&z<=-22.15)) continue
      const w=beadWidth(z), off=(-.11+(j+.15+hash(id+4)*.71)*.24)*w
      const x=section(z,side)+sign*off/den,zz=z-sign*off*slope/den
      if(onDeck(x,zz))continue
      const rad=.033+.041*hash(id+16)**1.2
      points.push([x,beadHeight(x,zz,off,w)+.002-.018*hash(id+5),zz,rad,hash(id+28),id])
    }
  }
  const g=new T.IcosahedronGeometry(1,0),mat=new T.MeshStandardMaterial({roughness:.93})
  const mesh=new T.InstancedMesh(g,mat,points.length),o=new T.Object3D(),col=new T.Color()
  const palette=['#968a75','#afa793','#807768','#aaa38d','#bfbaa5','#8f8e79']
  points.forEach(([x,y,z,r,v,id],i)=>{
    o.position.set(x,y,z);o.rotation.set(.31*v,hash(id+75)*6.28,hash(id+63)*.25)
    o.scale.set(r*(1+.53*v),r*(.41+.22*v),r*(.76+.28*hash(id+7)));o.updateMatrix()
    mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,col.set(palette[Math.floor(hash(id+6)*palette.length)]))
  })
  mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.userData.skipMirror=true;return mesh
})

// A broken wet-stone margin following the same surveyed outline as the island.
const westShorePebbles = (() => {
  const pieces: T.BufferGeometry[] = []
  const palette = ['#9a8b75', '#8b8b79', '#b1a794', '#776f5d', '#b3aea1']
  for (let i=0;i<167;i++) {
    if (Math.sin(i*0.43)+Math.cos(i*1.19)>1.25) continue
    const z=-51.8+i*0.087+0.038*Math.sin(i*8.3)
    const edge=section(z,1)
    const x=edge-0.07-0.12*Math.abs(Math.sin(i*2.7))
    if (x < westTrail(z)+1.07 || (z>-37.5 && x<301)) continue
    const g = new T.DodecahedronGeometry(1)
    const size=0.055+0.075*Math.abs(Math.cos(i*3.71))
    g.scale(size*(1.0+0.5*Math.abs(Math.sin(i*2.36))), size*0.49, size*0.81)
    g.rotateY(i*2.39996);g.translate(x,shore.water+0.065+Math.sin(i*3.12)*0.022,z)
    const c=new T.Color(palette[i%palette.length]),rgb=new Float32Array(g.attributes.position.count*3)
    for(let j=0;j<rgb.length;j+=3){rgb[j]=c.r;rgb[j+1]=c.g;rgb[j+2]=c.b}
    g.setAttribute('color',new T.BufferAttribute(rgb,3));pieces.push(g)
  }
  const merged = pieces.length ? mergeGeometries(pieces) : null
  pieces.forEach(p=>p.dispose());return merged
})()
const deckTreads:T.BufferGeometry[]=[]
for(const d of decks){
  const n=160, leftRows:T.Vector3[][]=[], rightRows:T.Vector3[][]=[], bottoms:T.Vector3[][]=[], centers:T.Vector3[][]=[]
  const railsBySide=[[],[]] as T.Vector3[][]
  const dist=[0,0],last=[null,null] as (T.Vector3|null)[]
  for(let i=0;i<=n;i++){
    const z=d.from+((d.to-d.from)*i)/n,x=deckX(d,z),y=level+.26
    const h=deckHalfAt(d,z)
    // Fixed perpendicular width, not a pinch in the diagonal bends. The side
    // stone nosing is pale granite and the dark aggregate tread is a distinct surface.
    leftRows.push([[-h,-.28],[-h,-.018],[-h+.03,0],[-h*.77,0]].map(([a,b])=>new T.Vector3(x+a,y+b,z)))
    rightRows.push([[h*.77,0],[h-.03,0],[h,-.018],[h,-.28]].map(([a,b])=>new T.Vector3(x+a,y+b,z)))
    bottoms.push([new T.Vector3(x-h,y-.28,z), new T.Vector3(x+h,y-.28,z)])
    centers.push([new T.Vector3(x-h*.77,y,z),new T.Vector3(x+h*.77,y,z)])
    if(i>=5&&i<=n-5)for(const s of [0,1]){
      const [px,pz]=boardwalkRailPoint(d,i,s===0?-1:1), pos=new T.Vector3(px,y+.305,pz)
      railsBySide[s].push(pos)
      if(last[s])dist[s]+=pos.distanceTo(last[s]!)
      last[s]=pos.clone()
      if(i===5||i===n-5||dist[s]>.87){
        const leg=new T.CylinderGeometry(.042,.048,.278,12).translate(px,y+.139,z)
        piers.push(leg)
        piers.push(new T.CylinderGeometry(.067,.067,.043,10).rotateZ(Math.PI/2).translate(px,y+.277,z))
        dist[s]=0
      }
    }
  }
  decksGeo.push(sweep(leftRows),sweep(rightRows),sweep(bottoms)); deckTreads.push(sweep(centers))
  for(const pts of railsBySide)rails.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts),180,.054,12,false))
}
const treads=mergeGeometries(deckTreads)
const walks=mergeGeometries(decksGeo),
 handrail=mergeGeometries(rails),
 posts=mergeGeometries(piers)
const rocks: Placement[] = [],
  shrubs: Placement[] = [],
  shrubs3: Placement[] = [],
  shrubs4: Placement[] = [],
  ferns: Placement[] = [],
  blooms: Placement[] = [],
  blooms2: Placement[] = [],
  clumps: Placement[] = []
const addRock = (side: 1 | 2, z: number, off: number, w: number, sink = -0.2) => {
  const x = section(z, side) + (side === 1 ? -1 : 1) * off
  // Leave the west viewing platform and its approach completely clear.
  if (side === 1 && z >= -37.75 && z <= -22.25 && x >= westTrail(z) + 0.15 && x <= 301.4) return
  if (!onDeck(x, z) && !onDeck(x + 0.7, z) && !onDeck(x - 0.7, z)) rocks.push([x, shoreGrade(x,z) + Math.min(-0.045,sink), z, w, z * 1.3 + side])
}
for (const side of [1, 2] as const) {
  for (const z of [-66, -58, -48, -40, -31, -23, -17, -9, 2, 10, 19, 27, 34]) {
    const x = section(z, side) + (side === 1 ? -1 : 1) * 1.05
    if ((x > 299.6 || side === 2) && !(z >= -49 && z <= -9 && (side === 2 || z > -38))) {
      if (!onDeck(x, z) && !onDeck(x + 0.6, z) && !onDeck(x - 0.6, z) && (side === 1 || Math.abs(z) > 9))
        shrubs.push([x, shoreGrade(x,z) - 0.018, z, 1.15 + 0.35 * Math.abs(Math.sin(z)), z * 1.7])
    }
  }
  for (let i = 0; i < 40; i++) {
    const z = -69 + i * 2.64 + 0.7 * Math.sin(i * 2.1 + side)
    const cluster = 0.5 + 0.5 * Math.sin(z * 0.71 + side * 2.3)
    if (side === 1 && z > -52 && z < -37 && cluster < 0.83) continue
    if (z >= -47 && z <= -10 && cluster < 0.90) continue
    if (cluster < 0.32) continue
    const off = 0.3 + 0.24 * Math.sin(z * 1.3 + i)
    addRock(side, z, off, 0.55 + 0.55 * cluster, -0.24 + 0.07 * cluster)
    if (cluster > 0.62) {
      addRock(side, z + 0.42, off + 0.32, 0.8 + 0.4 * cluster, 0.02)
      addRock(side, z - 0.35, off + 0.08, 0.45 + 0.25 * cluster, -0.16)
    }
  }
}
// rock_shore.glb normalized dimensions: x:z=.52693, y:z=.44828.
// Plantings uses width in metres and divides horizontal sizes by 1.2.
export const lakeShoreRockSolids:Solid[]=rocks.flatMap(([x,y,z,w,yaw])=>{
  const height=.44828*w*(.88+.12*Math.cos(yaw))
  // Tiny/submerged fluvial pebbles remain ground detail, not invisible hurdles.
  // A stone under the arched bridge is not an obstacle on its deck:
  // compare to the actual central tread or flank top, not riverbed ground.
  const floor=x>=shore.bridgeStart&&x<=shore.bridgeEnd&&Math.abs(z)<=shore.bridgeHalf
    ?bridgeWalkHeight(x,z):shoreGrade(x,z)
  if(height+y-floor<.22)return []
  return [{area:[x,z,w*.52693/1.2,w/1.2,yaw],base:y,height}]
})
// Single clearly raised fieldstone on the dry island, using its original
// radius and the exact rendered soil datum, not a fake island-sized bound.
const islandRockX=islet.x+.47,islandRockZ=islet.z+2.53,islandRockY=isletSoilY(islandRockX,islandRockZ)
export const isletRockSolid:Solid={area:[islandRockX,islandRockZ,.86,.68],base:islandRockY-.12,height:.35}
const insideBank = (u: number, v: number) =>
  Math.abs(v) > 5.6 &&
  u > westTrail(v) + 1.69 &&
  u < section(v, 1) - 0.59 &&
  u > section(v, 1) - (1.95 + 0.43 * Math.cos(v * 1.78) + 0.23 * Math.sin(v * 3.46)) &&
  !onDeck(u, v)
for (let i = 0; i < 190; i++) {
  const v = -68 + i * 0.54
  const n = Math.sin(i * 2.71)
  // Shallow-water ornamental grass clumps just inside the shoreline
  if (Math.abs(v) > 6 && n > -0.05 && (v < -51 || v > -9 || (v < -42 && i % 6 === 0))) {
    const side: 1 | 2 = i % 3 === 0 ? 2 : 1
    const edge = section(v, side)
    const u = edge + (side === 1 ? 1 : -1) * (0.2 + 0.28 * Math.abs(n))
    if (!(side===2 && v>=-66 && v<=-58) && !onDeck(u, v) && !onDeck(u + (side === 1 ? 0.65 : -0.65), v))
      clumps.push([u, shore.water - 0.07, v, (side === 1 && v >= -52 && v <= -37 ? 0.34 : 1) * (0.5 + 0.42 * Math.abs(Math.sin(i * 1.3))), i * 2.1])
  }
  // West-bank flower drifts, ferns and low shrubs
  if ((v < -52 || v > -9) && insideBank(section(v, 1) - 1.2, v)) {
    const u = section(v, 1) - (0.72 + 0.42 * Math.abs(Math.cos(i * 1.9)))
    if (insideBank(u, v)) {
      const y = shoreGrade(u, v)
      if (i % 2 === 0) blooms.push([u, y, v, 0.26 + 0.13 * Math.abs(Math.sin(i)), i * 1.7])
      else blooms2.push([u, y, v, 0.28 + 0.13 * Math.abs(Math.cos(i)), i * 2.3])
    }
    if (i % 7 === 0) {
      const uf = section(v, 1) - 1.55
      if (insideBank(uf, v)) ferns.push([uf, shoreGrade(uf, v), v, 0.5 + 0.2 * Math.abs(n), i])
    }
    if (i % 11 === 0) {
      const us = section(v, 1) - (1.15 + 0.2 * Math.abs(n))
      if (insideBank(us, v)) {
        const list = i % 2 ? shrubs3 : shrubs4
        list.push([us, shoreGrade(us, v), v, 0.7 + 0.32 * Math.abs(n), i * 0.7])
      }
    }
  }
}
const edgeFlowers: Posy[] = [],
  banks: GroundPatch[] = []
for (const z of [-63, -53, 9, 16, 20, 26, 33]) {
  const x = section(z, 1) - 1.45
  const inside = (u: number, v: number) =>
    Math.abs(v) > 5.6 &&
    u > westTrail(v) + 1.69 &&
    u < section(v, 1) - 0.59 &&
    u > section(v, 1) - (1.95 + 0.43 * Math.cos(v * 1.78) + 0.23 * Math.sin(v * 3.46)) &&
    !onDeck(u, v)
  banks.push({ x, z, w: 4.3, d: 6.6, tufts: 915, flowers: 30, scale: 0.265, inside, seed: 355 + z })
  for (let i = 0; i < 45; i++) {
    const v = z + 0.105 * (i - 22)
    const u = section(v, 1) - 1.14 - 0.32 * Math.sin(i * 2.4) - 0.24 * Math.sin(i * 0.19)
    if (inside(u, v))
      edgeFlowers.push([u, shoreGrade(u, v), v, 0.35 + 0.19 * Math.cos(i * 0.67) ** 2, i * 1.9])
  }
}
// Recumbent stones at the feet of the two trees and on the foreground bank.
// Bake them together; pebbles and stones vary in silhouette, not only scale.
const portraitRocks = (() => {
  const parts:T.BufferGeometry[]=[]
  const tones=['#83796a','#716d61','#938775','#6a655c','#a19680']
  function add(x:number,z:number,y:number,w:number,h:number,d:number,seed:number){
    const g=new T.IcosahedronGeometry(1,2), p=g.attributes.position
    const c=new T.Color(tones[seed%tones.length]), rgb:number[]=[]
    for(let i=0;i<p.count;i++){
      const u=p.getX(i), v=p.getY(i), t=p.getZ(i)
      const grain=Math.sin(3.2*u+seed+.8*t)*Math.cos(2.6*v-.9*t)+.33*Math.sin(5*t+u*1.2)
      const radius=1+.10*grain
      p.setXYZ(i,u*radius+.10*v, v*radius*(v>.55?1-.08*(v-.55):1),t*radius)
      const s=.87+.075*grain+.09*v
      rgb.push(c.r*s,c.g*s,c.b*s)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.scale(w,h,d);g.rotateY(seed*2.39996);g.translate(x,y+h*.19,z)
    parts.push(g)
  }
  for(const [side,z,off,w,h,d,seed] of [
    [1,-16.2,.85,.82,.52,.63,2],[1,-16.95,1.15,.44,.31,.39,4],[1,-18.36,.95,.29,.16,.21,0],
    [2,-22.5,1.69,.82,.45,.53,1],[2,-23.48,1.84,.6,.33,.47,2],[2,-21.41,1.48,.47,.28,.38,3],
    [2,-37.9,1.60,.5,.34,.45,4],[2,-40.3,2.02,.39,.29,.36,3],
  ]) {
    const x=section(z,side as 1|2)+(side===1?-off:off)
    if(!onDeck(x,z)) add(x,z,shoreGrade(x,z),w,h,d,seed)
  }
  const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());return g
})()

export function Waterfront() {
  useLayoutEffect(()=>registerSolids([...boardwalkRailSolids,...lakeShoreRockSolids,isletRockSolid]),[])
  return (
    <>
      <LakeSpecimens islandY={isletSoilY} />
      <LakeIsletGarden />
      {lowBeach.map((mesh,i)=><primitive key={i} object={mesh} />)}
      <mesh geometry={portraitRocks} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.92} onBeforeCompile={isletRockLight} customProgramCacheKey={()=>"ruqin-local-fieldstone-v3"} /></mesh>
      <mesh geometry={pebble} receiveShadow>
        <CampusSurface double id="pebble_ground" color="#b8b09a" repeat={[1.5, 1.15]} />
      </mesh>
      <mesh geometry={cap} receiveShadow>
        <CampusSurface id="pebble_ground" color="#b7ad95" double repeat={[1.38, 1.08]} />
      </mesh>
      <mesh geometry={wet}>
        <meshStandardMaterial color="#454c3c" roughness={0.3} side={T.DoubleSide} />
      </mesh>
      {westShorePebbles && <mesh geometry={westShorePebbles} receiveShadow><meshStandardMaterial vertexColors roughness={0.9} /></mesh>}
      <mesh geometry={walks} castShadow receiveShadow>
        <CampusSurface id="concrete_pavement" color="#b6b9b6" double repeat={[0.58, 0.58]} />
      </mesh>
      <mesh geometry={treads} receiveShadow><CampusSurface id="asphalt_02" color="#4b5861" repeat={[0.46,0.46]} double/></mesh>
      <mesh geometry={handrail} castShadow>
        <meshStandardMaterial color="#794e45" roughness={0.66} />
      </mesh>
      <mesh geometry={posts} castShadow>
        <meshStandardMaterial color="#69483d" metalness={0.08} roughness={0.78} />
      </mesh>
      <FlowerBeds items={edgeFlowers} />
      <SummerGroundCover patches={banks} />
      <Plantings name="rock_shore" items={rocks} />
      <Plantings name="shrub_02" items={shrubs} />
      <Plantings name="shrub_03" items={shrubs3} />
      <Plantings name="shrub_04" items={shrubs4} />
      <Plantings name="fern_02" items={ferns} />
      <Plantings name="flower_gazania" items={blooms} />
      <Plantings name="flower_ursinia" items={blooms2} />
      <Plantings name="grass_medium_02" items={clumps} />
    </>
  )
}
