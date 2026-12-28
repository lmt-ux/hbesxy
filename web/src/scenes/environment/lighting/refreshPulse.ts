import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'

/**
 * Extra invalidation pulses for demand-mode photo views, timed to land after the
 * HDRI and the 2K PBR textures finish streaming in.
 */
export function useRefreshPulse(apply?: () => void) {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    const pulse = () => {
      apply?.()
      invalidate()
    }
    const timers = [350, 1100, 3200].map((delay) => window.setTimeout(pulse, delay))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [invalidate, apply])
}
