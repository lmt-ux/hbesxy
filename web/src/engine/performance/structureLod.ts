import { useLoader } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, FileLoader, Loader } from 'three'
import ranges from './structureRanges.json'

class IndexLoader extends Loader<ArrayBuffer> {
  load(url: string, done: (value: ArrayBuffer) => void, progress?: (e: ProgressEvent) => void) {
    new FileLoader(this.manager).setResponseType('arraybuffer').load(
      url,
      (data) => done(data as ArrayBuffer),
      progress,
      () => done(new ArrayBuffer(0)),
    )
  }
}

export function useStructureIndices() {
  return useLoader(IndexLoader, '/assets/summer/structure-lod.bin')
}

const cached = new WeakMap<BufferGeometry, BufferGeometry>()

export function structureLod(geometry: BufferGeometry, id: string, data: ArrayBuffer) {
  const existing = cached.get(geometry)
  if (existing) return existing
  if (!Object.prototype.hasOwnProperty.call(ranges, id)) return geometry
  const { start, count, full, points } = ranges[id as keyof typeof ranges]
  if (
    geometry.index?.count !== full ||
    geometry.attributes.position.count !== points ||
    geometry.groups.length > 1 ||
    (start + count) * 4 > data.byteLength
  )
    return geometry
  const index = new Uint32Array(data, start * 4, count)
  if (index.some((i) => i >= points)) return geometry
  const reduced = new BufferGeometry()
  for (const [key, value] of Object.entries(geometry.attributes)) reduced.setAttribute(key, value)
  reduced.setIndex(new BufferAttribute(index, 1))
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  reduced.boundingSphere = geometry.boundingSphere!.clone()
  cached.set(geometry, reduced)
  return reduced
}
