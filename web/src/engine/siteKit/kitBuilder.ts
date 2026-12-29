import type { Solid } from '../../service/walkCollision'
import type { XYZ } from '../../config/planScale'
import type { Footprint, Point } from '../../config/sitePlan'
import type { Route } from '../../service/landscapeGeometry'
import { terrainService } from '../../service/terrainService'
import type { Plant } from '../components/TreeStand'

export type Part = [
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  yaw?: number,
  pitch?: number,
  roll?: number,
]

export const SITE_ASPHALT = '#737e83'
export const SITE_STONE = '#d8d6c9'

/**
 * Pure declarative scene-kit geometry/instance builder.
 * Collects instanced boxes, walls, glass, paving, roads, routes, and trees
 * without coupling directly to React rendering or WebGL shaders.
 */
export class Kit {
  constructor(readonly height = terrainService.getHeight) {}
  readonly rails: [XYZ, XYZ, number][] = []
  readonly solids: Solid[] = []
  // Use campus plan coordinates (including any parent group offset) and world Y.
  solid(area: Footprint, base: number, height = 0.95) {
    this.solids.push({ area, base, height })
  }
  boxes: Part[] = []
  steel: Part[] = []
  /** 高反射金属细部（檐沟、滴水压条、落水管、屋面金属压顶） */
  metal: Part[] = []
  walls: Part[] = []
  glass: Part[] = []
  lit: Part[] = []
  roads: Part[] = []
  paving: Part[] = []
  reflection?: XYZ
  pave([x, z, w, d, a]: Footprint, color = SITE_STONE, y = 0.1, h = 0.1) {
    this.paving.push([x, y - h / 2, z, w, h, d, color, a])
  }
  foliage: Part[] = []
  disks: Part[] = []
  /** 圆柱类构件（圆柱、圆桩、圆形柱础等）：[x, y, z, 直径, 高度, 直径, 颜色] */
  cylinders: Part[] = []
  /** 不规则毛石：[x, y, z, 宽, 高, 深, 颜色, yaw, pitch, roll] */
  stones: Part[] = []
  slab([x, z, w, d, yaw]: Footprint, color = SITE_STONE, y = 0.1, h = 0.1) {
    this.boxes.push([x, y - h / 2, z, w, h, d, color, yaw])
  }
  disk(x: number, z: number, r: number, y: number, color: string, rz = r) {
    this.disks.push([x, y - 0.025, z, r, 0.05, rz, color])
  }
  turf: Part[] = []
  routes: Route[] = []
  trees: Plant[] = []
  path(points: Point[], width = 7, color = SITE_ASPHALT, offset = 0.09) {
    this.routes.push({ points, width, color, lift: offset })
  }
  tree(x: number, z: number, r = 2.8, tall = false) {
    const seed = Math.abs(Math.sin(x * 67 + z * 13))
    const w = r * (1.86 + 0.28 * seed)
    this.trees.push([x, this.height(x, z), z, 2 + w * (tall ? 1.6 : 1.06), w, seed * 6.28])
  }
  row([x, z]: Point, [a, b]: Point, count: number, r = 2.6, tall = false) {
    for (let i = 0; i < count; i++)
      this.tree(x + ((a - x) * i) / (count - 1), z + ((b - z) * i) / (count - 1), r, tall)
  }
  // Build fenestration in the building's frame so rotated wings share the same kit.
  building([x, z, w, d, yaw = 0]: Footprint, floors = 5, wall = '#eadcc4', roof = '#49566a', night = false) {
    const y = this.height(x, z),
      h = floors * 3.35
    const part = (u: number, v: number, a: number, b: number, l: number, t: number, c: string) => {
      this.boxes.push([
        x + u * Math.cos(yaw) + v * Math.sin(yaw),
        y + a + l / 2,
        z + v * Math.cos(yaw) - u * Math.sin(yaw),
        b,
        l,
        t,
        c,
        yaw,
      ])
    }
    this.walls.push([x, y + h / 2, z, w, h, d, wall, yaw])
    part(0, 0, 0.05, w + 0.4, 0.85, d + 0.4, '#9d988e')
    part(0, 0, h - 0.4, w + 1.8, 0.65, d + 1.8, '#354454')
    part(0, 0, h + 0.25, w + 0.9, 0.9, d + 0.9, roof)
    part(0, 0, h + 1.15, w - 2, 0.28, d - 2, roof)
    for (const side of [-1, 1]) {
      for (let f = 0; f < floors; f++) {
        const glass = night && f % 3 !== 1 ? '#ffcc83' : '#476379'
        part(0, (side * d) / 2, f * 3.35 + 1, w - 2, 1.95, 0.16, glass)
        part((side * w) / 2, 0, f * 3.35 + 1, 0.16, 1.95, d - 3, glass)
      }
      for (let i = 0; i < 2; i++) {
        const span = i ? d : w,
          n = Math.round(span / 3.6)
        for (let j = 1; j < n; j++) {
          const at = span * (j / n - 0.5)
          part(
            i ? (side * w) / 2 : at,
            i ? at : (side * d) / 2,
            0.9,
            i ? 0.36 : 1.15,
            h - 1.3,
            i ? 1.15 : 0.36,
            wall,
          )
        }
      }
    }
  }
}
