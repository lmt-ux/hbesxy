import { BufferGeometry, Float32BufferAttribute } from 'three'
import { alloy, Coachwork, glass, red, rubber, shell, white } from './vehicleGeometry'
import type { XYZ } from '../../config/planScale'

// Bowed cloth over two continuous tubular hoops, based on the hoods at
// dorms 12/13. A stitched hem follows the camber on both open sides.
function canopy(c: Coachwork, tint: string, trike = false) {
  const n = c.fine ? 12 : 6
  const row = (i: number, side: number): XYZ => {
    const t = i / n, arc = Math.sin(t * Math.PI)
    return [
      side * (trike ? 0.576 : 0.307 + arc * 0.084),
      (trike ? 1.84 : 1.58) + arc * (trike ? 0.137 : 0.268) + 0.075 * t - side * side * 0.061,
      trike ? -0.02 + 1.39 * t : -0.88 + 1.55 * t,
    ]
  }
  const points: number[] = [], faces: number[] = []
  for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) {
    const p = points.length / 3
    points.push(...row(i, j / 2 - 1))
    if (i && j) faces.push(p - 6, p - 1, p, p - 6, p, p - 5)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  c.add(g, tint)
  // Outside and lining are separate faces so the rest of the vehicle
  // can keep back-face culling, even at pavement level.
  g.setIndex(faces.reverse())
  g.computeVertexNormals()
  c.add(g, '#696d6b')
  for (const s of [-1, 1]) {
    const edge = [0, 0.25, 0.5, 0.75, 1].map(t => row(t * n, s))
    c.tube(trike
      ? [[s * 0.49, 0.68, 0.02], ...edge, [s * 0.48, 0.69, 1.06]]
      : [[s * 0.21, 0.57, -0.48], [s * 0.266, 1.18, -0.76], ...edge,
        [s * 0.275, 1.33, 0.73], [s * 0.206, 1.003, 0.422]],
    trike ? 0.023 : 0.012, '#393f45', c.fine ? 23 : 10)
  }
}

function scooter(fine: boolean, variant: 'open' | 'box' | 'rain') {
  const c = new Coachwork(fine)
  const n = fine ? 20 : 12
  // Step-through floor, sculpted battery housing, padded saddle and leg shield.
  c.panel(0, 0.255, -0.009, 0.407, 0.104, 1.04, rubber, 0.049)
  c.panel(0, 0.302, 0.113, 0.359, 0.029, 0.58, '#454950', 0.013)
  c.add(shell([
    [0.258, 0.153, -0.466, -0.021, 0.64], [0.415, 0.202, -0.62, 0.003, 0.57],
    [0.51, 0.244, -0.778, 0.014, 0.55], [0.637, 0.248, -0.761, -0.038, 0.59],
    [0.677, 0.217, -0.706, -0.082, 0.53], [0.68, 0, -0.37, -0.37, 1],
  ], n))
  c.add(shell([
    [0.648, 0.213, -0.725, -0.04, 0.63], [0.715, 0.24, -0.756, 0.007, 0.62],
    [0.768, 0.203, -0.718, -0.019, 0.68], [0.799, 0.119, -0.666, -0.33, 0.77],
    [0.803, 0, -0.5, -0.5, 1],
  ], n), '#343037')
  c.add(shell([
    [0.281, 0.165, 0.215, 0.464, 0.62], [0.467, 0.207, 0.277, 0.464, 0.75],
    [0.681, 0.211, 0.322, 0.642, 0.84], [0.844, 0.183, 0.314, 0.566, 0.74],
    [0.959, 0.098, 0.327, 0.468, 0.75], [0.965, 0, 0.384, 0.384, 1],
  ], n))
  c.oval(0, 0.493, 0.587, 0.123, 0.064, 0.245)
  c.oval(0, 1.008, 0.407, 0.235, 0.112, 0.152)
  c.oval(0, 1.014, 0.534, 0.144, 0.081, 0.041, '#aeb6bd')
  c.oval(0, 1.014, 0.55, 0.127, 0.063, 0.039, white)
  c.tube([[-0.355, 1.014, 0.311], [0, 0.998, 0.42], [0.355, 1.014, 0.311]], 0.025)
  c.panel(0, 0.582, -0.759, 0.24, 0.088, 0.061, red)
  c.panel(0, 0.414, -0.767, 0.189, 0.109, 0.019, '#d9ab43', 0.009, 0.17)
  for (const s of [-1, 1]) {
    c.tube([[s * 0.09, 0.222, 0.58], [s * 0.09, 0.721, 0.441]], 0.023, '#969ba1')
    c.tube([[s * 0.237, 1.017, 0.361], [s * 0.265, 1.228, 0.389]], 0.01)
    c.oval(s * 0.282, 1.234, 0.387, 0.071, 0.05, 0.029, rubber)
    c.oval(s * 0.282, 1.234, 0.374, 0.059, 0.039, 0.022, glass)
    c.tube([[s * 0.095, 0.216, -0.588], [s * 0.179, 0.358, -0.245]], 0.045, '#3d4248')
    if (fine) {
      for (const z of [-0.58, 0.58]) c.rim(s * 0.076, 0.224, z, 0.138, s, 5)
      c.tube([[s * 0.184, 0.614, -0.704], [s * 0.248, 0.55, -0.45],
        [s * 0.209, 0.522, -0.145]], 0.009, alloy)
      c.tube([[s * 0.108, 0.024, -0.226], [s * 0.109, 0.274, -0.17]], 0.019)
      c.oval(s * 0.157, 0.82, 0.514, 0.034, 0.063, 0.032, '#d79533')
    }
  }
  if (variant !== 'open') {
    c.tube([[0, 0.625, -0.624], [0, 0.772, -0.837]], 0.047)
    c.panel(0, 0.849, -0.777, 0.438, 0.244, 0.32, undefined, 0.092)
    c.oval(0, 0.96, -0.777, 0.23, 0.088, 0.184, '#36383e')
    c.panel(0, 0.912, -0.939, 0.254, 0.033, 0.019, red)
  }
  if (variant === 'rain') canopy(c, '#677e91')
  return c.finish()
}

