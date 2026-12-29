import { southStair, shelterZ } from '../../../config/standPlan'
import { southTread } from '../../../config/sportsPlan'
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DataTexture,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { arcadeY } from '../../../config/axisLevels'
import { floor } from '../../../config/sportsPlan'
import { southCourtFloor, southCourtEnd as southCourtSouth, oldAxisSidewalkY } from '../../../config/southCourtPlan'
import { gymSouthRoadCenter, gymSouthRoadNorth, gymSouthRoadSouth, gymSouthRoadSeam, gymSouthRoadEast, gymSouthRoadY, gymSouthWallZ, eastGravelNorth, eastGravelSouth, eastGravelWest, eastGravelEast, eastGravelY, eastGateApronWest, eastGateApronEast, gateApronY, gateApronNorth, gateApronSouth } from '../../../config/southCampusRoadPlan'
export { eastGravelNorth, eastGravelSouth, eastGravelWest, eastGravelEast, eastGravelY } from '../../../config/southCampusRoadPlan'
import { SouthCourtJunction } from './SouthCourtJunction'
import type { Point } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { ParkedCars } from '../../../engine/components/ParkedCar'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { getRoundedBoxGeometry } from '../../../engine/schoolKit/geometry'
import { strip, surface } from '../../../service/landscapeGeometry'
import { terrainService } from '../../../service/terrainService'

const ground = (x: number, z: number) => terrainService.getHeight(x, z)
const roadY = (x: number, z: number) => ground(x, z) + 0.105

function norm(g: BufferGeometry): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g
  if (!out.getAttribute('normal')) out.computeVertexNormals()
  if (out.getAttribute('uv')) out.deleteAttribute('uv')
  return out
}

function addCurb(points: Point[], width = 0.22, height = 0.15, lift = 0.105, deck?: (x:number,z:number)=>number): BufferGeometry {
  const pos: number[] = [],
    idx: number[] = []
  const half = width / 2,
    cham = 0.03
  const rings: number[][] = []
  const push = (x: number, y: number, z: number) => {
    pos.push(x, y, z)
    return pos.length / 3 - 1
  }
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i]
    const prev = points[Math.max(0, i - 1)]
    const next = points[Math.min(points.length - 1, i + 1)]
    const dx = next[0] - prev[0],
      dz = next[1] - prev[1]
    const len = Math.hypot(dx, dz) || 1
    const nx = -dz / len,
      nz = dx / len
    const y = deck ? deck(x,z) : ground(x,z) + lift
    const y0 = y - .04
    const y1 = y + height - cham
    const y2 = y + height
    rings.push([
      push(x - nx * half, y0, z - nz * half),
      push(x + nx * half, y0, z + nz * half),
      push(x + nx * half, y1, z + nz * half),
      push(x + nx * (half - cham), y2, z + nz * (half - cham)),
      push(x - nx * (half - cham), y2, z - nz * (half - cham)),
      push(x - nx * half, y1, z - nz * half),
    ])
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i],
      b = rings[i + 1]
    for (let j = 0; j < 6; j++) {
      const n = (j + 1) % 6
      idx.push(a[j], b[j], a[n], a[n], b[j], b[n])
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return norm(g)
}

function addQuad(
  target: BufferGeometry[],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  w: number,
  lift = 0.02,
) {
  const dx = x1 - x0,
    dz = z1 - z0,
    len = Math.hypot(dx, dz)
  if (len < 0.02) return
  const nx = (-dz / len) * (w / 2),
    nz = (dx / len) * (w / 2)
  const pts: [number, number][] = [
    [x0 + nx, z0 + nz],
    [x0 - nx, z0 - nz],
    [x1 + nx, z1 + nz],
    [x1 - nx, z1 - nz],
  ]
  const pos: number[] = []
  for (const [x, z] of pts) pos.push(x, roadY(x, z) + lift, z)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex([0, 1, 2, 2, 1, 3])
  g.computeVertexNormals()
  target.push(norm(g))
}

// === 1. Existing verified northward approach; B owns the new turn from z=100. ===
const oldJoin=100
const soft=(q:number)=>{const t=Math.max(0,Math.min(1,q));return t*t*(3-2*t)}
const samples=(lo:number,hi:number,count:number)=>Array.from(new Set([
  ...Array.from({length:count},(_,i)=>lo+(hi-lo)*i/(count-1)),
  ...[57.8,58.6,59.4,97].filter(z=>z>lo&&z<hi),
])).sort((a,b)=>a-b)
const axisPoints=samples(35.4,oldJoin,52),westPoints=samples(25,oldJoin,54)
const endBlend=(z:number)=>soft((z-97)/3)
const oldEastInner=(z:number)=>480.85-.15*endBlend(z)
const oldEastOuter=(z:number)=>482.85-.15*endBlend(z)
const oldWestInner=(z:number)=>473.15+.15*endBlend(z)
const oldWalkY=(x:number,z:number)=>z>=58.6?oldAxisSidewalkY(x,z):roadY(x,z)+.135
export const eastSouthWalk = surface([
  strip(axisPoints.map(z=>[oldEastInner(z),z]),axisPoints.map(z=>[oldEastOuter(z),z])),
],oldWalkY,.4)
export const westSouthWalk = surface([
  strip(westPoints.map(z=>[470.55,z]),westPoints.map(z=>[oldWestInner(z),z])),
],oldWalkY,.4)

