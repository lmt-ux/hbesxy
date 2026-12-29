import { sundialObstacles } from './sundialPlazaPlan'
import { annexes, forecourt, terraceEdges } from '../../config/axisLevels'
import { sundialCorner as corner } from '../../config/sundialCorner'
import { outerDisplayTotems, walkDisplayTotems, outerLightColumns, partyHistoryWall, wallPoint, wallSeats, zhijingEastRoad } from '../../config/zhijingOuter'
import { stairs } from '../../config/westGrade'
import { bounds, classroomWings } from '../../config/sitePlan'
import { zhishanParkingBarriers } from '../../config/zhishanParkingPlan'
import { AABB } from '../../domain/camera'
import { SelectedLandmark } from '../../domain/campus'
import { VR_TOUR_URL } from '../../config/campusConfig'

export const CENTRAL_AXIS_CONFIG = {
  id: 'central-axis',
  sundialCenter: [136, 0, 0] as [number, number, number],
  zhijingCenter: [137, 0, -56] as [number, number, number],
  zhishanCenter: [137, 0, 56] as [number, number, number],
  libraryCenter: [256, 0, 0] as [number, number, number],
}

export const CENTRAL_AXIS_LANDMARKS: SelectedLandmark[] = [
  {
    id: 'sundial-plaza',
    name: '日晷广场',
    subtitle: '校园中轴',
    description:
      '校园西中轴礼仪核心：中央圆形日晷坛与收分式方尖碑、四向斜交叉石板步道；北侧为「工」字形至精楼，南侧为对称「工」字形至善楼。',
    position: [136, 0, 0],
    viewPoint: [78, 1.75, 0],
    vrUrl: VR_TOUR_URL,
  },
  {
    id: 'zhijing-building',
    name: '至精楼',
    subtitle: '校园中轴',
    description:
      '位于日晷广场北侧与双至大道南侧之间，标准“工”字形对称平面，5 层暖米色石材立面配翼楼玻璃幕墙与深青灰大挑檐屋顶。',
    position: [137, 0, -56],
    viewPoint: [137, 1.75, -18],
    vrUrl: VR_TOUR_URL,
  },
  {
    id: 'zhishan-building',
    name: '至善楼',
    subtitle: '校园中轴',
    description: '位于日晷广场南侧，与至精楼南北对称的“工”字形教学综合大楼，毗邻生态停车场。',
    position: [137, 0, 56],
    viewPoint: [137, 1.75, 18],
    vrUrl: VR_TOUR_URL,
  },
  {
    id: 'times-library',
    name: '图书馆与西广场',
    subtitle: '校园中轴',
    description:
      '宽阔石板西广场与全宽大台阶之上，为回字形玻璃采光中庭主体配四角对称翼楼，东面衔接如琴湖水系。',
    position: [256, 0, 0],
    viewPoint: [190, 1.75, 0],
    aerialOffset: [-83, 26, 9],
    vrUrl: VR_TOUR_URL,
  },
  {
    id: 'exhibition-walk',
    name: '学院展示牌步道',
    subtitle: '至精楼东侧',
    description: '图书馆西广场往北，走右侧斜路，展示橱窗沿斜路两边通向罗汉松环岛。',
    position: [220, 1.6, -59],
    viewPoint: [194, 2, -34],
  },
]

// Keep the sunken lab passage open as far as the back wall of the model.
const [westWing, [cx, cz, width, depth], link] = classroomWings(-1)
const { stairZ, corridorWidth, corridorBack } = zhijingEastRoad
const northEdge = cz - depth / 2,
  southEdge = cz + depth / 2,
  westEdge = cx - width / 2
const northJamb = stairZ - corridorWidth / 2,
  southJamb = stairZ + corridorWidth / 2
