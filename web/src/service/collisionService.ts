import { blocked } from './walkCollision'
import { terrainService } from './terrainService'
import * as THREE from 'three'
import { AABB } from '../domain/camera'
import { CAMERA_CONFIG } from '../config/campusConfig'
import { CAMPUS_SCENE_MODULES } from '../scenes/registry'

/**
 * Spatial collision service: aggregates colliders from all registered scene modules.
 */
export const collisionService = {
  getAllColliders(): AABB[] {
    return CAMPUS_SCENE_MODULES.flatMap((mod) => mod.getColliders())
  },

  resolvePosition(x: number, z: number, colliders: AABB[]): [number, number] {
    let rx = THREE.MathUtils.clamp(x, CAMERA_CONFIG.minX, CAMERA_CONFIG.maxX)
    let rz = THREE.MathUtils.clamp(z, CAMERA_CONFIG.minZ, CAMERA_CONFIG.maxZ)

    for (const box of colliders) {
      if (rx > box.minX && rx < box.maxX && rz > box.minZ && rz < box.maxZ) {
        const dl = Math.abs(rx - box.minX)
        const dr = Math.abs(box.maxX - rx)
        const dt = Math.abs(rz - box.minZ)
        const db = Math.abs(box.maxZ - rz)
        const min = Math.min(dl, dr, dt, db)
        if (min === dl) rx = box.minX - 0.08
        else if (min === dr) rx = box.maxX + 0.08
        else if (min === dt) rz = box.minZ - 0.08
        else rz = box.maxZ + 0.08
      }
    }
    // Teleports can land on a seat or between overlapping wall bounds.
    // Pick the nearest free point without changing the normal walking path.
    const clear = (u: number, v: number) =>
      u >= CAMERA_CONFIG.minX && u <= CAMERA_CONFIG.maxX &&
      v >= CAMERA_CONFIG.minZ && v <= CAMERA_CONFIG.maxZ &&
      !blocked(u, v, terrainService.getWalkHeight(u, v), colliders)
    if (!clear(rx, rz)) {
      for (let r = 0.12; r <= 12; r += 0.12) {
        for (let i = 0; i < 32; i++) {
          const a = i * Math.PI / 16, u = rx + Math.cos(a) * r, v = rz + Math.sin(a) * r
          if (clear(u, v)) return [u, v]
        }
      }
    }
    return [rx, rz]
  },
}
