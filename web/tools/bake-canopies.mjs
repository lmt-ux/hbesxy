// Run in the Vite development server from a blank, same-origin page.
// Bake three orthographic views of the actual summer models for distant stands.
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
export async function bake(id) {
  const gl = new T.WebGLRenderer({ alpha: true, antialias: true })
  gl.setSize(1152, 384)
  const { scene } = await new GLTFLoader().loadAsync('/assets/summer/' + id + '.glb')
  const box = new T.Box3().setFromObject(scene),
    s = box.getSize(new T.Vector3())
  const r = Math.max(s.x, s.z) * 0.59,
    h = box.max.y
  scene.traverse((o) => {
    if (o.isMesh)
      o.material = new T.MeshBasicMaterial({ map: o.material.map, side: T.DoubleSide, alphaTest: 0.4 })
  })
  const camera = new T.OrthographicCamera(-r, r, h / 2, -h / 2, 0.1, 60)
  gl.setScissorTest(true)
  for (let i = 0; i < 3; i++) {
    camera.position.set(i === 1 ? 20 : 0, i === 2 ? 20 : h / 2, i === 0 ? 20 : 0)
    if (i === 2) {
      camera.top = r
      camera.bottom = -r
      camera.up.set(0, 0, -1)
      camera.updateProjectionMatrix()
    }
    camera.lookAt(0, h / 2, 0)
    gl.setViewport(i * 384, 0, 384, 384)
    gl.setScissor(i * 384, 0, 384, 384)
    gl.render(scene, camera)
  }
  const data = gl.domElement.toDataURL('image/webp', 0.93)
  gl.dispose()
  return data
}
