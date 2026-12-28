import polygonClipping, { MultiPolygon, Pair, Polygon } from 'polygon-clipping'
import * as THREE from 'three'
export type PolygonOp = 'union' | 'difference' | 'intersection' | 'xor'

/**
 * Applies exact 2D boolean clipping (road intersections, lawn/plaza cutouts) using polygon-clipping.
 */
export function clipPolygons2D(
  op: PolygonOp,
  subject: Polygon | MultiPolygon,
  ...clips: (Polygon | MultiPolygon)[]
): MultiPolygon {
  switch (op) {
    case 'union':
      return polygonClipping.union(subject, ...clips)
    case 'difference':
      return polygonClipping.difference(subject, ...clips)
    case 'intersection':
      return polygonClipping.intersection(subject, ...clips)
    case 'xor':
      return polygonClipping.xor(subject, ...clips)
  }
}

/**
 * Converts a 2D clipped MultiPolygon (in XZ campus coordinates) into Three.js Shape objects
 * laid flat on the ground plane via rotateX(-Math.PI / 2).
 */
export function multiPolygonToGroundShapes(multiPoly: MultiPolygon): THREE.Shape[] {
  const shapes: THREE.Shape[] = []
  for (const poly of multiPoly) {
    if (poly.length === 0 || poly[0].length < 3) continue
    const shape = ringToShape(poly[0])
    for (let i = 1; i < poly.length; i++) {
      if (poly[i].length >= 3) {
        shape.holes.push(ringToPath(poly[i]))
      }
    }
    shapes.push(shape)
  }
  return shapes
}

function ringToShape(ring: Pair[]): THREE.Shape {
  const shape = new THREE.Shape()
  ring.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, -z)
    else shape.lineTo(x, -z)
  })
  shape.closePath()
  return shape
}

function ringToPath(ring: Pair[]): THREE.Path {
  const path = new THREE.Path()
  ring.forEach(([x, z], idx) => {
    if (idx === 0) path.moveTo(x, -z)
    else path.lineTo(x, -z)
  })
  path.closePath()
  return path
}
