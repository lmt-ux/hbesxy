import type { MeshStandardMaterial } from 'three'
import { sunDirUniform, sunSssColorUniform, sunSssStrengthUniform } from '../schoolKit/wind'

type SurfaceShader = Parameters<MeshStandardMaterial['onBeforeCompile']>[0]

/**
 * Clean, organic campus lawn enhancement (zero white speckles):
 * - Smooth macro-scale ecological turf color shifts (rich lush green vs gently
 *   sun-warmed olive-green patches + subtle campus mower banding).
 * - Gentle backlit velvet grass sheen at grazing angles toward the sun.
 */
export function injectLawnShader(
  shader: Pick<SurfaceShader, 'vertexShader' | 'fragmentShader' | 'uniforms'>,
): void {
  shader.uniforms.uSunDir = sunDirUniform
  shader.uniforms.uSssColor = sunSssColorUniform
  shader.uniforms.uSssStrength = sunSssStrengthUniform

  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vLawnWorld;')
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 vec4 lawnWp = vec4(transformed, 1.0);
 #ifdef USE_INSTANCING
   lawnWp = instanceMatrix * lawnWp;
 #endif
 vLawnWorld = (modelMatrix * lawnWp).xyz;`,
    )

  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
 uniform vec3 uSunDir;
 uniform vec3 uSssColor;
 uniform float uSssStrength;
 varying vec3 vLawnWorld;
 float lawnHash(vec2 p) {
   vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
   q += dot(q, q.yzx + 33.33);
   return fract((q.x + q.y) * q.z);
 }
 float lawnNoise(vec2 p) {
   vec2 i = floor(p), f = fract(p);
   f = f * f * (3.0 - 2.0 * f);
   return mix(
     mix(lawnHash(i), lawnHash(i + vec2(1.0, 0.0)), f.x),
     mix(lawnHash(i + vec2(0.0, 1.0)), lawnHash(i + vec2(1.0, 1.0)), f.x),
     f.y
   );
 }`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
 // Break up the specular lobe over individual clusters of mown blades.
 normal = normalize(normal + mat3(viewMatrix) * vec3(lawnLean.x, 0.0, lawnLean.y));`,
    )
    .replace(
      '#include <opaque_fragment>',
      `// Subtle grazing-angle sunlit grass velvet sheen (never chalky or speckled)
 vec3 lawnViewW = normalize(cameraPosition - vLawnWorld);
 float lawnGrazing = pow(clamp(1.0 - lawnViewW.y, 0.0001, 1.0), 3.2);
 float lawnBack = pow(clamp(dot(lawnViewW, -normalize(uSunDir)), 0.0001, 1.0), 2.4);
 float meadow = 1.-smoothstep(80.,225.,length(cameraPosition-vLawnWorld));
 outgoingLight = totalDiffuse + totalSpecular * (.025+.15*meadow);
 // The direct term carries the same shadow visibility as the ground.
 outgoingLight += reflectedLight.directDiffuse * (uSssColor * meadow) * lawnGrazing * (.08 + .32 * lawnBack) * uSssStrength;
 #include <opaque_fragment>`,
    )
}

