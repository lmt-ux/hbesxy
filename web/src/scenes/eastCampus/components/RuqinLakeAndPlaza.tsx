import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useLayoutEffect, useMemo } from 'react'
import { registerSolids, type Solid } from '../../../service/walkCollision'
import { gateSteps, lakeStepTreads } from '../../../config/lakePlan'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { shore, shoreGrade, stepHeight, landingY, arcadeY, terraceLift } from '../../../config/axisLevels'
import { Lakeside } from './Lakeside'
import { LakeMasonry } from './LakeMasonry'
import { BrickArcade } from './BrickArcade'
import { courtyardBenchPosts } from '../waterfrontPlan'
import { TreeStand, Plant } from '../../../engine/components/TreeStand'

export const waterfrontKit = new Kit()
const k = waterfrontKit
const slopePlants: Plant[] = []
const { crest } = shore

for (const { start, end, step } of lakeStepTreads) {
  const run = end - start
  const x = (start + end) / 2
  const y = stepHeight(step)
  const isLanding = run > 0.6
  k.pave([x, 0, run + 0.022, 20], isLanding ? '#d2d2cb' : '#c9cac4', y, 0.52)
  k.slab([start + 0.03, 0, 0.042, 20], '#d9d8d0', y + 0.006, 0.03)
  // Granite slabs meet in staggered joints; single batched strips, not one mesh per tread.
  for (let z = -9.8 + (step % 3)*0.59; z < 9.9; z += 1.82) {
    k.slab([x, z, run - 0.045, 0.012], '#a6a69e', y + 0.003, 0.009)
  }
  // Built-in teak seat slats tucked cleanly against the wide rest landings & low step edge.
  for (const [stepTarget, z, len] of [
    [2, 3.6, 3.2],
    [2, 7.6, 2.5],
    [6, -2.0, 2.4],
    [12, 2.2, 2.6],
    [12, -5.0, 2.9],
    [18, -2.8, 2.5],
    [22, -5.6, 4.4],
    [22, 5.2, 4.2],
  ]) {
    if (stepTarget !== step) continue
    k.slab([start + 0.24, z, 0.34, len], '#5d5950', y + 0.082, 0.1)
    k.solid([start + 0.24, z, 0.34, len], y - 0.02, 0.32)
  }
}

// Two smooth sloped granite-curbed shrub planters integrated with the flights (replaces blocky green grids).
function addSlopedPlanter(
  fromStep: number,
  toStep: number,
  z: number,
  widthZ: number,
  rows: number,
  seed: number,
) {
  const startTread = lakeStepTreads[fromStep - 1]
  const endTread = lakeStepTreads[toStep - 1]
  const x0 = startTread.start
  const x1 = endTread.end
  const y0 = stepHeight(fromStep) + 0.08
  const y1 = stepHeight(toStep) + 0.14
  const spanX = x1 - x0
  const riseY = y1 - y0
  const pitch = -Math.atan2(riseY, spanX)
  const hyp = Math.hypot(spanX, riseY)
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  // Clean pale-grey granite planter box wall & dark mulch bed pitched cleanly with the stairs.
  k.boxes.push([cx, cy + 0.05, z, widthZ, 0.34, hyp, '#b9bab2', Math.PI / 2, pitch])
  k.boxes.push([cx, cy + 0.21, z, widthZ - 0.24, 0.06, hyp - 0.24, '#3d3930', Math.PI / 2, pitch])
  const countX = Math.max(4, Math.round(spanX * 3.1))
  // A continuous clipped interior carries the silhouette between the individual shoots.
  k.boxes.push([cx, cy + 0.39, z, widthZ - 0.54, 0.28, hyp - 0.52, '#405337', Math.PI / 2, pitch])
  const countZ = rows + 1
  const hedgeTones = ['#405638', '#4b5d3e', '#526445', '#3c5036', '#4e603f']
  for (let ix = 0; ix < countX; ix++) {
    const tx = (ix + 0.5) / countX
    const px = x0 + 0.18 + tx * (spanX - 0.36)
    const py = y0 + tx * riseY + 0.24
    for (let iz = 0; iz < countZ; iz++) {
      const tz = (iz + 0.5) / countZ - 0.5
      const jx = Math.sin(ix * 3.1 + iz * 5.7 + seed) * 0.11
      const jz = Math.cos(ix * 4.3 - iz * 2.9 + seed) * 0.11
      const rx = 0.37 + 0.08 * Math.abs(Math.sin(ix * 7 + iz + seed))
      const ry = 0.22 + 0.09 * Math.abs(Math.cos(ix * 5 + iz * 3 + seed))
      const rz = 0.39 + 0.08 * Math.abs(Math.sin(ix * 2 + iz * 6 + seed))
      k.foliage.push([
        px + jx,
        py + ry * 0.52 + 0.055 * Math.sin(ix*1.16 + iz*0.83 + seed),
        z + tz * (widthZ - 0.42) + jz,
        rx,
        ry,
        rz,
        hedgeTones[(ix * 3 + iz) % hedgeTones.length],
        ix + iz * 0.7,
      ])
    }
  }
}