// Keep the earlier planted slope, but where the lower courts replace the
// former high pad, close the soil continuously to the new field boundary.
const bedBlend=(z:number)=>soft((z-57.8)/1.6)
const oldBedRight=(z:number)=>484.05-.05*bedBlend(z)
const earthBedY=(x:number,z:number)=>{
 const edge=soft((x-482.85)/Math.max(.01,oldBedRight(z)-482.85))
 return ground(x,z)+.645*(1-bedBlend(z)*edge)+.01*bedBlend(z)
}
const bedPts=samples(35.6,oldJoin,50)
const earthBedMesh=surface([
  strip(bedPts.map(z=>[oldEastOuter(z),z]),bedPts.map(z=>[oldBedRight(z),z])),
],earthBedY,.42)

// === 2. Video A 05–22.5 s: continuous straight lane and gravel apron. ===
const rectangle=(a:number,b:number,n:number,z:number)=>strip([[a,n],[b,n]],[[a,z],[b,z]])
export const eastConcretePlan = [
  rectangle(gymSouthRoadSeam,500,gymSouthRoadNorth,gymSouthRoadSouth),
  rectangle(500,gymSouthRoadEast,gymSouthRoadNorth,gymSouthRoadSouth),
]
export const eastGravelPlan = [
  rectangle(eastGravelWest,500,eastGravelNorth,eastGravelSouth),
  rectangle(500,eastGravelEast,eastGravelNorth,eastGravelSouth),
]
export const concreteEastRoad = mergeGeometries(eastConcretePlan.map(poly=>surface([poly],gymSouthRoadY,.45)))
export const gravelParkingMesh = mergeGeometries(eastGravelPlan.map(poly=>surface([poly],eastGravelY,.40)))
// A short grey apron visible behind the closed gate, then the natural
// wooded hillside. The entire correction is confined to x545.5..553.
const gateXs=Array.from({length:25},(_,i)=>eastGateApronWest+(eastGateApronEast-eastGateApronWest)*i/24)
export const eastGateApronPlan=[strip(
  gateXs.map((x):Point=>[x,gateApronNorth(x)]),
  gateXs.map((x):Point=>[x,gateApronSouth(x)]),
)]
export const eastGateApronMesh=surface(eastGateApronPlan,gateApronY,.26)


// Untiled, pale weathered poured concrete visible in video A. Fine mineral
// grain plus low-contrast mottling, with no invented asphalt or paving grid.
let seed=48711
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const size=256,pixels=new Uint8Array(size*size*4)
for(let i=0;i<size*size;i++){
  const u=(i%size)*Math.PI*2/size,v=Math.floor(i/size)*Math.PI*2/size
  const wash=Math.sin(2*u+.65*Math.sin(3*v))*Math.sin(v*3.0)+.53*Math.sin(7*u+4*v)+.38*Math.cos(11*u-7*v)
  const fade=Math.max(0,Math.sin(3*u-5*v)*Math.cos(2*v+u)-.22)
  const g=Math.round(220+wash*5.1-fade*12+(random()-.5)*9)
  pixels[i*4]=g;pixels[i*4+1]=g-1;pixels[i*4+2]=g-4;pixels[i*4+3]=255
}
const concreteMap=new DataTexture(pixels,size,size,RGBAFormat)
concreteMap.wrapS=concreteMap.wrapT=RepeatWrapping
concreteMap.colorSpace=SRGBColorSpace
concreteMap.repeat.set(.19,.19)
concreteMap.needsUpdate=true

// === 3. Court side: retain the high north approach only where ground actually rises.
// Video A16 shows the southern fence and gravel nearly flush. The old 3.6m
// retaining face has been removed rather than hiding the incorrect terrace.
const southCourtsWall = (()=>{
  const parts:BufferGeometry[]=[]
  // Shorten at the B junction, and let the shared stadium ground determine the top.
  const pos:number[]=[],uv:number[]=[],idx:number[]=[]
  let previous:number|null=null
  for(let i=0;i<=64;i++){
    const z=35.5+(oldJoin-35.5)*i/64,x=484.02
    const base=Math.min(roadY(482.5,z)+.13,ground(485.2,z)+.08)
    const top=Math.max(base+.10,ground(485.2,z)+.13)
    const n=pos.length/3
    for(const [dx,y,v] of [[-.18,base-.10,0],[.18,base-.10,.36],[.18,top,top-base+.36],[-.18,top,top-base+.72]]){
      pos.push(x+dx,y,z);uv.push((z-35.5)*.55,v*.7)
    }
    if(previous!==null){for(let k=0;k<4;k++){const j=(k+1)%4;idx.push(previous+k,n+k,n+j,previous+k,n+j,previous+j)}}
    previous=n
  }
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pos,3)).setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals();parts.push(g)
  // 16s side-on view: low continuous concrete sill under the south fence.
  // Both adjacent finish surfaces meet it; no tall wall or duplicate terrace.
  const sill= new BoxGeometry(eastGravelEast-eastGravelWest,.16,.16).translate(
    (eastGravelEast+eastGravelWest)/2,southCourtFloor-.08,southCourtSouth+.08,
  )
  const a=sill.getAttribute('uv'),p=sill.getAttribute('position'),n=sill.getAttribute('normal')
  for(let i=0;i<a.count;i++){
    const horizontal=Math.abs(n.getY(i))>.5
    a.setXY(i,Math.abs(n.getX(i))>.5?p.getZ(i)*1.2:p.getX(i)*1.2,horizontal?p.getZ(i)*1.2:p.getY(i))
  }
  parts.push(sill)
  return mergeGeometries(parts)
})()

