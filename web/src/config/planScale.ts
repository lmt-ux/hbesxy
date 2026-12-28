// Horizontal photogrammetric estimate. On the aligned north-up images the
// roundabout to rows 1/6/10 measures 145/238/332 plan units. Local OSM X
// differences are about 175/289/402 m. Retain one scale so arcs stay circular.
export const metresPerUnit = 1.2
export type XYZ = [number, number, number]
export const world = ([x, y, z]: XYZ): XYZ => [x * metresPerUnit, y, z * metresPerUnit]
export const local = (m: number) => m / metresPerUnit
export const planScale: XYZ = [metresPerUnit, 1, metresPerUnit]
export const survey = { land: 389700, floorArea: 330400 } as const
