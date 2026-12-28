/**
 * Shared D3D11/ANGLE-safe GLSL math & HDR utilities for the Campus Shader Pack.
 * Bound power inputs, guard short vectors and compress additive highlights.
 */
export const GLSL_CORE = /* glsl */ `
float safePow(float x, float y) {
  return pow(max(x, 0.0001), y);
}

vec3 safeNormalize(vec3 v) {
  return v * inversesqrt(max(dot(v, v), 1e-8));
}

// Smooth Reinhard-shoulder soft clamp for additive HDR effects (god-rays, wet glints).
vec3 softClampHDR(vec3 col, float limit) {
  vec3 c = max(col, vec3(0.0));
  return (c * limit) / (c + vec3(limit));
}

// Interleaved Gradient Noise (Jorge Jimenez) — blue-noise-like screen dithering.
float spIgnNoise(vec2 fragCoord) {
  return fract(52.9829189 * fract(dot(fragCoord, vec2(0.06711056, 0.00583715))));
}
`
