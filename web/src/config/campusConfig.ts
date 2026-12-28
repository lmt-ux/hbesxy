import { TimeOfDay } from '../domain/scene'

export const VR_TOUR_URL: string | undefined = import.meta.env?.VITE_VR_TOUR_URL || undefined

/**
 * Local plan frame. See planScale for horizontal conversion to world metres:
 * Origin (0, 0, 0) = Center of 学校西大门
 * +X = East (into campus: 西广场 -> 日晷广场 -> 图书馆 -> 如琴湖 -> 拾光连廊 -> 体育场)
 * -X = West (outside gate: 金龙大道)
 * -Z = North (双至大道 -> 至精楼 -> 环岛 -> 学生宿舍)
 * +Z = South (生态停车场 -> 至善楼 -> 医学院实验楼)
 */
export const CAMERA_CONFIG = {
  initialGodPos: [155, 215, 210] as [number, number, number],
  initialGodTarget: [255, 0, -10] as [number, number, number],
  eyeHeight: 1.75,
  walkSpeed: 2.2,
  sprintSpeed: 8,
  godPanSpeed: 140,
  gravity: 26,
  jumpVelocity: 9.5,
  minX: -75,
  maxX: 660,
  minZ: -350,
  maxZ: 305,
}

export interface SceneAtmospherePreset {
  bg: string
  fog: string
  fogNear: number
  fogFar: number
  sunPos: [number, number, number]
  sunColor: string
  sunIntensity: number
  ambientIntensity: number
  hemiSky: string
  hemiGround: string
  lightAmbientIntensity: number
  lightHemiIntensity: number
  lightSunIntensity: number
  envPreset: 'park' | 'sunset'
  /** CC0 Poly Haven HDRI used for image-based lighting (see public/assets/hdri/sources.json). */
  hdri: string
  envIntensity: number
  exposure: number
  bloomIntensity: number
  grade: { brightness: number; contrast: number; saturation: number }
  /**
   * Analytic clear-sky radiance in linear working space. The sky dome and the
   * atmospheric perspective pass both read these, so distant geometry always
   * fades into the exact colour the sky shows behind it.
   */
  sky: { horizon: RGB; zenith: RGB; glow: RGB; band: RGB }
  /**
   * Exponential height haze. `density` is the extinction at sea level,
   * `falloff` its e-folding height (1/m), `base` a height-independent term that
   * keeps high-altitude surfaces slightly hazed, `max` caps opacity so far
   * ridgelines keep their silhouette.
   */
  haze: { density: number; falloff: number; base: number; max: number }
}

type RGB = [number, number, number]

export const ATMOSPHERE_PRESETS: Record<TimeOfDay, SceneAtmospherePreset> = {
  day: {
    bg: '#5c8ec4',
    fog: '#8eb2cf',
    fogNear: 260,
    fogFar: 1850,
    // 清朗夏日下午：20° 暖金斜阳 + 湛蓝天空冷色阴影 + 通透层次
    sunPos: [-285, 118, -165],
    sunColor: '#ffe8c2',
    sunIntensity: 4.15,
    ambientIntensity: 0.06,
    hemiSky: '#6ea4e2',
    hemiGround: '#3d3a30',
    lightAmbientIntensity: 0.32,
    lightHemiIntensity: 0.34,
    lightSunIntensity: 2.35,
    envPreset: 'park',
    hdri: '/assets/light/day.hdr',
    envIntensity: 0.52,
    exposure: 1.05,
    bloomIntensity: 0.22,
    grade: { brightness: 0.0, contrast: 0.07, saturation: 0.08 },
    sky: {
      horizon: [0.46, 0.72, 0.98],
      zenith: [0.032, 0.165, 0.56],
      glow: [1.18, 0.95, 0.62],
      band: [0.16, 0.17, 0.15],
    },
    haze: { density: 0.00022, falloff: 0.0052, base: 0.000038, max: 0.62 },
  },
  sunset: {
    bg: '#8a5a3c',
    fog: '#9c6e4b',
    fogNear: 190,
    fogFar: 1450,
    // 黄金暮色湿路大片：7.5° 炽金低阳 + 靛紫苍穹与玫瑰霞光 + 镜面雨后大道
    sunPos: [-330, 49, 47],
    sunColor: '#ff9d47',
    sunIntensity: 4.35,
    ambientIntensity: 0.045,
    hemiSky: '#9a7eb8',
    hemiGround: '#24201c',
    lightAmbientIntensity: 0.24,
    lightHemiIntensity: 0.24,
    lightSunIntensity: 2.05,
    envPreset: 'sunset',
    hdri: '/assets/light/sunset.hdr',
    envIntensity: 0.44,
    exposure: 0.98,
    bloomIntensity: 0.28,
    grade: { brightness: -0.006, contrast: 0.09, saturation: 0.11 },
    sky: {
      horizon: [0.96, 0.36, 0.14],
      zenith: [0.024, 0.058, 0.21],
      glow: [1.18, 0.54, 0.18],
      band: [0.34, 0.15, 0.06],
    },
    haze: { density: 0.00023, falloff: 0.0044, base: 0.000032, max: 0.64 },
  },
}
