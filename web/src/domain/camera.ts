export type CameraMode = 'god' | 'first-person'

export interface PlayerTelemetry {
  x: number
  y: number
  z: number
  yaw: number
}

export interface TeleportTarget {
  position: [number, number, number]
  lookAt: [number, number, number]
  aerialOffset?: [number, number, number]
  overview?: boolean
  seq: number
}

export interface AABB {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}
