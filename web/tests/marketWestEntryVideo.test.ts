
import assert from 'node:assert/strict';
import {Matrix4} from 'three';
import {marketParking,entryStoneTreads} from '../src/scenes/shuangzhiAvenue/components/MarketWalk';
import {terrainService} from '../src/service/terrainService';
import {entry,entryRise,northPath,shopLane,shopDeck,aisleY} from '../src/config/marketPlan';
import {SHUANGZHI_COLLIDERS} from '../src/scenes/shuangzhiAvenue/shuangzhiAvenue.config';
import {modelSolids} from '../src/service/modelCollision';
import {vehicleSolids,registerVisualEntities} from '../src/service/physicalEntityCollision';
import {scooterModels} from '../src/engine/components/scooterGeometry';
import {registerSolids,walkMoveWithFoot,blocked} from '../src/service/walkCollision';
import {CAMERA_CONFIG} from '../src/config/campusConfig';
const m=new Matrix4().makeScale(1.2,1,1.2),walk=terrainService.getWalkHeight.bind(terrainService),boxes=SHUANGZHI_COLLIDERS;
const regs=[registerSolids(modelSolids(marketParking.pieces,m),true),registerSolids(marketParking.pieces.solids)];
for(const type of Object.keys(marketParking.vehicles))regs.push(registerVisualEntities(vehicleSolids(marketParking.vehicles[type],scooterModels[type].near,m)))
const near=(a,b,tol=.0001)=>assert(Math.abs(a-b)<tol,a+" vs "+b)
let maxStep=0,steps=[]
for(let i=0;i<entry.count;i++){const x=entry.foot+(i+.5)*entry.run,y=walk(x,entry.z);near(y,shopLane+(i+1)*entryRise);steps.push(y)}
near(walk(entry.landingEnd-.025,entry.z),.524);near(walk(entry.landingEnd+.055,entry.z),shopDeck)
// Exact rendered Granite top planes plus supporting slab inset 2mm, not an
// extra level or coincident duplicate surface.
assert.equal(entryStoneTreads.length,4)
for(const t of entryStoneTreads){
 const [x,z,w,d]=t.area;near(t.y,walk(x,z))
 const cap=marketParking.pieces.boxes.find(p=>p[6]==='#c7c3ba'&&Math.abs(p[0]-x)<1e-5&&Math.abs(p[2]-z)<1e-5&&Math.abs(p[3]-w)<1e-5)
 assert(cap);near(cap[1]+cap[4]/2,t.y-.002)
}
const ramp=marketParking.pieces.boxes.find(p=>p[6]==='#aba89f'&&Math.abs(p[2]-entry.z)<1e-5)
assert(ramp)
const oy=ramp[1]+Math.cos(ramp[9]??0)*ramp[4]/2
near(oy,(shopDeck+aisleY)/2-.002)

near(walk(northPath.east,entry.z),shopDeck);near(walk(northPath.end,entry.z),aisleY)

const route=[[203.4,-148.9],[220.85,-148.9],[221.1,-148.22],[224,-148.22],[224,-147.5]]
assert(blocked(222.09,-149.1,walk(222.09,-149.1),boxes),'real arch pier must remain blocked')
for(const rows of [route,route.slice().reverse()]){
 let [x,z]=rows[0],y=walk(x,z)
 assert(!blocked(x,z,y,boxes),'start blocked '+x+','+z)
 for(const [ux,uz] of rows.slice(1)){
  const xa=x,za=z,n=Math.ceil(Math.hypot(ux-xa,uz-za)/.035)
  for(let j=1;j<=n;j++){
   const u=xa+(ux-xa)*j/n,v=za+(uz-za)*j/n,gy=walk(u,v,y+CAMERA_CONFIG.eyeHeight)
   maxStep=Math.max(maxStep,Math.abs(gy-y))
   const [rx,rz,h]=walkMoveWithFoot(x,z,u-x,v-z,y+CAMERA_CONFIG.eyeHeight,boxes,walk)
   assert(Math.abs(rx-u)<.001&&Math.abs(rz-v)<.001,'blocked '+x+','+z+' -> '+u+','+v+' y '+y+' to '+h)
   near(h,gy);x=rx;z=rz;y=h
  }
 }
}
for(const [x,z] of [[204.98,-147.21],[204.98,-146.3],[217.3,-151.58],[218.64,-151.58]])assert(blocked(x,z,walk(x,z),boxes),'parked real scooter lacks collision '+x+','+z)
for(const [x,z] of [[208.56,-148.92],[215.90,-149.03],[217.96,-149.18]])assert(!blocked(x,z,walk(x,z),boxes),'flat manhole obstructs walkway')
regs.forEach(f=>f())
console.log('PASS exact entry levels, 2-way dynamic real exterior entrance and slope, new parked vehicle collisions, flush utility lids',{steps,maxStep,endpoint:walk(221.6,-148.9)})
