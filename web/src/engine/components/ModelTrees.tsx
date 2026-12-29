import { Suspense, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { windMaterial } from '../schoolKit/wind'
import { metresPerUnit } from '../../config/planScale'
import { registerCameraLod } from '../performance/CameraLodManager'

export type ModelTreeSpec = 'pine_low' | 'fir_low'
export type ModelTreePlacement = [x: number, y: number, z: number, height: number, spread: number, yaw: number]

interface Template {
  geo: T.BufferGeometry
  mat: T.Material | T.Material[]
  size: T.Vector3
}
const templates = new WeakMap<T.Group, Template>()

function build(scene: T.Group): Template {
  scene.updateMatrixWorld(true)
  const geos: T.BufferGeometry[] = []
  const mats: T.Material[] = []
  scene.traverse((m) => {
    if (!(m instanceof T.Mesh) || !m.geometry) return
    const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    const g = new T.BufferGeometry()
    for (const key of ['position', 'normal', 'uv'] as const) {
      const a = src.attributes[key]
      if (!a) continue
      const n = a.itemSize,
        arr = new Float32Array(a.count * n)
      for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) arr[i * n + k] = a.getComponent(i, k)
      g.setAttribute(key, new T.Float32BufferAttribute(arr, n))
    }
    src.dispose()
    if (!g.attributes.normal) g.computeVertexNormals()
    if (!g.attributes.uv)
      g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
    g.applyMatrix4(m.matrixWorld)
    geos.push(g)
    const source = Array.isArray(m.material) ? m.material[0] : m.material
    const mat = source.clone() as T.MeshStandardMaterial
    mat.vertexColors = false
    mat.side = T.DoubleSide
    mat.transparent = false
    mat.depthWrite = true
    if (mat.map) mat.alphaTest = Math.max(mat.alphaTest || 0, 0.42)
    if ('metalness' in mat) mat.metalness = 0
    if ('roughness' in mat) mat.roughness = Math.max(mat.roughness ?? 0.85, 0.62)
    // Poly Haven leaf atlases are baked olive/brown; push them toward fresh summer green.
    const name = mat.name.toLowerCase()
    if (/(^|_)(leaves?)$/.test(name)) {
      mat.color.setRGB(1.05, 1.75, 1.9)
      mat.roughness = 0.82
    } else if (/(^|_)(twigs?|needles?)$/.test(name)) mat.color.setRGB(0.82, 2, 1.1)
    windMaterial(mat, true)
    mats.push(mat)
  })
  if (!geos.length) throw new Error('empty tree model')
  const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos, true)!
  for (const g of geos) if (g !== geo) g.dispose()
  geo.computeBoundingBox()
  const b = geo.boundingBox!,
    c = b.getCenter(new T.Vector3()),
    size = b.getSize(new T.Vector3())
  geo.translate(-c.x, -b.min.y, -c.z)
  return { geo, mat: mats.length === 1 ? mats[0] : mats, size }
}

function buildBatch(
  { geo, mat, size }: Template,
  items: ModelTreePlacement[],
  castShadow: boolean,
) {
  const batch = new T.InstancedMesh(geo, mat, items.length),
    o = new T.Object3D()
  items.forEach(([x, y, z, h, w, a], i) => {
    const sxz = w / Math.max(size.x, size.z, 0.001) / metresPerUnit
    o.position.set(x, y, z)
    o.rotation.y = a
    o.scale.set(sxz, h / size.y, sxz)
    o.updateMatrix()
    batch.setMatrixAt(i, o.matrix)
    batch.setColorAt(i, new T.Color().setRGB(0.92 + 0.06 * Math.sin(a), 0.97 + 0.04 * Math.cos(a * 3), 0.9))
  })
  batch.castShadow = castShadow
  batch.receiveShadow = true
  batch.computeBoundingSphere()
  return batch
}

function Cell({
  template,
  items,
  castShadow,
}: {
  template: Template
  items: ModelTreePlacement[]
  castShadow: boolean
}) {
  const mesh = useMemo(() => buildBatch(template, items, castShadow), [template, items, castShadow])
  const ball = useMemo(() => new T.Sphere(), [])
  useEffect(() => {
    return registerCameraLod((cameraPos, cameraAlt, detail) => {
      if (!mesh.boundingSphere) return
      const d = ball.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld).distanceToPoint(cameraPos)
      const maxRange = cameraAlt > 90 ? 780 : 540
      mesh.visible = d < maxRange * detail
    })
  }, [ball, mesh])
  useEffect(
    () => () => {
      mesh.dispose()
    },
    [mesh],
  )
  return <primitive object={mesh} />
}

// Ridge conifers ring the whole valley, so one batch per model would carry a
// bounding sphere that is never outside the frustum. Splitting by cell lets
// three cull the ridges behind the camera.
const CELL = 220

function Batch({
  model,
  items,
  castShadow,
}: {
  model: ModelTreeSpec
  items: ModelTreePlacement[]
  castShadow: boolean
}) {
  const { scene } = useGLTF('/assets/summer/models/' + model + '.glb')
  const template = useMemo(() => {
    if (!templates.has(scene)) templates.set(scene, build(scene))
    return templates.get(scene)!
  }, [scene])
  const cells = useMemo(() => {
    const map = new Map<string, ModelTreePlacement[]>()
    for (const item of items) {
      const key = Math.floor(item[0] / CELL) + ',' + Math.floor(item[2] / CELL)
      const cell = map.get(key)
      if (cell) cell.push(item)
      else map.set(key, [item])
    }
    return [...map.values()]
  }, [items])
  return (
    <>
      {cells.map((cell, i) => (
        <Cell key={i} template={template} items={cell} castShadow={castShadow} />
      ))}
    </>
  )
}

export function ModelTrees({
  model,
  items,
  castShadow = true,
}: {
  model: ModelTreeSpec
  items: ModelTreePlacement[]
  castShadow?: boolean
}) {
  return (
    <Suspense fallback={null}>
      <Batch model={model} items={items} castShadow={castShadow} />
    </Suspense>
  )
}
