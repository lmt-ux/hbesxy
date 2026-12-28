import type { Kit } from '../components/SiteKit'
import { SCHOOL_PALETTE } from './palette'

/**
 * 学校风格素材库 · 基础构件
 *
 * 全部是“往 Kit 里塞盒子”的纯函数，不依赖 React、场景、相机或任何地标逻辑。
 * 任何场景调用这些函数即可在 InstancedMesh 批处理里追加构件，零额外 draw call。
 *
 * 坐标约定：
 * - 每个构件的 (x, y, z) 是构件中心点；
 * - 局部 +X 为立面朝外方向，yaw 绕 Y 轴旋转（与 three.js 一致）；
 * - 尺寸单位为场景本地单位（约等于米）。
 */

/** 局部向量绕 Y 轴旋转后叠加到世界坐标 */
export function rotateXZ(u: number, v: number, yaw: number): [number, number] {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return [u * c + v * s, v * c - u * s]
}

function push(
  k: Kit,
  origin: [number, number, number],
  yaw: number,
  u: number,
  y: number,
  v: number,
  w: number,
  h: number,
  d: number,
  color: string,
) {
  const [dx, dz] = rotateXZ(u, v, yaw)
  k.boxes.push([origin[0] + dx, origin[1] + y, origin[2] + dz, w, h, d, color, yaw])
}

function pushMetal(
  k: Kit,
  origin: [number, number, number],
  yaw: number,
  u: number,
  y: number,
  v: number,
  w: number,
  h: number,
  d: number,
  color: string,
) {
  const [dx, dz] = rotateXZ(u, v, yaw)
  k.metal.push([origin[0] + dx, origin[1] + y, origin[2] + dz, w, h, d, color, yaw])
}

export interface AcUnitOptions {
  color?: string
  grilleColor?: string
  yaw?: number
}

/**
 * 空调外机：壳体 + 侧面格栅百叶 + 支架 + 冷媒管。
 * 默认尺寸约 0.85(宽) × 0.56(高) × 0.36(深)，原点在壳体中心。
 */
export function addAcUnit(
  k: Kit,
  x: number,
  y: number,
  z: number,
  { color = SCHOOL_PALETTE.acUnit, grilleColor = SCHOOL_PALETTE.acGrille, yaw = 0 }: AcUnitOptions = {},
) {
  const o: [number, number, number] = [x, y, z]
  // 壳体
  push(k, o, yaw, 0, 0, 0, 0.36, 0.56, 0.85, color)
  // 外侧面格栅（4 道横向叶片 + 竖向中梃）
  for (let i = 0; i < 4; i++)
    push(k, o, yaw, 0.19, -0.18 + i * 0.12, 0, 0.018, 0.035, 0.67, grilleColor)
  push(k, o, yaw, 0.19, 0, 0, 0.02, 0.46, 0.035, grilleColor)
  // 底部 L 型支架
  push(k, o, yaw, -0.06, -0.33, 0.27, 0.5, 0.05, 0.06, SCHOOL_PALETTE.frameDark)
  push(k, o, yaw, -0.06, -0.33, -0.27, 0.5, 0.05, 0.06, SCHOOL_PALETTE.frameDark)
  // 侧边冷媒管
  push(k, o, yaw, -0.08, 0.12, -0.46, 0.07, 0.5, 0.07, SCHOOL_PALETTE.metalGrey)
}

export interface DownpipeOptions {
  color?: string
  yaw?: number
  clamps?: boolean
}

/**
 * 外墙落水管：立管 + 管卡 + 顶部弯头。
 * (x, z) 为贴墙位置，y0 为起始高度，y1 为顶部高度。
 */
