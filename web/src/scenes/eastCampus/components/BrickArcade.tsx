import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { arcade, arcadeBayWidth, uniqueArcadeVertices } from '../waterfrontPlan'
import { brickPbr, perforatedBrickPbr } from '../../../service/brickTexture'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'

const H = arcadeBayWidth / 2 // ~2.65165 plan units half bay width
const wallH = 6.42
const depth = 0.72
const springY = 2.42
const archR = 1.66
const middleR = 1.82
const outerR = 1.98
const frameSide = 0.34
const topSolid = 0.38

function makeHollowFrameWithLatticeWindow() {
  // Solid brick perimeter frame + inner spandrel opening cut for the lattice screen.
  const outer = new THREE.Shape()
  outer.moveTo(-H, 0)
  outer.lineTo(-H, wallH)
  outer.lineTo(H, wallH)
  outer.lineTo(H, 0)
  outer.lineTo(archR, 0)
  outer.lineTo(archR, springY)
  outer.absarc(0, springY, archR, 0, Math.PI, false)
  outer.lineTo(-archR, 0)
  outer.closePath()

  // Left spandrel/upper-pier lattice cutout hole
  const inW = H - frameSide
  const topH = wallH - topSolid
  const latticeHole = new THREE.Path()
  latticeHole.moveTo(-inW, springY + 0.08)
  latticeHole.lineTo(-inW, topH)
  latticeHole.lineTo(inW, topH)
  latticeHole.lineTo(inW, springY + 0.08)
  latticeHole.lineTo(outerR, springY + 0.08)
  latticeHole.absarc(0, springY, outerR, 0.04, Math.PI - 0.04, false)
  latticeHole.lineTo(-inW, springY + 0.08)
  outer.holes.push(latticeHole)

  const solidPerim = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 28,
  }).translate(0, 0, -depth / 2)

  // Stepped concentric brick arch rings inside each opening (matches 拾光连廊 3-tier reveals).
  const ring1 = makeArchFrameStep(archR, middleR, springY, 0.56)
  const ring2 = makeArchFrameStep(middleR, outerR, springY, 0.65)
  return mergeGeometries([solidPerim, ring1, ring2])
}

function makeArchFrameStep(rIn: number, rOut: number, spring: number, d: number) {
  const s = new THREE.Shape()
  s.moveTo(-rOut, 0)
  s.lineTo(-rOut, spring)
  s.absarc(0, spring, rOut, Math.PI, 0, true)
  s.lineTo(rOut, 0)
  s.lineTo(rIn, 0)
  s.lineTo(rIn, spring)
  s.absarc(0, spring, rIn, 0, Math.PI, false)
  s.lineTo(-rIn, 0)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 1,
    curveSegments: 28,
  }).translate(0, 0, -d / 2)
}

function makeSpandrelLatticePanel() {
  const inW = H - frameSide + 0.02
  const topH = wallH - topSolid + 0.02
  const p = new THREE.Shape()
  p.moveTo(-inW, springY + 0.05)
  p.lineTo(-inW, topH)
  p.lineTo(inW, topH)
  p.lineTo(inW, springY + 0.05)
  p.lineTo(outerR - 0.02, springY + 0.05)
  p.absarc(0, springY, outerR - 0.02, 0.02, Math.PI - 0.02, false)
  p.closePath()
  const face = new THREE.ShapeGeometry(p, 20)
  return mergeGeometries([face.clone().translate(0, 0, depth / 2 - 0.02), face.clone().translate(0, 0, -depth / 2 + 0.02)])
}

const solidModule = makeHollowFrameWithLatticeWindow()
const latticeModule = makeSpandrelLatticePanel().toNonIndexed()
const cornerPost = new THREE.BoxGeometry(depth, wallH, depth).translate(0, wallH / 2, 0).toNonIndexed()
const capModule = new THREE.BoxGeometry(arcadeBayWidth + depth * 0.62, 0.14, depth + 0.24).translate(0, wallH + 0.11, 0)
const subTrimModule = new THREE.BoxGeometry(arcadeBayWidth + depth * 0.48, 0.08, depth + 0.14).translate(0, wallH + 0.015, 0)

const solidGeometry = mergeGeometries([
  ...arcade.map(([x, z, yaw]) => solidModule.clone().rotateY(yaw).translate(x, 0.14, z)),
  ...uniqueArcadeVertices.map(([vx, vz]) =>
    cornerPost.clone().rotateY(Math.PI / 4).translate(vx, 0.14, vz),
  ),
])

const latticeGeometry = mergeGeometries(
  arcade.map(([x, z, yaw]) => latticeModule.clone().rotateY(yaw).translate(x, 0.14, z)),
)

const capGeometry = mergeGeometries(
  arcade.map(([x, z, yaw]) => capModule.clone().rotateY(yaw).translate(x, 0.14, z)),
)
const subTrimGeometry = mergeGeometries(
  arcade.map(([x, z, yaw]) => subTrimModule.clone().rotateY(yaw).translate(x, 0.14, z)),
)

export function BrickArcade() {
  const night = false
  const brickMaps = useMemo(brickPbr, [])
  const latticeMaps = useMemo(perforatedBrickPbr, [])
  const normalScale = useMemo(() => new THREE.Vector2(1.15, 1.15), [])
  const floorLights = useMemo(() => {
    const k = new Kit(() => 0)
    for (const [x, z, yaw] of arcade) {
      // Recessed brushed-steel circular floor uplights flanking each arch opening
      for (const s of [-1, 1]) {
        const lx = x + s * 1.18 * Math.cos(yaw)
        const lz = z - s * 1.18 * Math.sin(yaw)
        k.disk(lx, lz, 0.11, 0.146, '#c8cfd4')
        if (night) {
          k.lit.push([lx, 0.152, lz, 0.14, 0.025, 0.14, '#ffe19e'])
        }
      }
    }
    return k
  }, [night])
  return (
    <group>
      <mesh geometry={solidGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={brickMaps.map}
          normalMap={brickMaps.normalMap}
          normalScale={normalScale}
          roughnessMap={brickMaps.roughnessMap}
          roughness={0.92}
        />
      </mesh>
      <mesh geometry={latticeGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={latticeMaps.map}
          normalMap={latticeMaps.normalMap}
          normalScale={normalScale}
          roughnessMap={latticeMaps.roughnessMap}
          alphaTest={0.45}
          side={THREE.DoubleSide}
          roughness={0.92}
        />
      </mesh>
      <mesh geometry={subTrimGeometry} receiveShadow>
        <meshStandardMaterial color="#4c4e50" roughness={0.78} />
      </mesh>
      <mesh geometry={capGeometry} castShadow receiveShadow>
        <meshStandardMaterial color="#8c4c3e" roughness={0.86} />
      </mesh>
      <SiteKit kit={floorLights} />
    </group>
  )
}
