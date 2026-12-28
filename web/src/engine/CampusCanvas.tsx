import { LandscapeReview, reviewView } from './LandscapeReview'
import { TourPath } from './components/TourPath'
import { CampusExportBridge } from './components/CampusExportBridge'
import { planScale, world } from '../config/planScale'
import { lazy, Suspense, useLayoutEffect } from 'react'
import { photoViews, postStart } from '../config/northPhotos'
import { CENTER } from 'three-mesh-bvh'
import { Bvh } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CAMERA_CONFIG } from '../config/campusConfig'
import { useSceneContext } from '../context/SceneContext'
import { CAMPUS_SCENE_MODULES } from '../scenes/registry'
import { useCampusEditorStore } from '../store/campusEditorStore'
import { CameraRig } from './CameraRig'
import { AdaptiveDensity, MenuFrameLoop } from './performance/AdaptiveDensity'
import { CameraLodDriver } from './performance/CameraLodManager'
import { opaqueOrder } from './performance/opaqueOrder'
import { AerialDetail } from './performance/AerialDetail'
import { ShaderPrewarmer } from './shaderPack/ShaderPrewarmer'
import { LightingRig } from '../scenes/environment/LightingRig'
import { densityFor } from './performance/quality'
import { useShaderPackStore } from './shaderPack/shaderPackStore'
const DevToolsRig = lazy(() => import('./components/DevToolsRig').then((m) => ({ default: m.DevToolsRig })))
const Perf = lazy(() => import('r3f-perf').then((m) => ({ default: m.Perf })))

const LazyPhysicsRig = lazy(() =>
  import('./components/OptionalPhysicsRig').then((m) => ({ default: m.OptionalPhysicsRig })),
)

function captureDensity() {
  const tier = useShaderPackStore.getState().renderTier
  const dpr = window.devicePixelRatio || 1
  return densityFor(tier, window.innerWidth, window.innerHeight, dpr)
}

function NorthCamera({ index }: { index: number }) {
  const camera = useThree((s) => s.camera),
    size = useThree((s) => s.size),
    invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const { eye, target, fov } = photoViews[index - 1]
    camera.position.set(...world(eye))
    camera.lookAt(...world(target))
    camera.fov = fov
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, index, size, invalidate])
  return null
}
export function CampusCanvas({ northPhoto = 0 }: { northPhoto?: number }) {
  const { enableLighting, clearSelected } = useSceneContext()
  const enablePhysics = useCampusEditorStore((s) => s.enablePhysics)

  const showInspector = useCampusEditorStore((s) => s.showInspector)
  const showPerf = useCampusEditorStore((s) => s.showPerf)
  const options = new URLSearchParams(location.search)
  const adaptive =
    !northPhoto &&
    enableLighting &&
    options.get('preset') !== 'ultra' &&
    options.get('adaptive') !== 'off' &&
    (!reviewView || options.get('adaptive') === 'on')
  const sceneNodes = (
    <group name="campus-plan" scale={planScale}>
      {CAMPUS_SCENE_MODULES.map(({ id, Component }) => (
        <group key={id} name={id}>
          <Component />
        </group>
      ))}
      <TourPath />
    </group>
  )

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Canvas
        onCreated={({ gl }) => gl.setOpaqueSort(opaqueOrder(gl))}
        frameloop={northPhoto > postStart ? 'demand' : 'always'}
        shadows="soft"
        dpr={enableLighting ? captureDensity() : 1}
        gl={{
          antialias: !enableLighting,
          powerPreference: 'high-performance',
          toneMapping: enableLighting ? THREE.NoToneMapping : THREE.AgXToneMapping,
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 46, near: 0.8, far: 2200, position: world(CAMERA_CONFIG.initialGodPos) }}
        onPointerMissed={clearSelected}
      >
        <Suspense fallback={null}>
          <Bvh firstHitOnly strategy={CENTER} maxLeafTris={18}>
            {enablePhysics ? <LazyPhysicsRig enabled>{sceneNodes}</LazyPhysicsRig> : sceneNodes}
          </Bvh>
          <CameraLodDriver />
          {!northPhoto && !showInspector && <AerialDetail />}
          {!northPhoto && !reviewView && <MenuFrameLoop />}
          {!northPhoto && enableLighting && <AdaptiveDensity adaptive={adaptive} />}
          {northPhoto ? <NorthCamera index={northPhoto} /> : reviewView ? <LandscapeReview /> : <CameraRig />}
          <LightingRig overcast={!!northPhoto} />
          <ShaderPrewarmer skip={Boolean(northPhoto || reviewView)} />
          <CampusExportBridge />
          <Suspense fallback={null}>
            {showInspector && <DevToolsRig />}
            {showPerf && <Perf position="bottom-right" style={{ marginBottom: 68, marginRight: 16 }} />}
          </Suspense>
        </Suspense>
      </Canvas>
    </div>
  )
}
