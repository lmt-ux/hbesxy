import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { Detail, DetailMesh } from '../../../engine/components/CampusDetail'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { PathLighting } from '../../../engine/components/PathLighting'
import { Streetscape } from '../../../engine/components/Streetscape'
import { TreeStand, type Plant } from '../../../engine/components/TreeStand'
import { bridgeHeight, dormFrontBase, shore, shoreGrade } from '../../../config/axisLevels'
import type { XYZ } from '../../../config/planScale'

function createBambooLeafTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, 256, 256)
  // Paint delicate clusters of slender, pointed lanceolate bamboo leaves (细长竹叶)
  const leaves: [number, number, number, number, number, string][] = [
    [128, 130, 88, 12, -1.15, '#477630'],
    [128, 135, 92, 13, -0.78, '#5a8a3b'],
    [128, 126, 98, 12, -0.36, '#3d6929'],
    [128, 132, 96, 13, 0.12, '#659442'],
    [128, 138, 90, 12, 0.56, '#4c7a33'],
    [128, 142, 84, 11, 0.98, '#568538'],
    [128, 152, 74, 10, 1.38, '#3f6c2b'],
    [128, 148, 78, 10, -1.48, '#4f7f34'],
    [128, 118, 82, 11, -0.12, '#6f9d48'],
    [128, 122, 80, 11, 0.34, '#44722e'],
    [128, 156, 72, 10, -0.58, '#5e8d3d'],
    [128, 160, 70, 10, 0.78, '#4a7732'],
  ]
  for (const [cx, cy, len, wid, ang, col] of leaves) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(ang)
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(len * 0.42, -wid, len, 0)
    ctx.quadraticCurveTo(len * 0.42, wid, 0, 0)
    ctx.closePath()
    ctx.fill()
    // Fine midrib highlight
    ctx.strokeStyle = 'rgba(210, 236, 158, 0.35)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(4, 0)
    ctx.lineTo(len * 0.88, 0)
    ctx.stroke()
    ctx.restore()
  }
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/**
 * Photorealistic lakeside bamboo groves ("临水小竹林", matching the user's night photo):
 * - Tall slender segmented green bamboo culms (4.2–5.8 m) with crisp bamboo node rings (竹节)
 * - Clean, open airy lower stalks (0–2.2 m) so Ruqin Lake & reflections shine through
 * - Delicate lanceolate bamboo leaf sprays (细长竹叶) cloaking the upper half (2.2–5.8 m)
 * - Warm coral-red/amber uplight tint on the lower stalks & leaves at night
 */
function BambooGroves({ night }: { night: boolean }) {
  const culmRef = useRef<InstancedMesh>(null!)
  const nodeRef = useRef<InstancedMesh>(null!)
  const leafRef = useRef<InstancedMesh>(null!)

  const leafTex = useMemo(() => createBambooLeafTexture(), [])
  const culmGeo = useMemo(() => new CylinderGeometry(0.022, 0.032, 1, 7), [])
  const nodeGeo = useMemo(() => new CylinderGeometry(0.034, 0.034, 0.028, 7), [])
  const leafGeo = useMemo(() => new PlaneGeometry(1.15, 1.15), [])

  const { culms, nodes, leaves } = useMemo(() => {
    const groves: { x: number; z: number; rx: number; rz: number; count: number; baseH: number }[] = [
      { x: 298.8, z: -45.5, rx: 0.72, rz: 1.45, count: 38, baseH: 4.5 }, // West bank north grove facing timber pavilion (Night Photo 3)
      { x: 299.1, z: -21.8, rx: 0.65, rz: 1.25, count: 32, baseH: 4.2 }, // West bank overlooking central island
      { x: 323.2, z: 15.8, rx: 0.68, rz: 1.15, count: 28, baseH: 3.9 }, // South-east bank lawn (reference image)
    ]
    const cList: Matrix4[] = []
    const nList: Matrix4[] = []
    const lList: Matrix4[] = []
    const dummy = new Object3D()

    for (const [gi, g] of groves.entries()) {
      const gy = shoreGrade(g.x, g.z) - 0.06
      for (let i = 0; i < g.count; i++) {
        const a = i * 2.399963 + gi * 1.3
        const rad = Math.sqrt((i + 0.5) / g.count)
        const bx = g.x + Math.cos(a) * g.rx * rad
        const bz = g.z + Math.sin(a) * g.rz * rad
        const h = g.baseH + 1.35 * Math.abs(Math.sin(i * 1.73 + gi))
        const tilt = 0.04 + 0.11 * rad
        const dirX = Math.cos(a)
        const dirZ = Math.sin(a)

        // Single clean slender culm gently leaning outward
        dummy.position.set(bx + dirX * Math.sin(tilt) * (h * 0.5), gy + Math.cos(tilt) * (h * 0.5), bz + dirZ * Math.sin(tilt) * (h * 0.5))
        dummy.rotation.set(dirZ * tilt, 0, -dirX * tilt)
        dummy.scale.set(1, h, 1)
        dummy.updateMatrix()
        cList.push(dummy.matrix.clone())

        // Crisp bamboo node rings (竹节) every ~0.58 m along the visible lower & mid stalk
        for (let ny = 0.42; ny < h * 0.78; ny += 0.58) {
          dummy.position.set(bx + dirX * Math.sin(tilt) * ny, gy + Math.cos(tilt) * ny, bz + dirZ * Math.sin(tilt) * ny)
          dummy.rotation.set(dirZ * tilt, 0, -dirX * tilt)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          nList.push(dummy.matrix.clone())
        }

        // Delicate lanceolate bamboo leaf sprays ONLY on upper half (y = 52%..100% of height)
        for (let lv = 0; lv < 3; lv++) {
          const frac = 0.54 + lv * 0.21
          const ly = frac * h
          const lx = bx + dirX * Math.sin(tilt) * ly
          const lz = bz + dirZ * Math.sin(tilt) * ly
          for (const cross of [0, Math.PI / 2]) {
            dummy.position.set(lx, gy + ly, lz)
            dummy.rotation.set((lv - 1) * 0.24, a + cross + lv * 0.7, (lv % 2 ? 1 : -1) * 0.18)
            const sc = 0.85 + 0.35 * (1 - lv * 0.2)
            dummy.scale.set(sc, sc, 1)
            dummy.updateMatrix()
            lList.push(dummy.matrix.clone())
          }
        }
      }
    }
    return { culms: cList, nodes: nList, leaves: lList }
  }, [])

  useEffect(() => {
    if (culmRef.current) {
      culms.forEach((m, i) => culmRef.current.setMatrixAt(i, m))
      culmRef.current.instanceMatrix.needsUpdate = true
    }
    if (nodeRef.current) {
      nodes.forEach((m, i) => nodeRef.current.setMatrixAt(i, m))
      nodeRef.current.instanceMatrix.needsUpdate = true
    }
    if (leafRef.current) {
      leaves.forEach((m, i) => leafRef.current.setMatrixAt(i, m))
      leafRef.current.instanceMatrix.needsUpdate = true
    }
  }, [culms, nodes, leaves])

  useEffect(() => {
    return () => {
      leafTex.dispose()
      culmGeo.dispose()
      nodeGeo.dispose()
      leafGeo.dispose()
    }
  }, [leafTex, culmGeo, nodeGeo, leafGeo])

  return (
    <group>
      <instancedMesh ref={culmRef} args={[culmGeo, undefined, culms.length]} castShadow receiveShadow>
        <meshStandardMaterial
          color={night ? '#9a7a4e' : '#6c9145'}
          emissive={night ? '#6e2816' : '#000000'}
          emissiveIntensity={night ? 0.52 : 0}
          roughness={0.55}
        />
      </instancedMesh>
      <instancedMesh ref={nodeRef} args={[nodeGeo, undefined, nodes.length]}>
        <meshStandardMaterial color={night ? '#6e4e2e' : '#4a682d'} roughness={0.65} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[leafGeo, undefined, leaves.length]} castShadow>
        <meshStandardMaterial
          map={leafTex}
          alphaTest={0.35}
          side={DoubleSide}
          color={night ? '#c28d62' : '#eef5e4'}
          emissive={night ? '#592314' : '#000000'}
          emissiveIntensity={night ? 0.32 : 0}
          roughness={0.78}
        />
      </instancedMesh>
    </group>
  )
}

function createContEdSignTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 192
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#c8a684'
  ctx.fillRect(0, 0, 1024, 192)
  ctx.fillStyle = '#1b1a18'
  ctx.font = 'bold 104px "KaiTi", "STKaiti", serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('继   续   教   育   学   院', 512, 102)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function createHuatuSignTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, 1024, 256)

  // Glowing orange-red square emblem "华" + "SINCE 2001" on left (Photo 6)
  ctx.fillStyle = '#e8481d'
  ctx.fillRect(36, 44, 112, 112)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 76px "SimHei", "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('华', 92, 104)
  ctx.fillStyle = '#ff6536'
  ctx.font = 'bold 24px Arial, sans-serif'
  ctx.fillText('SINCE 2001', 92, 184)

  // Glowing crisp white channel letters "华 图 教 育" + "HUATU.COM"
  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = 'rgba(37,39,44,0.85)'
  ctx.shadowOffsetY = 4
  ctx.shadowBlur = 7
  ctx.font = 'bold 104px "SimHei", "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('华  图  教  育', 200, 106)
  ctx.font = 'bold 42px Arial, sans-serif'
  ctx.fillText('H  U  A  T  U  ·  C  O  M', 298, 178)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/**
 * Subtle animated red silk wishing ribbons swaying gently inside the east-bank
 * wishing tree canopy (Photo 5). Uses a single shared geometry & material to
 * avoid draw-call bloat and eliminate artificial floating green frond strips.
 */
function BreathingFoliage({ night }: { night: boolean }) {
  const groupRef = useRef<Group>(null!)

  const ribbons = useMemo(() => {
    const r: { pos: XYZ; len: number; phase: number }[] = []
    const [rx, rz] = [328.8, -62.5]
    const ry = shoreGrade(rx, rz)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.3
      const rad = 0.85 + 0.95 * (((i * 3) % 4) / 3)
      const len = 0.48 + 0.28 * Math.abs(Math.sin(i * 2.1))
      r.push({
        pos: [rx + Math.cos(a) * rad, ry + 2.55 + 0.35 * Math.cos(i * 1.7), rz + Math.sin(a) * rad],
        len,
        phase: i * 0.85,
      })
    }
    return r
  }, [])

  const sharedGeo = useMemo(() => new PlaneGeometry(0.044, 1), [])
  const sharedMat = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#d43528',
        emissive: night ? '#5a120a' : '#000000',
        side: DoubleSide,
        roughness: 0.5,
      }),
    [night],
  )

  useEffect(() => {
    return () => {
      sharedGeo.dispose()
    }
  }, [sharedGeo])

  useEffect(() => {
    return () => {
      sharedMat.dispose()
    }
  }, [sharedMat])

  useFrame(({ camera, clock }) => {
    if (!groupRef.current) return
    // Skip per-ribbon wind sway when camera is far from Zhiyin Bridge
    const dx = camera.position.x - 372
    const dz = camera.position.z
    if (dx * dx + dz * dz > 115 * 115) return
    const t = clock.elapsedTime
    const children = groupRef.current.children
    for (let i = 0; i < children.length; i++) {
      const child = children[i]
      const phase = child.userData.phase ?? 0
      child.rotation.z = Math.sin(t * 0.95 + phase) * 0.085
      child.rotation.x = Math.cos(t * 0.72 + phase * 1.3) * 0.055
    }
  })

  return (
    <group ref={groupRef}>
      {ribbons.map((rb, idx) => (
        <mesh
          key={`r${idx}`}
          position={rb.pos}
          scale={[1, rb.len, 1]}
          geometry={sharedGeo}
          material={sharedMat}
          userData={{ phase: rb.phase }}
        />
      ))}
    </group>
  )
}

/**
 * Refined architectural craft for Ruqin Lake & Zhiyin Bridge (湖到桥修正).
 * Replaces boxy placeholders with beveled stone plinths, fluted twin-pier walnut
 * timber pavilions, weeping willows, red-ribbon wishing tree, Huatu storefront,
 * warm golden tree uplighting, and poetic lakeside atmosphere.
 */