// === 4. Only the pre-existing north leg and the new narrow south verge curb. ===
const southCurbs = mergeGeometries([
  addCurb(axisPoints.map((z):Point=>[oldEastInner(z),z]),.22,.15,.105,(x,z)=>oldWalkY(x,z)-.135),
  addCurb(westPoints.map((z):Point=>[oldWestInner(z),z]),.22,.15,.105,(x,z)=>oldWalkY(x,z)-.135),
  addCurb(Array.from({length:97},(_,i):Point=>[
    gymSouthRoadSeam+(gymSouthRoadEast-gymSouthRoadSeam)*i/96,gymSouthRoadSouth+.10
  ]), .18,.075),
])
const { southYellowPaint, southWhitePaint }=(()=>{
 const y:BufferGeometry[]=[],w:BufferGeometry[]=[]
 for(let z=49;z<oldJoin;z+=2.75) addQuad(y,477,z,477,Math.min(oldJoin,z+1.35),.14,.02)
 for(let z=48;z<oldJoin;z+=4){
  const end=Math.min(oldJoin,z+4)
  addQuad(w,473.5,z,473.5,end,.12,.02)
  addQuad(w,480.5,z,480.5,end,.12,.02)
 }
 return{southYellowPaint:mergeGeometries(y),southWhitePaint:mergeGeometries(w)}
})()

// Existing verified approach: Curved Arched Translucent Canopy Court Benches (雨棚长椅, video 2 00:09–00:26) ===
const { canopyRoofMesh, benchFrameMesh } = (() => {
  const roofs: BufferGeometry[] = []
  const frames: BufferGeometry[] = []
  for (const bz of shelterZ) {
    const bx = 485.35
    const by = ground(bx,bz)+.14
    const roof = new CylinderGeometry(0.95, 0.95, 2.35, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.72)
    roof.rotateX(Math.PI / 2)
    roof.translate(bx + 0.12, by + 1.38, bz)
    roofs.push(norm(roof))
    for (const sz of [-1.12, 1.12]) {
      const archPts = Array.from({ length: 11 }, (_, i) => {
        const a = -Math.PI * 0.42 + (Math.PI * 0.72 * i) / 10
        return new Vector3(bx + 0.12 + Math.sin(a) * 0.95, by + 1.38 + Math.cos(a) * 0.95, bz + sz)
      })
      frames.push(norm(new TubeGeometry(new CatmullRomCurve3(archPts), 14, 0.026, 6, false)))
      frames.push(norm(new CylinderGeometry(0.028, 0.028, 1.48, 8).translate(bx - 0.56, by + 0.74, bz + sz)))
      frames.push(norm(new CylinderGeometry(0.024, 0.024, 0.48, 8).translate(bx + 0.16, by + 0.24, bz + sz)))
    }
    for (const s of [-0.14, 0.0, 0.14]) {
      frames.push(norm(getRoundedBoxGeometry(0.11, 0.04, 2.22, 0.01, 1).clone().translate(bx - 0.1 + s, by + 0.46, bz)))
    }
    for (const h of [0.68, 0.84, 1.0]) {
      frames.push(norm(getRoundedBoxGeometry(0.04, 0.11, 2.22, 0.01, 1).clone().translate(bx - 0.42, by + h, bz)))
    }
  }
  return {
    canopyRoofMesh: mergeGeometries(roofs),
    benchFrameMesh: mergeGeometries(frames),
  }
})()

// === 7. White Swan-Neck Street Lamps Along West Sidewalk (z = 30..126, video 2 00:19–00:22) ===
const southLampsMesh = (() => {
  const parts: BufferGeometry[] = []
  for (const z of [30.0, 52.0, 74.0, 96.0]) {
    const x = 472.65
    const y = roadY(x, z) + 0.135
    const pts = [
      [0, 0],
      [0, 0.3],
      [0, 4.4],
      [0.12, 5.1],
      [0.52, 5.55],
      [1.18, 5.75],
    ].map(([dx, dy]) => new Vector3(x + dx, y + dy, z))
    parts.push(norm(new TubeGeometry(new CatmullRomCurve3(pts), 24, 0.055, 8, false)))
    parts.push(norm(new CylinderGeometry(0.085, 0.11, 0.62, 10).translate(x, y + 0.31, z)))
    parts.push(norm(getRoundedBoxGeometry(0.56, 0.09, 0.28, 0.03, 2).clone().translate(x + 1.35, y + 5.76, z)))
  }
  return mergeGeometries(parts)
})()

