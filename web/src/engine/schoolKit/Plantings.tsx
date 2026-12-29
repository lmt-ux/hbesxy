import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useGLTF } from '@react-three/drei'
import { useLoader } from '@react-three/fiber'
import lodRanges from './plantLodRanges.json'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { metresPerUnit } from '../../config/planScale'
import { registerCameraLod } from '../performance/CameraLodManager'
import { windMaterial } from './wind'

export type Placement = [x: number, y: number, z: number, width: number, yaw: number]
export type PlantName =
  | 'rock_07'
  | 'periwinkle_plant'
  | 'shrub_02'
  | 'shrub_03'
  | 'shrub_04'
  | 'fern_02'
  | 'dandelion_01'
  | 'flower_gazania'
  | 'flower_ursinia'
  | 'nettle_plant'
  | 'celandine_01'
  | 'grass_medium_02'
  | 'rock_shore'
type Props = { name: PlantName; items: Placement[] }

const legacy: Partial<Record<PlantName, string>> = {
  rock_07: '/assets/summer/rock_07.glb',
  periwinkle_plant: '/assets/summer/periwinkle_plant.glb',
  shrub_02: '/assets/summer/shrub_02.glb',
  rock_shore: '/assets/summer/models/rock_shore.glb',
}
const urlFor = (name: PlantName) => legacy[name] ?? '/assets/summer/models/' + name + '.glb'

const cullRange: Partial<Record<PlantName, number>> = {
  rock_07: 95,
  rock_shore: 90,
  shrub_02: 46,
  shrub_03: 54,
  shrub_04: 48,
  fern_02: 38,
  grass_medium_02: 40,
  nettle_plant: 40,
  periwinkle_plant: 36,
}

// High-poly Poly Haven shrubs/rocks (15k-34k tris each!) are spatially bucketed
// so only clusters immediately around the active camera mount and cast shadows.
const SHADOW_CASTING_PLANTS = new Set<PlantName>([
  'rock_07',
  'rock_shore',
  'shrub_02',
  'shrub_03',
  'shrub_04',
])

const CELL_SIZE = 28

function modelTemplate(scene: T.Group, name: PlantName, lodData: ArrayBuffer) {
  scene.updateMatrixWorld(true)
  const geos: T.BufferGeometry[] = []
  const mats: T.Material[] = []
  scene.traverse((m) => {
    if (!(m instanceof T.Mesh) || !m.geometry) return
    const src = m.geometry
    const g = new T.BufferGeometry()
    if (src.index) g.setIndex(src.index.clone())
    for (const key of ['position', 'normal', 'uv'] as const) {
      const a = src.attributes[key]
      if (!a) continue
      const n = a.itemSize,
        arr = new Float32Array(a.count * n)
      for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) arr[i * n + k] = a.getComponent(i, k)
      g.setAttribute(key, new T.Float32BufferAttribute(arr, n))
    }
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
    if (mat.map) mat.alphaTest = Math.max(mat.alphaTest || 0, 0.38)
    if ('metalness' in mat) mat.metalness = 0
    if ('roughness' in mat) mat.roughness = Math.max(mat.roughness ?? 0.8, 0.58)
    windMaterial(mat, false)
    mats.push(mat)
  })
  if (!geos.length) throw new Error('empty plant model')
  const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos, true)!
  for (const g of geos) if (g !== geo) g.dispose()
  geo.computeBoundingBox()
  const b = geo.boundingBox!,
    c = b.getCenter(new T.Vector3()),
    size = b.getSize(new T.Vector3())
  geo.translate(-c.x, -b.min.y, -c.z)
  // Subranges correspond to the GLB primitives, in traversal order. Fall
  // back to full geometry if an updated model has a different layout.
  const ranges = lodRanges[name]
  let reduced = geo
  if (
    ranges?.length === geos.length &&
    geos.every(
      (part, i) => ranges[i][2] === part.index?.count && ranges[i][3] === part.attributes.position.count,
    )
  ) {
    const start = ranges[0][0]
    const length = ranges.reduce((n, r) => n + r[1], 0)
    if ((start + length) * 2 <= lodData.byteLength) {
      reduced = new T.BufferGeometry()
      for (const [key, attr] of Object.entries(geo.attributes)) reduced.setAttribute(key, attr)
      reduced.setIndex(new T.BufferAttribute(new Uint16Array(lodData, start * 2, length), 1))
      if (ranges.length > 1)
        ranges.forEach(([offset, count], i) => reduced.addGroup(offset - start, count, i))
      geo.computeBoundingSphere()
      reduced.boundingSphere = geo.boundingSphere!.clone()
    }
  }
  return { mat: mats.length === 1 ? mats[0] : mats, geo, reduced, size }
}

const models = new WeakMap<T.Group, ReturnType<typeof modelTemplate>>()
class PlantIndexLoader extends T.Loader<ArrayBuffer> {
  load(url: string, done: (data: ArrayBuffer) => void, progress?: (e: ProgressEvent) => void) {
    new T.FileLoader(this.manager).setResponseType('arraybuffer').load(
      url,
      (data) => done(data as ArrayBuffer),
      progress,
      () => done(new ArrayBuffer(0)),
    )
  }
}
const warnOnce = new Set<string>()

