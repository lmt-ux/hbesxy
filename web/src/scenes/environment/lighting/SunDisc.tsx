import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { TimeOfDay } from '../../../domain/scene'

const SUN_DISTANCE = 950

/**
 * Distant soft solar disc in linear HDR space. Calibrated below runaway bloom
 * intensity so it yields a realistic warm corona without flashing the viewport.
 */
export function useSunDisc({
  sunPos,
  sunColor,
  timeOfDay,
  visible,
}: {
  sunPos: [number, number, number]
  sunColor: string
  timeOfDay: TimeOfDay
  visible: boolean
}) {
  const sunDir = useMemo(() => new THREE.Vector3(...sunPos).normalize(), [sunPos])
  const sunDisc = useMemo(() => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        toneMapped: false,
        fog: false,
        depthWrite: false,
      }),
    )
    mesh.frustumCulled = false
    mesh.renderOrder = 895
    return mesh
  }, [])

  useEffect(() => {
    const material = sunDisc.material as THREE.MeshBasicMaterial
    material.color.set(sunColor).multiplyScalar(timeOfDay === 'sunset' ? 7.5 : 6.8)
    sunDisc.scale.setScalar(timeOfDay === 'sunset' ? 5.6 : 4.2)
    sunDisc.visible = visible
  }, [sunDisc, sunColor, visible, timeOfDay])

  useEffect(
    () => () => {
      sunDisc.geometry.dispose()
      ;(sunDisc.material as THREE.Material).dispose()
    },
    [sunDisc],
  )

  useFrame(({ camera }) => {
    if (sunDisc.visible) sunDisc.position.copy(camera.position).addScaledVector(sunDir, SUN_DISTANCE)
  })

  return sunDisc
}
