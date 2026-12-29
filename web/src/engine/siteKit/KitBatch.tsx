import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import CustomShaderMaterial from 'three-custom-shader-material/vanilla'
import type { XYZ } from '../../config/planScale'
import { CampusSurface } from '../components/CampusSurface'
import { CoatedSteel, PolishedMetal, ShopGlass, mineralGrainTexture } from '../components/SurfaceFinish'
import { registerCameraLod } from '../performance/CameraLodManager'
import { useShaderPackStore } from '../shaderPack/shaderPackStore'
import { bakedLight } from '../shaderPack/localLighting'
import { sharedSkyUniforms } from '../../scenes/environment/atmosphere/skyModel'
import { windMaterial } from '../schoolKit/wind'
import type { Part } from './kitBuilder'
import {
  boxFrag,
  boxVert,
  getLeafClusterTexture,
  glassFrag,
  glassVert,
  litFrag,
  litVert,
  organicCanopyGeo,
  sharedBoxGeo,
  sharedCylinderGeo,
  sharedDiskGeo,
  sharedStoneGeo,
} from './kitShaders'

export type BatchKind =
  | 'box'
  | 'turf'
  | 'steel'
  | 'metal'
  | 'leaf'
  | 'disk'
  | 'road'
  | 'wall'
  | 'paver'
  | 'glass'
  | 'lit'
  | 'cylinder'
  | 'stone'

// Flat ground surfaces, emissive markers, and glass panes never need to cast
// shadow-map passes (eliminates ground shadow acne + hundreds of shadow draw calls).
const NON_SHADOW_CASTERS = new Set<BatchKind>(['disk', 'glass', 'lit', 'road', 'paver', 'turf'])
const distantCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 8)
const distantDisk = new THREE.CylinderGeometry(1, 1, 1, 12)
const DETAIL_SHADOW_CUTOFF: Partial<Record<BatchKind, number>> = {
  stone: 145,
  cylinder: 175,
  disk: 175,
  metal: 175,
  steel: 210,
  leaf: 185,
}

function geometryFor(kind: BatchKind): THREE.BufferGeometry {
  if (kind === 'leaf') return organicCanopyGeo
  if (kind === 'cylinder') return sharedCylinderGeo
  if (kind === 'stone') return sharedStoneGeo
  if (kind === 'disk') return sharedDiskGeo
  return sharedBoxGeo
}

// All instance colours/transforms live on the batch. Reuse immutable finishes
// within a scene so consecutive draws can retain their material uniforms.
const finishes = new WeakMap<THREE.Scene, Map<BatchKind, THREE.Material>>()
function sharedFinish(scene: THREE.Scene, kind: BatchKind) {
  let cache = finishes.get(scene)
  if (!cache) {
    cache = new Map()
    finishes.set(scene, cache)
  }
  const existing = cache.get(kind)
  if (existing) return existing
  const uniforms = { uGrain: { value: mineralGrainTexture }, ...bakedLight, ...sharedSkyUniforms }
  let material: THREE.Material
  switch (kind) {
    case 'disk':
    case 'box':
      material = new CustomShaderMaterial({
        baseMaterial: THREE.MeshPhysicalMaterial,
        vertexShader: boxVert,
        fragmentShader: boxFrag,
        uniforms,
        roughness: 0.78,
        metalness: 0.04,
        envMapIntensity: 0.88,
        clearcoat: 0,
        clearcoatRoughness: 0.52,
      })
      break
    case 'glass':
      material = new CustomShaderMaterial({
        baseMaterial: THREE.MeshPhysicalMaterial,
        vertexShader: glassVert,
        fragmentShader: glassFrag,
        uniforms,
        metalness: 0.03,
        ior: 1.52,
        roughness: 0.022,
        clearcoat: 0.82,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.92,
        reflectivity: 0.78,
      })
      break
    case 'lit':
      material = new CustomShaderMaterial({
        baseMaterial: THREE.MeshBasicMaterial,
        vertexShader: litVert,
        fragmentShader: litFrag,
        toneMapped: false,
      })
      break
    case 'cylinder':
      material = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05, envMapIntensity: 0.78 })
      break
    case 'stone':
      material = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0.02 })
      break
    case 'leaf': {
      const leaves = new THREE.MeshStandardMaterial({
        map: getLeafClusterTexture(),
        alphaTest: 0.32,
        alphaToCoverage: true,
        side: THREE.DoubleSide,
        roughness: 0.84,
        envMapIntensity: 0.68,
      })
      windMaterial(leaves, true)
      material = leaves
      break
    }
    default:
      return null
  }
  cache.set(kind, material)
  return material
}

