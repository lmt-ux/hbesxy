import { useEffect, useMemo } from 'react'
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  ConeGeometry,
  DoubleSide,
  SRGBColorSpace,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Kit, SiteKit } from '../../../engine/components/SiteKit'
import { PathLighting } from '../../../engine/components/PathLighting'
import { Streetscape } from '../../../engine/components/Streetscape'
import type { XYZ } from '../../../config/planScale'

function makeSignTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  draw(ctx, w, h)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createBatch1Textures() {
  // Photo 3: "果叔" sunny-yellow fascia sign with cute mascot circle
  const guoshu = makeSignTex(1024, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, '#e8b62c')
    g.addColorStop(0.5, '#f4c83d')
    g.addColorStop(1, '#e5b126')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#5a3818'
    ctx.font = 'bold 92px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('果  叔', w * 0.45, h * 0.54)
    // Cute mascot emblem on right of text
    ctx.fillStyle = '#a24322'
    ctx.beginPath()
    ctx.arc(w * 0.61, h * 0.52, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f8d25a'
    ctx.beginPath()
    ctx.arc(w * 0.61, h * 0.54, 30, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#4a2810'
    ctx.fillRect(w * 0.57, h * 0.25, 80, 18)
  })

  // Photo 3: "人气推荐" crisp bright poster panel beside Guoshu door
  const poster = makeSignTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#f4f2ea')
    g.addColorStop(1, '#e4e6dc')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#4d5d46'
    ctx.font = 'bold 64px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('人气', 52, 148)
    ctx.fillText('推荐', 52, 232)
    // Stylized drink cups / snacks illustration on right
    ctx.fillStyle = '#d4a64a'
    ctx.fillRect(280, 210, 82, 165)
    ctx.fillStyle = '#7ba862'
    ctx.fillRect(378, 240, 74, 135)
    ctx.fillStyle = '#e87c4a'
    ctx.beginPath()
    ctx.arc(320, 195, 26, 0, Math.PI * 2)
    ctx.fill()
  })

  // Photo 2: "一只酸奶牛" warm cream-gold corner fascia
  const yogurt = makeSignTex(1024, 192, (ctx, w, h) => {
    ctx.fillStyle = '#d8b75a'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff9e6'
    ctx.shadowColor = 'rgba(255,244,200,0.65)'
    ctx.shadowBlur = 12
    ctx.font = 'bold 74px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('一 只 酸 奶 牛', w * 0.5, h * 0.54)
  })

  // Photo 2: "巨美" sleek charcoal sign box
  const jumei = makeSignTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#2c3138'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#9aa4ad'
    ctx.lineWidth = 6
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = '#f2f5f8'
    ctx.font = 'bold 78px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('巨  美', w * 0.5, h * 0.54)
  })

  // Photo 3–6: "FAMILY 全家" glowing white channel sign above warm bakery/cafe storefront
  const family = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = 'rgba(255,245,220,0.92)'
    ctx.shadowBlur = 18
    ctx.font = 'bold 78px "Microsoft YaHei", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('FAMILY 全家', w * 0.5, h * 0.54)
  })

  // Photo 7: "湘西姑娘泡菜" warm backlit translucent fascia
  const xiangxi = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#5a5244'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f2e0b4'
    ctx.font = 'bold 64px "KaiTi", "STKaiti", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('湘西姑娘泡菜', w * 0.44, h * 0.54)
    ctx.font = 'bold 26px "Microsoft YaHei", sans-serif'
    ctx.fillStyle = '#d4c39a'
    ctx.fillText('炒饭·盖饭·牛肉面', w * 0.82, h * 0.54)
  })

  // Photo 7: "视康眼镜" gold calligraphy on dark corrugated panel
  const shikang = makeSignTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#2d2520'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#e6c57a'
    ctx.shadowColor = 'rgba(255,210,110,0.65)'
    ctx.shadowBlur = 10
    ctx.font = 'bold 76px "KaiTi", "STKaiti", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('视康眼镜', w * 0.5, h * 0.54)
  })

  // Photos 8 & 9: "NO YEYE NO TEA 爷爷不泡茶" white scalloped wave-grid glowing lightbox
  const yeye = makeSignTex(1024, 224, (ctx, w, h) => {
    ctx.fillStyle = '#fff9ee'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#c8aa80'
    ctx.lineWidth = 4
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 14; col++) {
        ctx.beginPath()
        ctx.arc(col * 78 + (row % 2) * 39, row * 56 + 40, 39, Math.PI, 0)
        ctx.stroke()
      }
    }
    // Cute white mustache silhouette center badge
    ctx.fillStyle = '#f6dfba'
    ctx.fillRect(w * 0.36, 48, w * 0.28, 118)
    ctx.fillStyle = '#5a3e28'
    ctx.font = 'bold 46px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('NO YEYE NO TEA', w * 0.5, 96)
    ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'
    ctx.fillText('爷 爷 不 泡 茶', w * 0.5, 144)
  })

  // Photo 9: "邓幺妹鸡锁骨" crisp glowing white lightbox sign
  const jisuogu = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#f9faf7'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#2d4a36'
    ctx.lineWidth = 10
    ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.fillStyle = '#243c2c'
    ctx.font = 'bold 82px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('邓幺妹鸡锁骨', w * 0.5, h * 0.54)
  })

  // Photo 7 & 9: "luckin coffee | 瑞幸咖啡" 2F rooftop navy-blue sign + deer emblem
  const luckin = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#1e355e'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#e8eef8'
    ctx.font = 'bold 58px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('luckin coffee | 瑞幸咖啡', w * 0.5, h * 0.54)
  })

  // Photo 10–11: "8090汉堡工厂" bright glowing cool-white rooftop neon sign
  const joys = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#f2f8ff'
    ctx.shadowColor = 'rgba(180, 222, 255, 0.98)'
    ctx.shadowBlur = 24
    ctx.font = 'bold 74px "Microsoft YaHei", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('8090汉堡工厂', w * 0.5, h * 0.54)
  })

  // Photo 10–11: "饿魔卤菜" bold red calligraphy on warm cream fascia
  const emolu = makeSignTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#ece6d8'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#a82220'
    ctx.font = 'bold 78px "KaiTi", "STKaiti", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('饿魔 卤菜', w * 0.5, h * 0.54)
  })

  // Photo 10–11: "花小小新疆炒米粉" warm maroon fascia sign
  const huaxiaoxiao = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#5e2e36'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f7e5cf'
    ctx.font = 'bold 60px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('花小小新疆炒米粉', w * 0.5, h * 0.54)
  })

  // Photo 10–11: "旅游集散中心" 2F rooftop sign left of 8090汉堡工厂
  const tourism = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#2d8456'
    ctx.beginPath()
    ctx.arc(82, 80, 52, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e4f0e8'
    ctx.font = 'bold 56px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('旅游集散中心', 158, 84)
  })

  // Photo 13: "湖北恩施学院 | 旺铺招租" dark charcoal fascia on NE Pod north face
  const zhaozu = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#2d3136'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#6f757c'
    ctx.lineWidth = 4
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = '#c8cfd6'
    ctx.font = 'bold 34px "KaiTi", "STKaiti", serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('湖北恩施学院', 36, 76)
    ctx.fillStyle = '#efe5c8'
    ctx.font = 'bold 66px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText('旺铺招租', w - 42, 82)
  })

  // Photo 18: "左左香 老潼关肉夹馍" dark charcoal fascia with glowing white lettering & chef badge
  const zuozuoxiang = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#20262c'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f8f9fa'
    ctx.beginPath()
    ctx.arc(88, 80, 44, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#c83e28'
    ctx.beginPath()
    ctx.arc(88, 88, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = 'rgba(255,255,255,0.85)'
    ctx.shadowBlur = 12
    ctx.font = 'bold 68px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('左左香', 152, 82)
    ctx.font = 'bold 38px "Microsoft YaHei", sans-serif'
    ctx.fillText('老潼关肉夹馍', 376, 86)
  })

  // Photo 18: "临榆炸鸡腿" vivid glowing golden-orange neon marquee sign
  const linyu = makeSignTex(640, 160, (ctx, w, h) => {
    ctx.fillStyle = '#d94816'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ffd24c'
    ctx.lineWidth = 14
    ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.fillStyle = '#fff5c8'
    ctx.shadowColor = 'rgba(255,215,90,0.95)'
    ctx.shadowBlur = 16
    ctx.font = 'bold 76px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('临榆炸鸡腿', w * 0.5, h * 0.54)
  })

  // Photo 18: Glowing green circular "超市" projecting blade sign
  const chaoshi = makeSignTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#24c45c'
    ctx.beginPath()
    ctx.arc(128, 128, 114, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#92ffb4'
    ctx.lineWidth = 8
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 88px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('超市', 128, 134)
  })

  // Photo 19: "盒子超市" glowing emerald-teal fascia + warm colorful snack-shelf display window
  const heziSign = makeSignTex(768, 160, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, '#104e42')
    g.addColorStop(0.5, '#197864')
    g.addColorStop(1, '#124a42')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = 'rgba(180,255,230,0.85)'
    ctx.shadowBlur = 14
    ctx.font = 'bold 74px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('🛒 盒子超市', w * 0.42, h * 0.54)
    ctx.font = 'bold 30px "Microsoft YaHei", sans-serif'
    ctx.fillStyle = '#b4f0de'
    ctx.fillText('平价实惠 · 优质便捷', w * 0.78, h * 0.54)
  })

  // Photo 19: Realistic glassy warm-lit supermarket display window (muted real snack shelves + glass reflection)
  const heziShelves = makeSignTex(1024, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#f3ebd8')
    bg.addColorStop(1, '#dfd5be')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    // Left bay: bright warm glass entrance doorway with "欢迎光临" threshold
    ctx.fillStyle = '#e8dfc9'
    ctx.fillRect(14, 14, 240, h - 28)
    ctx.fillStyle = '#c8baa0'
    ctx.fillRect(60, 72, 150, 360)
    // Realistic warm-muted convenience-store snack & beverage shelves on right 2 bays
    const tones = ['#b85c4a', '#cfa256', '#6b8e64', '#5a7896', '#c29274', '#d4be7a', '#7c6a5a', '#9c4e44']
    for (let row = 0; row < 4; row++) {
      const y = 36 + row * 116
      ctx.fillStyle = '#c8c2b4'
      ctx.fillRect(268, y + 88, w - 284, 12)
      ctx.fillStyle = 'rgba(255,248,224,0.45)'
      ctx.fillRect(268, y + 82, w - 284, 6)
      for (let col = 0; col < 14; col++) {
        ctx.fillStyle = tones[(row * 5 + col * 3) % tones.length]
        const pw = 34 + ((row + col) % 3) * 7
        const ph = 52 + ((row * 3 + col) % 3) * 10
        ctx.fillRect(280 + col * 52, y + 88 - ph, pw, ph)
      }
    }
    // Subtle diagonal glass specular reflection veil across display window
    const sheen = ctx.createLinearGradient(0, 0, w, h)
    sheen.addColorStop(0, 'rgba(210, 232, 245, 0.14)')
    sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.22)')
    sheen.addColorStop(0.55, 'rgba(180, 210, 230, 0.08)')
    sheen.addColorStop(1, 'rgba(40, 56, 68, 0.16)')
    ctx.fillStyle = sheen
    ctx.fillRect(0, 0, w, h)
    // Crisp charcoal architectural storefront mullions
    ctx.fillStyle = '#24292e'
    ctx.fillRect(0, 0, w, 16)
    ctx.fillRect(0, h - 16, w, 16)
    ctx.fillRect(0, 0, 16, h)
    ctx.fillRect(w - 16, 0, 16, h)
    ctx.fillRect(256, 0, 18, h)
    ctx.fillRect(632, 0, 16, h)
  })

  // Photo 20: "汀汀美业" 2F salon dark-charcoal sign with warm cream calligraphy
  const tingting = makeSignTex(768, 160, (ctx, w, h) => {
    ctx.fillStyle = '#22262b'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f2e8cc'
    ctx.shadowColor = 'rgba(255,235,180,0.65)'
    ctx.shadowBlur = 10
    ctx.font = 'bold 78px "KaiTi", "STKaiti", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('汀 汀 美 业', w * 0.5, h * 0.54)
  })

  // Photo 21: Iconic circular royal-blue & white Luckin Coffee Deer Logo on 2F white container west face
  const luckinDeer = makeSignTex(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(256, 256, 232, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#153980'
    ctx.beginPath()
    ctx.arc(256, 256, 214, 0, Math.PI * 2)
    ctx.fill()
    // Stylized white stag/deer silhouette + antlers
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(256, 326, 98, Math.PI, 0)
    ctx.lineTo(354, 440)
    ctx.lineTo(158, 440)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(275, 218, 66, 36, -0.25, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 22
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(222, 198)
    ctx.quadraticCurveTo(175, 118, 130, 88)
    ctx.moveTo(252, 190)
    ctx.quadraticCurveTo(286, 120, 355, 108)
    ctx.stroke()
  })

  // Photo 3 (West Frontage): Bright fresh-green "盒子超市" fascia sign facing west
  const heziWest = makeSignTex(1024, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, '#4ca232')
    g.addColorStop(0.5, '#5bb63d')
    g.addColorStop(1, '#48982f')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    // White stylized shopping cart icon + bold white 3D-feel "盒子超市"
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = 'rgba(0,0,0,0.28)'
    ctx.shadowBlur = 8
    ctx.shadowOffsetY = 4
    ctx.font = 'bold 92px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('🛒 盒子超市', 84, h * 0.52)
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
    // Warm yellow pill badges on right (Photo 3)
    ctx.fillStyle = '#e7cf5a'
    ctx.fillRect(w * 0.63, h * 0.36, w * 0.32, h * 0.28)
    ctx.fillStyle = '#2d5c1e'
    ctx.font = 'bold 30px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('平价实惠 · 优质便捷', w * 0.79, h * 0.51)
  })

  // Photo 3 (West Frontage): Vibrant blue & green 7-Up "一喝7喜 爽炸了" beverage window poster
  const sevenUpPoster = makeSignTex(512, 768, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#189ad6')
    g.addColorStop(0.55, '#1ab07e')
    g.addColorStop(1, '#269e47')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    // Fizzy lemon-lime splash highlight burst
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)'
    ctx.beginPath()
    ctx.arc(w * 0.56, h * 0.34, 155, 0, Math.PI * 2)
    ctx.fill()
    // Stylized 7-Up bottle & lime accents
    ctx.fillStyle = '#157232'
    ctx.fillRect(w * 0.48, h * 0.14, 72, 230)
    ctx.fillStyle = '#d9ee46'
    ctx.beginPath()
    ctx.arc(w * 0.38, h * 0.42, 54, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ef3c2d'
    ctx.beginPath()
    ctx.arc(w * 0.55, h * 0.28, 28, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 66px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('一喝7喜', w * 0.5, h * 0.68)
    ctx.fillStyle = '#f8f26a'
    ctx.font = 'bold 82px "Microsoft YaHei", sans-serif'
    ctx.fillText('爽炸了', w * 0.5, h * 0.81)
  })

  // Photo 4 (Inner Alley right): Vibrant glowing orange "广东肠粉" signboard
  const changfen = makeSignTex(768, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, '#c85822')
    g.addColorStop(0.5, '#dd682b')
    g.addColorStop(1, '#bf4f1c')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff5e4'
    ctx.beginPath()
    ctx.arc(98, h * 0.48, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#c85822'
    ctx.font = 'bold 42px "KaiTi", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('粤', 98, h * 0.5)
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = 'rgba(255, 240, 200, 0.7)'
    ctx.shadowBlur = 10
    ctx.font = 'bold 88px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('廣東腸粉', 176, h * 0.48)
    ctx.shadowBlur = 0
    ctx.fillStyle = '#ffe5c4'
    ctx.font = 'bold 28px "Microsoft YaHei", sans-serif'
    ctx.fillText('主营：手工石磨肠粉 · 瓦罐汤', 180, h * 0.84)
  })

  // Video B 00:13–00:15 (East Lawn edge): Blue "电动车充电区 / P 电动车停放区" directional sign
  const chargingSign = makeSignTex(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#1b64b5'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 10
    ctx.strokeRect(12, 12, w - 24, h - 24)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 54px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('电动车充电区', w * 0.5, h * 0.3)
    ctx.fillStyle = '#9cd0ff'
    ctx.fillRect(42, h * 0.48, w - 84, 5)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 48px "Microsoft YaHei", sans-serif'
    ctx.fillText('P 电动车停放区  ↑', w * 0.5, h * 0.72)
  })

  // Photo 5 (SW corner): Chalkboard A-frame menu board outside "一只酸奶牛"
  const menuBoard = makeSignTex(384, 512, (ctx, w, h) => {
    ctx.fillStyle = '#25292d'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#c4a878'
    ctx.lineWidth = 16
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = '#f8e6b4'
    ctx.font = 'bold 42px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('一只酸奶牛', w * 0.5, 86)
    ctx.fillStyle = '#e8edf2'
    ctx.font = '28px "Microsoft YaHei", sans-serif'
    ctx.fillText('紫米露 · 鲜果酸奶', w * 0.5, 162)
    ctx.fillStyle = '#f2c249'
    ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'
    ctx.fillText('今日特惠  ¥9.9起', w * 0.5, 250)
    ctx.fillStyle = '#d4dde4'
    ctx.font = '26px "Microsoft YaHei", sans-serif'
    ctx.fillText('欢迎进店品尝', w * 0.5, 360)
  })

  // Real Photo 2 (Breezeway left): Bright warm-lit "NO YEYE NO TEA 爷爷不泡茶" interior glass storefront
  const yeyeWindow = makeSignTex(1024, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#fff4dc')
    bg.addColorStop(0.55, '#f2dfb8')
    bg.addColorStop(1, '#d8c298')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    // Warm ceiling light cove + hanging lanterns
    ctx.fillStyle = '#fffaf0'
    ctx.fillRect(24, 18, w - 48, 32)
    for (const lx of [160, 390, 620, 850]) {
      ctx.fillStyle = '#e0b264'
      ctx.beginPath()
      ctx.arc(lx, 94, 24, 0, Math.PI * 2)
      ctx.fill()
    }
    // Interior wooden tea bar counter + menu wall + pastry display
    ctx.fillStyle = '#c49d68'
    ctx.fillRect(24, h * 0.6, w * 0.62, h * 0.36)
    ctx.fillStyle = '#f8f1df'
    ctx.fillRect(68, 128, 320, 128)
    ctx.fillStyle = '#6c4d2c'
    ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('爷爷不泡茶 · 鲜奶茗茶', 228, 198)
    // Right glass entrance doorway bay
    ctx.fillStyle = '#e8d7b2'
    ctx.fillRect(w * 0.68, 48, w * 0.28, h - 64)
    ctx.fillStyle = '#b49266'
    ctx.fillRect(w * 0.72, h * 0.56, 16, 120)
    // Crisp white/warm-champagne aluminum storefront mullions
    ctx.fillStyle = '#d4cbb8'
    ctx.fillRect(0, 0, w, 18)
    ctx.fillRect(0, h - 18, w, 18)
    ctx.fillRect(0, 0, 18, h)
    ctx.fillRect(w - 18, 0, 18, h)
    ctx.fillRect(w * 0.34, 0, 14, h)
    ctx.fillRect(w * 0.66, 0, 16, h)
    // Subtle specular glass sheen
    const sheen = ctx.createLinearGradient(0, 0, w, h)
    sheen.addColorStop(0, 'rgba(255,255,255,0.18)')
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.04)')
    sheen.addColorStop(1, 'rgba(255,240,210,0.14)')
    ctx.fillStyle = sheen
    ctx.fillRect(0, 0, w, h)
  })

  // Real Photo 2 (Breezeway right): Vivid bright glowing orange-red "邓幺妹鸡锁骨" snack counter
  const jisuoguWindow = makeSignTex(768, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#ff682b')
    bg.addColorStop(0.55, '#f04e1a')
    bg.addColorStop(1, '#c83a12')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    // Bright overhead interior strip light + warm orange glow
    ctx.fillStyle = '#fff2d8'
    ctx.fillRect(24, 16, w - 48, 28)
    // White stainless service counter & snack display case
    ctx.fillStyle = '#e8e6df'
    ctx.fillRect(20, h * 0.62, w - 40, h * 0.34)
    ctx.fillStyle = '#d2cfc6'
    ctx.fillRect(20, h * 0.62, w - 40, 14)
    // Menu board on orange back wall
    ctx.fillStyle = '#fff7e8'
    ctx.fillRect(w * 0.14, 96, w * 0.44, 130)
    ctx.fillStyle = '#c83416'
    ctx.font = 'bold 42px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('香酥鸡锁骨', w * 0.36, 152)
    ctx.font = 'bold 28px "Microsoft YaHei", sans-serif'
    ctx.fillText('现炸现卖 · 秘制干碟', w * 0.36, 198)
    // Clean dark aluminum framing mullions
    ctx.fillStyle = '#2d3238'
    ctx.fillRect(0, 0, w, 16)
    ctx.fillRect(0, h - 16, w, 16)
    ctx.fillRect(0, 0, 16, h)
    ctx.fillRect(w - 16, 0, 16, h)
    ctx.fillRect(w * 0.68, 0, 14, h)
  })

  // Real Photo 2 (Breezeway front-left): Blue & red promotional standee ("翼支付 · 每周二三四 满5减1元")
  const promoStandee = makeSignTex(384, 640, (ctx, w, h) => {
    // Top red header banner
    ctx.fillStyle = '#d93d2e'
    ctx.fillRect(0, 0, w, h * 0.28)
    // Cream middle card
    ctx.fillStyle = '#f5ede0'
    ctx.fillRect(0, h * 0.28, w, h * 0.44)
    // Bottom blue promotional footer
    ctx.fillStyle = '#2463b5'
    ctx.fillRect(0, h * 0.72, w, h * 0.28)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('每周二三四', w * 0.5, 68)
    ctx.font = 'bold 42px "Microsoft YaHei", sans-serif'
    ctx.fillText('满5元减1元', w * 0.5, 128)
    // Stylized phone/QR card graphic in center
    ctx.fillStyle = '#384654'
    ctx.fillRect(w * 0.28, h * 0.36, w * 0.44, h * 0.28)
    ctx.fillStyle = '#f0c248'
    ctx.beginPath()
    ctx.arc(w * 0.5, h * 0.5, 42, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'
    ctx.fillText('扫码享立减', w * 0.5, h * 0.86)
  })

  return {
    guoshu,
    poster,
    yogurt,
    jumei,
    family,
    xiangxi,
    shikang,
    yeye,
    jisuogu,
    luckin,
    joys,
    emolu,
    huaxiaoxiao,
    tourism,
    zhaozu,
    zuozuoxiang,
    linyu,
    chaoshi,
    heziSign,
    heziShelves,
    tingting,
    luckinDeer,
    heziWest,
    sevenUpPoster,
    changfen,
    chargingSign,
    menuBoard,
    yeyeWindow,
    jisuoguWindow,
    promoStandee,
  }
}

