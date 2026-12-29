import { deckX, decks, deckHalf, deckHalfAt, section } from './lakePlan'
import type { Point } from './sitePlan'

// The road runs along +Z. In the pan from the dorm walk towards the water
// (0–5 s), the bench connects the two southern piers, beside the tree bed.
// Horizontal distances are plan units, elevations are metres.
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
// Align both pier rows with the dorm walk and preserve the road-side setback.
const x=334.27,z=-82.18,y=.205,yaw=0,halfWidth=2.12,halfDepth=2.42
const co=Math.cos(yaw),si=Math.sin(yaw)
export function pavilionPoint(u:number,v:number):Point{
  return [x+co*u+si*v,z-si*u+co*v]
}
export function pavilionLocal(px:number,pz:number):Point{
  const a=px-x,b=pz-z
  return [co*a-si*b,si*a+co*b]
}
const platform:Point[]=[pavilionPoint(-halfWidth,-halfDepth),pavilionPoint(halfWidth,-halfDepth),
  pavilionPoint(halfWidth,halfDepth),pavilionPoint(-halfWidth,halfDepth)]
export const northPavilion={x,z,y,yaw,halfWidth,halfDepth,
  minX:Math.min(...platform.map(v=>v[0])),maxX:Math.max(...platform.map(v=>v[0])),
  minZ:Math.min(...platform.map(v=>v[1])),maxZ:Math.max(...platform.map(v=>v[1]))} as const
export const northPavilionWalk={minX:337.75,maxX:340.82,minZ:-90.8,maxZ:-51.7} as const
const w=northPavilionWalk
export const pavilionPlatform:Point[][]=[platform]
// Follow the curb to the back of the road-side pair, keeping the tree bed
// clear of the opening between the north and south rows.
export const pavilionBedStart=platform[2][1]-.12
export const pavilionTrees={
  wishing:{x:w.minX-1.06,z:pavilionBedStart+1.24},
  willow:{x:329.3,z:-76.8},
} as const
export const pavilionForecourt:Point[][]=[[platform[1],[w.minX,platform[1][1]],[w.minX,pavilionBedStart],[platform[2][0],pavilionBedStart]]]
export const pavilionNorthApron:Point[][]=[[platform[3],[330,platform[3][1]],[330,w.minZ],
  [w.minX,w.minZ],[w.minX,platform[1][1]],platform[1],platform[0]]]
export const pavilionRoad:Point[][]=[[[w.minX,w.minZ],[w.maxX,w.minZ],[w.maxX,w.maxZ],[w.minX,w.maxZ]]]
// A straight, nearly level concrete walk hugs the dorm's west verge.
export function pavilionWalkY(v:number){
  return .12-.10*clamp((v+81)/14)
}
const d=decks[0]
// The path starts on the lake side of the bin, leaving grass behind the seat.
export const pavilionBridgeJoin={north:platform[3][1]-.1,south:d.from,x:deckX(d,d.from),half:deckHalf} as const
const knots=[[pavilionBridgeJoin.north,331.38],[-76.9,331.16],[-73.6,330.48],[-71.15,330.05],[-68.5,328.0],[d.from,deckX(d,d.from)]] as const
export function pavilionJoinX(v:number){
  for(let i=1;i<knots.length;i++){
    const [a,c]=knots[i-1],[b,e]=knots[i]
    if(v<=b){
      const t=clamp((v-a)/(b-a)),t2=t*t,t3=t2*t
      const prior=knots[Math.max(0,i-2)],next=knots[Math.min(knots.length-1,i+1)]
      const m0=(e-prior[1])/(b-prior[0])
      const m1=i===knots.length-1?(deckX(d,d.from+.025)-deckX(d,d.from))/.025:(next[1]-c)/(next[0]-a)
      return (2*t3-3*t2+1)*c+(t3-2*t2+t)*(b-a)*m0+(-2*t3+3*t2)*e+(t3-t2)*(b-a)*m1
    }
  }
  return knots[knots.length-1][1]
}
const junctionBlend=pavilionBridgeJoin.south-.70
export function pavilionJoinHalf(v:number){
  const a=Math.max(pavilionBridgeJoin.north,v-.025),b=Math.min(pavilionBridgeJoin.south,v+.025)
  if(b-a<.0001)return deckHalfAt(d,d.from)
  const f=smooth(junctionBlend,pavilionBridgeJoin.south,v)
  return pavilionBridgeJoin.half*Math.hypot(1,(pavilionJoinX(b)-pavilionJoinX(a))/(b-a))*(1-f)+deckHalfAt(d,d.from)*f
}
export function pavilionJoinY(v:number){
  const start=pavilionBridgeJoin.north+.76
  const t=clamp((v-start)/(pavilionBridgeJoin.south-start))
  return y+(-1.06-y)*t
}
const joinEdge=(s:number,off=0)=>Array.from({length:111},(_,i):Point=>{
  // Join the existing bridge at the identical end cross section.
  const v=pavilionBridgeJoin.north+(pavilionBridgeJoin.south-pavilionBridgeJoin.north)*i/110
  return [pavilionJoinX(v)+s*(pavilionJoinHalf(v)-off),v]
})
export const pavilionJoinPlan:Point[][]=[[...joinEdge(-1),...joinEdge(1).reverse()]]
export const pavilionJoinCore:Point[][]=[[...joinEdge(-1,.16),...joinEdge(1,.16).reverse()]]
export const pavilionBay={u:1.28,v:1.52} as const
export const pavilionPierOffset:Point[]=[-pavilionBay.u,pavilionBay.u].flatMap(u=>
  [[u,-pavilionBay.v],[u,pavilionBay.v]] as Point[])
