import { useMemo } from 'react'
import { VehicleBatch } from './VehicleBatch'
import { alloy, Coachwork, glass, rubber, shell, white } from './vehicleGeometry'

// Measured from the centre of each existing cargo chassis. Keep the
// separate load boxes, rear doors and their campus signage in place.
function cab(large: boolean, fine: boolean) {
  const c = new Coachwork(fine)
  const w = large ? 1.185 : 0.946
  const rear = large ? 1.69 : 1.244
  const front = large ? 3.72 : 2.63
  const roof = large ? 2.47 : 2.13
  const belt = roof - 0.867
  const n = fine ? 36 : 16
  c.add(shell([
    [0.45, w * 0.94, rear, front - 0.08, 0.36],
    [0.67, w * 0.99, rear, front, 0.33],
    [belt - 0.08, w, rear, front, 0.29],
    [belt, w * 0.99, rear, front - 0.047, 0.32],
    [belt + 0.04, w * 0.95, rear + 0.07, front - 0.13, 0.35],
  ], n))
  c.add(shell([
    [belt - 0.012, w * 0.98, rear + 0.06, front - 0.074, 0.36],
    [roof - 0.17, w * 0.93, rear + 0.07, front - 0.343, 0.33],
    [roof - 0.09, w * 0.911, rear + 0.08, front - 0.38, 0.35],
  ], n), glass)
  c.panel(0, roof - 0.08, (rear + front - 0.32) / 2, w * 1.93, 0.169, front - rear - 0.27, undefined, 0.076)
  c.add(shell([
    [roof - 0.02, w * 0.87, rear, front - 0.45, 0.53],
    [roof + 0.13, w * 0.85, rear, front - 0.58, 0.53],
    [roof + (large ? 0.43 : 0.317), w * 0.724, rear + 0.03, rear + 0.51, 0.52],
    [roof + (large ? 0.47 : 0.35), 0, rear + 0.23, rear + 0.23, 1],
  ], n))
  c.panel(0, 0.517, front - 0.036, w * 1.95, 0.204, 0.165, rubber, 0.059)
  c.panel(0, 0.861, front, w * 1.086, 0.396, 0.048, '#252b31')
  for (let i = 0; i < 4; i++) c.panel(0, 0.716 + i * 0.087, front + 0.029, w, 0.019, 0.012, alloy, 0)
  c.panel(0, 0.54, front + 0.056, 0.455, 0.138, 0.016, large ? '#d7ad3a' : '#345682')
  for (const s of [-1, 1]) {
    c.panel(s * w * 0.724, 0.824, front - 0.02, w * 0.31, 0.191, 0.088, white, 0.033, 0, s * 0.18)
    c.tube([[s * w * 0.95, belt - 0.015, front - 0.34],
      [s * w * 0.884, roof - 0.13, front - 0.53]], 0.046, '#272a2c')
    c.panel(s * w * 0.926, roof - 0.47, rear + 0.15, 0.104, 0.818, 0.208)
    c.tube([[s * w * 0.91, belt, front - 0.31], [s * (w + 0.142), belt + 0.18, front - 0.27]], 0.023)
    c.panel(s * (w + 0.156), belt + 0.299, front - 0.27, 0.152, 0.299, 0.118, rubber, 0.055)
    c.panel(s * w, belt - 0.16, rear + 0.31, 0.021, 0.044, 0.201, rubber)
    for (const z of large ? [2.544, -2.208] : [1.759, -1.668])
      c.wheel(s * (large ? 1.12 : 0.87), z, large ? 0.428 : 0.31, large ? 0.3 : 0.214, 8)
  }
  return c.finish()
}
const models = {
  parcel: { near: cab(true, true), far: cab(true, false) },
  north: { near: cab(false, true), far: cab(false, false) },
}

export function DeliveryCab({ variant, x, y, z }: {
  variant: keyof typeof models; x: number; y: number; z: number
}) {
  const items = useMemo(() => [{
    x, y, z,
    yaw: variant === 'parcel' ? -Math.PI / 2 : Math.PI,
    color: variant === 'parcel' ? '#414850' : '#f2f1ed',
  }], [variant, x, y, z])
  return <VehicleBatch items={items} model={models[variant]} />
}
