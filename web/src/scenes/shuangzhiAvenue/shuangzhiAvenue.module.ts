import { CampusSceneModule } from '../../domain/sceneModule'
import { SHUANGZHI_COLLIDERS, SHUANGZHI_CONFIG, SHUANGZHI_LANDMARKS } from './shuangzhiAvenue.config'
import { ShuangzhiAvenueScene } from './ShuangzhiAvenueScene'

export const shuangzhiAvenueSceneModule: CampusSceneModule = {
  id: SHUANGZHI_CONFIG.id,
  order: 15,
  Component: ShuangzhiAvenueScene,
  getLandmarks: () => SHUANGZHI_LANDMARKS,
  getColliders: () => SHUANGZHI_COLLIDERS,
}
