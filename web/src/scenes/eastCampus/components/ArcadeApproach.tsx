import { lowerNorth, lowerSouth, stadiumSidewalkBackX, stadiumVergeApronHeight, stadiumLaneStart } from '../stadiumPlazaApproachPlan'
import { BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { arcadeLane as lane, arcadeStairs, arcadeTread, arcadeY, laneEdge, laneLevel, shoreGrade } from '../../../config/axisLevels'
import { buildPlazaVerge } from './PlazaVerge'
import { gateSteps } from '../../../config/lakePlan'
import type { Point } from '../../../config/sitePlan'
import { CampusSurface } from '../../../engine/components/CampusSurface'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'
import { Parking, StreetParking } from '../../../engine/components/StreetParking'
import { Streetscape } from '../../../engine/components/Streetscape'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'

const parking = new Parking()
const k = parking.pieces
const detail = new Streetscape(k)
const trees: Plant[] = []
const cars: Vehicle[] = []
const { start, end, toe, crest, count, y } = lane
const [main, upper] = arcadeStairs
const grey = '#bcbdb9', pale = '#d4d4cf', black = '#343638', ochre = '#d1b063'
const run = (crest - toe) / count

// Follow the road down to the lake, keeping the turning space clear at Block 13.
const stations = [start, 340.35, gateSteps.roadEnd, 349, 432, end].flatMap((x, i, list) => {
  if (!i) return [x]
  const a = list[i - 1], n = Math.ceil((x - a) / 0.55)
  return Array.from({ length: n }, (_, j) => a + (x - a) * (j + 1) / n)
})
// Each break in the slope gets a full transverse edge, including the crest at the first riser.
// The lane becomes the stadium forecourt without a second mesh. Carry its
// actual surface, global UVs, and shared edge vertices across the old x=444 seam.
function laneMesh() {
  const positions:number[]=[],uv:number[]=[],faces:number[]=[]
  const cross=22
  let row=0
  const emit=(at:(u:number)=>[number,number,number])=>{
    for(let j=0;j<=cross;j++){
      const [x,yy,z]=at(j/cross);positions.push(x,yy,z);uv.push(x,-z)
      if(row&&j){const i=row*(cross+1)+j,k=i-cross-1;faces.push(k-1,k,i-1,i-1,k,i)}
    }
    row++
  }
  for(const x of stations.filter(x=>x<=stadiumLaneStart))emit(u=>[x,laneLevel(x),laneEdge(x)+(toe-laneEdge(x))*u])
  // Keep all profile changes in this foreground patch. Everything to its west
  // retains the original elevations and parking geometry.
  const last=461
  const n=Math.ceil((last-stadiumLaneStart)/.35)
  for(let i=1;i<=n;i++){
    const x=stadiumLaneStart+(last-stadiumLaneStart)*i/n
    emit(u=>{const z=lowerNorth(x)+(lowerSouth(x)-lowerNorth(x))*u;return [x,stadiumVergeApronHeight(x,z),z]})
  }
  const south=lowerSouth(last),north=lowerNorth(last)
  for(let i=1;i<=23;i++) emit(u=>{
    const z=north+(south-north)*u,x=last+(stadiumSidewalkBackX(z)+.014-last)*i/23
    return [x,stadiumVergeApronHeight(x,z),z]
  })
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals();return g
}
const road = laneMesh()

function course(a: Point, b: Point, ya: number, yb: number, w: number, height: number, color: string) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
  k.boxes.push([(a[0] + b[0]) / 2, (ya + yb - height) / 2, (a[1] + b[1]) / 2,
    Math.hypot(len, yb - ya) + 0.002, height, w, color, -Math.atan2(dz, dx), 0, Math.atan2(yb - ya, len)])
}
function curb(from: number, to: number, north = false) {
  const n = Math.ceil((to - from) / (from < 349 ? 0.56 : 1.2))
  const at = (i: number): Point => {
    const x = from + (to - from) * i / n
    return [x, north ? (x>=stadiumLaneStart?lowerNorth(x):laneEdge(x)) - 0.055 : toe + 0.046]
  }
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1)
    course(a, b, laneLevel(a[0]) + 0.092, laneLevel(b[0]) + 0.092, 0.15, 0.32, i % 2 ? '#969794' : '#9c9e9a')
  }
}
curb(340.35, 349, true)
curb(349, 432, true)
curb(432, 438, true)
curb(start, main.x - main.half)
curb(main.x + main.half, upper.x - upper.half)
curb(upper.x + upper.half, 440)
for (let x = 347; x < 443; x += 4.6) {
  const z = x>=stadiumLaneStart?lowerNorth(x):laneEdge(x)
  k.slab([x, (z + toe) / 2, 0.012, toe - z], '#858580', y + 0.003, 0.011)
}

