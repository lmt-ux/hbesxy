import assert from 'node:assert/strict'
import {prunedRow,westLawnY,westVergeBack,avenueBikes,avenueLamps,bedBack,courtBank,bankY,northFenceZ,corridorEdges,corridorY,northWallZ,northWallTop,westCorridorTrunks} from '../src/config/northCurve'
import {terrainService as terrain} from '../src/service/terrainService'
import {EAST_CAMPUS_COLLIDERS as boxes} from '../src/scenes/eastCampus/eastCampus.config'
import {bounds,dorms,sceneDorms} from '../src/config/sitePlan'
import {eastDormWallSection,eastDormBankY,trackNorthAt} from '../src/config/eastDormPlan'
const bikeBounds=avenueBikes.flatMap(({x,z})=>bounds([x,z,.78,1.54]))
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const expectedEastWidth=(x:number)=>6.1-1.75*smooth(548,558,x)*(1-smooth(627,639,x))
let collisions=0,worstHeight=0,groundAbove=-Infinity,groundAt='',minTrack=Infinity,worstSlope=0,n=0,heightAt='',collAt=''
for(let x=467.2;x<=635;x+=.20){
 const e=corridorEdges(x),width=e.court-e.dorm
 if(x<533)assert(width>=5.85-1e-7 && width<=6.1+1e-7)
 else assert(Math.abs(width-expectedEastWidth(x))<1e-6)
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
const join=eastDormWallSection(550)
assert(Math.abs(join.top-northWallTop)<1e-8 && Math.abs(join.wallZ-northWallZ(550))<1e-8)
// 169s SUV/curb ratio and continuous toe wall estimated from the new video.
for(const [x,w] of [[548,7.32],[558,5.22],[600,5.22],[627,5.22],[639,7.32]]) {
 const e=corridorEdges(x);assert(Math.abs((e.court-e.dorm)*1.2-w)<1e-6)
}
assert(Math.abs(corridorY(639,(corridorEdges(639).dorm+corridorEdges(639).court)/2)-.126)<.02)
for(let x=550;x<=638;x+=.25){
 const s=eastDormWallSection(x),{court}=corridorEdges(x)
 assert(s.wallFront>=court+.05-1e-6)
 assert((s.crestY-s.top)/((s.crestZ-s.wallBack)*1.2)<=.76+1e-6)
 const n=Math.ceil((s.crestZ-s.wallBack)/.07)
 let prev=eastDormBankY(x,s.wallBack)
 for(let i=1;i<=n;i++){
  const z=s.wallBack+(s.crestZ-s.wallBack)*i/n,y=eastDormBankY(x,z)
  assert(Math.abs(y-prev)/((s.crestZ-s.wallBack)*1.2/n)<=.87+1e-5,'local bank too steep '+x+','+z)
  assert(terrain.getHeight(x,z)<=y+.002,'earth protrudes through lawn '+x+','+z)
  prev=y
 }

 if(x>=578)assert(Math.abs(s.top-s.road-.55)<.001)
}
assert(eastDormWallSection(556).top-eastDormWallSection(556).road<=1.30)
assert(eastDormWallSection(558).top-eastDormWallSection(558).road<=1.05)
assert(eastDormWallSection(638).top>eastDormWallSection(638).road+.5)
assert.equal(dorms[4][1]-dorms[4][3]/2,-103.5)
assert.deepEqual(dorms[4],[498,-96,64,15]);assert.deepEqual(dorms[8],[592,-96,64,16.75])
console.log(JSON.stringify({samples:n,collisions,collAt,worstHeight,heightAt,groundAbove,groundAt,worstSlope,minTrack,wallJoinZ:join.wallZ,wallJoinTop:join.top,trees:westCorridorTrunks.length},null,2))
assert.equal(collisions,0);assert(worstHeight<.002);assert(groundAbove<-.002);assert(minTrack>=.849);assert(worstSlope<.06)
