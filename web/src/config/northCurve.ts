// Chongde South Road: one plan shared by surface, walking datum and planting.
// Plan units are horizontal (1 = 1.2 m); elevations are metres.
import { local } from './planScale'
import type { Footprint } from './sitePlan'
const WALL_Z = -80.52
const smooth = (lo: number, hi: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)))
  return t*t*(3-2*t)
}
const mix = (a:number,b:number,t:number) => a+(b-a)*t
const cornerBow = (x:number) => 1.58*(x<478?smooth(454,478,x):1-smooth(478,612,x))
// The rubble face stops short of the stairs. The fence continues along the
// crest of the open-cell revetment (eastbound footage, 00:17).
// These breaks also go through Float32 terrain attributes. Keep their exact
// binary representation so the first column stays inside the terrain cut.
export const courtBank={start:506.625,end:523.125,toe:-80.3125,crest:-78.75}
export function onCourtBank(x:number){return x>=courtBank.start && x<=courtBank.end}
export function northWallZ(x:number) {
  if(x<467.2)return WALL_Z-cornerBow(x)
  // Ease the stone face away from the west junction early enough to keep
  // the widened curb and the first street tree clear of the masonry.
  const wall=mix(WALL_Z-cornerBow(467.2),-79.35,smooth(467.2,478,x))
  return mix(wall-.50*smooth(514,524,x),courtBank.toe+.30,smooth(497,courtBank.start,x)*(1-smooth(courtBank.end,530,x)))
}
export function northWallBow(x:number) {return WALL_Z-northWallZ(x)}
export function northFenceZ(x:number) {return mix(northWallZ(x)+.63,courtBank.crest+.05,smooth(496,courtBank.start,x)*(1-smooth(courtBank.end,530,x)))}
export function northHedgeZ(x:number) {return northWallZ(x)-0.49}
export const northWallTop=3.78
// The 169s low shoulder begins opposite the east dorm junction. Keep the western
// stone retaining face/fence and stair assembly; its eastern end is the wall join.
export const eastWallJoinX=550
// Expansion cannot cut into the northern turn of the 400m track. Use a soft
// minimum for a continuously tangent alignment instead of a piecewise kink.
const radius=local(36.5+8*1.22), trackCZ=-6-local(200-Math.PI*36.8)/2
// Keep the mapped #4 dorm footprint and courtyard entry untouched. Steer the
// frontage toward the available court margin; ease back before the stadium
// stair foot rather than narrowing the stair or moving the athletics track.
export function corridorEdges(x:number) {
  let court=mix(-81.95,-77.4,smooth(537,584,x))
  const dx=x-560
  if(Math.abs(dx)<radius){
    const edge=trackCZ-Math.sqrt(radius*radius-dx*dx)-0.85
    const h=Math.max(0,0.50-Math.abs(court-edge))
    court=Math.min(court,edge)-h*h/2
  }
  court=mix(court,-81.35,smooth(621,639,x))
  const straight=smooth(467.2,477,x)*(1-smooth(519,533,x))
  // Around 3.8 scooter lengths between curbs in the last eastbound frame.
  // Allow 7.02 m of paving plus the grass verges, preserving both tie-ins.
  const surveyedDorm=mix(court-6.10,-87.38,straight), surveyedCourt=mix(court,-81.53,straight)
  // 169s SUV width against both kerbs estimates 4.7–5.3 m beyond the branch.
  // Retain the #8 dorm edge and western 7.32m frontage; recover a grass shoulder
  // only on the athletics side, then join the east perimeter at its old datum.
  const narrowed=1.75*smooth(548,558,x)*(1-smooth(627,639,x))
  return {dorm:surveyedDorm, court:surveyedCourt-narrowed}
}
export function northRoadEdge(x:number) {
  if(x<454||x>639)return -81.35
  if(x<467.2)return WALL_Z-cornerBow(x)-.67
  return corridorEdges(x).court
}
export function chongdeSouthGrade(x:number) {
  if(x<=468)return .94
  if(x<523)return mix(.94,.6,(x-468)/55)
  if(x<=536)return .6
  return mix(.6,.3,Math.min(1,(x-536)/88))
}
export function corridorY(x:number,z:number) {
  const {dorm,court}=corridorEdges(x)
  const u=Math.max(0,Math.min(1,(z-dorm)/(court-dorm)))
  const crown=0.018*4*u*(1-u)*smooth(467.2,472,x)*(1-smooth(628,639,x))
  return mix(chongdeSouthGrade(x)+.161,.126,smooth(624,638.8,x))+crown
}
// 1.5-m walk beyond the dorm court entrance, always clear of #8's facade.
export function eastWalkWidth(x:number){
  return 1.25*smooth(554.5,557.5,x)*(1-smooth(627,632,x))
}

