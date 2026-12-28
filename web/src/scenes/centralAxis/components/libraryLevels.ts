import { library, lerp01 } from '../../../config/axisLevels'
import type { Kit } from '../../../engine/components/SiteKit'

// The surveyed elevations of the wings use a 3.20 m entrance datum.
// Extend the spandrel only, keeping the lower walkways and upper rooms intact.
export const galleryLift = library.y - 3.2
export function fitLibraryWing(kit: Kit, sill: number, head: number) {
  const level = (y: number) => y + galleryLift * lerp01(sill, head, y)
  for (const parts of [kit.boxes, kit.walls, kit.steel, kit.metal, kit.glass, kit.lit, kit.cylinders]) {
    for (const part of parts) {
      const low = level(part[1] - part[4] / 2)
      const high = level(part[1] + part[4] / 2)
      part[1] = (low + high) / 2
      part[4] = high - low
    }
  }
}
