import type { XYZ } from './planScale'

/**
 * Single source of truth for the Canteen Outer Area (食堂外侧修正):
 * - Architectural vertical datum levels shared by CanteenCompound & PostalFront
 * - Daytime-calibrated cool light-grey granite plaza & curb palette
 * - Parametric SW roundabout arc & SE sweeping quarter-circle plaza curve
 * - Unified walking elevation function canteenOuterWalk(x, z)
 * - 10 calibrated inspection cameras matching reference image..215817
 */

// Vertical architectural datum (metres above global y = 0).
// Calibrated from reference image/212732 (pedestrian scale + 2F escalator rise 4.52 m)
// and the daytime lakeside panorama (67.2 m width : 16.5 m ridge height ≈ 4.07).
export const CANTEEN_LEVELS = {
  /** Roadway asphalt surface around roundabout, south avenue & east plazaLane */
  roadY: 0.115,
  /** North rear apron datum (matches postLane.ts apron = 0.14) */
  eastPlazaY: 0.14,
  /** East side of plazaLane (Entrepreneurship Street west sidewalk) */
  commercialSidewalkY: 0.18,
  /** Unified raised Canteen South + West + East-sidewalk plaza datum (12.5 cm curb above roadY) */
  plazaY: 0.24,
  /** Entrance plinth intermediate step */
  step1Y: 0.34,
  /** Entrance plinth upper apron (2 granite steps above main south plaza) */
  apronY: 0.44,
  /** 1F ceiling / cantilevered entrance canopy & 2F escalator landing (0.14 + 4.52) */
  floor2Y: 4.66,
  /** Top of 2F main stone masonry facade */
  wall2TopY: 9.85,
  /** Continuous projecting grey cornice / spandrel band between 2F and 3F */
  cornice2BottomY: 9.85,
  cornice2TopY: 10.48,
  /** 3F tall rhythmic piered clerestory window gallery (visible from plaza & lake) */
  gallery3BottomY: 10.48,
  gallery3TopY: 13.88,
  /** Deep cantilevered light-grey roof soffit & cornice fascia */
  eaveBottomY: 13.88,
  eaveTopY: 14.28,
  /** Low-pitch dark blue-grey tiled hipped roof ridge */
  ridgeY: 16.45,
} as const

// Canteen outer plan footprint (local plan units; multiplied by 1.2 m in world space).
// X ∈ [279, 335] (67.2 m E-W), Z ∈ [-182, -126] (67.2 m N-S).
export const CANTEEN_PLAN = {
  westX: 279,
  eastX: 335,
  northZ: -182,
  southZ: -126,
  centerX: 307,
  centerZ: -154,
  width: 56,
  depth: 56,
  /** 3F gallery is lightly inset (0.65 units ≈ 0.78 m) so rhythmic piers & blue glass read clearly */
  galleryInset: 0.65,
  /** Wide overhanging eave projects 0.85 units beyond 2F wall */
  eaveOutset: 0.85,
  /** Inner atrium skylight opening */
  atriumWestX: 300,
  atriumEastX: 314,
  atriumNorthZ: -169,
  atriumSouthZ: -139,
} as const

