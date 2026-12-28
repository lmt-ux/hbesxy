import { Kit } from '../components/SiteKit'
import { SCHOOL_PALETTE } from './palette'

/**
 * 学校风格素材库 · 屋檐构件
 *
 * 依据屋顶平面尺寸生成一圈完整的中式挑檐细部：
 * - 封檐板（fascia）
 * - 挑檐底板（soffit）
 * - 檐椽/椽头（rafter tails）
 * - 金属檐沟（gutter）与滴水压条（drip edge）—— 走 Kit.metal 高反射金属材质
 * - 瓦当/滴水檐口带（tile edge strip）
 * 檐口线随曲檐起翘公式 y(s) = lift * |2s-1|^3 分段贴合，不脱离屋面。
 *
 * 纯函数、只写 Kit.boxes / Kit.metal，不依赖任何场景或 React 状态。
 */
export interface SchoolEaveOptions {
  /** 屋顶中心在场景中的位置 */
  x: number
  z: number
  y: number
  w: number
  d: number
  rise: number
  /** 檐角起翘高度，与 PitchedRoof 保持一致 */
  lift?: number
  gable?: boolean
  color?: string
}

export function buildSchoolEaves({
  x,
  z,
  y,
  w,
  d,
  lift = Math.min(w, d) * 0.02,
  gable,
  color = SCHOOL_PALETTE.roofBlue,
}: SchoolEaveOptions): Kit {
  const k = new Kit(() => y)
  const a = w / 2,
    b = d / 2
  const edges = [
    { c0: [-a, -b], c1: [-a, b], n: [-1, 0] },
    { c0: [-a, b], c1: [a, b], n: [0, 1] },
    { c0: [a, b], c1: [a, -b], n: [1, 0] },
    { c0: [a, -b], c1: [-a, -b], n: [0, -1] },
  ]
  const fasciaColor = SCHOOL_PALETTE.trimWhite
  // 深暖木色底板 + 深色檐椽：檐下处在阴影里，暗调底板让屋檐阴影带更清晰立体
  const soffitColor = '#6f5a44'
  const rafterColor = '#382f27'
  // 檐下挂落梁枋：深色木梁悬于檐口内侧，形成清晰的檐口阴影带
  const friezeColor = '#3d332a'
  const gutterColor = '#95a2ab'
  const dripColor = '#b9c4ca'
  // 挑檐底板与檐椽内挑深度（覆盖挑檐下方，与深挑屋面配套）
  const soffitDepth = 1.32
  const rafterDepth = 1.2

  for (let i = 0; i < 4; i++) {
    // 山墙两端不出挑，跳过对应山墙边
    if (gable && (i % 2 === 0) === a > b) continue
    const { c0, c1, n } = edges[i]
    const dx = c1[0] - c0[0],
      dz = c1[1] - c0[1]
    const len = Math.hypot(dx, dz)
    const yaw = Math.atan2(dx, dz)
    const segs = Math.max(4, Math.ceil(len / 2.4))
    const at = (s: number): [number, number] => [c0[0] + dx * s, c0[1] + dz * s]
    const eaveY = (s: number) => y + lift * Math.pow(Math.abs(2 * s - 1), 3)
    const place = (
      s: number,
      oy: number,
      off: number,
      bw: number,
      bh: number,
      bd: number,
      c: string,
    ) => {
      const [px, pz] = at(s)
      k.boxes.push([x + px + n[0] * off, oy, z + pz + n[1] * off, bw, bh, bd, c, yaw])
    }
    const placeMetal = (
      s: number,
      oy: number,
      off: number,
      bw: number,
      bh: number,
      bd: number,
      c: string,
    ) => {
      const [px, pz] = at(s)
      k.metal.push([x + px + n[0] * off, oy, z + pz + n[1] * off, bw, bh, bd, c, yaw])
    }

    // 分段贴合的檐口带：瓦口条 / 封檐板 / 金属压条 / 檐沟
    for (let j = 0; j < segs; j++) {
      const s = (j + 0.5) / segs
      const segLen = len / segs + 0.035
      const ey = eaveY(s)
      // 瓦当/滴水檐口带（深蓝瓦色，压在最外沿）
      place(s, ey + 0.015, 0.02, 0.12, 0.08, segLen, color)
      // 封檐板（米白石材/木封檐）
      place(s, ey - 0.12, 0.015, 0.1, 0.22, segLen, fasciaColor)
      // 金属滴水压条（封檐板外上沿的镀锌泛水，随檐口起翘捕捉高光）
      placeMetal(s, ey - 0.006, 0.085, 0.055, 0.05, segLen, dripColor)
      // 金属檐沟（稍靠外、位于封檐板下沿）
      placeMetal(s, ey - 0.265, 0.085, 0.15, 0.11, segLen, gutterColor)
      // 挑檐底板（水平板，从檐口向内挑出约 1.3m，暗木色衬出檐下阴影）
      place(s, ey - 0.235, -soffitDepth / 2 + 0.02, soffitDepth, 0.06, segLen, soffitColor)
      // 檐下挂落梁枋（深色木梁，勾出屋檐投在墙面上的阴影带）
      place(s, ey - 0.41, -0.08, 0.15, 0.4, segLen, friezeColor)
    }

    // 檐椽：沿檐口等距排列的椽头
    const rafters = Math.max(2, Math.round(len / 1.05))
    for (let j = 0; j < rafters; j++) {
      const s = (j + 0.5) / rafters
      const ey = eaveY(s)
      place(s, ey - 0.3, -rafterDepth / 2 + 0.02, rafterDepth, 0.13, 0.08, rafterColor)
    }
  }
  return k
}
