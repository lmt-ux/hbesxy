import { grassBlades } from './grassAssets'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { registerCameraLod } from '../performance/CameraLodManager'

/**
 * 学校风格素材库 · 水生植物（芦苇 / 鸢尾叶丛）
 *
 * 用 InstancedMesh 批量绘制细长叶片，打破湖岸全是石块和草皮的单调感。
 * 只接收外部传入的簇坐标，不依赖具体湖泊或场景配置。
 */
export interface ReedCluster {
  x: number
  y: number
  z: number
  scale?: number
  seed?: number
}

interface Blade {
  x: number
  y: number
  z: number
  ry: number
  rz: number
  width: number
  height: number
  color: string
}

const TONES = ['#3f6f34', '#4a7a39', '#578640', '#668f48', '#79994f']

export function WaterReeds({ clusters }: { clusters: ReedCluster[] }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const blades = useMemo<Blade[]>(() => {
    const out: Blade[] = []
    clusters.forEach((c, ci) => {
      const s = c.scale ?? 1
      const seed = c.seed ?? ci * 1.73 + 0.42
      const count = 46
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.sin(seed + i * 1.3) * 0.7
        const rad = (0.08 + 0.34 * Math.abs(Math.sin(seed * 1.9 + i))) * s
        out.push({
          x: c.x + Math.cos(a) * rad,
          y: c.y,
          z: c.z + Math.sin(a) * rad,
          ry: a,
          rz: Math.sin(seed + i * 2.1) * 0.26,
          width: (0.055 + 0.035 * Math.abs(Math.cos(seed + i * 0.8))) * s,
          height: (0.43 + 0.45 * Math.abs(Math.sin(seed * 0.9 + i * 1.7))) * s,
          color: TONES[(i + ci) % TONES.length],
        })
      }
    })
    return out
  }, [clusters])

  useLayoutEffect(() => {
    if (!ref.current) return
    const o = new THREE.Object3D(),
      col = new THREE.Color()
    blades.forEach((b, i) => {
      o.position.set(b.x, b.y, b.z)
      o.scale.set(b.width * 4, b.height * 1.43, b.width * 4)
      o.rotation.set(0, b.ry, b.rz, 'YXZ')
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
      ref.current.setColorAt(i, col.set(b.color))
    })
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
    ref.current.matrixAutoUpdate = false
    ref.current.updateMatrix()
    ref.current.computeBoundingSphere()
  }, [blades])

  const ball = useMemo(() => new THREE.Sphere(), [])
  useEffect(() => {
    return registerCameraLod((cameraPos, _alt, detail) => {
      const mesh = ref.current
      if (!mesh?.boundingSphere) return
      mesh.visible =
        ball.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld).distanceToPoint(cameraPos) < 125 * detail
    })
  }, [ball])

  return (
    <instancedMesh
      ref={ref}
      args={[grassBlades(1), undefined, blades.length]}
      castShadow={false}
      receiveShadow
      frustumCulled
    >
      <meshStandardMaterial roughness={0.86} side={THREE.DoubleSide} vertexColors />
    </instancedMesh>
  )
}
