import { GLSL_CORE } from '../shaderPack/glslCore'
import { BAKED_LIGHT, REFLECTED_SKY } from '../shaderPack/localLighting'
import { SKY_RADIANCE_GLSL } from '../../scenes/environment/atmosphere/skyModel'
import * as THREE from 'three'

// 夏季叶片卡片簇：多张交叉/放射叶片平面组合成蓬松树冠与灌木，替代低多边形绿球
function makeLeafClusterGeometry() {
  const vs: number[] = [],
    uvs: number[] = [],
    norms: number[] = [],
    idx: number[] = []
  const quads = [
    { yaw: 0, pitch: 0, s: 1.62, ox: 0, oy: 0.05, oz: 0 },
    { yaw: Math.PI / 3, pitch: 0, s: 1.62, ox: 0, oy: 0.05, oz: 0 },
    { yaw: (2 * Math.PI) / 3, pitch: 0, s: 1.62, ox: 0, oy: 0.05, oz: 0 },
    { yaw: 0.55, pitch: 0.6, s: 1.38, ox: 0.13, oy: 0.28, oz: 0.05 },
    { yaw: 1.9, pitch: -0.52, s: 1.34, ox: -0.16, oy: 0.26, oz: 0.12 },
    { yaw: 2.85, pitch: 0.36, s: 1.26, ox: 0.1, oy: -0.2, oz: -0.12 },
    { yaw: 4.1, pitch: -0.32, s: 1.22, ox: -0.12, oy: 0.06, oz: 0.16 },
    { yaw: 5.2, pitch: 0.5, s: 1.18, ox: 0.04, oy: 0.34, oz: -0.06 },
  ]
  for (const q of quads) {
    const base = vs.length / 3
    const cy = Math.cos(q.yaw),
      sy = Math.sin(q.yaw),
      cx = Math.cos(q.pitch),
      sx = Math.sin(q.pitch)
    const corners: [number, number, number][] = [
      [-0.5, -0.5, 0],
      [0.5, -0.5, 0],
      [0.5, 0.5, 0],
      [-0.5, 0.5, 0],
    ]
    for (const [lx, ly] of corners) {
      let x = lx * q.s,
        y = ly * q.s,
        z = 0
      const y1 = y * cx - z * sx,
        z1 = y * sx + z * cx
      y = y1
      z = z1
      const x2 = x * cy + z * sy,
        z2 = -x * sy + z * cy
      const px = x2 + q.ox,
        py = y + q.oy,
        pz = z2 + q.oz
      vs.push(px, py, pz)
      const len = Math.hypot(px, py + 0.12, pz) || 1
      norms.push(px / len, (py + 0.12) / len, pz / len)
    }
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1)
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setIndex(idx)
  return g
}

let sharedLeaves: THREE.CanvasTexture | undefined

export function getLeafClusterTexture(): THREE.CanvasTexture {
  if (sharedLeaves) return sharedLeaves
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, size, size)
  let seed = 20261224
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const tones = ['#eef6e2', '#dfeed0', '#f5faec', '#d0e6bc', '#bfd9aa', '#e6f2d8']
  for (let i = 0; i < 320; i++) {
    const a = rnd() * Math.PI * 2
    const r = Math.sqrt(rnd()) * 214
    const x = 256 + Math.cos(a) * r
    const y = 256 + Math.sin(a) * r * 0.94
    const len = 10 + rnd() * 15
    const wid = len * (0.38 + rnd() * 0.24)
    const ang = rnd() * Math.PI * 2
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ang)
    ctx.globalAlpha = 0.78 + rnd() * 0.22
    // Pointed botanical broadleaf silhouette instead of plain ellipse
    ctx.fillStyle = tones[Math.floor(rnd() * tones.length)]
    ctx.beginPath()
    ctx.moveTo(-len, 0)
    ctx.quadraticCurveTo(0, -wid * 1.15, len, 0)
    ctx.quadraticCurveTo(0, wid * 1.15, -len, 0)
    ctx.closePath()
    ctx.fill()
    // Subtle central midrib vein for botanical crispness at close range
    ctx.strokeStyle = 'rgba(255,255,240,0.32)'
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(-len * 0.82, 0)
    ctx.lineTo(len * 0.78, 0)
    ctx.stroke()
    ctx.restore()
  }
  ctx.globalAlpha = 1
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 16
  return (sharedLeaves = tex)
}

