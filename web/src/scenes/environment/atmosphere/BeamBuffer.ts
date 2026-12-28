import {
  DirectionalLight,
  HalfFloatType,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGFormat,
  ShaderMaterial,
  Texture,
  Uniform,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three'

const fullscreenVert = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`

/**
 * Reduced-resolution volumetric shadow-map raymarch + 2-pass separable
 * depth-aware bilateral denoiser (eliminates blue-noise grain while keeping
 * crisp ray boundaries against tree trunks, poles, and building eaves).
 * G channel stores eye depth for edge-preserving filtering & resolve.
 */
export class BeamBuffer {
  rawTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, format: RGFormat, depthBuffer: false })
  blurTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, format: RGFormat, depthBuffer: false })
  target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, format: RGFormat, depthBuffer: false })
  camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  light?: DirectionalLight

  uniforms = {
    zBuffer: new Uniform<Texture | null>(null),
    shadowTex: new Uniform<Texture | null>(null),
    jitterMap: new Uniform<Texture | null>(null),
    invP: new Uniform(new Matrix4()),
    cameraWorld: new Uniform(new Matrix4()),
    shadowM: new Uniform(new Matrix4()),
    sun: new Uniform(new Vector3()),
  }

  blurUniforms = {
    tInput: new Uniform<Texture | null>(null),
    uTexelStep: new Uniform(new Vector2(1, 0)),
  }

  quad = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: this.uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: fullscreenVert,
      fragmentShader: `
      #include <packing>
      varying vec2 vUv;
      uniform sampler2D zBuffer,shadowTex,jitterMap;
      uniform mat4 invP,cameraWorld,shadowM;
      uniform vec3 sun;
      void main(){
        float z=texture2D(zBuffer,vUv).r;
        vec4 p=invP*vec4(vUv*2.-1.,z*2.-1.,1.);
        vec3 view=p.xyz/max(p.w,.00001);
        float dist=max(.001,length(view));
        vec3 dir=mat3(cameraWorld)*(view/dist);
        float alignment=max(dot(dir,sun),.0001);
        float eyeDepth=min(-view.z,64.);
        // Skip sky pixels and wide off-axis rays so off-sun buildings stay 100% crisp.
        if(z>=.999995 || alignment<.54 || dist<=4.){
          gl_FragColor=vec4(0.,eyeDepth,0.,1.);
          return;
        }
        float endDist=min(dist,40.);
        vec3 start=(shadowM*cameraWorld[3]).xyz;
        // Short paths need fewer taps. Keep all 24 for the 40 m shadow band.
        int STEPS = int(clamp(ceil(endDist * .6), 8., 24.));
        float stepWorld = endDist / float(STEPS);
        vec3 stepShadow = mat3(shadowM) * dir * stepWorld;
        float jitter = textureLod(jitterMap, fract(gl_FragCoord.xy / 128.), 0.).r;
        vec3 q = start + stepShadow * jitter;
        float litAccum = 0.;
        float wAccum = 0.;
        float distCur = stepWorld * jitter;
        for(int i=0; i<STEPS; i++){
          float depth = unpackRGBAToDepth(textureLod(shadowTex, q.xy, 0.));
          float valid = step(max(abs(q.x-.5), abs(q.y-.5)), .498);
          float lit = valid * step(q.z - .000018, depth);
          // Fade out air right in front of the camera lens to avoid a flat milky foreground wash
          float nearFade = smoothstep(3.5, 16.0, distCur);
          float farFade = 1.0 - float(i) * (0.35 / float(STEPS));
          float w = nearFade * farFade;
          litAccum += lit * w;
          wAccum += w;
          q += stepShadow;
          distCur += stepWorld;
        }
        float openPath = litAccum / max(wAccum, 0.001);
        // Tight Henyey-Greenstein forward scattering cone (g = 0.86) for crisp crepuscular shafts
        // without washing out buildings and trees outside the solar cone.
        float g = 0.86;
        float hg = (1.0 - g*g) / pow(max(1.0 + g*g - 2.0*g*alignment, 0.001), 1.5);
        float cone = smoothstep(0.54, 0.86, alignment);
        float phase = clamp(hg * 0.042, 0.0, 1.35) * cone;
        float pathContrast = pow(clamp(openPath, 0.0, 1.0), 1.85);
        float shaft = pathContrast * smoothstep(4.0, 26.0, endDist) * phase;
        gl_FragColor = vec4(shaft, eyeDepth, 0., 1.);
      }`,
    }),
  )

  blurQuad = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: this.blurUniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: fullscreenVert,
      fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tInput;
      uniform vec2 uTexelStep;
      void main(){
        vec2 center = texture2D(tInput, vUv).rg;
        float d0 = center.g;
        float sum = center.r * 0.28;
        float wSum = 0.28;
        float weights[3];
        weights[0] = 0.21;
        weights[1] = 0.11;
        weights[2] = 0.04;
        for(int i=1; i<=3; i++){
          float k = float(i);
          float sw = weights[i-1];
          vec2 sPos = texture2D(tInput, vUv + uTexelStep * k).rg;
          vec2 sNeg = texture2D(tInput, vUv - uTexelStep * k).rg;
          float wPos = sw / (1.0 + abs(sPos.g - d0) * 1.65);
          float wNeg = sw / (1.0 + abs(sNeg.g - d0) * 1.65);
          sum += sPos.r * wPos + sNeg.r * wNeg;
          wSum += wPos + wNeg;
        }
        gl_FragColor = vec4(sum / max(wSum, 0.0001), d0, 0., 1.);
      }`,
    }),
  )

  setSize(width: number, height: number) {
    const w = Math.max(1, width)
    const h = Math.max(1, height)
    this.rawTarget.setSize(w, h)
    this.blurTarget.setSize(w, h)
    this.target.setSize(w, h)
  }

  draw(renderer: WebGLRenderer) {
    const shadow = this.light?.shadow
    if (!shadow?.map || !this.uniforms.zBuffer.value) return false
    this.uniforms.shadowTex.value = shadow.map.texture
    this.uniforms.shadowM.value.copy(shadow.matrix)

    const previous = renderer.getRenderTarget()
    const w = Math.max(1, this.target.width)
    const h = Math.max(1, this.target.height)

    // Pass 1: shadow-map raymarch
    renderer.setRenderTarget(this.rawTarget)
    renderer.render(this.quad, this.camera)

    // Pass 2: Horizontal depth-aware bilateral denoise (removes blue-noise grain cleanly)
    this.blurUniforms.tInput.value = this.rawTarget.texture
    this.blurUniforms.uTexelStep.value.set(1.25 / w, 0)
    renderer.setRenderTarget(this.blurTarget)
    renderer.render(this.blurQuad, this.camera)

    // Pass 3: Vertical depth-aware bilateral denoise
    this.blurUniforms.tInput.value = this.blurTarget.texture
    this.blurUniforms.uTexelStep.value.set(0, 1.25 / h)
    renderer.setRenderTarget(this.target)
    renderer.render(this.blurQuad, this.camera)

    renderer.setRenderTarget(previous)
    return true
  }

  dispose() {
    this.rawTarget.dispose()
    this.blurTarget.dispose()
    this.target.dispose()
    this.quad.geometry.dispose()
    this.quad.material.dispose()
    this.blurQuad.geometry.dispose()
    this.blurQuad.material.dispose()
  }
}
