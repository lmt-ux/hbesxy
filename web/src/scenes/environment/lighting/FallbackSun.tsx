import { useFrame } from '@react-three/fiber'
import { useCallback, useMemo, useRef } from 'react'
import type { DirectionalLight } from 'three'
import * as THREE from 'three'
import type { TimeOfDay } from '../../../domain/scene'
import { useShaderPackStore } from '../../../engine/shaderPack/shaderPackStore'
import { useRefreshPulse } from './refreshPulse'

/**
 * Single shadow-casting sun for the low-quality, overcast and night paths, whose
 * shadow frustum follows the camera on a coarse snap grid so the map is only
 * redrawn when the covered ground actually changes.
 */
export function FallbackSun({
  sunPos,
  sunColor,
  intensity,
  overcast,
  timeOfDay,
  enableLighting,
}: {
  sunPos: [number, number, number]
  sunColor: string
  intensity: number
  overcast: boolean
  timeOfDay: TimeOfDay
  enableLighting: boolean
}) {
  const [sx, sy, sz] = sunPos
  const softness = useShaderPackStore(s => s.lighting.softness)
  const light = useRef<DirectionalLight>(null)
  const focus = useMemo(() => {
    const center = new THREE.Object3D()
    center.position.set(348, 0, 0)
    return center
  }, [])

  const refresh = useCallback(() => {
    if (light.current) light.current.shadow.needsUpdate = true
  }, [])
  useRefreshPulse(refresh)

  useFrame(({ camera }) => {
    const sun = light.current
    if (!sun) return
    const pos = camera.position
    const radius = pos.y < 22 ? 82 : pos.y < 72 ? 190 : 455
    const step = radius * 0.44
    const x = radius === 455 ? 348 : Math.round(pos.x / step) * step
    const z = radius === 455 ? 0 : Math.round(pos.z / step) * step
    const shadow = sun.shadow
    const lens = shadow.camera
    if (
      focus.position.x === x &&
      focus.position.z === z &&
      lens.right === radius &&
      sun.position.x === x + sx * 2 && sun.position.y === sy * 2 && sun.position.z === z + sz * 2 && !sun.shadow.needsUpdate
    )
      return
    focus.position.set(x, 0, z)
    sun.position.set(x + sx * 2, sy * 2, z + sz * 2)
    lens.left = lens.bottom = -radius
    lens.right = lens.top = radius
    lens.updateProjectionMatrix()
    shadow.normalBias = radius * 0.00048
    shadow.bias = -radius * 0.00000037
    shadow.needsUpdate = true
  }, -0.1)

  return (
    <>
      <primitive object={focus} />
      <directionalLight
        ref={light}
        key={timeOfDay + String(enableLighting) + String(overcast)}
        position={[348 + sx * 2, sy * 2, sz * 2]}
        target={focus}
        intensity={intensity}
        shadow-radius={softness / 35}
        color={overcast && sunColor === '#ffe8c2' ? '#f2f5f7' : sunColor}
        castShadow
        shadow-autoUpdate={enableLighting}
        shadow-needsUpdate
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-455}
        shadow-camera-right={455}
        shadow-camera-top={410}
        shadow-camera-bottom={-410}
        shadow-camera-near={10}
        shadow-camera-far={1300}
        shadow-normalBias={0.22}
        shadow-bias={-0.00018}
      />
    </>
  )
}