function buildCraftLayout() {
  const k = new Kit()
  const glow = new Kit()
  const detail = new Streetscape(k)
  const heads: XYZ[] = []

  // 1. Refined Dark-Walnut Twin-Pier Timber Pavilion near Block 12 (Photos 2 & 3: x=336.4, z=-90.25)
  {
    const cx = 336.4,
      cz = -90.25,
      baseY = 0.14
    const walnut = '#472c21'
    const walnutDark = '#331e16'
    const stoneShaft = '#bfb6a2'
    const stoneCap = '#d2cab6'
    const stoneBase = '#9e9788'

    k.pave([cx, cz, 7.6, 6.6], '#7a7c7a', baseY, 0.18)
    k.slab([cx, cz, 7.9, 6.9], '#626464', baseY - 0.03, 0.14)

    const sx = 2.65,
      sz = 2.15
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        const px = cx + dx * sx
        const pz = cz + dz * sz
        const plinthY = baseY
        k.boxes.push([px, plinthY + 0.11, pz, 1.38, 0.22, 1.08, stoneBase])
        k.boxes.push([px, plinthY + 0.56, pz, 1.24, 0.68, 0.94, stoneShaft])
        k.boxes.push([px, plinthY + 0.94, pz, 1.36, 0.12, 1.06, stoneCap])
        for (const sub of [-0.34, 0.34]) {
          k.boxes.push([px + sub, plinthY + 1.06, pz, 0.44, 0.14, 0.52, walnutDark])
          k.boxes.push([px + sub, plinthY + 2.38, pz, 0.36, 2.52, 0.44, walnut])
          for (const fl of [-0.11, 0, 0.11]) {
            k.boxes.push([px + sub + fl, plinthY + 2.38, pz + dz * 0.23, 0.04, 2.5, 0.03, walnutDark])
          }
        }
      }
    }

    const friezeY = baseY + 3.24
    for (const dz of [-1, 1]) {
      const fz = cz + dz * sz
      k.boxes.push([cx, friezeY - 0.26, fz, sx * 2 - 1.1, 0.09, 0.26, walnutDark])
      k.boxes.push([cx, friezeY + 0.26, fz, sx * 2 - 1.1, 0.09, 0.26, walnutDark])
      for (let u = -sx + 0.72; u <= sx - 0.72; u += 0.16) {
        k.boxes.push([cx + u, friezeY, fz, 0.045, 0.46, 0.14, walnut])
      }
    }
    for (const dx of [-1, 1]) {
      const fx = cx + dx * sx
      k.boxes.push([fx, friezeY - 0.26, cz, 0.26, 0.09, sz * 2 - 0.9, walnutDark])
      k.boxes.push([fx, friezeY + 0.26, cz, 0.26, 0.09, sz * 2 - 0.9, walnutDark])
      for (let v = -sz + 0.62; v <= sz - 0.62; v += 0.16) {
        k.boxes.push([fx, friezeY, cz + v, 0.14, 0.46, 0.045, walnut])
      }
    }

    for (let cIdx = 0; cIdx < 4; cIdx++) {
      const w = 6.95 + cIdx * 0.18
      const d = 5.95 + cIdx * 0.18
      k.slab([cx, cz, w, d], cIdx % 2 ? walnut : walnutDark, baseY + 3.68 + cIdx * 0.11, 0.115)
    }

    const roofY = baseY + 4.14
    k.slab([cx, cz, 8.95, 7.85], walnutDark, roofY + 0.14, 0.18)
    k.slab([cx, cz, 8.2, 7.1], '#2b2421', roofY + 0.28, 0.16)
    k.slab([cx, cz, 7.1, 6.0], '#25201e', roofY + 0.4, 0.14)
    for (let rx = -3.4; rx <= 3.4; rx += 0.68) {
      k.boxes.push([cx + rx, roofY - 0.04, cz, 0.07, 0.1, 6.8, walnut])
    }
    for (let rz = -2.8; rz <= 2.8; rz += 0.7) {
      k.boxes.push([cx, roofY - 0.04, cz + rz, 7.8, 0.1, 0.07, walnut])
    }
    glow.lit.push([cx, roofY - 0.1, cz - 1.65, 3.6, 0.04, 0.14, '#eaf3ff'])
    glow.lit.push([cx, roofY - 0.1, cz + 1.65, 3.6, 0.04, 0.14, '#fff2d2'])
    heads.push([cx, roofY - 0.35, cz])

    for (const dx of [-1, 1]) {
      const bx = cx + dx * 2.25
      k.boxes.push([bx, baseY + 0.44, cz, 0.46, 0.06, 1.78, '#2b221e'])
      k.boxes.push([bx + dx * 0.2, baseY + 0.74, cz, 0.06, 0.56, 1.78, '#2b221e'])
      for (const lz of [-0.72, 0.72]) {
        k.boxes.push([bx, baseY + 0.22, cz + lz, 0.46, 0.44, 0.06, '#232629'])
      }
      const tx = bx - dx * 0.72
      k.boxes.push([tx, baseY + 0.74, cz, 0.52, 0.04, 1.25, '#dcdad0'])
      for (const lz of [-0.54, 0.54]) {
        k.boxes.push([tx, baseY + 0.37, cz + lz, 0.04, 0.74, 0.04, '#c4c9cc'])
        k.boxes.push([tx, baseY + 0.04, cz + lz, 0.46, 0.04, 0.04, '#c4c9cc'])
      }
    }
    k.boxes.push([cx - sx - 0.85, baseY + 0.54, cz + sz - 0.15, 0.54, 1.08, 0.96, '#383d44'])
    k.boxes.push([cx - sx - 0.85, baseY + 1.12, cz + sz - 0.15, 0.58, 0.08, 1.0, '#272b30'])
  }

  // 2. Lush Lakeside Weeping Willows (rendered via organic TreeStand, zero bare stick-forks) & Golden Uplights
  const willowPlants: Plant[] = [
    [327.85, shoreGrade(327.85, -68.5), -68.5, 7.2, 5.2, 11],
    [324.4, shoreGrade(324.4, -45.5), -45.5, 6.8, 4.9, 23],
  ]
  for (const [wx, wz] of [
    [327.85, -68.5],
    [324.4, -45.5],
  ] as [number, number][]) {
    const wy = shoreGrade(wx, wz)
    k.cylinders.push([wx - 0.65, wy + 0.1, wz, 0.18, 0.18, 0.18, '#34383c'])
    glow.lit.push([wx - 0.65, wy + 0.21, wz, 0.16, 0.05, 0.16, '#ffd872'])
    heads.push([wx, wy + 2.8, wz])
  }
  // Coral-red / warm-amber ground uplights washing the lakeside bamboo groves at night (Night Photo 3)
  for (const [gx, gz, col] of [
    [298.8, -45.5, '#ff653c'],
    [299.1, -21.8, '#ff8b4a'],
    [323.2, 15.8, '#ffd97a'],
  ] as [number, number, string][]) {
    const gy = shoreGrade(gx, gz)
    glow.lit.push([gx, gy + 0.08, gz, 0.26, 0.06, 0.26, col])
    heads.push([gx, gy + 1.4, gz])
  }

  // East-bank Wishing Tree ("祈福红丝带树") with twin warm golden uplights (Photo 5)
  {
    const [rx, rz] = [328.8, -62.5]
    const ry = shoreGrade(rx, rz)
    k.cylinders.push([rx, ry + 0.68, rz, 0.24, 1.36, 0.24, '#e9e7dc'])
    detail.stem([rx, ry + 1.32, rz], [rx, ry + 2.4, rz], 0.11, 0.08, '#534334')
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      k.foliage.push([
        rx + Math.cos(a) * 1.35,
        ry + 3.35 + 0.45 * Math.sin(i * 2.1),
        rz + Math.sin(a) * 1.35,
        1.55,
        1.35,
        1.55,
        i % 2 ? '#5d7c35' : '#4a6b2c',
      ])
    }
    for (const dz of [-0.8, 0.8]) {
      glow.lit.push([rx + 0.45, ry + 0.14, rz + dz, 0.22, 0.08, 0.22, '#ffdf7e'])
    }
    heads.push([rx, ry + 2.9, rz])
  }

  // The entrance, planting beds and approach share the same stair profile.
  heads.push([341.8, dormFrontBase + 3.76, -57])

  // 3b. East-bank lakeside lounge corner at foot of linkSteps (Photo 9: x ≈ 324..328, z ≈ -47..-53):
  // Pair of bright terracotta-red Adirondack lounge chairs, twin grey sorting bins, classical lantern,
  // dark natural boulders & timber bench overlooking Ruqin Lake.
  {
    for (const [cx, cz, yaw] of [
      [324.4, -47.2, -1.78],
      [324.1, -48.3, -1.48],
    ] as [number, number, number][]) {
      const cy = shoreGrade(cx, cz) + 0.06
      const cc = Math.cos(yaw),
        cs = Math.sin(yaw)
      const putC = (u: number, yOff: number, v: number, w: number, h: number, d: number, col: string, pitch = 0) => {
        k.boxes.push([cx + u * cc + v * cs, cy + yOff, cz - u * cs + v * cc, w, h, d, col, yaw, pitch])
      }
      // Sculpted slanted terracotta-red slatted Adirondack chair (Photo 9 left-center)
      putC(0, 0.36, 0, 0.66, 0.06, 0.62, '#c8452a', -0.18)
      putC(0, 0.72, -0.28, 0.64, 0.74, 0.06, '#d44b2f', -0.34)
      for (const s of [-0.34, 0.34]) {
        putC(s, 0.52, -0.02, 0.11, 0.055, 0.68, '#b83c24')
        putC(s, 0.26, 0.24, 0.06, 0.52, 0.07, '#9e331e')
        putC(s, 0.22, -0.24, 0.06, 0.42, 0.07, '#9e331e')
      }
    }
    k.stones.push([325.4, shoreGrade(325.4, -52.6) + 0.52, -52.6, 1.35, 1.15, 1.1, '#4b4c47', 0.4, 0.1, 0])
    k.stones.push([327.2, shoreGrade(327.2, -54.0) + 0.36, -54.0, 1.15, 0.78, 0.95, '#55544d', 1.2, 0, 0.15])
    // Multi-stemmed white-bark crape myrtle shrub beside boulder
    for (const a of [-0.45, 0.15, 0.65]) {
      detail.stem(
        [327.9, shoreGrade(327.9, -54.8), -54.8],
        [327.9 + Math.sin(a) * 0.9, shoreGrade(327.9, -54.8) + 2.3, -54.8 + Math.cos(a) * 0.8],
        0.045,
        0.02,
        '#e5e4dc',
      )
    }
  }

  // 3c. (Removed angular low-poly boulder on central island — keeps natural island tree trunk clean)

  // 3d. Continuing Education College ("继续教育学院") glass canopy entrance + iconic Googly-Eyed Tree (Photo 12)
  {
    const cx = 342.95,
      cz = -35.5,
      cy = dormFrontBase + 0.14
    // Two dark granite entrance steps + steel-framed glass canopy
    for (let s = 0; s < 2; s++) {
      k.pave([cx - 1.55 + s * 0.38, cz, 0.4, 5.2], s % 2 ? '#6f7275' : '#64676a', cy + s * 0.14, 0.18)
    }
    k.pave([cx - 0.55, cz, 1.25, 5.2], '#787b7d', cy + 0.28, 0.22)
    k.glass.push([cx + 0.05, cy + 1.85, cz, 0.1, 3.0, 4.4, '#27353e'])
    k.boxes.push([cx - 0.9, cy + 3.95, cz, 1.95, 0.12, 5.0, '#363c42'])
    k.boxes.push([cx - 1.84, cy + 3.81, cz, 0.09, 0.48, 5.0, '#363c42'])
    k.glass.push([cx - 0.9, cy + 4.0, cz, 1.82, 0.05, 4.78, '#8faab8'])
    for (let r = -2; r <= 2; r++) {
      k.boxes.push([cx - 0.9, cy + 3.89, cz + r * 1.12, 1.85, 0.09, 0.06, '#50585e'])
    }
    // Corner AC units
    for (const height of [0.85, 3.35])
      k.boxes.push([cx + 0.78, cy + height, cz + 2.69, 0.86, 0.64, 0.42, '#d9d8cf'])

    // Iconic Googly-Eyed Tree ("大眼睛树", Photo 12 center) beside Continuing Education entrance
    const gx = 342.45,
      gz = -30.6,
      gy = shoreGrade(gx, gz) + 0.08
    k.cylinders.push([gx, gy + 0.72, gz, 0.2, 1.44, 0.2, '#e6e4d8'])
    // Rounded dense evergreen canopy + lower clipped dome bush
    k.foliage.push([gx, gy + 0.62, gz - 0.2, 1.45, 1.05, 1.45, '#2b4722'])
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      k.foliage.push([
        gx + Math.cos(a) * 0.72,
        gy + 2.55 + 0.35 * Math.sin(i * 1.7),
        gz + Math.sin(a) * 0.72,
        1.55,
        1.55,
        1.55,
        i % 2 ? '#2c4c23' : '#365a2a',
      ])
    }
    // Pair of cute oversized googly eyes facing NW/west toward passersby (Photo 12)
    for (const [du, dv, py] of [
      [-0.38, -0.95, 2.58],
      [0.24, -0.92, 2.66],
    ] as [number, number, number][]) {
      // White sclera disk + black pupil disk
      k.cylinders.push([gx + dv, gy + py, gz + du, 0.42, 0.06, 0.42, '#f2f3f0', 0, 0, Math.PI / 2])
      k.cylinders.push([gx + dv - 0.04, gy + py - 0.04, gz + du + 0.04, 0.17, 0.06, 0.17, '#181a1c', 0, 0, Math.PI / 2])
    }
  }

  // 3e. Stepped dark-granite garden landings north of Zhiyin Bridge & slim white security pole (Photos 13 & 14)
  {
    // Slim white security pole on north lawn slope (Photo 14 center)
    const py = shoreGrade(337.3, -22.9)
    k.cylinders.push([337.3, py + 2.35, -22.9, 0.12, 4.7, 0.12, '#e4e6e2'])
    k.boxes.push([337.3, py + 4.76, -22.9, 0.24, 0.18, 0.34, '#363b40'])

    // Pair of dark Adirondack chairs on south-east bank lawn beside the bamboo clump (reference image left)
    for (const [cx, cz, yaw, col] of [
      [324.4, 17.6, -1.7, '#272c30'],
      [324.6, 18.7, -1.45, '#272c30'],
    ] as [number, number, number, string][]) {
      const cy = shoreGrade(cx, cz) + 0.06
      const cc = Math.cos(yaw),
        cs = Math.sin(yaw)
      const putC = (u: number, yOff: number, v: number, w: number, h: number, d: number, pitch = 0) => {
        k.boxes.push([cx + u * cc + v * cs, cy + yOff, cz - u * cs + v * cc, w, h, d, col, yaw, pitch])
      }
      putC(0, 0.36, 0, 0.66, 0.06, 0.62, -0.18)
      putC(0, 0.72, -0.28, 0.64, 0.74, 0.06, -0.34)
      for (const s of [-0.34, 0.34]) {
        putC(s, 0.52, -0.02, 0.11, 0.055, 0.68)
        putC(s, 0.26, 0.24, 0.06, 0.52, 0.07)
      }
    }

    // Black & Red pair of Adirondack lounge chairs overlooking the north lake & Canteen reflection (Photo 19 right)
    for (const [cx, cz, yaw, col] of [
      [323.5, -39.2, -2.55, '#25292d'],
      [324.4, -40.3, -2.42, '#c83b28'],
    ] as [number, number, number, string][]) {
      const cy = shoreGrade(cx, cz) + 0.06
      const cc = Math.cos(yaw),
        cs = Math.sin(yaw)
      const putC = (u: number, yOff: number, v: number, w: number, h: number, d: number, pitch = 0) => {
        k.boxes.push([cx + u * cc + v * cs, cy + yOff, cz - u * cs + v * cc, w, h, d, col, yaw, pitch])
      }
      putC(0, 0.36, 0, 0.66, 0.06, 0.62, -0.18)
      putC(0, 0.72, -0.28, 0.64, 0.74, 0.06, -0.34)
      for (const s of [-0.34, 0.34]) {
        putC(s, 0.52, -0.02, 0.11, 0.055, 0.68)
        putC(s, 0.26, 0.24, 0.06, 0.52, 0.07)
      }
    }
    // Rounded river cobbles glistening along the shallow east-bank edge (Photos 19 & 20)
    for (let ci = 0; ci < 16; ci++) {
      const cz = -22 + ci * 0.72
      const cx = 321.4 + 0.55 * Math.sin(ci * 1.9)
      k.stones.push([cx, shoreGrade(cx, cz) - 0.04, cz, 0.42 + (ci % 3) * 0.16, 0.24, 0.36 + (ci % 2) * 0.12, '#7d7a70', ci * 0.9, 0, 0])
    }
    // Soft luminous warm under-arch reflection strip beneath Zhiyin Bridge crown (Photo 20)
    for (let bx = 303; bx <= 317; bx += 2.0) {
      glow.lit.push([bx, -2.85, -3.22, 1.35, 0.05, 0.08, '#fff0c8'])
      glow.lit.push([bx, -2.85, 3.22, 1.35, 0.05, 0.08, '#fff0c8'])
    }
    heads.push([310, -2.6, -2.5], [310, -2.6, 2.5])

    // Glowing warm-gold circular recessed step lights along Zhiyin Bridge central stairway (Photo 26)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const t0 = 0.04 + (i / 6) * 0.34
        const t1 = 0.04 + ((i + 1) / 6) * 0.34
        const x0 = side < 0 ? shore.bridgeStart + (shore.bridgeEnd - shore.bridgeStart) * t0 : shore.bridgeEnd - (shore.bridgeEnd - shore.bridgeStart) * t0
        const x1 = side < 0 ? shore.bridgeStart + (shore.bridgeEnd - shore.bridgeStart) * t1 : shore.bridgeEnd - (shore.bridgeEnd - shore.bridgeStart) * t1
        const mx = (x0 + x1) / 2
        const topY = bridgeHeight(x1) + 0.045
        for (const sign of [-1, 1]) {
          glow.lit.push([mx, topY, 1.18 * sign, 0.13, 0.025, 0.13, '#ffe494'])
        }
      }
    }
    for (let x = shore.bridgeStart + 8.6; x <= shore.bridgeEnd - 8.6; x += 2.2) {
      for (const sign of [-1, 1]) {
        glow.lit.push([x, bridgeHeight(x) + 0.048, 1.18 * sign, 0.13, 0.025, 0.13, '#ffe494'])
      }
    }

    // Warm recessed cheek-wall step sconces & cantilevered lit stone bench strips on Shiguang grand stairs (Photo 25)
    for (let i = 0; i < 8; i++) {
      const sx = 333.8 + i * 1.18
      const sy = -3.75 + i * 0.72
      for (const sz of [-10.05, 10.05]) {
        glow.lit.push([sx, sy, sz, 0.12, 0.1, 0.18, '#ffde8a'])
      }
    }
    for (const [lx, ly, lz, w] of [
      [334.6, -3.55, 5.2, 5.8],
      [338.2, -1.25, -4.5, 4.4],
      [341.8, 1.55, -3.2, 5.6],
      [340.2, 0.55, 1.2, 3.4],
    ] as [number, number, number, number][]) {
      k.boxes.push([lx, ly + 0.16, lz, 0.56, 0.24, w, '#b5b4ad'])
      glow.lit.push([lx - 0.26, ly + 0.02, lz, 0.08, 0.07, w - 0.15, '#ffda78'])
      heads.push([lx - 0.4, ly + 0.35, lz])
    }
    // Stainless steel ashtray bollard at bottom-left of Shiguang grand staircase (Photo 25 far left)
    k.cylinders.push([331.4, shore.level + 0.65, -9.8, 0.15, 1.05, 0.15, '#c6ccd2'])

    // Library East Forecourt: flat lakeside plaza, dark cobble inlay, south & north grass-grid scooter parking,
    // 3 red fire hydrants on north lawn, twin grey sorting bin + hydrant on south, black classical lamps & bollards
    // (Matches Daytime Photos 1–3 & Night Photo 3).
    const eastDetail = new Detail(false)
    {
      const ey = shore.level + 0.14 // -4.02 m, flush with westTrail & Zhiyin Bridge
      // Central flat granite entrance plaza extending from Main Library east wall (x=276) across to westTrail (x=295.4)
      k.pave([285.8, 0, 19.4, 15.6], '#c6c5bd', ey, 0.14)
      // Darker textured cobble-stone rectangular inlay centered directly outside Library East Entrance (Night Photo 3)
      k.pave([284.2, 0, 5.4, 9.2], '#666764', ey + 0.014, 0.03)
      // South forecourt stone apron (z = +7.8 .. +19.5) leading cleanly toward SE Annex (Daytime Photo 1)
      k.pave([285.8, 13.6, 19.4, 11.8], '#c4c3bb', ey, 0.14)
      k.pave([282.6, 23.6, 13.0, 8.6], '#c2c1b9', ey, 0.14)
      // North entry walkway strip along Main Library 1F wall (x = 276.2 .. 280.6, z = -27 .. -7.8)
      k.pave([278.4, -17.4, 4.4, 19.2], '#c3c2ba', ey, 0.14)
      // North scooter-parking plaza between Main Library NE corner & NE Annex east face (z = -38.5 .. -26.0)
      k.pave([288.6, -32.25, 7.0, 12.5], '#c3c2ba', ey, 0.14)
      // Permeable grass-grid (植草砖) bands flanking westTrail (Daytime Photos 1–3)
      eastDetail.grid(293.55, -23.35, 3.2, 30.3)
      eastDetail.grid(292.4, 23.8, 5.4, 8.4)
      // Flush concrete apron + square dark metal drainage grate at SE corner of north lawn (Daytime Photo 2 foreground)
      k.slab([289.2, -7.8, 2.3, 1.8], '#d6d6d1', ey + 0.015, 0.03)
      k.slab([289.2, -7.8, 0.92, 0.86], '#3c4044', ey + 0.028, 0.025)
      // 3 iconic bright-red fire-hydrant standpipes ("三个红色消防水泵接合器") standing in a neat row on north lawn (Photos 2 & 3)
      for (const hz of [-11.4, -12.45, -13.5]) {
        k.cylinders.push([289.5, ey + 0.48, hz, 0.14, 0.96, 0.14, '#b82e20'])
        k.cylinders.push([289.5, ey + 0.98, hz, 0.22, 0.14, 0.22, '#c83424'])
        k.boxes.push([289.5, ey + 0.84, hz, 0.36, 0.12, 0.12, '#a8261a'])
      }
      // Twin dark-grey sorting trash bin + single red fire hydrant beside south walkway (Daytime Photo 1 center-left)
      k.boxes.push([293.1, ey + 0.56, 13.6, 0.64, 1.12, 1.38, '#5a5f64'])
      k.boxes.push([293.1, ey + 1.15, 13.6, 0.72, 0.14, 1.44, '#2d3136'])
      k.cylinders.push([293.1, ey + 0.42, 12.1, 0.16, 0.84, 0.16, '#b82e20'])
      k.cylinders.push([293.1, ey + 0.84, 12.1, 0.22, 0.12, 0.22, '#c83424'])
      // Lush low evergreen shrub border along south entrance flank (Daytime Photo 1 left)
      for (let i = 0; i < 8; i++) {
        k.foliage.push([279.6 + i * 1.15, ey + 0.46, 14.8 + (i % 2) * 0.4, 1.15, 0.82, 1.1, i % 2 ? '#315427' : '#3d6630'])
      }
      // Neatly parked electric scooters / campus e-bikes along the north grass-grid & NE Annex apron (Daytime Photos 2 & 3)
      // Note: eastDetail is rendered inside <group position={[0, shore.level, 0]}> so local y = 0.14 -> world -4.02 m.
      for (let i = 0; i < 12; i++) {
        eastDetail.scooter(292.6, 0.14, -17.5 - i * 1.45, Math.PI / 2, i + 2)
      }
      for (let i = 0; i < 6; i++) {
        eastDetail.scooter(288.2, 0.14, -27.5 - i * 1.65, Math.PI / 2, i + 15)
      }
      // Two classical black tapered streetlamps on north & south forecourt verges (Daytime Photos 1–3)
      for (const lz of [-15.2, 10.6]) {
        k.cylinders.push([291.8, ey + 1.85, lz, 0.1, 3.7, 0.1, '#23272b'])
        k.boxes.push([291.8, ey + 3.85, lz, 0.36, 0.44, 0.36, '#23272b'])
        glow.lit.push([291.8, ey + 3.85, lz, 0.28, 0.34, 0.28, '#fff4d2'])
        heads.push([291.8, ey + 3.7, lz])
      }
      // Short cylindrical black garden bollards ("草坪灯") spaced neatly along the lakeside grass verge (Photos 1 & 3 right)
      for (const bz of [16.5, 9.5, -8.5, -17.0, -25.5, -35.0]) {
        const bx = 297.75
        const by = shoreGrade(bx, bz)
        k.cylinders.push([bx, by + 0.32, bz, 0.16, 0.64, 0.16, '#23272c'])
        k.cylinders.push([bx, by + 0.68, bz, 0.2, 0.08, 0.2, '#1d2024'])
        glow.lit.push([bx, by + 0.54, bz, 0.14, 0.22, 0.14, '#ffe89e'])
      }
      heads.push([281.0, ey + 3.4, 0])
    }

    // Zhiyin Bridge NE bridgehead poetic corner: willow, dark boulders & angled interpretive plaque (Photo 24)
    {
      const bY = shoreGrade(324.2, -7.2)
      // Yellow-collar willow trunk beside bridgehead
      k.cylinders.push([323.8, bY + 0.72, -7.4, 0.28, 1.44, 0.28, '#eceade'])
      k.cylinders.push([323.8, bY + 1.46, -7.4, 0.295, 0.12, 0.295, '#d6bf3b'])
      // Natural low ornamental foliage tufts hugging the NE cheek of Zhiyin Bridge
      for (let bi = 0; bi < 6; bi++) {
        const bx = 322.2 + (bi % 3) * 0.85
        const bz = -4.6 - Math.floor(bi / 3) * 0.9
        const by = shoreGrade(bx, bz)
        k.foliage.push([bx, by + 0.52, bz, 0.95, 0.82, 0.95, bi % 2 ? '#3e5e2a' : '#4a6b32'])
      }
      // Large dark landscape boulders & angled bronze-black lakeside interpretive plaque (Photo 24 center)
      k.stones.push([325.2, bY + 0.48, -6.2, 1.32, 1.02, 1.08, '#41433f', 0.5, 0.08, 0])
      k.stones.push([323.6, bY + 0.42, -5.6, 1.25, 0.85, 1.0, '#4a4a44', 1.4, 0, 0.1])
      // Angled interpretive sign ("知音桥 / 如琴湖简介")
      k.boxes.push([324.4, bY + 0.52, -5.85, 0.05, 1.04, 0.05, '#2b2e31'])
      k.boxes.push([324.4, bY + 1.02, -5.85, 0.92, 0.52, 0.05, '#26292c', 0.4, -0.58])
    }

    // Two classic vertical-slatted wrought-iron park benches tucked neatly on the existing lakeside
    // viewing lookout deck (z = -30, x = 299.4, no separate floating dark slab over the grass verge!)
    {
      const vx = 299.3,
        vy = shore.level + 0.25
      for (const [bx, bz, byaw] of [
        [vx, -28.0, 0.12],
        [vx, -32.0, -0.12],
      ] as [number, number, number][]) {
        const bc = Math.cos(byaw),
          bs = Math.sin(byaw)
        const putB = (u: number, yOff: number, v: number, w: number, h: number, d: number, pitch = 0) => {
          k.boxes.push([bx + u * bc + v * bs, vy + yOff, bz - u * bs + v * bc, w, h, d, '#2a2d30', byaw, pitch])
        }
        putB(0, 0.44, 0, 0.46, 0.055, 1.82)
        putB(-0.22, 0.78, 0, 0.05, 0.56, 1.82, 0.15)
        for (let s = -0.82; s <= 0.82; s += 0.15) {
          putB(-0.2, 0.78, s, 0.04, 0.52, 0.045, 0.15)
        }
        for (const end of [-0.84, 0.84]) {
          putB(0, 0.24, end, 0.48, 0.44, 0.05)
          putB(0, 0.58, end, 0.44, 0.045, 0.05)
        }
      }
    }

    // North flank of Library NE Annex: fluted cone-top glowing lamps & double-tier Photinia hedge
    // tucked cleanly along the north facade verge (no duplicate paving colliding with LibraryGarden paths!)
    {
      const ny = 0.14
      for (const lx of [281.8, 275.4, 269.2]) {
        const lz = -46.85
        k.cylinders.push([lx, ny + 0.62, lz, 0.11, 1.24, 0.11, '#585e64'])
        k.cylinders.push([lx, ny + 1.98, lz, 0.14, 1.48, 0.14, '#e6ebf5'])
        glow.lit.push([lx, ny + 1.98, lz, 0.145, 1.44, 0.145, '#f2f6ff'])
        for (let r = 0; r < 6; r++) {
          const ang = (r / 6) * Math.PI * 2
          k.boxes.push([lx + Math.cos(ang) * 0.09, ny + 1.98, lz + Math.sin(ang) * 0.09, 0.022, 1.46, 0.022, '#454b52'])
        }
        k.cylinders.push([lx, ny + 2.86, lz, 0.36, 0.24, 0.36, '#eef4ff'])
        glow.lit.push([lx, ny + 2.86, lz, 0.38, 0.22, 0.38, '#ffffff'])
        heads.push([lx, ny + 2.8, lz - 0.5])
      }
      // Double-tier Photinia & evergreen hedge + low concrete curb along NE Annex north glass facade
      k.slab([276.4, -46.15, 15.2, 0.16], '#8f8e88', ny + 0.09, 0.18)
      for (let hx = 269.2; hx <= 283.4; hx += 0.85) {
        k.foliage.push([hx, ny + 0.38, -45.75, 0.72, 0.62, 0.65, '#4b2a2d'])
        k.foliage.push([hx, ny + 0.68, -45.3, 0.85, 0.88, 0.75, '#345428'])
      }
    }

    // Store eastDetail onto layout via closure
    ;(k as Kit & { _eastDetail?: Detail })._eastDetail = eastDetail
  }

  // 4. Warm golden lakeside canopy uplights reflecting into Ruqin Lake (Photo 1)
  for (const [tx, tz] of [
    [298.8, -46.5],
    [298.6, -56.5],
    [323.5, -52.0],
    [324.2, -64.0],
    [323.0, -34.0],
    [306.8, -29.0],
  ] as [number, number][]) {
    const ty = shoreGrade(tx, tz)
    k.cylinders.push([tx, ty + 0.1, tz, 0.18, 0.18, 0.18, '#363a3e'])
    glow.lit.push([tx, ty + 0.21, tz, 0.15, 0.05, 0.15, '#ffd97a'])
    heads.push([tx, ty + 2.4, tz])
  }

  // Dual-tier smooth curved hillside granite retaining walls north of Shiguang Corridor stairs (Photos 16–18 & 22–23)
  const buildArcWall = (pts: Vector3[], capY?: number) => {
    const curve = new CatmullRomCurve3(pts)
    const segs = 28
    const halfT = 0.16
    const v: number[] = [],
      uv: number[] = [],
      idx: number[] = []
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const pt = curve.getPointAt(t)
      const tan = curve.getTangentAt(t)
      const nx = -tan.z,
        nz = tan.x
      const gY = shoreGrade(pt.x, pt.z)
      const foot = Math.min(gY, shoreGrade(pt.x + nx * halfT, pt.z + nz * halfT),
        shoreGrade(pt.x - nx * halfT, pt.z - nz * halfT)) - 0.32
      const top = capY ?? gY + 0.92 * (1 - 0.32 * t)
      if (capY !== undefined && i > 0) {
        const prev = curve.getPointAt((i - 1) / segs)
        const dx = pt.x - prev.x, dz = pt.z - prev.z
        k.slab([(pt.x + prev.x) / 2, (pt.z + prev.z) / 2, Math.hypot(dx, dz) + 0.003, 0.39,
          -Math.atan2(dz, dx)], '#a7a8a4', top + 0.052, 0.066)
      }
      const row = [
        [pt.x + nx * halfT, foot, pt.z + nz * halfT],
        [pt.x + nx * halfT, top, pt.z + nz * halfT],
        [pt.x - nx * halfT, top, pt.z - nz * halfT],
        [pt.x - nx * halfT, foot, pt.z - nz * halfT],
      ]
      for (let j = 0; j < 4; j++) {
        v.push(row[j][0], row[j][1], row[j][2])
        uv.push(t * 5, j * 0.4)
      }
      if (i > 0) {
        const a = (i - 1) * 4,
          b = i * 4
        for (let j = 0; j < 3; j++) {
          idx.push(a + j, b + j, b + j + 1, a + j, b + j + 1, a + j + 1)
        }
      }
    }
    const end = segs * 4
    idx.push(0, 1, 2, 0, 2, 3, end, end + 2, end + 1, end, end + 3, end + 2)
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(v, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }

  const curvedWallGeo = buildArcWall(
    [
      new Vector3(345.0, 0, -21.8),
      new Vector3(343.0, 0, -21.1),
      new Vector3(340.6, 0, -20.1),
      new Vector3(338.2, 0, -18.8),
    ],
    1.36,
  )
  const lowerCurvedWallGeo = buildArcWall(
    [
      new Vector3(339.4, 0, -19.2),
      new Vector3(336.8, 0, -16.8),
      new Vector3(334.4, 0, -13.6),
      new Vector3(332.6, 0, -10.4),
    ],
  )

  const eastDetail = (k as Kit & { _eastDetail?: Detail })._eastDetail!
  return { kit: k, glow, eastDetail, willowPlants, stemsGeo: detail.geometry(), curvedWallGeo, lowerCurvedWallGeo, heads }
}

