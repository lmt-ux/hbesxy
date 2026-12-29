import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import type { XYZ } from '../../config/planScale'
import type { Kit } from './SiteKit'

// Batch tapered trunks, forks, ties and lamp housings into one coloured mesh.
export class Streetscape {
  private vertices: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  constructor(private k: Kit) {}
  stem(a: XYZ, b: XYZ, r: number, end: number, tint: string, n = 6) {
    const run = Math.hypot(b[0] - a[0], b[2] - a[2])
    const rise=Math.abs(b[1]-a[1]), radius=Math.max(r,end)
    if ((run>=.38&&rise<=run&&radius<=.12)||
        (rise>=.42&&rise>run&&radius>=.035&&radius<=.30))
      this.k.rails.push([a, b, Math.max(r, end)])
    const axis = new Vector3().subVectors(new Vector3(...b), new Vector3(...a)).normalize()
    const u = axis
      .clone()
      .cross(Math.abs(axis.y) > 0.96 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0))
      .normalize()
    const v = axis.clone().cross(u),
      c = new Color(tint),
      start = this.vertices.length / 3
    for (let j = 0; j < n; j++) {
      const t = (j * 2 * Math.PI) / n,
        off = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t))
      this.vertices.push(
        ...new Vector3(...a).addScaledVector(off, r).toArray(),
        ...new Vector3(...b).addScaledVector(off, end).toArray(),
      )
      this.colors.push(c.r, c.g, c.b, c.r, c.g, c.b)
      const f = start + j * 2,
        h = start + ((j + 1) % n) * 2
      this.indices.push(f, h, f + 1, h, h + 1, f + 1)
      if (j > 0 && j < n - 1) this.indices.push(start, h, f, start + 1, f + 1, h + 1)
    }
  }
  tree(x: number, y: number, z: number, height: number, support = false, band = '', _autumn = false) {
    this.k.trees.push([x, y, z, height, height * (0.59 + 0.055 * Math.sin(x * 17)), x + z * 2.3])
    if (band) this.stem([x, y + 0.04, z], [x, y + 1.12, z], 0.161, 0.142, '#dfdfd5', 12)
    if (support)
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + x
        this.stem(
          [x + 0.83 * Math.cos(a), y - 0.24, z + 0.83 * Math.sin(a)],
          [x, y + 1.03, z],
          0.033,
          0.034,
          '#176061',
        )
      }
  }
  lamp(x: number, y: number, z: number, h = 3.35, wall = false) {
    const black = '#25292a',
      top = y + h
    this.stem([x, y - 0.08, z], [x, top - 0.52, z], 0.063, 0.038, black, 9)
    this.stem([x, y, z], [x, y + 0.17, z], 0.122, 0.083, black)
    this.stem([x, top - 0.55, z], [x, top - 0.34, z], 0.05, 0.133, black)
    this.stem([x, top - 0.34, z], [x, top - 0.045, z], 0.12, 0.225, '#e2d9ae')
    this.stem([x, top - 0.05, z], [x, top + (wall ? 0.09 : 0.012), z], 0.256, 0.07, black, 10)
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3,
        dx = Math.cos(a),
        dz = Math.sin(a)
      this.stem(
        [x + 0.12 * dx, top - 0.34, z + 0.12 * dz],
        [x + 0.23 * dx, top - 0.04, z + 0.23 * dz],
        0.016,
        0.015,
        black,
        4,
      )
    }
  }
  hydrant(x: number, y: number, z: number) {
    const red = '#a32422'
    this.stem([x, y, z], [x, y + 0.87, z], 0.098, 0.089, red, 10)
    for (const h of [0.08, 0.39, 0.82]) this.k.disk(x, z, 0.133, y + h, red)
    this.stem([x, y + 0.7, z - 0.135], [x, y + 0.7, z + 0.135], 0.07, 0.07, red)
    this.stem([x, y + 0.83, z], [x, y + 0.95, z], 0.126, 0.036, red)
  }
  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}
