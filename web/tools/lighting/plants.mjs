// Offline index-only LOD. Reuse the original vertex attributes, UVs and materials.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptSimplifier } from 'meshoptimizer'
import fs from 'node:fs'
import path from 'node:path'
await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const root = 'public/assets/summer'
const ranges = {}
const indices = []
for (const dir of ['', 'models']) {
  for (const file of fs.readdirSync(path.join(root, dir)).sort()) {
    if (!file.endsWith('.glb') || /^(garden|avenue|lakeside|fir_low|pine_low)/.test(file)) continue
    const doc = await io.read(path.join(root, dir, file))
    const name = file.slice(0, -4)
    const groups = []
    let base = 0,
      full = 0
    for (const mesh of doc.getRoot().listMeshes())
      for (const prim of mesh.listPrimitives()) {
        const p = prim.getAttribute('POSITION')
        const pos = new Float32Array(p.getCount() * 3)
        const point = [0, 0, 0]
        for (let i = 0; i < p.getCount(); i++) pos.set(p.getElement(i, point), i * 3)
        const source = Uint32Array.from(prim.getIndices().getArray())
        const [lod] = MeshoptSimplifier.simplify(
          source,
          pos,
          3,
          Math.ceil((source.length * 0.18) / 3) * 3,
          0.032,
          ['Prune', 'Permissive'],
        )
        if (lod.length < 3 || base + p.getCount() > 65535) throw new Error(file)
        groups.push([indices.length, lod.length, source.length, p.getCount()])
        for (const i of lod) indices.push(i + base)
        full += source.length
        base += p.getCount()
      }
    console.log(
      name,
      full / 3,
      groups.reduce((n, g) => n + g[1] / 3, 0),
    )
    ranges[name] = groups
  }
}
fs.writeFileSync(root + '/plant-lod.bin', Buffer.from(Uint16Array.from(indices).buffer))
fs.writeFileSync('src/engine/schoolKit/plantLodRanges.json', JSON.stringify(ranges, null, 2) + '\n')
