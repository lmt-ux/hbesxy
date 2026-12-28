import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const webRoot = path.resolve(import.meta.dirname, '..')
const pbrSrc = path.join(webRoot, 'public', 'assets', 'pbr')
const archWallSrc = path.join(webRoot, 'public', 'assets', 'architecture', 'materials', 'beige_wall_001')
const lawnSrc = path.join(webRoot, 'public', 'assets', 'summer', 'lawn')
const outRoot = path.join(webRoot, 'public', 'assets', 'pbr-1k')

async function convertFile(srcPath, dstPath, size, quality) {
  if (!fs.existsSync(srcPath)) return 0
  fs.mkdirSync(path.dirname(dstPath), { recursive: true })
  await sharp(srcPath)
    .resize(size, size, { fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })
    .jpeg({ quality, mozjpeg: true })
    .toFile(dstPath)
  return fs.statSync(dstPath).size
}

async function main() {
  const jobs = []
  for (const id of fs.readdirSync(pbrSrc)) {
    const dir = path.join(pbrSrc, id)
    if (!fs.statSync(dir).isDirectory()) continue
    const actualSrc = id === 'beige_wall_001' ? archWallSrc : dir
    const dstDir = path.join(outRoot, id)
    if (id === 'grass_ground') {
      jobs.push([path.join(lawnSrc, 'Color.jpg'), path.join(dstDir, 'diffuse.jpg'), 1024, 86])
      jobs.push([path.join(lawnSrc, 'NormalGL.jpg'), path.join(dstDir, 'nor_gl.jpg'), 1024, 92])
      jobs.push([path.join(lawnSrc, 'Roughness.jpg'), path.join(dstDir, 'rough.jpg'), 512, 85])
      jobs.push([path.join(lawnSrc, 'AO.jpg'), path.join(dstDir, 'ao.jpg'), 512, 85])
    } else {
      jobs.push([path.join(actualSrc, 'diffuse.jpg'), path.join(dstDir, 'diffuse.jpg'), 1024, 86])
      jobs.push([path.join(actualSrc, 'nor_gl.jpg'), path.join(dstDir, 'nor_gl.jpg'), 1024, 92])
      jobs.push([path.join(actualSrc, 'rough.jpg'), path.join(dstDir, 'rough.jpg'), 512, 85])
      jobs.push([path.join(actualSrc, 'ao.jpg'), path.join(dstDir, 'ao.jpg'), 512, 85])
    }
  }

  let totalBytes = 0
  let count = 0
  // Process in small concurrent batches to avoid memory spikes
  const BATCH = 6
  for (let i = 0; i < jobs.length; i += BATCH) {
    const chunk = jobs.slice(i, i + BATCH)
    const sizes = await Promise.all(chunk.map(([s, d, sz, q]) => convertFile(s, d, sz, q)))
    for (const sz of sizes) {
      if (sz > 0) {
        totalBytes += sz
        count++
      }
    }
  }
  console.log(`Generated ${count} optimized PBR textures in public/assets/pbr-1k (${(totalBytes / 1048576).toFixed(2)} MB total on disk)`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
