import { useEffect, useLayoutEffect, useRef } from 'react'
import { SphereGeometry, CylinderGeometry, Box3, Color, InstancedMesh, Object3D } from 'three'
import { registerCameraLod } from '../performance/CameraLodManager'
import { Kit, SiteKit } from './SiteKit'
import { VehicleBatch } from './VehicleBatch'
import { scooterModels } from './scooterGeometry'
import type { Vehicle } from './vehicleGeometry'
import { local } from '../../config/planScale'

const wheelFine = new CylinderGeometry(1, 1, 1, 16),
  wheelFar = new CylinderGeometry(1, 1, 1, 8)
const roundFine = new SphereGeometry(1, 16, 12),
  roundFar = new SphereGeometry(1, 7, 5)
type RoundPart = [
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  yaw?: number,
]
function RoundBatch({ items, wheel = false }: { items: RoundPart[]; wheel?: boolean }) {
  const ref = useRef<InstancedMesh>(null!)
  const bounds = useRef(new Box3())
  useEffect(() => {
    return registerCameraLod((cameraPos, _alt, detail) => {
      const mesh = ref.current
      if (!mesh?.boundingBox) return
      const d = bounds.current
        .copy(mesh.boundingBox)
        .applyMatrix4(mesh.matrixWorld)
        .distanceToPoint(cameraPos)
      mesh.visible = d < 175 * detail
      if (!mesh.visible) return
      mesh.castShadow = d < 72
      mesh.geometry = wheel ? (d < 44 * detail ? wheelFine : wheelFar) : d < 44 * detail ? roundFine : roundFar
    })
  }, [wheel])
  useLayoutEffect(() => {
    const o = new Object3D(),
      c = new Color()
    items.forEach(([x, y, z, w, h, d, color, yaw = 0], i) => {
      o.position.set(x, y, z)
      o.rotation.set(0, yaw, wheel ? Math.PI / 2 : 0, 'YXZ')
      o.scale.set(w, h, d)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
      ref.current.setColorAt(i, c.set(color))
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor!.needsUpdate = true
    ref.current.computeBoundingSphere()
    ref.current.computeBoundingBox()
  }, [items, wheel])
  return (
    <instancedMesh
      ref={ref}
      args={[wheel ? wheelFine : roundFine, undefined, items.length]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial roughness={wheel ? 0.62 : 0.87} />
    </instancedMesh>
  )
}
export class Parking {
  readonly pieces = new Kit()
  readonly wheels: RoundPart[] = []
  readonly round: RoundPart[] = []
  readonly vehicles: Record<keyof typeof scooterModels, Vehicle[]> = {
    open: [], box: [], rain: [], trike: [], loaded: [],
  }
  bollard(x: number, y: number, z: number) {
    this.round.push([x, y + 0.294, z, local(0.234), 0.234, local(0.234), '#a9a9a7'])
    // Genuine sphere diameter and base; not the decoration or tire batches.
    this.pieces.solids.push({area:[x,z,local(.468),local(.468)],base:y+.06,height:.468,shape:'circle'})
    this.pieces.disk(x, z, 0.172, y + 0.074, '#807d78')
    this.pieces.disk(x, z, 0.142, y + 0.119, '#99968f')
  }
  // Short wheelbase delivery trike. Its single front wheel faces -X.
  deliveryTrike(x: number, y: number, z: number, covered: boolean, bodyColor?: string) {
    const color = bodyColor ?? (covered ? '#ac3033' : '#8b2c28')
    this.vehicles[covered ? 'loaded' : 'trike'].push({ x, y, z, yaw: -Math.PI / 2, color })
    for (const [u, v] of [
      [-0.929, 0],
      [0.588, -0.46],
      [0.588, 0.46],
    ]) {
      this.wheels.push([x + u, y + 0.266, z + v, 0.266, 0.118, local(0.266), '#272729', Math.PI / 2])
      this.wheels.push([x + u, y + 0.266, z + v, 0.151, 0.126, local(0.151), '#b5b4b2', Math.PI / 2])
    }
  }
  scooter(x: number, y: number, z: number, heading: number, i: number, paint?: string) {
    const yaw = heading + Math.sin(i * 13.7) * 0.105
    const colors = ['#b75b53', '#dfd8c1', '#4a6887', '#589591', '#38383e', '#aaa2aa', '#444952']
    const seed = Math.abs(Math.trunc(i))
    const style = seed % 4 === 2 ? 'rain' : seed % 3 ? 'box' : 'open'
    this.vehicles[style].push({ x, y, z, yaw, color: paint ?? colors[seed % colors.length] })
    // Keep tyre contacts in the site layout for wheel-clearance checks.
    for (const offset of [-0.58, 0.58]) {
      const tx = x + local(offset * Math.sin(yaw)), tz = z + local(offset * Math.cos(yaw))
      this.wheels.push([tx, y + 0.224, tz, 0.224, 0.117, local(0.224), '#25272a', yaw])
      this.wheels.push([tx, y + 0.224, tz, 0.132, 0.125, local(0.132), '#85868a', yaw])
    }
  }
}
const styles = Object.keys(scooterModels) as (keyof typeof scooterModels)[]
export function StreetParking({ layout }: { layout: Parking }) {
  return (
    <group>
      <SiteKit kit={layout.pieces} />
      {styles.map(style => layout.vehicles[style].length > 0 && (
        <VehicleBatch key={style} items={layout.vehicles[style]} model={scooterModels[style]} range={175} />
      ))}
      {!!layout.round.length && <RoundBatch items={layout.round} />}
      {!!layout.wheels.length && <RoundBatch items={layout.wheels} wheel />}
    </group>
  )
}
