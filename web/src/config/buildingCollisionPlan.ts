import { terraceLift } from './axisLevels'
import { labBlocks, type Footprint } from './sitePlan'
import { CANTEEN_LEVELS } from './canteenOuter'

// LabStreet's two entrance granite treads are horizontal, not a full-height
// barrier. Derive their walkable surfaces from the actual model dimensions.
// The existing opaque shell and glazed doors still supply wall collision.
export function labEntranceWalk(x: number, z: number): number | undefined {
  for (const [cx, cz, , depth] of labBlocks) {
    if (Math.abs(x - cx) > 13.93 / 2) continue
    const dir = cz > 73 ? -1 : 1
    const face = cz + dir * depth / 2
    const v = dir * (z - face)
    // Check the upper tread first, since the lower slab lies under it.
    for (const i of [1, 0]) {
      const centre = 1.41 - i * 0.22
      const halfDepth = (2.83 - i * 0.44) / 2
      if (v >= centre - halfDepth && v <= centre + halfDepth) {
        return terraceLift + 0.135 + i * 0.085 + (0.17 + i * 0.17) / 2
      }
    }
  }
}

// Main structural limestone massing blocks (x, y, z, w, h, d)
const WALL_H = CANTEEN_LEVELS.wall2TopY - 0.44 // 9.41 m
const WALL_CY = 0.44 + WALL_H / 2 // 5.145 m

// Main 4 wings + 2-story West Annex Wing + Monumental Stepped South Portal Piers
export const CANTEEN_LIMESTONE_BLOCKS: [number, number, number, number, number, number][] = [
  // 4 core courtyard wings
  [289.5, WALL_CY, -154, 21, WALL_H, 56], // West hall (x=279..300)
  [324.5, WALL_CY, -152, 21, WALL_H, 52], // East hall (x=314..335)
  [322.5, WALL_CY, -180, 17, WALL_H, 4], // NE recess backing
  [307, WALL_CY, -175.5, 14, WALL_H, 13], // North hall
  [307, WALL_CY, -135.2, 14, WALL_H, 7.6], // South hall behind recessed atrium
  // Protruding 2-story West Annex Wing (reference image)
  [277.0, WALL_CY, -148.7, 4.4, WALL_H, 25.8],
  [273.3, 2.38, -137.4, 2.95, 4.3, 0.42], // 1-story west arcade south stone return
  // Monumental Stepped-In South Main Entrance Portal Piers (reference image 1:1!)
  // Left (West) stepped limestone piers: outer broad block -> slit 1 -> fin -> slit 2 -> inner reveal
  [294.1, 4.72, -125.62, 4.8, 8.56, 1.56],
  [297.55, 4.72, -126.15, 1.25, 8.56, 1.15],
  [299.55, 4.72, -127.05, 1.85, 8.56, 2.4],
  // Right (East) symmetrical stepped limestone piers
  [319.9, 4.72, -125.62, 4.8, 8.56, 1.56],
  [316.45, 4.72, -126.15, 1.25, 8.56, 1.15],
  [314.45, 4.72, -127.05, 1.85, 8.56, 2.4],
  // Two slender freestanding square limestone columns inside the recessed double-height portal
  [303.55, 4.85, -127.15, 0.56, 8.85, 0.56],
  [310.45, 4.85, -127.15, 0.56, 8.85, 0.56],
  // Recessed South Portal Warm Limestone Ceiling Soffit
  [307.0, 9.08, -127.55, 27.6, 0.34, 6.2],
]

// Tall stone walls and freestanding entrance piers block the body. The
// high recessed soffit is genuinely overhead, not a ground-level wall.
export const canteenLimestoneFootprints: Footprint[] = CANTEEN_LIMESTONE_BLOCKS
  .filter(([, y, , , h]) => y - h / 2 < 2)
  .map(([x, , z, w, , d]) => [x, z, w, d])

// Extend the existing granite by only the missing .45 plan units to meet
// the bottom aluminium doorway threshold at z = -130.45.
export const canteenPortalPaving: [number, number, number, number] = [307, -128.125, 17.6, 4.65]
export const canteenPortalY = CANTEEN_LEVELS.apronY + 0.006
export function canteenPortalWalk(x: number, z: number): number | undefined {
  const [cx, cz, w, d] = canteenPortalPaving
  if (Math.abs(x - cx) <= w / 2 && Math.abs(z - cz) <= d / 2) return canteenPortalY
}