export function KitBatch({ items, kind, reflection }: { items: Part[]; kind: BatchKind; reflection?: XYZ }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const castsShadowBase = !NON_SHADOW_CASTERS.has(kind)
  const shadowCutoff = DETAIL_SHADOW_CUTOFF[kind]

  // Sort fine trim by apparent width once so camera-distance trimming is a single
  // contiguous prefix count update with zero GPU buffer uploads.
  const ordered = useMemo(() => {
    const original = (kind === 'box' || kind === 'stone') && items.length >= 90
    if (!original && !['box', 'stone', 'steel', 'metal', 'cylinder', 'disk', 'leaf', 'lit'].includes(kind))
      return null
    const list = items
      .map((item) => {
        const [a, b, c] = [item[3], item[4], item[5]].sort((x, y) => x - y)
        return { item, size: Math.max(b, a * 0.5 + c * 0.043) }
      })
      .sort((a, b) => b.size - a.size)
    return { list, original, box: new THREE.Box3() }
  }, [items, kind])

  const lodBox = useMemo(() => new THREE.Box3(), [])
  const scene = useThree((s) => s.scene)
  const shared = kind === 'glass' && reflection ? null : sharedFinish(scene, kind)
  const geometry = useMemo(() => geometryFor(kind), [kind])

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const o = new THREE.Object3D()
    const color = new THREE.Color()
    const parts = ordered ? ordered.list.map((entry) => entry.item) : items
    // Reuse the sorted dimensions for the much smaller planar reflection.
    mesh.userData.mirrorSizes = ordered ? Float32Array.from(ordered.list, (part) => part.size) : null
    mesh.userData.groundFinish = kind === 'road' || kind === 'paver' || kind === 'turf'
    mesh.count = parts.length
    parts.forEach(([x, y, z, w, h, d, c, yaw = 0, pitch = 0, roll = 0], i) => {
      o.position.set(x, y, z)
      o.scale.set(w, h, d)
      o.rotation.set(pitch, yaw, roll, 'YXZ')
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
      mesh.setColorAt(i, color.set(c))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.matrixAutoUpdate = false
    mesh.updateMatrix()
    mesh.computeBoundingSphere()
    if (ordered || shadowCutoff !== undefined) mesh.computeBoundingBox()
  }, [items, ordered, shadowCutoff, kind])

  useEffect(() => {
    if (!ordered && shadowCutoff === undefined) return
    return registerCameraLod((cameraPos, _alt, detail) => {
      const mesh = ref.current
      if (!mesh?.boundingBox) return
      const box = ordered ? ordered.box : lodBox
      const physicalDistance = box.copy(mesh.boundingBox).applyMatrix4(mesh.matrixWorld).distanceToPoint(cameraPos)
      const distance = physicalDistance / detail
      if (kind === 'cylinder' || kind === 'disk') {
        const far = kind === 'cylinder' ? distantCylinder : distantDisk
        mesh.geometry = distance > (mesh.geometry === far ? 92 : 104) ? far : geometry
      }

      if (ordered) {
        const tier = useShaderPackStore.getState().renderTier
        const travel = Math.max(0, Math.min(1, (cameraPos.y - 80) / 80))
        const aerial = tier === 'balanced' || tier === 'performance' ? travel * 0.003 : 0
        // In the laptop profile, a distant strip narrower than a couple of
        // pixels is hidden before either the main or reflected draw.
        const fine = tier === 'performance' ? Math.max(0, distance - 14) * .0045 : 0
        const min = Math.max(fine, distance * Math.max(aerial, ordered.original ? (kind === 'stone' ? 0.004 : 0.0021) : 0))
        let lo = 0
        let hi = ordered.list.length
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (ordered.list[mid].size >= min) lo = mid + 1
          else hi = mid
        }
        mesh.count = lo
      }

      if (shadowCutoff !== undefined && castsShadowBase) {
        mesh.castShadow = physicalDistance < shadowCutoff
      }
    })
  }, [ordered, shadowCutoff, castsShadowBase, lodBox, kind, geometry])

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, shared ?? undefined, items.length]}
      castShadow={castsShadowBase}
      receiveShadow
      frustumCulled
    >
      {kind === 'glass' && reflection ? (
        <ShopGlass at={reflection} />
      ) : kind === 'steel' ? (
        <CoatedSteel />
      ) : kind === 'metal' ? (
        <PolishedMetal />
      ) : kind === 'wall' ? (
        <CampusSurface id="beige_wall_001" color="#ffffff" repeat={[0.23, 0.23]} />
      ) : kind === 'turf' ? (
        <CampusSurface id="grass_ground" repeat={[0.48, 0.48]} />
      ) : kind === 'road' ? (
        <CampusSurface id="asphalt_02" repeat={[1 / 7, 1 / 7]} />
      ) : kind === 'paver' ? (
        <CampusSurface id="precast_stone_paving" repeat={[0.34, 0.34]} />
      ) : null}
    </instancedMesh>
  )
}