function makeOrganicBoulderGeometry(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.5, 1)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const n1 = Math.sin(x * 7.3 + y * 5.1) * Math.cos(z * 6.7 - x * 3.9)
    const n2 = Math.sin(y * 13.7 - z * 11.3) * 0.35
    const s = 0.92 + 0.14 * n1 + 0.06 * n2
    pos.setXYZ(i, x * s, y * (s * 0.88), z * s)
  }
  g.computeVertexNormals()
  return g
}

export const organicCanopyGeo = makeLeafClusterGeometry()

// Smooth shared unit geometries balanced for instanced campus draw counts.
export const sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1)
export const sharedCylinderGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 24)
export const sharedDiskGeo = new THREE.CylinderGeometry(1, 1, 1, 32)
export const sharedStoneGeo = makeOrganicBoulderGeometry()

export const boxVert = /* glsl */ `
  varying vec3 vWorldP;
  varying vec3 vWorldN;
  varying vec3 vLocalP;
  varying vec3 vInstSize;
  void main() {
    vLocalP = position;
    #ifdef USE_INSTANCING
      vInstSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    #else
      vInstSize = vec3(1.0);
    #endif
    vec4 wp = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
    #endif
    wp = modelMatrix * wp;
    vWorldP = wp.xyz;
    vec3 wn = normal;
    #ifdef USE_INSTANCING
      wn = mat3(instanceMatrix) * wn;
    #endif
    vWorldN = normalize(mat3(modelMatrix) * wn);
  }
`

/**
 * Photorealistic architectural box shader:
 * - Authentic limestone cladding joints, subtle vertical rainwater weathering,
 *   stronger grounded curb/plinth bottom contact occlusion, and physical
 *   world-space edge bevel normal rounding (`csm_FragNormal`) so every pillar,
 *   step, curb, and lintel catches crisp specular edge highlights.
 * - Automatically detects cool slate-blue recessed window boxes (`Kit.building`
 *   windows) and upgrades them to low-roughness reflective architectural glazing
 *   with realistic tempered-glass wind-wave micro-distortion.
 */