addSlopedPlanter(3, 9, -4.45, 2.35, 3, 1.4)
addSlopedPlanter(8, 18, 5.4, 3.65, 5, 4.9)

// 4 stepped pale-granite cheek tiers aligned with the 4 flights/landings along both edges.
for (const side of [-1, 1]) {
  for (const [s0, s1] of [
    [1, 6],
    [7, 12],
    [13, 18],
    [19, 24],
  ]) {
    const a = lakeStepTreads[s0 - 1].start
    const b = lakeStepTreads[s1 - 1].end
    const top = stepHeight(s1) + 0.22
    k.slab([(a + b) / 2, side * 10.18, b - a + 0.06, 0.36], '#d9d8d0', top, top - stepHeight(s0) + 0.36)
    k.slab([(a + b) / 2, side * 10.18, b - a + 0.08, 0.42], '#ebebe4', top + 0.03, 0.05)
  }
}

// 2-tier L-shaped dark-grey granite retaining bench terrace on the North lawn (如琴湖-13栋草坡).
function addBenchWall(x: number, z: number, w: number, d: number, topY: number) {
  k.slab([x, z, w, d], '#595e62', topY - 0.08, 1.65)
  k.slab([x, z, w + 0.07, d + 0.07], '#a5aaac', topY, 0.09)
}
// Lower L-tier proud above the lower turf + 90-degree return uphill toward the stairs.
const wallStart = gateSteps.center + gateSteps.half + 0.55
addBenchWall(333.2, (wallStart - 12.8) / 2, 0.56, -12.8 - wallStart, landingY + (arcadeY - landingY) * 0.18)
addBenchWall(336.0, -12.9, 6.1, 0.56, landingY + (arcadeY - landingY) * 0.18)
// Upper tier stepped further uphill supporting the upper grassy brow.
addBenchWall(336.3, (wallStart - 16.1) / 2, 0.56, -16.1 - wallStart, landingY + (arcadeY - landingY) * 0.38)

// Tapered dark-bronze post lamps with flared lantern heads at stair foot & lakeside plaza.
for (const [lx, lz] of [
  [329.0, -4.6],
  [329.0, 6.5],
  [334.4, 11.6],
]) {
  const gy = Math.max(landingY, shoreGrade(lx, lz))
  k.boxes.push(
    [lx, gy + 1.68, lz, 0.11, 3.36, 0.11, '#2c3032'],
    [lx, gy + 3.52, lz, 0.28, 0.34, 0.28, '#f5e7c4'],
    [lx, gy + 3.72, lz, 0.42, 0.065, 0.42, '#2a2e30'],
  )
}

// Black cast-iron slatted benches (staggered clear of the boulders).
function addParkBench(x: number, z: number, y: number, yaw = 0) {
  k.solid([x, z, 0.56, 1.82, yaw], y, 1)
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const put = (u: number, dy: number, v: number, w: number, h: number, d: number, col: string) =>
    k.boxes.push([x + u * c + v * s, y + dy, z + v * c - u * s, w, h, d, col, yaw])
  put(0, 0.42, 0, 0.54, 0.06, 1.82, '#2f3437')
  put(-0.24, 0.72, 0, 0.06, 0.52, 1.82, '#262b2e')
  for (const end of [-0.84, 0.84]) put(0, 0.36, end, 0.56, 0.68, 0.06, '#23272a')
}
addParkBench(332.4, -10.8, shoreGrade(332.4, -10.8) + 0.02, Math.PI)
addParkBench(331.4, 11.6, shoreGrade(331.4, 11.6) + 0.02, Math.PI * 0.76)
// Both back corners must clear the 45-degree brick returns. Include half
// the bench length, back depth, half the brick thickness and a small air gap.
const benchOffset = 1.82 / 2 + 0.27 + (0.72 / 2 + 0.12) * Math.SQRT2
for (const [x, z] of courtyardBenchPosts) {
  const side = Math.sign(z)
  addParkBench(x, z - side * benchOffset, arcadeY - 0.02, side * Math.PI / 2)
}

// Natural high-canopy trees on the North lawn (keeps the 2-tier L-bench & 拾光连廊 visible underneath) + summer garden.
slopePlants.push([334.6, shoreGrade(334.6, -11.8), -11.8, 6.2, 4.1, -11.8])
slopePlants.push([334.8, shoreGrade(334.8, -23.5), -23.5, 6.8, 4.4, -23.5])
k.tree(340.5, -17.5, 1.55)
k.tree(339.8, 15.6, 1.95)
slopePlants.push([330, shoreGrade(330, 12), 12, 5.6, 4.7, 2.1])

