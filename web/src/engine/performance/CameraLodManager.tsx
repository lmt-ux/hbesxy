import { useFrame } from '@react-three/fiber'
import { useSceneContext } from '../../context/SceneContext'
import { useShaderPackStore } from '../shaderPack/shaderPackStore'
import { rangeOptions } from './viewRange'
import { useRef } from 'react'
import * as THREE from 'three'

export type CameraLodListener = (cameraPos: THREE.Vector3, cameraAlt: number, detail: number) => void

const listeners = new Set<CameraLodListener>()
let dirty = true

/**
 * Registers a zero-allocation camera-distance LOD / culling callback driven by
 * the single centralized `CameraLodDriver` instead of spawning 150+ per-cell
 * `useFrame` loops across foliage, props, and instanced batches.
 */
export function registerCameraLod(listener: CameraLodListener): () => void {
  listeners.add(listener)
  dirty = true
  return () => {
    listeners.delete(listener)
  }
}

export function markCameraLodDirty(): void {
  dirty = true
}

/**
 * Mounted once inside CampusCanvas. Dispatches camera position & altitude to all
 * registered LOD/culling systems whenever the camera moves >= 0.35m (or on first
 * mount / registration), eliminating redundant per-frame matrix & distance work
 * when the camera is stationary or slowly drifting.
 */
export function CameraLodDriver() {
  const lastPos = useRef(new THREE.Vector3(Infinity, Infinity, Infinity))
  const frameTick = useRef(0)
  const { mode } = useSceneContext()
  const lastDetail = useRef(1)

  useFrame(({ camera }) => {
    frameTick.current++
    const pos = camera.position
    const { walkFar, walkDetail } = useShaderPackStore.getState()
    // Keep the overview visible until the descent to walking height is complete.
    const walking = mode === 'first-person' && pos.y < 65
    const far = walking ? walkFar : rangeOptions.walkFar.initial
    if (camera.far !== far) {
      camera.far = far
      camera.updateProjectionMatrix()
    }
    const detail = walking ? walkDetail / 100 : 1
    if (detail !== lastDetail.current) {
      dirty = true
      lastDetail.current = detail
    }
    const movedSq = lastPos.current.distanceToSquared(pos)
    // Always run immediately when dirty (new mount/toggle) or moved > 0.35m;
    // also run a gentle sweep every 20 frames for async Suspense mounts.
    if (!dirty && movedSq < 0.12 && frameTick.current % 20 !== 0) return

    dirty = false
    lastPos.current.copy(pos)
    const alt = Math.max(0, pos.y)
    listeners.forEach((fn) => fn(pos, alt, detail))
  }, -0.2)

  return null
}