// === 8. Kit Props: South Slope Staircase, Stepped Planter Wall, Rubber Ramp, Brick Perimeter Wall & Gate ===
export const southKit = new Kit()
const southTrees: Plant[] = []

// --- 8a. South Grass-Slope Stepped Concrete Staircase (z = 31.4 .. 35.0, video 2 00:05–00:07) ---
// Climbs cleanly above the grass slope from the sidewalk landing (x = 481.6, arcadeY) up to the grandstand
// south promenade & court gate (x = 492.2, floor), with stepped concrete cheek walls & pale stone coping.
{
  const { z: stairZ, width: stairW, start: xStart, end: xEnd, count: steps } = southStair
  const yStart = arcadeY, yEnd = floor
  const run = (xEnd - xStart) / steps
  // Concrete entry landing flush with sidewalk & scooter bay end
  southKit.pave([481.4, stairZ, 2.2, stairW + 1.2], '#b7bab4', yStart + 0.04, 0.24)
  for (let i = 0; i < steps; i++) {
    const sx = xStart + (i + 0.5) * run
    const sh = southTread(i)
    southKit.pave([sx, stairZ, run, stairW], '#c2c4be', sh, 0.48)
    southKit.slab([sx - run * 0.45, stairZ, 0.04, stairW], '#e2e3dc', sh + 0.006, 0.032)
  }
  for (const side of [-1, 1] as const) {
    const wz = stairZ + side * (stairW / 2 + 0.2)
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7
      const cx = xStart + (xEnd - xStart) * t
      const topY = yStart + (yEnd - yStart) * t + 0.72
      const baseY = yStart - 0.15
      southKit.boxes.push([cx, (baseY + topY) / 2, wz, (xEnd - xStart) / 7 + 0.08, topY - baseY, 0.36, '#878b8e'])
      southKit.slab([cx, wz, (xEnd - xStart) / 7 + 0.1, 0.44], '#b8bab5', topY + 0.06, 0.11)
    }
  }
  // Short return concrete wall along z = 35.4 connecting the staircase south cheek wall into the weathered courts wall (video 2 00:07)
  const retTop = floor - 0.02
  southKit.boxes.push([484.0, (yStart + retTop) / 2, 35.45, 0.45, retTop - yStart + 0.2, 0.6, '#aba79e'])
}

// --- 8b. Low Stepped Gray Concrete Planter Curb Wall Along South Courts (x = 482.85, z = 35.6..121.8, video 2 00:08–00:18) ---
for (let seg = 0; seg < 8; seg++) {
  const len = (oldJoin-35.6)/8
  const z0 = 35.6 + seg * len
  const zm = z0 + len/2
  const baseY = roadY(482.85, zm) + 0.08
  const h = 0.52
  southKit.boxes.push([482.85, baseY + h / 2, zm, 0.26, h, len, '#84888b'])
  southKit.slab([482.85, zm, 0.34, len+.02], '#adb0ac', baseY + h + 0.05, 0.09)
}

// --- 8c. Rubber Chevron Speed-Bump Ramp Extension South of Stairs (z = 35.8..46.8, video 2 00:08–00:10) ---
for (let z = 35.8; z <= 46.8; z += 0.92) {
  const cy = roadY(480.94, z) + 0.03
  southKit.boxes.push([480.94, cy, z, 0.34, 0.06, 0.88, '#282b2e'])
  southKit.boxes.push([480.92, cy + 0.032, z, 0.18, 0.012, 0.28, '#e0b932'])
}

// --- 8d. Gutter Storm Drain Grates Along South Stretch (video 2 00:11, 00:15, 00:22, 00:32) ---
for (const [gx, gz] of [
  [480.55, 55.0],
  [480.55, 84.0],
  [473.45, 92.0],
]) {
  const gy = roadY(gx, gz)
  southKit.boxes.push([gx, gy + 0.008, gz, 0.42, 0.025, 0.78, '#3f4346'])
  for (let i = -3; i <= 3; i++)
    southKit.boxes.push([gx, gy + 0.022, gz + i * 0.095, 0.34, 0.014, 0.036, '#64696d'])
}

