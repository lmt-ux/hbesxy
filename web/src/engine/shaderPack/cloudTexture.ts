import { Loader, RepeatWrapping, Texture, TextureLoader, type WebGLRenderer } from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { useLoader, useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import { bakedLight } from './localLighting'
export { CLOUD_UV } from './localLighting'

const path = '/assets/light/'
class AtlasLoader extends Loader<Texture> {
  decoder = new KTX2Loader().setTranscoderPath(path).setWorkerLimit(2)
  configure(gl: WebGLRenderer) {
    this.decoder.detectSupport(gl)
  }
  load(
    name: string,
    done: (t: Texture) => void,
    progress?: (e: ProgressEvent) => void,
    fail?: (err: unknown) => void,
  ) {
    const ready = (t: Texture) => {
      t.flipY = false
      if (name !== 'irradiance') t.wrapS = RepeatWrapping
      done(t)
    }
    this.decoder.load(path + name + '.ktx2', ready, progress, () => {
      new TextureLoader().load(path + name + '.png', ready, progress, fail)
    })
  }
}
export function useLightingAtlas() {
  const gl = useThree((s) => s.gl)
  const [cloud, field, local] = useLoader(AtlasLoader, ['cumulus', 'irradiance', 'local'], (loader) =>
    loader.configure(gl),
  )
  useLayoutEffect(() => {
    bakedLight.uBakedStrength.value = 1
    bakedLight.uGroundLight.value = field
    bakedLight.uLocalAtlas.value = local
    bakedLight.uCloudField.value = cloud
  }, [field, local, cloud])
  return cloud
}
