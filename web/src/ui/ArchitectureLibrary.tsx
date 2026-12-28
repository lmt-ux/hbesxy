import { Suspense, useEffect, useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Bounds, Environment, OrbitControls, useGLTF } from '@react-three/drei'
import { Box3, Mesh, Vector3 } from 'three'
type Asset = { id: string; name: string; url: string; parts?: string[]; source: string; resolution: string }
function Part({ asset, part }: { asset: Asset; part: string }) {
  const { scene } = useGLTF(asset.url)
  const object = useMemo(() => {
    const source = part ? scene.getObjectByName(part) : scene
    const clone = (source ?? scene).clone(true)
    clone.traverse((o) => {
      if (o instanceof Mesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    clone.updateMatrixWorld(true)
    const center = new Box3().setFromObject(clone).getCenter(new Vector3())
    clone.position.sub(center)
    return clone
  }, [scene, part])
  return (
    <Bounds fit clip observe margin={1.3}>
      <primitive object={object} />
    </Bounds>
  )
}
export default function ArchitectureLibrary() {
  const [list, setList] = useState<Asset[]>([]),
    [index, setIndex] = useState(0),
    [part, setPart] = useState('')
  useEffect(() => {
    fetch('/assets/architecture/manifest.json')
      .then((r) => r.json())
      .then((data: Asset[]) => setList(data.filter((a) => a.parts?.length)))
  }, [])
  const asset = list[index]
  return (
    <main
      style={{
        height: '100vh',
        background: '#e9e7e2',
        color: '#303735',
        fontFamily: 'sans-serif',
        display: 'grid',
        gridTemplateRows: 'auto 1fr',
      }}
    >
      <div style={{ padding: '18px 24px', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <strong>建筑构件库</strong>
        <select
          aria-label="构件套装"
          value={index}
          onChange={(e) => {
            setIndex(+e.target.value)
            setPart('')
          }}
        >
          {list.map((a, i) => (
            <option key={a.id} value={i}>
              {a.name}
            </option>
          ))}
        </select>
        <select aria-label="单个构件" value={part} onChange={(e) => setPart(e.target.value)}>
          <option value="">整套构件</option>
          {asset?.parts?.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        {asset && (
          <a href={asset.source} target="_blank" rel="noreferrer">
            来源 · CC0 · {asset.resolution}
          </a>
        )}
        <a href="/">返回校园</a>
        <span>拖动旋转，滚轮缩放。按现场照片筛选后用于区域细化。</span>
      </div>
      <Canvas shadows camera={{ position: [6, 4, 8], fov: 45 }} dpr={[1, 1.5]}>
        <color attach="background" args={['#e9e7e2']} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 9, 5]} intensity={2.1} castShadow />
        <Suspense fallback={null}>
          <Environment files="/assets/hdri/campus_sky.hdr" environmentIntensity={0.6} />
          {asset && <Part asset={asset} part={part} />}
        </Suspense>
        <OrbitControls makeDefault />
      </Canvas>
    </main>
  )
}