// Parallel bays face the residence. The first bay is kept open for the gate.
for (let i = 0; i < 17; i++) {
  const x = 352.05 + 4.94 * i
  k.slab([x, -29.33, 0.056, 2.02], ochre, y + 0.007, 0.012)
  if (i === 16) break
  for (const z of [-30.31, -28.35])
    k.slab([x + 2.47, z, 4.94, 0.054], ochre, y + 0.007, 0.012)
  if ([0, 5, 9, 13].includes(i)) continue
  cars.push({ x: x + 2.46 + Math.sin(i) * 0.16, y, z: -29.33 + 0.05 * Math.cos(i),
    yaw: (i === 10 || i === 14 ? 1 : -1) * Math.PI / 2 + 0.014 * Math.sin(9 * i),
    color: ['#eadfd3', '#414958', '#dee0df', '#d05528', '#879299', '#58677e', '#efefee',
      '#fafaf9', '#dadddf', '#606164', '#c1b7a9', '#3a4245', '#ebece9', '#abaeae', '#708298', '#e5e6e5'][i] })
}
// Pale, flush landing at the foot of this stair; surrounding road and actual
// car parking retain their existing positions. The reference scooter row lies at the east junction.
k.pave([upper.x,toe-.50,upper.half*2+.12,1.0],'#d2d5d0',y+.012,.06)
for (let i = 0; i < 3; i++) {
  const x = 352.1 + i * 6.4
  trees.push([x, 0, -31.62, 4.9 + 0.6 * Math.sin(i), 3.48, x])
  k.slab([x, -31.62, 1.37, 1.36], '#73726c', 0.03, 0.05)
  k.slab([x, -31.62, 1.26, 1.25], '#574e40', 0.036, 0.05)
  for (let j = -4; j <= 4; j++)
    if (Math.abs(j) > 1) k.slab([x + j * 0.13, -31.62, 0.048, 1.24], black, 0.04, 0.012)
}

// Pivot cabinet, two white uprights and a reflective boom above the south half of the lane.
const gx = 352.68, gz = -23.79
k.pave([gx, gz, 0.87, 0.48], grey, y + 0.105, 0.26)
k.boxes.push([gx, y + 0.63, gz, 0.39, 1.08, 0.36, '#25282c'])
for (const dx of [-0.26, 0.26]) {
  k.boxes.push([gx + dx, y + 0.72, gz, 0.09, 1.23, 0.13, '#e8e6dd'])
  k.boxes.push([gx + dx, y + 1.26, gz, 0.17, 0.21, 0.25, pale])
}
k.boxes.push([gx, y + 1.15, gz - 1.87, 0.105, 0.112, 4.05, '#f6f3e7'])
for (let i = 0; i < 4; i++) {
  const z = gz - 0.63 - i * 0.96
  k.boxes.push([gx, y + 1.15, z, 0.112, 0.074, 0.29, '#bd352b'])
}
detail.stem([gx - 0.24, y + 0.78, gz], [gx - 0.17, y + 0.78, gz], 0.047, 0.047, pale)
// Low information board set into the verge behind the barrier.
const signX = gx + 1.58, signZ = -23.53, signY = shoreGrade(signX, signZ)
for (const dz of [-0.34, 0.34])
  detail.stem([signX, signY - 0.24, signZ + dz], [signX, signY + 0.78, signZ + dz], 0.029, 0.029, black)