// --- 8e. Limewashed Plane Trees in the Earth Bed + West Gymnasium Lawn Hedge & Trees (video 2 00:08–00:29) ---
for (let z = 39.5; z < oldJoin-1; z += 7.2) {
  const tx = 483.42
  const ty = earthBedY(tx,z)-.015
  southTrees.push([tx, ty, z, 6.8 + 0.5 * Math.sin(z), 3.6, z])
  southKit.cylinders.push([tx, ty + 1.18, z, 0.25, 0.11, 0.25, '#d9d042'])
}
for (const z of [42.0, 54.0, 66.0, 78.0, 90.0]) {
  const tx = 468.2
  southTrees.push([tx, ground(tx, z), z, 6.6 + 0.6 * Math.cos(z), 3.8, z + 3])
}
// End the old hedge north of the independently reconstructed B junction.
for (let z = 94.0; z < oldJoin-.45; z += 0.85) {
  const hx = 469.6
  southKit.foliage.push([hx, ground(hx, z) + 0.36, z, 0.78, 0.62, 0.88, Math.round(z) % 2 ? '#34532b' : '#416233'])
}
// === 5. South perimeter, video A1. x=484.5 is the material/brick-module seam.
// A2 owns the west side of the wall; both teams use the same wall baseline and pier pitch.
const masonry:BufferGeometry[]=[]
function brickBox(x:number,y:number,z:number,w:number,h:number,d:number){
  const g=new BoxGeometry(w,h,d).translate(x,y,z)
  const uv=g.getAttribute('uv'),p=g.getAttribute('position'),n=g.getAttribute('normal')
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,Math.abs(n.getX(i))>.5?p.getZ(i)*1.2:p.getX(i)*1.2,
      Math.abs(n.getY(i))>.5?p.getZ(i)*1.2:p.getY(i))
  }
  masonry.push(g)
}
const wz=gymSouthWallZ
const wallStart=gymSouthRoadSeam,wallEnd=546.5
// Same longitudinal profile and UV scale as the adjoining A2 brickwork.
// The seam at x=484.5 is an exact shared cross section, not two flat beams.
function wallShell(a:number,b:number,half:number,low:number,high:number){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[]
  const n=Math.ceil((b-a)/.65)
  const profile=[[-half,low],[half,low],[half,high],[-half,high]]
  for(let side=0;side<4;side++){
    const p=profile[side],q=profile[(side+1)%4],base=pos.length/3
    for(let i=0;i<=n;i++){
      const x=a+(b-a)*i/n,y=ground(x,wz)
      for(const [dz,h] of [p,q]){pos.push(x,y+h,wz+dz);uv.push(x,h+dz)}
      if(i){const k=base+(i-1)*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}
    }
  }
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pos,3)).setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals();return g
}
masonry.push(wallShell(wallStart,wallEnd,.13,-.04,1.95))
const southWallCoping=wallShell(wallStart,wallEnd,.19,1.95,2.03)
for(let x=wallStart;x<wallEnd-.001;x+=5){
  const end=Math.min(wallEnd,x+5),cx=(x+end)/2
  const base=Math.min(ground(x,wz),ground(end,wz),ground(cx,wz))-.06
  const top=Math.max(ground(x,wz),ground(end,wz),ground(cx,wz))+1.95
  southKit.solid([cx,wz,end-x,.26],base,top-base)
}
const piers:number[]=[]
for(let x=wallStart;x<=wallEnd-.001;x+=5)piers.push(x)
if(wallEnd-piers[piers.length-1]>.5)piers.push(wallEnd)
for(const x of piers){
  const y=ground(x,wz)
  brickBox(x,y+1.095,wz,.47,2.19,.46)
  southKit.solid([x,wz,.47,.46],y-.04,2.23)
  southKit.boxes.push([x,y+2.24,wz,.59,.10,.57,'#e2e3da'])
  southKit.boxes.push([x,y+2.32,wz,.48,.06,.46,'#e2e3da'])
}
export const southBrickWallMesh=mergeGeometries(masonry)

