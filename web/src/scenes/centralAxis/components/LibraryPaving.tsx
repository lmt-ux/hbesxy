import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial } from 'three'
import { sundialCorner } from '../../../config/sundialCorner'
import { library as f, forecourt as p, plazaLevel } from '../../../config/axisLevels'
import { mineralGrainTexture } from '../../../engine/components/SurfaceFinish'

// Split at the breaks in grade so the central paving, both edge ramps and
// the landings use the same profile as the walking surface.
function paving() {
  const v: number[] = [],
    faces: number[] = []
  function sheet(a: number, b: number, c: number, d: number, y?: number) {
    const n = Math.ceil((b - a) * 1.5),
      m = Math.ceil((d - c) * 1.5),
      start = v.length / 3
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const x = a + ((b - a) * i) / n,
          z = c + ((d - c) * j) / m
        v.push(x, y ?? plazaLevel(x, z), z)
        if (i < n && j < m) {
          const u = start + i * (m + 1) + j
          faces.push(u, u + 1, u + m + 1, u + m + 1, u + 1, u + m + 2)
        }
      }
  }
  sheet(p.end, f.west, -p.half, p.half)
  for (const s of [-1, 1]) {
    for (const [a, b] of [
      [p.start, p.end],
      [p.end, f.west],
    ]) {
      sheet(
        s < 0 ? Math.max(sundialCorner.east, a) : a,
        b,
        s < 0 ? -p.edge : p.half,
        s < 0 ? -p.half : p.edge,
      )
    }
    sheet(184, f.west, s < 0 ? -29 : p.edge, s < 0 ? -p.edge : 29)
    sheet(227, f.landing, s < 0 ? -28 : 24.4, s < 0 ? -24.4 : 28, f.y)
    sheet(227, 236, s < 0 ? -29 : 28, s < 0 ? -28 : 29, f.y)
  }
  sheet(f.landing, 236, -28, 28, f.y)
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(v, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}
const floor = paving()
function granite(shader: Parameters<MeshStandardMaterial['onBeforeCompile']>[0], night: boolean) {
  shader.uniforms.uGrain = { value: mineralGrainTexture }
  shader.vertexShader =
    'varying vec3 vFloor;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    vFloor=position;
  `,
    )
  shader.fragmentShader =
    'varying vec3 vFloor; uniform sampler2D uGrain;\n' +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 pos=vFloor.xz;
    bool high=pos.x>225.;
    vec2 q=(pos-vec2(203.,0.))/(high?vec2(.67,1.02):vec2(.82,.82));
    vec2 cell=floor(q);
    float rand=fract(sin(dot(cell,vec2(89.72,47.23)))*13758.31);
    vec3 grain=texture2D(uGrain,pos*.62+rand*.17).rgb-.5;
    vec2 edge=min(fract(q),1.-fract(q));
    float fade=1.-smoothstep(.034,.31,length(fwidth(q)));
    vec2 aa=max(fwidth(q),vec2(.002));
    vec2 seams=(1.-smoothstep(vec2(.0),.01+.6*aa,edge)) * min(vec2(1.),.014/aa);
    float joint=max(seams.x,seams.y);
    float x=abs(pos.x-202.7),z=abs(pos.y);
    // Interlocked diamonds and a dark enclosing course are cut into the
    // granite rather than laying ribbons on top of the sloped floor.
    float d=abs(x+z-11.9);
    d=min(d,abs(x+z-7.75));
    d=min(d,abs(abs(x-9.)+z-5.45));
    d=min(d,abs(x+abs(z-8.55)-4.2));
    d=min(d,abs(max(x-15.25,z-13.2)));
    float border=high?abs(abs(pos.x-232.)-2.67):min(d,abs(z-18.23));
    float inlay=1.-smoothstep(.103,.161+fwidth(border)*.28,border);
    float variation=1.+(rand-.5)*.134+dot(grain,vec3(.48,.22,.13));
    float grout=1.-.48*joint*fade;
    diffuseColor.rgb*=variation*grout*(1.-.61*inlay)*(high?.85:1.);
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+grain.y*.22+rand*.088+joint*.21-inlay*.06,.17,.94);
    `,
      )
  if (night)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <emissivemap_fragment>',
        `
    #include <emissivemap_fragment>
    // Reflect the luminous opening of the entrance and the stair wash in
    // the polished tiles. Break up the reflection at the grout and grain.
    vec3 eye=cameraPosition/vec3(1.2,1.,1.2);
    vec3 ray=vFloor-eye;
    ray.y=-ray.y;
    float bounce=0.;
    if(ray.x>.01 && ray.y>0.){
      float target=high?235.:221.;
      vec3 hit=vFloor+ray*((target-pos.x)/ray.x);
      hit.y+=grain.y*1.6+(rand-.5)*.26;
      float dy=abs(hit.y-(high?${(f.y + 1.52).toFixed(2)}:${((f.y + f.base) / 2).toFixed(2)}));
      float glass=(1.-smoothstep(.26,2.18,dy))*(1.-smoothstep(high?6.:11.,high?8.:27.,abs(hit.z)));
      bounce=glass*(.42+.29*grain.x)*grout;
    }
    // Across the gallery, the report halls are much closer than the
    // curtain wall. Their four dark bays interrupt the reflected limestone.
    if(high && abs(ray.z)>.01 && ray.y>0.){
      vec3 hall=vFloor+ray*((sign(ray.z)*28.3-pos.y)/ray.z);
      float u=hall.x-227.+.25*grain.x+.10*(rand-.5);
      float inside=smoothstep(0.,.25,u)*(1.-smoothstep(8.4,9.1,u));
      float cuts=1.-smoothstep(.16,.455,abs(mod(u-4.295+.68,1.36)-.68));
      float recess=smoothstep(3.68,3.99,u)*cuts+1.-smoothstep(.94,1.2,abs(u-2.12));
      float reflection=(1.-.84*recess)*inside*(1.-smoothstep(5.7,6.8,hall.y-${f.y.toFixed(2)}));
      bounce+=reflection*grout*(.66+.49*grain.y);
    }
    float lamp=1.-smoothstep(0.,13.,length(vec2(pos.x-210.,z-19.)));
    totalEmissiveRadiance+=diffuseColor.rgb*(.069+.23*lamp+bounce*1.23*(high?vec3(1.,.75,.48):vec3(.94,.96,1.)));
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    outgoingLight=totalEmissiveRadiance+(outgoingLight-totalEmissiveRadiance)*(.146+.056*grain.r);
    #include <opaque_fragment>
    `,
      )
}
// Stable identities: React Three Fiber re-applies any prop whose identity
// changed, and re-assigning onBeforeCompile would drop the cascaded shadow hook.
const pavingCompile = [false, true].map((night) => ({
  onBeforeCompile: (s: Parameters<MeshStandardMaterial['onBeforeCompile']>[0]) => granite(s, night),
  customProgramCacheKey: () => 'library-paving-' + night,
}))
export function LibraryPaving({ night }: { night: boolean }) {
  const stable = pavingCompile[Number(night)]
  return (
    <mesh geometry={floor} receiveShadow>
      <meshStandardMaterial
        key={Number(night)}
        color="#a8a7a2"
        metalness={0.09}
        roughness={night ? 0.24 : 0.57}
        onBeforeCompile={stable.onBeforeCompile}
        customProgramCacheKey={stable.customProgramCacheKey}
      />
    </mesh>
  )
}