export function LakeBridgeCraft() {
  const night = false
  const layout = useMemo(() => buildCraftLayout(), [])
  const huatuTex = useMemo(() => createHuatuSignTexture(), [])
  const contEdTex = useMemo(() => createContEdSignTexture(), [])

  useEffect(() => {
    return () => {
      huatuTex.dispose()
      contEdTex.dispose()
      layout.stemsGeo.dispose()
      layout.curvedWallGeo.dispose()
      layout.lowerCurvedWallGeo.dispose()
    }
  }, [huatuTex, contEdTex, layout])

  return (
    <group>
      <SiteKit kit={layout.kit} />
      <TreeStand plants={layout.willowPlants} species="Lakeside" />
      <BambooGroves night={night} />
      <group position={[0, shore.level, 0]}>
        <DetailMesh layout={layout.eastDetail} />
      </group>
      <mesh geometry={layout.stemsGeo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.86} />
      </mesh>
      <mesh geometry={layout.curvedWallGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#b4b5b0" roughness={0.68} side={DoubleSide} />
      </mesh>
      <mesh geometry={layout.lowerCurvedWallGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#b9bab4" roughness={0.68} side={DoubleSide} />
      </mesh>
      <BreathingFoliage night={night} />
      {/* Illuminated "华图教育 HUATU.COM" sign on dormLink west face (Photo 6) */}
      <mesh position={[342.68, dormFrontBase + 3.85, -57.0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.6, 0.76]} />
        <meshBasicMaterial map={huatuTex} transparent alphaTest={0.05} />
      </mesh>
      {/* "继续教育学院" calligraphy fascia sign on Block 13 west entrance (Photo 12) */}
      <mesh position={[341.04, dormFrontBase + 3.95, -35.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[4.5, 0.46]} />
        <meshStandardMaterial map={contEdTex} roughness={0.6} />
      </mesh>
      {night && (
        <>
          <SiteKit kit={layout.glow} />
          <PathLighting heads={layout.heads} radius={9.5} strength={2.05} />
        </>
      )}
    </group>
  )
}