export const boxFrag = /* glsl */ `
  ${GLSL_CORE}
  ${BAKED_LIGHT}
  ${SKY_RADIANCE_GLSL}
  ${REFLECTED_SKY}
  uniform sampler2D uGrain;
  varying vec3 vWorldP;
  varying vec3 vWorldN;
  varying vec3 vLocalP;
  varying vec3 vInstSize;
  void main() {
    #if defined( USE_COLOR_ALPHA )
      csm_DiffuseColor *= vColor;
    #elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
      csm_DiffuseColor.rgb *= vColor;
    #endif
    vec3 wn = safeNormalize(vWorldN);
    vec3 an = abs(wn);
    vec3 viewDir = safeNormalize(cameraPosition - vWorldP);
    vec2 triUv = an.y > 0.65 ? vWorldP.xz : (an.x > 0.65 ? vWorldP.zy : vWorldP.xy);
    vec3 gFine = texture2D(uGrain, triUv * 0.62).rgb - 0.5;
    vec3 gMacro = texture2D(uGrain, triUv * 0.064 + vec2(0.23, 0.59)).rgb - 0.5;
    float micro = gFine.r * 0.09 + gFine.g * 0.06 + gMacro.b * 0.07;

    float distCam = length(cameraPosition - vWorldP);
    float slabFade = 1.0 - smoothstep(28.0, 150.0, distCam);
    float facadeMask = 1.0 - smoothstep(0.45, 0.68, an.y);

    // Detect cool slate-blue architectural window boxes (recessed glazing panels & awning panes)
    float isBlueTint = smoothstep(0.016, 0.055, csm_DiffuseColor.b - csm_DiffuseColor.r)
                     * smoothstep(0.03, 0.22, csm_DiffuseColor.b)
                     * (1.0 - smoothstep(0.42, 0.66, csm_DiffuseColor.r));
    float isThinPane = 1.0 - smoothstep(0.28, 0.52, min(vInstSize.x, vInstSize.z));
    float isWindowHeight = smoothstep(0.65, 1.15, vInstSize.y);
    float winMask = isBlueTint * facadeMask * isThinPane * isWindowHeight;

    // Seamless dry-hung limestone cladding (1.20m x 0.65m, anti-aliased hairline) matching beige_wall_001
    vec2 faceXY = an.x > 0.65 ? vWorldP.zy : vWorldP.xy;
    vec2 slabUv = faceXY / vec2(1.20, 0.65);
    vec2 slabId = floor(slabUv);
    vec2 slabF = fract(slabUv);
    vec2 slabFw = max(fwidth(slabUv), vec2(0.0015));
    float slabRand = fract(sin(dot(slabId, vec2(127.1, 311.7))) * 43758.5453) - 0.5;
    float slabWarm = fract(sin(dot(slabId + vec2(19.3, 7.1), vec2(269.5, 183.3))) * 43758.5453) - 0.5;
    float seamX = 1.0 - smoothstep(0.004, 0.009 + slabFw.x * 1.05, min(slabF.x, 1.0 - slabF.x));
    float seamY = 1.0 - smoothstep(0.007, 0.014 + slabFw.y * 1.05, min(slabF.y, 1.0 - slabF.y));
    float seam = max(seamX, seamY);

    float luma = dot(csm_DiffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    vec2 bSize = an.y > 0.65 ? vInstSize.xz : (an.x > 0.65 ? vInstSize.zy : vInstSize.xy);
    float isWallPanel = smoothstep(0.8, 1.8, max(bSize.x, bSize.y)) * smoothstep(0.35, 0.85, min(bSize.x, bSize.y));
    float stoneMask = smoothstep(0.28, 0.52, luma) * facadeMask * slabFade * isWallPanel * (1.0 - winMask);
    vec3 stoneVar = mix(vec3(1.0), vec3(1.0 + slabWarm * 0.018, 1.0 + slabWarm * 0.008, 1.0 - slabWarm * 0.015), stoneMask);
    float slabMod = 1.0 + stoneMask * (slabRand * 0.042 - seam * 0.30);

    // Subtle reflectance ceiling on bright walls so k.boxes matches k.walls seamlessly
    float brightWallCalm = mix(1.0, 0.96, smoothstep(0.45, 0.78, luma) * facadeMask * (1.0 - winMask));

    // Grounded bottom-edge & curb contact occlusion + subtle vertical rainwater drip weathering
    float isLowCurb = 1.0 - smoothstep(0.18, 1.1, vInstSize.y);
    float bottomAO = mix(1.0, mix(0.88, 0.76, isLowCurb) + mix(0.12, 0.24, isLowCurb) * smoothstep(-0.5, 0.06, vLocalP.y), facadeMask);
    float groundAO = mix(1.0, 0.89 + 0.11 * smoothstep(0.0, 0.68, vWorldP.y), facadeMask * (1.0 - winMask));
    float rainStreak = texture2D(uGrain, vec2(faceXY.x * 0.42, faceXY.y * 0.045)).g;
    float eaveDrip = smoothstep(0.36, 0.5, vLocalP.y) * smoothstep(0.54, 0.86, rainStreak) * facadeMask * (1.0 - winMask) * 0.08;

    // Tactile architectural edge bevel + physical world-space bevel normal roll-off
    vec2 bUv = an.y > 0.65 ? vLocalP.xz : (an.x > 0.65 ? vLocalP.zy : vLocalP.xy);
    vec2 edgeDist = (0.5 - abs(bUv)) * bSize;
    float minEdge = min(edgeDist.x, edgeDist.y);
    float sizeFade = smoothstep(0.04, 0.18, min(bSize.x, bSize.y));
    float bevelW = min(.025,.10 * min(bSize.x, bSize.y));
    float bevel = (1.0 - smoothstep(0.0, bevelW, minEdge)) * sizeFade;
    float topEdge = smoothstep(0.05, 0.5, vLocalP.y);
    float botEdge = smoothstep(0.05, 0.5, -vLocalP.y);
    float bevelMod = 1.0 + bevel * (topEdge * 0.07 - botEdge * 0.14);
    // Eaves shade the top reveal over a fixed physical distance. Cap
    // sub-pixel contrast as a wall recedes.
    float reveal = (1.-smoothstep(.012,.44,(.5-vLocalP.y)*vInstSize.y))
       * isWallPanel * facadeMask * slabFade * (1.-winMask);
    float shelter = 1.-reveal*(.25+.08*gMacro.g);

    // Roll the normal across a 25 mm band on full-size masonry edges + subtle stone pore micro-relief.
    float edgeFade = (1.0 - smoothstep(22.0, 95.0, distCam)) * sizeFade * (1.0 - winMask);
    if (edgeFade > 0.01) {
      vec2 edgeBend = (1.0 - smoothstep(vec2(0.0), vec2(bevelW), edgeDist)) * sign(bUv) * (0.46 * edgeFade);
      vec3 worldBend = an.y > 0.65
        ? vec3(edgeBend.x, 0.0, edgeBend.y)
        : (an.x > 0.65 ? vec3(0.0, edgeBend.y, edgeBend.x) : vec3(edgeBend.x, edgeBend.y, 0.0));
      vec3 microN = vec3(gFine.r, gFine.g, gFine.b) * (0.068 * edgeFade);
      csm_FragNormal = safeNormalize(csm_FragNormal + mat3(viewMatrix) * (worldBend + microN));
    }

    vec3 archCol = csm_DiffuseColor.rgb * brightWallCalm * clamp(1.0 + micro, 0.84, 1.14) * slabMod * stoneVar * bottomAO * groundAO * bevelMod * shelter * (1.0 - eaveDrip);

    // Architectural glazing on instanced window boxes: deep recessed interior + live sky/probe Fresnel reflections
    vec3 winReflect = vec3(0.0);
    if (winMask > 0.01) {
      vec2 bayId = floor(faceXY / vec2(2.4, 3.2));
      float roomRand = fract(sin(dot(bayId, vec2(127.1, 311.7))) * 43758.5453);
      // Deep charcoal-navy recessed interior + crisp dark perimeter mullion border
      vec3 glassInterior = mix(vec3(0.024, 0.038, 0.058), csm_DiffuseColor.rgb * 0.24, 0.22 + 0.50 * roomRand);
      float frameBorder = smoothstep(0.0, 0.055, minEdge);
      vec3 winCol = mix(vec3(0.032, 0.04, 0.052), glassInterior * vec3(0.84, 0.98, 1.04), frameBorder);
      vec3 wave = vec3(wn.z, 0., -wn.x) * (.016*gMacro.r + .022*bUv.x)
                  + vec3(0., .018*bUv.y+.008*gFine.g, 0.);
      vec3 winN = safeNormalize(wn + wave * winMask);
      csm_FragNormal = safeNormalize(csm_FragNormal + mat3(viewMatrix)*wave*winMask);
      vec3 winR = reflect(-viewDir, winN);
      float winFres = 0.055 + 0.945 * safePow(1.0 - clamp(abs(dot(viewDir, winN)), 0.0, 1.0), 4.5);
      vec3 winSky = reflectedSky(vWorldP, winR, 1.6);
      vec4 winProbe = localRadiance(vWorldP, winR, 1.5);
      vec3 winEnv = mix(winSky * 0.72, winProbe.rgb, clamp(winProbe.a * 0.82, 0.0, 1.0));
      // Subtle sunlit glint on glazing catching direct solar reflection
      float winGlint = safePow(max(dot(winR, uSunDir), 0.0001), 42.0) * 0.55;
      winReflect = (winEnv * (0.28 + 0.62 * winFres) + uSunGlow * winGlint * winFres) * frameBorder * winMask;
      archCol = mix(archCol, winCol, winMask);
    }

    vec3 bounce = groundIrradiance(vWorldP + wn*.94);
    csm_DiffuseColor.rgb = archCol * mix(vec3(1.), bounce, .38*facadeMask);
    csm_Emissive = archCol * bounce * vec3(.014,.020,.028) * facadeMask * (1.0 - winMask) + winReflect;
    // Weathering follows the exposed lip, away from recessed joints.
    float wear = bevel * edgeFade * (1. - seam) * (0.5 + gFine.r);
    csm_DiffuseColor.rgb *= 1. + .065 * wear * stoneMask;
    float baseRough = clamp(0.75 + gFine.g * 0.13 + gMacro.b * 0.08 + seam * stoneMask * 0.20 + eaveDrip * 0.6 - .09 * wear * stoneMask, 0.52, 0.96);
    csm_Roughness = mix(baseRough, 0.042 + 0.024 * gMacro.r, winMask);
    csm_Metalness = mix(0.02, 0.06, winMask);
  }
`

