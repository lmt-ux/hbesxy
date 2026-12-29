import { westCorridorObstacles } from '../../config/northCurve'
import { sportsBarriers, floor } from '../../config/sportsPlan'
import { residenceWalls, residenceGrade } from '../../config/residenceGrade'
import { bridgeHeight, arcadeY, terraceLift } from '../../config/axisLevels'
import { waterfrontColliders } from './waterfrontPlan'
import { gymFrontageObstacles } from '../../config/gymSouthFrontagePlan'
import { gymSouthWallObstacles, descentCenterX } from '../../config/southCampusRoadPlan'
import { medicalSouthWestObstacles } from '../../config/medicalSouthWestPlan'
import { returnColliders } from './dormNorthReturnPlan'
import { plazaSeatObstacles, plazaWalkTree } from './plazaVergePlan'
import { stadiumVergeObstacles } from './stadiumPlazaApproachPlan'
import {
  block18,
  bounds,
  commercialPods,
  sceneDorms,
  dormLink,
  dormEntrance,
  gym,
  labBlocks,
  slope,
  track,
} from '../../config/sitePlan'
import { SelectedLandmark } from '../../domain/campus'

export const eastPlaces = {
  'ruqin-lake': {
    id: 'ruqin-lake',
    name: '如琴湖与知音桥',
    subtitle: '图书馆东侧',
    description: '从图书馆东门过桥，沿长廊穿过草坪，向东是运动场。',
    position: [310, bridgeHeight(310), 0],
    viewPoint: [297, 2, 0],
    aerialOffset: [-14, 34, 48],
  },
  'brick-arcade': {
    id: 'brick-arcade',
    name: '拾光连廊',
    subtitle: '知音桥东 · 临湖台阶',
    description: '从知音桥下桥，穿过亲水平台，登上宽台阶到达七孔红砖拱廊。穿过中间的拱门，两侧是交错的廊架。',
    position: [348, arcadeY, 0],
    viewPoint: [324, 2, 0],
    aerialOffset: [-20, 20, 28],
  },
  laboratories: {
    id: 'laboratories',
    name: '综合实验楼',
    subtitle: '拾光连廊南侧',
    description: '由连廊前草坪向南穿过交叉小径，进入两排实验楼之间的道路。东侧支路通向体育馆后坡。',
    position: [352, 6 + terraceLift, 55],
    viewPoint: [352, 2 + terraceLift, 75],
    aerialOffset: [-24, 26, -60],
  },
  'basic-medical': {
    id: 'basic-medical',
    name: '基础医学实验楼',
    subtitle: '实验楼间路南侧',
    description: '北门的金色楼名下是玻璃雨棚。沿门前道路向西走，经过石球和草坡可到如琴湖。',
    position: [352, 6 + terraceLift, 90],
    viewPoint: [352, 2 + terraceLift, 70],
    aerialOffset: [-17, 19, -49],
  },
  'medical-labs-gym': {
    id: 'medical-labs-gym',
    name: '体育馆',
    subtitle: '运动区西侧',
    description: '体育馆西侧是两栋平行的实训、实验楼。沿两者之间的路向南走，过路口后下坡通往 18 栋。',
    position: [gym[0], terraceLift, gym[1]],
    viewPoint: [434, 2 + terraceLift, 23],
  },
  'south-hill-complex': {
    id: 'south-hill-complex',
    name: '18 栋',
    subtitle: '体育馆后 · 坡下',
    description: '从体育馆后方的林荫路下坡，经过西侧停车坪和分叉绿岛，到达折线形的 18 栋。',
    position: [365, -slope.drop, 260],
    viewPoint: [365, 2, 232],
  },
  'dorm-cluster': {
    id: 'dorm-cluster',
    name: '学生公寓 1–14 栋',
    subtitle: '北区与湖东岸',
    description:
      '双创商铺上方是 1、2 栋台地，沿路向北下坡，经 3 栋到崇德北路低处的 14、7、11 栋。12、13 栋位于如琴湖东岸。',
    position: [445, residenceGrade(445, -146), -146],
    viewPoint: [449, residenceGrade(449, -97) + 2, -97],
  },
  'entrepreneurship-street': {
    id: 'entrepreneurship-street',
    name: '双创商业街',
    subtitle: '食堂东广场 · 梦想/勤学楼底商',
    description:
      '位于食光里食堂与 1 栋梦想楼、2 栋勤学楼之间，含塔斯汀中国汉堡、中百罗森、校园网服务中心、校园超市、袁记云饺、元昌医药。石球后的入口平层通往室内商街，北侧宣传栏旁有室外楼梯。',
    position: [381, 1.86, -127.5],
    viewPoint: [359.15, 1.87, -127.5],
    aerialOffset: [-34, 24, 30],
  },
  'north-basketball': {
    id: 'north-basketball',
    name: '北篮球场',
    subtitle: '北区宿舍与田径场之间',
    description: '深绿色篮球场东侧有排球场，北侧毛石挡土墙下是一排蓝色乒乓球台与练习围网。',
    position: [492, floor, -61],
    viewPoint: [473.5, 2, -50],
    aerialOffset: [-10, 37, 32],
  },
  'south-basketball': {
    id: 'south-basketball',
    name: '南篮球场',
    subtitle: '田径场南弯道外',
    description: '红色缓冲带与绿色面层的篮球场；西侧看台南端是羽毛球场，东侧为带高围网的网球场和排球场。',
    position: [522, floor, 94],
    viewPoint: [508, 2, 65],
    aerialOffset: [-38, 57, 35],
  },
  'east-stadium': {
    id: 'east-stadium',
    name: '田径场与球场',
    subtitle: '东区',
    description: '田径场西侧是彩色看台，东侧是白色顶棚。室外球场分布在西北角和南端。',
    position: [track[0], floor, track[1]],
    viewPoint: [520, 2, 0],
  },
  'gym-descent': {
    id: 'gym-descent',
    name: '体育馆后下坡',
    subtitle: '通往 18 栋',
    description: '沿林荫路直行至坡底，前方是 18 栋，右侧是停车坪。坡度依据现有照片估算。',
    position: [descentCenterX((slope.top + slope.bottom) / 2), -slope.drop / 2, (slope.top + slope.bottom) / 2],
    viewPoint: [slope.entryX, 3.5, slope.top - 5],
  },
} satisfies Record<string, SelectedLandmark>
export const EAST_CAMPUS_LANDMARKS = Object.values(eastPlaces)
export const EAST_CAMPUS_COLLIDERS = [
  ...Object.values(sceneDorms),
  ...returnColliders,
  dormLink,
  dormEntrance,
  ...commercialPods,
  ...residenceWalls,
  ...gymFrontageObstacles,
  ...gymSouthWallObstacles,
  ...medicalSouthWestObstacles,
  ...labBlocks,
  gym,
  ...sportsBarriers,
  ...westCorridorObstacles,
  ...block18,
]
  .flatMap(bounds)
  .concat(
    waterfrontColliders,
    plazaSeatObstacles.flatMap(bounds),
    stadiumVergeObstacles.flatMap(bounds),
    bounds([...plazaWalkTree,.34,.34]),
    bounds([319, 71.77, 0.38, 0.38]),
    bounds([319, 74.23, 0.38, 0.38]),
    bounds([294.37, 52.8, 1.78, 0.66]),
    bounds([378.12, 65.4, 10.82, 0.26]),
  )
