import { CampusSceneModule } from '../../domain/sceneModule'
import { campusRepository } from '../../repository/campusRepository'
import { SportsAreaScene } from './SportsAreaScene'

export const sportsAreaSceneModule: CampusSceneModule = {
  id: 'sports-area',
  order: 20,
  Component: SportsAreaScene,
  getLandmarks: () =>
    campusRepository.getPitches().map((p) => campusRepository.toPitchLandmark(p)),
  getColliders: () => [],
}
