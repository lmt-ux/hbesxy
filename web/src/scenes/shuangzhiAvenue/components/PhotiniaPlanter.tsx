import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createNoise2D } from 'simplex-noise'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { registerSolids, type Solid } from '../../../service/walkCollision'

function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

function halton(index: number, base: number) {
  let result = 0
  let f = 1 / base
  let i = index
  while (i > 0) {
    result += f * (i % base)
    i = Math.floor(i / base)
    f /= base
  }
  return result
}

function createUndergrowthTexture() {
  const n = 512
  const c = document.createElement('canvas')
  c.width = c.height = n
  const ctx = c.getContext('2d')!
  const rng = seeded(110526)
  // Lively shadowed green foliage base (avoids pitch-black core in daylight!)
  ctx.fillStyle = '#254a21'
  ctx.fillRect(0, 0, n, n)
  const greens = ['#2a5624', '#35692c', '#427935', '#4e883d', '#22471d']
  const reds = ['#9e3025', '#b83c2e', '#cc4a3a', '#8c2820']
  for (let i = 0; i < 2400; i++) {
    const x = rng() * n
    const y = rng() * n
    const r = 4 + rng() * 11
    const a = rng() * Math.PI * 2
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.fillStyle = rng() < 0.72 ? greens[Math.floor(rng() * greens.length)] : reds[Math.floor(rng() * reds.length)]
    ctx.beginPath()
    ctx.ellipse(0, 0, r, r * 0.46, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(6, 2.5)
  tex.anisotropy = 8
  return tex
}

function createPhotiniaTuftTexture() {
  const n = 512
  const c = document.createElement('canvas')
  c.width = c.height = n
  const ctx = c.getContext('2d')!
  const rng = seeded(5302811)
  ctx.clearRect(0, 0, n, n)

  const drawLeaf = (cx: number, cy: number, len: number, wid: number, angle: number, color: string, veinCol: string) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-len * 0.5, 0)
    ctx.quadraticCurveTo(0, -wid, len * 0.52, 0)
    ctx.quadraticCurveTo(0, wid, -len * 0.5, 0)
    ctx.closePath()
    ctx.fill()
    // Subtle central vein highlight for crisp glossy Photinia leaf read
    ctx.strokeStyle = veinCol
    ctx.lineWidth = Math.max(1.2, wid * 0.09)
    ctx.beginPath()
    ctx.moveTo(-len * 0.36, 0)
    ctx.lineTo(len * 0.4, 0)
    ctx.stroke()
    ctx.restore()
  }

  // Dark woody base twigs
  ctx.strokeStyle = '#3b2c20'
  ctx.lineWidth = 6
  for (let i = 0; i < 6; i++) {
    const bx = n * (0.28 + rng() * 0.44)
    ctx.beginPath()
    ctx.moveTo(bx, n * 0.98)
    ctx.lineTo(bx + (rng() - 0.5) * 140, n * (0.24 + rng() * 0.25))
    ctx.stroke()
  }

  // Bottom 65% — mature glossy sunlit-green Photinia leaves
  const greens: [string, string][] = [
    ['#295823', '#427e36'],
    ['#346b2b', '#4f8f40'],
    ['#417a34', '#5fa04c'],
    ['#2d6026', '#468439'],
  ]
  for (let i = 0; i < 38; i++) {
    const cx = n * (0.14 + rng() * 0.72)
    const cy = n * (0.36 + rng() * 0.58)
    const len = 62 + rng() * 54
    const wid = len * (0.28 + rng() * 0.08)
    const ang = -Math.PI / 2 + (rng() - 0.5) * 1.9
    const [col, vein] = greens[Math.floor(rng() * greens.length)]
    drawLeaf(cx, cy, len, wid, ang, col, vein)
  }

  // Top 35% — vibrant glossy sunlit crimson-burgundy new Photinia shoots (红叶石楠)
  const reds: [string, string][] = [
    ['#b83528', '#e0604c'],
    ['#cf4535', '#ef7860'],
    ['#9e2b22', '#c74c3e'],
    ['#c23d2e', '#e66c56'],
  ]
  for (let i = 0; i < 28; i++) {
    const cx = n * (0.16 + rng() * 0.68)
    const cy = n * (0.09 + rng() * 0.42)
    const len = 54 + rng() * 48
    const wid = len * (0.26 + rng() * 0.08)
    const ang = -Math.PI / 2 + (rng() - 0.5) * 1.75
    const [col, vein] = reds[Math.floor(rng() * reds.length)]
    drawLeaf(cx, cy, len, wid, ang, col, vein)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function buildHedgeCoreGeometry(w: number, d: number) {
  const noise = createNoise2D(seeded(326110))
  const segX = 28
  const segZ = 14
  const geo = new THREE.PlaneGeometry(w, d, segX, segZ)
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i)
    const ex = Math.min(1, (w / 2 - Math.abs(x)) / 0.85)
    const ez = Math.min(1, (d / 2 - Math.abs(z)) / 0.72)
    const edgeRound = Math.pow(Math.max(0, Math.min(ex, ez)), 0.45)
    const wave = noise(x * 0.45, z * 0.45) * 0.075 + noise(x * 1.15 + 3.2, z * 1.15 - 1.7) * 0.035
    const y = 0.44 + (0.48 + wave) * edgeRound
    p.setY(i, y)
  }
  geo.computeVertexNormals()
  return geo
}

