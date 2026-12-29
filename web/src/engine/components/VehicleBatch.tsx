import { useLayoutEffect, useRef } from 'react'
import { Box3, Color, InstancedMesh, Object3D, type MeshStandardMaterial } from 'three'
import { setVehiclePose,vehicleSolids,registerVisualEntities } from '../../service/physicalEntityCollision'
import { registerCameraLod } from '../performance/CameraLodManager'
import type { Vehicle, VehicleModel } from './vehicleGeometry'

export type VehicleLevels = { near: VehicleModel; far: VehicleModel }

// Give the windshield a sky reflection without changing the paint or
// requiring an environment probe per car. Only the lenses glow at night.
function trimFinish(s: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) {
  s.vertexShader = 'attribute float surface; varying float vFinishType;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinishType = surface;')
  s.fragmentShader = 'varying float vFinishType;\n' + s.fragmentShader.replace(
    '#include <lights_fragment_end>',
    `#include <lights_fragment_end>
     if (vFinishType > 1.5) {
       totalEmissiveRadiance += diffuseColor.rgb * (0.3 + emissive.r * 4.);
     } else if (vFinishType > 0.5) {
       vec3 eye = normalize(vViewPosition);
       vec3 ray = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
       float rim = pow(1. - clamp(dot(eye, normal), 0., 1.), 3.);
       vec3 sky = mix(vec3(0.014,0.026,0.04),vec3(0.24,0.34,0.47),smoothstep(0.,0.9,ray.y));
       reflectedLight.indirectSpecular += sky * (0.42 + 0.48 * rim);
     }
     totalEmissiveRadiance -= emissive;`,
  )
}
export function VehicleBatch({ items, model, night = false, polish = true, range, lengthVariation = 0 }: {
  items: Vehicle[]
  model: VehicleLevels
  night?: boolean
  polish?: boolean
  range?: number
  lengthVariation?: number
}) {
  const paint = useRef<InstancedMesh>(null!)
  const trim = useRef<InstancedMesh>(null!)
  useLayoutEffect(() => {
    const body = paint.current, parts = trim.current
    const pose = new Object3D(), color = new Color()
    items.forEach(({ x, y, z, yaw, color: tint }, i) => {
      setVehiclePose(pose,{x,y,z,yaw,color:tint},i,lengthVariation)
      body.setMatrixAt(i, pose.matrix)
      parts.setMatrixAt(i, pose.matrix)
      body.setColorAt(i, color.set(tint))
    })
    for (const mesh of [body, parts]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
      mesh.computeBoundingBox()
    }
    body.updateWorldMatrix(true,false)
    const removeCollision=registerVisualEntities(vehicleSolids(items,model.near,body.matrixWorld,lengthVariation))
    const box=new Box3()
    const removeLod=registerCameraLod((eye,_alt,detail)=>{
      const d = box.copy(parts.boundingBox!).applyMatrix4(parts.matrixWorld).distanceToPoint(eye)
      const level = d < (range ? 37 : 63) * detail ? model.near : model.far
      body.geometry = level.body
      parts.geometry = level.trim
      body.visible = parts.visible = !range || d < range * detail
      body.castShadow = parts.castShadow = !range || d < 80
    })
    // LOD can only change the visual instances. True parked solids stay
    // registered until the actual batch unmounts or its layout changes.
    return()=>{removeLod();removeCollision()}
  }, [items, model, range, lengthVariation])
  return (
    <>
      <instancedMesh ref={paint} args={[model.near.body, undefined, items.length]} castShadow receiveShadow>
        <meshPhysicalMaterial metalness={0.27} roughness={0.28} clearcoat={polish ? 0.86 : 0.51}
          clearcoatRoughness={0.14} envMapIntensity={1.4} />
      </instancedMesh>
      <instancedMesh ref={trim} args={[model.near.trim, undefined, items.length]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.4} metalness={0.14}
          emissive={night ? '#757575' : '#000000'} onBeforeCompile={trimFinish} />
      </instancedMesh>
    </>
  )
}
