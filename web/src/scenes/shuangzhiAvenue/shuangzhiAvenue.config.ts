import { marketBeds, marketGroundBounds, sharedMarketBounds } from '../../config/marketPlan'
import { westGrade } from '../../config/westGrade'
import { northObstacles } from '../../config/northRoute'
import { trikeSpaces, charger, chargingRow, streetBeds, outdoorRows, eastWalk } from '../../config/marketPlan'
import { seats, islands, courtCenter } from '../../config/courtyard'
import { courtFloor, serviceTruck, terraceSteps } from '../../config/courtProfile'
import { avenueHeight, westLevel } from '../../config/westGrade'
import { postObstacles } from '../../config/postLane'
import { bounds, ring, training, marketPiers } from '../../config/sitePlan'
import { canteenLimestoneFootprints } from '../../config/buildingCollisionPlan'
import { AABB } from '../../domain/camera'
import { SelectedLandmark } from '../../domain/campus'
import { VR_TOUR_URL } from '../../config/campusConfig'

// West gate, avenue and roundabout aligned to orthophotos 16–17.
export const SHUANGZHI_CONFIG = {
  id: 'shuangzhi-avenue',
  name: '双至大道 & 圆形环岛',
  southConnectorX: 4.25,
  eastAxisZ: -100,
  blueLaneZ: -92.8,
  sidewalkZ: -107.2,
  roundaboutCenter: ring,
}

