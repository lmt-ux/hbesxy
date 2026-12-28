import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Path, Shape } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * 学校风格素材库 · 非方盒几何生成器
 *
 * 基于 three 自带能力：
 * - RoundedBoxGeometry：真实圆角盒体（可做圆角压顶、圆角屋脊、圆角檐口）
 * - ExtrudeGeometry + Shape.holes：带倒角的挤出截面（线脚、檐口环、拱券、门洞）
 * 所有几何按尺寸缓存，避免重复构建。
 */
const cache = new Map<string, BufferGeometry>()

/** 真实圆角盒体：宽 w × 高 h × 深 d，圆角半径 radius，分段 segments */
export function getRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  radius = 0.06,
  segments = 2,
): BufferGeometry {
  const r = Math.max(0.005, Math.min(radius, Math.min(w, h, d) * 0.45))
  const key = `rb:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${r.toFixed(3)}:${segments}`
  let g = cache.get(key)
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, segments, r)
    cache.set(key, g)
  }
  return g
}

/**
 * 矩形环状线脚：外轮廓 outerW × outerD，内孔 innerW × innerD，
 * 高度 height，带 bevel 倒角。用于建筑檐口、层间线脚、勒脚压顶等。
 * 返回几何以底面中心为原点（y: 0 → height）。
 */
export function getMouldingRingGeometry(
  outerW: number,
  outerD: number,
  innerW: number,
  innerD: number,
  height: number,
  bevel = 0.04,
): BufferGeometry {
  const key = `ring:${outerW.toFixed(2)}:${outerD.toFixed(2)}:${innerW.toFixed(2)}:${innerD.toFixed(2)}:${height.toFixed(3)}:${bevel.toFixed(3)}`
  let g = cache.get(key)
  if (!g) {
    const shape = new Shape()
    shape.moveTo(-outerW / 2, -outerD / 2)
    shape.lineTo(outerW / 2, -outerD / 2)
    shape.lineTo(outerW / 2, outerD / 2)
    shape.lineTo(-outerW / 2, outerD / 2)
    shape.closePath()
    const hole = new Path()
    hole.moveTo(-innerW / 2, -innerD / 2)
    hole.lineTo(-innerW / 2, innerD / 2)
    hole.lineTo(innerW / 2, innerD / 2)
    hole.lineTo(innerW / 2, -innerD / 2)
    hole.closePath()
    shape.holes.push(hole)
    g = new ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 4,
    })
    g.rotateX(-Math.PI / 2)
    g.translate(0, bevel, 0)
    g.computeVertexNormals()
    cache.set(key, g)
  }
  return g
}

/**
 * 筒拱（弧形采光顶 / 拱形屋盖）网格：
 * 宽 width（沿 X）、深 depth（沿 Z）、矢高 rise（沿 Y，正弦拱曲线）。
 * UV 沿弧长与进深展开。
 */
export function getBarrelVaultGeometry(width: number, depth: number, rise: number, segments = 20): BufferGeometry {
  const key = `barrel:${width.toFixed(2)}:${depth.toFixed(2)}:${rise.toFixed(2)}:${segments}`
  let g = cache.get(key)
  if (!g) {
    const cols = segments + 1
    const vs: number[] = [],
      uvs: number[] = [],
      indices: number[] = []
    for (let j = 0; j < 2; j++) {
      const z = j === 0 ? -depth / 2 : depth / 2
      for (let i = 0; i < cols; i++) {
        const t = i / segments
        vs.push(-width / 2 + width * t, rise * Math.sin(Math.PI * t), z)
        uvs.push(t * 4, j * depth * 0.1)
      }
    }
    for (let i = 0; i < segments; i++) {
      const a = i,
        b = i + 1,
        c = cols + i,
        d = cols + i + 1
      indices.push(a, c, b, b, c, d)
    }
    g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(vs, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    cache.set(key, g)
  }
  return g
}

export interface ArchCutout {
  /** 拱洞中心 X（相对于面板中心） */
  cx: number
  /** 拱洞宽度 */
  width: number
  /** 起拱线高度（圆心高度） */
  springY: number
  /** 拱顶半径，默认为 width/2 */
  radius?: number
}

/**
 * 带拱形洞口的墙板：宽 w × 高 h × 厚 depth，可开多个半圆拱洞。
 * 用 Shape.holes 直接挖洞，无需布尔运算即可得到真实拱券轮廓。
 */
export function getArchWallGeometry(
  w: number,
  h: number,
  depth: number,
  cutouts: ArchCutout[],
  bevel = 0.03,
): BufferGeometry {
  const key = `arch:${w.toFixed(2)}:${h.toFixed(2)}:${depth.toFixed(3)}:${JSON.stringify(cutouts)}:${bevel}`
  let g = cache.get(key)
  if (!g) {
    const shape = new Shape()
    shape.moveTo(-w / 2, 0)
    shape.lineTo(w / 2, 0)
    shape.lineTo(w / 2, h)
    shape.lineTo(-w / 2, h)
    shape.closePath()
    for (const c of cutouts) {
      const r = c.radius ?? c.width / 2
      const hole = new Path()
      hole.moveTo(c.cx - r, 0)
      hole.lineTo(c.cx + r, 0)
      hole.lineTo(c.cx + r, c.springY)
      hole.absarc(c.cx, c.springY, r, 0, Math.PI, false)
      hole.lineTo(c.cx - r, 0)
      hole.closePath()
      shape.holes.push(hole)
    }
    g = new ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
      curveSegments: 20,
    })
    g.translate(0, 0, -depth / 2)
    g.computeVertexNormals()
    cache.set(key, g)
  }
  return g
}
