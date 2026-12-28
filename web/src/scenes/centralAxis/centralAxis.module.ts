import { CampusSceneModule } from '../../domain/sceneModule'
import {
  CENTRAL_AXIS_COLLIDERS,
  CENTRAL_AXIS_CONFIG,
  CENTRAL_AXIS_LANDMARKS,
} from './centralAxis.config'
import { CentralAxisScene } from './CentralAxisScene'

export const centralAxisSceneModule: CampusSceneModule = {
  id: CENTRAL_AXIS_CONFIG.id,
  order: 20,
  Component: CentralAxisScene,
  getLandmarks: () => CENTRAL_AXIS_LANDMARKS,
  getColliders: () => CENTRAL_AXIS_COLLIDERS,
}
