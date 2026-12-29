import assert from 'node:assert/strict'
import {
  lawnBack, lawnHeight, approachSection, stadiumApproach,
  mall,
  indoorBounds,
  deckBounds,
  residenceGrade,
  residenceStairs,
  levels,
  eastLevels,
  stairRatio,
  chongdeSouthGrade,
} from '../src/config/residenceGrade'
import { shopLine, shopBays, lawnPath } from '../src/config/shopLawn'
import { shopWalkMesh } from '../src/scenes/eastCampus/components/ShopLawn'
import { floor, sportsGrade } from '../src/config/sportsPlan'
import { corridorEdges,corridorY,northWallTop } from '../src/config/northCurve'
import { dormBranch,dormJunctionZ,eastDormWallSection,eastDormBankY,trackNorthAt } from '../src/config/eastDormPlan'
import { eastDormSeamMeshes } from '../src/scenes/eastCampus/components/ResidenceTerraces'
import { DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3 } from 'three'
import { dorms, type Point } from '../src/config/sitePlan'
import { terrainService } from '../src/service/terrainService'
import { EAST_CAMPUS_COLLIDERS as obstacles } from '../src/scenes/eastCampus/eastCampus.config'
import { dormPlaces } from '../src/config/residences'
import { tours } from '../src/config/tours'
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)
function path(points: Point[]) {
  for (let j = 1; j < points.length; j++) {
    const [x, z] = points[j - 1],
      [a, b] = points[j]
    const steps = Math.ceil(Math.hypot(x - a, z - b) * 10)
    let prev = walk(x, z)
    for (let i = 1; i <= steps; i++) {
      const u = x + ((a - x) * i) / steps,
        v = z + ((b - z) * i) / steps,
        y = walk(u, v)
      assert(Math.abs(y - prev) < 0.2, 'jump at ' + u + ' / ' + v + ' from ' + prev + ' to ' + y)
      assert(
        !obstacles.some((t) => u > t.minX && u < t.maxX && v > t.minZ && v < t.maxZ),
        'blocked at ' + u + ' / ' + v,
      )
      prev = y
    }
  }
}
// Dorm 1: the last bay ends at the stair opening. Sample the connector
// across its width, including the transition onto the promenade.
{
  let end = shopLine.east
  for (const {x,width} of shopBays) {
    assert(Math.abs(x+width/2-end)<1e-6)
    assert(width>1.4 && width<4)
    end = x-width/2
  }
  assert(Math.abs(end-shopLine.west)<1e-6)
  assert.equal(shopBays[4].name,'7-ELEVEN')
  assert(lawnBack(425)-shopLine.apron>8)
  for(const x of [403,441.5]) assert(Math.abs(stadiumApproach(x)+89-(x-426)*7/23)<1e-6)
  for(let x=409;x<=435;x+=.25) {
    const dz=(stadiumApproach(x+.01)-stadiumApproach(x-.01))/.02
    const width=approachSection(x,false).edge-approachSection(x,true).edge
    assert(Math.abs(width/Math.hypot(1,dz)-7.4)<.02)
  }
  const mesh=new Mesh(shopWalkMesh,new MeshBasicMaterial({side:DoubleSide}))
  for(const dx of [-.88,0,.88]){
    const a=lawnPath.streetX+dx, b=lawnPath.shopX+dx
    const z0=lawnBack(a)
    path([[a,z0+.48],[a,z0],[b,shopLine.apron],[b,-103]])
    for(let i=1;i<40;i++){
      const x=a+(b-a)*i/40, z=z0+(shopLine.apron-z0)*i/40
      const hit=new Raycaster(new Vector3(x,3,z),new Vector3(0,-1,0)).intersectObject(mesh)[0]
      assert(hit && Math.abs(hit.point.y-lawnHeight(x,z))<.004,'connector surface at '+x)
      assert(Math.abs(walk(x,z)-hit.point.y)<.004,'connector grade at '+x)
    }
  }
  path([[425.23,-101.5],[433.4,-101.5],[435.1,-100.2],[435.1,-98.1],[438,-98.1],[438,-109.25]])
  console.log('PASS: Dorm 1 shops, approach width and three clear paths across the lawn.')
}
for (const [n, [x, z, w, d]] of Object.entries(dorms)) {
  const h = residenceGrade(x, z)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      assert(Math.abs(residenceGrade(x + (s * w) / 2, z + (t * d) / 2) - h) < 0.001, 'unlevel base ' + n)
    }
  if ([14, 7, 11].includes(+n)) assert.equal(h, levels.north)
  if ([1, 2].includes(+n)) assert.equal(h, levels.upper)
  if (+n === 3) assert(Math.abs(h - levels.middle) < 0.001)
  if ([4, 8].includes(+n)) assert(Math.abs(h - eastLevels.eastSouthDorm) < 0.001)
  if ([5, 9].includes(+n)) assert(Math.abs(h - eastLevels.eastMidDorm) < 0.001)
  if ([6, 10].includes(+n)) assert(Math.abs(h - eastLevels.eastNorthDorm) < 0.001)
  const [u, y, v] = dormPlaces.find((p) => p.id === 'residence-' + n)!.viewPoint
  assert(y > walk(u, v) + 1.5 && y < walk(u, v) + 2.1)
}
// The 129–134s courtyard revision extends the real continuous climb
// to the retained z=-130 upper parking datum, without a vertical break.
assert(Math.abs(residenceGrade(449, -80.2) - 0) < 0.001)
assert(Math.abs(residenceGrade(449, -130) - levels.upper) < 0.001)
assert(Math.abs(walk(449,-114)-2.10)<.001)
assert(Math.abs(walk(449,-116.5)-2.22)<.001)
assert(Math.abs(walk(449,-130)-4.65)<.001)
for(let z=-130;z<-90.85;z+=.05){
 assert(Math.abs(walk(449,z+.05)-walk(449,z))/(.05*1.2)<.165,'new steep break at '+z)
 if(z>=-118.0 && z<=-111.5)for(const x of [446.15,447.5,449,450.5,451.85])
  assert(Math.abs(walk(x,z)-walk(449,z))<.003,'T intersection cross tilt')
}
for(let x=451.9;x<465;x+=.05){
 assert(Math.abs(walk(x+.05,-114)-walk(x,-114))/(.05*1.2)<.052,'courtyard main road slope')
 if(x>=453.05)assert(Math.abs(walk(x+.05,-117.35)-walk(x,-117.35))/(.05*1.2)<.074,'curb sidewalk slope')
}
// Added physical low stair leads from original retained elevated promenade.
nearEastStair()
function nearEastStair(){
 assert(Math.abs(walk(436.34,-116.2)-4.65)<.001)
 assert(Math.abs(walk(436.34,-114.1)-5.41)<.001)
 path([[436.34,-116.2],[436.34,-114.1],[436.34,-111.4]])
}
path([
  [449, -80.2],
  [449, -126],
])
// Chongde South Road follows the photographed eastward descent, with a flat stair landing.
for (const x of [466, 498, 529, 545, 592, 624])
  for (const z of [-86.2, -83.6, -84.4])
    assert(
      Math.abs(residenceGrade(x, z) - chongdeSouthGrade(x)) < 0.04,
      'Chongde South grade ' + x + ',' + z + ' ' + residenceGrade(x, z),
    )
