import { useLayoutEffect, useRef } from 'react'
import {
  BufferGeometry, Color, CylinderGeometry, DataTexture, Float32BufferAttribute,
  InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, type MeshStandardMaterial,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { XYZ } from '../../../config/planScale'
import { finish } from '../../../engine/components/SurfaceFinish'

// reference image: a fine diagonal screen on the bottom part of the
// opal panels. Mipmaps keep the ribs and the screen quiet at street scale.
function opalPanel() {
  const w = 160, h = 1024
  const data = new Uint8Array(w * h * 4)
  for (let j = 0; j < h; j++) {
    const v = (j + 0.5) / h
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w
      const edge = Math.min(u, 1 - u)
      const end = Math.min(v, 1 - v)
      const rib = Math.cos(2 * Math.PI * u * 26)
      const grain = Math.sin(i * 75.31 + j * 3.12) * Math.cos(i * j * 0.53)
      // Soft occlusion at the gaskets and a folded, offset herringbone.
      const shade = (1 - 0.45 * Math.exp(-edge * 13)) * (1 - 0.5 * Math.exp(-end * 39))
      const t = v * 5.6 - 0.22 - Math.abs(u - 0.61) * 1.13 + (u > 0.61 ? 0.08 : 0)
      const print = edge > 0.145 && Math.abs(u - 0.61) > 0.018 && t > 0 && t < 1.67 && t % 0.16 < 0.047
      const value = Math.round((222 + rib * 8 + grain * 12) * shade * (print ? 0.55 : 1))
      data.set([value, value, value, 255], (j * w + i) * 4)
    }
  }
  const map = new DataTexture(data, w, h)
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

const opal = opalPanel()
const graphite = '#43484a', bronze = '#aa8857', seam = '#24292b'

// The longer stem sits astride the exhibition curb. The garden model has
// a wider shoe sunk into the grass. Keep both original lens elevations.
function lantern(tall: boolean) {
  const sill = tall ? 1.46 : 0.72
  const head = tall ? 3.7 : 3.08
  const foot = tall ? 0.285 : 0.21
  const width = tall ? 0.34 : 0.35
  const stem = tall ? 0.304 : 0.287
  const cap = tall ? 0.49 : 0.445
  const pieces: BufferGeometry[] = []
  function add(g: BufferGeometry, tint: string, x: number, y: number, z: number) {
    const color = new Color(tint)
    const rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
    pieces.push(g.translate(x, y, z))
  }
  function band(w: number, low: number, high: number, r: number, tint: string) {
    add(new RoundedBoxGeometry(w, high - low, w, high - low > 0.1 ? 2 : 1, r), tint, 0, (low + high) / 2, 0)
  }
  function taper(w0: number, w1: number, low: number, high: number, tint: string) {
    const g = new CylinderGeometry(w1 / Math.SQRT2, w0 / Math.SQRT2, high - low, 4, 1, true, Math.PI / 4)
      .toNonIndexed()
    g.computeVertexNormals()
    add(g, tint, 0, (low + high) / 2, 0)
  }

  const shoe = tall ? 0.44 : 0.54
  band(shoe - 0.024, -0.105, foot - 0.061, 0.021, '#65625c')
  band(shoe, foot - 0.067, foot - 0.016, 0.013, '#79756b')
  band(shoe - 0.048, foot - 0.016, foot + 0.012, 0.008, seam)
  taper(stem + 0.064, stem, foot + 0.01, foot + 0.066, '#555755')
  band(stem, foot + 0.06, sill - 0.08, 0.021, tall ? '#686961' : '#655f55')
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const d = (shoe + stem) / 4 - 0.003
    add(new CylinderGeometry(0.014, 0.016, 0.016, 6).toNonIndexed(), '#a49881', x * d, foot + 0.019, z * d)
    if (tall) {
      const edge = stem / 2 - 0.009
      add(new RoundedBoxGeometry(0.031, sill - foot - 0.143, 0.031, 1, 0.009),
        graphite, x * edge, (sill + foot) / 2 - 0.015, z * edge)
    }
  }

  // Recessed service panel, captive screws and drain slots on the back.
  const panelH = tall ? 0.48 : 0.25
  const panelY = foot + 0.11 + panelH / 2
  add(new RoundedBoxGeometry(0.19, panelH, 0.012, 1, 0.006), seam, 0, panelY, -stem / 2)
  add(new RoundedBoxGeometry(0.17, panelH - 0.02, 0.011, 1, 0.005), '#5b5e59', 0, panelY, -stem / 2 - 0.006)
  for (const side of [-1, 1]) {
    const screw = new CylinderGeometry(0.009, 0.009, 0.005, 8).toNonIndexed().rotateX(Math.PI / 2)
    add(screw, '#afa38e', 0, panelY + side * (panelH / 2 - 0.038), -stem / 2 - 0.013)
  }
  for (let i = -1; i <= 1; i++)
    add(new RoundedBoxGeometry(0.104, 0.009, 0.007, 1, 0.003), seam, 0, panelY + i * 0.022, -stem / 2 - 0.012)

  band(stem + 0.01, sill - 0.103, sill - 0.068, 0.008, seam)
  taper(stem, width + 0.036, sill - 0.068, sill - 0.029, graphite)
  band(width + 0.042, sill - 0.03, sill - 0.014, 0.006, bronze)
  band(width + 0.028, sill - 0.014, sill + 0.023, 0.008, seam)
  // Rounded vertical glazing beads and a fine anodised inlay on each arris.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const edge = width / 2 - 0.008
    add(new RoundedBoxGeometry(0.037, head - sill, 0.037, 1, 0.011),
      graphite, x * edge, (head + sill) / 2, z * edge)
    add(new CylinderGeometry(0.005, 0.005, head - sill - 0.032, 6).toNonIndexed(),
      bronze, x * (edge + 0.015), (head + sill) / 2, z * (edge + 0.015))
  }
  band(width + 0.026, head - 0.023, head + 0.013, 0.009, seam)
  const eave = tall ? 3.9 : 3.108
  if (tall) {
    band(0.321, head + 0.012, eave, 0.014, seam)
    for (let j = 0; j < 4; j++) {
      const y = head + 0.025 + j * 0.044
      band(0.359, y, y + 0.021, 0.008, '#555653')
    }
  }
  band(cap - 0.06, eave - 0.016, eave + 0.009, 0.008, bronze)
  band(cap, eave + 0.007, eave + 0.049, 0.012, graphite)
  const crown = tall ? 4.04 : 3.17
  taper(cap - 0.014, cap * 0.43, eave + 0.048, crown - 0.01, '#535656')
  band(cap * 0.43, crown - 0.012, crown, 0.005, '#656663')

  const frame = mergeGeometries(pieces)
  const lens = new RoundedBoxGeometry(width, head - sill, width, 3, 0.029)
    .translate(0, (sill + head) / 2, 0)
  return { frame, lens }
}

