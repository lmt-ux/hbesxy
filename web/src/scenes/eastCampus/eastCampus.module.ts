import { CampusSceneModule } from '../../domain/sceneModule'
import { EAST_CAMPUS_COLLIDERS, EAST_CAMPUS_LANDMARKS } from './eastCampus.config'
import { EastCampusScene } from './EastCampusScene'

export const eastCampusSceneModule: CampusSceneModule = {
  id: 'east-campus',
  order: 25,
  Component: EastCampusScene,
  getLandmarks: () => EAST_CAMPUS_LANDMARKS,
  getColliders: () => EAST_CAMPUS_COLLIDERS,
}