k.boxes.push([signX, signY + 0.85, signZ, 0.068, 0.48, 1.03, '#ccc8b7', 0, 0, -0.42])
k.boxes.push([signX - 0.04, signY + 0.87, signZ, 0.027, 0.44, 0.98, '#574a43', 0, 0, -0.42])
for (const z of [-30.05, -27.25]) parking.bollard(351.34, y, z)
k.slab([350.2, -28.65, 0.065, 2.94], ochre, y + 0.007, 0.012)
for (const z of [-30.1, -27.2]) k.slab([351.12, z, 1.88, 0.063], ochre, y + 0.007, 0.012)

// Flush stone landings, narrow edge strips and staggered joints across the risers.
for (const stair of arcadeStairs) {
  const { x, half } = stair
  for (let i = 0; i < count; i++) {
    const z = toe + i * run, top = arcadeTread(i + 1)
    const localUpper=stair===upper
    k.pave([x, z + run / 2, half * 2, run], localUpper ? '#bfc3be' : i % 2 ? '#bebfba' : grey, top, top - y + 0.22)
    k.slab([x, z + .022, half*2, localUpper ? .026 : .044], localUpper ? '#c9cdc7' : pale, top+.004,.024)
    for (let dx = -half + (i % 2 ? 0.61 : 1.19); dx < half - 0.13; dx += 1.2)
      k.slab([x + dx, z + run / 2, 0.009, run], localUpper ? '#9da19c' : '#787974', top + 0.003, 0.01)
  }
}

// Offset cheeks on the main stair leave planting pockets in the hillside.
for (const [side, first, last, width, step] of [
  [-1, 0, 2, 1.56, 2], [-1, 5, 7, 1.21, 7], [-1, 7, 9, 0.83, 9],
  [-1, 9, 11, 0.96, 11], [-1, 11, 12, 0.72, 12],
  [1, 0, 2, 1.04, 2], [1, 7, 9, 0.92, 9], [1, 9, 12, 0.81, 12],
]) {
  const x = main.x + side * (main.half + width / 2)
  const z = toe + (first + last) * run / 2, d = (last - first) * run
  const top = arcadeTread(step)
  const bottom = Math.min(shoreGrade(x - width / 2, toe + first * run), y) - 0.25
  k.pave([x, z, width, d], grey, top, top - bottom)
  k.slab([x, z, width + 0.016, d + 0.016], '#cecfca', top + 0.012, 0.05)
}
// Surveyed side retaining cheeks: straight rising granite faces finish in a
// real horizontal shoulder, capped with a narrow projecting pale stone strip.
// Every side descends below the actual ground so the retaining wall never floats.
export function upperStairCheek(cap=false) {
  const pos:number[]=[],uv:number[]=[],faces:number[]=[]
  const stations=[toe+.01,toe+.25,crest-.72,crest-.015]
  for(const side of [-1,1]) {
    const x=upper.x+side*(upper.half+.15),width=cap?.35:.27
    const levels=[y+.19,y+.31,arcadeY+.47,arcadeY+.47]
    const origin=pos.length/3
    for(const [i,z] of stations.entries()){
      const top=levels[i]+(cap?.065:0)
      const base=cap?levels[i]:Math.min(shoreGrade(x,z),y+(.14+(arcadeY-y)*(z-toe)/(crest-toe)))-.12
      for(const [dx,v] of [[-width/2,base],[width/2,base],[width/2,top],[-width/2,top]]) {
        pos.push(x+dx,v,z);uv.push(z*1.9,v*2.8+dx)
      }
      const j=origin+i*4
      if(i)for(let a=0;a<4;a++){const b=(a+1)%4;faces.push(j-4+a,j-4+b,j+a,j+a,j-4+b,j+b)}
      if(i===0)faces.push(j,j+2,j+1,j,j+3,j+2)
      if(i===stations.length-1)faces.push(j,j+1,j+2,j,j+2,j+3)
    }
  }
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(pos,3));geo.setAttribute('uv',new Float32BufferAttribute(uv,2));geo.setIndex(faces);geo.computeVertexNormals();return geo
}
const upperCheeks=upperStairCheek(),upperCaps=upperStairCheek(true)
// Locally generated small-grain flamed granite, so the stairs don't have the
// broad stained-concrete patches or blurred cap that the original model used.
function fineGranite(light:boolean) {
  const n=128,data=new Uint8Array(n*n*4),base=light?211:154,amplitude=light?16:31
  let seed=light?813:193
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let v=0;v<n;v++)for(let u=0;u<n;u++) {
    const i=(v*n+u)*4,grain=(rand()-.5)*2*amplitude+(rand()>.92?-amplitude*.65:0)
    const a=base+grain+2*Math.sin(u*.65)*Math.cos(v*.5)
    data[i]=a;data[i+1]=a+2;data[i+2]=a-2;data[i+3]=255
  }
  const tex=new DataTexture(data,n,n);tex.colorSpace=SRGBColorSpace;tex.wrapS=tex.wrapT=RepeatWrapping;tex.minFilter=LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=8;tex.needsUpdate=true;return tex
}
const cheekGranite=fineGranite(false),copingGranite=fineGranite(true)

