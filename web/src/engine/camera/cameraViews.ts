import { CAMERA_CONFIG } from '../../config/campusConfig'
import { shore } from '../../config/axisLevels'
import { slope } from '../../config/sitePlan'

type XYZ = readonly [number, number, number]

export const LIGHT_VIEWS = {
  lake: [[297, shore.water + 1.78, 23], [311, shore.water + 1.82, -4]],
  grove: [
    [54, 0.08, -17.8],
    [32, 3, -21],
  ],
  amber: [
    [154, 1.65, -102],
    [95, 0, -97],
  ],
} as const
const AVENUE_VIEW_PRESETS: Record<string, readonly [XYZ, XYZ]> = {
  ...LIGHT_VIEWS,
  ruqin: [[310.83, 3, -74.17], [310.83, -4.15, -44.17]],
  southBasin: [[316, 19, 43], [316, -4.1, 28]],
  campus: [[144, 181, 197], [270, 0, -14]],
  shops: [
    [202.91, 1.78, -154.65],
    [211.65, 0.77, -131],
  ],
  dining: [
    [307, 1.93, -106.1],
    [307, 4.6, -129],
  ],
  tiles: [
    [314, 2.05, -110.7],
    [296, -2.5, -123],
  ],
  plazaclose: [
    [304, 16, -98],
    [308, 0.2, -112],
  ],
  westplaza: [
    [286, 14, -104],
    [292, 0.2, -114],
  ],
  userview: [
    [301, 8.5, -104.5],
    [303, 0.5, -110.2],
  ],
  eastedge: [
    [318, 14, -100],
    [312, 0.4, -112],
  ],
  court: [
    [169, 80, -114],
    [255, 5, -51.8],
  ],
  library: [
    [189, 73, -116],
    [250, 3, -61],
  ],
  garden: [
    [210, 83, -94],
    [252, 0, -73],
  ],
  zhijing: [
    [27, 36, -56],
    [98, 6, -56],
  ],
  lawn: [
    [97, 41, -92],
    [53, 0, -127],
  ],
  parking: [
    [83, 30, -13],
    [91, 0, -59],
  ],
}

export function getAvenueViewParam(): string | null {
  return new URLSearchParams(location.search).get('avenueView')
}

export function resolveInitialCameraView(): readonly [XYZ, XYZ] {
  const view = getAvenueViewParam()
  if (view && view in AVENUE_VIEW_PRESETS) return AVENUE_VIEW_PRESETS[view]
  return [CAMERA_CONFIG.initialGodPos, CAMERA_CONFIG.initialGodTarget]
}

export function arrivalPitch(target: [number, number, number]): number {
  if (target[2] === -100) return -0.035
  if (target[2] >= slope.top && target[1] < 0 && target[1] > -slope.drop) return -0.13
  return 0.13
}
