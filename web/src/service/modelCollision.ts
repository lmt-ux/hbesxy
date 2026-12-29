import { Euler, Matrix4, Vector3 } from 'three'
import { metresPerUnit } from '../config/planScale'
import type { Kit, Part } from '../engine/siteKit/kitBuilder'
import { registerSolids, type Solid } from './walkCollision'

// Capture the model once, before distance-based rendering hides small parts.
// Dimensions are in plan units on X/Z, metres on Y. Keep independent pieces
// so a railing, a glazed doorway and the storey above it don't fill a hall.
export function modelSolids(kit: Kit, world: Matrix4): Solid[] {
  const result: Solid[] = []
  const parent = new Matrix4().makeScale(1 / metresPerUnit, 1, 1 / metresPerUnit).multiply(world)
  const matrix = new Matrix4()
  const rotation = new Euler(0, 0, 0, 'YXZ')
  const size = new Vector3()
  const a = new Vector3(), b = new Vector3()

  function rail(radius: number) {
    const dx = b.x - a.x, dz = b.z - a.z
    const length = Math.hypot(dx, dz)
    // Follow the height of a raked rail locally. Its high end shouldn't
    // obstruct a lower path under the flight.
    const n = Math.max(1, Math.ceil(Math.abs(b.y - a.y) / 0.22))
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const h = Math.abs(b.y - a.y) / n + 2 * radius
      result.push({ area: [a.x + t * dx, a.z + t * dz, length / n + 2 * radius, 2 * radius, Math.atan2(-dz, dx)],
        base: a.y + t * (b.y - a.y) - h / 2, height: h })
    }
  }
  for (const [from, to, radius] of kit.rails) {
    a.fromArray(from).applyMatrix4(parent)
    b.fromArray(to).applyMatrix4(parent)
    rail(radius)
  }

  function add([x, y, z, w, h, d, , yaw = 0, pitch = 0, roll = 0]: Part) {
    if (w <= 0 || d <= 0 || h <= 0) return
    // Exclude paint, grout and surface trims. Retain thin rails, tabletops
    // and seat boards, even when the only supports are at either end.
    if (h < 0.32 && (h < 0.018 || Math.max(w, d) < 0.36)) return
    matrix.makeRotationFromEuler(rotation.set(pitch, yaw, roll))
      .scale(size.set(w, h, d)).setPosition(x, y, z).premultiply(parent)
    const m = matrix.elements
    const height = Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9])
    const base = m[13] - height / 2
    // The highest accessible outdoor surface is the rear grandstand tier.
    if (base > 12 || base + height < -14) return
    if (pitch || roll) {
      const axis = w >= d ? 0 : 8
      if (Math.min(w, d) <= 0.25 && h <= 0.25) {
        a.set(m[12] - m[axis]/2, m[13] - m[axis+1]/2, m[14] - m[axis+2]/2)
        b.set(m[12] + m[axis]/2, m[13] + m[axis+1]/2, m[14] + m[axis+2]/2)
        rail(Math.max(h, Math.min(w, d)) / 2)
        return
      }
      // Pitched decks and stringers have their own stair height profile.
      if (Math.abs(m[1]) + Math.abs(m[9]) > 0.3 && h < Math.max(w, d)) return
    }
    const angle = Math.atan2(-m[2], m[0])
    const c = Math.cos(angle), s = Math.sin(angle)
    const span = (u: number, v: number) =>
      Math.abs(m[0]*u + m[2]*v) + Math.abs(m[4]*u + m[6]*v) + Math.abs(m[8]*u + m[10]*v)
    result.push({ area: [m[12], m[14], span(c, -s), span(s, c), angle], base, height })
  }
  for (const parts of [kit.walls, kit.glass, kit.boxes, kit.steel, kit.metal, kit.cylinders, kit.lit, kit.stones])
    for (const part of parts) add(part)
  return result
}

// Single mounting contract shared by rendered SiteKit and regression fixtures.
// Model parts and explicit planned solids retain independent cleanup.
export function registerKitSolids(kit:Kit,world:Matrix4){
  const removeParts=registerSolids(modelSolids(kit,world),true)
  const removeFurniture=registerSolids(kit.solids)
  return()=>{removeParts();removeFurniture()}
}