export const pavilionPierCenters:Point[]=pavilionPierOffset.map(([u,v])=>pavilionPoint(u,v))
export const pavilionBaseSize={width:.82,depth:1.43} as const
export const pavilionFurniture={
  bench:{u:0,v:1.88,width:1.60,depth:.49},
  desk:{u:0,v:1.22,width:1.05,depth:.36},
  bin:{u:-1.9,v:1.56,width:.41,depth:.92},
  lamp:{u:-.51,v:2.78,width:.14,depth:.14},
} as const
export const pavilionWalkCut:Point[][][]=[pavilionPlatform,pavilionForecourt,pavilionNorthApron,pavilionRoad,pavilionJoinPlan]
function inside(px:number,pz:number,poly:Point[]){
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[c,d]=poly[j]
    if((b>pz)!==(d>pz) && px<(c-a)*(pz-b)/(d-b)+a)hit=!hit
  }
  return hit
}
function sdist(px:number,pz:number,poly:Point[]){
  let dist=Infinity
  for(let i=0;i<poly.length;i++){
    const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length],dx=c-a,dz=d-b
    const t=clamp(((px-a)*dx+(pz-b)*dz)/(dx*dx+dz*dz))
    dist=Math.min(dist,Math.hypot(px-a-t*dx,pz-b-t*dz))
  }
  return inside(px,pz,poly)?dist:-dist
}
export function northPavilionFloor(px:number,pz:number){
  const [u,v]=pavilionLocal(px,pz)
  if((Math.abs(u)<=halfWidth&&Math.abs(v)<=halfDepth)||inside(px,pz,pavilionForecourt[0])||inside(px,pz,pavilionNorthApron[0]))return y
  // The existing DormLakeApproach lane owns its grade and collision.
  const j=pavilionBridgeJoin
  if(pz>=j.north&&pz<=j.south&&Math.abs(px-pavilionJoinX(pz))<=pavilionJoinHalf(pz))return pavilionJoinY(pz)
  return undefined
}
// Correct this dry strip only: old lake outline, L-stair geometry and main
// water level remain untouched. The path merges into the grade, not a trench.
export function pavilionDryGrade(px:number,pz:number,old:number){
  if(px<323||px>=w.minX||pz<-91.8||pz>-51.0)return old
  let h=old
  const raise=(s:number,target:number)=>{const q=smooth(-.52,.05,s); if(q>0)h+=(target-h)*q}
  const j=pavilionBridgeJoin
  if(pz>=j.north-.55&&pz<=j.south+.4){
    const v=Math.min(j.south,Math.max(j.north,pz))
    const edge=pavilionJoinHalf(v)-Math.abs(px-pavilionJoinX(v))
    const side=Math.min(edge,pz-j.north,j.south-pz)
    raise(side,pavilionJoinY(v)-.15)
  }
  raise(sdist(px,pz,platform),y-.145)
  raise(sdist(px,pz,pavilionForecourt[0]),y-.145)
  raise(sdist(px,pz,pavilionNorthApron[0]),y-.145)
  // Low dry-bank grass knoll beside the bridge entry and clipped tree.
  // Fade to zero at the actual water contour and stay below the deck.
  if(pz>-67.4&&pz<-58.5&&px>section(pz,2)+.38){
    const q=smooth(.38,1.02,px-section(pz,2))
      *Math.exp(-((px-323.83)**2/2.25+(pz+62.0)**2/8.0))
    h+=.21*q
  }
  return h
}
