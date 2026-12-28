import { Html, Line, PivotControls } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { Matrix4, Mesh, Raycaster, Vector2, Vector3 } from 'three'
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh'
import { useCampusEditorStore } from '../../store/campusEditorStore'
import { measureSpan } from '../../service/measurement'
import type { XYZ } from '../../config/planScale'

// Only build trees for the actual surfaces while using the ruler. No global
// Mesh.prototype override and no extra acceleration structures on unit boxes.
function usePickSurface() {
  const { gl, camera, scene } = useThree()
  useEffect(() => {
    const canvas = gl.domElement,
      ray = new Raycaster(),
      pointer = new Vector2()
    ray.firstHitOnly = true
    function click(event: MouseEvent) {
      if (!event.shiftKey || event.button !== 0 || document.pointerLockElement) return
      event.preventDefault()
      event.stopImmediatePropagation()
      const root = scene.getObjectByName('campus-plan')
      if (!root) return
      const rect = canvas.getBoundingClientRect()
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((event.clientY - rect.top) / rect.height) * 2,
      )
      ray.setFromCamera(pointer, camera)
      const meshes: Mesh[] = []
      root.traverseVisible((obj) => {
        if (!(obj instanceof Mesh) || 'isLine2' in obj || 'isLineSegments2' in obj) return
        for (let node: typeof obj.parent = obj; node && node !== root; node = node.parent)
          if (node.userData.ignoreRuler) return
        const g = obj.geometry
        if (!g.attributes.position || !g.attributes.position.count) return
        if (!('isInstancedMesh' in obj) && g.attributes.position.count > 1200 && !g.attributes.skinIndex) {
          g.boundsTree ??= new MeshBVH(g, { maxLeafTris: 12 })
          obj.raycast = acceleratedRaycast
        }
        meshes.push(obj)
      })
      const hit = ray.intersectObjects(meshes, false)[0]
      if (hit) useCampusEditorStore.getState().pickPoint(hit.point.toArray() as XYZ)
    }
    canvas.addEventListener('click', click, true)
    return () => canvas.removeEventListener('click', click, true)
  }, [camera, scene, gl])
}
function Handle({ point }: { point: XYZ }) {
  const matrix = useMemo(() => new Matrix4().makeTranslation(...point), [point])
  const { active, setPin, setDragging } = useCampusEditorStore()
  return (
    <PivotControls
      matrix={matrix}
      fixed
      scale={68}
      disableRotations
      disableScaling
      depthTest={false}
      onDragStart={() => setDragging(true)}
      onDrag={(m) => {
        matrix.copy(m)
      }}
      onDragEnd={() => {
        setPin(active, new Vector3().setFromMatrixPosition(matrix).toArray() as XYZ)
        setDragging(false)
      }}
    />
  )
}
export function DevToolsRig() {
  usePickSurface()
  const { pins, active } = useCampusEditorStore()
  const { A, B } = pins,
    point = pins[active]
  return (
    <group>
      {(['A', 'B'] as const).map((end) => {
        const p = pins[end]
        return (
          p && (
            <Html key={end} position={p} center style={{ pointerEvents: 'none' }} zIndexRange={[19, 16]}>
              <span className={'pin-label pin-' + end}>{end}</span>
            </Html>
          )
        )
      })}
      {point && <Handle key={active} point={point} />}
      {A && B && (
        <>
          <Line
            points={[A, B]}
            color="#ffbd45"
            depthTest={false}
            transparent
            renderOrder={110}
            lineWidth={2.5}
          />
          <Line
            points={[A, [B[0], A[1], B[2]], B]}
            color="#73ffe0"
            dashed
            dashSize={0.6}
            gapSize={0.38}
            depthTest={false}
            transparent
            renderOrder={109}
            lineWidth={1.5}
          />
          <Html
            position={[(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2]}
            center
            zIndexRange={[19, 16]}
            style={{ pointerEvents: 'none' }}
          >
            <span className="span-label">{measureSpan(A, B).length.toFixed(2)} m</span>
          </Html>
        </>
      )}
    </group>
  )
}