for (const s of [-1, 1]) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = main.x + s * (main.half + 0.25 + j * 0.39), z = toe + 0.92 + i * 0.27
    const h = 0.64 + Math.sin(8.6 * (i + j)) * 0.056
    k.foliage.push([x, Math.max(0.2, shoreGrade(x, z)) + h * 0.39, z, 0.63, h * 1.23, 0.72,
      ['#33462d', '#405939', '#3e5135'][(i + j) % 3], x + z])
  }
}
for (const [x, z] of [[344, -20.42], [351.64, -22.1], [358.2, -21.8], [365, -22.05],
  [391.4, -22.1], [394.85, -21.86], [405.0, -21.74], [423.8, -21.98], [436, -21.78]]) {
  const base = shoreGrade(x, z)
  trees.push([x, base - 0.14, z, 5.34 + 0.8 * Math.cos(x), x >= 394 && x <= 406 ? 3.45 : x >= 390 ? 4.86 : 4.22, x])
}

const seatRelief = buildPlazaVerge(k, detail, upper)
detail.lamp(328.06, shoreGrade(328.06, -22.35), -22.35, 2.85)

const fittings = detail.geometry()
export function ArcadeApproach({ night }: { night: boolean }) {
  return (
    <group name="block-13-arcade-lane">
      <mesh geometry={road} receiveShadow>
        <CampusSurface id="dirty_concrete" color={night ? '#89847d' : '#d1cfc6'} repeat={[0.15, 0.15]} />
      </mesh>
      <mesh geometry={upperCheeks} receiveShadow castShadow><meshStandardMaterial map={cheekGranite} roughness={.88} /></mesh>
      <mesh geometry={upperCaps} receiveShadow castShadow><meshStandardMaterial map={copingGranite} roughness={.83} /></mesh>
      <mesh geometry={seatRelief} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={.94} side={DoubleSide} /></mesh>
      <mesh geometry={fittings} castShadow receiveShadow><meshStandardMaterial vertexColors /></mesh>
      <StreetParking layout={parking} />
      <TreeStand plants={trees} limewash />
      <ParkedCars cars={cars} isNight={night} />
    </group>
  )
}
