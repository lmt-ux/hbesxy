import { useFrame } from '@react-three/fiber'
import type { PointsMaterial } from 'three'
import { useRef, useMemo } from 'react'
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, DataTexture, LinearFilter } from 'three'
import { local, XYZ } from '../../config/planScale'
import { terrainService } from '../../service/terrainService'

// One graded footprint per lamp. Keep the geometry in plan space and sample
// the actual grade instead of aiming a row of dynamic lights at the road.
export function lightPatches(heads: XYZ[], radius: number) {
  const count = 16
  const g = new BufferGeometry(),
    xyz: number[] = [],
    index: number[] = [],
    tint: number[] = []
  for (const [cx, , cz] of heads) {
    const offset = xyz.length / 3
    for (let j = 0; j <= count; j++)
      for (let i = 0; i <= count; i++) {
        const u = (i * 2) / count - 1,
          v = (j * 2) / count - 1,
          x = cx + local(radius) * u,
          z = cz + local(radius) * v
        const intensity = Math.max(0, 1 - u * u - v * v) ** 2.6
        xyz.push(x, terrainService.getWalkHeight(x, z) + 0.048, z)
        tint.push(0.195 * intensity, 0.138 * intensity, 0.077 * intensity)
        if (i < count && j < count) {
          const a = offset + j * (count + 1) + i,
            b = a + count + 1
          index.push(a, b, a + 1, b, b + 1, a + 1)
        }
      }
  }
  g.setIndex(index)
  g.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new Float32BufferAttribute(tint, 3))
  return g
}
function glowSprite() {
  const size = 64,
    bytes = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const r = Math.hypot(((i % size) + 0.5) / 32 - 1, (Math.floor(i / size) + 0.5) / 32 - 1)
    bytes.set([255, 238, 180, Math.round(255 * Math.max(0, 1 - r) ** 3.5)], 4 * i)
  }
  const map = new DataTexture(bytes, size, size)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return map
}
const sprite = glowSprite()
const ignore = () => {}
export function PathLighting({
  heads,
  radius = 7.4,
  strength = 1,
  cool = false,
}: {
  heads: XYZ[]
  radius?: number
  strength?: number
  cool?: boolean
}) {
  const halo = useRef<PointsMaterial>(null)
  useFrame(({ camera }) => {
    if (halo.current && strength !== 1 && 'fov' in camera)
      halo.current.size = (2.8 * strength) / Math.tan((Number(camera.fov) * Math.PI) / 360)
  })
  const patch = useMemo(() => lightPatches(heads, radius), [heads, radius])
  const positions = useMemo(
    () =>
      new Float32Array(
        heads.flatMap(([x, y, z]) =>
          strength > 1 && !cool && y > 1 ? [x, y - 0.83, z, x, y, z, x, y + 0.83, z] : [x, y, z],
        ),
      ),
    [heads, strength, cool],
  )
  return (
    <group userData={{ ignoreRuler: true }}>
      <mesh geometry={patch} raycast={ignore} renderOrder={2}>
        <meshBasicMaterial
          vertexColors
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          color={cool ? [0.54, 1.2, 2.6] : strength > 1 ? [1, 0.82, 0.32] : [1, 1, 1]}
          opacity={Math.min(1, 0.46 * strength)}
        />
      </mesh>
      <points raycast={ignore} renderOrder={3}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={sprite}
          ref={halo}
          size={3.6}
          color={cool ? [2, 3, 5] : strength === 1 ? [3.4, 2.95, 2.4] : [1.3, 0.86, 0.27]}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  )
}
