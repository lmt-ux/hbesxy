import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute, Euler, Quaternion } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CampusSurface } from './CampusSurface'
import { SiteKit } from './SiteKit'
import { buildSchoolEaves } from '../schoolKit/eaves'
import { getRoundedBoxGeometry } from '../schoolKit/geometry'

// A zero end inset gives a straight gable. Equal insets form a hipped roof.
// The roof surface is sampled as a curved grid: a slightly concave Chinese-style
// tile slope with gently upturned eave corners (lifted at both ends of every eave).
interface Props {
  x: number
  z: number
  y: number
  w: number
  d: number
  rise: number
  gable?: boolean
  run?: number
  color?: string
  /** Slope concavity exponent. 1 = straight plane, >1 = flatter at the eave and steeper near the ridge. */
  curve?: number
  /** Corner eave lift in scene units. Defaults to 2% of the shorter roof span. */
  upturn?: number
}
export function PitchedRoof({
  x,
  z,
  y,
  w,
  d,
  rise,
  gable,
  run,
  color = '#2f4563',
  curve = 1.24,
  upturn,
}: Props) {
  const lift = upturn ?? Math.min(w, d) * 0.02
  const { geometry, ridgeCap } = useMemo(() => {
    const a = w / 2,
      b = d / 2,
      m = Math.min(a, b, run ?? Infinity)
    const u = a - (gable && a > b ? 0 : m),
      v = b - (gable && b >= a ? 0 : m)
    const corners = [
      [-a, 0, -b],
      [-a, 0, b],
      [a, 0, b],
      [a, 0, -b],
    ]
    const ridge = [
      [-u, rise, -v],
      [-u, rise, v],
      [u, rise, v],
      [u, rise, -v],
    ]

    const vs: number[] = [],
      uv: number[] = [],
      indices: number[] = []
    const NS = 28,
      NT = 14
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      if (gable && (i % 2 === 0) === a > b) continue
      const eaveLen = i % 2 === 0 ? d : w
      const slopeLen = Math.hypot(m, rise)
      const base = vs.length / 3
      for (let it = 0; it <= NT; it++) {
        const t = it / NT
        for (let is = 0; is <= NS; is++) {
          const s = is / NS
          const ex = corners[i][0] + (corners[j][0] - corners[i][0]) * s
          const ez = corners[i][2] + (corners[j][2] - corners[i][2]) * s
          const rx = ridge[i][0] + (ridge[j][0] - ridge[i][0]) * s
          const rz = ridge[i][2] + (ridge[j][2] - ridge[i][2]) * s
          const cornerLift = Math.pow(Math.abs(2 * s - 1), 3) * Math.pow(1 - t, 3)
          const py = rise * Math.pow(t, curve) + lift * cornerLift
          vs.push(ex + (rx - ex) * t, py, ez + (rz - ez) * t)
          // Project each course onto the eave axis, including the narrowing hip.
          const span = i % 2 === 0 ? v * 2 : u * 2
          uv.push((s - 0.5) * (eaveLen * (1 - t) + span * t), t * slopeLen)
        }
      }
      for (let it = 0; it < NT; it++) {
        for (let is = 0; is < NS; is++) {
          const p0 = base + it * (NS + 1) + is
          const p1 = p0 + 1
          const p2 = p0 + NS + 1
          const p3 = p2 + 1
          indices.push(p0, p1, p2, p1, p3, p2)
        }
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(vs, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    g.computeVertexNormals()

    const ribs: { pos: [number, number, number]; rotY: number; rotX: number; len: number; thick: number }[] =
      []
    // Main ridge beam
    if (u > 0.05 && v < 0.05) {
      ribs.push({ pos: [0, rise + 0.06, 0], rotY: Math.PI / 2, rotX: 0, len: u * 2 + 0.24, thick: 0.22 })
    } else if (v > 0.05 && u < 0.05) {
      ribs.push({ pos: [0, rise + 0.06, 0], rotY: 0, rotX: 0, len: v * 2 + 0.24, thick: 0.22 })
    } else if (u >= 0.05 && v >= 0.05) {
      ribs.push({ pos: [0, rise + 0.06, -v], rotY: Math.PI / 2, rotX: 0, len: u * 2 + 0.16, thick: 0.18 })
      ribs.push({ pos: [0, rise + 0.06, v], rotY: Math.PI / 2, rotX: 0, len: u * 2 + 0.16, thick: 0.18 })
      ribs.push({ pos: [-u, rise + 0.06, 0], rotY: 0, rotX: 0, len: v * 2 + 0.16, thick: 0.18 })
      ribs.push({ pos: [u, rise + 0.06, 0], rotY: 0, rotX: 0, len: v * 2 + 0.16, thick: 0.18 })
    }
    // 4 corner hip ribs for hipped roofs, following the concave slope & corner lift
    if (!gable) {
      const SEG = 5
      for (let i = 0; i < 4; i++) {
        const [x1, , z1] = corners[i]
        const [x2, , z2] = ridge[i]
        const flatDist = Math.hypot(x2 - x1, z2 - z1)
        if (flatDist <= 0.2) continue
        for (let k = 0; k < SEG; k++) {
          const pt = (t: number) => ({
            x: x1 + (x2 - x1) * t,
            y: rise * Math.pow(t, curve) + lift * Math.pow(1 - t, 3) + 0.05,
            z: z1 + (z2 - z1) * t,
          })
          const p0 = pt(k / SEG),
            p1 = pt((k + 1) / SEG)
          const dx = p1.x - p0.x,
            dy = p1.y - p0.y,
            dz = p1.z - p0.z
          const flat = Math.hypot(dx, dz)
          ribs.push({
            pos: [(p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2],
            rotY: Math.atan2(dx, dz),
            rotX: -Math.atan2(dy, flat),
            len: Math.hypot(flat, dy) + 0.06,
            thick: 0.16,
          })
        }
      }
    }
    return { geometry: g, ridgeCap: ribs }
  }, [w, d, rise, gable, run, curve, lift])

  const eaveKit = useMemo(
    () => buildSchoolEaves({ x: 0, z: 0, y: 0, w, d, rise, lift, gable, color }),
    [w, d, rise, lift, gable, color],
  )
  // 圆角屋脊/戗脊截面，替代直角盒子，消除硬棱
  const ribGeometry = useMemo(
    () =>
      ridgeCap.length
        ? mergeGeometries(
            ridgeCap.map((rib) =>
              getRoundedBoxGeometry(rib.thick, rib.thick * 0.85, rib.len, 0.035, 1)
                .clone()
                .applyQuaternion(new Quaternion().setFromEuler(new Euler(rib.rotX, rib.rotY, 0, 'YXZ')))
                .translate(...rib.pos),
            ),
          )
        : null,
    [ridgeCap],
  )
  const gableGeo = useMemo(() => {
    if (!gable) return null
    const half = Math.min(w, d) / 2
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute([-half, 0, 0, half, 0, 0, 0, rise, 0], 3))
    g.setAttribute('uv', new Float32BufferAttribute([-half * 0.25, 0, half * 0.25, 0, 0, rise * 0.25], 2))
    g.computeVertexNormals()
    return g
  }, [gable, w, d, rise])

  return (
    <group position={[x, y, z]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <CampusSurface id="ceramic_roof_01" color={color} repeat={[0.39, 0.54]} double />
      </mesh>
      {/* 圆角屋脊/戗脊截面：仿古青灰金属压顶，高反射捕捉天光 */}
      {ribGeometry && (
        <mesh geometry={ribGeometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#2f4257"
            metalness={0.84}
            roughness={0.24}
            clearcoat={0.55}
            clearcoatRoughness={0.16}
            envMapIntensity={1.95}
          />
        </mesh>
      )}
      {/* 学校风格檐口细部：封檐板、檐沟、挑檐底板、檐椽、瓦口条（贴合曲檐线） */}
      <SiteKit kit={eaveKit} />
      {gableGeo &&
        [-1, 1].map((s) => (
          <mesh
            key={s}
            geometry={gableGeo}
            position={w > d ? [s * (w / 2 - 0.8), 0, 0] : [0, 0, s * (d / 2 - 0.8)]}
            rotation={[0, w > d ? Math.PI / 2 : 0, 0]}
            castShadow
            receiveShadow
          >
            <CampusSurface id="beige_wall_001" color="#d8c8ae" repeat={[1, 1]} double />
          </mesh>
        ))}
    </group>
  )
}
