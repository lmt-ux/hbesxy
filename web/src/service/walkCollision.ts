import type { Footprint } from '../config/sitePlan'
import type { AABB } from '../domain/camera'
import { CAMERA_CONFIG } from '../config/campusConfig'

export type Solid = { area: Footprint; base: number; height: number; shape?:'circle' }
type Placed = Solid & { cos: number; sin: number; radius: number; top: number }
type Grid<T> = Map<number, Set<T>>
const cells = new WeakMap<AABB[], Grid<AABB>>()
const furniture: Grid<Placed> = new Map()
// Identical planned and visual entities may be mounted by independent
// components. Share their grid object with a reference count instead of
// deleting the remaining collision when one component unmounts.
type Registered={obj:Placed;ids:number[];refs:number;id:string}
const solidRefs=new Map<string,Registered>()
const tile = (v: number) => Math.floor(v / 6)
const key = (i: number, j: number) => i * 4096 + j
function insert<T>(grid: Grid<T>, obj: T, rect: AABB) {
  const keys: number[] = []
  for (let i = tile(rect.minX); i <= tile(rect.maxX); i++)
    for (let j = tile(rect.minZ); j <= tile(rect.maxZ); j++) {
      const id = key(i, j)
      const bucket = grid.get(id) ?? new Set<T>()
      bucket.add(obj)
      grid.set(id, bucket)
      keys.push(id)
    }
  return keys
}

// Register only mounted geometry. Rebuilding a kit or switching scenes must
// remove the old objects, including during React's StrictMode remount.
export function registerSolids(parts: Solid[], fromModel = false) {
  const registered = parts.flatMap(part => {
    const [x, z, w, d, angle = 0] = part.area
    if(![x,z,w,d,angle,part.base,part.height].every(Number.isFinite)||w<=0||d<=0||part.height<=0)return []
    const heading=((angle%Math.PI)+Math.PI)%Math.PI
    const id=[fromModel?1:0,part.shape==='circle'?1:0,...[x,z,w,d,heading,part.base,part.height].map(v=>Math.round(v*1e6))].join(':')
    const existing=solidRefs.get(id)
    if(existing){existing.refs++;return [existing]}
    // A short radius for the mesh layer keeps the body from reaching
    // through a tread to the next riser. Planned obstacles retain 25 cm.
    const obj = { ...part, radius: fromModel ? 0.18 : 0.25,
      top: part.base + part.height - (fromModel ? 0.33 : 0),
      cos: Math.cos(angle), sin: Math.sin(angle) }
    const rx = (Math.abs(obj.cos) * w + Math.abs(obj.sin) * d) / 2 + 0.25
    const rz = (Math.abs(obj.sin) * w + Math.abs(obj.cos) * d) / 2 + 0.25
    const item:Registered={obj,ids:insert(furniture,obj,{minX:x-rx,maxX:x+rx,minZ:z-rz,maxZ:z+rz}),refs:1,id}
    solidRefs.set(id,item);return [item]
  })
  let released=false
  return () => {
    if(released)return
    released=true
    for(const item of registered){
      if(--item.refs>0)continue
      solidRefs.delete(item.id)
      for(const id of item.ids){
        const bucket=furniture.get(id)
        bucket?.delete(item.obj)
        if(!bucket?.size)furniture.delete(id)
      }
    }
  }
}

export function blocked(x: number, z: number, foot: number, boxes: AABB[]) {
  let grid = cells.get(boxes)
  if (!grid) {
    grid = new Map()
    for (const box of boxes) insert(grid, box, box)
    cells.set(boxes, grid)
  }
  const id = key(tile(x), tile(z))
  const walls = grid.get(id)
  if (walls) for (const b of walls)
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return true

  const items = furniture.get(id)
  if (items) for (const { area, base, top, radius, cos, sin, shape } of items) {
    if (foot >= top || foot + CAMERA_CONFIG.eyeHeight < base) continue
    // Transform into local coordinates, with a round clearance at each corner.
    const dx = x - area[0], dz = z - area[1]
    if(shape==='circle'){
      if(Math.hypot(dx,dz)<Math.max(area[2],area[3])/2+radius)return true
      continue
    }
    const u = Math.max(0, Math.abs(dx * cos - dz * sin) - area[2] / 2)
    const v = Math.max(0, Math.abs(dx * sin + dz * cos) - area[3] / 2)
    if (u * u + v * v < radius * radius) return true
  }
  return false
}

type Floor = (x: number, z: number, eye: number) => number
export type CollisionLayers = AABB[] | ((eye: number)=>AABB[])
// Test the complete displacement, not just its endpoint. A blocked axis can
// slide along a railing without pushing the player through an adjacent wall.
export function walkMoveWithFoot(x: number, z: number, dx: number, dz: number, eye: number,
  boxes: CollisionLayers, sample: Floor): [number, number, number] {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.09))
  const { minX, maxX, minZ, maxZ } = CAMERA_CONFIG
  let foot = sample(x, z, eye)
  const tryMove = (nx: number, nz: number) => {
    if (nx < minX || nx > maxX || nz < minZ || nz > maxZ) return
    // Use the accepted foot for the next tread/level, not the frame-start eye.
    const next = sample(nx,nz,foot+CAMERA_CONFIG.eyeHeight)
    if(!Number.isFinite(next)||Math.abs(next-foot)>0.32)return
    const layer=typeof boxes==='function'?boxes(next+CAMERA_CONFIG.eyeHeight):boxes
    if(blocked(nx,nz,next,layer))return
    x = nx
    z = nz
    foot = next
  }
  for (let i = 0; i < steps; i++) {
    if (dx) tryMove(x + dx / steps, z)
    if (dz) tryMove(x, z + dz / steps)
  }
  return [x,z,foot]
}
// Keep the original x/z-only API for existing callers and tests.
export function walkMove(x:number,z:number,dx:number,dz:number,eye:number,boxes:CollisionLayers,sample:Floor):[number,number]{
  const [u,v]=walkMoveWithFoot(x,z,dx,dz,eye,boxes,sample);return [u,v]
}
