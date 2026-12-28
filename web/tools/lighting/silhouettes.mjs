// Index-only LODs for static trunks. Preserve GLB materials,
// UVs and normal attributes. The full meshes stay available for close views.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptSimplifier } from 'meshoptimizer'
import fs from 'node:fs'

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
await MeshoptSimplifier.ready
const groups = {}
const data = []
for (const id of ['avenue', 'garden', 'lakeside']) {
  const path = 'public/assets/summer/' + id + '.glb'
  const doc = await io.read(path)
  const root = doc.getRoot()
  const mesh = root
        .listNodes()
        .find((n) => n.getName() === 'Bark')
        .getMesh()
  const prim = mesh.listPrimitives()[0]
  const attr = prim.getAttribute('POSITION')
  const position = new Float32Array(attr.getCount() * 3)
  const tmp = [0, 0, 0]
  for (let i = 0; i < attr.getCount(); i++) position.set(attr.getElement(i, tmp), i * 3)
  const source = Uint32Array.from(prim.getIndices().getArray())
  const [lod, error] = MeshoptSimplifier.simplify(
    source,
    position,
    3,
    Math.ceil((source.length * 0.24) / 3) * 3,
    0.012,
    ['Prune', 'Permissive'],
  )
  if (!lod.length || lod.length >= source.length) throw Error('No reduction for ' + id)
  groups[id] = { start: data.length, count: lod.length, full: source.length, points: attr.getCount() }
  for (const i of lod) data.push(i)
  console.log(id, source.length / 3, lod.length / 3, error)
}
fs.writeFileSync('public/assets/summer/structure-lod.bin', Buffer.from(Uint32Array.from(data).buffer))
fs.writeFileSync('src/engine/performance/structureRanges.json', JSON.stringify(groups, null, 2) + '\n')