function Model({ name, items, castShadow }: Props & { castShadow: boolean }) {
  const { scene } = useGLTF(urlFor(name))
  const lodData = useLoader(PlantIndexLoader, '/assets/summer/plant-lod.bin')
  const mesh = useMemo(() => {
    try {
      if (!models.has(scene)) models.set(scene, modelTemplate(scene, name, lodData))
    } catch (err) {
      if (!warnOnce.has(name)) {
        warnOnce.add(name)
        console.warn('plant model failed', name, err)
      }
      return null
    }
    const { mat, geo, size } = models.get(scene)!
    const batch = new T.InstancedMesh(geo, mat, items.length),
      o = new T.Object3D()
    items.forEach(([x, y, z, w, a], i) => {
      const s = w / Math.max(size.x, size.z, 0.001)
      o.position.set(x, y, z)
      o.rotation.y = a
      o.scale.set(s / metresPerUnit, s * (0.88 + 0.12 * Math.cos(a)), s / metresPerUnit)
      o.updateMatrix()
      batch.setMatrixAt(i, o.matrix)
    })
    batch.castShadow = castShadow
    batch.userData.mirrorPlant = true
    batch.userData.skipMirror = !SHADOW_CASTING_PLANTS.has(name)
    batch.receiveShadow = true
    batch.computeBoundingSphere()
    batch.computeBoundingBox()
    return batch
  }, [items, name, scene, lodData])

  useEffect(() => {
    if (!mesh) return
    const { geo, reduced } = models.get(scene)!
    if (geo === reduced) return
    const box = new T.Box3()
    const fullRange = Math.max(6, Math.min(30, Math.max(...items.map((item) => item[3])) * 12))
    return registerCameraLod((eye, _alt, detail) => {
      const distance = box.copy(mesh.boundingBox!).applyMatrix4(mesh.matrixWorld).distanceToPoint(eye)
      mesh.geometry = distance < fullRange * detail + (mesh.geometry === geo ? 3 : 0) ? geo : reduced
    })
  }, [mesh, items, scene])

  useEffect(() => {
    if (mesh) mesh.castShadow = castShadow
  }, [mesh, castShadow])

  useEffect(
    () => () => {
      mesh?.dispose()
    },
    [mesh],
  )
  return mesh ? <primitive object={mesh} /> : null
}

function PlantCell({ name, items }: Props) {
  const root = useRef<T.Group>(null!)
  const [state, setState] = useState<{ visible: boolean; shadow: boolean }>({ visible: false, shadow: false })
  const stateRef = useRef(state)
  stateRef.current = state

  const sphere = useMemo(
    () => new T.Sphere().setFromPoints(items.map(([x, y, z]) => new T.Vector3(x, y, z))),
    [items],
  )
  const v = useMemo(() => new T.Vector3(), [])
  const limit = (cullRange[name] ?? 38) * 1.45
  const canShadow = SHADOW_CASTING_PLANTS.has(name)
  const maxAlt = name === 'rock_07' || name === 'rock_shore' ? 140 : 72

  useEffect(() => {
    return registerCameraLod((cameraPos, cameraAlt, detail) => {
      if (!root.current) return
      const cur = stateRef.current
      if (cameraAlt > maxAlt) {
        if (cur.visible || cur.shadow) {
          const next = { visible: false, shadow: false }
          stateRef.current = next
          setState(next)
        }
        return
      }
      const d =
        v.copy(sphere.center).applyMatrix4(root.current.matrixWorld).distanceTo(cameraPos) -
        sphere.radius * metresPerUnit
      const visible = d < limit * detail + (cur.visible ? 8 : 0)
      const shadow = canShadow && visible && d < 68 + (cur.shadow ? 5 : 0)
      if (visible !== cur.visible || shadow !== cur.shadow) {
        const next = { visible, shadow }
        stateRef.current = next
        setState(next)
      }
    })
  }, [canShadow, limit, maxAlt, sphere, v])

  return (
    <group ref={root}>
      {state.visible && (
        <Suspense fallback={null}>
          <Model name={name} items={items} castShadow={state.shadow} />
        </Suspense>
      )}
    </group>
  )
}

export function Plantings({ name, items }: Props) {
  const cells = useMemo(() => {
    if (items.length <= 2) return [items]
    const map = new Map<string, Placement[]>()
    for (const item of items) {
      const cellSize = name.startsWith('rock_') ? CELL_SIZE : name.startsWith('flower_') ? 7 : 13
      const key = Math.floor(item[0] / cellSize) + ',' + Math.floor(item[2] / cellSize)
      const cell = map.get(key)
      if (cell) cell.push(item)
      else map.set(key, [item])
    }
    return [...map.values()]
  }, [items, name])

  return (
    <>
      {cells.map((cell, i) => (
        <PlantCell key={i} name={name} items={cell} />
      ))}
    </>
  )
}