// Authentic dry-daytime granite plaza & facade color palette
// (calibrated from daytime VR panoramas & lakeside photo, eliminating dark night-baked charcoal floors).
export const CANTEEN_PALETTE = {
  /** Main cool light-grey flamed granite pavers */
  plazaMain: '#cfd3d6',
  /** Lighter cool granite apron / highlight courses */
  plazaLight: '#dce0e3',
  /** Contrasting medium-grey geometric band / border pavers */
  plazaBand: '#a3a8ad',
  /** Darker grey accent inlay tiles (diamonds / entrance threshold) */
  plazaAccent: '#868b90',
  /** Chamfered granite curb top coping */
  curbTop: '#c2c6ca',
  /** Vertical granite curb riser face */
  curbFace: '#94999e',
  /** Warm light cream-beige stone cladding on Canteen 1F-2F walls */
  stoneWall: '#dfd6c5',
  /** Recessed stone cladding panel joint line */
  stoneSeam: '#aba291',
  /** Projecting 2F-3F concrete/granite cornice band */
  corniceGrey: '#9b9fa2',
  /** Light cream-grey overhanging eave soffit & fascia */
  eaveLight: '#e6e6e1',
  /** Dark blue-grey ceramic/slate pitched roof tiles */
  roofSlate: '#47505c',
  /** Flat utility inner roof deck */
  roofDeck: '#858b92',
  /** Dark bronze-charcoal aluminum window mullions */
  frameDark: '#2b343d',
  /** Sky-blue reflective glazing on 3F & upper windows (matches daytime lakeside reflection) */
  glassDay: '#4b7896',
  glassNight: '#ffd68a',
} as const

/**
 * Roundabout & Canteen SW plaza arc parameters (single source of truth).
 * Roundabout center [260, -100]; outer carriageway radius 14.32 plan units.
 */
export const ROUNDABOUT_ARC = {
  cx: 260,
  cz: -100,
  curbInnerR: 14.22,
  plazaCutR: 14.32,
  curbOuterR: 14.66,
} as const

/**
 * Sweeping quarter-circle SE corner of the Canteen Plaza (reference image bottom-left).
 * Connects the south curb (z = -104.7) seamlessly to the east plazaLane west curb (x = 347.8).
 */
export const SE_PLAZA_CURVE = {
  westX: 264.85,
  eastX: 347.8,
  northZ: -126.0,
  southZ: -104.7,
  r: 6.2,
  cx: 347.8 - 6.2, // 341.6
  cz: -104.7 - 6.2, // -110.9
} as const

/**
 * Signed inside test for the contoured raised Canteen South Plaza deck
 * (carved on SW by ROUNDABOUT_ARC and rounded on SE by SE_PLAZA_CURVE).
 * Returns positive distance inside the plaza edge, negative outside.
 */
export function canteenPlazaSignedInset(x: number, z: number): number {
  const { westX, eastX, northZ, southZ, r, cx, cz } = SE_PLAZA_CURVE
  const dWest = x - westX
  const dEast = eastX - x
  const dNorth = z - northZ
  const dSouth = southZ - z
  let inset = Math.min(dWest, dEast, dNorth, dSouth)
  // SW roundabout circular cutout (must stay outside r = plazaCutR from [260, -100])
  const dRing = Math.hypot(x - ROUNDABOUT_ARC.cx, z - ROUNDABOUT_ARC.cz) - ROUNDABOUT_ARC.plazaCutR
  inset = Math.min(inset, dRing)
  // SE sweeping quarter-circle corner rounding (inside x > cx && z > cz quadrant)
  if (x > cx && z > cz) {
    const dSe = r - Math.hypot(x - cx, z - cz)
    inset = Math.min(inset, dSe)
  }
  return inset
}

/**
 * Unified walking height for the Canteen South Plaza, 2-step South Entrance plinth,
 * and smooth curb transitions to adjacent roads (zero sinking, zero cliff jumps).
 */
