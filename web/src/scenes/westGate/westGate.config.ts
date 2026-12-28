import { westLevel } from '../../config/westGrade'
import { bounds } from '../../config/sitePlan'
import { gateFootprints, treeRow } from './gatePlan'
import { AABB } from '../../domain/camera'
import { SelectedLandmark } from '../../domain/campus'
import { ParkedCarPlacement, TreePlacement } from '../../domain/scene'
import { VR_TOUR_URL } from '../../config/campusConfig'

export const WEST_GATE_CONFIG = {
  id: 'west-gate',
  name: '西大门与西广场',
  subtitle: '金龙大道入口',
  description:
    '西侧金龙大道弧形入口广场（「湖北恩施学院」弧形石刻墙）→ 对称双门楼与警务室 → 蓝色慢行道 → 学校西广场中央规则草坪与两侧林荫道 → 南侧四列大型生态停车场。',
  position: [0, westLevel, 0] as [number, number, number],
  viewPoint: [-37, westLevel + 2, 0] as [number, number, number],
  policeSignText: '恩施市公安局 舞阳坝派出所 · 湖北恩施学院 警务室',
  avenueSignText: '双至大道 ↑',
}

export const WEST_GATE_LANDMARK: SelectedLandmark = {
  id: WEST_GATE_CONFIG.id,
  name: WEST_GATE_CONFIG.name,
  subtitle: WEST_GATE_CONFIG.subtitle,
  description: WEST_GATE_CONFIG.description,
  position: WEST_GATE_CONFIG.position,
  viewPoint: WEST_GATE_CONFIG.viewPoint,
  aerialOffset: [-53, 17, 0],
  vrUrl: VR_TOUR_URL,
}

export const WEST_GATE_COLLIDERS: AABB[] = [
  ...gateFootprints.flatMap(bounds),
  // Retaining wall north of parking lot (leaves west driveway x<=18 & east apron x>=90.8 clear)
  ...bounds([54.5, 25.25, 72.6, 0.5]),
  // Retaining wall north of upper driving school terrace (leaves east apron x>=85.5 clear)
  ...bounds([55.25, 87.6, 60.5, 0.5]),
  // Driving-school prefab cabins at west end
  ...bounds([28.0, 84.5, 6.2, 3.2]),
  ...bounds([23.2, 84.8, 3.2, 3.0]),
  ...bounds([20.2, 85.4, 2.4, 2.4]),
]

export const WEST_GATE_TREES: TreePlacement[] = [
  // Symmetric tree rows flanking 学校西广场 central lawn (per Image 01 & 13)
  ...treeRow.flatMap((tx, i) => [
    {
      pos: [tx, 0, -20.5] as [number, number, number],
      preset: 'Aspen Small' as const,
      seed: 51 + i,
      scale: 0.29,
      rot: 0.4,
    },
    {
      pos: [tx, 0, 20.5] as [number, number, number],
      preset: 'Aspen Small' as const,
      seed: 71 + i,
      scale: 0.29,
      rot: 1.8,
    },
  ]),
]

// Three east-west service aisles (z=32.8, 47.9, 62.9) and five full bay rows fitting cleanly inside z=25.6..65.5.
export const parking = { first: 32.8, spacing: 15.1, start: 23, bay: 2.65, count: 22, offset: 4.95 }
export const parkingAisles = [32.8, 47.9, 62.9]
export const parkingRows: [number, number][] = [
  [27.85, 0],
  [37.75, Math.PI],
  [42.95, 0],
  [52.85, Math.PI],
  [58.05, 0],
]
export const WEST_GATE_PARKED_CARS: (ParkedCarPlacement & { yaw: number })[] = parkingRows.flatMap(
  ([z, yaw], ri) =>
    [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21].map((slot, j) => ({
      x: parking.start + (slot + 0.5) * parking.bay,
      z,
      yaw,
      color: ['#f2f2ef', '#2b323b', '#e4e6e9', '#4a5565', '#1e325a', '#982f30', '#b7bfc7'][
        (ri * 3 + j) % 7
      ],
    })),
)
