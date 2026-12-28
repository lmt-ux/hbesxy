import { LibraryGarden } from './components/LibraryGarden'
import { ExhibitionWalk } from './components/ExhibitionWalk'
import { ZhijingOuterZone } from './components/ZhijingOuterZone'
import { LibraryToCanteenZone } from './components/LibraryToCanteenZone'
import { ZhijingNorth } from './components/ZhijingNorth'
import { ZhishanSouth } from './components/ZhishanSouth'
import { Html } from '@react-three/drei'
import { useSceneContext } from '../../context/SceneContext'
import { CENTRAL_AXIS_CONFIG, CENTRAL_AXIS_LANDMARKS } from './centralAxis.config'
import { SundialPlaza } from './components/SundialPlaza'
import { HShapedBuilding } from './components/HShapedBuilding'
import { TimesLibrary } from './components/TimesLibrary'

export function CentralAxisScene() {
  const { selectedItem, showLabels, selectLandmark } = useSceneContext()
  const isNight = false

  return (
    <group>
      <group
        onClick={(e) => {
          e.stopPropagation()
          selectLandmark(CENTRAL_AXIS_LANDMARKS[0])
        }}
      >
        <SundialPlaza night={isNight} />
        {showLabels && (
          <Html zIndexRange={[12, 1]} position={[136, 18, 0]} center style={{ pointerEvents: 'none' }}>
            <div
              className={`landmark-tag ${selectedItem?.id === CENTRAL_AXIS_LANDMARKS[0].id ? 'active' : ''}`}
            >
              日晷广场
            </div>
          </Html>
        )}
      </group>

      <HShapedBuilding
        landmark={CENTRAL_AXIS_LANDMARKS[1]}
        position={CENTRAL_AXIS_CONFIG.zhijingCenter}
        label="至精楼"
        isSelected={selectedItem?.id === CENTRAL_AXIS_LANDMARKS[1].id}
        showLabels={showLabels}
        isNight={isNight}
        onSelect={() => selectLandmark(CENTRAL_AXIS_LANDMARKS[1])}
      />
      <ZhijingNorth night={isNight} />

      <HShapedBuilding
        landmark={CENTRAL_AXIS_LANDMARKS[2]}
        position={CENTRAL_AXIS_CONFIG.zhishanCenter}
        label="至善楼"
        isSelected={selectedItem?.id === CENTRAL_AXIS_LANDMARKS[2].id}
        showLabels={showLabels}
        isNight={isNight}
        onSelect={() => selectLandmark(CENTRAL_AXIS_LANDMARKS[2])}
      />
      <ZhishanSouth night={isNight} />

      <TimesLibrary
        isSelected={selectedItem?.id === CENTRAL_AXIS_LANDMARKS[3].id}
        showLabels={showLabels}
        isNight={isNight}
        onSelect={() => selectLandmark(CENTRAL_AXIS_LANDMARKS[3])}
      />

      <group
        onClick={(e) => {
          e.stopPropagation()
          selectLandmark(CENTRAL_AXIS_LANDMARKS[4])
        }}
      >
        <ExhibitionWalk />
        <ZhijingOuterZone night={isNight} />
        <LibraryToCanteenZone night={isNight} />
        <LibraryGarden night={isNight} />
      </group>
    </group>
  )
}
