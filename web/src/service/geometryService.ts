import * as THREE from 'three'
import { ADDITION, Brush, CSGOperation, Evaluator, SUBTRACTION } from 'three-bvh-csg'
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh'

let bvhPatched = false

/**
 * Enables three-mesh-bvh accelerated raycasting on Three.js BufferGeometry & Mesh globally once.
 */
export function ensureMeshBvhPatched(): void {
  if (bvhPatched) return
  THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree
  THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree
  THREE.Mesh.prototype.raycast = acceleratedRaycast
  bvhPatched = true
}

/**
 * Computes a BVH bounds tree for complex terrain/stair meshes for fast spatial queries.
 */
export function attachGeometryBvh(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geometry.attributes?.position || geometry.attributes.position.count === 0) {
    return geometry
  }
  ensureMeshBvhPatched()
  if (!geometry.boundsTree) {
    geometry.computeBoundsTree()
  }
  return geometry
}

export { clipPolygons2D, multiPolygonToGroundShapes, type PolygonOp } from './planarGeometry'

/**
 * Builds a smooth 3D road/track ribbon geometry from control points via THREE.CatmullRomCurve3.
 */
export function createCurveRibbonGeometry(
  controlPoints: [number, number, number][],
  width: number,
  segments = 64,
  closed = false,
): THREE.BufferGeometry {
  const vectors = controlPoints.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  const curve = new THREE.CatmullRomCurve3(vectors, closed, 'catmullrom', 0.5)
  const halfW = width * 0.5

  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const up = new THREE.Vector3(0, 1, 0)
  const tangent = new THREE.Vector3()
  const side = new THREE.Vector3()

  let accLen = 0
  let prevPt: THREE.Vector3 | null = null

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const pt = curve.getPointAt(t)
    curve.getTangentAt(t, tangent).normalize()
    side.crossVectors(tangent, up).normalize()

    if (prevPt) accLen += pt.distanceTo(prevPt)
    prevPt = pt

    const left = pt.clone().addScaledVector(side, -halfW)
    const right = pt.clone().addScaledVector(side, halfW)

    positions.push(left.x, left.y, left.z, right.x, right.y, right.z)
    uvs.push(0, accLen / width, 1, accLen / width)

    if (i < segments) {
      const base = i * 2
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

const sharedCsgEvaluator = new Evaluator()

/**
 * Applies a CSG boolean operation (subtraction for archways/doorways/windows, addition for annexes)
 * using three-bvh-csg and returns the merged BufferGeometry.
 */
export function evaluateCsgGeometry(
  baseGeom: THREE.BufferGeometry,
  cutterGeom: THREE.BufferGeometry,
  cutterMatrix: THREE.Matrix4,
  operation: CSGOperation = SUBTRACTION,
): THREE.BufferGeometry {
  const baseBrush = new Brush(baseGeom)
  baseBrush.updateMatrixWorld()

  const cutterBrush = new Brush(cutterGeom)
  cutterBrush.applyMatrix4(cutterMatrix)
  cutterBrush.updateMatrixWorld()

  const result = sharedCsgEvaluator.evaluate(baseBrush, cutterBrush, operation)
  result.geometry.computeVertexNormals()
  return result.geometry
}

export { ADDITION, SUBTRACTION }
