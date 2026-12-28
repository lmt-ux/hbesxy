import { useMemo } from 'react'
import { campusRepository } from '../../repository/campusRepository'
import { useSceneContext } from '../../context/SceneContext'
import { PitchMesh } from './PitchMesh'

export function SportsAreaScene() {
  const { selectedItem, showLabels, enableLighting, selectLandmark } = useSceneContext()
  const pitches = useMemo(() => campusRepository.getPitches(), [])

  return (
    <group>
      {pitches.map((p) => (
        <PitchMesh
          key={p.id}
          pitch={p}
          showLabels={showLabels}
          isSelected={selectedItem?.id === p.id}
          enableLighting={enableLighting}
          onSelect={() => selectLandmark(campusRepository.toPitchLandmark(p))}
        />
      ))}
    </group>
  )
}
