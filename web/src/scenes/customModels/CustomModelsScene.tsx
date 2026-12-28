import { Suspense } from 'react'
import { useGLTF } from '@react-three/drei'
import { CustomModelPlacement } from '../../domain/scene'
import { CUSTOM_GLB_PLACEMENTS } from './customModels.config'

function SingleGlbModel({ item }: { item: CustomModelPlacement }) {
  const { scene } = useGLTF(item.url)
  return (
    <primitive
      object={scene.clone()}
      position={item.position}
      rotation={item.rotation ?? [0, 0, 0]}
      scale={item.scale ?? 1}
    />
  )
}

export function CustomModelsScene() {
  if (CUSTOM_GLB_PLACEMENTS.length === 0) return null
  return (
    <Suspense fallback={null}>
      {CUSTOM_GLB_PLACEMENTS.map((item) => (
        <SingleGlbModel key={item.id} item={item} />
      ))}
    </Suspense>
  )
}
