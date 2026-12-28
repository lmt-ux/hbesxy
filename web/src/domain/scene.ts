import * as THREE from 'three'

export type TimeOfDay = 'day' | 'sunset'

export interface PBRTextureSet {
  map: THREE.CanvasTexture
  normalMap?: THREE.CanvasTexture
  roughnessMap?: THREE.CanvasTexture
}

export interface CustomModelPlacement {
  id: string
  /** Path relative to /public, e.g. '/models/west_gate_hero.glb' */
  url: string
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
}

export interface TreePlacement {
  pos: [number, number, number]
  preset: 'Ash Small' | 'Ash Medium' | 'Oak Small' | 'Aspen Small' | 'Bush 1' | 'Bush 2'
  seed: number
  scale: number
  rot: number
}

export interface ParkedCarPlacement {
  x: number
  z: number
  color: string
}
