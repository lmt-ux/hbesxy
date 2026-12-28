import { DirectionalLight, Matrix4, Vector3 } from 'three'

// Radii include the CSM transition band, camera travel between updates
// and a small guard for PCF. Distances are in world metres.
export const shadowBands = [
  { radius: 48, travel: 4, depth: 180, split: 42 },
  { radius: 315, travel: 20, depth: 380, split: 255 },
] as const

// At altitude the eye can be hundreds of metres from the visible ground.
// Fit the far cascade to the full campus instead of empty space around the eye.
export const aerialBand = { radius: 540, depth: 650, split: 1650 }
export const campusCenter = new Vector3(355, 8, -25)

const basis = new Matrix4()
const right = new Vector3()
const up = new Vector3()
const origin = new Vector3()
const vertical = new Vector3(0, 1, 0)

// Fit one orthographic shadow to a sphere instead of the forward frustum.
// Only translation and solar direction affect this projection. Snap in
// light space so nearby stone seams and foliage don't crawl as we walk.
export function anchorShadow(light: DirectionalLight, index: number, eye: Vector3, direction: Vector3, aerial = false) {
  const { radius, depth } = aerial ? aerialBand : shadowBands[index]
  const { camera, mapSize } = light.shadow
  const step = (2 * radius) / mapSize.x
  basis.lookAt(origin, direction, vertical)
  right.setFromMatrixColumn(basis, 0)
  up.setFromMatrixColumn(basis, 1)
  const x = eye.dot(right),
    y = eye.dot(up)
  light.position
    .copy(eye)
    .addScaledVector(right, Math.round(x / step) * step - x)
    .addScaledVector(up, Math.round(y / step) * step - y)
    .addScaledVector(direction, -depth)
  light.target.position.copy(light.position).add(direction)
  camera.far = aerial ? 1320 : 720
  camera.right = camera.top = radius
  camera.left = camera.bottom = -radius
  camera.updateProjectionMatrix()
  light.shadow.needsUpdate = true
}

export function radialCascades(chunk: string) {
  return chunk
    .replace('float linearDepth = (vViewPosition.z)', 'float linearDepth = length(vViewPosition)')
    .replace('dist / margin', 'dist / max(margin, 1e-6)')
}
