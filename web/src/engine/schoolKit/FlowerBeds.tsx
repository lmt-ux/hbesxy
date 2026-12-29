import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { registerCameraLod } from '../performance/CameraLodManager'
import { windMaterial } from './wind'

export type Posy = [x: number, y: number, z: number, width: number, angle: number]
type XYZ = [number, number, number]

// Three flowering stems with paired folded leaves. Rim, throat and disc are
// separate vertex colours so the petal cups also read well at grazing angles.
function flowers(distant = false) {
  const p: number[] = [],
    rgb: number[] = [],
    indices: number[] = []
  function point(pos: XYZ, color: string) {
    p.push(...pos)
    rgb.push(...new T.Color(color).toArray())
    return p.length / 3 - 1
  }
  for (let j = 0; j < 5; j++) {
    const a = j * 2.4,
      r = j ? 0.31 : 0,
      h = 0.51 + 0.12 * Math.cos(j * 3.7)
    const at = (t: number, u = 0, v = 0, b = a): XYZ => [
      Math.cos(a) * r * t + u * Math.cos(b) - v * Math.sin(b),
      h * t,
      Math.sin(a) * r * t + v * Math.cos(b) + u * Math.sin(b),
    ]
    const s = point(at(0, -0.012), '#2f5522')
    point(at(0, 0.012), '#365626')
    point(at(1, -0.006), '#779442')
    point(at(1, 0.006), '#72903c')
    indices.push(s, s + 2, s + 1, s + 1, s + 2, s + 3)
    for (let m = 0; m < 8; m += distant ? 2 : 1) {
      const t = m * 0.082 + 0.04,
        b = a + 2.4 * m,
        l = 0.35 - 0.016 * m
      const k = point(at(t), '#163f20')
      if (distant) {
        point(at(t + 0.18, l, 0.09, b), '#6c993e')
        point(at(t + 0.18, l, -0.09, b), '#528438')
        indices.push(k, k + 1, k + 2)
        continue
      }
      point(at(t + 0.19, l * 0.45, 0.077, b), '#477e37')
      point(at(t + 0.23, l * 0.52, 0, b), '#799844')
      point(at(t + 0.19, l * 0.45, -0.077, b), '#4b812c')
      point(at(t + 0.14, l, 0, b), '#6f9634')
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 1, k + 4, k + 2, k + 2, k + 4, k + 3)
    }
    const light = j % 3 === 1 ? '#fff8db' : j === 2 ? '#fd9a9c' : '#fa607d'
    const c = point(at(1.064), '#ffba33')
    for (let i = 0; i < 5; i++) {
      const b = a + i * Math.PI * 0.4
      if (distant) {
        const rim = point(at(1.09, 0.115, 0.052, b), light)
        point(at(1.08, 0.115, -0.052, b), light)
        indices.push(c, rim, rim + 1)
        continue
      }
      const k = point(at(1, 0.021, 0, b), '#f39044')
      point(at(1.03, 0.055, 0.043, b), light)
      point(at(1.09, 0.118, 0.026, b), light)
      point(at(1.078, 0.119, -0.028, b), light)
      point(at(1.04, 0.061, -0.045, b), light)
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 3, k + 4, c, k, k + 1, c, k + 4, k)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(indices)
  const n = p.map((_, i) => (i % 3 === 1 ? 1 : 0))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  return g
}
const geo = flowers(),
  far = flowers(true),
  mat = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.87 })
windMaterial(mat, false)
function BedCell({ items }: { items: Posy[] }) {
  const ref = useRef<T.InstancedMesh>(null!)
  const batch = useMemo(() => {
    const m = new T.InstancedMesh(geo, mat, items.length),
      o = new T.Object3D()
    items.forEach(([x, y, z, w, a], i) => {
      o.position.set(x, y, z)
      o.rotation.y = a
      o.scale.set(w, w * (1.06 + 0.15 * Math.cos(a)), w)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.computeBoundingSphere()
    m.userData.skipMirror = true
    return m
  }, [items])
  const ball = useMemo(() => new T.Sphere(), [])
  useEffect(() => {
    return registerCameraLod((cameraPos, cameraAlt, detail) => {
      if (!ref.current) return
      if (cameraAlt > 85) {
        batch.visible = false
        return
      }
      const distance = ball
        .copy(batch.boundingSphere!)
        .applyMatrix4(batch.matrixWorld)
        .distanceToPoint(cameraPos)
      batch.visible = distance < 78 * detail
      batch.geometry = distance > (batch.geometry === geo ? 15 : 12) * detail ? far : geo
    })
  }, [ball, batch])
  useEffect(
    () => () => {
      batch.dispose()
    },
    [batch],
  )
  return <primitive ref={ref} object={batch} receiveShadow />
}

// A long planting strip should not force the entire bank into close-up geometry.
export function FlowerBeds({ items }: { items: Posy[] }) {
  const cells = useMemo(() => {
    if (items.length < 80) return [items]
    const groups = new Map<string, Posy[]>()
    for (const item of items) {
      const key = Math.floor(item[0] / 14) + ',' + Math.floor(item[2] / 14)
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(item)
    }
    return Array.from(groups.values())
  }, [items])
  return (
    <>
      {cells.map((cell, i) => (
        <BedCell key={i} items={cell} />
      ))}
    </>
  )
}
