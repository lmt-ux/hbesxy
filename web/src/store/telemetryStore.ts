import { create } from 'zustand'
import type { PlayerTelemetry } from '../domain/camera'

/**
 * Camera telemetry lives outside React so the ~15 Hz position updates never
 * re-render the scene tree. Only the minimap subscribes to it.
 */
export const useTelemetryStore = create<PlayerTelemetry>(() => ({ x: 235, y: 220, z: -35, yaw: 0 }))

export const setTelemetry = (telemetry: PlayerTelemetry) => useTelemetryStore.setState(telemetry)
