import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import { PerspectiveCamera } from 'three'
import { shore } from '../config/axisLevels'
import { LIGHT_VIEWS } from './camera/cameraViews'
import { world, type XYZ } from '../config/planScale'

const poses: Record<string, [XYZ, XYZ, number]> = {
  grove: [[...LIGHT_VIEWS.grove[0]], [...LIGHT_VIEWS.grove[1]], 46],
  amber: [[...LIGHT_VIEWS.amber[0]], [...LIGHT_VIEWS.amber[1]], 46],
  sign: [[-31, 0.25, 4], [-15, 0.1, 0], 49],
  sundial: [[112, 1.8, 4], [142, 5, 0], 56],
  entrance: [[-33, 0.1, 14], [0, 2, 2], 56],
  trees: [[25, 0, 23.4], [54, 1, 19], 56],
  crossing: [[281, 22, -59], [296, -4, -49], 46],
  shore: [[296.65, shore.water + 1.82, -32], [317, shore.water + 1.94, -17], 55],
  path: [[286, 8, 51], [300, -4, 43], 47],
  lake: [[...LIGHT_VIEWS.lake[0]], [...LIGHT_VIEWS.lake[1]], 57],
  island: [[298.5, 11, -23.5], [306.8, 4.2, -29], 42],
  lakeAir: [[260, 79, 3], [311, -4, -19], 54],
  deck: [[319, shore.water + 1.84, -59], [308, shore.water + 2.12, -25], 57],
  gate: [[24, 0.02, 9], [105, 0.3, 0], 53],
  lawn: [[11, 13, 0], [92, 1, 0], 46],
  garden: [[263, 32, -63], [295, -3, -48], 50],
  south: [[281, 24, 36], [312, -4, 29], 54],
  plaza: [[328, 36, 56], [356, 0, 30], 56],
  avenue: [[46, 1, -97], [138, 2, -101], 56],
  campus: [[144, 181, 197], [270, 0, -14], 48],
  east: [[345, 95, -90], [417, 0, 10], 54],
  dorm: [[185, 48, -72], [168, 0, -144], 53],
  sc1: [[360, 1.75, -100], [368.5, 2.4, -138], 58],
  sc2: [[360, 1.75, -160], [369, 2.2, -118], 58],
  sc3: [[351, 1.7, -96], [378, 2.2, -107.5], 56],
  sc4: [[351.5, 1.8, -128], [371, 2.3, -128], 55],
  sc5: [[337, 26, -162], [374, 2, -126], 50],
  nwAir: [[438, 16, -94], [463, 2, -76], 40],
  bankW: [[444, 2.2, -70], [470, 4, -70], 60],
  bankS: [[444, 2.2, -52], [468, 3.4, -36], 60],
  tablesN: [[495, 5.3, -66], [495, 4.2, -80], 60],
  tablesW: [[470, 5.3, -74], [520, 4.2, -78], 60],
  westFence: [[466, 5.3, -70], [430, 3, -70], 60],
  northAir: [[455, 45, -55], [500, 0, -105], 50],
  northBankE: [[500, 2.2, -84], [530, 4, -80], 60],
  northBankW: [[500, 2.2, -84], [465, 4, -80], 60],
}
export const reviewView =
  typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('summerView')
export function LandscapeReview() {
  const { camera, gl } = useThree()
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return
    function move() {
      const [eye, to, fov] = poses[location.hash.slice(1)] ?? poses[reviewView ?? ''] ?? poses.lake
      camera.position.set(...world(eye))
      camera.lookAt(...world(to))
      ;(camera as PerspectiveCamera).fov = fov
      camera.updateProjectionMatrix()
      gl.domElement.dataset.view = location.hash.slice(1) || reviewView || 'lake'
    }
    gl.info.autoReset = false
    move()
    window.addEventListener('hashchange', move)
    return () => {
      gl.info.autoReset = true
      window.removeEventListener('hashchange', move)
    }
  }, [camera, gl])
  useFrame(() => {
    gl.domElement.dataset.frame = String(gl.info.render.frame)
    gl.domElement.dataset.draw = String(gl.info.render.calls)
    gl.domElement.dataset.triangles = String(gl.info.render.triangles)
    gl.info.reset()
  })
  return null
}
