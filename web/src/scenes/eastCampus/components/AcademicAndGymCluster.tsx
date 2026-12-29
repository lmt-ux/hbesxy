import { LabStreet } from './LabStreet'
import { local } from '../../../config/planScale'
import { useMemo } from 'react'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { shoreGrade, terraceLift } from '../../../config/axisLevels'
import { labBlocks } from '../../../config/sitePlan'
import { PitchedRoof } from '../../../engine/components/PitchedRoof'
import { ArcadeSouthLawn } from './ArcadeSouthLawn'
import { Gymnasium } from './Gymnasium'
import { GymSouthCorridor } from './GymSouthCorridor'
import { MedicalSouthWestYard } from './MedicalSouthWestYard'

// Keep the approach trees outside the arcade-facing reference lawn.
const labLawnTrees: Plant[] = []
for (const [i, x] of [325, 332, 339, 346, 365, 372, 379].entries()) {
  labLawnTrees.push([x, shoreGrade(x, 101) + 0.1, 101, 8.6 + 1.2 * Math.sin(i * 2.2), 5.4 + 0.7 * Math.cos(i * 1.7), i * 1.6])
}
for (const [i, x] of [331.5, 339].entries()) {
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
  k.path(
    [
      [319, 73],
      [393, 73],
    ],
    5,
  )
  const gWest = shoreGrade(316, 92)
  k.pave([317.21, 74.89, 3.62, 0.98], '#bcb9ae', shoreGrade(317.21, 74.89) + 0.123)
  k.pave([316, 86.65, 2.9, 23.3], '#9e9b83', gWest + 0.121)
  for (let j = 0; 75.44 + j * .31 <= 98.28; j++) {
    const gz = 75.44 + j * 0.31
    k.slab([316, gz, 2.8, 0.092], '#858b67', shoreGrade(316, gz) + 0.126, 0.011)
  }
  for (const s of [-1, 1]) k.slab([316 + s * 1.37, 86.65, 0.095, 23.26], '#d3d0c2', gWest + 0.14, 0.036)
  // ArcadeSouthLawn renders the reference's continuous grey gym/lab apron
  // north of z=101. Keep the existing far south junction unchanged.
  k.path(
    [
      [391, 101],
      [391, 106],
    ],
    7,
  )
  // The surveyed z117 road is rendered by the three adjoining video sections.
  k.path([[391, 106], [391, 113.8]], 5.4)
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
      <MedicalSouthWestYard />
      <group
        onClick={(e) => {
          e.stopPropagation()
          selectLabs(local(e.point.z) > 73)
        }}
      >
        <SiteKit kit={kit} />
        <TreeStand plants={labLawnTrees} species="Ash Small" />
        <ArcadeSouthLawn />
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
