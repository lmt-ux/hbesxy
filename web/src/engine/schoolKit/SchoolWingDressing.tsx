import { useMemo } from 'react'
import { Kit, SiteKit } from '../components/SiteKit'
import { SCHOOL_PALETTE } from './palette'
import { addAcUnit, addDownpipe, addStonePlinth, rotateXZ } from './parts'

/**
 * 学校风格素材库 · 通用楼栋外立面装配组件
 *
 * 输入楼栋各翼的平面尺寸与层高，输出勒脚、空调外机、落水管等“实拍里一定有、
 * 但程序化建筑通常漏掉”的细部。它不感知任何具体建筑、地标或相机逻辑，
 * 至精楼 / 至善楼 / 宿舍 / 图书馆等可以在各自场景里按需组合，保持解耦。
 */
export interface SchoolWing {
  /** 该翼中心坐标（与所在场景同一坐标系） */
  x: number
  z: number
  /** 沿 X / Z 的平面尺寸 */
  w: number
  d: number
  /** 檐口/墙顶高度 */
  height: number
  /** 层数，默认 5 */
  floors?: number
  yaw?: number
  /** 是否加石材勒脚（有入口的翼可关掉，避免挡住门洞） */
  plinth?: boolean
  /** 是否挂空调外机 */
  ac?: boolean
  /** Limit automatic condensers to clear wall bays, excluding doors and windows. */
  allowAc?: (face: number, floor: number, along: number) => boolean
  /** 是否加落水管 */
  pipes?: boolean
  /** 地面标高，默认 0 */
  baseY?: number
  /** 空调/管线的确定性随机种子，默认 0 */
  seed?: number
  /** 是否添加层间腰线（浅色石材线脚） */
  bands?: boolean
  /** 是否在四角添加凸出的石材角柱 */
  pilasters?: boolean
}

export function buildSchoolWingDressing(wings: SchoolWing[]): Kit {
  const k = new Kit()
  for (const wing of wings) {
    const { x, z, w, d, height, floors = 5, yaw = 0, baseY = 0, seed = 0 } = wing
    if (wing.plinth !== false) addStonePlinth(k, x, baseY, z, w, d, 0.68, yaw)

    const storey = height / floors
    // 长边立面：沿 Z 方向较长时，两个长面朝 ±X；否则朝 ±Z
    const longAlongZ = d >= w
    const len = longAlongZ ? d : w
    const halfSpan = (longAlongZ ? w : d) / 2

    // 层间腰线：打断大面积平墙，强化楼层节奏
    if (wing.bands) {
      for (let f = 1; f < floors; f++) {
        const by = baseY + f * storey - 0.08
        for (const s of [-1, 1]) {
          const [ax, az] = rotateXZ(0, (s * (d + 0.06)) / 2, yaw)
          k.boxes.push([x + ax, by, z + az, w + 0.18, 0.15, 0.12, SCHOOL_PALETTE.trimWhite, yaw])
          const [bx, bz] = rotateXZ((s * (w + 0.06)) / 2, 0, yaw)
          k.boxes.push([x + bx, by, z + bz, 0.12, 0.15, d + 0.18, SCHOOL_PALETTE.trimWhite, yaw])
        }
      }
    }

    // 四角石材角柱（按实拍为方形石材壁柱，不做照片里没有的圆角造型）
    if (wing.pilasters) {
      const pw = Math.min(0.62, Math.min(w, d) * 0.045)
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const [dx, dz] = rotateXZ(sx * (w / 2 - pw / 2 + 0.09), sz * (d / 2 - pw / 2 + 0.09), yaw)
          k.boxes.push([
            x + dx,
            baseY + height / 2,
            z + dz,
            pw,
            height + 0.06,
            pw,
            '#e9e1cf',
            yaw,
          ])
        }
    }

    if (wing.ac !== false) {
      const n = Math.max(2, Math.round((len - 1.5) / 2.6))
      const pitch = (len - 1.5) / n
      for (const face of [-1, 1]) {
        for (let f = 0; f < floors; f++) {
          for (let i = 0; i < n; i++) {
            // 稀疏、确定性的外机分布：每层约 1/4 开间
            if ((i * 5 + f * 11 + face * 3 + seed * 7) % 9 >= 2) continue
            const along = (i + 0.5 - n / 2) * pitch
            if (wing.allowAc && !wing.allowAc(face, f, along)) continue
            const y = baseY + f * storey + 0.43
            let u: number, v: number, acYaw: number
            if (longAlongZ) {
              u = face * (halfSpan + 0.19)
              v = along
              acYaw = face > 0 ? 0 : Math.PI
            } else {
              u = along
              v = face * (halfSpan + 0.19)
              acYaw = face > 0 ? -Math.PI / 2 : Math.PI / 2
            }
            const [dx, dz] = rotateXZ(u, v, yaw)
            addAcUnit(k, x + dx, y, z + dz, {
              yaw: yaw + acYaw,
              color: f % 2 ? SCHOOL_PALETTE.acUnit : '#cdcbc2',
            })
          }
        }
      }
    }

    if (wing.pipes !== false) {
      const pipeY1 = baseY + height + 0.2
      for (const face of [-1, 1]) {
        for (const end of [-1, 1]) {
          const along = end * (len / 2 - 0.55)
          let u: number, v: number, pipeYaw: number
          if (longAlongZ) {
            u = face * (halfSpan + 0.1)
            v = along
            pipeYaw = face > 0 ? 0 : Math.PI
          } else {
            u = along
            v = face * (halfSpan + 0.1)
            pipeYaw = face > 0 ? -Math.PI / 2 : Math.PI / 2
          }
          const [dx, dz] = rotateXZ(u, v, yaw)
          addDownpipe(k, x + dx, z + dz, baseY + 0.15, pipeY1, { yaw: yaw + pipeYaw })
        }
      }
    }
  }
  return k
}

export function SchoolWingDressing({ wings }: { wings: SchoolWing[] }) {
  const kit = useMemo(() => buildSchoolWingDressing(wings), [wings])
  return <SiteKit kit={kit} />
}
