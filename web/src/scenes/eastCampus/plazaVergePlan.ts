import type { Footprint, Point } from '../../config/sitePlan'

// Independently surveyed East Plaza furniture and the misplaced tree beside the north connecting walk.
export const plazaSeatXs=[404.35,414.65,424.95]
export const plazaSeatZ=-12.72
export const plazaWalkTree: Point=[455.2,-32.65]
export const plazaSeatObstacles: Footprint[]=plazaSeatXs.flatMap(x=>[
  [x,plazaSeatZ-1.27,3.18,.53], [x,plazaSeatZ+1.27,3.18,.53], [x,plazaSeatZ,.35,.35],
] as Footprint[])
