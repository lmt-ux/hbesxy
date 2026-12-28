import { Parking, StreetParking } from './StreetParking'
import { Streetscape } from './Streetscape'
import { useMemo } from 'react'

export const stone = '#e3cfaf',
  steel = '#30373a',
  tile = '#b7b7b2'
export class Detail extends Parking {
  readonly poles = new Streetscape(this.pieces)
  constructor(public night = false) {
    super()
  }
  // Run in facade coordinates. Angles 0, pi/2, pi and -pi/2 face S, E, N and W.
  facade(x: number, z: number, yaw: number) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      k = this.pieces
    const box = (
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      color: string,
      parts = k.boxes,
      turn = 0,
      pitch = 0,
    ) => parts.push([x + c * u + s * v, y, z - s * u + c * v, w, h, d, color, yaw + turn, pitch])
    const pane = (u: number, y: number, v: number, w: number, h: number, n = 3, rail = false) => {
      const lit = this.night && Math.floor(u * 7 + y * 11) % 4 === 0
      box(u, y, v, w, h, 0.091, lit ? '#efd5a3' : y < 4 ? '#233037' : '#475f70', lit ? k.lit : k.glass)
      for (let i = 0; i <= n; i++) box(u - w / 2 + (i * w) / n, y, v + 0.062, 0.047, h, 0.055, steel)
      for (const r of [-0.5, 0.23, 0.5]) box(u, y + h * r, v + 0.067, w, 0.054, 0.05, steel)
      if (rail) {
        for (let j = 0; j < w / 0.18; j++)
          box(u - w / 2 + j * 0.18, y - h / 2 + 0.42, v + 0.18, 0.024, 0.84, 0.028, steel)
        box(u, y - h / 2 + 0.84, v + 0.18, w, 0.05, 0.06, steel)
      }
    }
    const ac = (u: number, y: number, v: number) => {
      box(u, y, v, 0.79, 0.58, 0.38, '#e1ded1')
      box(u, y - 0.32, v, 0.87, 0.065, 0.47, '#888579')
      this.wheels.push([
        x + c * (u - 0.09) + s * (v + 0.193),
        y,
        z - s * (u - 0.09) + c * (v + 0.193),
        0.218,
        0.025,
        0.19,
        '#505452',
        yaw + Math.PI / 2,
      ])
      for (let j = -2; j <= 2; j++)
        box(u - 0.09, y + j * 0.065, v + 0.214, 0.36 - Math.abs(j) * 0.035, 0.013, 0.015, '#b1ae9e')
    }
    const canopy = (y: number, w: number, d: number) => {
      box(0, y, d / 2, w, 0.068, d, '#769094', k.glass)
      for (const v of [0.1, d / 2, d]) box(0, y - 0.055, v, w, 0.11, 0.08, steel)
      const n = Math.ceil(w / 1.25)
      for (let i = 0; i <= n; i++) {
        const u = (i / n - 0.5) * w
        box(u, y - 0.08, d / 2, 0.074, 0.155, d + 0.24, steel)
        if (i % 2 === 0 || i === n)
          this.poles.stem(
            [x + c * u, y + 1.68, z - s * u],
            [x + c * u + s * d, y, z - s * u + c * d],
            0.027,
            0.027,
            '#dfddd4',
          )
      }
    }
    return { box, pane, ac, canopy }
  }
  grid(x: number, z: number, w: number, d: number) {
    const k = this.pieces
    k.slab([x, z, w, d], '#78805a', 0.098)
    for (let j = -w / 2; j <= w / 2; j += 0.28) k.boxes.push([x + j, 0.103, z, 0.083, 0.022, d, '#b3b1a1'])
    for (let j = -d / 2; j <= d / 2; j += 0.27) k.boxes.push([x, 0.104, z + j, w, 0.02, 0.08, '#a5a696'])
  }
  bin(x: number, y: number, z: number) {
    for (const s of [-1, 1]) {
      this.pieces.boxes.push(
        [x + s * 0.225, y + 0.42, z, 0.396, 0.8, 0.42, '#656b69'],
        [x + s * 0.225, y + 0.72, z, 0.41, 0.19, 0.44, '#222829'],
        [x + s * 0.225, y + 0.51, z, 0.13, 0.126, 0.43, s > 0 ? '#386979' : '#7b9068'],
      )
    }
    this.pieces.boxes.push([x, y + 0.92, z, 0.98, 0.097, 0.56, '#878b8b'])
  }
}
export function DetailMesh({ layout }: { layout: Detail }) {
  const geometry = useMemo(() => layout.poles.geometry(), [layout])
  return (
    <>
      <StreetParking layout={layout} />
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
    </>
  )
}
