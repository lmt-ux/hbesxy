import { BoxGeometry, CylinderGeometry, Matrix4, Shape, ExtrudeGeometry } from 'three'
import { evaluateCsgGeometry } from '../../service/geometryService'

// One circular segment defines both the carved lintel and its projecting trim.
const radius = 7.55,
  center = 4.38
export const archTop = (u: number) => center + Math.sqrt(radius ** 2 - u ** 2)
export function gymPortal() {
  const blank = new BoxGeometry(8.33, 2.97, 1.42).translate(0, 11.74, 0)
  const cutter = new CylinderGeometry(radius, radius, 3.65, 128)
  const matrix = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, center, 0)
  const lintel = evaluateCsgGeometry(blank, cutter, matrix)
  blank.dispose()
  cutter.dispose()
  const angle = Math.asin(4.13 / radius)
  const trim = new Shape()
  trim.absarc(0, center, radius + 0.18, Math.PI / 2 - angle, Math.PI / 2 + angle, false)
  trim.absarc(0, center, radius - 0.17, Math.PI / 2 + angle, Math.PI / 2 - angle, true)
  trim.closePath()
  const molding = new ExtrudeGeometry(trim, {
    depth: 0.31,
    bevelSize: 0.025,
    bevelThickness: 0.028,
    bevelSegments: 2,
    curveSegments: 30,
  })
  return { lintel, molding }
}
