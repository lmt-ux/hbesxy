import rawOsm from '../data/osmCampus.json'
import {
  CampusBounds,
  OsmBuilding,
  OsmPitch,
  OsmRoad,
  SelectedLandmark,
} from '../domain/campus'
import { VR_TOUR_URL } from '../config/campusConfig'

/**
 * Campus Repository: single source of truth for spatial OSM data.
 */
export const campusRepository = {
  getCenter(): { lat: number; lon: number } {
    return rawOsm.center
  },

  getBounds(): CampusBounds {
    return rawOsm.bounds as CampusBounds
  },

  getBuildings(): OsmBuilding[] {
    return rawOsm.buildings as OsmBuilding[]
  },

  getRoads(): OsmRoad[] {
    return rawOsm.roads as OsmRoad[]
  },

  getPitches(): OsmPitch[] {
    return rawOsm.pitches as OsmPitch[]
  },

  toBuildingLandmark(b: OsmBuilding): SelectedLandmark {
    return {
      id: b.id,
      name: `${b.name} (${Math.round(b.area)}m²)`,
      subtitle: `OSM #${b.osmId} · 占地约 ${Math.round(b.area)} m² · 暂估 ${b.floors} 层`,
      description:
        '该建筑轮廓、位置与朝向均直接来自 OpenStreetMap 湖北恩施学院真实地理数据。提供获授权的实景参考后，可立即校准其真实楼名、准确层高与外立面风格。',
      position: [b.centroid[0], 0, b.centroid[1]],
      viewPoint: b.viewPoint,
      vrUrl: VR_TOUR_URL,
    }
  },

  toPitchLandmark(p: OsmPitch): SelectedLandmark {
    return {
      id: p.id,
      name: `${p.name} (${Math.round(p.area)}m²)`,
      subtitle: `真实运动场地 · 面积约 ${Math.round(p.area)} m²`,
      description: '来自 OpenStreetMap 湖北恩施学院的真实运动场多边形轮廓与精确位置。',
      position: [p.centroid[0], 0, p.centroid[1]],
      viewPoint: p.viewPoint,
      vrUrl: VR_TOUR_URL,
    }
  },
}
