import { CampusSceneModule } from '../domain/sceneModule'
import { environmentSceneModule } from './environment'
import { westGateSceneModule } from './westGate'
import { shuangzhiAvenueSceneModule } from './shuangzhiAvenue'
import { centralAxisSceneModule } from './centralAxis'
import { eastCampusSceneModule } from './eastCampus'
import { customModelsSceneModule } from './customModels'

/**
 * Central Scene Module Registry (1:1 Full-Campus Layout aligned with 15 satellite & map images).
 */
export const CAMPUS_SCENE_MODULES: CampusSceneModule[] = [
  environmentSceneModule,
  westGateSceneModule,
  shuangzhiAvenueSceneModule,
  centralAxisSceneModule,
  eastCampusSceneModule,
  customModelsSceneModule,
].sort((a, b) => a.order - b.order)
