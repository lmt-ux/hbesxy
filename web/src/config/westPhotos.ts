import { terrainService } from '../service/terrainService'
import type { XYZ } from './planScale'

// 31 inspection cameras matching reference image..150154 (1–12) and reference image..150427 (13–31).
// Each pose: [camX, camZ, targetX, targetYOffsetOrAbs, targetZ, vFov]
// EXIF focal lengths: 26mm -> ~52° vFov, 52mm -> ~27.5° vFov, 16mm -> ~76° vFov (4:3 frame).
const poses: [number, number, number, number, number, number][] = [
  // 1–12: 至善楼后侧补充到西门
  [175, 89.2, 96, 6.5, 88, 52], // 1: 150107 rear concrete road looking west
  [162, 89.2, 118, 7.5, 76, 52], // 2: 150115 scooter lane + east wing & courtyard
  [148, 89.0, 134, 8.2, 62, 52], // 3: 150118 south courtyard open corridors
  [140, 88.8, 116, 7.8, 74, 52], // 4: 150125 scooter cluster + charcoal lounge chair
  [138, 85.4, 137, 8.5, 55, 52], // 5: 150128 central link south facade + cedar
  [136, 88.5, 136, 7.5, 58, 52], // 6: 150130 courtyard light columns & west corridor
  [124, 88.5, 108, 6.2, 78, 52], // 7: 150134 west end & red chair
  [136, 85.0, 137, 4.2, 63.5, 27.5], // 8: 150136 zoom on Corten twisted sculpture
  [137, 84.8, 137, 6.8, 58, 76], // 9: 150146 ultrawide U-courtyard
  [137, 82.0, 137, 6.2, 56, 76], // 10: 150148 ultrawide inside courtyard
  [118, 89.0, 112, 6.8, 76, 76], // 11: 150149 ultrawide west wing & red chair
  [104, 89.0, 102, 6.5, 68, 76], // 12: 150154 ultrawide SW corner & west facade
  // 13–31: 西门右边区域补充
  [97, 89.0, 82, 0.2, 107, 52], // 13: 150209 looking across SW corner to hill-start ramp & substation
  [96, 90.0, 84, 0.5, 109, 52], // 14: 150211 hill-start ramp close-up
  [95, 86.0, 62, 1.5, 96, 27.5], // 15: 150221 zoom on S-curve & upper terrace
  [95, 86.0, 48, 2.0, 92, 27.5], // 16: 150222 zoom on red-clay slope & cabins
  [95, 86.0, 22, 2.5, 86, 27.5], // 17: 150223 zoom on cabins & SW towers
  [91.0, 86.8, 55, 0.5, 86, 27.5], // 18: 150224 retaining wall & streetlamps
  [91.0, 85.8, 42, 0.0, 48, 27.5], // 19: 150225 parking lot looking NW
  [91.0, 84.5, 2, 1.5, 12, 27.5], // 20: 150226 zoom across lot to West Gate guardhouses & hydrant
  [93.2, 89.0, 74, 0.2, 92, 52], // 21: 150238 apron looking across S-curve
  [95.8, 89.2, 86, 0.1, 86, 52], // 22: 150240 6 concrete steps & hollow-block retaining wall
  [90.0, 92.0, 56, 1.8, 102, 52], // 23: 150256 S-curve wide, embankment stair, transformer & knoll
  [84.5, 84.5, 36, 0.6, 80, 52], // 24: 150305 lower driving-school court & W-beam guardrail
  [80.0, 78.0, 28, 0.8, 82, 52], // 25: 150311 reverse parking bays & cabins
  [84.8, 72.0, 32, 0.6, 84, 52], // 26: 150322 east barrier gate looking west across driving court
  [84.8, 36.8, 22, 0.5, 36, 52], // 27: 150352 east parking aisle & yellow scooter box
  [96.0, 21.5, 38, 0.0, 20, 52], // 28: 150403 south West Plaza stairs looking west along retaining wall
  [96.5, 14.0, 12, 0.5, 4, 52], // 29: 150412 stepped grass terrace & bollard lamps
  [96.5, 12.0, 10, 0.6, 2, 52], // 30: 150414 lower lawn edge, classic lamp & West Gate
  [96.5, 0.0, 0, 1.2, 0, 52], // 31: 150427 central West Plaza steps looking straight west to West Gate & 新湖巴山春晓
]

export const westPhotos: { eye: XYZ; target: XYZ; fov: number }[] = poses.map(([x, z, tx, ty, tz, fov]) => ({
  eye: [x, terrainService.getWalkHeight(x, z) + 1.64, z],
  target: [tx, ty, tz],
  fov,
}))
