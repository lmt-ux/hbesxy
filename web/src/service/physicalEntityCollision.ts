import { Box3, Matrix4, Object3D, Vector3 } from 'three'
import { local, metresPerUnit } from '../config/planScale'
import type { Vehicle, VehicleModel } from '../engine/components/vehicleGeometry'
import type { Plant } from '../engine/components/TreeStand'
import { registerSolids, type Solid } from './walkCollision'

// Convert the actual local box through the rendered world matrix back to
// survey plan units. The horizontal heading, independent Y and an oriented
// footprint are kept; a rotated car must not become a giant world AABB.
export function solidFromWorldBounds(bounds:Box3,world:Matrix4):Solid {
 const mid=bounds.getCenter(new Vector3()), size=bounds.getSize(new Vector3())
 const m=new Matrix4().makeScale(1/metresPerUnit,1,1/metresPerUnit)
  .multiply(world).multiply(new Matrix4().makeTranslation(mid.x,mid.y,mid.z))
  .multiply(new Matrix4().makeScale(size.x,size.y,size.z)).elements
 const yaw=Math.atan2(-m[2],m[0]),c=Math.cos(yaw),s=Math.sin(yaw)
 const span=(u:number,v:number)=>
  Math.abs(m[0]*u+m[2]*v)+Math.abs(m[4]*u+m[6]*v)+Math.abs(m[8]*u+m[10]*v)
 const height=Math.abs(m[1])+Math.abs(m[5])+Math.abs(m[9])
 return {area:[m[12],m[14],span(c,-s),span(s,c),yaw],base:m[13]-height/2,height}
}
// The renderer and collision fixture use EXACTLY the same instance pose.
export function setVehiclePose(pose:Object3D,v:Vehicle,i:number,lengthVariation:number){
 pose.position.set(v.x,v.y,v.z)
 pose.rotation.set(0,v.yaw,0)
 pose.scale.set(local(1),1,local(1+(i%3-1)*lengthVariation))
 pose.updateMatrix()
 return pose.matrix
}
export function vehicleSolids(items:Vehicle[],model:VehicleModel,parentWorld:Matrix4,lengthVariation=0):Solid[]{
 model.body.computeBoundingBox();model.trim.computeBoundingBox()
 if(!model.body.boundingBox||!model.trim.boundingBox)return []
 const bounds=model.body.boundingBox.clone().union(model.trim.boundingBox)
 const pose=new Object3D(),world=new Matrix4()
 return items.map((v,i)=>solidFromWorldBounds(bounds,world.multiplyMatrices(parentWorld,setVehiclePose(pose,v,i,lengthVariation))))
}
// Actual Bark geometry measured in public/assets/summer/*.glb at the lower
// 0–4% of tree height, divided by the full template width. The tree
// renderer scales spread by that same template width / metresPerUnit.
// Measured radii: avenue .1460/5.8, garden .1578/7.5, lakeside .1119/6.4.
export const trunkRootRatio={avenue:.1460443586/5.8,garden:.1577843279/7.5,lakeside:.1119171008/6.4} as const
export type TreeTemplateId=keyof typeof trunkRootRatio
export function treeTrunkSolids(plants:Plant[],id:TreeTemplateId,parentWorld:Matrix4):Solid[]{
 const result:Solid[]=[]
 for(const [x,y,z,h,width] of plants){
  // The low visible trunks are solid, not the crown or small planting.
  if(h<2.0||width<.9||!Number.isFinite(h+width))continue
  const r=local(width*trunkRootRatio[id]),height=Math.min(2.2,Math.max(.5,h*.16))
  const b=new Box3(new Vector3(x-r,y-.04,z-r),new Vector3(x+r,y-.04+height,z+r))
  const solid=solidFromWorldBounds(b,parentWorld)
  if(Math.abs(solid.area[2]-solid.area[3])<.001)solid.shape='circle'
  result.push(solid)
 }
 return result
}
// Same spatial collision registry as planned objects; identical shape references
// are deduplicated. Static and pre-existing explicit solids remain first-choice
// occupancy checks; this adds only physical points not already blocked.
export function registerVisualEntities(parts:Solid[]){
 return registerSolids(parts)
}

