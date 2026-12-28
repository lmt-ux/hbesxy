import { CampusSceneModule } from '../../domain/sceneModule'
import { WEST_GATE_COLLIDERS, WEST_GATE_LANDMARK } from './westGate.config'
import { WestGateScene } from './WestGateScene'

export const westGateSceneModule: CampusSceneModule = {
  id: 'west-gate',
  order: 10,
  Component: WestGateScene,
  getLandmarks: () => [WEST_GATE_LANDMARK],
  getColliders: () => WEST_GATE_COLLIDERS,
}
