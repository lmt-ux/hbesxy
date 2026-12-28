import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ParkedCars, type Vehicle } from '../../../engine/components/ParkedCar'

export function CourtyardCars({ cars }: { cars: Vehicle[] }) {
  return <ParkedCars cars={cars} isNight={false} enableLighting style="wagon" />
}

// The fabric bows over two thin hoops. Stagger the open scooters and hoods
// along the row instead of repeating the same rigid roof on every fourth bike.
export function scooterHoods(poses: { x: number; y: number; z: number; yaw: number; seed: number }[]) {
  const parts: BufferGeometry[] = []
  for (const { x, y, z, yaw, seed } of poses) {
    const angle = yaw + Math.sin(seed * 13.7) * 0.105
    const at = (u: number, v: number, h: number) =>
      new Vector3(
        x + u * Math.cos(angle) + v * Math.sin(angle),
        y + h,
        z + v * Math.cos(angle) - u * Math.sin(angle),
      )
    const row = (j: number, side: number) => {
      const t = j / 14
      const arch = Math.sin(t * Math.PI)
      return at(
        side * (0.275 + arch * 0.073),
        -0.7 + 1.25 * t,
        1.55 + arch * 0.29 - side * side * 0.047 + 0.08 * t,
      )
    }
    const pos: number[] = [],
      indices: number[] = []
    for (let j = 0; j <= 14; j++) {
      for (let i = 0; i <= 6; i++) {
        const p = pos.length / 3
        pos.push(...row(j, i / 3 - 1).toArray())
        if (j && i) indices.push(p - 8, p - 1, p, p - 8, p, p - 7)
      }
    }
    const hood = new BufferGeometry()
    hood.setAttribute('position', new Float32BufferAttribute(pos, 3))
    hood.setIndex(indices)
    hood.computeVertexNormals()
    const shade = new Color(['#808699', '#d6d1c5', '#65788b'][Math.floor(seed / 3) % 3])
    const tint = (g: BufferGeometry, c: Color) => {
      g.deleteAttribute('uv')
      const color = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < color.length; i += 3) c.toArray(color, i)
      g.setAttribute('color', new Float32BufferAttribute(color, 3))
      parts.push(g)
    }
    tint(hood, shade)
    for (const s of [-1, 1]) {
      const frame = new CatmullRomCurve3([
        at(0.19 * s, -0.48, 0.57),
        at(0.26 * s, -0.69, 1.18),
        ...[0, 3, 7, 11, 14].map((j) => row(j, s)),
        at(0.21 * s, 0.45, 1.01),
      ])
      tint(new TubeGeometry(frame, 28, 0.012, 5), new Color('#37383b'))
    }
  }
  return mergeGeometries(parts)
}
