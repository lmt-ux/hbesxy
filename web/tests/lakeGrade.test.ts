import assert from 'node:assert/strict'
import { arcadeY, bridgeHeight, dormWalkY, landingY, northShelf, shore, shoreGrade } from '../src/config/axisLevels'
import { southTurn, southJunction } from '../src/config/southTerrace'
import { foldedPavilion } from '../src/config/libraryToCanteen'
import { northPavilion, northPavilionWalk, pavilionWalkY, pavilionBridgeJoin, pavilionJoinY, pavilionJoinX, pavilionJoinHalf, pavilionPoint, northPavilionFloor, pavilionTrees, pavilionBay, pavilionBedStart } from '../src/config/northPavilionPlan'
import { island, islet, islandRadialRadius, islandSignedDistance, islandSurfaceOffset, section, lakeSteps, westTrail, dormConnector, gateSteps, gateTreads, linkSteps, northSteps, eastTrail } from '../src/config/lakePlan'
import { footway } from '../src/config/residenceGrade'
import { terrainService } from '../src/service/terrainService'
import { contour, lakesideKit } from '../src/scenes/eastCampus/components/Lakeside'
import { getLakeShoreField } from '../src/scenes/eastCampus/components/water/waterTextures'
import { waterfrontColliders } from '../src/scenes/eastCampus/waterfrontPlan'
import { waterfrontKit } from '../src/scenes/eastCampus/components/RuqinLakeAndPlaza'
import { residenceKit } from '../src/scenes/eastCampus/components/ResidenceTerraces'
import { southCourtMeshes } from '../src/scenes/eastCampus/components/DormSouthCourtWalk'
import { DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3 } from 'three'
import { TERRAIN_XS, TERRAIN_ZS } from '../src/scenes/environment/terrain/terrainGrid'

const near = (a: number, b: number) => assert(Math.abs(a - b) < 1e-5, a + ' vs ' + b)
const walk = (x: number, z: number) => terrainService.getWalkHeight(x, z)

// Check actual terrain triangles. Sampling the analytic profile alone misses
// grass cutting across a corner between adjacent mesh rows.
function interval(axis: number[], value: number) {
  const i = axis.findIndex(v => v > value)
  return [axis[i - 1], axis[i], (value - axis[i - 1]) / (axis[i] - axis[i - 1])]
}
function clearance(x: number, z: number, y: number) {
  const [a, b, u] = interval(TERRAIN_XS, x)
  const [c, d, v] = interval(TERRAIN_ZS, z)
  const ground = u + v <= 1
    ? (1 - u - v) * shoreGrade(a, c) + u * shoreGrade(b, c) + v * shoreGrade(a, d)
    : (u + v - 1) * shoreGrade(b, d) + (1 - u) * shoreGrade(a, d) + (1 - v) * shoreGrade(b, c)
  assert(y > ground, 'Terrain through paving at ' + x + ', ' + z)
}