// Actual narrow wall-foot bed: low broad sword leaves, not repeated spheres.
// Sparse bare vine tendrils climb the face, with irregular patches of ivy.
const bedStart=gymSouthRoadSouth+.18,bedEnd=wz-.17
const pp:number[]=[],cc:number[]=[],ix:number[]=[]
const greens=['#405328','#73834f','#526a36','#617e42','#3e5b2e','#869958'].map(c=>new Color(c))
function vertex(x:number,y:number,z:number,c:Color,s:number){
  pp.push(x,y,z);cc.push(c.r*s,c.g*s,c.b*s)
}
function blade(x:number,y:number,z:number,a:number,length:number,half:number,high:number,c:Color){
  const dx=Math.cos(a),dz=Math.sin(a),n=pp.length/3
  vertex(x,y,z,c,.64)
  vertex(x+dx*length*.40-dz*half,y+high*.76,z+dz*length*.40+dx*half,c,.85)
  vertex(x+dx*length*.40,y+high*.93,z+dz*length*.40,c,1.06)
  vertex(x+dx*length*.40+dz*half,y+high*.76,z+dz*length*.40-dx*half,c,.88)
  vertex(x+dx*length,y+high*.52,z+dz*length,c,.97)
  ix.push(n,n+1,n+2,n,n+2,n+3,n+1,n+4,n+2,n+2,n+4,n+3)
}
for(let x=wallStart+.12;x<wallEnd-.12;x+=.27){
  for(let z=bedStart+.12;z<bedEnd-.10;z+=.28){
    const px=x+(random()-.5)*.13,pz=z+(random()-.5)*.10,py=ground(px,pz)
    const a=random()*Math.PI*2
    for(let j=0;j<8;j++){
      const angle=a+j*2.399+random()*.25
      // Length is constrained to the soil bed so no leaves grow across traffic.
      const extent=.09+.12*random()
      const dz=Math.sin(angle)*extent
      const clip=dz>0?(bedEnd-pz-.01)/Math.max(dz,.001):(pz-bedStart-.01)/Math.max(-dz,.001)
      blade(px,py+.015,pz,angle,extent*Math.min(1,clip),.022+.017*random(),.11+.22*random(),greens[(random()*greens.length)|0])
    }
  }
}
// Natural, sparse climbing growth. Leaves are folded off the face, while
// dark woody stems hang down across the brick courses like video A 11–14s.
const vines:BufferGeometry[]=[]
for(let x=wallStart+1.1;x<wallEnd-.8;x+=1.35+random()*1.5){
  const y=ground(x,wz),h=.9+1.14*random(),face=wz-.151
  const points=Array.from({length:8},(_,i)=>new Vector3(
    x+Math.sin(i*.96+x)*(.04+i*.013),y+.12+h*i/7,face-.011-Math.sin(i*.87)*.015))
  vines.push(norm(new TubeGeometry(new CatmullRomCurve3(points),10,.009+.006*random(),5,false)))
  for(let i=1;i<points.length;i++){
    const q=points[i]
    if(random()>.58)continue
    const sg=random()>.5?1:-1,d=.06+.12*random(),p0=pp.length/3,c=greens[(random()*greens.length)|0]
    vertex(q.x,q.y,q.z,c,.72)
    vertex(q.x+sg*d*.5,q.y+.05,q.z-.018,c,.93)
    vertex(q.x+sg*d,q.y-.015,q.z-.032,c,1.03)
    vertex(q.x+sg*d*.57,q.y-.066,q.z-.018,c,.82)
    ix.push(p0,p0+1,p0+2,p0,p0+2,p0+3)
  }
}
const plantedWall=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pp,3)).setAttribute('color',new Float32BufferAttribute(cc,3))
plantedWall.setIndex(ix);plantedWall.computeVertexNormals()
const vineStems=mergeGeometries(vines)

// Whitewashed sparse deciduous roadside trees are not put into the new
// car lane. The east end is mostly bare brick wall and thin climbers.
for(const [x,z] of [[487.9,wz-.78],[497.9,wz-.78]]){
  southTrees.push([x,ground(x,z),z,5.7+.45*Math.sin(x),3.0,x])
}

// Two-sided court benches and translucent arched shelters seen through
// the south fence at A16. Their footprint is inside the court, not on traffic.
const nearBenchRoofs:BufferGeometry[]=[],nearBenchFrames:BufferGeometry[]=[]
for(const [bx,shelter] of [[488.9,true],[516.3,false],[531.6,true]] as const){
  const bz=southCourtSouth-1.05,by=southCourtFloor
  for(const dx of [-.76,.76]){
    southKit.boxes.push([bx+dx,by+.22,bz,.08,.44,.42,'#223f33'])
    southKit.boxes.push([bx+dx,by+.65,bz-.21,.07,.52,.07,'#284c3b'])
  }
  for(const dz of [-.13,0,.13])
    southKit.boxes.push([bx,by+.46,bz+dz,1.85,.055,.095,'#324f3e'])
  for(const yy of [.60,.76,.90])
    southKit.boxes.push([bx,by+yy,bz-.23,1.85,.085,.045,'#426450'])
  if(!shelter)continue
  const arc=(i:number,n:number,dx:number)=>{
    const a=-Math.PI*.48+Math.PI*.88*i/n
    return new Vector3(bx+dx,by+1.32+.80*Math.cos(a),bz+.04+Math.sin(a)*.80)
  }
  const verts:number[]=[],faces:number[]=[]
  for(let i=0;i<=18;i++){
    for(const dx of [-1.055,1.055]){const v=arc(i,18,dx);verts.push(v.x,v.y,v.z)}
    if(i){const n=i*2;faces.push(n-2,n,n-1,n-1,n,n+1)}
  }
  const roof=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(verts,3))
  roof.setIndex(faces);roof.computeVertexNormals();nearBenchRoofs.push(norm(roof))
  for(const dx of [-1.03,1.03]){
    const arch=Array.from({length:19},(_,i)=>arc(i,18,dx))
    nearBenchFrames.push(norm(new TubeGeometry(new CatmullRomCurve3(arch),18,.024,7,false)))
    southKit.cylinders.push([bx+dx,by+.85,bz-.73,.055,1.7,.055,'#355948'])
  }
}
const eastBenchRoofs=mergeGeometries(nearBenchRoofs)
const eastBenchFrames=mergeGeometries(nearBenchFrames)

// Grate at the material seam in video A05. A small inset grate rather than
// a sidewalk ramp overlapping the new shared road.
{
  const gx=gymSouthRoadSeam+.60,gz=gymSouthRoadNorth+.24,gy=gymSouthRoadY(gx,gz)
  southKit.boxes.push([gx,gy+.012,gz,.47,.025,.65,'#333a38'])
  for(let j=-4;j<=4;j++)southKit.boxes.push([gx+j*.042,gy+.027,gz,.019,.016,.57,'#69706b'])
}

