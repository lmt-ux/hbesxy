import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const manifest = JSON.parse(await readFile(new URL('../runtime-assets.json', import.meta.url), 'utf8'))
const base = new URL('../public/', import.meta.url)
let errors = 0
for (const f of manifest.files) {
  try {
    const file = new URL(f.path, base)
    if (!file.href.startsWith(base.href)) throw Error('invalid path')
    let bytes = await readFile(file)
    // Git can write CRLF for tracked text on Windows. Only declared text accepts
    // that transformation; binary textures, models and WASM remain byte-exact.
    if (f.normalization === 'git-lf') {
      bytes = Buffer.from(bytes.toString('latin1').replace(/\r\n/g, '\n'), 'latin1')
    }
    if (bytes.length !== f.bytes || createHash('sha256').update(bytes).digest('hex') !== f.sha256)
      throw Error('mismatch')
  } catch { console.error('Missing or changed:', f.path); errors++ }
}
console.log(manifest.files.length + ' assets, ' + errors + ' errors')
process.exitCode = errors ? 1 : 0