export const LAWN_ALBEDO_SNIPPET = `
 vec2 lawnP = vLawnWorld.xz;
 // Trace the colour map at successive blade heights. A clump rises
 // in front of the darker thatch at grazing angles. Keep the filtered
 // footprint constant across all samples to avoid oblique shimmer.
 vec3 lawnEye = normalize(cameraPosition - vLawnWorld);
 vec2 lawnDx = dFdx(lawnP), lawnDy = dFdy(lawnP);
 float lawnPixel = max(length(lawnDx), length(lawnDy));
 float lawnRelief = 1.0 - smoothstep(0.025, 0.16, lawnPixel);
 vec2 lawnLean = vec2(0.);
 if (lawnRelief > 0.001) {
   vec2 slope = lawnEye.xz / max(abs(lawnEye.y), 0.23);
   vec2 baseUV = lawnP * 0.69;
   vec2 tipOffset = slope * 0.025;
   float height = 0.0;
   for (int i=0; i<4; ++i) {
     float h = (float(i) + 0.5) / 4.0;
     vec3 rgb = textureGrad(map,baseUV + h * tipOffset,0.69*lawnDx,0.69*lawnDy).rgb;
     float cover = smoothstep(0.53,1.47,dot(rgb,vec3(.2126,.7152,.0722))/lawnMean);
     height = mix(height, h, smoothstep(h-0.16,h+0.03,cover));
   }
   float tuftDetail = lawnNoise(lawnP * 7.4 + vec2(8.8, 3.2));
   float thatch = smoothstep(0.2,0.73,height + (tuftDetail - 0.5) * 0.23);
   vec3 tipsTint = mix(vec3(0.69, 0.73, 0.64),vec3(1.34, 1.22, 1.06),thatch);
   diffuseColor.rgb *= mix(vec3(1.), tipsTint, lawnRelief);
   lawnLean = (vec2(tuftDetail, height)-0.5) * 0.37 * lawnRelief;
 }
 float lawnMacro = lawnNoise(lawnP * 0.045);
 float lawnMed = lawnNoise(lawnP * 0.16 + vec2(9.3, 14.1));
 vec3 lushTint = vec3(0.68, 0.88, 0.78);
 vec3 warmTint = vec3(1.24, 1.09, 0.76);
 vec3 ecoTint = mix(lushTint, warmTint, smoothstep(0.28, 0.76, lawnMacro * 0.68 + lawnMed * 0.32));
 float mowBand = 0.975 + 0.025 * sin((lawnP.x * 0.6 + lawnP.y * 0.8) * 1.15);
 float lawnPatch = lawnNoise(lawnP * 0.82 + vec2(12.5, 1.6));
 float tuft = lawnNoise(lawnP * 3.7);
 float tips = smoothstep(0.50, 0.80, lawnMed * 0.42 + lawnPatch * 0.41 + tuft * 0.17);
 float fadeTuft = 1.0 - smoothstep(22.0, 72.0, distance(vLawnWorld, cameraPosition));
 diffuseColor.rgb *= ecoTint * mowBand * (0.76 + 0.22 * lawnMed + 0.21 * lawnPatch);
 diffuseColor.rgb *= mix(vec3(1.0), vec3(1.36, 1.15, 0.84), tips * fadeTuft);
 float dryTuft = smoothstep(.66, .86, .45*lawnMacro+.35*lawnPatch+.20*tuft);
 diffuseColor.rgb *= mix(vec3(1.),vec3(1.30,1.09,.77),dryTuft*fadeTuft);
 // Distant Enshi forested mountains: break up smooth distant hillside shading with
 // multi-scale evergreen tree-canopy stipple & shaded gully/ridge micro-variation
 float hillMask = smoothstep(5.5, 22.0, vLawnWorld.y);
 if (hillMask > 0.005) {
   float canopyA = lawnNoise(lawnP * 0.11);
   float canopyB = lawnNoise(lawnP * 0.29 + vec2(17.4, 5.8));
   float canopyC = lawnNoise(lawnP * 0.62 + vec2(3.1, 23.7));
   float ridgeBand = lawnNoise(lawnP * 0.028 + vec2(11.2, 7.9));
   float woods = canopyA * 0.42 + canopyB * 0.36 + canopyC * 0.22;
   vec3 deepPine = vec3(0.56, 0.72, 0.62);
   vec3 sunlitCrown = vec3(1.18, 1.12, 0.82);
   vec3 forestTint = mix(deepPine, sunlitCrown, smoothstep(0.24, 0.78, woods)) * (0.78 + 0.38 * ridgeBand);
   diffuseColor.rgb *= mix(vec3(1.0), forestTint, hillMask * 0.88);
   lawnLean += (vec2(canopyB, canopyC) - 0.5) * 0.52 * hillMask;
 }
`