/**
 * Adds a refined double-tiered 8-sided pitched patio umbrella (non-boxy smooth cones!)
 * with bronze pole, chamfered granite base, round bistro table & chairs (Photos 2, 4, 5).
 */
function addCafeParasol(
  k: Kit,
  glow: Kit,
  canopies: BufferGeometry[],
  x: number,
  y: number,
  z: number,
  heads: XYZ[],
  variant: 'brown' | 'beige' = 'brown',
) {
  const isBeige = variant === 'beige'
  // Chamfered granite base + slender bronze center pole
  k.slab([x, z, 0.56, 0.56], '#5a5d61', y + 0.06, 0.1)
  k.cylinders.push([x, y + 0.14, z, 0.12, 0.14, 0.12, '#3d4146'])
  k.cylinders.push([x, y + 1.48, z, 0.055, 2.75, 0.055, '#3b2e26'])
  // Smooth 8-sided double-tiered pitched fabric canopy (main tier + raised vent cap + finial)
  const lowerR = isBeige ? 1.72 : 1.52
  const lowerH = isBeige ? 0.56 : 0.48
  const upperR = isBeige ? 0.68 : 0.58
  const upperH = isBeige ? 0.28 : 0.24
  canopies.push(new ConeGeometry(lowerR, lowerH, 8, 1, true).rotateY(Math.PI / 8).translate(x, y + 2.66, z))
  canopies.push(new ConeGeometry(upperR, upperH, 8, 1, false).rotateY(Math.PI / 8).translate(x, y + 2.98, z))
  k.cylinders.push([x, y + 3.16, z, 0.045, 0.12, 0.045, '#3b2e26'])
  // Warm under-canopy fairy glow at night
  glow.lit.push([x, y + 2.46, z, 0.22, 0.04, 0.22, '#ffe19e'])
  heads.push([x, y + 2.35, z])
  // Round bistro table + 3 chairs (tan woven rattan armchairs for SW beige umbrellas, espresso wicker elsewhere)
  const seatCol = isBeige ? '#c2a984' : '#6e523c'
  const backCol = isBeige ? '#b49a74' : '#5a4230'
  const legCol = isBeige ? '#8c7658' : '#2f2a27'
  k.cylinders.push([x, y + 0.72, z, 0.84, 0.05, 0.84, isBeige ? '#6d5742' : '#7a583e'])
  for (let i = 0; i < 3; i++) {
    const a = i * ((Math.PI * 2) / 3) + 0.4
    const cx = x + Math.cos(a) * 0.82
    const cz = z + Math.sin(a) * 0.82
    k.boxes.push([cx, y + 0.44, cz, 0.46, 0.05, 0.46, seatCol, -a])
    k.boxes.push([cx + Math.cos(a) * 0.21, y + 0.68, cz + Math.sin(a) * 0.21, 0.055, 0.46, 0.44, backCol, -a])
    if (isBeige) {
      // Woven rattan armrests + 4 slim tapered legs matching Photo 5!
      for (const s of [-0.21, 0.21]) {
        const ax = cx - Math.sin(a) * s
        const az = cz + Math.cos(a) * s
        k.boxes.push([ax, y + 0.58, az, 0.42, 0.045, 0.045, backCol, -a])
        k.cylinders.push([ax + Math.cos(a) * 0.16, y + 0.22, az + Math.sin(a) * 0.16, 0.022, 0.44, 0.022, legCol])
        k.cylinders.push([ax - Math.cos(a) * 0.16, y + 0.22, az - Math.sin(a) * 0.16, 0.022, 0.44, 0.022, legCol])
      }
    } else {
      k.cylinders.push([cx, y + 0.22, cz, 0.04, 0.44, 0.04, legCol])
    }
  }
}

