import { useMemo } from 'react'
import { getMouldingRingGeometry } from './geometry'
import { SCHOOL_PALETTE } from './palette'

/**
 * 学校风格素材库 · 建筑檐口线脚
 *
 * 用带倒角的挤出环替代直角盒子，在建筑墙顶/檐下形成双层次线脚：
 * 下层主体线脚 + 上层外挑压顶。纯几何组件，不感知具体建筑或场景。
 */
export interface SchoolCorniceProps {
  x: number
  z: number
  /** 线脚底面标高 */
  y: number
  /** 建筑翼的平面尺寸 */
  w: number
  d: number
  /** 线脚总高，默认 0.42 */
  height?: number
  /** 外挑宽度，默认 0.26 */
  overhang?: number
  color?: string
  yaw?: number
}

export function SchoolCornice({
  x,
  z,
  y,
  w,
  d,
  height = 0.42,
  overhang = 0.26,
  color = SCHOOL_PALETTE.trimWhite,
  yaw = 0,
}: SchoolCorniceProps) {
  const [lower, upper] = useMemo(() => {
    const lowerH = height * 0.62
    const upperH = height - lowerH
    return [
      getMouldingRingGeometry(w + overhang * 2, d + overhang * 2, w - 0.1, d - 0.1, lowerH, 0.045),
      getMouldingRingGeometry(
        w + overhang * 2 + 0.24,
        d + overhang * 2 + 0.24,
        w + overhang * 2 - 0.16,
        d + overhang * 2 - 0.16,
        upperH,
        0.035,
      ),
    ]
  }, [w, d, height, overhang])
  return (
    <group position={[x, y, z]} rotation={[0, yaw, 0]}>
      <mesh geometry={lower} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.82} metalness={0.04} envMapIntensity={0.8} />
      </mesh>
      <mesh geometry={upper} position={[0, height * 0.62, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.78} metalness={0.04} envMapIntensity={0.85} />
      </mesh>
    </group>
  )
}
