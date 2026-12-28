import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import { tours } from '../../config/tours'
import { useGuide } from '../../store/guideStore'
import type { XYZ } from '../../config/planScale'
import { Kit, SiteKit } from './SiteKit'
export function TourPath() {
  const tour = useGuide((s) => s.tour)
  const data = useMemo(() => {
    if (tour === null) return null
    const k = new Kit()
    const points = tours[tour].samples.map(([x, y, z]): XYZ => [x, y + 0.22, z])
    for (let i = 8; i < points.length - 2; i += 16) {
      const [x, y, z] = points[i],
        [u, , v] = points[i + 2]
      const yaw = Math.atan2(u - x, v - z)
      for (const side of [-1, 1]) {
        const a = yaw + side * 0.68
        k.boxes.push([
          x - 0.38 * Math.sin(a),
          y + 0.022,
          z - 0.38 * Math.cos(a),
          0.13,
          0.035,
          0.84,
          '#ffd480',
          a,
        ])
      }
    }
    return { points, k }
  }, [tour])
  if (!data) return null
  return (
    <group name="guide-route" userData={{ ignoreRuler: true }}>
      <Line points={data.points} color="#143e44" lineWidth={6} transparent opacity={0.8} depthWrite={false} />
      <Line
        points={data.points}
        color="#69ffdf"
        lineWidth={3}
        transparent
        renderOrder={1}
        depthWrite={false}
      />
      <SiteKit kit={data.k} />
    </group>
  )
}