const models = { exhibit: lantern(true), garden: lantern(false) }
function metalFinish(s: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) {
  finish(s, 'metal')
  // Soft sky reflection on the painted frame in the shade of the teaching block.
  s.fragmentShader = s.fragmentShader.replace(
    '#include <lights_fragment_end>',
    `#include <lights_fragment_end>
     reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.125 + 0.065 * vArchWorldN.y);`,
  )
}

export function LanternColumns({ bases, variant, yaw = 0, night }: {
  bases: XYZ[]
  variant: keyof typeof models
  yaw?: number
  night: boolean
}) {
  const frame = useRef<InstancedMesh>(null)
  const lens = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const matrix = new Matrix4().makeRotationY(yaw)
    for (const batch of [frame.current!, lens.current!]) {
      bases.forEach(([x, y, z], i) => batch.setMatrixAt(i, matrix.setPosition(x, y, z)))
      batch.instanceMatrix.needsUpdate = true
      batch.computeBoundingSphere()
    }
  }, [bases, yaw])
  const model = models[variant]
  return (
    <>
      <instancedMesh ref={frame} args={[model.frame, undefined, bases.length]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors metalness={0.31} roughness={0.43} onBeforeCompile={metalFinish} />
      </instancedMesh>
      <instancedMesh ref={lens} args={[model.lens, undefined, bases.length]} castShadow receiveShadow>
        <meshStandardMaterial
          color={variant === 'exhibit' ? '#eee2be' : '#f5f0df'}
          map={opal} roughness={0.41} bumpMap={opal} bumpScale={0.00032}
          emissive="#ffe9b9" emissiveMap={opal} emissiveIntensity={night ? 2.4 : 0.1}
        />
      </instancedMesh>
    </>
  )
}
