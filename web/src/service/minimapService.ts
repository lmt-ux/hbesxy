import { CampusBounds } from '../domain/campus'

/**
 * Coordinate projection service for the 2D HUD minimap.
 */
export const minimapService = {
  worldToSvg(x: number, z: number, bounds: CampusBounds): { mx: number; mz: number } {
    const spanX = bounds.maxX - bounds.minX
    const spanZ = bounds.maxZ - bounds.minZ
    const mx = ((x - bounds.minX) / spanX) * 168 + 6
    const mz = ((z - bounds.minZ) / spanZ) * 140 + 6
    return { mx, mz }
  },

  toSvgPoints(pts: [number, number][], bounds: CampusBounds): string {
    return pts
      .map(([x, z]) => {
        const { mx, mz } = minimapService.worldToSvg(x, z, bounds)
        return `${mx.toFixed(1)},${mz.toFixed(1)}`
      })
      .join(' ')
  },
}
