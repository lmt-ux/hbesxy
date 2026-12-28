// Poly Haven tree leaf diffuse maps are JPG atlases baked over black with no alpha.
// Derive a cutout mask from luminance so leaf cards discard the black background
// (alphaMode MASK + alphaTest) instead of rendering opaque dark quads.
// Usage: node tools/foliage-alpha.mjs [outName...]
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const FOLIAGE = /(^|_)(leaves?|twigs?|needles?|fronds?)$/i
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const modelsDir = path.join(root, 'public', 'assets', 'summer', 'models')

export async function deriveFoliageAlpha(glbPath) {
  const { NodeIO } = await import('@gltf-transform/core')
  const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions')
  const { MeshoptDecoder } = await import('meshoptimizer')
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
  const doc = await io.read(glbPath)
  let changed = false
  for (const mat of doc.getRoot().listMaterials()) {
    const name = mat.getName()
    if (!FOLIAGE.test(name)) continue
    const tex = mat.getBaseColorTexture()
    if (!tex) continue
    const { data, info } = await sharp(Buffer.from(tex.getImage()))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    const { width, height, channels } = info
    if (channels !== 4) continue
    const total = width * height
    const out = Buffer.from(data)
    let black = 0,
      r = 0,
      g = 0,
      b = 0,
      lit = 0
    for (let i = 0; i < total; i++) {
      const o = i * 4
      const R = data[o],
        G = data[o + 1],
        B = data[o + 2]
      const lum = 0.299 * R + 0.587 * G + 0.114 * B
      if (lum < 12) {
        black++
        out[o + 3] = 0
        continue
      }
      const t = Math.min(1, Math.max(0, (lum - 8) / 20))
      out[o + 3] = Math.round(255 * t * t * (3 - 2 * t))
      r += R
      g += G
      b += B
      lit++
    }
    if (black / total < 0.06) continue
    const webp = await sharp(out, { raw: { width, height, channels: 4 } })
      .webp({ quality: 86, alphaQuality: 88 })
      .toBuffer()
    tex.setImage(new Uint8Array(webp))
    tex.setMimeType('image/webp')
    mat.setAlphaMode('MASK')
    mat.setAlphaCutoff(0.42)
    changed = true
    console.log(
      `  ${path.basename(glbPath)} ${name}: cutout alpha, black ${((black / total) * 100).toFixed(0)}%, foliage avg sRGB ${(r / lit) | 0},${(g / lit) | 0},${(b / lit) | 0}`,
    )
  }
  if (changed) await io.write(glbPath, doc)
  return changed
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const only = process.argv.slice(2)
  const manifestFile = path.join(modelsDir, 'sources.json')
  const meta = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {}
  const files = fs
    .readdirSync(modelsDir)
    .filter((f) => f.endsWith('.glb') && (!only.length || only.includes(f.replace(/\.glb$/, ''))))
  for (const f of files) {
    const file = path.join(modelsDir, f)
    const before = fs.statSync(file).size
    if (!(await deriveFoliageAlpha(file))) continue
    const id = f.replace(/\.glb$/, '')
    if (meta[id]) {
      meta[id].bytes = fs.statSync(file).size
      meta[id].sha256 = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
      console.log(`  ${id}: ${(before / 1e6).toFixed(2)}MB -> ${(meta[id].bytes / 1e6).toFixed(2)}MB`)
    }
  }
  if (Object.keys(meta).length) fs.writeFileSync(manifestFile, JSON.stringify(meta, null, 2) + '\n')
}
