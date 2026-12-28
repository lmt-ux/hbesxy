import { Box3, type Camera, Matrix4, Plane, Vector3, Vector4 } from 'three'

// The four sides of the pyramid from the reflected eye through the lake's
// bounds. Rejecting spheres outside it also works for high or distant views.
export class LakeFootprint {
  private readonly sides = [new Plane(), new Plane(), new Plane(), new Plane()]
  private readonly mirroredEye = new Vector3()

  set(eye: Vector3, lake: Box3) {
    const h = Math.max(eye.y - lake.max.y, 0.001)
    const p = this.mirroredEye.set(eye.x, lake.max.y - h, eye.z)
    // Margin for the displacement of the reflection by moving waves.
    const pad = 1.5
    const [west, east, north, south] = this.sides
    west.normal.set(h, eye.x - lake.min.x + pad, 0)
    east.normal.set(-h, lake.max.x - eye.x + pad, 0)
    north.normal.set(0, eye.z - lake.min.z + pad, h)
    south.normal.set(0, lake.max.z - eye.z + pad, -h)
    for (const side of this.sides) side.setFromNormalAndCoplanarPoint(side.normal.normalize(), p)
  }

  intersectsBox(box: Box3) {
    for (const side of this.sides) {
      const { x, y, z } = side.normal
      // Support point on the positive side of the plane.
      const d = x * (x < 0 ? box.min.x : box.max.x)
              + y * (y < 0 ? box.min.y : box.max.y)
              + z * (z < 0 ? box.min.z : box.max.z)
      if (d + side.constant < 0) return false
    }
    return true
  }

  intersects(center: Vector3, radius: number) {
    for (const side of this.sides) {
      if (side.distanceToPoint(center) < -radius) return false
    }
    return true
  }
}

// Clip the water rectangle against the reflected eye before the perspective
// divide. A corner behind the camera must never invert the scissor rectangle.
export class LakeScissor {
  private readonly corners = Array.from({ length: 4 }, () => new Vector4())
  private readonly projection = new Matrix4()
  private readonly rect = new Vector4()
  private readonly edge = new Vector4()

  get(camera: Camera, lake: Box3, width: number, height: number) {
    const { min, max } = lake
    const m = this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const v = this.corners
    v[0].set(min.x, max.y, min.z, 1).applyMatrix4(m)
    v[1].set(max.x, max.y, min.z, 1).applyMatrix4(m)
    v[2].set(max.x, max.y, max.z, 1).applyMatrix4(m)
    v[3].set(min.x, max.y, max.z, 1).applyMatrix4(m)
    let left = 1, bottom = 1, right = -1, top = -1
    const near = .001
    for (let i = 0; i < 4; i++) {
      const a = v[i], b = v[(i + 1) % 4]
      for (let j = 0; j < 2; j++) {
        if (j ? (a.w < near) === (b.w < near) : a.w < near) continue
        const p = j ? this.edge.lerpVectors(a, b, (near - a.w) / (b.w - a.w)) : a
        const x = p.x / p.w, y = p.y / p.w
        left = Math.min(left, x)
        bottom = Math.min(bottom, y)
        right = Math.max(right, x)
        top = Math.max(top, y)
      }
    }
    // Include the ripple offset and bilinear footprint in texels.
    const margin = Math.ceil(width * .016) + 2
    const x0 = Math.max(0, Math.floor((left + 1) * width * .5) - margin)
    const y0 = Math.max(0, Math.floor((bottom + 1) * height * .5) - margin)
    const x1 = Math.min(width, Math.ceil((right + 1) * width * .5) + margin)
    const y1 = Math.min(height, Math.ceil((top + 1) * height * .5) + margin)
    if (x1 <= x0 || y1 <= y0) return this.rect.set(0, 0, width, height)
    return this.rect.set(x0, y0, x1 - x0, y1 - y0)
  }
}