function trike(fine: boolean, loaded: boolean) {
  const c = new Coachwork(fine)
  c.panel(0, 0.298, 0, 0.87, 0.13, 2.1, '#463b39')
  c.panel(0, 0.47, -0.635, 1.23, 0.107, 1.47)
  c.panel(0, 0.622, 0.304, 1.02, 0.34, 0.5, undefined, 0.082)
  c.panel(0, 0.814, 0.304, 1.031, 0.124, 0.5, '#3b3031', 0.057)
  c.panel(0, 0.686, -1.32, 1.16, 0.385, 0.08)
  c.oval(0, 0.56, 1.106, 0.149, 0.075, 0.281)
  c.panel(0, 0.834, 1.044, 1.02, 0.458, 0.208, undefined, 0.101)
  c.panel(0, 1.425, 1.241, 1.04, 0.856, 0.039, glass, 0.019, 0.305)
  c.tube([[-0.413, 1.132, 0.885], [0.413, 1.132, 0.885]], 0.028)
  for (const s of [-1, 1]) {
    c.tube([[s * 0.103, 0.26, 1.115], [s * 0.1, 1.133, 0.89]], 0.033, alloy)
    c.panel(s * 0.583, 0.687, -0.637, 0.074, 0.39, 1.47)
    c.panel(s * 0.34, 0.857, 1.14, 0.204, 0.114, 0.048, white)
    c.panel(s * 0.425, 0.531, -1.37, 0.166, 0.077, 0.035, red)
    if (fine) {
      for (let j = 0; j < 6; j++) c.panel(s * 0.627, 0.69, -1.307 + j * 0.267, 0.031, 0.369, 0.053)
      c.rim(s * 0.633, 0.266, -0.706, 0.166, s, 6)
      c.rim(s * 0.08, 0.266, 1.115, 0.166, s, 6)
      c.tube([[s * 0.441, 1.054, 1.11], [s * 0.632, 1.324, 1.09]], 0.016)
      c.oval(s * 0.641, 1.349, 1.09, 0.062, 0.09, 0.043, rubber)
    }
  }
  canopy(c, '#d7ccc5', true)
  if (loaded) c.panel(0, 0.911, -0.641, 1.05, 0.57, 1.11, '#70785d', 0.155)
  return c.finish()
}

export const scooterModels = {
  open: { near: scooter(true, 'open'), far: scooter(false, 'open') },
  box: { near: scooter(true, 'box'), far: scooter(false, 'box') },
  rain: { near: scooter(true, 'rain'), far: scooter(false, 'rain') },
  trike: { near: trike(true, false), far: trike(false, false) },
  loaded: { near: trike(true, true), far: trike(false, true) },
}
