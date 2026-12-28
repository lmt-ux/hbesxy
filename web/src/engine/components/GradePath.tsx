import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3, DoubleSide } from 'three'
import { shoreGrade } from '../../config/axisLevels'
import type { Point } from '../../config/sitePlan'
import { CampusSurface } from './CampusSurface'

// Parallel strips share the same arc-length samples. Sample the terrain at each
// edge as well as the centre so the drain stays below both coping strips.
export function gradePath(points: Point[], bands: [number, number, number, string][], spacing = 0.28) {
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)))
  const length = curve.getLength(),
    n = Math.ceil(length / spacing)
  return bands.map(([start, end, lift, color]) => {
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      cols = Math.ceil((end - start) / 0.45)
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = curve.getPointAt(t),
        d = curve.getTangentAt(t)
      for (let j = 0; j <= cols; j++) {
        const u = start + ((end - start) * j) / cols,
          x = a.x + u * (Math.abs(d.z) > 0.999999 ? Math.sign(d.z) : d.z),
          z = a.z - u * (Math.abs(d.x) < 0.0001 ? 0 : d.x),
          m = pos.length / 3
        pos.push(x, shoreGrade(x, z) + lift, z)
        uv.push(u / 3.2, (t * length) / 3.2)
        if (i && j) idx.push(m - cols - 2, m - 1, m, m - cols - 2, m, m - cols - 1)
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return { g, color }
  })
}
export function GradePath({ parts }: { parts: ReturnType<typeof gradePath> }) {
  return (
    <>
      {parts.map(({ g, color }, i) => (
        <mesh key={i} geometry={g} receiveShadow>
          {i === 0 ? (
            <CampusSurface id="precast_stone_paving" color={color} repeat={[1, 1]} />
          ) : (
            <meshStandardMaterial side={DoubleSide} color={color} />
          )}
        </mesh>
      ))}
    </>
  )
}
