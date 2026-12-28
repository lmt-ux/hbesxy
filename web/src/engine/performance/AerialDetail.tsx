import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo } from 'react'
import { InstancedMesh, Mesh, Sphere, Vector3 } from 'three'
import { useShaderPackStore } from '../shaderPack/shaderPackStore'

// Only small decorative objects on the default layer are eligible. Do not
// remove anything from the scene, change the source data, or touch pickable
// landmarks. Near ground, higher quality presets and capture keep all detail.
export function aerialThreshold(altitude: number, performance: boolean) {
  return Math.max(0, Math.min(1, (altitude - 95) / 75)) * (performance ? 0.011 : 0.008)
}

export function AerialDetail() {
  const scene = useThree((s) => s.scene)
  const tier = useShaderPackStore((s) => s.renderTier)
  const ready = useShaderPackStore((s) => s.prewarmReady)
  const state = useMemo(
    () => ({
      hidden: new Set<Mesh>(),
      eye: new Vector3(Infinity, 0, 0),
      sphere: new Sphere(),
      restore() {
        for (const obj of this.hidden) if (!obj.layers.mask) obj.layers.enable(0)
        this.hidden.clear()
      },
    }),
    [scene, tier, ready],
  )
  useLayoutEffect(() => () => state.restore(), [state])
  useFrame(({ camera }) => {
    if (!ready || (tier !== 'performance' && tier !== 'balanced')) return
    const threshold = aerialThreshold(camera.position.y, tier === 'performance')
    if (!threshold) {
      if (state.hidden.size) state.restore()
      state.eye.x = Infinity
      return
    }
    if (state.eye.distanceToSquared(camera.position) < 36) return
    state.eye.copy(camera.position)
    const plan = scene.getObjectByName('campus-plan')
    if (!plan) return
    plan.traverseVisible((obj) => {
      if (!(obj instanceof Mesh) || !obj.frustumCulled || obj.children.length || obj.renderOrder !== 0) return
      const hidden = state.hidden.has(obj)
      if (hidden ? obj.layers.mask !== 0 : obj.layers.mask !== 1) return
      if (obj.userData.landmark || obj.userData.landmarkId || obj.userData.keepDetail) return
      const bounds = obj instanceof InstancedMesh ? obj.boundingSphere : obj.geometry.boundingSphere
      if (!bounds || bounds.radius > 15) return
      const s = state.sphere.copy(bounds).applyMatrix4(obj.matrixWorld)
      const cut = threshold * (hidden ? 1.12 : 1)
      const hide = s.radius < 4 && s.radius ** 2 < cut ** 2 * s.center.distanceToSquared(camera.position)
      if (hide === hidden) return
      if (hide) {
        obj.layers.disable(0)
        state.hidden.add(obj)
      } else {
        obj.layers.enable(0)
        state.hidden.delete(obj)
      }
    })
  }, -0.1)
  return null
}
