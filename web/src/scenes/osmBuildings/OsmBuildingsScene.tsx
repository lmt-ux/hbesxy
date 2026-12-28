import { useMemo } from 'react'
import { campusRepository } from '../../repository/campusRepository'
import { textureService } from '../../service/textureService'
import { useSceneContext } from '../../context/SceneContext'
import { OsmBuildingMesh } from './OsmBuildingMesh'

export function OsmBuildingsScene() {
  const { selectedItem, showLabels, enableLighting, selectLandmark } = useSceneContext()
  const buildings = useMemo(() => campusRepository.getBuildings(), [])
  const tilePBR = useMemo(
    () => textureService.getGlazedTile(0.18, 0.18, enableLighting),
    [enableLighting]
  )

  return (
    <group>
      {buildings.map((b) => (
        <OsmBuildingMesh
          key={b.id}
          building={b}
          isSelected={selectedItem?.id === b.id}
          showLabels={showLabels}
          isNight={false}
          enableLighting={enableLighting}
          tilePBR={tilePBR}
          onSelect={() => selectLandmark(campusRepository.toBuildingLandmark(b))}
        />
      ))}
    </group>
  )
}