function buildTuftGeometry() {
  // 3 intersecting slightly-curved crossed quads (0°, 60°, 120°) + 1 tilted top spray card = 16 triangles
  const parts: THREE.BufferGeometry[] = []
  const makeCard = (rotY: number, tiltX: number, liftY: number, width: number, height: number) => {
    const q = new THREE.PlaneGeometry(width, height, 1, 2)
    const pos = q.attributes.position
    for (let i = 0; i < pos.count; i++) {
      // Gentle outward arch for fuller volume from steep aerial angles
      if (pos.getY(i) > 0) pos.setZ(i, 0.08)
    }
    q.translate(0, liftY, 0)
    q.rotateX(tiltX)
    q.rotateY(rotY)
    q.computeVertexNormals()
    parts.push(q.toNonIndexed())
  }
  makeCard(0, -0.14, 0.34, 0.92, 0.72)
  makeCard(Math.PI / 3, 0.12, 0.34, 0.9, 0.7)
  makeCard((2 * Math.PI) / 3, -0.12, 0.34, 0.92, 0.72)
  makeCard(0.45, -1.05, 0.56, 0.84, 0.76)
  return mergeGeometries(parts)
}

function createCurbJointTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#8b9095'
  ctx.fillRect(0, 0, 512, 128)
  const rng = seeded(441122)
  for (let i = 0; i < 6; i++) {
    const shade = Math.round(126 + (rng() - 0.5) * 18)
    ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 6})`
    ctx.fillRect(i * (512 / 6) + 2, 0, 512 / 6 - 4, 128)
    // Subtle dark granite joint line
    ctx.fillStyle = '#5c6166'
    ctx.fillRect(i * (512 / 6), 0, 3, 128)
  }
  // Fine mineral grain speckles
  for (let i = 0; i < 1600; i++) {
    const g = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(20,25,30,0.09)'
    ctx.fillStyle = g
    ctx.fillRect(rng() * 512, rng() * 128, 2, 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3.5, 1)
  tex.anisotropy = 4
  return tex
}

export function photiniaWallSolids(centerX:number,centerZ:number,outerW:number,outerD:number):Solid[]{
  const wall=.42,base=.24
  return [
    {area:[centerX,centerZ-outerD/2+wall/2,outerW+.1,wall+.12],base,height:.595},
    {area:[centerX,centerZ+outerD/2-wall/2,outerW+.08,wall+.08],base,height:.4075},
    ...[-1,1].map((s):Solid=>({area:[centerX+s*(outerW/2-wall/2),centerZ,wall+.12,outerD+.1],base,height:.595})),
    ...[-1,1].flatMap(sx=>[-1,1].map((sz):Solid=>({area:[centerX+sx*(outerW/2-.18),centerZ+sz*(outerD/2-.18),.18,.18],base:base+.04,height:.935}))),
  ]
}

export function PhotiniaPlanter({
  centerX = 329.2,
  centerZ = -108.0,
  outerW = 16.4,
  outerD = 5.4,
  seed = 887766,
  trees = [],
}: {
  centerX?: number
  centerZ?: number
  outerW?: number
  outerD?: number
  seed?: number
  trees?: [number, number, number][]
}) {
  const innerW = outerW - 0.78
  const innerD = outerD - 0.78
  const count = Math.round(outerW * outerD * 10)

  const tuftRef = useRef<THREE.InstancedMesh>(null!)
  const assets = useMemo(() => {
    const undergrowthTex = createUndergrowthTexture()
    const tuftTex = createPhotiniaTuftTexture()
    const curbTex = createCurbJointTexture()
    const coreGeo = buildHedgeCoreGeometry(innerW + 0.16, innerD + 0.16)
    const tuftGeo = buildTuftGeometry()
    const noise = createNoise2D(seeded(seed))
    return { undergrowthTex, tuftTex, curbTex, coreGeo, tuftGeo, noise }
  }, [innerW, innerD, seed])

  const treePlants: Plant[] = useMemo(
    () =>
      trees.map(([tx, tz, h], i) => [tx, 0.56, tz, h, h * 0.78, seed * 0.001 + i * 2.1]),
    [trees, seed],
  )

  useEffect(() => {
    return () => {
      assets.undergrowthTex.dispose()
      assets.tuftTex.dispose()
      assets.curbTex.dispose()
      assets.coreGeo.dispose()
      assets.tuftGeo.dispose()
    }
  }, [assets])

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    const rng = seeded(seed)
    const tints = ['#ffffff', '#f5e8e4', '#e8efe4', '#fbece8', '#edf2ea', '#f0dcd6']
    for (let i = 0; i < count; i++) {
      // Halton low-discrepancy jittered scattering — cleanly inset inside the granite curb walls!
      const u = halton(i + 17, 2)
      const v = halton(i + 17, 3)
      const lx = (u - 0.5) * (innerW - 0.58) + (rng() - 0.5) * 0.16
      const lz = (v - 0.5) * (innerD - 0.58) + (rng() - 0.5) * 0.16
      const ex = Math.min(1, (innerW / 2 - Math.abs(lx)) / 0.85)
      const ez = Math.min(1, (innerD / 2 - Math.abs(lz)) / 0.72)
      const edgeRound = Math.pow(Math.max(0.08, Math.min(ex, ez)), 0.45)
      const wave = assets.noise(lx * 0.45, lz * 0.45) * 0.075
      const y = 0.26 + (0.42 + wave) * edgeRound
      const s = 0.5 + rng() * 0.34
      dummy.position.set(lx, y, lz)
      dummy.rotation.set((rng() - 0.5) * 0.34, rng() * Math.PI * 2, (rng() - 0.5) * 0.34)
      dummy.scale.set(s * (0.94 + rng() * 0.16), s * (0.76 + 0.32 * edgeRound), s * (0.94 + rng() * 0.16))
      dummy.updateMatrix()
      tuftRef.current.setMatrixAt(i, dummy.matrix)
      tuftRef.current.setColorAt(i, color.set(tints[Math.floor(rng() * tints.length)]))
    }
    tuftRef.current.instanceMatrix.needsUpdate = true
    if (tuftRef.current.instanceColor) tuftRef.current.instanceColor.needsUpdate = true
    tuftRef.current.matrixAutoUpdate = false
    tuftRef.current.updateMatrix()
    tuftRef.current.computeBoundingSphere()
  }, [assets, count, innerW, innerD, seed])

  useLayoutEffect(()=>registerSolids(photiniaWallSolids(centerX,centerZ,outerW,outerD)),[centerX,centerZ,outerW,outerD])
  const wallThick = 0.42
  return (
    <group>
      <group position={[centerX, 0.24, centerZ]}>
      {/* North, West, East raised medium-dark grey granite seating bench walls (0.54 m tall) */}
      <mesh position={[0, 0.27, -outerD / 2 + wallThick / 2]} castShadow receiveShadow>
        <boxGeometry args={[outerW, 0.54, wallThick]} />
        <meshStandardMaterial map={assets.curbTex} color="#a0a5aa" roughness={0.76} />
      </mesh>
      <mesh position={[0, 0.56, -outerD / 2 + wallThick / 2]} castShadow receiveShadow>
        <boxGeometry args={[outerW + 0.1, 0.07, wallThick + 0.12]} />
        <meshStandardMaterial color="#b4b9be" roughness={0.68} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (outerW / 2 - wallThick / 2), 0, 0]}>
          <mesh position={[0, 0.27, 0]} castShadow receiveShadow>
            <boxGeometry args={[wallThick, 0.54, outerD]} />
            <meshStandardMaterial map={assets.curbTex} color="#a0a5aa" roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
            <boxGeometry args={[wallThick + 0.12, 0.07, outerD + 0.1]} />
            <meshStandardMaterial color="#b4b9be" roughness={0.68} />
          </mesh>
        </group>
      ))}
      {/* Lower South curb (0.36 m) behind the 4-bin sorting station so foliage spills right to the edge */}
      <mesh position={[0, 0.18, outerD / 2 - wallThick / 2]} castShadow receiveShadow>
        <boxGeometry args={[outerW, 0.36, wallThick]} />
        <meshStandardMaterial map={assets.curbTex} color="#979ca1" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.38, outerD / 2 - wallThick / 2]} receiveShadow>
        <boxGeometry args={[outerW + 0.08, 0.055, wallThick + 0.08]} />
        <meshStandardMaterial color="#aeb3b8" roughness={0.7} />
      </mesh>

      {/* Brushed-stainless cylindrical bollards at the planter corners */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <group
            key={`${sx}_${sz}`}
            position={[sx * (outerW / 2 - 0.18), 0, sz * (outerD / 2 - 0.18)]}
          >
            <mesh position={[0, 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.085, 0.09, 0.92, 16]} />
              <meshStandardMaterial color="#cfd5da" metalness={0.68} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.96, 0]}>
              <cylinderGeometry args={[0.085, 0.085, 0.03, 16]} />
              <meshStandardMaterial color="#e6eaee" metalness={0.75} roughness={0.26} />
            </mesh>
          </group>
        )),
      )}

      {/* Layer 1: Continuous sculpted shadowed leaf-mass core (zero bare dirt gaps!) */}
      <mesh geometry={assets.coreGeo} receiveShadow castShadow>
        <meshStandardMaterial map={assets.undergrowthTex} roughness={0.88} metalness={0.0} />
      </mesh>

      {/* Layer 2: Instanced alpha-tested crossed Photinia (红叶石楠) leaf-spray tufts */}
      <instancedMesh
        ref={tuftRef}
        args={[assets.tuftGeo, undefined, count]}
        castShadow
        receiveShadow
        frustumCulled
      >
        <meshStandardMaterial
          map={assets.tuftTex}
          alphaTest={0.42}
          side={THREE.DoubleSide}
          roughness={0.56}
          metalness={0.0}
        />
      </instancedMesh>
      {/* Whitewashed lower trunks matching daytime VR & night photos */}
      {trees.map(([tx, tz], ti) => (
        <mesh key={ti} position={[tx - centerX, 1.15, tz - centerZ]} castShadow>
          <cylinderGeometry args={[0.14, 0.17, 1.35, 10]} />
          <meshStandardMaterial color="#e8e6dc" roughness={0.84} />
        </mesh>
      ))}
      </group>
      {treePlants.length > 0 && <TreeStand plants={treePlants} range={220} species="Ash Small" />}
    </group>
  )
}
