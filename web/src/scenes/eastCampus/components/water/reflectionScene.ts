import { Box3, InstancedMesh, type Light, type Mesh, type WebGLRenderTarget, Scene, Sphere, Vector3 } from 'three'
import { LakeFootprint, LakeScissor } from './reflectionBudget'

// Mirror the live transforms and materials without reparenting or changing
// visibility. The water render is synchronous inside Three's main pass.
export function createReflectionScene(ultra = false) {
  const mirror = new Scene()
  mirror.matrixWorldAutoUpdate = false
  const bounds = new Sphere()
  const box = new Box3()
  const size = new Vector3()
  const lake = new Box3()
  const footprint = new LakeFootprint()
  const scissor = new LakeScissor()
  const trimmed = new Map<InstancedMesh, number>()
  let liveTarget: WebGLRenderTarget | null = null
  mirror.onBeforeRender = (renderer, _, camera) => {
    const target = renderer.getRenderTarget()
    if (!target) return
    liveTarget = target
    // Water restores the previous target (and its own scissor) after render.
    renderer.state.scissor(scissor.get(camera, lake, target.width, target.height))
    renderer.state.setScissorTest(true)
  }

  function restore() {
    for (const [mesh, count] of trimmed) mesh.count = count
    trimmed.clear()
  }

  function select(scene: Scene, eye: Vector3, water: Mesh, waterBounds: Box3, lightweight = false) {
    lake.copy(waterBounds)
    footprint.set(eye, lake)
    mirror.environment = scene.environment
    mirror.environmentRotation.copy(scene.environmentRotation)
    mirror.environmentIntensity = scene.environmentIntensity
    mirror.background = scene.background
    mirror.backgroundRotation.copy(scene.backgroundRotation)
    mirror.backgroundIntensity = scene.backgroundIntensity
    mirror.fog = scene.fog
    const objects = mirror.children
    objects.length = 0
    scene.traverseVisible((node) => {
      if ((node as Light).isLight) {
        objects.push(node)
        return
      }
      const obj = node as Mesh
      if (!obj.isMesh || obj === water || obj.children.length || obj.userData.skipMirror) return
      if (obj.frustumCulled && obj.renderOrder <= 500) {
        const batch = obj instanceof InstancedMesh
        if (batch && !obj.count) return
        const shape = batch ? obj : obj.geometry
        if (!shape.boundingSphere) shape.computeBoundingSphere()
        if (!shape.boundingSphere) return
        bounds.copy(shape.boundingSphere).applyMatrix4(obj.matrixWorld)
        if (!ultra) {
          // Most of the campus lies outside the catchment. Reject it before
          // transforming eight box corners or testing the four side planes.
          const { x, z } = bounds.center
          const margin = bounds.radius + 86
          if (x < lake.min.x - margin || x > lake.max.x + margin ||
              z < lake.min.z - margin || z > lake.max.z + margin) return
          if (bounds.radius < (lightweight ? .034 : .022) * bounds.distanceToPoint(eye)) return
          if (lightweight && obj.userData.mirrorPlant) return
        }
        if (!footprint.intersects(bounds.center, bounds.radius)) return
        if (!shape.boundingBox) shape.computeBoundingBox()
        if (!shape.boundingBox) return
        box.copy(shape.boundingBox).applyMatrix4(obj.matrixWorld)
        if (box.max.y < lake.max.y || !footprint.intersectsBox(box)) return
        if (!ultra) {
          // Distance from the shore limits small details, never the age of a
          // capture. Keep the bridge, façades, tree crowns and skyline.
          const dx = Math.max(0, lake.min.x - box.max.x, box.min.x - lake.max.x)
          const dz = Math.max(0, lake.min.z - box.max.z, box.min.z - lake.max.z)
          const bank = Math.sqrt(dx * dx + dz * dz)
          box.getSize(size)
          const distance = box.distanceToPoint(eye)
          // Flat asphalt under the raised banks is invisible from the virtual
          // eye. Avoid shading the whole merged road network a second time.
          if (!Array.isArray(obj.material) && obj.material.userData.campusPbrId === 'asphalt_02' && size.y < 12) return
          if (lightweight && bank > 14 && size.y < 8) return
          if (bank > 8 && (obj.userData.groundFinish || size.y < .8)) return
          if (bank > 20 && (size.y < 5 || obj.renderOrder === 500)) return
          if (bank > 46 && size.y < 12) return
          if (bank > 86) return
          if (distance > 28 && obj.geometry.type === 'CylinderGeometry') return
          if (distance > 45 && size.y < 1.2 && bank > 3) return
          const sizes: Float32Array | undefined = obj.userData.mirrorSizes
          if (batch && sizes) {
            // KitBatch sorts once from thickest to thinnest. Omit subpixel
            // strips by changing only draw count, with no GPU buffer upload.
            const threshold = Math.max(.072, distance * (lightweight ? .017 : .012))
            let lo = 0, hi = obj.count
            while (lo < hi) {
              const mid = (lo + hi) >> 1
              if (sizes[mid] >= threshold) lo = mid + 1
              else hi = mid
            }
            if (!lo) return
            if (lo !== obj.count) {
              trimmed.set(obj, obj.count)
              obj.count = lo
            }
          }
        }
      }
      objects.push(obj)
    })
    return mirror
  }
  return Object.assign(select, {
    restore,
    // Water r169 owns its mirror target in a closure. Resize the observed
    // target only BEFORE the next mirror draw, never while it is bound.
    resize(width: number) {
      if (liveTarget && liveTarget.width !== width) liveTarget.setSize(width, Math.round(width * .625))
    },
    dispose() { liveTarget?.dispose(); liveTarget = null },
  })
}