export const glassVert = /* glsl */ `
  varying vec3 vWorldP;
  varying vec3 vWorldN;
  varying vec3 vGlassT;
  varying vec3 vGlassB;
  void main() {
    vec4 wp = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
    #endif
    wp = modelMatrix * wp;
    vWorldP = wp.xyz;
    vec3 wn = normal;
    #ifdef USE_INSTANCING
      wn = mat3(instanceMatrix) * wn;
    #endif
    wn = normalize(mat3(modelMatrix) * wn);
    vWorldN = wn;
    vec3 up = abs(wn.y) > 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    vec3 tanV = normalize(cross(up, wn));
    vGlassT = tanV;
    vGlassB = normalize(cross(wn, tanV));
  }
`

export const glassFrag = /* glsl */ `
  ${GLSL_CORE}
  ${BAKED_LIGHT}
  ${SKY_RADIANCE_GLSL}
  ${REFLECTED_SKY}
  uniform sampler2D uGrain;
  varying vec3 vWorldP;
  varying vec3 vWorldN;
  varying vec3 vGlassT;
  varying vec3 vGlassB;
  void main() {
    #if defined( USE_COLOR_ALPHA )
      csm_DiffuseColor *= vColor;
    #elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
      csm_DiffuseColor.rgb *= vColor;
    #endif
    vec3 wn = safeNormalize(vWorldN);
    vec3 viewDir = safeNormalize(cameraPosition - vWorldP);
    vec2 roomSize = vec2(2.6, 3.2);
    vec2 uv = vec2(dot(vWorldP, vGlassT), dot(vWorldP, vGlassB)) / roomSize;
    vec2 roomId = floor(uv);
    vec2 roomUv = fract(uv);
    // Analytic 3D ray-box interior parallax mapping against a deep recessed classroom/dorm room
    vec3 rayTS = vec3(dot(-viewDir, vGlassT), dot(-viewDir, vGlassB), dot(-viewDir, wn));
    vec2 pos = roomUv * 2.0 - 1.0;
    vec3 invR = 1.0 / (abs(rayTS) + 0.0001);
    vec3 dirS = sign(rayTS);
    float tWallX = (1.0 - pos.x * dirS.x) * invR.x;
    float tWallY = (1.0 - pos.y * dirS.y) * invR.y;
    float tBack = 1.55 * invR.z;
    float tHit = min(tBack, min(tWallX, tWallY));
    vec3 hitP = vec3(pos, 0.0) + rayTS * tHit;
    float rRand = fract(sin(dot(roomId, vec2(127.1, 311.7))) * 43758.5453);
    vec3 baseTint = csm_DiffuseColor.rgb;
    // Deep, crisp charcoal-navy interior contrast (matches real photos 01_湖畔楼群 / 05_05e4c02f)
    vec3 backCol = mix(vec3(0.028, 0.045, 0.068), baseTint * 0.36, 0.18 + 0.72 * rRand);
    if (abs(hitP.y - 1.0) < 0.04) {
      float strip = (1.0 - smoothstep(0.18, 0.48, abs(hitP.x))) * step(0.32, rRand);
      backCol = mix(vec3(0.06, 0.08, 0.11), vec3(0.95, 0.92, 0.84) * (0.35 + 0.45 * rRand), strip * 0.62);
    } else if (abs(hitP.y + 1.0) < 0.04) {
      backCol = vec3(0.02, 0.03, 0.045);
    } else if (abs(hitP.z + 1.55) < 0.08) {
      float shelf = 0.82 + 0.18 * sin(hitP.y * 5.2);
      backCol *= shelf * (0.55 + 0.45 * smoothstep(-1.0, 0.9, hitP.y));
    }
    float blindZone = smoothstep(0.18, 0.50, roomUv.y) * step(0.42, rRand);
    float blinds = 0.76 + 0.24 * sin(roomUv.y * 46.0);
    backCol *= mix(1.0, blinds, blindZone * 0.65);
    float edgeX = min(roomUv.x, 1.0 - roomUv.x);
    float edgeY = min(roomUv.y, 1.0 - roomUv.y);
    float gasket = 0.48 + 0.52 * smoothstep(0.0, 0.05, min(edgeX, edgeY));

    // Tempered architectural glass roller-wave & wind-load pillowing normal distortion:
    // breaks the CG flat-mirror look so neighboring panes reflect sky & buildings organically.
    vec2 paneCenter = roomUv * 2.0 - 1.0;
    float paneSeed = fract(sin(dot(roomId + vec2(3.7, 9.1), vec2(269.5, 183.3))) * 43758.5453);
    vec2 pillowGrad = paneCenter * (0.016 + 0.014 * paneSeed);
    float rollerWave = sin(roomUv.y * 12.566 + paneSeed * 6.283) * 0.008;
    vec3 glassPerturbW = vGlassT * (pillowGrad.x + rollerWave) + vGlassB * pillowGrad.y;
    csm_FragNormal = safeNormalize(csm_FragNormal + mat3(viewMatrix) * glassPerturbW);

    float streak = texture2D(uGrain, uv * vec2(2.1, 0.095)).g - 0.5;
    vec3 glassN = safeNormalize(wn + glassPerturbW);
    vec3 reflDir = reflect(-viewDir, glassN);
    vec4 probe = localRadiance(vWorldP, reflDir, 1.45);
    vec3 skyEnv = reflectedSky(vWorldP, reflDir, 1.25);
    // Crisp architectural curtain-wall Fresnel reflecting live sky + surrounding campus probe
    float fresnel = 0.055 + 0.945 * safePow(1.0 - clamp(abs(dot(viewDir, glassN)), 0.0, 1.0), 4.2);
    vec3 envRefl = mix(skyEnv * 0.78, probe.rgb, clamp(probe.a * 0.85, 0.0, 1.0));
    float sunGlint = safePow(max(dot(reflDir, uSunDir), 0.0001), 48.0) * 0.65;
    csm_DiffuseColor.rgb = backCol * gasket * vec3(0.74, 0.92, 0.98) * (1.0 - fresnel * 0.55);
    csm_Emissive = (envRefl * (0.24 + 0.72 * fresnel) + uSunGlow * sunGlint * fresnel) * gasket;
    csm_Roughness = clamp(0.042 + 0.024 * rRand + 0.05 * streak, 0.026, 0.12);
  }
`

