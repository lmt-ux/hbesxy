// Fetch, optimize and license-record CC0 assets from Poly Haven.
// Usage: node tools/fetch-assets.mjs [hdri|textures|models|all] [name...]
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public', 'assets')
const cacheDir = path.join(root, 'tools', '.cache', 'polyhaven')
const bin = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'gltf-transform.cmd' : 'gltf-transform')
const API = 'https://api.polyhaven.com/files/'
const UA = { 'User-Agent': 'hbesxy-campus-asset-fetcher/1.0' }

const HDRIS = [
  { id: 'qwantani_noon_puresky', out: 'summer_day', res: '4k', use: 'day' },
  { id: 'qwantani_sunset_puresky', out: 'summer_sunset', res: '4k', use: 'sunset' },
  { id: 'qwantani_night_puresky', out: 'summer_night', res: '4k', use: 'night' },
  { id: 'kloofendal_overcast_puresky', out: 'summer_overcast', res: '2k', use: 'overcast' },
]

// out ids become PbrMaterialId candidates. Hero surfaces get 2K maps.
const TEXTURES = [
  { id: 'grass_path_2', out: 'grass_worn', res: '2k', use: 'trodden lawn edge / worn lawn' },
  { id: 'red_dirt_mud_01', out: 'red_earth', res: '2k', use: 'Enshi red clay embankment / driving school' },
  { id: 'concrete_pavers_03', out: 'concrete_pavers', res: '2k', use: 'sidewalk concrete pavers' },
  { id: 'grey_roof_tiles', out: 'grey_roof_tiles', res: '2k', use: 'blue-grey ceramic roof tiles' },
  { id: 'leafy_grass', out: 'leafy_grass', res: '1k', use: 'woodland understorey' },
  { id: 'sparse_grass', out: 'sparse_grass', res: '1k', use: 'verge sparse grass' },
  { id: 'brown_mud_02', out: 'brown_mud', res: '1k', use: 'bare soil' },
  { id: 'pebble_ground_01', out: 'pebble_ground', res: '1k', use: 'lake shallow bed' },
  { id: 'rocky_gravel', out: 'rocky_gravel', res: '1k', use: 'shore gravel' },
  { id: 'yellow_flower_mulch', out: 'flower_mulch', res: '1k', use: 'flower bed mulch' },
  { id: 'forest_floor', out: 'forest_floor', res: '1k', use: 'grove floor' },
  { id: 'large_square_pattern_01', out: 'large_square_paving', res: '1k', use: 'plaza slabs' },
  { id: 'stone_tiles_03', out: 'stone_tiles', res: '1k', use: 'granite plaza' },
  { id: 'red_slate_roof_tiles_01', out: 'red_slate_roof', res: '1k', use: 'accent roof' },
  { id: 'dirty_concrete', out: 'dirty_concrete', res: '1k', use: 'retaining walls / curb' },
  { id: 'mossy_cobblestone', out: 'mossy_cobblestone', res: '1k', use: 'lake path edging' },
  { id: 'bark_platanus', out: 'bark_platanus', res: '1k', use: 'plane tree bark' },
  { id: 'japanese_camphor_bark', out: 'bark_camphor', res: '1k', use: 'camphor bark' },
  { id: 'japanese_sycamore', out: 'bark_sycamore', res: '1k', use: 'sycamore bark' },
]