assert(chongdeSouthGrade(466) > chongdeSouthGrade(529) + 0.25)
assert(chongdeSouthGrade(600) < chongdeSouthGrade(529) - 0.18)
assert(Math.abs(chongdeSouthGrade(529) - eastLevels.chongdeSouth) < 0.001)
// Stadium terrace sits well above the road, west walk and 4栋 south face.
assert(terrainService.getWalkHeight(499, -62.6) > terrainService.getWalkHeight(499, -83.6) + 2.6)
assert(terrainService.getWalkHeight(466, -68) > terrainService.getWalkHeight(449, -68) + 2.6)
assert(floor - (eastLevels.eastSouthDorm + 0.12) > 2.6)
assert(sportsGrade(462.4, -70) > 3.4)
assert(sportsGrade(456, -70) < 2.2)
assert(sportsGrade(452, -70) < 0.4)
// Walk smoothly up the 13-step North Stadium Granite Staircase from Chongde South to stadium floor
path([
  [529, -84],
  [529, -74],
])
// z=-114 courtyard lane between 4/5栋 and 8/9栋 is level and unobstructed across east columns
for (const x of [468, 498, 528, 562, 592, 622]) {
  assert(Math.abs(walk(x, -114) - (eastLevels.eastCourtLane + 0.12)) < 0.001, 'unlevel courtyard at ' + x)
}
path([
  [449, -114],
  [622, -114],
])
assert(walk(405, -127.5) > walk(355, -127.5) + 4)
for (const s of residenceStairs) {
  assert.equal(stairRatio(s, s.run + s.landing / 2), 0.5)
  assert((s.to - s.from) / (2 * s.steps) < 0.18)
}
path(tours.find((t) => t.name.includes('崇德北路'))!.path)
path([
  [438, -90],
  [438, -127.5],
  [376, -127.5],
])
for (const offset of [-2, 0, 2]) {
  for (let i = 0; i < 465; i++) {
    const x = 360 + i / 10,
      z = mall.z + offset
    assert.equal(terrainService.getWalkHeight(x, z, 1.87), mall.floor)
    assert.equal(terrainService.getWalkHeight(x, z, 3.7), mall.floor)
    assert(terrainService.getHeight(x, z) < mall.floor)
    if (x >= 375) assert.equal(terrainService.getWalkHeight(x, z, 6.4), mall.deck)
    if (offset !== 0)
      assert(
        ![...obstacles, ...indoorBounds].some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ),
      )
  }
}
assert(deckBounds.some((b) => 375 > b.minX && 375 < b.maxX && mall.z > b.minZ && mall.z < b.maxZ))
assert(!residenceStairs.some((s) => Math.abs(s.z - mall.z) < mall.half))
path([
  [344, -189],
  [449, -189],
  [459, -188],
  [639, -188],
])
for (const x of [449, 545]) {
  path([
    [x, -84.5],
    [x, -188],
  ])
  for (let z = x===449?-130:-128; z >= -188; z--) assert(walk(x, z) >= walk(x, z - 1))
}
// East side of the north sports road: the visible roadway, low wall,
 // lawn mesh, fence, sports foundation and walking height share one section.
