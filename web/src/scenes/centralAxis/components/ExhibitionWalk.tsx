import { useMemo } from 'react'
import { Quaternion, Vector3 } from 'three'
import { exhibit, exhibitYaw, exhibitPoint, type Point } from '../../../config/sitePlan'
import { annexExhibitConnector, walkDisplayTotems, exhibitionLanternPositions } from '../../../config/zhijingOuter'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { ExhibitionBoard, ExhibitionLantern, ExhibitBrickBorder, exhibitionBorderTexture, exhibitionGraniteTexture, exhibitionLanternTexture, exhibitionPavingGeometry } from './ExhibitionFixtures'
import { ExhibitionPlanting } from './ExhibitionPlanting'

const { halfWidth, dx, dz } = exhibit
const length = Math.hypot(dx, dz)
const bedTrees: Plant[] = [
  [229.25, .12, -49.0, 7.3, 3.5, .6],
  [231.3, .12, -53.3, 6.8, 3.4, 2.1],
]
function buildWalkKit(){
  const k=new Kit()
  // Existing flush service covers, kept in their surveyed positions.
  for(const [u,v,w,d] of [[16.2,-.65,1.35,.88],[17.9,.45,.92,.72]] as const){
    const [x,z]=exhibitPoint(u,v)
    k.slab([x,z,w,d,exhibitYaw],'#6e716d',.162,.018)
    k.slab([x,z,w-.14,d-.14,exhibitYaw],'#898b86',.166,.014)
  }
  // Preserve the separate cross-lawn shortcut, distinct from the new north-facing T connection.
  const start=exhibitPoint(16.2,halfWidth+.1),end:Point=[222.2,-37.2]
  const sx=end[0]-start[0],sz=end[1]-start[1],len=Math.hypot(sx,sz),yaw=Math.atan2(-sz,sx)
  const x=(start[0]+end[0])/2,z=(start[1]+end[1])/2
  k.pave([x,z,len,1.38,yaw],'#6d706e',.156,.04)
  for(const side of [-1,1])k.slab([x+side*.72*Math.sin(yaw),z+side*.72*Math.cos(yaw),len,.1,yaw],'#9ea09b',.16,.04)
  return k
}
function SupportStakes(){
  const stakes=useMemo(()=>bedTrees.flatMap(([x,y,z],i)=>Array.from({length:3},(_,j)=>{
    const a=j*Math.PI*2/3+i*.7
    const base=new Vector3(x+.72*Math.cos(a),y,z+.72*Math.sin(a))
    const head=new Vector3(x+.13*Math.cos(a),y+1.9,z+.13*Math.sin(a))
    const mid=base.clone().add(head).multiplyScalar(.5)
    return {mid,length:base.distanceTo(head),rotation:new Quaternion().setFromUnitVectors(new Vector3(0,1,0),head.sub(base).normalize())}
  })),[])
  return <>{stakes.map((s,i)=><mesh key={i} position={s.mid} quaternion={s.rotation} castShadow receiveShadow><cylinderGeometry args={[.025,.035,s.length,8]} /><meshStandardMaterial color="#5b4939" roughness={.9}/></mesh>)}</>
}

export function ExhibitionWalk(){
  const k=useMemo(buildWalkKit,[])
  const granite=useMemo(exhibitionGraniteTexture,[])
  const brick=useMemo(exhibitionBorderTexture,[])
  const lantern=useMemo(exhibitionLanternTexture,[])
  const walkGeo=useMemo(()=>exhibitionPavingGeometry([
    [188,-34.01],[188,-28],[194.01,-28],exhibitPoint(length,halfWidth),exhibitPoint(length,-halfWidth),
  ],exhibitYaw,[exhibit.x,exhibit.z]),[])
  const {x,width,startZ,left,right}=annexExhibitConnector
  const southLeft:Point=[x-width/2,startZ],southRight:Point=[x+width/2,startZ]
  const connectorGeo=useMemo(()=>exhibitionPavingGeometry([southLeft,southRight,right,left],Math.PI/2,[x,startZ],.157),[])
  const uAtX=(px:number)=>(px-exhibit.x-halfWidth*Math.sin(exhibitYaw))/Math.cos(exhibitYaw)
  const u0=uAtX(left[0]),u1=uAtX(right[0])
  return <group name="exhibition-walk">
    <SiteKit kit={k}/>
    <mesh geometry={walkGeo} receiveShadow><meshStandardMaterial map={granite} roughness={.85} metalness={.01}/></mesh>
    <mesh geometry={connectorGeo} receiveShadow><meshStandardMaterial map={granite} roughness={.85} metalness={.01}/></mesh>
    {/* Brick strips follow the lawn edge, stopping at the open T-junction. */}
    <ExhibitBrickBorder start={exhibitPoint(.18,-halfWidth-.09)} end={exhibitPoint(length-.10,-halfWidth-.09)} texture={brick}/>
    <ExhibitBrickBorder start={exhibitPoint(.18,halfWidth+.09)} end={exhibitPoint(u0-.12,halfWidth+.09)} texture={brick}/>
    <ExhibitBrickBorder start={exhibitPoint(u1+.12,halfWidth+.09)} end={exhibitPoint(length-.10,halfWidth+.09)} texture={brick}/>
    <ExhibitBrickBorder start={[southLeft[0]-.095,southLeft[1]]} end={[left[0]-.095,left[1]+.05]} texture={brick}/>
    <ExhibitBrickBorder start={[southRight[0]+.095,southRight[1]]} end={[right[0]+.095,right[1]+.05]} texture={brick}/>
    <ExhibitionPlanting/>
    <TreeStand plants={bedTrees} range={210} species="Ash Small" limewash/>
    <SupportStakes/>
    {walkDisplayTotems.map((t,i)=><ExhibitionBoard key={i} {...t}/>)}
    {exhibitionLanternPositions.map((pos,i)=><ExhibitionLantern key={i} pos={pos} yaw={exhibitYaw} texture={lantern}/>)}
  </group>
}