// Continuous unified raised east plaza (拾光连廊 -> 体育馆前广场 -> 田径场西侧入口)
// completely level at arcadeY (+2.10m), matching real campus photos (reference image / 010106078).
k.pave([470, 0, 6, 10], '#d0d1cb', arcadeY, 0.24)
k.pave([(crest + 467) / 2, 0, 467 - crest, 39], '#d8d4c9', arcadeY, 0.32)
k.slab([447, 0, 24, 7], '#aaa99f', arcadeY + 0.008, 0.02)
k.slab([447, 0, 23.52, 6.52], '#d1d1c9', arcadeY + 0.015, 0.02)
// Inner courtyard green lawn & mature center specimen tree inside 拾光连廊.
k.turf.push([373, arcadeY + 0.0035, 0, 38, 0.065, 16.5, '#60803d'])
k.slab([373, 0, 38.28, 16.78], '#c9c7bd', arcadeY + 0.025, 0.04)
k.tree(384, 0, 2.35)

for (const side of [-1, 1]) {
  for (let j = 0; j < (side < 0 ? 5 : 10); j++)
    k.slab([352 + j * 10, side * 17.55, 0.16, 2.7], '#9fa29c', arcadeY + 0.012, 0.03)
  for (let j = 0; j < 9; j++) {
    const x = 346 + j * 14
    if (side < 0 || j === 0) continue // north bank follows the arcade stairs and lane
    if (x >= 456) continue // keep east plaza approach clear before stadium road
    const h = shoreGrade(x, side * 21)
    k.turf.push([x, h + 0.09, side * 21, 3.2, 0.18, 2.4, '#648542'])
    k.tree(x, side * 21, 2.15)
  }
}

function makeBoulder(rx: number, ry: number, rz: number, seed: number) {
  const g = new THREE.IcosahedronGeometry(1, 3)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i),
      vy = pos.getY(i),
      vz = pos.getZ(i)
    const n =
      1 +
      0.16 * Math.sin(vx * 3.7 + seed) +
      0.13 * Math.cos(vy * 4.3 + seed * 1.9) +
      0.12 * Math.sin(vz * 5.1 - seed)
    const flatBottom = vy < -0.35 ? -0.35 + (vy + 0.35) * 0.18 : vy
    pos.setXYZ(i, vx * rx * n, flatBottom * ry * n, vz * rz * n)
  }
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  const stone = mergeVertices(g)
  stone.computeVertexNormals()
  g.dispose()
  return stone
}

// Original five Enshi fieldstones. Derive physical bounds from the same
// organic mesh used for rendering, not a guessed circle or full lawn.
const boulderSpecs=[
  {x:330.8,z:-13.2,lift:.24,rx:1.24,ry:.78,rz:1.02,seed:1.3,col:'#7c5f43'},
  {x:329.8,z:-12.5,lift:.12,rx:.78,ry:.44,rz:.64,seed:4.1,col:'#896b4d'},
  {x:332.2,z:15.0,lift:.40,rx:.64,ry:1.14,rz:.60,seed:2.7,col:'#7e6346'},
  {x:329.1,z:14.0,lift:.36,rx:.84,ry:.52,rz:.68,seed:6.2,col:'#735a40'},
  {x:299.3,z:-5.2,lift:.40,rx:.74,ry:.48,rz:.66,seed:3.8,col:'#6d5c4c'},
]
function makeStone(s:(typeof boulderSpecs)[number]){
  const geo=makeBoulder(s.rx,s.ry,s.rz,s.seed),y=shoreGrade(s.x,s.z)+s.lift
  return {pos:[s.x,y,s.z] as const,geo,col:s.col}
}
export const ruqinBoulderSolids:Solid[]=boulderSpecs.map(s=>{
  const {geo,pos}=makeStone(s);geo.computeBoundingBox()
  const box=geo.boundingBox!,cen=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3())
  geo.dispose()
  return{area:[pos[0]+cen.x,pos[2]+cen.z,size.x,size.z],base:pos[1]+box.min.y,height:size.y}
})
function Boulders(){
 const items=useMemo(()=>boulderSpecs.map(makeStone),[])
 useLayoutEffect(()=>registerSolids(ruqinBoulderSolids),[])
 return <>{items.map((b,i)=><mesh key={i} geometry={b.geo} position={b.pos} receiveShadow castShadow>
   <meshStandardMaterial color={b.col} roughness={.96}/>
 </mesh>)}</>
}

export function RuqinLakeAndPlaza({ selectArcade }: { selectArcade: () => void }) {
  return (
    <group>
      <Lakeside />
      <LakeMasonry />
      <Boulders />
      <TreeStand plants={slopePlants} />
      <group
        onClick={(e) => {
          e.stopPropagation()
          selectArcade()
        }}
      >
        <group position={[0, terraceLift, 0]}>
          <BrickArcade />
        </group>
        <SiteKit kit={k} />
      </group>
    </group>
  )
}
