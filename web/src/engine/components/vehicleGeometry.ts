import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry,
  Float32BufferAttribute, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { getRoundedBoxGeometry } from '../schoolKit/geometry'
import type { XYZ } from '../../config/planScale'

export type Vehicle = { x: number; y: number; z: number; yaw: number; color: string }
export type VehicleModel = { body: BufferGeometry; trim: BufferGeometry }
export const rubber = '#21252a', alloy = '#bdc6c9', glass = '#314659', red = '#ba2424', white = '#f8f4de'

// Metres, with the vehicle facing +Z. Sweep the courtyard car's rounded
// sections from sill to roof. Ring: height, half width, tail, nose, power.
type Ring = [number, number, number, number, number]
export function shell(rows: Ring[], count: number) {
  const pos: number[] = [], faces: number[] = []
  rows.forEach(([y, w, tail, nose, power], j) => {
    const round = (v: number) => Math.sign(v) * Math.abs(v) ** power
    for (let i = 0; i < count; i++) {
      const t = (2 * Math.PI * i) / count
      const a = j * count + i, b = j * count + (i + 1) % count
      pos.push(w * round(Math.cos(t)), y, (nose + tail + (nose - tail) * round(Math.sin(t))) / 2)
      if (j) faces.push(a - count, a, b, a - count, b, b - count)
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// All painted panels share one instance colour. Fixed trim, glazing and
// lights are grouped separately so each vehicle type needs only two draws.
export class Coachwork {
  private paint: BufferGeometry[] = []
  private trim: BufferGeometry[] = []
  constructor(readonly fine: boolean) {}

  add(g: BufferGeometry, tint?: string) {
    const geo = g.index ? g.toNonIndexed() : g
    geo.deleteAttribute('uv')
    if (!tint) {
      this.paint.push(geo)
      return
    }
    const color = new Color(tint)
    const n = geo.attributes.position.count
    const rgb = new Float32Array(3 * n)
    for (let j = 0; j < n; j++) color.toArray(rgb, 3 * j)
    geo.setAttribute('color', new Float32BufferAttribute(rgb, 3))
    const surface = tint === glass ? 1 : tint === white || tint === red ? 2 : 0
    geo.setAttribute('surface', new Float32BufferAttribute(new Float32Array(n).fill(surface), 1))
    this.trim.push(geo)
  }
  panel(x: number, y: number, z: number, w: number, h: number, d: number,
    tint?: string, radius = 0.025, pitch = 0, yaw = 0) {
    const g = this.fine && radius > 0
      ? getRoundedBoxGeometry(w, h, d, radius, 1).clone()
      : new BoxGeometry(w, h, d)
    this.add(g.rotateX(pitch).rotateY(yaw).translate(x, y, z), tint)
  }
  oval(x: number, y: number, z: number, w: number, h: number, d: number, tint?: string) {
    this.add(new SphereGeometry(1, this.fine ? 14 : 8, this.fine ? 8 : 4)
      .scale(w, h, d).translate(x, y, z), tint)
  }
  tube(points: XYZ[], r: number, tint = rubber, segments = 6) {
    const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)))
    this.add(new TubeGeometry(curve, points.length === 2 ? 1 : segments, r, this.fine ? 6 : 4), tint)
  }
  // The axle runs across X. Use the same hub detail on cars and service vehicles.
  wheel(x: number, z: number, radius: number, width: number, spokes = 7) {
    const disk = (r: number, offset: number, thickness: number, tint: string) =>
      this.add(new CylinderGeometry(r, r, thickness, this.fine ? 24 : 12)
        .rotateZ(Math.PI / 2).translate(x + offset, radius, z), tint)
    disk(radius, 0, width, rubber)
    const side = Math.sign(x)
    disk(radius * 0.65, side * width * 0.5, 0.018, alloy)
    if (this.fine) this.rim(x + side * (width / 2 + 0.01), radius, z, radius * 0.63, side, spokes)
  }
  rim(x: number, y: number, z: number, r: number, side: number, spokes: number) {
    this.add(new CylinderGeometry(r * 0.91, r * 0.91, 0.014, 20)
      .rotateZ(Math.PI / 2).translate(x, y, z), '#333b43')
    this.add(new TorusGeometry(r * 0.94, r * 0.062, 5, 24)
      .rotateY(Math.PI / 2).translate(x + side * 0.007, y, z), alloy)
    for (let i = 0; i < spokes; i++) {
      const a = i * Math.PI * 2 / spokes
      this.add(new CylinderGeometry(r * 0.069, r * 0.125, r * 0.83, 5).rotateX(a)
        .translate(x + side * 0.009, y + r * 0.51 * Math.cos(a), z + r * 0.51 * Math.sin(a)), alloy)
    }
    this.add(new CylinderGeometry(r * 0.24, r * 0.24, 0.028, 12)
      .rotateZ(Math.PI / 2).translate(x + side * 0.015, y, z), '#838e96')
  }
  finish(): VehicleModel {
    return { body: mergeGeometries(this.paint), trim: mergeGeometries(this.trim) }
  }
}
