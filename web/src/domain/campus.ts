export interface OsmBuilding {
  id: string
  osmId: number
  name: string
  buildingType: string
  polygon: [number, number][]
  centroid: [number, number]
  bbox: [number, number, number, number] // [minX, maxX, minZ, maxZ]
  area: number
  floors: number
  height: number
  color: string
  accentColor: string
  viewPoint: [number, number, number]
}

export interface OsmRoad {
  id: string
  name: string
  highway: string
  width: number
  points: [number, number][]
}

export interface OsmPitch {
  id: string
  leisure: string
  sport: string
  name: string
  polygon: [number, number][]
  centroid: [number, number]
  area: number
  viewPoint: [number, number, number]
}

export interface CampusBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface SelectedLandmark {
  id: string
  name: string
  subtitle: string
  description: string
  position: [number, number, number]
  viewPoint: [number, number, number]
  aerialOffset?: [number, number, number]
  vrUrl?: string
}