for (const [color, count] of [
  ['#737679', gateTreads.length - 1],
  ['#707376', 2],
  ['#bebfb9', linkSteps.count],
  ['#c7c8c4', northSteps.count + 1],
  ['#c8c9c5', northSteps.count],
  ['#bcbdb7', 2 * northSteps.count + 1],
] as const) {
  const parts = lakesideKit.paving.filter(p => p[6] === color)
  assert.equal(parts.length, count)
  for (const [x, y, z, w, h, d] of parts) {
    for (const dx of [-0.49, 0, 0.49]) for (const dz of [-0.49, 0, 0.49]) {
      const px = x + dx * w, pz = z + dz * d
      near(walk(px, pz), y + h / 2)
      clearance(px, pz, y + h / 2)
    }
  }
}
for (const [x, , z, w, , d] of waterfrontKit.boxes) {
  if (x + w / 2 <= gateSteps.from || x - w / 2 >= gateSteps.to) continue
  assert(Math.abs(z - gateSteps.center) >= d / 2 + gateSteps.half, 'Wall across Block 13 stairs')
}
// The lake-facing doors sit on a lower terrace, independent of the inner court.
for (const stairs of [gateSteps, linkSteps]) {
  const { from, to, center } = stairs
  near(walk(from, center), landingY)
  near(walk(to, center) - landingY, linkSteps.count * linkSteps.rise)
  let previous = landingY
  for (let i = 1; i <= 100; i++) {
    const height = walk(from + (to - from) * i / 100, center)
    assert(height >= previous && height - previous < 0.17)
    previous = height
  }
}
for (let z = -81; z <= -33; z += 0.25) {
  const surface = walk(340, z)
  near(surface, shoreGrade(340, z) + footway)
  if (z >= -67) near(surface, landingY + linkSteps.count * linkSteps.rise)
  for (const x of [337.76, 340, 342.95]) clearance(x, z, surface)
}
near(walk(340, -81), footway)
near(walk(gateSteps.roadEnd, gateSteps.center), footway)
for (let x = gateSteps.to; x < gateSteps.roadEnd; x += 0.05) {
  const y = walk(x, gateSteps.center)
  near(y, shoreGrade(x, -24) + footway)
  near(y, shoreGrade(x, -28) + footway)
  clearance(x, gateSteps.center, y)
}
// Both rows follow the straight walk. The ribbon tree must remain visible
// beside the road-side piers and both trunks must be rooted in the lawn.
const [frontX] = pavilionPoint(pavilionBay.u,-pavilionBay.v)
near(frontX,pavilionPoint(pavilionBay.u,pavilionBay.v)[0])
const {wishing,willow}=pavilionTrees
assert(wishing.x>northPavilion.maxX && wishing.x<northPavilionWalk.minX-.4)
assert(wishing.z>pavilionBedStart && wishing.z<pavilionBedStart+1.5)
for(const tree of [wishing,willow]) assert.equal(northPavilionFloor(tree.x,tree.z),undefined)
assert(willow.x+.3 < pavilionJoinX(willow.z)-pavilionJoinHalf(willow.z))
for(let z=northPavilionWalk.minZ+.06;z<northPavilionWalk.maxZ-.06;z+=.17){
  for(const x of [northPavilionWalk.minX+.06,339.4,northPavilionWalk.maxX-.06]){
    near(walk(x,z),pavilionWalkY(z))
    clearance(x,z,pavilionWalkY(z))
  }
  assert(Math.abs(pavilionWalkY(z+.10)-pavilionWalkY(z))<.012)
}
for(let v=-northPavilion.halfDepth+.12;v<northPavilion.halfDepth-.12;v+=.15)
  for(let u=-northPavilion.halfWidth+.12;u<northPavilion.halfWidth-.12;u+=.15){
    const [x,z]=pavilionPoint(u,v)
    near(walk(x,z),northPavilion.y)
    clearance(x,z,northPavilion.y)
  }
