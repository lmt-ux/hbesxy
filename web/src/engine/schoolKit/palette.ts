/**
 * 学校风格素材库 · 材质色板
 *
 * 取样自 image/ 下各区域实拍照片：米黄石材、暖白墙面、灰色石材基座、
 * 深褐色百叶、深灰窗框、蓝琉璃瓦等。所有场景复用同一套色板，保证风格统一。
 * 这里不依赖任何场景坐标或业务逻辑，可独立修改。
 */
export const SCHOOL_PALETTE = {
  /** 暖白/米白石材主墙面 (至精楼、至善楼、16栋等) */
  wallCream: '#e6dcc4',
  /** 偏暖的米黄色墙面 (教学楼侧翼) */
  wallWarm: '#d9c69f',
  /** 灰色石材勒脚/基座 */
  stoneBase: '#9a968c',
  /** 深灰石材基座压顶 */
  stoneBaseDark: '#7e7b73',
  /** 褐色竖向百叶/装饰带 */
  louverBrown: '#6f5745',
  /** 深灰窗框/金属线条 */
  frameDark: '#3d454b',
  /** 浅灰金属 (落水管、栏杆) */
  metalGrey: '#949894',
  /** 空调外机壳体 */
  acUnit: '#d6d4cb',
  /** 空调外机格栅 */
  acGrille: '#52575c',
  /** 蓝琉璃瓦屋面基准色 */
  roofBlue: '#3b5878',
  /** 檐口白色线脚 */
  trimWhite: '#ebe6d9',
} as const

export type SchoolColorKey = keyof typeof SCHOOL_PALETTE
