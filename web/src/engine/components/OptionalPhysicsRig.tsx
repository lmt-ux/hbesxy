import { ReactNode } from 'react'
import { Physics } from '@react-three/rapier'

interface OptionalPhysicsRigProps {
  enabled: boolean
  children: ReactNode
}

/**
 * Wraps the campus scene in @react-three/rapier Physics only when physics simulation is enabled,
 * keeping default low-load browsing free of WASM step overhead.
 */
export function OptionalPhysicsRig({ enabled, children }: OptionalPhysicsRigProps) {
  if (!enabled) return <>{children}</>
  return (
    <Physics gravity={[0, -9.81, 0]} timeStep="vary">
      {children}
    </Physics>
  )
}
