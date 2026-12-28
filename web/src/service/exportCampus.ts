import {
  CanvasTexture,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
} from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

// Export editable geometry with native instances. Split instance colours into
// materials because Blender does not read the extension's custom _COLOR_0 field.
export async function exportCampus(root: Object3D) {
  const output = new Group()
  output.name = '湖北恩施学院_校园底稿'
  const materials = new Map<string, MeshStandardMaterial>()
  let meshes = 0,
    instances = 0
  function material(source: MeshStandardMaterial, tint = new Color(1, 1, 1)) {
    const color = (source.color?.clone() ?? new Color(1, 1, 1)).multiply(tint)
    const key = source.uuid + color.getHexString()
    if (!materials.has(key)) {
      const m = new MeshStandardMaterial({
        name: source.name || '校园材质_' + color.getHexString(),
        color,
        roughness: source.roughness ?? 0.8,
        metalness: source.metalness ?? 0,
        side: source.side,
        transparent: source.transparent,
        opacity: source.opacity,
        vertexColors: source.vertexColors,
      })
      // Shader-generated surfaces need a subsequent texture bake. Preserve their
      // calibrated base colour instead of exporting the uncorrected dark albedo.
      if (!source.userData.campusPbrId && source.map instanceof CanvasTexture) {
        m.map = source.map
      }
      if (source.emissive) {
        m.emissive.copy(source.emissive)
        m.emissiveIntensity = source.emissiveIntensity
      }
      materials.set(key, m)
    }
    return materials.get(key)!
  }
  function copy(source: Object3D): Object3D | null {
    if (!source.visible || source.type.includes('Light') || source.type.includes('Camera')) return null
    if ((source as Mesh).isMesh && !(source instanceof Mesh)) return null
    if (source instanceof Mesh) {
      if (!source.geometry.attributes.position?.count) return null
      const mats = Array.isArray(source.material) ? source.material : [source.material]
      if (source instanceof InstancedMesh && mats.length === 1) {
        const holder = new Group()
        holder.name = source.name || '实例构件_' + ++meshes
        holder.matrix.copy(source.matrix)
        holder.matrixAutoUpdate = false
        const bins = new Map<string, { tint: Color; matrices: Matrix4[] }>()
        for (let i = 0; i < source.count; i++) {
          const tint = new Color(1, 1, 1),
            matrix = new Matrix4()
          if (source.instanceColor) source.getColorAt(i, tint)
          source.getMatrixAt(i, matrix)
          if (Math.abs(matrix.determinant()) < 1e-12) continue
          const key = tint.getHexString()
          if (!bins.has(key)) bins.set(key, { tint, matrices: [] })
          bins.get(key)!.matrices.push(matrix)
          instances++
        }
        for (const [key, bin] of bins) {
          const mesh = new InstancedMesh(
            source.geometry,
            material(mats[0] as MeshStandardMaterial, bin.tint),
            bin.matrices.length,
          )
          mesh.name = holder.name + '_' + key
          bin.matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
          holder.add(mesh)
        }
        return holder
      }
      const converted = mats.map((m) => material(m as MeshStandardMaterial))
      const mesh = new Mesh(source.geometry, converted.length === 1 ? converted[0] : converted)
      mesh.name = source.name || '校园构件_' + ++meshes
      mesh.matrix.copy(source.matrix)
      mesh.matrixAutoUpdate = false
      return mesh
    }
    const group = new Group()
    group.name = source.name || source.type
    group.matrix.copy(source.matrix)
    group.matrixAutoUpdate = false
    for (const child of source.children) {
      const node = copy(child)
      if (node) group.add(node)
    }
    return group.children.length ? group : null
  }
  root.updateMatrixWorld(true)
  const model = copy(root)
  if (!model) throw new Error('校园场景尚未加载')
  output.add(model)
  console.info('CAMPUS_EXPORT_GEOMETRY', JSON.stringify({ meshes, instances, materials: materials.size }))
  const data = await new GLTFExporter().parseAsync(output, {
    binary: true,
    onlyVisible: true,
    maxTextureSize: 1024,
  })
  const blob = new Blob([data as ArrayBuffer], { type: 'model/gltf-binary' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'hbesxy-campus.glb'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
  materials.forEach((m) => m.dispose())
  return { meshes, instances, bytes: blob.size }
}