export const litVert = /* glsl */ `
  varying vec3 vLitWorldP;
  varying vec3 vLitLocalP;
  varying vec3 vLitInstSize;
  void main() {
    vLitLocalP = position;
    #ifdef USE_INSTANCING
      vLitInstSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vec4 wp = instanceMatrix * vec4(position, 1.0);
    #else
      vLitInstSize = vec3(1.0);
      vec4 wp = vec4(position, 1.0);
    #endif
    vLitWorldP = (modelMatrix * wp).xyz;
  }
`

/**
 * Photorealistic HDR night-window & architectural fixture shader:
 * replaces flat solid-color glowing boxes with subtle ceiling-light gradients,
 * soft curtain folds, and warm HDR bloom luminance variation.
 */
export const litFrag = /* glsl */ `
  varying vec3 vLitWorldP;
  varying vec3 vLitLocalP;
  varying vec3 vLitInstSize;
  void main() {
    #if defined( USE_COLOR_ALPHA )
      csm_DiffuseColor *= vColor;
    #elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
      csm_DiffuseColor.rgb *= vColor;
    #endif
    float isWindow = smoothstep(0.35, 0.85, vLitInstSize.y);
    vec2 roomId = floor(vec2(vLitWorldP.x + vLitWorldP.z, vLitWorldP.y) / vec2(2.4, 3.0));
    float seed = fract(sin(dot(roomId, vec2(127.1, 311.7))) * 43758.5453);
    float yNorm = clamp(vLitLocalP.y + 0.5, 0.0, 1.0);
    // Warm ceiling luminaire brightest near top; subtle drapery pleats across width
    float ceilingGrad = mix(0.68, 1.24, smoothstep(0.12, 0.92, yNorm));
    float curtain = 0.88 + 0.12 * sin((vLitLocalP.x + vLitLocalP.z) * 26.0 + seed * 12.0);
    float edgeFrame = smoothstep(0.0, 0.06, 0.5 - abs(vLitLocalP.y));
    float windowGain = mix(1.25, ceilingGrad * curtain * (0.85 + 0.45 * seed) * (0.45 + 0.55 * edgeFrame), isWindow);
    csm_DiffuseColor.rgb *= windowGain;
  }
`