export const SHUANGZHI_LANDMARKS: SelectedLandmark[] = [
  {
    id: 'shuangzhi-avenue',
    name: '双至大道',
    subtitle: '西大门北侧',
    description: '从西门沿蓝色慢行道绕过四连拱，沿坡向东前往至精楼北侧和环岛。',
    position: [88, avenueHeight(88), -100],
    viewPoint: [47, avenueHeight(47) + 1.8, -100],
    aerialOffset: [-57, 29, 21],
    vrUrl: VR_TOUR_URL,
  },
  {
    id: 'zhijing-north',
    name: '双至大道北段',
    subtitle: '至精楼北侧 · 16 栋入口',
    position: [112, 3, -126],
    viewPoint: [152, 2.0, -103],
    description:
      '从至精楼北侧向西北看，蓝色慢行道在左，右侧人行道旁设蓝色校园导视牌、人防工程牌及下沉通往 16 栋的台阶。',
    aerialOffset: [28, 22, 30],
  },
  {
    id: 'shuangzhi-roundabout',
    name: '罗汉松环岛',
    subtitle: '双至大道东端',
    description: '沿环岛北侧可进入食光里和梦立方之间的街道，西南侧斜路通往学院橱窗和图书馆。',
    position: [260, 2, -100],
    viewPoint: [240, 2, -100],
    aerialOffset: [-31, 18, 16],
  },
  {
    id: 'canteen',
    name: '食光里食堂',
    subtitle: '双至大道东段',
    description:
      '环岛中央为云片罗汉松景石花坛；北侧为食光里食堂南广场（含西南角桃李园青蓝玻璃自动扶梯、阳光餐厅主入口、蜜雪冰城/丰收包子铺底商、红叶石楠花坛与垃圾分类亭）。',
    position: [307, 4, -126],
    viewPoint: [307, 2.0, -104],
    aerialOffset: [-26, 22, 34],
  },
  {
    id: 'theme-post',
    name: '湖北恩施学院主题邮局',
    subtitle: '食堂北侧 · 中国邮政',
    description:
      '从充电棚出来沿食堂西侧向北转弯，停车场对面是邮局。沿外墙向东经过夜间取件入口、美团外卖服务中心和玻璃雨棚，转到双创商业街。',
    position: [292, 4, -182.5],
    viewPoint: [293.9, 1.76, -191.55],
    aerialOffset: [8, 18, -18],
  },
  {
    id: 'dorm-15-17',
    name: '15–17 栋宿舍与办公室',
    subtitle: '双至大道北侧 · 台地中庭',
    description:
      '15 栋与 17 栋之间是草坪和树池。办公室北侧的石板巷通往集装箱街区，西端两段石阶通往 16 栋和快递站。',
    position: [157, 1.4, courtCenter],
    viewPoint: [180.3, 1.8, courtCenter],
    aerialOffset: [-58, 58, 41],
  },
  {
    id: 'box-plaza',
    name: '梦立方广场 · 集装箱',
    subtitle: '罗汉松环岛西北侧',
    description:
      '开放穿透式工业风集装箱街区，含 BOX PLAZA 竖塔、跨通道过街天桥连廊、百香林/鸡锁骨沿街档口、二层黄网栏露台及北侧雕塑广场（可从下穿通道直达公寓办公室）。',
    position: [233, 3.4, -135],
    viewPoint: [249, 2.2, -122],
    aerialOffset: [16, 26, 22],
  },
  {
    id: 'parcel-station',
    name: '菜鸟驿站 · 快递站',
    subtitle: '15 栋西端 · 16 栋下沉广场',
    description:
      '沿双至大道北侧的石阶下行，经过卸货车位来到菜鸟驿站。向北沿铺装步道至 16 栋前广场，再上两段台阶可到 15、17 栋之间的中庭。',
    position: [139.6, courtFloor + 2.13, -116.7],
    viewPoint: [133.46, courtFloor + 1.68, -118.54],
    aerialOffset: [-24, 16, -14],
  },
  {
    id: 'market-arcade',
    name: '集装箱北侧红砖廊',
    subtitle: '梦立方 · 车棚旁',
    description: '从宿舍办公室旁的小巷出来，沿商铺外的步道北行。红砖廊两侧有拱形开口，向南通往集装箱内街。',
    position: [224, 2, -156],
    viewPoint: [224, 1.84, eastWalk.z],
    aerialOffset: [-14, 13, -24],
  },
  {
    id: 'charging-court',
    name: '电动车充电棚',
    subtitle: '红砖廊左侧 · 食堂方向',
    description:
      '正对红砖廊望向集装箱，充电区在左侧。沿步道向食堂走，左手是白色连跨车棚，右手是绿化带和红砖廊。',
    position: [charger.x, 1.65, charger.z],
    viewPoint: [226, 1.84, eastWalk.z],
    aerialOffset: [-8, 24, 12],
  },
]
export const SHUANGZHI_COLLIDERS: AABB[] = [
  { minX: -14.5, maxX: -7.5, minZ: -86, maxZ: -74 },
  ...bounds([...ring, 13, 13]),
  ...bounds([...serviceTruck]),
  ...postObstacles.flatMap(bounds),
  ...northObstacles.flatMap(bounds),
  // Garden table/chair solids are registered individually by AvenueApproach.
  ...bounds([88.36, -58, 1.42, 51]),
  ...bounds([93.65, -50.5, 1.44, 6]),
  ...[1, 2, 3, 4, 7, 9, 11, 12, 13].flatMap((i) => bounds([96, -84.95 + i * 2.1, 3.8, 1.58])),
  ...[chargingRow, ...streetBeds, ...outdoorRows, ...trikeSpaces].flatMap(bounds),
  ...bounds([204.98, -139.92, 1.8, 11.85]),
  ...bounds([204.98, -130.25, 1.8, 1.86]),
  ...bounds([199.47, -143, 0.6, 5.83]),
  ...bounds([199.47, -129.1, 0.6, 3.12]),
  ...bounds([199.962, -135.7, 0.047, 4.8]),
  ...marketBeds.flatMap(bounds),
  ...sharedMarketBounds,
  ...marketGroundBounds,
  ...seats.flatMap(bounds),
  ...islands.flatMap(({x,z})=>bounds([x,z,.44,.44])),
  ...bounds([158, courtCenter, 3.7, 3.8]),
  ...bounds([128.69, -125.54, 4.25, 0.73]),
  ...bounds([127.64, -128.02, 4.67, 4.17]),

  ...bounds([133, -121.2, 2.06, 2.14]),
  ...bounds([138.15, terraceSteps.z - 9.6, 8.41, 13.5]),
  ...bounds([138.15, -135.35, 8.41, 5.53]),
  ...bounds([138.15, -126.7, 8.41, 1.5]),
  ...[-1, 1].flatMap((s) => bounds([129 + s * 2.87, -112.8, 0.27, 7.5])),
  ...[...training.slice(0, 4), ...canteenLimestoneFootprints, ...marketPiers].flatMap(bounds),
]

// Pole locations use the outer edge of the north pavement and the lawn
// behind the blue path. Omit a bay at each crossing.
export const lamps: [number, number, number, number][] = [
  ...[36, 54, 72, 85].flatMap((z): [number, number, number, number][] => [
    [87.32, westGrade(87.32, -z) + 0.1, -z, Math.PI],
    [z >= 54 ? 98.25 : 94.7, westGrade(z >= 54 ? 98.25 : 94.7, -z) + 0.1, -z, 0],
  ]),
  ...[42, 56, 70, 83].flatMap((z): [number, number, number, number][] => [
    [-1.63, westLevel + 0.13, -z, Math.PI],
    [12.47, westLevel, -z, 0],
  ]),
  ...[26, 40, 54, 68, 82, 99, 114, 137, 152, 167, 182, 197, 212, 227, 240].flatMap(
    (x): [number, number, number, number][] => [
      [x, avenueHeight(x) + 0.232, -108.55, Math.PI / 2],
      [x, avenueHeight(x) + 0.1, -91.2, -Math.PI / 2],
    ],
  ),
]