function buildBoxCraftLayout() {
  const k = new Kit()
  const glow = new Kit()
  const detail = new Streetscape(k)
  const heads: XYZ[] = []
  const spheres: SphereGeometry[] = []
  const tubes: TubeGeometry[] = []
  const brownCanopies: BufferGeometry[] = []
  const beigeCanopies: BufferGeometry[] = []

  // Helper: smooth polished granite spherical bollard on cylindrical plinth (Photo 2)
  const addGraniteBall = (x: number, y: number, z: number, r = 0.24) => {
    k.cylinders.push([x, y + 0.06, z, r * 1.55, 0.12, r * 1.55, '#8c8c86'])
    spheres.push(new SphereGeometry(r, 18, 14).translate(x, y + 0.1 + r, z))
  }

  // =========================================================================
  // BATCH 1 (Photos 1–3): SW Corner ("一只酸奶牛" / "巨美"), South Face ("果叔"
  // + twin-door service bay + "FAMILY" cafe + parasols), curved streetlamp,
  // granite ball bollards & south lawn electrical substation cage.
  // =========================================================================

  // 1a. Photo 3: South face of SW Pod ("果叔" storefront + 4 wide granite steps climbing 0.23 -> 0.62 + twin-door service bay)
  {
    const baseY = 0.23
    // 4 crisp wide granite steps climbing cleanly from south sidewalk (z=-112.9, y=0.23) up to "果叔" deck (z=-114.6, y=0.62)
    for (let s = 0; s < 4; s++) {
      k.pave([213.8, -114.4 + s * 0.38, 5.2, 0.4], s % 2 ? '#b4b3ab' : '#a4a39b', baseY + (4 - s) * 0.1, 0.14)
    }
    // Bright sunny-yellow overhanging fascia & warm glowing interior window behind "果叔" glass doors
    k.boxes.push([214.0, 3.68, -114.35, 9.8, 0.54, 0.72, '#e6b42c'])
    glow.lit.push([213.5, 2.05, -114.62, 5.2, 2.55, 0.08, '#ffebc0'])
    heads.push([213.8, 3.1, -113.2])
    // "全场零食 5折" A-frame sidewalk easel at left foot of steps (Photo 3)
    k.boxes.push([211.9, baseY + 0.48, -113.8, 0.56, 0.92, 0.06, '#f4ebd2', 0.12, -0.18])
    k.boxes.push([211.9, baseY + 0.48, -114.02, 0.56, 0.92, 0.06, '#ded5bc', 0.12, 0.18])
    // Rooftop AC condenser unit above "果叔" (Photo 3)
    k.boxes.push([217.5, 4.46, -114.8, 0.92, 0.68, 0.42, '#dcdbd2'])
    k.cylinders.push([217.32, 4.46, -114.58, 0.44, 0.04, 0.44, '#363b40', 0, Math.PI / 2, 0])

    // Directly right of "果叔" (x = 220.4, z = -116.2): corrugated dark-brown twin-door service/restroom container (Photo 3)
    k.steel.push([220.4, baseY + 1.85, -116.2, 3.4, 3.3, 3.5, '#46372d'])
    for (let u = -1.5; u <= 1.5; u += 0.22) {
      k.steel.push([220.4 + u, baseY + 1.85, -114.43, 0.07, 3.2, 0.04, '#32261e'])
    }
    // 2 dark-framed recessed vertical doors with metallic lever handles + 2 low granite steps
    for (const dx of [-0.82, 0.82]) {
      k.boxes.push([220.4 + dx, baseY + 1.48, -114.4, 0.96, 2.28, 0.08, '#283238'])
      k.glass.push([220.4 + dx, baseY + 1.48, -114.37, 0.78, 2.08, 0.05, '#3b4e57'])
      k.metal.push([220.4 + dx - 0.3, baseY + 1.38, -114.32, 0.16, 0.04, 0.07, '#cfd5da'])
    }
    k.pave([220.4, -113.9, 3.5, 0.85], '#9d9c95', baseY + 0.18, 0.2)
  }

  // 1b. Photos 3–6: "FAMILY 全家" warm bakery/cafe storefront flush on south frontage (x = 226..232, z = -115.0)
  // + open south entry alley with white ribbed steel beam soffit (x = 221.8..225.8) + 2F rooftop parasols
  {
    const baseY = 0.23
    // Open south entry alley (x = 222.2..225.8) white ribbed steel ceiling rafters & warm inner bistro tables (Photos 4 & 5)
    for (let z = -114.4; z >= -124.2; z -= 0.72) {
      k.boxes.push([224.0, 3.55, z, 3.8, 0.12, 0.1, '#e8e5dc'])
    }
    glow.lit.push([224.0, 3.44, -118.5, 0.22, 0.05, 8.2, '#ffe9b8'])
    for (const tz of [-119.5, -122.2]) {
      k.cylinders.push([224.0, baseY + 0.72, tz, 0.72, 0.05, 0.72, '#8a684a'])
      k.cylinders.push([224.0, baseY + 0.36, tz, 0.06, 0.72, 0.06, '#2e3135'])
    }

    // "FAMILY 全家" flush south storefront (x = 226.0..232.0, z = -116.5..-114.4) with warm illuminated display shelves
    k.boxes.push([229.0, baseY + 1.82, -116.2, 6.2, 3.32, 3.4, '#4e3c2f'])
    glow.lit.push([229.0, baseY + 1.62, -114.45, 5.6, 2.35, 0.09, '#ffdf9e'])
    for (let m = -2; m <= 2; m++) {
      k.boxes.push([229.0 + m * 1.38, baseY + 1.62, -114.38, 0.09, 2.45, 0.1, '#2a2d30'])
    }
    // Row of hanging warm Edison bulbs along "FAMILY 全家" eave cornice (Photos 4 & 5)
    for (let bx = 226.2; bx <= 231.8; bx += 0.56) {
      glow.lit.push([bx, baseY + 3.06, -114.22, 0.09, 0.12, 0.09, '#fff2c6'])
    }
    heads.push([228.5, baseY + 2.4, -113.2], [231.5, baseY + 2.4, -113.2])

    // 3 double-tiered dark-taupe cafe umbrellas & wicker seating clusters along the south sidewalk (Photos 4 & 5)
    addCafeParasol(k, glow, brownCanopies, 227.6, baseY, -112.5, heads)
    addCafeParasol(k, glow, brownCanopies, 230.6, baseY, -112.5, heads)
    addCafeParasol(k, glow, brownCanopies, 233.4, baseY, -112.6, heads)

    // 2 double-tiered patio umbrellas perched on the 2F rooftop dining terrace above FAMILY 全家 (Photos 4 & 5)
    addCafeParasol(k, glow, brownCanopies, 227.5, 4.02, -116.2, heads)
    addCafeParasol(k, glow, brownCanopies, 230.5, 4.02, -116.2, heads)
  }

  // 1f. Batch 2 (Photo 6): Authentic details on the expanded 3-story vertical "BOX PLAZA" tower (x=236.8, z=-116.5)
  // & East Promenade (x=240.5) warm-golden backlit horizontal-slat lattice frames + square shrub tree planters!
  {
    const baseY = 0.23
    // Horizontal steel corrugation ribs wrapping the vertical BOX PLAZA tower (upended shipping container!)
    for (let ry = 0.65; ry <= 11.2; ry += 0.36) {
      k.steel.push([239.74, ry, -116.5, 0.05, 0.09, 5.94, '#2c221c'])
      k.steel.push([236.8, ry, -113.46, 5.74, 0.09, 0.05, '#2c221c'])
    }
    // Staggered yellow-framed square accent windows on East & South faces of tower (Photo 6)
    for (const [wy, wz] of [
      [5.8, -115.0],
      [8.8, -117.9],
    ] as [number, number][]) {
      k.boxes.push([239.78, wy, wz, 0.12, 1.12, 1.12, '#d9b43b'])
      k.glass.push([239.83, wy, wz, 0.06, 0.92, 0.92, '#263846'])
    }
    k.boxes.push([235.4, 6.6, -113.42, 1.15, 1.42, 0.12, '#d9b43b'])
    k.glass.push([235.4, 6.6, -113.37, 0.95, 1.22, 0.06, '#263846'])
    // Warm illuminated open passage recess at south base of BOX PLAZA tower (Photo 6 left)
    glow.lit.push([235.5, baseY + 1.65, -113.58, 2.3, 3.1, 0.14, '#f0be74'])
    heads.push([235.5, baseY + 2.4, -112.6])

    // Two warm-golden backlit horizontal-slat lattice light-frames on East Promenade (removed [-126.6] that blocked the breezeway!)
    for (const [lz, wZ] of [
      [-120.0, 2.4], // directly north of BOX PLAZA tower under "FAMILY 全家"
      [-144.8, 2.6], // NE corner backlit horizontal-slat lattice frame
    ] as [number, number][]) {
      const lx = 240.35
      k.boxes.push([lx, baseY + 1.85, lz, 0.22, 3.55, wZ, '#3c2f25'])
      glow.lit.push([lx + 0.08, baseY + 0.12, lz, 0.2, 0.14, wZ - 0.12, '#ffd46e'])
      glow.lit.push([lx + 0.06, baseY + 1.75, lz, 0.08, 3.3, wZ - 0.18, '#f0b858'])
      for (let sy = 0.38; sy <= 3.38; sy += 0.28) {
        k.boxes.push([lx + 0.12, baseY + sy, lz, 0.12, 0.055, wZ - 0.06, '#5e452f'])
      }
      for (const dz of [-wZ / 2 + 0.08, 0, wZ / 2 - 0.08]) {
        k.boxes.push([lx + 0.12, baseY + 1.85, lz + dz, 0.14, 3.5, 0.08, '#382c22'])
      }
      heads.push([lx + 0.9, baseY + 1.8, lz])
    }

    // Batch 3 (Real Photo 2): "湘西姑娘泡菜" + "NO YEYE NO TEA 爷爷不泡茶" (z=-124.5) + "邓幺妹鸡锁骨" (z=-135.2)
    glow.lit.push([240.25, baseY + 1.62, -121.4, 0.08, 2.55, 2.6, '#ffddb0'])
    glow.lit.push([236.4, baseY + 1.62, -124.52, 6.8, 2.55, 0.08, '#fff6e0'])
    glow.lit.push([240.38, baseY + 1.65, -135.2, 0.1, 2.6, 3.7, '#ff6834'])
    // Outdoor AC condenser perched above "邓幺妹鸡锁骨" corner (Real Photo 2 right!)
    k.boxes.push([240.15, 4.46, -133.6, 0.44, 0.65, 0.85, '#dcdbd2'])
    // Sleek black classical lamp post right at "邓幺妹鸡锁骨" front-south corner (Real Photo 2 right!)
    k.cylinders.push([240.95, baseY + 1.75, -133.0, 0.075, 3.45, 0.075, '#22262a'])
    k.boxes.push([240.95, baseY + 3.6, -133.0, 0.32, 0.4, 0.32, '#22262a'])
    glow.lit.push([240.95, baseY + 3.6, -133.0, 0.24, 0.3, 0.24, '#fff7dc'])
    heads.push([240.95, baseY + 3.4, -133.0], [236.4, baseY + 2.5, -126.2], [241.0, baseY + 2.4, -135.2])
    // Two slim slanted wooden menu easels right outside "NO YEYE NO TEA 爷爷不泡茶" (Real Photo 2 left!)
    for (const ex of [238.5, 237.65]) {
      k.boxes.push([ex, baseY + 0.56, -125.0, 0.46, 0.88, 0.05, '#c9b898', 0, -0.22])
      k.boxes.push([ex, baseY + 0.56, -124.84, 0.46, 0.88, 0.05, '#9d8c70', 0, 0.22])
    }

    // Grand Staircase positioned cleanly in the south-center of the wide breezeway (stZ = -128.4, stW = 2.35),
    // climbing WEST from x = 228.4 up to 2F deck at x = 222.0, leaving a wide 4.0 m open tunnel to its north (z = -133.1..-129.8)!
    const stStartX = 228.4,
      stEndX = 222.0,
      stZ = -128.4,
      stW = 2.35,
      stTopY = 4.14
    const stRise = stTopY - baseY
    for (let s = 0; s < 18; s++) {
      const t = (s + 0.5) / 18
      const sx = stStartX + (stEndX - stStartX) * t
      const stepTop = baseY + (stRise * (s + 1)) / 18
      // Brushed light-medium architectural grey concrete risers & treads (NOT pitch black!)
      k.boxes.push([sx, baseY + (stepTop - baseY) / 2, stZ, 0.37, stepTop - baseY, stW, '#8b9094'])
      k.pave([sx, stZ, 0.39, stW + 0.04], s % 2 ? '#bcc0bc' : '#aeb2ae', stepTop + 0.02, 0.055)
    }
    // Slim dark steel support columns framing the covered lounge & stair base (Real Photo 2 center-left!)
    for (const [cx, cz] of [
      [234.8, -126.6],
      [231.5, -126.6],
      [228.4, -127.0],
    ] as [number, number][]) {
      k.slab([cx, cz, 0.42, 0.42], '#a8a7a0', baseY + 0.16, 0.18)
      k.steel.push([cx, baseY + 2.04, cz, 0.18, 3.78, 0.18, '#3a3f46'])
    }
    const stLen = Math.hypot(stStartX - stEndX, stRise)
    const stPitch = Math.atan2(stRise, stStartX - stEndX)
    for (const sz of [stZ - stW / 2 - 0.06, stZ + stW / 2 + 0.06]) {
      k.steel.push([(stStartX + stEndX) / 2, baseY + stRise / 2, sz, stLen, 0.24, 0.08, '#464d55', 0, 0, -stPitch])
      k.steel.push([(stStartX + stEndX) / 2, baseY + stRise / 2 + 1.04, sz, stLen, 0.055, 0.055, '#e2be34', 0, 0, -stPitch])
      k.steel.push([(stStartX + stEndX) / 2, baseY + stRise / 2 + 0.56, sz, stLen, 0.024, 0.024, '#deb934', 0, 0, -stPitch])
      k.steel.push([(stStartX + stEndX) / 2, baseY + stRise / 2 + 0.16, sz, stLen, 0.045, 0.045, '#e2be34', 0, 0, -stPitch])
      for (let p = 0; p <= 16; p++) {
        const pt = p / 16
        const px = stStartX + (stEndX - stStartX) * pt
        const py = baseY + stRise * pt
        k.steel.push([px, py + 0.56, sz, 0.026, 0.98, 0.026, '#deb934'])
      }
    }

    // Batch 6: Continuous 2-Step Storefront Thresholds + Covered Lounge & Dining Tables (4-legged realistic chairs!)
    for (const [sx, sDir, z0, z1] of [
      [219.35, 1, -144.8, -133.5], // West inner NW storefront steps
      [219.35, 1, -124.2, -115.2], // West inner SW storefront steps
      [232.1, -1, -144.8, -133.2], // East inner NE storefront steps
      [232.1, -1, -124.4, -120.0], // East inner SE storefront steps
    ] as [number, number, number, number][]) {
      const len = z1 - z0
      const midZ = (z0 + z1) / 2
      k.pave([sx + sDir * 0.25, midZ, 0.56, len], '#b8b7af', baseY + 0.3, 0.3)
      k.pave([sx + sDir * 0.65, midZ, 0.42, len], '#a8a79f', baseY + 0.15, 0.16)
    }
    // Warm light-oak dining tables + proper 4-legged sage-green cafe chairs in the covered breezeway lounge & north food court!
    for (const [tx, tz] of [
      [234.6, -127.6],
      [231.6, -127.6],
      [223.8, -137.2],
      [228.0, -137.2],
      [223.8, -140.8],
      [228.0, -140.8],
    ] as [number, number][]) {
      k.boxes.push([tx, baseY + 0.74, tz, 1.56, 0.055, 0.84, '#ab8a64'])
      for (const dx of [-0.66, 0.66]) {
        for (const dz of [-0.34, 0.34]) {
          k.cylinders.push([tx + dx, baseY + 0.37, tz + dz, 0.032, 0.74, 0.032, '#343a40'])
        }
      }
      for (const side of [-1, 1]) {
        for (const dx of [-0.4, 0.4]) {
          const cz = tz + side * 0.62
          k.boxes.push([tx + dx, baseY + 0.44, cz, 0.44, 0.045, 0.42, '#6f8769'])
          k.boxes.push([tx + dx, baseY + 0.7, cz + side * 0.19, 0.44, 0.46, 0.045, '#627a5d'])
          for (const lx of [-0.18, 0.18]) {
            for (const lz of [-0.16, 0.16]) {
              k.cylinders.push([tx + dx + lx, baseY + 0.22, cz + lz, 0.02, 0.44, 0.02, '#343a40'])
            }
          }
        }
      }
    }
    // Overhead warm LED downlights spanning the wide 10.4 m E-W breezeway ceiling (Real Photo 2!)
    for (const lx of [231.5, 235.5, 239.2]) {
      for (const lz of [-127.2, -131.2]) {
        glow.lit.push([lx, 3.84, lz, 0.16, 0.04, 1.4, '#fff4d6'])
      }
    }
    // Slim metallic standee base & backing panel on south-left of breezeway mouth (Real Photo 2: "翼支付 满5减1")
    k.slab([237.2, -126.9, 0.38, 0.76], '#5a6066', baseY + 0.04, 0.07)
    k.steel.push([237.2, baseY + 0.88, -126.9, 0.05, 1.62, 0.72, '#343a40', 0.24])

    // Batch 6 (Photo 18 & Photo 4): Vibrant Inner Food Alley ("左左香 老潼关肉夹馍", "临榆炸鸡腿" on west; "广东肠粉" on east!)
    glow.lit.push([219.05, baseY + 1.55, -123.0, 0.08, 2.35, 2.8, '#fff0d0'])
    glow.lit.push([219.05, baseY + 1.55, -120.2, 0.08, 2.35, 2.5, '#ffbe6b'])
    glow.lit.push([232.16, baseY + 1.55, -123.2, 0.08, 2.35, 2.8, '#ffdfc0'])
    k.boxes.push([232.02, baseY + 3.16, -123.2, 0.16, 0.68, 3.05, '#c85822'])
    k.cylinders.push([221.2, baseY + 0.44, -121.4, 0.15, 0.88, 0.15, '#c42d22'])
    heads.push([220.4, baseY + 2.5, -122.0], [220.4, baseY + 2.5, -125.0], [231.2, baseY + 2.5, -123.2])

    // Batch 7 (Photos 19–21): "盒子超市" FLUSH at the user's RED ARROW on NW Pod south wall (x = 214.0, z = -133.52)
    // + Bright 2F "汀汀美业" east/west glazed storefronts + soft recessed indoor NW curtains + Luckin Coffee!
    glow.lit.push([214.0, 2.15, -133.52, 7.6, 2.45, 0.08, '#fff2cf'])
    heads.push([214.0, 2.8, -132.0])
    // 2F "汀汀美业" salon warm night glow & rotating barber pole (crisp east/west glass mullions come from BoxPlazaCompound)
    glow.lit.push([232.72, 5.75, -139.0, 0.08, 2.15, 6.4, '#e8f0f6'])
    // Dark steel rooftop sign mounting brackets for "8090汉堡工厂" & "旅游集散中心" on 2F NE front parapet
    for (const bz of [-142.8, -139.6, -137.4, -134.6]) {
      k.steel.push([239.95, 7.75, bz, 0.08, 0.48, 0.08, '#282d33'])
    }
    k.cylinders.push([232.65, 5.75, -143.6, 0.16, 0.92, 0.16, '#e8edf2'])
    k.cylinders.push([232.65, 5.75, -143.6, 0.17, 0.16, 0.17, '#c92e24'])
    k.cylinders.push([232.65, 6.02, -143.6, 0.17, 0.16, 0.17, '#2258a8'])
    k.boxes.push([232.6, 4.68, -135.2, 0.42, 0.64, 0.84, '#d9d8cf'])
    // 2F NW container warm night glow (crisp glass mullions handled cleanly by BoxPlazaCompound)
    glow.lit.push([217.78, 5.72, -138.8, 0.08, 2.0, 7.2, '#eef3f0'])
    // 2F Luckin Coffee royal-blue corrugated lower band on west & north faces (aligned to x = 234.4, w = 5.8)
    k.steel.push([231.46, 4.82, -122.0, 0.08, 1.32, 6.24, '#163c82'])
    k.steel.push([234.4, 4.82, -125.14, 5.84, 1.32, 0.08, '#163c82'])
    // Slim dark mounting brackets for "BOX PLAZA" roofline letters (Real Photo 2: no giant tall black truss!)
    for (const tz of [-133.5, -130.5, -127.5, -124.5]) {
      k.steel.push([238.9, 7.25, tz, 0.1, 0.65, 0.1, '#2b3036'])
    }

    // Batch 8: COMPLETE 2F Sky-Bridges & Terrace Deck aligned cleanly around the new stairwell (z = -130.1..-127.1)!
    // 1) Continuous South 2F Timber Bridge & Gallery Deck (z = -127.1..-115.2)
    for (let px = 220.4; px <= 231.6; px += 0.34) {
      k.boxes.push([px, 4.13, -121.15, 0.3, 0.06, 11.9, Math.round(px * 3) % 2 ? '#6b5848' : '#5f4e40'])
    }
    k.slab([226.0, -122.6, 11.4, 8.8], '#c9c6be', 4.0, 0.05)
    k.steel.push([226.0, 4.02, -127.1, 11.6, 0.24, 0.16, '#394047'])
    // 2) Complete 2F North Terrace Deck covering the entire north inner food alley & open E-W tunnel (x = 220.4..231.6, z = -145.5..-130.1)
    k.slab([226.0, -137.8, 11.4, 15.4], '#353a40', 4.04, 0.16)
    for (let px = 220.4; px <= 231.6; px += 0.34) {
      k.boxes.push([px, 4.13, -137.8, 0.3, 0.06, 15.4, Math.round(px * 3) % 2 ? '#6b5848' : '#5f4e40'])
    }
    // Photo 4 authentic underside ceiling: dark corrugated steel deck + exposed charcoal steel I-beam cross-rafters + warm downlights
    k.steel.push([226.0, 3.92, -137.8, 11.2, 0.06, 15.2, '#272c32'])
    for (let bz = -145.0; bz <= -130.6; bz += 0.95) {
      k.steel.push([226.0, 3.8, bz, 11.1, 0.16, 0.1, '#31373e'])
    }
    for (let bx = 221.0; bx <= 231.0; bx += 2.0) {
      k.steel.push([bx, 3.86, -137.8, 0.08, 0.09, 15.2, '#24292e'])
    }
    for (const lz of [-132.0, -135.5, -139.0, -142.5]) {
      glow.lit.push([226.0, 3.74, lz, 0.36, 0.04, 1.4, '#ffebbc'])
      heads.push([226.0, 3.4, lz])
    }
    // Twin crisp white PVC conduit pipes along north eave & stairwell beam lip (Photo 4 top)
    for (const py of [3.76, 3.84]) {
      k.cylinders.push([226.0, py, -145.42, 0.025, 11.2, 0.025, '#eceee9', 0, 0, Math.PI / 2])
    }
    // Yellow wire-mesh safety guardrail framing ONLY the north edge of the stairwell opening (z = -130.1)
    for (const ry of [4.26, 4.74, 5.24]) {
      k.steel.push([226.0, ry, -130.1, 11.2, ry === 4.74 ? 0.022 : 0.052, 0.052, '#e2be34'])
    }
    for (let rx = 220.4; rx <= 231.65; rx += 0.48) {
      k.steel.push([rx, 4.74, -130.1, 0.024, 1.02, 0.024, '#deb934'])
    }
    // Furnish the complete 2F North Terrace Plaza (y = 4.14 m): 2 warm beige double-tiered umbrellas, slatted tables & corner planters
    addCafeParasol(k, glow, beigeCanopies, 223.8, 4.14, -139.2, heads, 'beige')
    addCafeParasol(k, glow, beigeCanopies, 228.4, 4.14, -139.2, heads, 'beige')
    for (const tz of [-135.2, -142.6]) {
      k.boxes.push([226.0, 4.88, tz, 1.7, 0.055, 0.88, '#8a6c4e'])
      for (const dx of [-0.72, 0.72]) {
        for (const dz of [-0.36, 0.36]) {
          k.cylinders.push([226.0 + dx, 4.51, tz + dz, 0.035, 0.74, 0.035, '#2e3338'])
        }
      }
      for (const side of [-1, 1]) {
        for (const dx of [-0.42, 0.42]) {
          k.boxes.push([226.0 + dx, 4.58, tz + side * 0.64, 0.44, 0.045, 0.44, '#c2a984'])
          k.boxes.push([226.0 + dx, 4.84, tz + side * 0.82, 0.44, 0.46, 0.045, '#b49a74'])
          k.cylinders.push([226.0 + dx, 4.36, tz + side * 0.64, 0.03, 0.44, 0.03, '#2e3338'])
        }
      }
    }
    // 4 modern rectangular timber-and-steel planters framing the 2F North Terrace edges
    for (const [px, pz] of [
      [221.5, -144.4],
      [230.5, -144.4],
      [221.5, -131.4],
      [230.5, -131.4],
    ] as [number, number][]) {
      k.boxes.push([px, 4.44, pz, 1.45, 0.54, 0.56, '#5c4b3c'])
      k.boxes.push([px, 4.72, pz, 1.49, 0.05, 0.6, '#363b40'])
      for (const dx of [-0.4, 0, 0.4]) {
        k.foliage.push([px + dx, 4.92, pz, 0.42, 0.42, 0.42, dx === 0 ? '#4f7336' : '#3d5e2b'])
      }
    }
    // Yellow wire-mesh guardrail framing the south edge of the open stairwell (z = -127.1, x = 220.4..231.6)
    for (const ry of [4.26, 4.74, 5.24]) {
      k.steel.push([226.0, ry, -127.1, 11.2, ry === 4.74 ? 0.022 : 0.052, 0.052, '#e2be34'])
    }
    for (let rx = 220.4; rx <= 231.65; rx += 0.48) {
      k.steel.push([rx, 4.74, -127.1, 0.024, 1.02, 0.024, '#deb934'])
    }
    // Cozy 2F South Study/Cafe Container overlooking the 2F timber deck (x = 225.2, z = -117.5, Photo 22 right)
    k.steel.push([225.2, 5.72, -117.6, 9.6, 3.2, 3.8, '#46382e'])
    // Parapet coping + weathered standing-seam roof ribs on 2F South Study Container (non-boxy aerial look)
    k.steel.push([225.2, 7.36, -115.76, 9.72, 0.14, 0.14, '#353a40'])
    k.steel.push([225.2, 7.36, -119.44, 9.72, 0.14, 0.14, '#353a40'])
    k.steel.push([225.2, 7.33, -117.6, 9.48, 0.04, 3.56, '#5e6368'])
    for (let rx = 220.8; rx <= 229.6; rx += 0.46) {
      k.steel.push([rx, 7.36, -117.6, 0.085, 0.032, 3.55, '#4a4f55'])
    }
    // Realistic low-profile weathered metallic HVAC condensers & ducts on 2F container roofs (no bright white dice!)
    for (const [hx, hy, hz, hw, hd] of [
      [235.8, 7.56, -142.0, 0.92, 0.62],
      [237.1, 7.56, -135.8, 0.86, 0.58],
      [213.9, 7.52, -141.4, 0.88, 0.6],
      [214.9, 7.52, -136.4, 0.82, 0.56],
      [212.9, 7.32, -118.4, 0.84, 0.58],
      [227.6, 7.36, -117.4, 0.86, 0.56],
    ] as [number, number, number, number, number][]) {
      k.steel.push([hx, hy + 0.04, hz, hw + 0.08, 0.08, hd + 0.08, '#383d42'])
      k.steel.push([hx, hy + 0.28, hz, hw, 0.44, hd, '#7e848a'])
      k.cylinders.push([hx, hy + 0.51, hz, Math.min(hw, hd) * 0.38, 0.04, Math.min(hw, hd) * 0.38, '#2d3237'])
    }
    // Galvanized rooftop ventilation duct run on 2F NE & NW containers
    k.metal.push([234.6, 7.66, -138.8, 0.32, 0.24, 5.8, '#8d949a'])
    k.metal.push([212.8, 7.62, -138.8, 0.3, 0.22, 4.8, '#8d949a'])
    glow.lit.push([225.2, 5.68, -119.52, 8.2, 2.35, 0.08, '#d8e8f4'])
    for (const cx of [222.2, 225.2, 228.2]) {
      k.boxes.push([cx, 5.68, -119.44, 1.0, 2.25, 0.06, '#5c8aa6'])
      k.boxes.push([cx, 5.02, -119.1, 1.4, 0.05, 0.65, '#8c6444'])
    }
    k.boxes.push([225.2, 5.68, -119.56, 0.14, 2.4, 0.1, '#262b30'])
    // Stacked 3-tier white louvered AC rack against Luckin Coffee container south-west flank (x = 231.35)
    k.boxes.push([231.35, 5.45, -118.6, 0.56, 2.45, 0.96, '#d8dad4'])
    for (let ay = 4.4; ay <= 6.55; ay += 0.16) {
      k.boxes.push([231.04, ay, -118.6, 0.06, 0.045, 0.98, '#eef0ec'])
    }
    // White steel fire-hydrant cabinet ("消火栓") tucked cleanly against 2F NW wall (keeping stair landing unobstructed!)
    k.steel.push([218.0, 4.76, -132.4, 0.36, 1.15, 0.72, '#e2e5e8'])
    k.glass.push([218.19, 4.76, -132.4, 0.04, 0.98, 0.58, '#4a626b'])
    k.boxes.push([218.21, 4.86, -132.4, 0.03, 0.22, 0.36, '#b82e24'])
    heads.push([226.0, 6.0, -128.5], [231.5, 6.0, -139.0], [225.2, 5.6, -121.0])

    // 2F luckin coffee circular navy deer emblem (removed dark umbrellas blocking white Luckin facade in Real Photo 2!)
    k.cylinders.push([237.4, 5.55, -122.0, 0.82, 0.08, 0.82, '#1e355e', 0, 0, Math.PI / 2])
    // Batch 4 (Photos 10–12): "饿魔卤菜" (yellow-trimmed frame) + "花小小新疆炒米粉" (removed overlapping umbrella under 2F deck)
    k.boxes.push([240.48, baseY + 0.14, -139.4, 0.1, 0.08, 3.2, '#deb934'])
    k.boxes.push([240.48, baseY + 1.65, -141.0, 0.1, 3.05, 0.08, '#deb934'])
    k.boxes.push([240.48, baseY + 1.65, -137.8, 0.1, 3.05, 0.08, '#deb934'])
    glow.lit.push([240.42, baseY + 1.62, -142.8, 0.09, 2.55, 2.8, '#ffd8a8'])
    heads.push([241.2, baseY + 2.4, -142.8])
    // Red-Brick Arch Corridor (MarketWalk true axis x = 224.0, z = -165.4..-149.1): warm arch soffit lights & framing lamps
    // (Granite steps are built flush against MarketWalk in MarketWalk.tsx!)
    for (let az = -150.7; az >= -164.0; az -= 3.26) {
      glow.lit.push([224.0, 3.88, az, 0.45, 0.05, 0.45, '#ffdf9a'])
    }
    heads.push([224.0, 3.4, -154.0], [224.0, 3.4, -160.5])
    for (const [lx, lz] of [
      [227.6, -148.8],
      [220.4, -148.8],
    ] as [number, number][]) {
      k.cylinders.push([lx, baseY + 1.75, lz, 0.085, 3.4, 0.085, '#22262a'])
      k.boxes.push([lx, baseY + 3.55, lz, 0.32, 0.4, 0.32, '#22262a'])
      glow.lit.push([lx, baseY + 3.55, lz, 0.24, 0.3, 0.24, '#fff7dc'])
      heads.push([lx, baseY + 3.5, lz])
    }

    // Batch 5 (Photos 13–15): NE Pod North Face ("旺铺招租", z = -145.55) + Inner Courtyard columns strictly under 2F bridges!
    {
      k.boxes.push([237.6, baseY + 1.65, -145.52, 1.55, 2.55, 0.1, '#282d32'])
      for (let ly = 0.48; ly <= 2.65; ly += 0.18) {
        k.steel.push([237.6, baseY + ly, -145.58, 1.42, 0.045, 0.06, '#52585e'])
      }
      k.boxes.push([236.75, baseY + 1.65, -145.56, 0.08, 2.95, 0.08, '#deb934'])
      k.boxes.push([234.6, baseY + 3.12, -145.82, 3.6, 0.07, 0.62, '#25292d'])

      // H-beam support columns seated strictly under the 3 real 2F sky-bridges (ZERO orphan columns in empty air!)
      for (const cx of [220.5, 231.5]) {
        for (const cz of [-125.5, -133.8, -144.15]) {
          k.slab([cx, cz, 0.56, 0.56], '#a8a7a0', baseY + 0.22, 0.24)
          k.steel.push([cx, baseY + 2.02, cz, 0.22, 3.75, 0.22, '#4a3a30'])
        }
      }
      // Exposed dark charcoal steel I-beam cross-rafters + corrugated soffit + twin white PVC conduit pipes under 2F south bridge (Photo 4!)
      k.steel.push([226.0, 3.92, -122.6, 11.2, 0.06, 8.8, '#272c32'])
      for (let bz = -126.8; bz <= -118.4; bz += 0.92) {
        k.steel.push([226.0, 3.81, bz, 11.1, 0.16, 0.1, '#31373e'])
      }
      for (let bx = 220.6; bx <= 231.4; bx += 0.72) {
        k.steel.push([bx, 3.88, -122.6, 0.06, 0.06, 8.7, '#1f2428'])
      }
      // Twin crisp white electrical conduit pipes running along stairwell fascia lip (Photo 4 top)
      for (const py of [3.76, 3.84]) {
        k.cylinders.push([226.0, py, -127.02, 0.025, 11.2, 0.025, '#eceee9', 0, 0, Math.PI / 2])
        k.cylinders.push([226.0, py, -130.12, 0.025, 11.2, 0.025, '#eceee9', 0, 0, Math.PI / 2])
      }
      k.boxes.push([231.4, baseY + 0.56, -134.8, 0.52, 1.12, 0.58, '#464a50'])
      k.boxes.push([231.4, baseY + 1.14, -134.8, 0.56, 0.06, 0.62, '#34383d'])
      glow.lit.push([219.1, baseY + 1.62, -127.6, 0.08, 2.45, 5.2, '#ffe0a6'])
      heads.push([225.4, baseY + 2.6, -127.6], [225.4, baseY + 2.6, -138.0])
    }

    // Tall slender cream-and-charcoal vertical light columns along East Promenade & curved lawn (Video B 00:10–00:11)
    for (const [lx, lz] of [
      [248.2, -124.0],
      [248.2, -138.0],
      [248.0, -158.2],
    ] as [number, number][]) {
      k.slab([lx, lz, 0.44, 0.44], '#6d7074', baseY + 0.08, 0.14)
      k.steel.push([lx, baseY + 1.85, lz, 0.24, 3.48, 0.24, '#2c3137'])
      k.boxes.push([lx, baseY + 1.85, lz, 0.14, 3.05, 0.26, '#f0e6c4'])
      k.boxes.push([lx, baseY + 1.85, lz, 0.26, 3.05, 0.14, '#f0e6c4'])
      glow.lit.push([lx, baseY + 1.85, lz, 0.15, 3.02, 0.27, '#ffefba'])
      glow.lit.push([lx, baseY + 1.85, lz, 0.27, 3.02, 0.15, '#ffefba'])
      k.steel.push([lx, baseY + 3.63, lz, 0.3, 0.08, 0.3, '#262b30'])
      heads.push([lx, baseY + 3.3, lz])
    }

    // Blue "电动车充电区 / P 电动车停放区" directional sign on twin yellow-and-black striped posts in east lawn bamboo edge (Video B 00:11–00:15)
    {
      const sx = 249.8,
        sz = -161.6
      for (const dx of [-0.52, 0.52]) {
        for (let b = 0; b < 8; b++) {
          k.cylinders.push([sx + dx, baseY + 0.16 + b * 0.28, sz, 0.042, 0.28, 0.042, b % 2 ? '#e6bc2c' : '#22262b'])
        }
      }
      k.steel.push([sx, baseY + 2.02, sz, 1.38, 0.88, 0.055, '#195ca8'])
    }

    // Dual dark-grey sorting trash bins beside the east crosswalk & curved lawn corner (Video B 00:08–00:10)
    {
      const tx = 252.8,
        tz = -156.2
      for (const dz of [-0.28, 0.28]) {
        k.steel.push([tx, baseY + 0.48, tz + dz, 0.42, 0.92, 0.46, '#434950'])
        k.steel.push([tx, baseY + 0.96, tz + dz, 0.46, 0.07, 0.5, '#2b3036'])
        k.boxes.push([tx + 0.22, baseY + 0.72, tz + dz, 0.02, 0.16, 0.32, dz < 0 ? '#2b6cb5' : '#5f676e'])
      }
    }

    // Black tapered classical pedestal lamp posts at SE corner & along East Promenade
    for (const [lx, lz] of [
      [240.2, -112.4],
      [243.2, -135.8],
    ] as [number, number][]) {
      k.cylinders.push([lx, baseY + 1.75, lz, 0.09, 3.5, 0.09, '#22262a'])
      k.boxes.push([lx, baseY + 3.65, lz, 0.34, 0.42, 0.34, '#22262a'])
      glow.lit.push([lx, baseY + 3.65, lz, 0.26, 0.32, 0.26, '#fff7dc'])
      heads.push([lx, baseY + 3.6, lz])
    }

    // Second curved gooseneck silver streetlamp near SE roundabout zebra crossing (Photos 4 & 5 right)
    const lx2 = 243.5,
      lz2 = -109.5,
      ly2 = 0.23
    const lampCurve2 = new CatmullRomCurve3([
      new Vector3(lx2, ly2, lz2),
      new Vector3(lx2, ly2 + 4.4, lz2),
      new Vector3(lx2 - 0.15, ly2 + 5.7, lz2 + 0.35),
      new Vector3(lx2 - 0.55, ly2 + 6.35, lz2 + 1.15),
      new Vector3(lx2 - 0.95, ly2 + 6.55, lz2 + 1.85),
    ])
    tubes.push(new TubeGeometry(lampCurve2, 24, 0.068, 10, false))
    k.boxes.push([lx2 - 0.95, ly2 + 6.52, lz2 + 1.92, 0.32, 0.12, 0.58, '#cfd4d8', -0.35])
    glow.lit.push([lx2 - 0.95, ly2 + 6.44, lz2 + 1.92, 0.24, 0.06, 0.44, '#fff9e6', -0.35])
    heads.push([lx2 - 0.95, ly2 + 6.1, lz2 + 1.9])
  }

  // 1c. Photos 3 & 5: West Frontage ("盒子超市", "一只酸奶牛" + "巨美") 2-step granite plinth,
  // two beige double-tiered patio umbrellas + tan rattan armchairs, A-frame menu, drain/manhole, & SW white kiosk!
  {
    const westDeckY = 0.62
    // Continuous 2-step brushed light-granite threshold plinth running along BOTH West Pods (Photos 3 & 5!)
    for (const [z0, z1] of [
      [-147.6, -133.6],
      [-121.7, -114.7],
    ] as [number, number][]) {
      const len = z1 - z0
      const midZ = (z0 + z1) / 2
      k.pave([208.82, midZ, 0.42, len], '#b6b7b2', westDeckY + 0.26, 0.26)
      k.pave([208.45, midZ, 0.38, len], '#a6a8a3', westDeckY + 0.13, 0.13)
    }
    // 2 warm beige double-tiered patio umbrellas + tan woven rattan cafe armchairs in front of "一只酸奶牛" (Photo 5!)
    addCafeParasol(k, glow, beigeCanopies, 207.95, westDeckY, -115.6, heads, 'beige')
    addCafeParasol(k, glow, beigeCanopies, 207.95, westDeckY, -118.4, heads, 'beige')
    // Extra tan rattan armchairs lined casually along the stone curb (Photo 5 foreground right!)
    for (const cz of [-116.5, -117.15, -117.8]) {
      k.boxes.push([207.48, westDeckY + 0.44, cz, 0.44, 0.045, 0.44, '#c2a984', 0.12])
      k.boxes.push([207.3, westDeckY + 0.68, cz, 0.05, 0.44, 0.42, '#b49a74', 0.12])
      k.cylinders.push([207.48, westDeckY + 0.22, cz, 0.03, 0.44, 0.03, '#8c7658'])
    }
    // Wooden-frame chalkboard A-frame menu easel right beside "一只酸奶牛" SW steps (Photo 5 left)
    k.boxes.push([208.48, westDeckY + 0.46, -114.85, 0.06, 0.92, 0.56, '#3b332c', 0, 0, -0.18])
    k.boxes.push([208.28, westDeckY + 0.46, -114.85, 0.06, 0.92, 0.56, '#2f2924', 0, 0, 0.18])
    // Cast-iron round manhole cover + slotted rectangular stormwater drain grate on SW stone walkway (Photo 5!)
    k.cylinders.push([207.72, westDeckY + 0.015, -117.45, 0.34, 0.025, 0.34, '#4c4f52'])
    k.boxes.push([207.38, westDeckY + 0.015, -117.55, 0.28, 0.025, 0.46, '#393e42'])
    // Compact white fiberglass/steel security & utility kiosk on SW lawn beyond the umbrellas (Photo 5 background!)
    {
      const kx = 206.4,
        kz = -108.8,
        ky = 0.14
      k.slab([kx, kz, 2.3, 1.9], '#9e9f9a', ky + 0.08, 0.14)
      k.steel.push([kx, ky + 1.24, kz, 2.05, 2.18, 1.65, '#eceee9'])
      k.steel.push([kx, ky + 2.42, kz, 2.34, 0.18, 1.94, '#dcdfd9'])
      k.boxes.push([kx, ky + 1.38, kz - 0.84, 1.38, 0.92, 0.06, '#2b3238'])
      k.glass.push([kx, ky + 1.38, kz - 0.86, 1.24, 0.78, 0.04, '#4e6775'])
      k.boxes.push([kx + 1.04, ky + 1.38, kz, 0.06, 0.92, 1.02, '#2b3238'])
      k.glass.push([kx + 1.06, ky + 1.38, kz, 0.04, 0.78, 0.88, '#4e6775'])
    }
    // Warm golden corner window glow on SW Pod ("一只酸奶牛" & "巨美") & NW Pod ("盒子超市")
    glow.lit.push([209.08, 2.05, -116.8, 0.08, 2.4, 3.4, '#ffe5a8'])
    glow.lit.push([209.08, 2.05, -120.4, 0.08, 2.4, 3.2, '#e2eef8'])
    glow.lit.push([209.08, 1.95, -137.3, 0.08, 2.3, 3.1, '#fff4dc'])
    heads.push([208.0, 2.8, -117.5], [208.0, 2.8, -137.3])
    // 3 iconic grey granite ball bollards flanking the SW zebra crossing (Photo 2 & Photo 5)
    addGraniteBall(204.2, 0.14, -112.8, 0.28)
    addGraniteBall(206.5, 0.14, -113.0, 0.28)
    addGraniteBall(208.2, 0.14, -113.0, 0.28)
    // Smooth spherical granite bollards along Box Plaza east curb (Video B 00:05–00:10)
    for (let bz = -164; bz <= -114; bz += 3.8) {
      addGraniteBall(254.2, 0.23, bz, 0.22)
    }
  }

  // 1d. Photo 3 center: Graceful curved gooseneck silver streetlamp on south road curb (x = 222.8, z = -112.2)
  {
    const lx = 222.8,
      lz = -112.2,
      ly = 0.23
    const lampCurve = new CatmullRomCurve3([
      new Vector3(lx, ly, lz),
      new Vector3(lx, ly + 4.4, lz),
      new Vector3(lx + 0.15, ly + 5.7, lz + 0.35),
      new Vector3(lx + 0.55, ly + 6.35, lz + 1.15),
      new Vector3(lx + 0.95, ly + 6.55, lz + 1.85),
    ])
    tubes.push(new TubeGeometry(lampCurve, 24, 0.068, 10, false))
    k.boxes.push([lx + 0.95, ly + 6.52, lz + 1.92, 0.32, 0.12, 0.58, '#cfd4d8', 0.35])
    glow.lit.push([lx + 0.95, ly + 6.44, lz + 1.92, 0.24, 0.06, 0.44, '#fff9e6', 0.35])
    heads.push([lx + 0.95, ly + 6.1, lz + 1.9])
  }

  // 1e. Photo 1 right: Silver-white electrical/telecom substation cabinet with white steel safety cage on south lawn
  {
    const sx = 234.5,
      sz = -91.5,
      sy = 0.12
    k.slab([sx, sz, 2.5, 2.0], '#9e9f9b', sy + 0.14, 0.28)
    k.steel.push([sx, sy + 1.38, sz, 2.15, 2.2, 1.65, '#cfd4d6'])
    k.slab([sx, sz, 2.38, 1.88], '#7c8286', sy + 2.52, 0.1)
    // Protective white steel lattice cage in front of cabinet doors
    for (let u = -0.7; u <= 0.7; u += 0.18) {
      k.steel.push([sx + u, sy + 0.95, sz + 1.15, 0.03, 1.35, 0.03, '#e2e6e8'])
    }
    k.steel.push([sx, sy + 1.62, sz + 1.15, 1.48, 0.04, 0.04, '#e2e6e8'])
    k.steel.push([sx, sy + 0.32, sz + 1.15, 1.48, 0.04, 0.04, '#e2e6e8'])
    for (const s of [-0.72, 0.72]) {
      k.steel.push([sx + s, sy + 0.95, sz + 0.96, 0.04, 1.35, 0.38, '#d4d9dc'])
    }
  }

  const ballsGeo = spheres.length ? mergeGeometries(spheres) : null
  const polesGeo = tubes.length ? mergeGeometries(tubes) : null
  const brownUmbrellaGeo = brownCanopies.length ? mergeGeometries(brownCanopies) : null
  const beigeUmbrellaGeo = beigeCanopies.length ? mergeGeometries(beigeCanopies) : null
  return { kit: k, glow, stemsGeo: detail.geometry(), ballsGeo, polesGeo, brownUmbrellaGeo, beigeUmbrellaGeo, heads }
}

