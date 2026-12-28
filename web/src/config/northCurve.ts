// North retaining wall, fence and Chongde South Road follow the photographed arc
// (reference image / 211242). Plan units; 1 unit = 1.2 m.
const WALL_Z = -80.52
const PEAK_X = 478
const WEST_X = 454
const EAST_X = 612
const BOW = 1.58

const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const smooth = (t: number) => {
  const u = clamp01(t)
  return u * u * (3 - 2 * u)
}

export function northWallBow(x: number) {
  if (x <= WEST_X || x >= EAST_X) return 0
  const t = x < PEAK_X ? (x - WEST_X) / (PEAK_X - WEST_X) : (EAST_X - x) / (EAST_X - PEAK_X)
  return BOW * smooth(t)
}

export function northWallZ(x: number) {
  return WALL_Z - northWallBow(x)
}

export function northFenceZ(x: number) {
  return northWallZ(x) + 0.63
}

export function northHedgeZ(x: number) {
  return northWallZ(x) - 0.49
}

export function northRoadEdge(x: number) {
  if (x < WEST_X || x > EAST_X) return -81.35
  return northWallZ(x) - 0.67
}

export const northWallTop = 3.78