assert(Math.abs(eastDormWallSection(550).top-northWallTop)<1e-6)
const videoSmooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
for(let x=550;x<=638;x+=.25){
  const {dorm,court}=corridorEdges(x),s=eastDormWallSection(x)
  assert(Math.abs(court-dorm-(6.1-1.75*videoSmooth(548,558,x)*(1-videoSmooth(627,639,x))))<1e-8)
  assert(trackNorthAt(x)-court>=.84999, 'road intrudes on existing track at '+x)
  for(const z of [dorm+.45,(dorm+court)/2,court-.45]){
    assert(Math.abs(walk(x,z)-corridorY(x,z))<1e-6)
    assert(terrainService.getHeight(x,z)<walk(x,z))
    assert(!obstacles.some(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ),
      'false east road crossing collision at '+x+','+z)
  }
  if(x>=578&&x<=638){
    assert(Math.abs((s.top-s.road)-.55)<.001)
    const mid=(s.wallBack+s.crestZ)/2
    assert(eastDormBankY(x,mid)>s.top && eastDormBankY(x,mid)<s.crestY)
    assert(Math.abs(terrainService.getHeight(x,mid)-eastDormBankY(x,mid))<.06,
      'grass mesh and terrain disagree at '+x)
  }
}
// Preserve the straight 5.7-unit court driveway and flush walking junction.
const join=corridorEdges(545).dorm
for(let z=-91;z<=join+.2;z+=.1){
 const h=walk(545,z)
 assert(Math.abs(walk(545,z+.1)-h)<.035,'stepped driveway seam '+z)
 assert(!obstacles.some(b=>545>b.minX&&545<b.maxX&&z>b.minZ&&z<b.maxZ),'blocked driveway seam')
}
assert(Math.abs(walk(545,join-.02)-walk(545,join+.02))<.018)
// Screenshot defect: two former surfaces had an open grass slit and their
// separate Z ends left a wedge at the asphalt road. Raycast the ACTUAL
// tessellated driveway and continuous sidewalk; never just sample a formula.
const seamMaterial=new MeshBasicMaterial({side:DoubleSide})
const seamRoad=new Mesh(eastDormSeamMeshes.road,seamMaterial)
const seamWalk=new Mesh(eastDormSeamMeshes.walk,seamMaterial)
const ray=new Raycaster()
const hit=(mesh:Mesh,x:number,z:number)=>{
 ray.set(new Vector3(x,12,z),new Vector3(0,-1,0))
 return ray.intersectObject(mesh,false)[0]?.point.y
}
for(const dx of [-.045,.045]){
 const x=dormBranch.east+dx,subject=dx<0?seamRoad:seamWalk,other=dx<0?seamWalk:seamRoad
 for(let z=-94;z<dormJunctionZ(x)-.01;z+=.037){
   const y=hit(subject,x,z)
   assert(y!==undefined&&y>terrainService.getHeight(x,z)+.025,'grass slit beside kiosk '+x+','+z)
   assert(hit(other,x,z)===undefined,'overlapping pavement at '+x+','+z)
 }
}
for(let x=dormBranch.west+.02;x<dormBranch.apronEast-.02;x+=.04){
 const m=x<dormBranch.east?seamRoad:seamWalk
 const end=dormJunctionZ(x)
 // At the mathematically common edge, Float32 vertex rounding can
 // put a ray infinitesimally on the neighboring triangle.
 const y=hit(m,x,end-.018) ?? (Math.abs(x-dormBranch.east)<1e-4?hit(seamWalk,x,end-.018):undefined)
 assert(y!==undefined&&y>terrainService.getHeight(x,end-.018)+.025,'stub/wedge at main road '+x)
 assert(hit(m,x,end+.035)===undefined,'old pavement overhang over asphalt road '+x)
 assert(Math.abs(y-walk(x,end+.001))<.025,'level discontinuity at main road '+x)
}
const p=eastDormSeamMeshes.walk.getAttribute('position'),uv=eastDormSeamMeshes.walk.getAttribute('uv')
for(let i=0;i<p.count;i++) {
  assert(Math.abs(uv.getX(i)-p.getX(i))<.001)
  assert(Math.abs(uv.getY(i)+p.getZ(i))<.001)
}
seamMaterial.dispose()
console.log('PASS: continuous kiosk pavers, shared curb chord, no omitted or stacked triangles.')
console.log('PASS: straight east dorm drive, low concrete toe wall, sloped turf and unchanged track clearance.')
console.log('PASS: 1–14 foundations, upper dorm entries, shop passage, open staircase and downhill roads.')