for(let z=pavilionBridgeJoin.north+.15;z<pavilionBridgeJoin.south-.03;z+=.06){
  const center=pavilionJoinX(z),half=pavilionJoinHalf(z)
  for(const x of [center-half+.14,center,center+half-.14]){
    const y=northPavilionFloor(x,z)!
    near(walk(x,z),y)
    clearance(x,z,y)
  }
}
assert(Math.abs(northPavilion.x-335)<2&&Math.abs(northPavilion.z+82)<2)
assert(Math.abs(northPavilion.y-.12)<.10)
// Check both curbs at the new junction and across the former gap beside Block 13.
for (let i = 0; i <= 100; i++) {
  const { start, end, left, width } = dormConnector
  const z = start + (end - start) * i / 100
  for (const x of [left + 0.01, left + width / 2, left + width - 0.01]) {
    near(walk(x, z), shoreGrade(x, z) + footway)
    clearance(x, z, walk(x, z))
  }
  for (const off of [-1.06, -0.78, 0, 0.78, 1.06]) {
    const [x, row] = southTurn(i / 100, off)
    clearance(x, row, shoreGrade(x, row) + 0.114)
    if (!i) near(x, eastTrail(southJunction.bend, off))
    if (i === 100) near(x, southJunction.right)
  }
}
for (const z of [48, 49.25, 51, 56]) near(shoreGrade(322.5, z), shoreGrade(343, z))
// The 4/5 courtyard video replaces the old broad paved plaza with
// a drive, a separate scooter apron and a raised north pedestrian path.
// Verify the same walking-height grid and the actual new surfaces; the
// independent dormVideoCourt regression also samples 9,310 mesh points.
{
  assert(!residenceKit.routes.some(r=>r.width>16 && r.points[0][1]===-113.15 && Math.abs(r.points[0][0]-498)<32))
  const mat=new MeshBasicMaterial({side:DoubleSide}),ray=new Raycaster()
  const surfaces=[new Mesh(southCourtMeshes.road,mat),new Mesh(southCourtMeshes.apron,mat),new Mesh(southCourtMeshes.sidewalk,mat)]
  for(const x of [468,498,528]){
    for(const z of [-120,-114,-106])near(residenceKit.height(x,z)+footway,walk(x,z))
    for(const [i,z] of [-114,-110.4,-117.35].entries()){
      ray.set(new Vector3(x,20,z),new Vector3(0,-1,0))
      const hit=ray.intersectObject(surfaces[i])[0]
      assert(hit && Math.abs(hit.point.y-walk(x,z))<.025,'surveyed dorm pavement seam')
    }
  }
}
// The original broad apron remains on the east 8/9 block in this task.
for (const center of [592]) {
  const apron = residenceKit.routes.find(r => r.width > 16 && r.points[0][1] === -113.15 &&
    Math.abs(r.points[0][0] - center) < 32)
  assert(apron)
  for (const x of [center - 30, center, center + 30]) {
    for (const z of [-120, -114, -106]) near(residenceKit.height(x, z) + apron.lift, walk(x, z))
  }
}
// Frame 3 looks north over the island; frame 4 faces the east stair. Tie
// the low near-water bank to independent building/road heights rather
// than letting any assumed riser count excavate the whole lake again.
assert(foldedPavilion.baseY - shore.water > 0.35 && foldedPavilion.baseY - shore.water < 0.85)
near(walk(296.8, -65), foldedPavilion.baseY - 0.006)
near(walk(286, 0), shore.level + 0.15)
near(walk(348, 0), 2.10); near(walk(430, 0), 2.10)
near(walk(340, -81), 0.12); near(walk(340, -57), dormWalkY)
assert(Math.abs(northShelf - 0.12) < 0.2, 'north apron no longer meets the road')
assert(Math.abs(shoreGrade(322.5, 48) - 1.96) < 0.001, 'lab slab datum drifted')
near(landingY + lakeSteps.riser * lakeSteps.count, arcadeY)
assert(lakeSteps.count === 24 && lakeSteps.riser > 0.12 && lakeSteps.riser < 0.17)
assert(bridgeHeight(310) - shore.water > 0.7 && bridgeHeight(310) - shore.water < 1.05)
// Bridge ends remain fixed while the two headlands frame the nearer pool.
const throat = section(-16,2) - section(-16,1)
assert(throat >= 10.5 && throat <= 13)
assert(section(-25,2) - section(-16,2) > 4 && section(-16,1) - section(-25,1) > 4)
for (const z of [-63,-55,-48,-39,-29,-16,12,23]) {
  const west = section(z,1), east = section(z,2)
  assert(shoreGrade(west,z) <= shore.water && shoreGrade(east,z) <= shore.water, 'dry mapped edge at '+z)
  assert(shoreGrade(west-0.85,z) < shore.water+0.32, 'steep west lip at '+z)
  assert(shoreGrade(east+0.85,z) < shore.water+0.32, 'steep east lip at '+z)
  assert(shoreGrade(westTrail(z),z) < shore.water+0.62, 'false bank below pavilion at '+z)
}
// A single contour drives the water hole, shallow field, plant sampling,
// map and the surrounding lake no-entry zone. The island has no pedestrian
// bridge; retain the water collider across it, rather than adding a phantom path.
near(shore.water, -1.274)
assert(island.length >= 120 && contour.holes.length === 1)
const islandHole = contour.holes[0].getPoints()
assert(islandHole.length >= island.length)
const field = getLakeShoreField().image
const bytes = field.data as Uint8Array
const depth = (x:number,z:number) => {
  const i=Math.min(field.width-1, Math.max(0, Math.floor((x-296)/32*field.width)))
  const j=Math.min(field.height-1, Math.max(0, Math.floor((z+76)/114*field.height)))
  return bytes[(j*field.width+i)*4]/255
}
for (const [i,[x,z]] of island.entries()) {
  assert(Math.abs(islandSignedDistance(x,z)) < 1e-6)
  assert(x > section(z,1)+1.9 && x < section(z,2)-1.9)
  assert(islandHole.some(p=>Math.hypot(p.x-x,p.y+z)<1e-6))
  assert(waterfrontColliders.some(b=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ))
  const a=i/island.length*Math.PI*2, r=islandRadialRadius(a)
  const at=(radius:number)=>[islet.x+radius*Math.cos(a),islet.z+radius*Math.sin(a)] as const
  assert(Math.abs(islandSurfaceOffset(x,z)-0.008)<1e-6)
  assert(islandSurfaceOffset(...at(r-0.55)) > 0.045)
  assert(islandSurfaceOffset(...at(r*0.38)) > 0.18 && islandSurfaceOffset(...at(r*0.38)) < 0.53)
  assert(islandSignedDistance(...at(r+0.24))<0 && islandSurfaceOffset(...at(r+0.24))<0)
  assert(depth(...at(r+0.22))<0.12, 'lake-depth shelf detached from island at '+a)
  assert(depth(...at(r+0.95))>0.1, 'island surround did not deepen away from the shore')
}
assert(islandSignedDistance(islet.x+1.48,islet.z+1.62)>1.0, 'leaning specimen too close to water')
assert(Math.abs(islandRadialRadius(0.35)-islandRadialRadius(-0.35))>0.45, 'symmetrical island outline')
console.log('PASS: Ruqin island shape, low relief, continuous wetted boundary and isolated shoreline.')
console.log('PASS: Ruqin stairs, retaining wall openings, approach grades and dorm courtyard paving.')