const MODELS = [
  { id: 'pine_sapling_small', out: 'pine_low', ratio: 0.006, tex: 512, use: 'hillside pine forest clump' },
  { id: 'fir_sapling', out: 'fir_low', ratio: 0.006, tex: 512, use: 'hillside fir forest clump' },
  { id: 'shrub_03', out: 'shrub_03', ratio: 0.6, tex: 512, use: 'low shrub' },
  { id: 'shrub_04', out: 'shrub_04', ratio: 0.6, tex: 512, use: 'low shrub' },
  { id: 'fern_02', out: 'fern_02', ratio: 0.7, tex: 512, use: 'shade fern' },
  { id: 'dandelion_01', out: 'dandelion_01', ratio: 0.5, tex: 512, use: 'meadow flower' },
  { id: 'flower_gazania', out: 'flower_gazania', ratio: 0.5, tex: 512, use: 'flower border' },
  { id: 'flower_ursinia', out: 'flower_ursinia', ratio: 0.5, tex: 512, use: 'flower border' },
  { id: 'nettle_plant', out: 'nettle_plant', ratio: 0.5, tex: 512, use: 'understorey plant' },
  { id: 'celandine_01', out: 'celandine_01', ratio: 0.06, tex: 512, use: 'spring groundcover clumps' },
  { id: 'grass_medium_02', out: 'grass_medium_02', ratio: 0.08, tex: 512, use: 'ornamental grass clump' },
]

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const md5 = (file) => crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex')

async function api(id) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(API + id, { headers: UA })
      if (!res.ok) throw new Error(`API ${id} ${res.status}`)
      return await res.json()
    } catch (err) {
      if (attempt === 2) throw err
      await new Promise((r) => setTimeout(r, 900 * (attempt + 1)))
    }
  }
}

async function download(url, dest, expect) {
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  if (fs.existsSync(dest)) {
    const okSize = !expect?.size || fs.statSync(dest).size === expect.size
    const okHash = !expect?.md5 || md5(dest) === expect.md5
    if (okSize && okHash) return dest
    fs.rmSync(dest, { force: true })
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { headers: UA })
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      const tmp = dest + '.part'
      fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()))
      if (expect?.size && fs.statSync(tmp).size !== expect.size) throw new Error(`size mismatch ${url}`)
      if (expect?.md5 && md5(tmp) !== expect.md5) throw new Error(`md5 mismatch ${url}`)
      fs.renameSync(tmp, dest)
      return dest
    } catch (err) {
      if (attempt === 3) throw err
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)))
    }
  }
}

const errors = []
async function task(label, fn) {
  try {
    const info = await fn()
    console.log('ok', label, info ?? '')
  } catch (err) {
    errors.push(label + ': ' + err.message)
    console.error('FAIL', label, err.message)
  }
}

async function fetchHdri(item) {
  const files = await api(item.id)
  const entry = files?.hdri?.[item.res]?.hdr
  if (!entry) throw new Error('no hdr ' + item.res)
  const outDir = path.join(publicDir, 'hdri')
  const dest = path.join(outDir, item.out + '.hdr')
  await download(entry.url, dest, entry)
  const sourceFile = path.join(outDir, 'sources.json')
  const meta = fs.existsSync(sourceFile) ? JSON.parse(fs.readFileSync(sourceFile, 'utf8')) : {}
  meta[item.out] = {
    file: item.out + '.hdr',
    polyhavenId: item.id,
    source: `https://polyhaven.com/a/${item.id}`,
    resolution: item.res,
    license: 'CC0-1.0',
    sha256: sha(dest),
    bytes: fs.statSync(dest).size,
    use: item.use,
  }
  fs.writeFileSync(sourceFile, JSON.stringify(meta, null, 2) + '\n')
  return `${(fs.statSync(dest).size / 1e6).toFixed(1)}MB`
}

async function fetchTexture(item) {
  const files = await api(item.id)
  const pick = (map) => {
    const entry = files?.[map]?.[item.res]?.jpg || files?.[map]?.[item.res]?.png
    if (!entry) throw new Error(`missing ${map} ${item.res}`)
    return entry
  }
  const maps = { diffuse: pick('Diffuse'), nor_gl: pick('nor_gl'), rough: pick('Rough') }
  const outDir = path.join(publicDir, 'pbr', item.out)
  let bytes = 0
  for (const [name, entry] of Object.entries(maps)) {
    const dest = path.join(outDir, name + '.jpg')
    await download(entry.url, dest, entry)
    bytes += fs.statSync(dest).size
  }
  fs.writeFileSync(
    path.join(outDir, 'source.json'),
    JSON.stringify(
      {
        id: item.out,
        polyhavenId: item.id,
        source: `https://polyhaven.com/a/${item.id}`,
        license: 'CC0-1.0',
        resolution: item.res,
        maps: {
          diffuse: { url: maps.diffuse.url, md5: maps.diffuse.md5 },
          nor_gl: { url: maps.nor_gl.url, md5: maps.nor_gl.md5 },
          rough: { url: maps.rough.url, md5: maps.rough.md5 },
        },
        use: item.use,
      },
      null,
      2,
    ) + '\n',
  )
  return `${(bytes / 1e6).toFixed(1)}MB`
}

