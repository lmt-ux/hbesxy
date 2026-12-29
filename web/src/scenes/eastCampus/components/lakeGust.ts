import type { MeshStandardMaterial } from 'three'
import { summerTime } from '../../../engine/schoolKit/wind'
type Shader = Parameters<MeshStandardMaterial['onBeforeCompile']>[0]
type GustMode = 'wood' | 'bamboo' | 'grass' | 'petals'
// The same breeze crosses the water and the banks. Root/stem attachment is
// unchanged: only thin wood, leaf tips or grass tips are allowed to flex.
export function lakeGust(shader:Shader, mode:GustMode) {
  shader.uniforms.uRuqinTime=summerTime
  const declared=mode==='wood'||mode==='grass'?'attribute float lakeFlex;':''
  shader.vertexShader='uniform float uRuqinTime;\n'+declared+'\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec4 lakeRest=vec4(position,1.);
    #ifdef USE_INSTANCING
      lakeRest=instanceMatrix*lakeRest;
    #endif
    vec3 lakeWorld=(modelMatrix*lakeRest).xyz;
    vec2 lp=lakeWorld.xz-vec2(372.,-29.);
    float lane=dot(lp,vec2(.79,.48)),crossLane=dot(lp,vec2(-.48,.79));
    float g=.40+.60*smoothstep(-.45,.79,.62*sin(lane*.32-uRuqinTime*.43+.7*sin(crossLane*.15))+.38*sin(crossLane*.61+lane*.11-uRuqinTime*.17));
    float flex=${mode==='wood'||mode==='grass'?'lakeFlex':mode==='petals'?'smoothstep(2.20,5.15,abs(position.x)*.48+position.y*.9)':'smoothstep(-.48,.55,position.y)'};
    float am=${mode==='wood'?'0.038':mode==='grass'?'0.018':mode==='petals'?'0.038':'0.046'}*flex*g;
    float flutter=sin(lane*.29+crossLane*.12-uRuqinTime*1.18);
    transformed.x+=am*flutter;
    transformed.y+=am*.19*sin(crossLane*.35+uRuqinTime*1.45);
    transformed.z+=am*.57*sin(lane*.26-uRuqinTime*.91);
  `)
}
export const bambooWind=(s:Shader)=>lakeGust(s,'bamboo')
export const meadowWind=(s:Shader)=>lakeGust(s,'grass')
export const bloomWind=(s:Shader)=>lakeGust(s,'petals')
export type {Shader}
