import { useMemo } from 'react'
import { MeshStandardMaterial, Vector2 } from 'three'
import { getPbrTextureSet } from '../../../service/pbrTextureService'
import { sunDirUniform, sunSssColorUniform, sunSssStrengthUniform } from '../../../engine/schoolKit/wind'

type Shader = Parameters<MeshStandardMaterial['onBeforeCompile']>[0]

const normalScale = new Vector2(0.88, 0.88)

/**
 * Multi-material Height-Blend Texture Splatting + Triplanar slope rock terrain
 * shader for the Enshi campus valley & mountain backdrop:
 * - Stays strictly within WebGL2's 16-texture-unit budget (only 3 extra samplers
 *   beyond standard PBR + 4 CSM shadow cascades) while blending real PBR
 *   `leafy_grass`, `red_earth`, and triplanar `rocky_gravel` on steep hillsides.
 * - Derives crisp bump slopes for red earth & karst rock via screen-space height
 *   derivatives (`dFdx/dFdy`) without loading duplicate 8K normal/disp maps.
 */
export function TerrainSurface() {
  const grass = useMemo(() => getPbrTextureSet('leafy_grass', 0.46, 0.46), [])
  const earth = useMemo(() => getPbrTextureSet('red_earth', 0.42, 0.42), [])
  const rock = useMemo(() => getPbrTextureSet('rocky_gravel', 0.24, 0.24), [])

  const shaderProps = useMemo(() => {
    const onBeforeCompile = (shader: Shader) => {
      shader.uniforms.uEarthMap = { value: earth.map }
      shader.uniforms.uRockMap = { value: rock.map }
      shader.uniforms.uGrassAo = { value: grass.aoMap }
      shader.uniforms.uSunDir = sunDirUniform
      shader.uniforms.uSssColor = sunSssColorUniform
      shader.uniforms.uSssStrength = sunSssStrengthUniform

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vTerrWorldP;\nvarying vec3 vTerrWorldN;',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
 vTerrWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;
 vTerrWorldN = normalize(mat3(modelMatrix) * objectNormal);`,
        )

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform sampler2D uEarthMap;
uniform sampler2D uRockMap;
uniform sampler2D uGrassAo;
uniform vec3 uSunDir;
uniform vec3 uSssColor;
uniform float uSssStrength;
varying vec3 vTerrWorldP;
varying vec3 vTerrWorldN;

float terrHash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float terrNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(terrHash(i), terrHash(i + vec2(1.0, 0.0)), f.x),
    mix(terrHash(i + vec2(0.0, 1.0)), terrHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
vec3 sampleTriplanar(sampler2D tex, vec3 wp, vec3 wn, float scale) {
  vec3 b = pow(abs(wn), vec3(4.0));
  b /= max(b.x + b.y + b.z, 0.0001);
  vec3 cx = texture2D(tex, wp.zy * scale).rgb;
  vec3 cy = texture2D(tex, wp.xz * scale).rgb;
  vec3 cz = texture2D(tex, wp.xy * scale).rgb;
  return cx * b.x + cy * b.y + cz * b.z;
}`,
        )
        .replace(
          '#include <map_fragment>',
          `
 vec3 tN = normalize(vTerrWorldN);
 vec2 tP = vTerrWorldP.xz;
 mat2 antiRot = mat2(0.819, -0.574, 0.574, 0.819);

 vec3 grassA = texture2D(map, vMapUv).rgb;
 vec3 grassB = texture2D(map, antiRot * vMapUv * 0.19 + vec2(0.37, 0.71)).rgb;
 vec3 grassRaw = mix(grassA, grassB, 0.28);
 float grassLum = dot(grassRaw, vec3(0.2126, 0.7152, 0.0722));
 float grassShade = mix(1.0, clamp(grassLum / 0.237, 0.48, 1.56), 0.86);
 vec3 grassChroma = clamp(grassRaw / max(grassLum, 0.001), 0.48, 1.52);

 float macroN = terrNoise(tP * 0.038);
 float medN = terrNoise(tP * 0.15 + vec2(8.3, 14.7));
 #if defined( USE_COLOR )
   float earthMask = smoothstep(0.04, 0.22, vColor.r - vColor.g);
   vec3 baseVert = vColor.rgb;
 #else
   float earthMask = 0.0;
   vec3 baseVert = vec3(0.35, 0.52, 0.24);
 #endif
 float slopeRock = (1.0 - smoothstep(0.62, 0.89, abs(tN.y))) * smoothstep(2.0, 14.0, vTerrWorldP.y);
 float rockMask = clamp(slopeRock * (0.72 + 0.45 * macroN), 0.0, 0.92);

 vec3 earthCol = mix(
   texture2D(uEarthMap, tP * 0.36).rgb,
   texture2D(uEarthMap, antiRot * tP * 0.09 + vec2(0.41, 0.19)).rgb,
   0.32
 );
 float earthLum = dot(earthCol, vec3(0.2126, 0.7152, 0.0722));
 vec3 rockCol = sampleTriplanar(uRockMap, vTerrWorldP, tN, 0.14);
 float rockLum = dot(rockCol, vec3(0.2126, 0.7152, 0.0722));

 // Height-blend weights using micro-relief luminance proxies (sharp natural transitions)
 float hGrass = clamp(grassLum / 0.28, 0.0, 1.0) * 0.6 + (1.0 - earthMask - rockMask * 0.7) * 0.65;
 float hEarth = clamp(earthLum / 0.16, 0.0, 1.0) * 0.6 + earthMask * 1.15;
 float hRock = clamp(rockLum / 0.12, 0.0, 1.0) * 0.6 + rockMask * 1.05;
 float hMax = max(hGrass, max(hEarth, hRock)) - 0.18;
 float wGrass = max(hGrass - hMax, 0.0001);
 float wEarth = max(hEarth - hMax, 0.0) * smoothstep(0.01, 0.14, earthMask);
 float wRock = max(hRock - hMax, 0.0) * smoothstep(0.02, 0.16, rockMask);
 float wSum = wGrass + wEarth + wRock;
 wGrass /= wSum;
 wEarth /= wSum;
 wRock /= wSum;

 vec3 earthLit = baseVert * mix(1.0, clamp(earthLum / 0.111, 0.45, 1.55), 0.88) * mix(vec3(1.0), clamp(earthCol / max(earthLum, 0.001), 0.55, 1.45), 0.42);
 vec3 rockLit = mix(vec3(0.24, 0.24, 0.22), vec3(0.42, 0.38, 0.32), macroN) * mix(1.0, clamp(rockLum / 0.072, 0.45, 1.65), 0.9);
 vec3 ecoTint = mix(vec3(0.78, 0.90, 0.85), vec3(1.22, 1.06, 0.82), smoothstep(0.28, 0.76, macroN * 0.65 + medN * 0.35));
 vec3 grassLit = baseVert * grassShade * mix(vec3(1.0), grassChroma, 0.34) * ecoTint * (0.86 + 0.24 * medN);

 diffuseColor.rgb = grassLit * wGrass + earthLit * wEarth + rockLit * wRock;
 float splatRelief = earthLum * wEarth * 5.0 + rockLum * wRock * 7.0;
 `,
        )
        .replace(
          '#include <color_fragment>',
          '// Vertex colour already integrated into multi-material height-blend splatting above.',
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 roughnessFactor = mix(0.86 + 0.12 * roughnessFactor, 0.92, wEarth);
 roughnessFactor = mix(roughnessFactor, 0.76, wRock);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
 if (wEarth + wRock > 0.02) {
   vec3 dPdx = dFdx(vTerrWorldP);
   vec3 dPdy = dFdy(vTerrWorldP);
   vec3 bumpGrad = normalize(dPdx + vec3(1e-5)) * dFdx(splatRelief) + normalize(dPdy + vec3(1e-5)) * dFdy(splatRelief);
   normal = normalize(normal - mat3(viewMatrix) * clamp(bumpGrad * 1.4, vec3(-0.45), vec3(0.45)));
 }`,
        )
        .replace(
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
 float terrAo = mix(1.0, texture2D(uGrassAo, vMapUv).r, 0.56);
 reflectedLight.indirectDiffuse *= terrAo;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `vec3 terrViewW = normalize(cameraPosition - vTerrWorldP);
 float terrGrazing = pow(clamp(1.0 - max(terrViewW.y, 0.0), 0.0001, 1.0), 3.2);
 float terrBack = pow(clamp(dot(terrViewW, -normalize(uSunDir)), 0.0001, 1.0), 2.4);
 outgoingLight += diffuseColor.rgb * (uSssColor * 0.65) * terrGrazing * (0.03 + 0.14 * terrBack) * uSssStrength * wGrass;
 #include <opaque_fragment>`,
        )
    }
    return {
      onBeforeCompile,
      customProgramCacheKey: () => 'campus-terrain-splat-v2',
    }
  }, [grass, earth, rock])

  return (
    <meshPhysicalMaterial
      map={grass.map}
      normalMap={grass.normalMap}
      normalScale={normalScale}
      roughnessMap={grass.roughnessMap}
      vertexColors
      roughness={0.94}
      metalness={0.0}
      envMapIntensity={0.34}
      onBeforeCompile={shaderProps.onBeforeCompile}
      customProgramCacheKey={shaderProps.customProgramCacheKey}
    />
  )
}