async function fetchModel(item) {
  const files = await api(item.id)
  const res = files?.gltf?.['1k']?.gltf ? '1k' : '2k'
  const entry = files?.gltf?.[res]?.gltf
  if (!entry) throw new Error('no gltf')
  const srcDir = path.join(cacheDir, item.id)
  fs.mkdirSync(srcDir, { recursive: true })
  const gltfPath = path.join(srcDir, path.basename(new URL(entry.url).pathname))
  await download(entry.url, gltfPath, entry)
  for (const [rel, inc] of Object.entries(entry.include || {})) {
    await download(inc.url, path.join(srcDir, rel), inc)
  }
  const outDir = path.join(publicDir, 'summer', 'models')
  fs.mkdirSync(outDir, { recursive: true })
  const outFile = path.join(outDir, item.out + '.glb')
  const args = [
    'optimize', gltfPath, outFile,
    '--simplify-ratio', String(item.ratio),
    '--simplify-error', '0.002',
    '--texture-size', String(item.tex),
    '--texture-compress', 'webp',
    '--compress', 'quantize',
    '--palette', 'false',
    '--instance', 'false',
  ]
  const run = spawnSync(bin, args, { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' })
  if (run.status !== 0) throw new Error((run.stderr || run.stdout || 'gltf-transform failed').slice(-600))
  const { deriveFoliageAlpha } = await import('./foliage-alpha.mjs')
  await deriveFoliageAlpha(outFile)
  // Triangle count for the budget manifest.
  const { NodeIO } = await import('@gltf-transform/core')
  const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions')
  const { MeshoptDecoder } = await import('meshoptimizer')
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
  const doc = await io.read(outFile)
  let tris = 0
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices()
      const pos = prim.getAttribute('POSITION')
      tris += (idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3
    }
  tris = Math.round(tris)
  const manifestFile = path.join(publicDir, 'summer', 'models', 'sources.json')
  const meta = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {}
  meta[item.out] = {
    file: item.out + '.glb',
    polyhavenId: item.id,
    source: `https://polyhaven.com/a/${item.id}`,
    license: 'CC0-1.0',
    simplifyRatio: item.ratio,
    triangles: tris,
    bytes: fs.statSync(outFile).size,
    sha256: sha(outFile),
    use: item.use,
  }
  fs.writeFileSync(manifestFile, JSON.stringify(meta, null, 2) + '\n')
  return `${tris} tris, ${(fs.statSync(outFile).size / 1e6).toFixed(2)}MB`
}

const [group = 'all', ...only] = process.argv.slice(2)
const pick = (list) => (only.length ? list.filter((i) => only.includes(i.id) || only.includes(i.out)) : list)
const jobs = []
if (group === 'all' || group === 'hdri') for (const item of pick(HDRIS)) jobs.push(() => task('hdri ' + item.out, () => fetchHdri(item)))
if (group === 'all' || group === 'textures') for (const item of pick(TEXTURES)) jobs.push(() => task('tex ' + item.out, () => fetchTexture(item)))
if (group === 'all' || group === 'models') for (const item of pick(MODELS)) jobs.push(() => task('model ' + item.out, () => fetchModel(item)))

const concurrency = 4
let cursor = 0
async function worker() {
  while (cursor < jobs.length) await jobs[cursor++]()
}
await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, worker))
if (errors.length) {
  console.error(`\n${errors.length} failed:\n` + errors.join('\n'))
  process.exit(1)
}
console.log('\nall assets fetched')
