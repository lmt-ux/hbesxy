import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { terrainService } from '../../service/terrainService'
import { registerCameraLod } from '../performance/CameraLodManager'
import { grassBlades } from './grassAssets'
import { Plantings, type Placement, type PlantName } from './Plantings'
import { windMaterial } from './wind'

export interface GroundPatch {
  x: number
  z: number
  w: number
  d: number
  y?: number
  seed?: number
  tufts?: number
  flowers?: number
  flowerKind?: PlantName
  scale?: number
  offset?: number
  heightAt?: (x: number, z: number) => number
  inside?: (x: number, z: number) => boolean
}

const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide })
windMaterial(mat, false)
const tones = ['#799549', '#83a04b', '#87a954', '#698a3c', '#93ae54']

function patch(p: GroundPatch) {
  let seed = p.seed ?? 5837
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const flowers: Placement[] = [],
    tufts = p.tufts ?? 0
  const o = new T.Object3D(),
    col = new T.Color()
  const mesh = new T.InstancedMesh(grassBlades(7), mat, tufts)
  let j = 0
  for (let i = 0; i < tufts + (p.flowers ?? 0); i++) {
    const x = p.x + (rand() - 0.5) * p.w,
      z = p.z + (rand() - 0.5) * p.d
    if (p.inside && !p.inside(x, z)) continue
    const y = (p.heightAt?.(x, z) ?? p.y ?? terrainService.getHeight(x, z)) + (p.offset ?? 0)
    if (i >= tufts) {
      flowers.push([x, y, z, 0.35 + 0.28 * rand(), rand() * 6.28])
      continue
    }
    const h = (p.scale ?? 0.088) * (0.61 + 0.39 * rand())
    o.position.set(x, y - 0.006, z)
    o.scale.set(h * 1.23, h, h * 1.23)
    o.rotation.y = rand() * 6.28
    o.updateMatrix()
    mesh.setMatrixAt(j, o.matrix)
    mesh.setColorAt(j++, col.set(tones[Math.floor(rand() * tones.length)]))
  }
  mesh.count = j
  mesh.userData.accepted = j
  mesh.userData.skipMirror = true
  mesh.computeBoundingSphere()
  mesh.castShadow = false
  mesh.receiveShadow = true
  return { mesh, flowers, center: new T.Vector3(p.x, p.y ?? terrainService.getHeight(p.x, p.z), p.z) }
}

function Tile({ data }: { data: GroundPatch }) {
  const { mesh, flowers, center } = useMemo(() => patch(data), [data])
  const tmp = useMemo(() => new T.Vector3(), [])

  useEffect(() => {
    const halfDiag = Math.hypot(data.w, data.d) * 0.6
    const baseLimit = (data.scale ?? 0.088) > 0.12 ? 30 : 20
    return registerCameraLod((cameraPos, cameraAlt, detail) => {
      if (cameraAlt > 55) {
        mesh.visible = false
        return
      }
      const d = tmp.copy(center).applyMatrix4(mesh.matrixWorld).distanceTo(cameraPos)
      const limit = baseLimit * detail
      const edge = d - halfDiag
      mesh.visible = edge < limit
      if (mesh.visible) {
        mesh.count = Math.floor(
          mesh.userData.accepted * Math.min(1, Math.max(0, (limit - edge) / (limit * 0.7))),
        )
      }
    })
  }, [center, data.d, data.scale, data.w, mesh, tmp])

  useEffect(
    () => () => {
      mesh.dispose()
    },
    [mesh],
  )

  return (
    <>
      <primitive object={mesh} />
      {!!flowers.length && <Plantings name={data.flowerKind ?? 'celandine_01'} items={flowers} />}
    </>
  )
}

export function SummerGroundCover({ patches }: { patches: GroundPatch[] }) {
  return (
    <>
      {patches.map((p, i) => (
        <Tile key={i} data={p} />
      ))}
    </>
  )
}
