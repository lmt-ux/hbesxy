import { GateLandscape } from './components/GateLandscape'
import { GateMonument } from './components/GateMonument'
import { sides } from './gatePlan'
import { Html } from '@react-three/drei'
import { useSceneContext } from '../../context/SceneContext'
import { TreeStand, Plant } from '../../engine/components/TreeStand'
import { LawnGrass } from '../../engine/components/LawnGrass'
import { WEST_GATE_CONFIG, WEST_GATE_LANDMARK, WEST_GATE_TREES } from './westGate.config'
import { GuardhousePavilion } from './components/GuardhousePavilion'
import { WestGatePlaza } from './components/WestGatePlaza'
import { WestGateParking } from './components/WestGateParking'
import { DrivingSchoolZone } from './components/DrivingSchoolZone'

const lawnTrees: Plant[] = WEST_GATE_TREES.map(({ pos: [x, y, z], seed, rot }, i) => [
  x,
  y,
  z,
  8.9 + 0.66 * Math.sin(seed ?? i),
  6.9 + 0.61 * Math.cos(i),
  i * 2.4 + (rot ?? 0),
])

export function WestGateScene() {
  const { selectedItem, showLabels, enableLighting, selectLandmark } = useSceneContext()
  const isNight = false
  const isSelected = selectedItem?.id === WEST_GATE_CONFIG.id

  return (
    <group>
      <group
        position={WEST_GATE_CONFIG.position}
        onClick={(e) => {
          e.stopPropagation()
          selectLandmark(WEST_GATE_LANDMARK)
        }}
      >
        <LawnGrass enableLighting={enableLighting} />
        <WestGatePlaza enableLighting={enableLighting} />
        <GateMonument />
        <GateLandscape night={isNight} />
        {sides.map((side) => (
          <GuardhousePavilion key={side} side={side} isNight={isNight} enableLighting={enableLighting} />
        ))}

        <TreeStand plants={lawnTrees} species="Aspen Small" />

        {showLabels && (
          <Html zIndexRange={[12, 1]} position={[0, 11.2, 0]} center style={{ pointerEvents: 'none' }}>
            <div className={`landmark-tag ${isSelected ? 'active' : ''}`}>{WEST_GATE_CONFIG.name}</div>
          </Html>
        )}
      </group>
      {/* World-Y sloped parking lot & south driving school training ground */}
      <WestGateParking isNight={isNight} enableLighting={enableLighting} />
      <DrivingSchoolZone night={isNight} enableLighting={enableLighting} />
    </group>
  )
}