export function BoxPlazaCraft({ night }: { night: boolean }) {
  const layout = useMemo(() => buildBoxCraftLayout(), [])
  const tex = useMemo(() => createBatch1Textures(), [])

  useEffect(() => {
    return () => {
      tex.guoshu.dispose()
      tex.poster.dispose()
      tex.yogurt.dispose()
      tex.jumei.dispose()
      tex.family.dispose()
      tex.xiangxi.dispose()
      tex.shikang.dispose()
      tex.yeye.dispose()
      tex.jisuogu.dispose()
      tex.luckin.dispose()
      tex.joys.dispose()
      tex.emolu.dispose()
      tex.huaxiaoxiao.dispose()
      tex.tourism.dispose()
      tex.zhaozu.dispose()
      tex.zuozuoxiang.dispose()
      tex.linyu.dispose()
      tex.chaoshi.dispose()
      tex.heziSign.dispose()
      tex.heziShelves.dispose()
      tex.tingting.dispose()
      tex.luckinDeer.dispose()
      tex.heziWest.dispose()
      tex.sevenUpPoster.dispose()
      tex.changfen.dispose()
      tex.chargingSign.dispose()
      tex.menuBoard.dispose()
      tex.yeyeWindow.dispose()
      tex.jisuoguWindow.dispose()
      tex.promoStandee.dispose()
      layout.stemsGeo.dispose()
      layout.ballsGeo?.dispose()
      layout.polesGeo?.dispose()
      layout.brownUmbrellaGeo?.dispose()
      layout.beigeUmbrellaGeo?.dispose()
    }
  }, [tex, layout])

  return (
    <group>
      <SiteKit kit={layout.kit} />
      <mesh geometry={layout.stemsGeo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.85} />
      </mesh>
      {layout.ballsGeo && (
        <mesh geometry={layout.ballsGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#b9b7b0" roughness={0.42} metalness={0.08} />
        </mesh>
      )}
      {layout.polesGeo && (
        <mesh geometry={layout.polesGeo} castShadow>
          <meshStandardMaterial color="#c9cfd4" roughness={0.35} metalness={0.62} />
        </mesh>
      )}
      {layout.brownUmbrellaGeo && (
        <mesh geometry={layout.brownUmbrellaGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#9e8973" roughness={0.82} side={DoubleSide} />
        </mesh>
      )}
      {layout.beigeUmbrellaGeo && (
        <mesh geometry={layout.beigeUmbrellaGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#cdb99d" roughness={0.8} side={DoubleSide} />
        </mesh>
      )}

      {/* Batch 1 Storefront Signage (Photos 2 & 3) */}
      {/* "果叔" sunny-yellow fascia on SW Pod south face */}
      <mesh position={[214.0, 3.68, -113.97]}>
        <planeGeometry args={[9.6, 0.56]} />
        <meshStandardMaterial
          map={tex.guoshu}
          emissive={night ? '#d9a428' : '#000000'}
          emissiveIntensity={night ? 0.55 : 0}
          roughness={0.45}
        />
      </mesh>
      {/* "人气推荐" glowing poster right of Guoshu door */}
      <mesh position={[217.55, 2.05, -114.56]}>
        <planeGeometry args={[2.1, 2.2]} />
        <meshStandardMaterial
          map={tex.poster}
          emissive={night ? '#f6f0dc' : '#000000'}
          emissiveIntensity={night ? 0.45 : 0}
          roughness={0.5}
        />
      </mesh>
      {/* "一只酸奶牛" corner fascia facing west toward zebra crossing */}
      <mesh position={[208.92, 3.62, -116.8]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.9, 0.56]} />
        <meshStandardMaterial
          map={tex.yogurt}
          emissive={night ? '#e8c456' : '#000000'}
          emissiveIntensity={night ? 0.5 : 0}
          roughness={0.42}
        />
      </mesh>
      {/* "巨美" charcoal fascia sign box north of "一只酸奶牛" */}
      <mesh position={[208.92, 3.55, -120.4]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.2, 0.54]} />
        <meshStandardMaterial
          map={tex.jumei}
          emissive={night ? '#a8b8c8' : '#000000'}
          emissiveIntensity={night ? 0.35 : 0}
          roughness={0.45}
        />
      </mesh>
      {/* "FAMILY 全家" glowing channel signs on south frontage & east lattice frame */}
      <mesh position={[229.0, 3.92, -114.22]}>
        <planeGeometry args={[3.8, 0.68]} />
        <meshBasicMaterial map={tex.family} transparent alphaTest={0.05} side={DoubleSide} />
      </mesh>
      <mesh position={[240.82, 3.95, -120.4]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.9, 0.56]} />
        <meshBasicMaterial map={tex.family} transparent alphaTest={0.05} side={DoubleSide} />
      </mesh>

      {/* East Promenade & Breezeway Storefronts aligned cleanly to wide 10.4 m breezeway (Real Photo 2!) */}
      <mesh position={[240.2, 3.35, -121.3]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.3, 0.56]} />
        <meshStandardMaterial
          map={tex.xiangxi}
          emissive={night ? '#d4b47c' : '#000000'}
          emissiveIntensity={night ? 0.55 : 0}
        />
      </mesh>
      <mesh position={[240.2, 3.35, -123.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.8, 0.54]} />
        <meshStandardMaterial
          map={tex.shikang}
          emissive={night ? '#d9b25c' : '#000000'}
          emissiveIntensity={night ? 0.6 : 0}
        />
      </mesh>
      {/* "NO YEYE NO TEA 爷爷不泡茶" bright warm-lit interior window & fascia along breezeway south face (z = -124.5) */}
      <mesh position={[236.4, 3.32, -124.54]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[6.8, 0.72]} />
        <meshStandardMaterial
          map={tex.yeye}
          emissive="#fff4d8"
          emissiveIntensity={night ? 0.85 : 0.28}
        />
      </mesh>
      <mesh position={[236.4, 1.64, -124.52]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[7.2, 2.65]} />
        <meshStandardMaterial
          map={tex.yeyeWindow}
          emissive="#ffebc2"
          emissiveIntensity={night ? 0.75 : 0.22}
          roughness={0.32}
        />
      </mesh>
      {/* "邓幺妹鸡锁骨" vivid glowing orange-red open counter & white lightbox sign (Real Photo 2 right!) */}
      <mesh position={[240.38, 3.42, -135.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.5, 0.68]} />
        <meshStandardMaterial
          map={tex.jisuogu}
          emissive="#ffffff"
          emissiveIntensity={night ? 0.85 : 0.25}
        />
      </mesh>
      <mesh position={[240.38, 1.66, -135.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.75, 2.75]} />
        <meshStandardMaterial
          map={tex.jisuoguWindow}
          emissive="#ff6228"
          emissiveIntensity={night ? 0.82 : 0.32}
          roughness={0.38}
        />
      </mesh>
      {/* Real Photo 2 (Breezeway front-left): Printed blue & red promotional standee ("每周二三四 满5元减1元") */}
      <mesh position={[237.24, 1.11, -126.9]} rotation={[0, Math.PI / 2 + 0.24, 0]}>
        <planeGeometry args={[0.7, 1.56]} />
        <meshStandardMaterial map={tex.promoStandee} roughness={0.48} />
      </mesh>
      <mesh position={[237.16, 1.11, -126.9]} rotation={[0, -Math.PI / 2 + 0.24, 0]}>
        <planeGeometry args={[0.7, 1.56]} />
        <meshStandardMaterial map={tex.promoStandee} roughness={0.48} />
      </mesh>
      <mesh position={[237.5, 7.72, -122.0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[4.0, 0.76]} />
        <meshStandardMaterial
          map={tex.luckin}
          emissive={night ? '#5a82c4' : '#000000'}
          emissiveIntensity={night ? 0.45 : 0}
        />
      </mesh>
      <mesh position={[240.12, 8.08, -141.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[4.4, 0.88]} />
        <meshBasicMaterial map={tex.joys} transparent alphaTest={0.05} side={DoubleSide} />
      </mesh>
      <mesh position={[240.12, 8.02, -136.0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[4.0, 0.8]} />
        <meshBasicMaterial map={tex.tourism} transparent alphaTest={0.05} side={DoubleSide} />
      </mesh>
      <mesh position={[240.58, 3.42, -139.4]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.9, 0.62]} />
        <meshStandardMaterial
          map={tex.emolu}
          emissive={night ? '#f4e6c8' : '#000000'}
          emissiveIntensity={night ? 0.65 : 0}
        />
      </mesh>
      <mesh position={[240.58, 3.42, -142.8]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.1, 0.6]} />
        <meshStandardMaterial
          map={tex.huaxiaoxiao}
          emissive={night ? '#d98a82' : '#000000'}
          emissiveIntensity={night ? 0.55 : 0}
        />
      </mesh>
      <mesh position={[238.0, 3.42, -145.62]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[3.4, 0.64]} />
        <meshStandardMaterial
          map={tex.zhaozu}
          emissive={night ? '#9a9280' : '#000000'}
          emissiveIntensity={night ? 0.35 : 0}
        />
      </mesh>
      {/* Inner West-Side Food Alley ("超市", "左左香 老潼关肉夹馍", "临榆炸鸡腿") */}
      <mesh position={[219.55, 2.95, -125.0]}>
        <planeGeometry args={[0.68, 0.68]} />
        <meshBasicMaterial map={tex.chaoshi} transparent alphaTest={0.1} side={DoubleSide} />
      </mesh>
      <mesh position={[219.16, 3.22, -123.0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.8, 0.62]} />
        <meshStandardMaterial
          map={tex.zuozuoxiang}
          emissive={night ? '#dbe8f4' : '#000000'}
          emissiveIntensity={night ? 0.68 : 0}
        />
      </mesh>
      <mesh position={[219.16, 3.22, -120.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.3, 0.62]} />
        <meshStandardMaterial
          map={tex.linyu}
          emissive={night ? '#ff9d3b' : '#000000'}
          emissiveIntensity={night ? 0.85 : 0}
        />
      </mesh>
      {/* "盒子超市" positioned EXACTLY at the user's red arrow on NW Pod south wall (x = 214.0, z = -133.52) */}
      <mesh position={[214.0, 3.68, -133.46]}>
        <planeGeometry args={[5.8, 0.72]} />
        <meshStandardMaterial
          map={tex.heziSign}
          emissive={night ? '#28a888' : '#000000'}
          emissiveIntensity={night ? 0.65 : 0}
        />
      </mesh>
      <mesh position={[214.0, 2.04, -133.48]}>
        <planeGeometry args={[8.4, 2.52]} />
        <meshStandardMaterial
          map={tex.heziShelves}
          emissive={night ? '#ffebc4' : '#000000'}
          emissiveIntensity={night ? 0.65 : 0}
          roughness={0.28}
          metalness={0.12}
        />
      </mesh>
      {/* Photo 3 (West Frontage): Bright green "盒子超市" signboard + 7-Up beverage window posters */}
      <mesh position={[208.88, 3.27, -137.3]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.3, 0.56]} />
        <meshStandardMaterial
          map={tex.heziWest}
          emissive={night ? '#4ca832' : '#000000'}
          emissiveIntensity={night ? 0.52 : 0}
          roughness={0.42}
        />
      </mesh>
      <mesh position={[208.96, 1.78, -136.42]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.05, 1.88]} />
        <meshStandardMaterial
          map={tex.sevenUpPoster}
          emissive={night ? '#50b898' : '#000000'}
          emissiveIntensity={night ? 0.35 : 0}
          roughness={0.38}
        />
      </mesh>
      <mesh position={[208.96, 1.78, -138.18]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.05, 1.88]} />
        <meshStandardMaterial
          map={tex.sevenUpPoster}
          emissive={night ? '#50b898' : '#000000'}
          emissiveIntensity={night ? 0.35 : 0}
          roughness={0.38}
        />
      </mesh>
      {/* Photo 5 (SW corner): Chalkboard A-frame menu board face beside "一只酸奶牛" */}
      <mesh position={[208.24, 1.08, -114.85]} rotation={[0, -Math.PI / 2, 0.18]}>
        <planeGeometry args={[0.52, 0.84]} />
        <meshStandardMaterial map={tex.menuBoard} roughness={0.65} />
      </mesh>
      {/* Photo 4 (Inner Alley East wall facing west): Glowing orange "广东肠粉" signboard */}
      <mesh position={[231.92, 3.39, -123.2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.95, 0.64]} />
        <meshStandardMaterial
          map={tex.changfen}
          emissive={night ? '#e87836' : '#000000'}
          emissiveIntensity={night ? 0.72 : 0}
          roughness={0.42}
        />
      </mesh>
      {/* Video B 00:11–00:15 (East Lawn edge): Blue "电动车充电区 / P 电动车停放区" directional sign (double-sided) */}
      <mesh position={[249.8, 2.25, -161.56]}>
        <planeGeometry args={[1.34, 0.84]} />
        <meshStandardMaterial map={tex.chargingSign} roughness={0.45} />
      </mesh>
      <mesh position={[249.8, 2.25, -161.64]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.34, 0.84]} />
        <meshStandardMaterial map={tex.chargingSign} roughness={0.45} />
      </mesh>
      {/* 2F "汀汀美业" & 2F Luckin Coffee Deer Logo aligned to expanded 2F East containers */}
      <mesh position={[232.42, 7.12, -140.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.8, 0.72]} />
        <meshStandardMaterial
          map={tex.tingting}
          emissive={night ? '#ebd9a4' : '#000000'}
          emissiveIntensity={night ? 0.55 : 0}
        />
      </mesh>
      <mesh position={[231.38, 5.75, -122.0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.72, 1.72]} />
        <meshBasicMaterial map={tex.luckinDeer} transparent alphaTest={0.1} side={DoubleSide} />
      </mesh>

      {night && (
        <>
          <SiteKit kit={layout.glow} />
          <PathLighting heads={layout.heads} radius={8.5} strength={1.95} />
        </>
      )}
    </group>
  )
}
