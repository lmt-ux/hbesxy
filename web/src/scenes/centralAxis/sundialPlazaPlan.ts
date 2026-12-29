import type { Footprint, Point } from '../../config/sitePlan'

export const sundialCenter:Point=[136,0]
export const dialRadius=10.75
export const dialDeckY=.155
export const dialGrassY=.14
export const dialPathY=.151
// Low stone rings around the monument, derived from the ground photographs.
export const sundialSteps=[{r:3.65,y:.278},{r:3.36,y:.40},{r:3.08,y:.522}] as const
export const shaftHeight=17.4
export const sundialLawn={west:99,east:173,north:-17.8,south:17.8,r:1.35}
export const sundialSpokes:{points:Point[];width:number}[]=[
 {points:[[136,-19.2],[136,19.2]],width:3.16},
 {points:[[98.55,-18.01],[173.45,18.01]],width:1.68},
 {points:[[98.55,18.01],[173.45,-18.01]],width:1.68},
]
export const sundialTrees:Point[]=[-1,1].flatMap(side=>
 [103,111,119,127,145,153,161,169].map(x=>[x,side*22] as Point))
export const sundialTreeBeds={rx:2.75,rz:1.56}
// Modest bollards stand beside paths, never in the walking strip. Place them
// from the same line equation as the diagonals rather than a separate grid.
export const sundialLamps:Point[]=[]
for(const a of [-1,1])for(const b of [-1,1]){
 const dx=37.45,dz=18.01,mag=Math.hypot(dx,dz)
 for(const t of [.32,.61,.86])sundialLamps.push([136+a*(dx*t-dz/mag*1.33),b*(dz*t+dx/mag*1.33)])
}
for(const s of [-1,1])for(const x of [119,153])sundialLamps.push([x,s*17.04])
// The former 8-by-8 square collider blocked the actual steps. Only the
// pillar and fixtures projecting into walking space should obstruct movement.
export const sundialObstacles:Footprint[]=[
 [136,0,1.96,2.84],
 ...sundialLamps.map(([x,z]):Footprint=>[x,z,.18,.18]),
 ...sundialTrees.map(([x,z]):Footprint=>[x,z,.38,.38]),
]
export function sundialRadiusAt(x:number,z:number){return Math.hypot(x-sundialCenter[0],z)}
export function sundialInLawn(x:number,z:number){
 const p=sundialLawn,dx=Math.max(p.west+p.r-x,0,x-p.east+p.r),dz=Math.max(p.north+p.r-z,0,z-p.south+p.r)
 return dx*dx+dz*dz<=p.r*p.r
}
const distanceToLine=(x:number,z:number,a:Point,b:Point)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],q=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)))
 return Math.hypot(x-a[0]-dx*q,z-a[1]-dz*q)
}
export function sundialWalk(x:number,z:number){
 const r=sundialRadiusAt(x,z)
 for(let i=sundialSteps.length-1;i>=0;i--)if(r<=sundialSteps[i].r)return sundialSteps[i].y
 if(r<=dialRadius)return dialDeckY
 if(sundialSpokes.some(({points,width})=>distanceToLine(x,z,points[0],points[1])<=width/2))return dialPathY
 if(sundialInLawn(x,z))return dialGrassY
 return undefined
}