export const westEscalator = { x: 277.7, foot: -127, top: -134.8, count: 22, width: 1.38 }
export function canteenOuterWalk(x: number, z: number): number | undefined {
  const e = westEscalator
  if (Math.abs(x - e.x) <= e.width / 2 && z <= e.foot + 1.125 && z >= e.top - 1.125) {
    const { plazaY, floor2Y } = CANTEEN_LEVELS
    if (z <= e.top) return floor2Y
    const i = Math.floor((e.foot - z) * e.count / (e.foot - e.top))
    const tread = plazaY + (floor2Y - plazaY) * (i + 0.5) / e.count
    return z >= e.foot - 0.125 ? plazaY + 0.28 : tread
  }
  const { westX, eastX, northZ, southZ } = SE_PLAZA_CURVE
  if (x < westX - 0.5 || x > eastX + 0.45 || z < northZ - 0.5 || z > southZ + 0.5) return undefined
  const inset = canteenPlazaSignedInset(x, z)
  if (inset < -0.35) return undefined
  // Smooth curb ramp across 0.35 plan units so walking from road (0.115) onto plaza (0.24) never jumps > 0.05 m
  if (inset < 0) {
    const t = (inset + 0.35) / 0.35
    return CANTEEN_LEVELS.roadY + (CANTEEN_LEVELS.plazaY - CANTEEN_LEVELS.roadY) * t
  }
  // 2-step full-width granite entrance plinth (x = 279..335, z = -126..-122.45)
  if (x >= CANTEEN_PLAN.westX && x <= CANTEEN_PLAN.eastX && z <= -122.45) {
    if (z <= -123.1) return CANTEEN_LEVELS.apronY
    return CANTEEN_LEVELS.step1Y
  }
  return CANTEEN_LEVELS.plazaY
}

/**
 * 10 inspection cameras calibrated 1-to-1 to the supplied reference images
 * Access via ?canteenPhoto=1..10 (filename order).
 */
export const canteenOuterPhotos: { name: string; eye: XYZ; target: XYZ; fov: number }[] = [
  // 1: reference image — 食堂东门、阳光餐厅元气饭堂扶梯与东广场花岗岩铺装
  { name: '212715 食堂东门与扶梯', eye: [345.5, 1.88, -152.5], target: [335.5, 4.6, -159.5], fov: 58 },
  // 2: reference image — 东侧底商（徽派烤面筋/肉夹馍/肠粉/热干面/老高包子铺）与三层立面
  { name: '212732 东侧底商与三层立面', eye: [348.6, 1.88, -142.5], target: [335.0, 5.2, -142.5], fov: 62 },
  // 3: reference image — 东广场路缘石、黄色电瓶车位与白干梧桐树池
  { name: '212735 东侧路缘与树池', eye: [350.0, 1.45, -144.2], target: [342.8, 0.35, -144.2], fov: 56 },
  // 4: reference image — 西侧黑黄箭头坡道、黄格电瓶车位、西南扶梯与远望 1 栋
  { name: '215544 西侧路缘坡道东望', eye: [262.8, 1.78, -116.8], target: [315.0, 2.8, -118.2], fov: 62 },
  // 5: reference image — 西南附翼（正宗柳州螺蛳粉）、室外扶梯、蜜雪冰城与三层角部
  { name: '215552 西南附翼与扶梯', eye: [269.2, 1.85, -123.5], target: [280.5, 5.4, -133.2], fov: 62 },
  // 6: reference image — 南广场东南望（浅灰石材花坛、白干树与 1 栋/12 栋）
  { name: '215605 南广场花坛东南望', eye: [286.5, 1.88, -114.2], target: [338.0, 4.2, -98.5], fov: 62 },
  // 7: reference image — 南广场花岗岩地砖拼花与东望双创/1 栋
  { name: '215609 南广场地砖东望', eye: [285.0, 1.55, -116.5], target: [342.0, 2.4, -114.5], fov: 60 },
  // 8: reference image — 正对西南扶梯、食堂入口与蜜雪冰城
  { name: '215627 食堂入口与蜜雪冰城', eye: [281.8, 1.85, -113.5], target: [281.8, 4.2, -127.5], fov: 60 },
  // 9: reference image — 食堂南主入口双层门厅（青春饭堂/阳光餐厅）与三层全景
  { name: '215652 食堂南主入口全景', eye: [305.5, 1.88, -108.8], target: [307.0, 5.8, -127.5], fov: 64 },
  // 10: reference image — 东南弯道弧形路缘与 1 栋（塔斯汀/罗森/校园网服务中心）
  { name: '215817 东南弧形路缘东望', eye: [344.2, 1.78, -102.4], target: [370.5, 3.6, -107.8], fov: 62 },
]