// Both inner faces have a recessed ground-floor entrance. Preserve the
// full backs of the wings and the jambs flanking the three granite steps.
const portalZ = -67.65, portalHalf = 2.15, recess = 4.6
function courtyardWing(x: number, end: number, dir: number) {
  const z0 = portalZ - portalHalf, z1 = portalZ + portalHalf
  return [
    ...bounds([x, (northEdge + z0) / 2, width, z0 - northEdge]),
    ...bounds([x + dir * recess / 2, portalZ, width - recess, portalHalf * 2]),
    ...bounds([x, (z1 + end) / 2, width, end - z1]),
  ]
}
const zhijingWalls = [
  ...courtyardWing(westWing[0], southEdge, -1),
  ...bounds(link),
  ...courtyardWing(cx, northJamb, 1),
  ...bounds([cx, (southEdge + southJamb) / 2, width, southEdge - southJamb]),
  ...bounds([(corridorBack + westEdge) / 2, stairZ, corridorBack - westEdge, corridorWidth]),
  ...bounds([(175 + corner.wallEndX) / 2, zhijingEastRoad.bermEnd + 0.12, corner.wallEndX - 175, 0.24]),
]
export const CENTRAL_AXIS_COLLIDERS: AABB[] = [
  ...[-1, 1].flatMap((s) =>
    bounds([(stairs.flights[0] + stairs.end) / 2, s * 11.9, stairs.end - stairs.flights[0], 12.2]),
  ),
  ...bounds([121, 13.8, 2.9, 1.0, -0.58]),
  // Sundial monument base
  ...sundialObstacles.flatMap(bounds),
  // Both teaching blocks and the display walk
  ...zhijingWalls,
  // The level passage between the parapet and the hedge stays clear.
  ...bounds([(corner.west + corner.lawnX) / 2, corner.lawnZ + 0.1, corner.lawnX - corner.west, 0.2]),
  ...bounds([corner.lawnX - 0.1, (corner.lawnZ + corner.south) / 2, 0.2, corner.south - corner.lawnZ]),
  ...bounds([(corner.planterWest + corner.east) / 2, (corner.planterNorth + corner.lawnZ) / 2,
    corner.east - corner.planterWest, corner.lawnZ - corner.planterNorth]),
  ...bounds([(forecourt.start + corner.east) / 2, corner.south, corner.east - forecourt.start, 0.1]),
  ...classroomWings(1).flatMap(bounds),
  ...zhishanParkingBarriers.flatMap(bounds),
  ...bounds([203, -69, 0.72, 0.72]),
  ...bounds([...partyHistoryWall.center, partyHistoryWall.length, partyHistoryWall.plinthDepth, partyHistoryWall.yaw]),
  ...wallSeats.flatMap(({ u, v, count }) => bounds([...wallPoint(u, v), count * 0.092, 0.65, partyHistoryWall.yaw])),
  ...outerLightColumns.flatMap(({ pos }) => bounds([...pos, 0.29, 0.29])),
  ...[...outerDisplayTotems, ...walkDisplayTotems].flatMap(({ pos: [x,z], yaw }) => bounds([x,z,.90,.37,yaw])),
  ...bounds([256, 0, 40, 54]),
  ...annexes.filter((f) => f[1] < 0).flatMap(bounds),
  ...[235, 277].flatMap((x) => [...bounds([x, 32.6, 16, 7.2]), ...bounds([x, 42.4, 16, 5.2])]),
  ...bounds([241.5, 28, 69, 0.38]),
  ...bounds([256, 28.55, 40, 1.12]),
  ...bounds([234.5, 60, 10, 7]),
  ...bounds([261.3, 42, 2.95, 2.95]),
  ...bounds([137, -55.45, 2.6, 1.45]),
  ...bounds([137, 63.5, 1.8, 1.8]),
  ...bounds([95.6, 86.5, 0.55, 0.55]),
  ...bounds([86.2, 83.6, 0.55, 0.55]),
  ...bounds([248, 68.9, 12, 26]),
  ...bounds([271, 68.9, 26, 26]),
  ...terraceEdges.flatMap(bounds),
]
