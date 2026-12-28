import { LabStreet } from './LabStreet'
import { local } from '../../../config/planScale'
import { useMemo } from 'react'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { shoreGrade, terraceLift } from '../../../config/axisLevels'
import { labBlocks } from '../../../config/sitePlan'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { SummerGroundCover, type GroundPatch } from '../../../engine/schoolKit'
import { Gymnasium } from './Gymnasium'
import { GymSouthCorridor } from './GymSouthCorridor'

// 夏季实验楼北侧草坪的草丛与野花分布（避开中间石材步道）
const labGroundCover: GroundPatch[] = [
  ...[347, 356, 365, 374].flatMap((x) =>
    [24, 33, 39].map((z) => ({
      x,
      z,
      w: 8.9,
      d: z === 39 ? 3 : 5,
      tufts: 144,
      flowers: 5,
      scale: 0.135,
      seed: x * 3 + z,
      inside: (u: number, v: number) =>
        Math.abs(u - 352) > 2.2 &&
        Math.abs(v - 21 - (u - 343) * 0.45) > 2.4 &&
        Math.abs(v - 39 + (u - 343) * 0.45) > 2.4,
    })),
  ),
]

// 实验楼周边草坪的真实乔木（替代原低多边形树球，对照 image/综合 实验楼 实拍）
const labLawnTrees: Plant[] = []
for (const [i, x] of [325, 332, 339, 346, 365, 372, 379].entries()) {
  labLawnTrees.push([x, shoreGrade(x, 101) + 0.1, 101, 8.6 + 1.2 * Math.sin(i * 2.2), 5.4 + 0.7 * Math.cos(i * 1.7), i * 1.6])
}
for (const [i, x] of [331.5, 339, 362, 375].entries()) {
  for (const [j, z] of [27.5, 36.0].entries()) {
    const u = x + (j % 2) * 1.4
    if (x > 343 && (Math.abs(z - 21 - (u - 343) * 0.45) < 2 || Math.abs(z - 39 + (u - 343) * 0.45) < 2))
      continue
    labLawnTrees.push([
      u,
      shoreGrade(u, z),
      z,
      8.2 + 1.1 * Math.sin(i * 1.9 + j),
      5.0 + 0.6 * Math.cos(i * 1.4 + j * 2),
      i + j * 1.7,
    ])
  }
}

function laboratories() {
  const k = new Kit()
  for (const line of [
    [
      [343, 21],
      [383, 39],
    ],
    [
      [383, 21],
      [343, 39],
    ],
  ] as [number, number][][]) {
    k.path(line, 2.95, '#8f8c84', 0.07)
    k.path(line, 2.45, '#d8d6c9', 0.12)
  }
  k.path(
    [
      [352, 19.5],
      [352, 40],
      [352, 43.3],
    ],
    2.68,
    '#d8d6c9',
    0.12,
  )
  k.path(
    [
      [343, 39],
      [343, 43.3],
      [391, 43.3],
    ],
    3,
    '#d8d6c9',
    0.114,
  )
  for (const x of [345, 364, 378])
    for (const z of [24, 37])
      k.boxes.push(
        [x, shoreGrade(x, z) + 0.44, z, 0.21, 0.87, 0.21, '#41423e'],
        [x, shoreGrade(x, z) + 0.88, z, 0.23, 0.2, 0.23, '#ffeac2'],
      )

  k.path(
    [
      [319, 73],
      [393, 73],
    ],
    5,
  )
  const gWest = shoreGrade(316, 92)
  k.pave([317.21, 74.89, 3.62, 0.98], '#bcb9ae', shoreGrade(317.21, 74.89) + 0.123)
  k.pave([316, 92, 2.9, 34], '#9e9b83', gWest + 0.121)
  for (let j = 0; j < 108; j++) {
    const gz = 75.44 + j * 0.31
    k.slab([316, gz, 2.8, 0.092], '#858b67', shoreGrade(316, gz) + 0.126, 0.011)
  }
  for (const s of [-1, 1]) k.slab([316 + s * 1.37, 92, 0.095, 33.96], '#d3d0c2', gWest + 0.14, 0.036)
  k.path(
    [
      [391, 19.5],
      [391, 40],
      [391, 106],
    ],
    7,
  )
  k.path(
    [
      [316, 109],
      [383, 109],
      [477, 109],
      [477, 135],
      [545, 135],
    ],
    8,
  )
  k.path(
    [
      [383, 109],
      [391, 101],
    ],
    7,
  )
  return k
}
export function AcademicAndGymCluster({
  night,
  selectLabs,
}: {
  night: boolean
  selectLabs: (south: boolean) => void
}) {
  const kit = useMemo(laboratories, [])
  return (
    <>
      <Gymnasium night={night} />
      <GymSouthCorridor />
      <group
        onClick={(e) => {
          e.stopPropagation()
          selectLabs(local(e.point.z) > 73)
        }}
      >
        <SiteKit kit={kit} />
        <TreeStand plants={labLawnTrees} species="Ash Small" />
        <SummerGroundCover patches={labGroundCover} />
        <group position={[0, terraceLift, 0]}>
          <LabStreet night={night} />
          {/* 综合/基础实验楼：蓝灰瓦四坡屋顶 + 深挑檐（对照 image/综合 实验楼 及 145502 实拍） */}
          {labBlocks.map(([x, z, w, d]) => (
            <PitchedRoof
              key={`lab-roof-${z}`}
              x={x}
              z={z}
              w={w + 3.0}
              d={d + 3.0}
              y={18.2}
              rise={2.2}
              color="#3b5874"
              curve={1.24}
              upturn={0.2}
            />
          ))}
        </group>
      </group>
    </>
  )
}
