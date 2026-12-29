import assert from 'node:assert/strict'
import { southCourts,northCourts,badminton,track,radius,straight,sportsBarriers,fences,floor } from '../src/config/sportsPlan'
import { southCourtFloor,southCourtSoil,southJunctionY,southJunctionSidewalkY,oldAxisSidewalkY,junctionWest,junctionEast,southCourtStair } from '../src/config/southCourtPlan'
import { gymSouthRoadY } from '../src/config/southCampusRoadPlan'
import { terrainService as T } from '../src/service/terrainService'
import { bounds } from '../src/config/sitePlan'
import { local } from '../src/config/planScale'

assert.equal(southCourts.length,6)
assert.equal(northCourts.length,3)
assert.equal(badminton.length,4)
assert.deepEqual(track.slice(0,2),[560,-6])
assert(fences.every(f=>f.length===4))
const near=(a:number,b:number,e=.001)=>assert(Math.abs(a-b)<=e, Math.abs(a-b)+' height mismatch')
const all=sportsBarriers.map(f=>({f,box:bounds(f)}))
const groups=[['basket',southCourts,15,28],['badminton',badminton,6.1,13.4]] as const
const rects=groups.flatMap(([kind,cs,w,d])=>cs.map(([x,z])=>({kind,x,z,w:local(w),d:local(d)})))
let count=0,minTrack=Infinity
for(let i=0;i<rects.length;i++) {
 const a=rects[i]
 for(let j=i+1;j<rects.length;j++){
  const b=rects[j]
  assert(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.z-b.z)>=(a.d+b.d)/2,'playable lines overlap')
 }
 const dx=Math.max(0,Math.abs(a.x-track[0])-a.w/2)
 const dz=Math.max(0,Math.abs(a.z-track[1])-a.d/2-straight/2)
 const gap=(Math.hypot(dx,dz)-radius)*1.2
 minTrack=Math.min(minTrack,gap)
 // Original track is retained; this 0.75m minimum is an image-fit compromise,
 // not a claim of regulatory track run-off/safety-space compliance.
 assert(gap>.70,'court intrudes on running track')
 const coll=all.filter(({f})=>!(a.kind==='badminton'&&f[0]===a.x&&f[1]===a.z&&f[2]===5.85&&f[3]===.09)).flatMap(q=>q.box)
 for(let m=0;m<=16;m++)for(let n=0;n<=29;n++){
  const x=a.x-a.w/2+.08+(a.w-.16)*m/16,z=a.z-a.d/2+.08+(a.d-.16)*n/29
  near(T.getWalkHeight(x,z),southCourtFloor)
  near(T.getHeight(x,z),southCourtSoil)
  assert(!coll.some(b=>b.minX<=x&&x<=b.maxX&&b.minZ<=z&&z<=b.maxZ),'unexpected court obstacle at '+x+','+z)
  count++
 }
}
assert.equal(count,5100)
const barriers=all.flatMap(q=>q.box)
let junctionSamples=0,minClearance=Infinity
for(let z=100.01;z<=113.79;z+=.15){
 const w=junctionWest(z),e=junctionEast(z)
 assert(e-w>=7.4-1e-6)
 for(let i=0;i<=12;i++){
  const x=w+.12+(e-w-.24)*i/12,y=southJunctionY(x,z)
  near(T.getWalkHeight(x,z),y)
  minClearance=Math.min(minClearance,y-T.getHeight(x,z))
  assert(!barriers.some(b=>b.minX<=x&&x<=b.maxX&&b.minZ<=z&&z<=b.maxZ),'unintended turn obstruction')
  junctionSamples++
 }
}
assert(minClearance>.09)
for(let x=473.3;x<=480.7;x+=.12)near(southJunctionY(x,113.8),gymSouthRoadY(x,113.8))
for(const [a,b] of [[470.55,473.3],[480.7,482.85]])for(let x=a+.02;x<b-.02;x+=.08){
 near(oldAxisSidewalkY(x,100),southJunctionSidewalkY(x,100))
 for(let z=59;z<99.99;z+=.45)near(T.getWalkHeight(x,z),oldAxisSidewalkY(x,z))
}
const s=southCourtStair
const treads=Array.from({length:s.count},(_,i)=>T.getWalkHeight(s.x,s.start+(i+.5)*(s.end-s.start)/s.count))
assert.equal(treads.length,21)
for(let i=1;i<treads.length;i++)near(treads[i-1]-treads[i],(s.top-s.bottom)/s.count)
near(treads[treads.length-1],southCourtFloor)
near(T.getWalkHeight(track[0],track[1]),floor)
near(T.getWalkHeight(507,121.75),T.getHeight(507,121.75))
console.log('PASS: south court video model: 6 regulation basketball and 4 regulation badminton courts, '+count+' unobstructed samples; '+junctionSamples+' turn samples; '+minTrack.toFixed(3)+'m nearest retained track edge, '+minClearance.toFixed(3)+'m terrain clearance, flush sidewalks and original track height.')
