import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import {
  parcelStairZ,
  courtFloor,
  courtSteps as south,
  terraceSteps as east,
  courtToLawn,
  type Flight,
} from '../../../config/courtProfile'
import { courtToAvenue } from '../../../config/westGrade'
import type { Footprint } from '../../../config/sitePlan'

export const accessKit = new Kit()
const k = accessKit
function stair(parts: Flight[], eastward: boolean, center = east.z) {
  const width = eastward ? (center === parcelStairZ ? 5 : east.width) : south.width
  const rect = (u: number, v: number, run: number, span: number): Footprint =>
    eastward ? [east.footX + u, center + v, run, span] : [south.x + v, south.foot + u, span, run]
  for (const { start, end, low, high, steps } of parts) {
    const n = steps || 1,
      run = (end - start) / n
    for (let j = 0; j < n; j++) {
      const u = start + (j + 0.5) * run,
        top = low + ((high - low) * (j + 1)) / n
      k.pave(rect(u, 0, run, width), steps ? '#bcbab7' : '#c6c5c0', top, top - courtFloor + 0.15)
      if (!steps) continue
      k.slab(rect(u - run / 2 + 0.027, 0, 0.053, width), '#e3e1d9', top + 0.005, 0.026)
      for (let v = -width * 0.5 + 0.52 + (j % 2) * 0.46; v < width * 0.5; v += 0.92)
        k.slab(rect(u, v, run - 0.02, 0.012), '#898886', top + 0.004, 0.014)
    }
    for (const s of [-1, 1]) {
      // Sloped stone cheeks, with level caps over the intermediate landing.
      const [x, z] = rect((start + end) / 2, s * (width / 2 + 0.15), 0, 0)
      const len = Math.hypot(end - start, high - low)
      for (const [w, h, dy, color] of [
        [0.29, 0.84, 0.025, '#999991'],
        [0.35, 0.066, 0.475, '#dfddd4'],
      ] as const) {
        k.boxes.push([
          x,
          (low + high) / 2 + dy,
          z,
          w,
          h,
          len + 0.017,
          color,
          eastward ? Math.PI / 2 : 0,
          -Math.atan2(high - low, end - start),
        ])
      }
    }
  }
}
stair(courtToAvenue, false)
stair(courtToLawn, true)
stair(courtToLawn, true, parcelStairZ)
// The stepped stone bank ends at the first flight. A brown earth bank
// separates the two flights in 15:07:33 and 15:07:42.
for (let i = 0; i < 7; i++) {
  const x = 134.4 + i * 1.15,
    top = courtFloor + 0.435 * (i + 1)
  k.slab([x, -150.6, 1.16, 13], '#b0aaa0', top, top - courtFloor + 0.18)
  k.slab([x - 0.48, -150.6, 0.2, 13], '#d0cbc2', top + 0.028, 0.06)
  for (let j = 0; j < 9; j++)
    k.slab([x - 0.584, -156.6 + j * 1.47 + (i % 2) * 0.55, 0.018, 0.014], '#79776e', top, 0.435)
}
for (const [z, w] of [
  [-135.35, 5.02],
  [-126.62, 1.02],
]) {
  for (const f of courtToLawn) {
    const len = Math.hypot(f.end - f.start, f.high - f.low)
    k.boxes.push([
      134 + (f.start + f.end) / 2,
      (f.low + f.high) / 2 - 0.15,
      z,
      w,
      0.42,
      len + 0.08,
      '#886045',
      Math.PI / 2,
      -Math.atan2(f.high - f.low, f.end - f.start),
    ])
  }
  k.slab([134, z, 0.19, w], '#aaa9a2', courtFloor + 0.24, 0.36)
}
// Hydrant at the upper landing and slatted drain across the bottom.
k.slab([133.72, east.z, 0.16, 6.45], '#5b6062', courtFloor + 0.024, 0.06)
for (let i = -30; i <= 30; i++)
  k.slab([133.72, east.z + 0.105 * i, 0.17, 0.021], '#a8a8a3', courtFloor + 0.031, 0.025)
export function CourtAccess() {
  return (
    <group>
      <SiteKit kit={k} />
      <group position={[143.25, 0.12, -137.53]}>
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.094, 0.106, 0.96, 16]} />
          <meshStandardMaterial color="#a0332b" />
        </mesh>
        <mesh position={[0, 0.77, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.072, 0.072, 0.36, 16]} />
          <meshStandardMaterial color="#9b2e25" />
        </mesh>
        {[0.13, 0.42, 0.98].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[0.115, 0.14, 0.066, 16]} />
            <meshStandardMaterial color="#ad3c31" />
          </mesh>
        ))}
        <mesh position={[0, 1.034, 0]}>
          <cylinderGeometry args={[0.044, 0.055, 0.064, 6]} />
          <meshStandardMaterial color="#85352a" />
        </mesh>
      </group>
    </group>
  )
}
