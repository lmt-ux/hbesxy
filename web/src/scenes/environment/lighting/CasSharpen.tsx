import { BlendFunction, Effect } from 'postprocessing'
import { useMemo } from 'react'
import { Uniform } from 'three'

/**
 * Lightweight 5-tap AMD FidelityFX Contrast-Adaptive Sharpening (CAS).
 * Keep a shared weight across channels to avoid coloured fringes on dark edges.
 */
const casFragment = /* glsl */ `
uniform float uSharpness;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  vec3 n = texture2D(inputBuffer, uv + vec2(0.0, -texelSize.y)).rgb;
  vec3 s = texture2D(inputBuffer, uv + vec2(0.0,  texelSize.y)).rgb;
  vec3 w = texture2D(inputBuffer, uv + vec2(-texelSize.x, 0.0)).rgb;
  vec3 e = texture2D(inputBuffer, uv + vec2( texelSize.x, 0.0)).rgb;

  vec3 mn = min(c, min(min(n, s), min(w, e)));
  vec3 mx = max(c, max(max(n, s), max(w, e)));

  // Adaptive local contrast weight: strong on soft detail, attenuated on sharp high-contrast edges (no halos!)
  const vec3 luma = vec3(.2126,.7152,.0722);
  float lo = dot(mn,luma), hi = dot(mx,luma);
  float amp = sqrt(clamp(min(lo, 1. - hi) / max(hi, .0001), 0., 1.));

  float peak = -1.0 / mix(8.0, 5.0, clamp(uSharpness, 0.0, 1.0));
  float wgt = amp * peak;
  vec3 sharpened = (c + (n + s + w + e) * wgt) / (1. + 4. * wgt);
  vec3 margin = (mx - mn) * .12;
  outputColor = vec4(clamp(sharpened, max(mn-margin,0.), min(mx+margin,1.)), inputColor.a);
}
`

class CasSharpenEffect extends Effect {
  constructor(sharpness = 0.46) {
    super('CasSharpenEffect', casFragment, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([['uSharpness', new Uniform(sharpness)]]),
    })
  }
}

export function CasSharpen({ sharpness = 0.46 }: { sharpness?: number }) {
  const effect = useMemo(() => new CasSharpenEffect(sharpness), [sharpness])
  return <primitive object={effect} />
}
