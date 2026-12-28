import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { CANTEEN_LEVELS, CANTEEN_PALETTE } from '../../../config/canteenOuter'

function createHedgeTexture() {
  const n = 256
  const c = document.createElement('canvas')
  c.width = c.height = n
  const ctx = c.getContext('2d')!
  let s = 215605
  const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  ctx.fillStyle = '#20491c'
  ctx.fillRect(0, 0, n, n)
  const greens = ['#2b5e24', '#366f2c', '#1a3f17', '#427c36', '#255520']
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = greens[Math.floor(rng() * greens.length)]
    ctx.beginPath()
    ctx.ellipse(rng() * n, rng() * n, 2.2 + rng() * 5.6, 1.3 + rng() * 2.6, rng() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(10, 2)
  tex.anisotropy = 4
  return tex
}

/**
 * Raised light-grey granite stone planter bed along the south edge of the Canteen Plaza
 * (matching reference image: smooth light-grey stone retaining bench wall ~0.52 m tall,
 * trimmed dark-green evergreen hedge & organic white-trunk round-canopy trees via TreeStand).
 */
export function PlazaHedgeBed({
  x,
  z,
  w,
  d,
  trees,
}: {
  x: number
  z: number
  w: number
  d: number
  trees: [number, number][]
}) {
  const hedgeTex = useMemo(createHedgeTexture, [])
  useEffect(() => () => hedgeTex.dispose(), [hedgeTex])

  const treePlants: Plant[] = useMemo(
    () =>
      trees.map(([tx, tz], i) => [
        tx,
        CANTEEN_LEVELS.plazaY + 0.42,
        tz,
        5.6 + (i % 2) * 0.9,
        4.6 + (i % 2) * 0.6,
        i * 1.9 + 0.5,
      ]),
    [trees],
  )

  const wall = 0.28
  const wallH = 0.52
  return (
    <group>
      <group position={[x, CANTEEN_LEVELS.plazaY, z]}>
        {/* Crisp light-grey granite retaining bench walls + chamfered top coping */}
        {(
          [
            [0, -d / 2 + wall / 2, w, wall],
            [0, d / 2 - wall / 2, w, wall],
            [-w / 2 + wall / 2, 0, wall, d],
            [w / 2 - wall / 2, 0, wall, d],
          ] as const
        ).map(([wx, wz, ww, wd]) => (
          <group key={`${wx}_${wz}`}>
            <mesh position={[wx, wallH / 2, wz]} castShadow receiveShadow>
              <boxGeometry args={[ww, wallH, wd]} />
              <meshStandardMaterial color={CANTEEN_PALETTE.curbTop} roughness={0.72} />
            </mesh>
            <mesh position={[wx, wallH + 0.03, wz]} castShadow receiveShadow>
              <boxGeometry args={[ww + 0.05, 0.06, wd + 0.05]} />
              <meshStandardMaterial color={CANTEEN_PALETTE.plazaLight} roughness={0.64} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.44, 0]} receiveShadow>
          <boxGeometry args={[w - wall * 2, 0.14, d - wall * 2]} />
          <meshStandardMaterial color="#2a241c" roughness={0.92} />
        </mesh>
        {/* Dense trimmed evergreen hedge massing */}
        <mesh position={[0, 0.84, 0]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.34, 0.72, d - 0.34]} />
          <meshStandardMaterial map={hedgeTex} color="#3a6b31" roughness={0.86} />
        </mesh>
        <mesh position={[0, 1.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.48, 0.14, d - 0.48]} />
          <meshStandardMaterial map={hedgeTex} color="#467a3b" roughness={0.84} />
        </mesh>
        {/* Whitewashed lower trunks matching reference image */}
        {trees.map(([tx, tz]) => (
          <mesh key={`${tx}_${tz}`} position={[tx - x, 1.28, tz - z]} castShadow>
            <cylinderGeometry args={[0.12, 0.14, 1.32, 10]} />
            <meshStandardMaterial color="#e6e5dc" roughness={0.85} />
          </mesh>
        ))}
      </group>
      <TreeStand plants={treePlants} range={200} species="Ash Small" />
    </group>
  )
}