// Preserve the mapped courtyard entrance line, fitting just the street
// elevation to the two planted rows in the 00:10 side view.
export const dormFourFace=-91.25
export const dormFourRise=1.08
export function dormFourFootprint([x,z,w,d]:Footprint):Footprint {
 const north=z-d/2
 return [x,(north+dormFourFace)/2,w,dormFourFace-north]
}
export function westVergeBack(x:number) {return mix(dormFourFace,-90.75,smooth(530,537,x))}
const clamp=(t:number)=>Math.max(0,Math.min(1,t))
export function westLawnY(x:number,z:number) {
 const d=corridorEdges(x).dorm, t=clamp((d-z)/(d-westVergeBack(x)))
 // Low shoulder, mown bank, then a level shelf under the pollarded row.
 const base=corridorY(x,d)+.065
 const shelf=2.11+.018*Math.sin(x*.26)
 const fade=smooth(467.2,469.8,x)*(1-smooth(529.6,535,x))
 return mix(base,mix(base,shelf,fade),smooth(.18,.64,t))
}
export function bedBack(x:number){return onCourtBank(x)?courtBank.toe:northWallZ(x)-.205}
export function courtBedY(x:number,z:number) {
 const c=corridorEdges(x).court, t=clamp((z-c)/Math.max(.3,bedBack(x)-c))
 return corridorY(x,c)+.082+.075*t
}
export function bankY(x:number,z:number){
 const {toe,crest}=courtBank
 return mix(courtBedY(x,toe),3.72,clamp((z-toe)/(crest-toe)))
}
export const avenueLamps=[476.8,491.9,506.8,522.5].map(x=>({x,z:corridorEdges(x).dorm-.29}))
export const avenueBikes=[
 {x:513.75,yaw:Math.PI-.12,seed:8,color:'#394853'},
 {x:514.88,yaw:Math.PI+.16,seed:13,color:'#952f26'},
 {x:516.04,yaw:Math.PI-.13,seed:18,color:'#eee6d0'},
 {x:517.22,yaw:Math.PI+.19,seed:25,color:'#313b42'},
 {x:518.38,yaw:Math.PI-.17,seed:21,color:'#c8c6bb'},
].map(b=>{const z=corridorEdges(b.x).dorm+.81;return {...b,z,y:corridorY(b.x,z)}})
export const avenueHydrant={x:512.3,z:corridorEdges(512.3).dorm-.48}
export const prunedRow=Array.from({length:20},(_,i)=>[469.7+2.64*i,dormFourFace+1.22+.045*Math.sin(i)] as const)
export const westCorridorTrunks: [number,number][]=[]
for(const x of [473,480.6,488.1,495.7,503.4,510.2,518.8,526.3,534.7]){
 const d=corridorEdges(x).dorm,room=d-westVergeBack(x)
 if(room>.78)westCorridorTrunks.push([x,d-Math.min(room*.40,1.36+.12*Math.sin(x*.88))])
}
for(const x of [474.4,481.7,489,496.3,503.7,511,518.3,538.1,545.6]){
 const {court}=corridorEdges(x)
 const width=bedBack(x)-court
 if(width>.95)westCorridorTrunks.push([x,court+Math.min(.83+.07*Math.cos(x),width*.52)])
}
export function westCorridorWalk(x:number,z:number):number|undefined {
 if(x<467.2||x>639)return
 const {dorm,court}=corridorEdges(x)
 if(z>=dorm&&z<=court)return corridorY(x,z)
 if(x>=556&&x<=632&&z<dorm&&z>=dorm-eastWalkWidth(x))return corridorY(x,dorm)+.093
 if(x<=542.15&&z<dorm&&z>=westVergeBack(x))return westLawnY(x,z)
 if(onCourtBank(x)&&z>=courtBank.toe&&z<=courtBank.crest)return bankY(x,z)
 if(x<eastWallJoinX&&(x<523.4||x>534.6)&&z>court&&z<northWallZ(x))return courtBedY(x,z)
 if(x>=523.4&&x<=534.6&&z>court&&z< -81.2)return corridorY(x,court)+(0.72-corridorY(x,court))*clamp((z-court)/(-81.2-court))
}
export const westCorridorObstacles:[number,number,number,number][]=
 westCorridorTrunks.map(([x,z])=>[x,z,.30,.30])
westCorridorObstacles.push([avenueHydrant.x,avenueHydrant.z,.25,.25])
for(const [x,z] of prunedRow)westCorridorObstacles.push([x,z,.11,.11])
for(const {x,z} of avenueLamps)westCorridorObstacles.push([x,z,.17,.17])
for(const {x,z} of avenueBikes)westCorridorObstacles.push([x,z,.78,1.54])
const {start,end,toe,crest}=courtBank
westCorridorObstacles.push([(start+end)/2,(toe+crest)/2,end-start,crest-toe])
for(const [a,b] of [[467.2,start],[534.5,eastWallJoinX]]){
 const n=Math.ceil((b-a)/1.5)
 for(let i=0;i<n;i++){const x=a+(i+.5)*(b-a)/n
 westCorridorObstacles.push([x,northWallZ(x),(b-a)/n+.025,.54])}
}
