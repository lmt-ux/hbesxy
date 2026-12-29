import { graniteLane } from './northRoute'
import { eastWalk } from './marketPlan'
import { courtCenter, laneZ } from './courtyard'
import { Point, slope } from './sitePlan'
import { descentCenterX,descentTop,descentCurveEnd } from './southCampusRoadPlan'
import { metresPerUnit, XYZ } from './planScale'
import { terrainService } from '../service/terrainService'
export interface Walk {
  name: string
  stops: string[]
  path: Point[]
}
export const routes: Walk[] = [
  {
    name: '实验楼间路 · 如琴湖南岸 · 至善楼',
    stops: ['laboratories', 'basic-medical', 'ruqin-lake', 'times-library', 'zhishan-building'],
    path: [
      [391, 73],
      [352, 73],
      [319, 73],
      [316, 73],
      [313, 71],
      [305.5, 61],
      [301, 54],
      [298.5, 49],
      [297.5, 46],
      [296.9, 42],
      [297, 38],
      [297.4, 28],
      [296.6, 20],
      [296.9, 38],
      [285, 38],
      [268, 38],
      [256, 38],
      [256, 50],
      [223, 50],
      [217, 51.15],
      [207, 56.35],
      [202, 57],
      [202, 31],
    ],
  },
  {
    name: '西门 · 日晷 · 图书馆',
    stops: ['west-gate', 'sundial-plaza', 'zhijing-building', 'zhishan-building', 'times-library'],
    path: [
      [-8, -6.5],
      [6, -6.5],
      [16, -18.7],
      [86, -18.7],
      [86, 0],
      [105, 0],
      [122, 0],
      [127, -5.8],
      [133, -7.8],
      [139, -7.8],
      [145, -5.8],
      [150, 0],
      [181, 0],
      [221, 0],
      [234, 0],
    ],
  },
  {
    name: '双至大道 · 北段 · 环岛',
    stops: ['west-gate', 'shuangzhi-avenue', 'zhijing-north', 'shuangzhi-roundabout'],
    path: [
      [4.25, -19],
      [4.25, -84],
      [4.8, -88.14],
      [6.39, -92],
      [8.94, -95.31],
      [12.25, -97.86],
      [16.11, -99.45],
      [20.25, -100],
      [245, -100],
    ],
  },
  {
    name: '图书馆 · 橱窗 · 食光里',
    stops: ['times-library', 'exhibition-walk', 'shuangzhi-roundabout', 'canteen'],
    path: [
      [190, 0],
      [191, -31],
      [251, -89],
      [249.7, -100],
      [251, -107],
      [255, -110],
      [260, -111],
      [265, -110],
      [270, -109],
      [287, -116],
      [307, -116],
      [307, -122],
    ],
  },
  {
    name: '快递站 · 宿舍中庭 · 梦立方',
    stops: [
      'parcel-station',
      'dorm-15-17',
      'charging-court',
      'market-arcade',
      'box-plaza',
      'canteen',
      'entrepreneurship-street',
      'dorm-cluster',
    ],
    path: [
      [129, -106.6],
      [129, -117.31],
      [133.46, -118.54],
      [135.96, -118.54],
      [135.96, -124.94],
      [133.33, -124.94],
      [133.33, courtCenter],
      [147.5, courtCenter],
      [147.5, courtCenter - 5.95],
      [181.5, courtCenter - 5.95],
      [181.5, laneZ],
      [204, laneZ],
      [204, eastWalk.z],
      [228.22, eastWalk.z],
      [228.22, -163.77],
      [224, -163.77],
      [224, -132],
      [221, -132],
      [221, -126.4],
      [240, -126.4],
      [249, -129],
      [255, -133],
      [265, -133],
      [270, -129],
      [276, -117],
      [307, -116],
      [344, -116],
      [344, -120.45],
      [350, -120.45],
      [348, -127.5],
      [348, -161],
      [369.56, -161],
      [375, -161],
      [449, -161],
      [449, -127.5],
    ],
  },
  {
    name: '16 栋弯道 · 充电棚 · 集装箱街',
    stops: ['dorm-15-17', 'charging-court', 'box-plaza'],
    path: [
      [122.8, -148],
      [122.8, -155],
      [122.3, -157.5],
      [121, -159.6],
      [121.1, -162],
      [121.5, -167.5],
      [125.5, -167.5],
      [133.9, -167.5],
      [137, -167.5],
      ...graniteLane.slice(1),
      [249.6, eastWalk.z],
      [249.6, -164],
      [249.6, -120],
    ],
  },
  {
    name: '知音桥 · 拾光连廊 · 田径场',
    stops: ['ruqin-lake', 'brick-arcade', 'east-stadium'],
    path: [
      [277, 0],
      [286, 0],
      [298, 0],
      [311.5, 0],
      [322, 0],
      [333.5, 0],
      [343, 0],
      [348, 0],
      [353, 0],
      [398, 0],
      [477, 0],
      [484, 0],
      [493, 0],
      [497.3, 0],
      [497.3, -45.5],
      [519, -45.5],
      [519, 0],
      [560, 0],
    ],
  },
  {
    name: '双创商业街 · 1、2 栋 · 崇德北路',
    stops: ['entrepreneurship-street', 'dorm-cluster'],
    path: [
      [350, -127.5],
      [350, -161],
      [369.56, -161],
      [375, -161],
      [449, -161],
      [449, -188],
      [388, -189],
    ],
  },
  {
    name: '体育馆 · 实验楼 · 18 栋',
    stops: ['medical-labs-gym', 'laboratories', 'gym-descent', 'south-hill-complex'],
    path: [
      [434, 24],
      [434, 18],
      [391, 18],
      [391, 21],
      [383, 21],
      [343, 39],
      [343, 43.3],
      [391, 43.3],
      [391, 101],
      [391,113.8],
      [391,117],
      [slope.entryX,117],
      [slope.entryX,descentTop],
      ...Array.from({length:12},(_,i)=>{const z=descentTop+(descentCurveEnd-descentTop)*(i+1)/12;return [descentCenterX(z),z] as Point}),
      [slope.x,195],
      [383, 211],
      [344, 221],
      [334, 225],
      [341, 247],
      [355, 247],
      [355, 254],
    ],
  },
  {
    name: '15、16 栋 · 食堂后路 · 主题邮局 · 双创',
    stops: ['dorm-15-17', 'charging-court', 'theme-post', 'canteen', 'entrepreneurship-street'],
    path: [
      [122.8, -148],
      [122.8, -155],
      [122.3, -157.5],
      [121, -159.6],
      [121.1, -162],
      [121.5, -167.5],
      [125.5, -167.5],
      [133.9, -167.5],
      [137, -167.5],
      ...graniteLane.slice(1),
      [254, -172.35],
      [260, -172.35],
      [260, -184],
      [261, -187],
      [264, -189],
      [293, -189],
      [325, -189],
      [344, -189],
      [350, -188],
      [350, -161],
      [350, -127.5],
      [361, -127.5],
    ],
  },
]
// Profile the same height field used by the camera. XZ values remain plan units
// for rendering inside campus-plan, while the reported distances are metres.
export function profile(path: Point[]) {
  const samples: XYZ[] = []
  let distance = 0,
    ascent = 0,
    descent = 0
  path.slice(1).forEach(([ex, ez], i) => {
    const [x, z] = path[i],
      dx = ex - x,
      dz = ez - z
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) * scaleForSamples))
    for (let j = i ? 1 : 0; j <= steps; j++) {
      const X = x + (dx * j) / steps,
        Z = z + (dz * j) / steps,
        Y = terrainService.getWalkHeight(X, Z)
      const prev = samples[samples.length - 1]
      if (prev) {
        const h = Y - prev[1]
        distance += Math.hypot((X - prev[0]) * metresPerUnit, (Z - prev[2]) * metresPerUnit, h)
        ascent += Math.max(0, h)
        descent += Math.max(0, -h)
      }
      samples.push([X, Y, Z])
    }
  })
  return { distance, ascent, descent, samples }
}
const scaleForSamples = 2
export const tours = routes.map((r) => ({ ...r, ...profile(r.path) }))
