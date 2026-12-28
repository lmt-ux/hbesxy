import { CampusSceneModule } from '../../domain/sceneModule'
import { CampusEnvironmentScene } from './CampusEnvironmentScene'

export const environmentSceneModule: CampusSceneModule = {
  id: 'environment',
  order: 0,
  Component: CampusEnvironmentScene,
  getLandmarks: () => [],
  getColliders: () => [],
}