// White slender fixtures in the A1 courtyard. No lamp stands on the road.
const eastLamps=(()=>{
  const parts:BufferGeometry[]=[]
  for(const [x,z] of [[490.2,113.63],[519.8,113.63],[541.7,120.60]]){
    const y=ground(x,z),side=z<gymSouthRoadCenter?1:-1
    const pts=[[0,0],[0,3.9],[.05,4.4],[.44,4.87],[.83,5.04]]
      .map(([l,h])=>new Vector3(x,y+h,z+l*side))
    parts.push(norm(new TubeGeometry(new CatmullRomCurve3(pts),28,.042,8,false)))
    parts.push(norm(new CylinderGeometry(.07,.10,.31,10).translate(x,y+.15,z)))
    parts.push(norm(getRoundedBoxGeometry(.27,.075,.42,.022,1).clone().translate(x,y+5.04,z+side*.88)))
  }
  return mergeGeometries(parts)
})()

// Gate, kiosk and warning bollards from A14. The actual waist-height flat
// white panels on black rails terminate the road, not a generic high barrier.
{
  const gx=gymSouthRoadEast-.02,gz=gymSouthRoadCenter,gy=gymSouthRoadY(gx,gz)
  const north=gymSouthRoadNorth+.18,south=gymSouthRoadSouth-.16
  const gap=.055,middle=(north+south)/2
  for(const [a,b] of [[north,middle-gap],[middle+gap,south]]){
    const cz=(a+b)/2,span=b-a
    southKit.boxes.push([gx,gy+.67,cz,.10,1.02,span,'#d6d9d3'])
    for(const v of [a,b])southKit.boxes.push([gx,gy+.69,v,.17,1.20,.085,'#303a3d'])
    for(const h of [.13,1.17])southKit.boxes.push([gx,gy+h,cz,.17,.07,span+.08,'#313b3f'])
  }
  for(let i=0;i<14;i++){
    const len=(south-north+.28)/14,pz=north-.14+(i+.5)*len
    southKit.boxes.push([gx,gymSouthRoadY(gx,pz)+.028,pz,.22,.045,len+.005,'#566160'])
  }
  for(const pz of [north-.11,south+.11]){
    const py=gymSouthRoadY(gx,pz)
    southKit.boxes.push([gx,py+.65,pz,.24,1.34,.22,'#354145'])
    southKit.boxes.push([gx,py+1.35,pz,.29,.08,.27,'#c3c7bf'])
  }
  const kx=544.25,kz=111.95,ky=eastGravelY(kx,kz)
  southKit.walls.push([kx,ky+1.14,kz,2.05,2.28,2.05,'#bea790'])
  southKit.slab([kx,kz,2.45,2.44],'#9a9183',ky+2.39,.14)
  southKit.slab([kx,kz,2.54,2.52],'#a6a097',ky+2.47,.08)
  southKit.boxes.push([kx-1.048,ky+.91,kz-.30,.04,1.82,.71,'#494642'])
  southKit.boxes.push([kx-1.076,ky+1.43,kz+.54,.045,.72,.67,'#465960'])
  southKit.glass.push([kx-.30,ky+1.43,kz+1.033,.82,.74,.045,'#6a8490'])
  southKit.boxes.push([kx-.30,ky+1.04,kz+1.06,.96,.085,.09,'#a5a9a3'])
  southKit.pave([kx-1.12,kz-.1,.67,1.31],'#b4b1a9',ky+.07,.14)
  for(const [x,z] of [[542.85,113.58],[542.85,113.10],[545.4,113.53]]){
    const y=ground(x,z)
    southKit.cylinders.push([x,y+.43,z,.15,.86,.15,'#cba32f'])
    southKit.cylinders.push([x,y+.78,z,.16,.055,.16,'#3e3f36'])
  }
  // Circular reflective campus sign and small blue panel visible by the right gate column.
  const sx=544.7,sz=120.86,sy=ground(sx,sz)
  southKit.cylinders.push([sx,sy+1.28,sz,.068,2.56,.068,'#e0e2db'])
  southKit.cylinders.push([sx,sy+2.28,sz,.48,.045,.48,'#e1e1dc',0,0,Math.PI/2])
  southKit.boxes.push([sx,sy+1.92,sz,.045,.21,.46,'#42759a'])
}

