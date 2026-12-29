import assert from 'node:assert/strict'
import {prunedRow,westLawnY,westVergeBack,avenueBikes,avenueLamps,bedBack,courtBank,bankY,northFenceZ,corridorEdges,corridorY,northWallZ,northWallTop,westCorridorTrunks} from '../src/config/northCurve'
import {terrainService as terrain} from '../src/service/terrainService'
import {EAST_CAMPUS_COLLIDERS as boxes} from '../src/scenes/eastCampus/eastCampus.config'
import {bounds,dorms,sceneDorms} from '../src/config/sitePlan'
import {eastDormWallSection,trackNorthAt} from '../src/config/eastDormPlan'
const bikeBounds=avenueBikes.flatMap(({x,z})=>bounds([x,z,.78,1.54]))
let collisions=0,worstHeight=0,groundAbove=-Infinity,groundAt='',minTrack=Infinity,worstSlope=0,n=0,heightAt='',collAt=''
for(let x=467.2;x<=635;x+=.20){
 const e=corridorEdges(x),width=e.court-e.dorm
 assert(width>=(x<533?5.85:6.10)-1e-7 && width<=6.1+1e-7)
 if(x>=477&&x<=519){
  assert(Math.abs(width-5.85)<1e-6)
  assert(bedBack(x)-e.court>1.2 && e.dorm-westVergeBack(x)>3.8)
 }
 if(Number.isFinite(trackNorthAt(x)))minTrack=Math.min(minTrack,trackNorthAt(x)-e.court)
 for(const offset of [.33,.65,1.2,2.2,3.05,4.2,5.45,5.77]){
  const u=offset/6.1,z=e.dorm+u*width,y=corridorY(x,z)
  const hit=boxes.find(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ)
  // Only the two parked bikes may occupy the curb lane.
  const parked=bikeBounds.some(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ)
  if(parked)assert(hit && z<e.dorm+1.84 && e.court-z>4.0)
  else if(hit){collisions++;if(!collAt)collAt=JSON.stringify({x,z,hit})}
  const err=Math.abs(terrain.getWalkHeight(x,z)-y)
  if(err>worstHeight){worstHeight=err;heightAt=JSON.stringify({x,z})}
  const buried=terrain.getHeight(x,z)-y
  if(buried>groundAbove){groundAbove=buried;groundAt=JSON.stringify({x,z})}
  const next=corridorEdges(x+.1)
  worstSlope=Math.max(worstSlope,Math.abs(corridorY(x+.1,next.dorm+u*(next.court-next.dorm))-y)/.1)
  n++
 }
}
for(const b of [...avenueBikes,...avenueLamps])
 assert(boxes.some(q=>b.x>q.minX&&b.x<q.maxX&&b.z>q.minZ&&b.z<q.maxZ))
for(let x=courtBank.start;x<=courtBank.end;x+=.1){
 assert(northFenceZ(x)>courtBank.crest && northFenceZ(x)<-78.55)
 for(let z=courtBank.toe;z<courtBank.crest;z+=.05){
  assert(terrain.getHeight(x,z)<bankY(x,z)-.09)
  assert(Math.abs(terrain.getWalkHeight(x,z)-bankY(x,z))<.002)
 }
}
// Keep the mapped courtyard face and clear the space between the two
// planted rows. The previous building collider occupied most of this lawn.
const [,center,,depth]=sceneDorms[4]
assert.equal(center-depth/2,-103.5)
assert.equal(center+depth/2,westVergeBack(498))
for(const [x,z] of prunedRow){
 const {dorm}=corridorEdges(x)
 assert(z>westVergeBack(x)+.55 && z<dorm-2)
 assert(westLawnY(x,z)-corridorY(x,dorm)>.58)
 assert(boxes.some(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ))
}
for(let x=470;x<529;x+=.25) {
 const z=westVergeBack(x)+1.7
 assert(!boxes.some(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ))
 assert(Math.abs(terrain.getWalkHeight(x,z)-westLawnY(x,z))<.002)
}
for(const edge of Object.values(courtBank))assert.equal(Math.fround(edge),edge)
const join=eastDormWallSection(556)
assert(Math.abs(join.top-northWallTop)<1e-8 && Math.abs(join.wallZ-northWallZ(556))<1e-8)
assert.equal(dorms[4][1]-dorms[4][3]/2,-103.5)
assert.deepEqual(dorms[4],[498,-96,64,15]);assert.deepEqual(dorms[8],[592,-96,64,16.75])
console.log(JSON.stringify({samples:n,collisions,collAt,worstHeight,heightAt,groundAbove,groundAt,worstSlope,minTrack,wallJoinZ:join.wallZ,wallJoinTop:join.top,trees:westCorridorTrunks.length},null,2))
assert.equal(collisions,0);assert(worstHeight<.002);assert(groundAbove<-.002);assert(minTrack>=.849);assert(worstSlope<.06)
