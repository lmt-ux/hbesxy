import { ComponentType } from 'react'
import { AABB } from './camera'
import { SelectedLandmark } from './campus'

/**
 * SPI Contract for an autonomous campus scene module (analogous to a Spring Boot Starter).
 * Each geographical/functional area owns its own config, colliders, landmarks, and 3D components.
 */
export interface CampusSceneModule {
  /** Unique scene identifier */
  id: string
  /** Display order in sidebar & scene mounting */
  order: number
  /** React Three Fiber entry component for this scene */
  Component: ComponentType
  /** Landmarks exposed to the HUD sidebar & search/detail cards */
  getLandmarks: () => SelectedLandmark[]
  /** Static collision boxes contributed by this scene for first-person navigation */
  getColliders: () => AABB[]
}
