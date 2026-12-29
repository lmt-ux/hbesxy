import {
  HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, ShaderMaterial,
  Texture, Uniform, WebGLRenderer, WebGLRenderTarget,
} from 'three'

// Adapt a single linear gain on the GPU, before AgX. The two one-pixel
// targets alternate so no frame reads from its own colour attachment.
export class ExposureMeter {
  private read = new WebGLRenderTarget(1, 1, {type: HalfFloatType, depthBuffer:false})
  private write = this.read.clone()
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private uniforms = {
    hdr: new Uniform<Texture|null>(null),
    previous: new Uniform<Texture|null>(null),
    dt: new Uniform(0),
  }
  private quad = new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    uniforms:this.uniforms, depthTest:false, depthWrite:false, toneMapped:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform sampler2D hdr;
      uniform sampler2D previous;
      uniform float dt;
      void main(){
        // Meter the walking direction, leaving the bright sky at the top
        // and clamping isolated reflections so they cannot drive exposure.
        float sum=0.;
        for(int i=0;i<48;i++){
          vec2 p=(vec2(float(i%8),float(i/8))+.5)/vec2(8.,6.);
          vec3 rgb=texture2D(hdr,.1+p*vec2(.8,.64)).rgb;
          float luma=dot(rgb,vec3(.2126,.7152,.0722));
          // One invalid HDR sample must not feed NaN back into both history targets.
          if(isnan(luma) || isinf(luma)) luma=.16;
          sum+=log2(clamp(luma,.012,1.2));
        }
        float target=exp2(clamp((log2(.16)-sum/48.)*.24,-.32,.54));
        float last=texture2D(previous,vec2(.5)).r;
        if(last<.5 || isnan(last) || isinf(last)) last=1.;
        float rate=target>last ? 1.45 : 3.;
        gl_FragColor=vec4(mix(last,target,1.-exp(-dt*rate)),0.,0.,1.);
      }`,
  }))

  measure(renderer:WebGLRenderer, input:Texture, delta:number, enabled:boolean) {
    if(!enabled) {
      this.uniforms.previous.value=null
      return null
    }
    this.uniforms.hdr.value=input
    this.uniforms.dt.value=Math.min(.1,Math.max(0,delta))
    const old=renderer.getRenderTarget()
    renderer.setRenderTarget(this.write)
    renderer.render(this.quad,this.camera)
    renderer.setRenderTarget(old)
    const swap=this.read
    this.read=this.write
    this.write=swap
    this.uniforms.previous.value=this.read.texture
    return this.read.texture
  }

  dispose() {
    this.quad.geometry.dispose()
    this.quad.material.dispose()
    this.read.dispose()
    this.write.dispose()
  }
}
