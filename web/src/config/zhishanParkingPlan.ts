import { local } from './planScale'
import type { Footprint } from './sitePlan'

// East of Zhishan H-wing. Looking south the teaching wall is on the right;
// the lane ends at the existing Z=89.2 rear road and plowed field. The
// X/Z survey is shared by the concrete, scooter stalls, planting and camera.
export const zhishanLane={ west:179.8,east:187.6,north:29.0,south:86.2,y:.12,bay:1.78 }
export const rearLane={west:95.2,east:196,north:86.2,south:92.2,parkingOuter:86.32,parkingInner:88.3}
export const zhishanBeds=[
 { west:175.65,east:179.54,north:29.82,south:35.75,top:.60,soil:.505 },
 { west:188.52,east:197.40,north:30.62,south:44.65,top:.63,soil:.52 },
] as const
export const zhishanPoolTrees=[
 [177.57,.505,32.4,7.1,4.4,1.4],
 [190.74,.52,33.0,7.4,4.05,3.7],[195.03,.52,33.35,6.2,3.7,4.9],
 [191.03,.52,38.01,7.7,4.4,1.3],[195.28,.52,39.08,6.9,4.1,2.7],
 [190.88,.52,42.36,6.4,3.75,5.8],[195.01,.52,42.12,7.3,4.05,7.6],
] as const
export type ZhishanBike={x:number;z:number;heading:number;seed:number;shared:boolean;cover:boolean;color:string}
const hash=(i:number)=>{const n=Math.sin(i*77.167+5.32)*43758.5453;return n-Math.floor(n)}
const colors=['#c9c6bd','#8b9096','#4d5472','#4a4949','#cab6ad','#4f8b9a','#b0bdc3']
const bikes:ZhishanBike[]=[]
const add=(x:number,z:number,heading:number,i:number)=>{
 const shared=hash(i+14)<.73
 let seed=i*13+17
 // Green shared step-through bikes carry blue quilted wind shields; private
 // scooters retain a wider color variety and occasional transparent rainhood.
 if(shared&&seed%4===2)seed++
 const color=shared?['#218d78','#259f86','#31928e','#2b9c76','#397f9c'][i%5]:colors[i%colors.length]
 bikes.push({x,z,heading:heading+(hash(i+109)<.16?Math.PI:0)+.15*Math.sin(i*1.9),seed,shared,cover:shared&&hash(i+32)>.14,color})
}
const lane=zhishanLane
for(const side of [-1,1]) {
 const bx=side<0?lane.west+lane.bay*.49:lane.east-lane.bay*.49
 const from=side<0?36.40:31.3
 let i=0
 for(let z=from;z<=83.45;z+=.91+(i++%3)*.055){
  if(Math.abs(z-57)<2.65||hash(i+side*81)>.93)continue
  add(bx+.065*Math.sin(i*1.9),z+.06*Math.sin(i*.71),side*Math.PI/2+.05*Math.sin(i*.4),i+(side<0?20:140))
 }
}
// Rear road stays single-side parking. Leave the entire corner and
// westbound traffic path unobstructed; begin at the original photo row.
let n=0
for(let x=118.1;x<=178.5;x+=.94){
 if(hash(n+222)>.72) {n++;continue}
 add(x+.055*Math.sin(n*1.89),87.28+.065*Math.cos(n),Math.PI+.06*Math.sin(n*.8),270+n++)
}
export const zhishanBikes:readonly ZhishanBike[]=bikes
export const zhishanParkingBarriers:Footprint[]=[
 ...zhishanBeds.map(b=>[(b.west+b.east)/2,(b.north+b.south)/2,b.east-b.west,b.south-b.north] as Footprint),
 ...bikes.map(b=>[b.x,b.z,local(.60),local(1.61),b.heading] as Footprint),
]