// Only the two actual cars remain, compact enough for this surveyed gravel
// strip. Their nose faces toward the road, per the side-on frame at 14s.
// Behind the gate the first wooded slope is separated from the road by a
// short paved apron; darker natural foliage breaks its old bare grass cliff.
const outsideGateTrees:Plant[]=[
  [551.4,ground(551.4,114.55),114.55,4.7,2.8,2.1],
  [552.4,ground(552.4,119.28),119.28,5.15,3.0,4.4],
]
for(const [x,z,seed] of [[551.6,114.4,1],[552.1,115.0,2],[552.4,119.55,3],[552.75,118.95,4]]){
  southKit.foliage.push([x,ground(x,z)+.34,z,.75+.13*seed,.56+.08*seed,.72,'#365437'])
}
const gravelCars = [
 {x:533.7,z:112.08,yaw:0,color:'#8bc7d5',scale:.86},
 {x:538.0,z:112.08,yaw:0,color:'#292d2e',scale:.90},
].map(c=>({...c,y:eastGravelY(c.x,c.z)}))
for(const c of gravelCars)
  southKit.solid([c.x,c.z,1.90*c.scale/1.2,4.52*c.scale/1.2],c.y,1.32)

export function SouthStadiumCorridor() {
  return (
    <group name="south-stadium-corridor">
      <SouthCourtJunction />
      <mesh geometry={eastSouthWalk} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#8c9090" repeat={[1.02, 1.02]} double />
      </mesh>
      <mesh geometry={westSouthWalk} receiveShadow>
        <CampusSurface id="precast_stone_paving" color="#8e9291" repeat={[1.02, 1.02]} double />
      </mesh>
      <mesh geometry={earthBedMesh} receiveShadow>
        <CampusSurface id="red_earth" color="#8f5c3a" repeat={[0.55, 0.55]} double />
      </mesh>
      <mesh name="A1 gravel apron" geometry={gravelParkingMesh} receiveShadow>
        <CampusSurface id="rocky_gravel" color="#b2b3ae" repeat={[0.65, 0.65]} double />
      </mesh>
      <mesh name="A1 measured concrete road" geometry={concreteEastRoad} receiveShadow>
        <meshStandardMaterial map={concreteMap} color="#d5d2cd" roughness={.98} side={DoubleSide}/>
      </mesh>
      <mesh name="A1 short grey apron beyond closed gate" geometry={eastGateApronMesh} receiveShadow>
        <meshStandardMaterial map={concreteMap} color="#c3c2bc" roughness={.98} side={DoubleSide}/>
      </mesh>
      <mesh geometry={southCourtsWall} castShadow receiveShadow>
        <CampusSurface id="dirty_concrete" color="#b2aea5" repeat={[0.55, 0.55]} double />
      </mesh>
      <mesh geometry={southCurbs} castShadow receiveShadow>
        <meshStandardMaterial color="#b4b6b0" roughness={0.84} metalness={0.02} side={DoubleSide} />
      </mesh>
      <mesh geometry={southYellowPaint} receiveShadow>
        <meshStandardMaterial color="#dfb63b" roughness={0.76} metalness={0.02} side={DoubleSide} />
      </mesh>
      <mesh geometry={southWhitePaint} receiveShadow>
        <meshStandardMaterial color="#f1efe7" roughness={0.78} metalness={0.02} side={DoubleSide} />
      </mesh>
      <mesh geometry={canopyRoofMesh} castShadow>
        <meshStandardMaterial color="#e6eaec" roughness={0.32} metalness={0.1} transparent opacity={0.78} side={DoubleSide} />
      </mesh>
      <mesh geometry={benchFrameMesh} castShadow receiveShadow>
        <meshStandardMaterial color="#1f4938" roughness={0.58} metalness={0.32} />
      </mesh>
      <mesh geometry={southLampsMesh} castShadow>
        <meshStandardMaterial color="#e6e8e1" roughness={0.5} metalness={0.25} />
      </mesh>
      <mesh name="A1 brick perimeter" geometry={southBrickWallMesh} castShadow receiveShadow>
        <CampusSurface id="red_brick" color="#b18a6d" repeat={[.75,.75]} double />
      </mesh>
      <mesh geometry={southWallCoping} receiveShadow castShadow>
        <meshStandardMaterial color="#696962" roughness={.95} side={DoubleSide}/>
      </mesh>
      <mesh geometry={plantedWall} receiveShadow>
        <meshStandardMaterial vertexColors roughness={.93} side={DoubleSide}/>
      </mesh>
      <mesh geometry={vineStems} receiveShadow>
        <meshStandardMaterial color="#544d3a" roughness={.96}/>
      </mesh>
      <mesh geometry={eastBenchRoofs} castShadow>
        <meshStandardMaterial color="#e0e5de" transparent opacity={.68} roughness={.43} side={DoubleSide}/>
      </mesh>
      <mesh geometry={eastBenchFrames} castShadow>
        <meshStandardMaterial color="#365842" roughness={.61}/>
      </mesh>
      <mesh geometry={eastLamps} castShadow>
        <meshStandardMaterial color="#e5e7df" roughness={.51}/>
      </mesh>
      <SiteKit kit={southKit} />
      <TreeStand plants={southTrees} limewash />
      <TreeStand plants={outsideGateTrees} species="Lakeside" />
      {gravelCars.map(car=>(
        <group key={car.x} position={[car.x,car.y,car.z]} scale={[car.scale,.94,car.scale]}>
          <ParkedCars cars={[{x:0,y:0,z:0,yaw:car.yaw,color:car.color}]} isNight={false} style="saloon"/>
        </group>
      ))}
    </group>
  )
}
