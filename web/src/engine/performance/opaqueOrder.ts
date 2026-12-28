import type { Material, WebGLRenderer } from 'three'
import type { RenderItem } from 'three/src/renderers/webgl/WebGLRenderLists.js'

// Preserve explicit group and draw layers. Within one opaque layer, avoid
// switching D3D programs for every building. Program handles are only a hint:
// before first use (or after restore) fall back to r169's material ordering.
export function opaqueOrder(gl: WebGLRenderer) {
  const program = (m: Material) => {
    const state = gl.properties.get(m) as { currentProgram?: { id: number } }
    return state.currentProgram?.id ?? -1
  }
  return (a: RenderItem, b: RenderItem) =>
    a.groupOrder - b.groupOrder ||
    a.renderOrder - b.renderOrder ||
    (a.material === b.material ? 0 : program(a.material) - program(b.material)) ||
    a.material.id - b.material.id ||
    a.z - b.z ||
    a.id - b.id
}