export function addDownpipe(
  k: Kit,
  x: number,
  z: number,
  y0: number,
  y1: number,
  { color = SCHOOL_PALETTE.metalGrey, yaw = 0, clamps = true }: DownpipeOptions = {},
) {
  const h = Math.max(0.5, y1 - y0)
  const cy = (y0 + y1) / 2
  // 立管（镀锌金属）
  k.metal.push([x, cy, z, 0.13, h, 0.13, color, yaw])
  // 顶部弯头（朝墙内收口）
  pushMetal(k, [x, y1, z], yaw, -0.12, -0.02, 0, 0.28, 0.09, 0.13, color)
  // 底部出水口
  pushMetal(k, [x, y0, z], yaw, 0.13, 0.03, 0, 0.28, 0.09, 0.13, color)
  if (clamps) {
    for (let cy2 = y0 + 1.4; cy2 < y1 - 0.6; cy2 += 3.4)
      push(k, [x, cy2, z], yaw, 0, 0, 0, 0.17, 0.07, 0.17, SCHOOL_PALETTE.frameDark)
  }
}

export interface LouverPanelOptions {
  color?: string
  frameColor?: string
  yaw?: number
}

/**
 * 百叶板：外框 + 横向叶片，用于设备遮挡、空调机位或立面装饰带。
 * 局部尺寸 w(沿立面方向) × h(高) × d(出墙厚度)。
 */
export function addLouverPanel(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d = 0.22,
  { color = SCHOOL_PALETTE.louverBrown, frameColor = SCHOOL_PALETTE.frameDark, yaw = 0 }: LouverPanelOptions = {},
) {
  const o: [number, number, number] = [x, y, z]
  // 四周外框
  push(k, o, yaw, 0, h / 2 - 0.03, 0, d, 0.06, w, frameColor)
  push(k, o, yaw, 0, -h / 2 + 0.03, 0, d, 0.06, w, frameColor)
  push(k, o, yaw, 0, 0, w / 2 - 0.03, d, h, 0.06, frameColor)
  push(k, o, yaw, 0, 0, -w / 2 + 0.03, d, h, 0.06, frameColor)
  // 横向叶片
  const count = Math.max(2, Math.floor(h / 0.12))
  for (let i = 1; i < count; i++)
    push(k, o, yaw, 0.02, -h / 2 + (h * i) / count, 0, 0.05, 0.035, w - 0.09, color)
}

export interface ColumnOptions {
  color?: string
  baseColor?: string
  capColor?: string
  baseHeight?: number
}

/**
 * 圆柱：柱身 + 圆形柱础 + 柱帽，使用 Kit.cylinders 批量渲染。
 * (x, yCenter, z) 为柱身中心，diameter 为直径，height 为总高。
 */
export function addColumn(
  k: Kit,
  x: number,
  yCenter: number,
  z: number,
  diameter: number,
  height: number,
  {
    color = SCHOOL_PALETTE.trimWhite,
    baseColor = SCHOOL_PALETTE.stoneBase,
    capColor = color,
    baseHeight = 0.3,
  }: ColumnOptions = {},
) {
  k.cylinders.push([x, yCenter, z, diameter, height, diameter, color])
  k.cylinders.push([x, yCenter - height / 2 + baseHeight / 2, z, diameter * 1.2, baseHeight, diameter * 1.2, baseColor])
  k.cylinders.push([x, yCenter + height / 2 - 0.09, z, diameter * 1.18, 0.18, diameter * 1.18, capColor])
}

/**
 * 给一个矩形体量加灰色石材勒脚（4 面 + 压顶）。
 * (x, z) 为体量中心，w/d 为平面尺寸，y 为地面标高。
 */
export function addStonePlinth(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  height = 0.68,
  yaw = 0,
  color = SCHOOL_PALETTE.stoneBase,
  cap = SCHOOL_PALETTE.stoneBaseDark,
) {
  const o: [number, number, number] = [x, y, z]
  const t = 0.09
  // 沿 X 方向的两个立面
  for (const s of [-1, 1]) {
    push(k, o, yaw, 0, height / 2, (s * (d + t)) / 2, w + t * 2, height, t, color)
    push(k, o, yaw, 0, height + 0.025, (s * (d + t)) / 2, w + t * 2 + 0.06, 0.05, t + 0.06, cap)
  }
  // 沿 Z 方向的两个立面
  for (const s of [-1, 1]) {
    push(k, o, yaw, (s * (w + t)) / 2, height / 2, 0, t, height, d + t * 2, color)
    push(k, o, yaw, (s * (w + t)) / 2, height + 0.025, 0, t + 0.06, 0.05, d + t * 2 + 0.06, cap)
  }
}
