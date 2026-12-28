import { CampusSceneModule } from '../../domain/sceneModule'
import { campusRepository } from '../../repository/campusRepository'
import { OsmBuildingsScene } from './OsmBuildingsScene'

const COLLIDER_PADDING = 0.9

export const osmBuildingsSceneModule: CampusSceneModule = {
  id: 'osm-buildings',
  order: 30,
  Component: OsmBuildingsScene,
  getLandmarks: () =>
    campusRepository.getBuildings().map((b) => campusRepository.toBuildingLandmark(b)),
  getColliders: () =>
    campusRepository.getBuildings().map((b) => ({
      minX: b.bbox[0] - COLLIDER_PADDING,
      maxX: b.bbox[1] + COLLIDER_PADDING,
      minZ: b.bbox[2] - COLLIDER_PADDING,
      maxZ: b.bbox[3] + COLLIDER_PADDING,
    })),
}
