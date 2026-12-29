import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { BackSide, Uniform, Vector3 } from 'three'
import { ATMOSPHERE_PRESETS } from '../../config/campusConfig'
import type { TimeOfDay } from '../../domain/scene'
import { CLOUD_UV, useLightingAtlas } from '../../engine/shaderPack/cloudTexture'
import { bakedLight } from '../../engine/shaderPack/localLighting'
import { GLSL_CORE } from '../../engine/shaderPack/glslCore'
import { useShaderPackStore } from '../../engine/shaderPack/shaderPackStore'
import { SKY_RADIANCE_GLSL, createSkyUniforms } from './atmosphere/skyModel'

const vertexShader = /* glsl */ `
varying vec3 vRayDir;
void main() {
  vRayDir = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = p.xyww;
}`

// One packed cloud field drives both the sky and the shadow on campus.
const fragmentShader = /* glsl */ `
${GLSL_CORE}
uniform sampler2D uCloudField;
${CLOUD_UV}
${SKY_RADIANCE_GLSL}
uniform float uTime;
uniform float uOpacity;
uniform float uDiscPower;
uniform float uLinearOutput;
varying vec3 vRayDir;

void main() {
  vec3 dir = safeNormalize(vRayDir);
  vec3 col = skyRadiance(dir, uDiscPower);
  if (dir.y > .01 && uOpacity > .001) {
    // Explicit mip avoids the longitude seam from implicit UV derivatives.
    vec3 field = textureLod(uCloudField, cloudUV(cameraPosition,dir,uTime), .22).rgb;
    col = cloudRadiance(col,field,dir,uSunDir,uOpacity);
  }
  gl_FragColor = vec4(softClampHDR(col, 9.5), 1.0);
  if (uLinearOutput < 0.5) {
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
}`

export function SummerSky({
  timeOfDay,
  linearOutput = true,
}: {
  timeOfDay: TimeOfDay
  linearOutput?: boolean
}) {
  const cloudOpacity = useShaderPackStore(s => s.lighting.clouds / 100)
  const preset = useShaderPackStore(s => s.atmosphere)
  const sunGain = useShaderPackStore(s => s.sunGain)
  const cloud = useLightingAtlas()

  const uniforms = useMemo(
    () => ({
      uCloudField: new Uniform(cloud),
      ...createSkyUniforms(ATMOSPHERE_PRESETS.day, new Vector3()),
      uTime: bakedLight.uCloudTime,
      uOpacity: bakedLight.uCloudOpacity,
      uDiscPower: new Uniform(1),
      uLinearOutput: new Uniform(linearOutput ? 1 : 0),
    }),
    [cloud],
  )

  useEffect(() => {
    uniforms.uDiscPower.value = sunGain
    uniforms.uHorizon.value.set(...preset.sky.horizon)
    uniforms.uZenith.value.set(...preset.sky.zenith)
    uniforms.uSunGlow.value.set(...preset.sky.glow)
    uniforms.uHorizonBand.value.set(...preset.sky.band)
    uniforms.uSunDir.value.set(...preset.sunPos).normalize()
    uniforms.uLinearOutput.value = linearOutput ? 1 : 0

    uniforms.uOpacity.value = cloudOpacity
  }, [uniforms, timeOfDay, linearOutput, cloudOpacity, preset, sunGain])

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime
  })

  return (
    <mesh frustumCulled={false} renderOrder={890} raycast={() => {}}>
      <sphereGeometry args={[1, 40, 20]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  )
}
