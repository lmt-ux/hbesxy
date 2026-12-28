import { CampusSceneModule } from '../../domain/sceneModule'
import { CustomModelsScene } from './CustomModelsScene'

export const customModelsSceneModule: CampusSceneModule = {
  id: 'custom-models',
  order: 40,
  Component: CustomModelsScene,
  getLandmarks: () => [],
  getColliders: () => [],
}
