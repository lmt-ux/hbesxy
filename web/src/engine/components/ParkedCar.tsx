import { useMemo } from 'react'
import { alloy, Coachwork, glass, red, rubber, shell, white, type Vehicle } from './vehicleGeometry'
import { VehicleBatch } from './VehicleBatch'

export type { Vehicle } from './vehicleGeometry'

// Both profiles use the lakeside courtyard car's shoulder, wheelbase and
// rounded bonnet. A shorter cabin leaves a separate boot on the saloon.
function carParts(wagon: boolean, fine: boolean) {
  const c = new Coachwork(fine)
  const segments = fine ? 40 : 20
  c.add(shell([
    [0.21, 0.79, -2.02, 1.98, 0.38],
    [0.32, 0.89, -2.19, 2.18, 0.36],
    [0.64, 0.94, -2.21, 2.23, 0.31],
    [0.77, 0.93, -2.19, 2.18, 0.32],
    [0.88, 0.9, -2.16, 1.94, 0.37],
    [0.96, 0.88, -2.1, 1.37, 0.38],
    [1.01, 0.79, -2.03, 1.04, 0.39],
    [1.02, 0, -0.55, -0.55, 1],
  ], segments))
  const rear = wagon ? -1.62 : -0.98
  const height = wagon ? 1.59 : 1.49
  c.add(shell([
    [0.92, 0.89, wagon ? -2.08 : -1.84, 1.41, 0.42],
    [1.08, 0.865, wagon ? -1.98 : -1.62, 1.18, 0.42],
    [height - 0.18, 0.775, rear, 0.6, 0.4],
    [height - 0.1, 0.733, rear + 0.08, 0.43, 0.43],
  ], segments), glass)
  c.add(shell([
    [height - 0.15, 0.766, rear - 0.06, 0.54, 0.45],
    [height - 0.08, 0.747, rear + 0.01, 0.44, 0.43],
    [height - 0.03, 0.64, rear + 0.16, 0.29, 0.46],
    [height, 0, (rear + 0.54) / 2, (rear + 0.54) / 2, 1],
  ], segments))
  c.panel(0, 0.48, 2.199, 1.34, 0.24, 0.072, rubber, 0.045)
  if (fine) {
    for (const y of [0.44, 0.5, 0.56]) c.panel(0, y, 2.24, 1.1, 0.013, 0.012, alloy, 0)
    c.panel(0, 0.55, 2.263, 0.46, 0.14, 0.025, '#275c99')
    c.panel(0, 0.59, -2.217, 0.46, 0.14, 0.025, '#295588')
    c.panel(0, 0.747, -2.192, 0.81, 0.023, 0.025, alloy)
    c.panel(0, 0.269, -2.138, 1.45, 0.09, 0.063, rubber)
    c.panel(0, 0.231, 0, 1.54, 0.049, 3.95, rubber, 0)
  }
  for (const s of [-1, 1]) {
    c.oval(s * 0.933, 1.06, 0.79, 0.151, 0.072, 0.105)
    c.panel(s * 0.55, 0.732, 2.158, 0.45, 0.112, 0.087, white, 0.035, 0, s * 0.19)
    c.panel(s * 0.58, 0.768, -2.144, 0.53, 0.123, 0.105, red, 0.036, 0, -s * 0.21)
    if (fine) {
      c.oval(s * 0.947, 1.058, 0.731, 0.122, 0.052, 0.052, glass)
      c.panel(s * 0.906, 0.326, 0, 0.046, 0.11, 2.25, rubber)
      c.panel(s * 0.755, 0.421, 2.136, 0.138, 0.045, 0.04, white, 0.015, 0, s * 0.41)
      c.tube([[s * 0.83, 0.955, -1.45], [s * 0.89, 0.958, -0.3], [s * 0.85, 0.955, 0.97]], 0.012, alloy)
      if (wagon) c.tube([[s * 0.58, 1.526, -1.39], [s * 0.58, 1.59, -1.16],
        [s * 0.58, 1.59, 0.06], [s * 0.58, 1.53, 0.23]], 0.021, '#77818a')
    }
    for (const [start, end] of [[-1.06, wagon ? -0.95 : -0.78], [-0.12, -0.14], [0.94, 0.29]]) {
      const inset = start > 0 ? 0.039 : 0
      c.tube([[s * (0.875 - inset), 0.95, start], [s * (0.829 - inset), (height + 0.85) / 2, (start + end) / 2],
        [s * (0.746 - inset), height - 0.136, end]], 0.03, '#1d2328', fine ? 5 : 2)
    }
    for (const side of [-1, 1]) {
      const z = 1.405 * side
      c.wheel(s * 0.872, z, 0.333, 0.204, wagon ? 7 : 5)
      if (!fine) continue
      c.panel(s * 0.93, 0.812, side * 0.535 - 0.37, 0.029, 0.04, 0.177, alloy)
      c.tube(Array.from({length: 11}, (_, j) => {
        const a = Math.PI * j / 10
        return [s * (0.909 + 0.018 * Math.sin(a)), 0.33 + 0.37 * Math.sin(a), z + 0.37 * Math.cos(a)]
      }), 0.021, '#34383c', 15)
    }
  }
  return c.finish()
}

export const vehicleGeometry = carParts(false, true)
const saloon = { near: vehicleGeometry, far: carParts(false, false) }
const crossover = { near: carParts(true, true), far: carParts(true, false) }

export function ParkedCars({ cars, isNight, enableLighting = false, style = 'mixed' }: {
  cars: Vehicle[]
  isNight: boolean
  enableLighting?: boolean
  style?: 'mixed' | 'saloon' | 'wagon'
}) {
  const groups = useMemo(() => {
    const sedans: Vehicle[] = [], wagons: Vehicle[] = []
    cars.forEach((car, i) => {
      const suv = style === 'wagon' || (style === 'mixed' && (i * 7 + Math.round(car.x + car.z)) % 3 !== 0)
      if (suv) wagons.push(car)
      else sedans.push(car)
    })
    return [sedans, wagons]
  }, [cars, style])
  return (
    <>
      {[saloon, crossover].map((model, index) => groups[index].length > 0 && (
        <VehicleBatch key={index} items={groups[index]} model={model} night={isNight}
          polish={enableLighting} lengthVariation={style === 'saloon' ? 0 : 0.039} />
      ))}
    </>
  )
}
