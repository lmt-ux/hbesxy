// The street meets the sundial walk at grade. Only the planted bank
// behind the parapet drops to the ground-floor classroom entrance.
export const sundialCorner = {
  west: 160.5,
  lawnX: 174.24,
  lawnZ: -24.42,
  south: -14.5,
  east: 182.9,
  wallZ: -30.364,
  wallEndX: 181.65,
  planterNorth: -26.5,
  planterWest: 177.55,
  top: 0.12,
}
const c = sundialCorner
export function cornerWalk(x: number, z: number): number | undefined {
  if (x < c.west || x >= c.east || z >= c.south || z < (x < 175 ? -30 : c.wallZ)) return undefined
  if (x < c.lawnX && z > c.lawnZ) return undefined
  return c.top
}
// Retain the terrain samples along the grass and the classroom foundation.
export const cornerTerrainX = [c.west - 0.08, c.west, c.lawnX - 0.08, c.lawnX, c.east, c.east + 0.08]
export const cornerTerrainZ = [c.wallZ - 0.06, c.wallZ, -30, c.lawnZ, c.lawnZ + 0.08, c.south, c.south + 0.08]
export function cutSundialCorner(x: number, z: number, base: number) {
  if (
    x < c.west - 0.001 ||
    x > c.east + 0.001 ||
    z < c.wallZ - 0.001 ||
    z > c.south + 0.001 ||
    (x < c.lawnX - 0.001 && z > c.lawnZ + 0.001) ||
    (x < 175 && z < -30)
  )
    return base
  return Math.min(base, c.top - 0.23)
}
