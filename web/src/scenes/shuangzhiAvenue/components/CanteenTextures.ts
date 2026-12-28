import * as THREE from 'three'

function makeTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

export function createCanteenTextures() {
  const taoLiYuan = makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#1b8a82'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#25a39a'
    ctx.fillRect(0, 0, w, h * 0.22)
    ctx.fillStyle = '#116963'
    ctx.fillRect(0, h * 0.86, w, h * 0.14)
    // White circular "T" emblem
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(82, h / 2, 42, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 54px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('T', 82, h / 2 + 3)
    ctx.font = 'bold 72px "KaiTi","STKaiti","Microsoft YaHei",serif'
    ctx.fillText('桃  李  园', 306, h / 2 + 4)
  })

  const wangFuJi = makeTex(512, 144, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#ee6d25')
    grad.addColorStop(1, '#d85518')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ffd59a'
    ctx.lineWidth = 5
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = '#fff9ec'
    ctx.font = 'bold 64px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('王福记炸鸡腿', w / 2, h / 2 - 4)
    ctx.fillStyle = '#ffe5b0'
    ctx.font = '600 22px "Microsoft YaHei", sans-serif'
    ctx.fillText('脆皮炸鸡 · 汉堡 · 饮品', w / 2, h - 22)
  })

  const icbc = makeTex(512, 144, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#e5e7ea')
    grad.addColorStop(1, '#cfd3d7')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#c8161d'
    ctx.fillRect(0, h - 10, w, 10)
    // Red ICBC coin emblem
    ctx.fillStyle = '#c8161d'
    ctx.beginPath()
    ctx.arc(76, 66, 36, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e5e7ea'
    ctx.fillRect(62, 52, 28, 28)
    ctx.fillStyle = '#c8161d'
    ctx.fillRect(69, 59, 14, 14)
    ctx.fillStyle = '#1f2328'
    ctx.font = 'bold 54px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('中国工商银行', 128, 56)
    ctx.fillStyle = '#4c5259'
    ctx.font = 'bold 28px Arial, sans-serif'
    ctx.fillText('ICBC · 24h 自助银行', 132, 104)
  })

  const baoZiPu = makeTex(512, 144, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#c82621')
    grad.addColorStop(1, '#9d1a16')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#f5cb6c'
    ctx.lineWidth = 4
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = '#fff3cf'
    ctx.font = 'bold 68px "KaiTi","STKaiti","Microsoft YaHei",serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('丰收包子铺', w / 2, h / 2 - 4)
    ctx.fillStyle = '#ffd98a'
    ctx.font = '600 21px "Microsoft YaHei", sans-serif'
    ctx.fillText('鲜肉大包 · 豆浆 · 粥品', w / 2, h - 22)
  })

  const shutter = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9a7838'
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 12) {
      ctx.fillStyle = '#b99349'
      ctx.fillRect(0, y, w, 5)
      ctx.fillStyle = '#7c5f2b'
      ctx.fillRect(0, y + 7, w, 5)
    }
  })
  shutter.wrapS = shutter.wrapT = THREE.RepeatWrapping

  const sortingStation = makeTex(512, 200, (ctx, w, h) => {
    ctx.fillStyle = '#e7eff2'
    ctx.fillRect(0, 0, w, h)
    // Top blue-teal banner
    ctx.fillStyle = '#3b8c9d'
    ctx.fillRect(0, 0, w, 46)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 26px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('垃圾分类益处多  环境保护靠大家', w / 2, 23)
    const bins: [string, string, string][] = [
      ['#2d74b8', '可回收物', '纸张/塑料'],
      ['#3b8c52', '厨余垃圾', '菜叶/果皮'],
      ['#c83832', '有害垃圾', '电池/灯管'],
      ['#565e65', '其他垃圾', '餐巾/烟头'],
    ]
    bins.forEach(([col, title, sub], i) => {
      const bx = 18 + i * 122
      ctx.fillStyle = '#d8e3e8'
      ctx.fillRect(bx, 58, 110, 128)
      ctx.fillStyle = col
      ctx.fillRect(bx + 8, 66, 94, 34)
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 18px "Microsoft YaHei", sans-serif'
      ctx.fillText(title, bx + 55, 84)
      // Slot opening
      ctx.fillStyle = '#2c343b'
      ctx.fillRect(bx + 20, 112, 70, 22)
      ctx.fillStyle = '#405059'
      ctx.font = '15px "Microsoft YaHei", sans-serif'
      ctx.fillText(sub, bx + 55, 160)
    })
  })

  const noticeBoard = makeTex(256, 168, (ctx, w, h) => {
    ctx.fillStyle = '#d8e1e6'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#1f547e'
    ctx.fillRect(0, 0, w, 28)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 16px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('校 园 公 告 栏', w / 2, 16)
    const paperColors = ['#f6f4ec', '#fff5dc', '#eaf2f7']
    for (let i = 0; i < 3; i++) {
      const px = 12 + i * 80
      ctx.fillStyle = paperColors[i]
      ctx.fillRect(px, 38, 70, 114)
      ctx.fillStyle = i === 1 ? '#c84b31' : '#356080'
      ctx.fillRect(px + 8, 48, 54, 12)
      ctx.fillStyle = '#9aa3aa'
      for (let l = 0; l < 6; l++) ctx.fillRect(px + 8, 70 + l * 12, l % 2 ? 42 : 52, 4)
    }
  })

  // reference image: 阳光餐厅 元气饭堂 backlit orange-bordered lightbox sign
  const yangGuangSign = makeTex(768, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#5a361a')
    grad.addColorStop(1, '#3b2412')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    // Bright glowing amber-orange perimeter frame
    ctx.strokeStyle = '#ffb347'
    ctx.lineWidth = 14
    ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.strokeStyle = '#ffe39f'
    ctx.lineWidth = 4
    ctx.strokeRect(18, 18, w - 36, h - 36)
    // Circular warm sun/bowl emblem on left
    ctx.fillStyle = '#ffb732'
    ctx.beginPath()
    ctx.arc(108, h / 2, 54, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fff9df'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(108, h / 2, 42, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#fff9e6'
    ctx.beginPath()
    ctx.arc(108, h / 2 + 8, 22, 0, Math.PI, false)
    ctx.fill()
    // Main white bold title "阳光餐厅"
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = 'rgba(255, 220, 140, 0.65)'
    ctx.shadowBlur = 10
    ctx.font = 'bold 104px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('阳光餐厅', 184, h / 2 + 4)
    // Right stacked white badge "元气 / 饭堂"
    ctx.font = 'bold 42px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('元气', 672, h / 2 - 26)
    ctx.fillText('饭堂', 672, h / 2 + 28)
  })

  // reference image: 徽派烤面筋 glowing yellow-white pill sign
  const huiPaiSign = makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#e7ddc4'
    ctx.fillRect(0, 0, w, h)
    // Glowing rounded pill plaque
    ctx.fillStyle = '#fff2a8'
    ctx.beginPath()
    ctx.roundRect(18, 22, w - 36, h - 44, 52)
    ctx.fill()
    ctx.strokeStyle = '#f2b830'
    ctx.lineWidth = 5
    ctx.stroke()
    // Left round dark-green emblem
    ctx.fillStyle = '#2e5d34'
    ctx.beginPath()
    ctx.arc(76, h / 2, 30, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff7d4'
    ctx.font = 'bold 26px "KaiTi", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('徽', 76, h / 2 + 1)
    ctx.fillStyle = '#8d4a14'
    ctx.font = 'bold 58px "KaiTi", "STKaiti", "Microsoft YaHei", serif'
    ctx.textAlign = 'left'
    ctx.fillText('徽派烤面筋', 124, h / 2 - 8)
    ctx.fillStyle = '#c45b18'
    ctx.font = 'bold 20px "Microsoft YaHei", sans-serif'
    ctx.fillText('特色烧烤小吃 · 鲜香现烤', 142, h / 2 + 34)
  })

  // reference image: 超大里脊肉夹馍 dark-green pill sign on cream fascia
  const rouJiaMoSign = makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#e3d9c1'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#335d42'
    ctx.beginPath()
    ctx.roundRect(22, 26, w - 44, h - 52, 48)
    ctx.fill()
    ctx.fillStyle = '#f4f0e2'
    ctx.font = 'bold 54px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('超大里脊肉夹馍', w / 2, h / 2 + 2)
  })

  // reference image: 广东肠粉·手工包子 sage-grey pill sign on cream fascia
  const changFenSign = makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#e3d9c1'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#5e6b62'
    ctx.beginPath()
    ctx.roundRect(22, 26, w - 44, h - 52, 48)
    ctx.fill()
    ctx.fillStyle = '#f5f2e8'
    ctx.font = 'bold 46px "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('广东肠粉 · 手工包子', w / 2, h / 2 - 4)
    ctx.fillStyle = '#d4dcd5'
    ctx.font = '600 18px Arial, sans-serif'
    ctx.fillText('GUANGDONG CHANGFEN · STEAMED BUNS', w / 2, h / 2 + 30)
  })

  // reference image: 武汉正宗热干面 wide bright yellow fascia sign with bold black calligraphy
  const reGanMianSign = makeTex(640, 144, (ctx, w, h) => {
    ctx.fillStyle = '#e7b828'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#d4a31e'
    ctx.fillRect(0, h - 12, w, 12)
    ctx.fillStyle = '#241c14'
    ctx.font = 'bold 76px "KaiTi", "STKaiti", "SimHei", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('武汉正宗热干面', w / 2 + 12, h / 2 + 2)
  })

  // reference image: 老高包子铺 warm ochre-amber fascia sign
  const laoGaoSign = makeTex(512, 144, (ctx, w, h) => {
    ctx.fillStyle = '#c88c2c'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#753918'
    ctx.lineWidth = 6
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = '#3a1d10'
    ctx.font = 'bold 68px "KaiTi", "STKaiti", "Microsoft YaHei", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('老高包子铺', w / 2, h / 2 + 2)
  })

  // reference image: 正宗柳州螺蛳粉 glowing red-gold rounded-pill sign on West Wing
  const luoSiFenSign = makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#e5dac2'
    ctx.fillRect(0, 0, w, h)
    const grad = ctx.createLinearGradient(0, 18, 0, h - 18)
    grad.addColorStop(0, '#e5382c')
    grad.addColorStop(1, '#c4221a')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(18, 18, w - 36, h - 36, 48)
    ctx.fill()
    ctx.strokeStyle = '#ffe580'
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.fillStyle = '#fff5b8'
    ctx.font = 'bold 56px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('正宗柳州螺蛳粉', w / 2, h / 2 - 12)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif'
    ctx.fillText('“嗦” 出 你 的 快 乐', w / 2, h / 2 + 34)
  })

  // reference image & 215552: 蜜雪冰城 bright glowing red signboard w/ Snow King icon
  const miXueSign = makeTex(512, 176, (ctx, w, h) => {
    ctx.fillStyle = '#e11c24'
    ctx.fillRect(0, 0, w, h)
    // Cute Snow King white silhouette on left
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(82, 76, 30, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(82, 128, 34, Math.PI, 0, false)
    ctx.fill()
    // Little crown
    ctx.fillStyle = '#ffe658'
    ctx.beginPath()
    ctx.moveTo(64, 48)
    ctx.lineTo(72, 30)
    ctx.lineTo(82, 42)
    ctx.lineTo(92, 30)
    ctx.lineTo(100, 48)
    ctx.closePath()
    ctx.fill()
    // Crisp bold white "蜜雪冰城"
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 84px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('蜜雪冰城', 136, h / 2 + 4)
  })

  // reference image: 阳光餐厅 bronze-gold rectangular sign above SW escalator 2F door
  const yangGuangWestSign = makeTex(512, 144, (ctx, w, h) => {
    ctx.fillStyle = '#6b4d2a'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#a8834a'
    ctx.lineWidth = 6
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = '#c89b44'
    ctx.beginPath()
    ctx.arc(76, h / 2, 30, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#2d1e0e'
    ctx.font = 'bold 68px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('阳光餐厅', 124, h / 2 + 2)
  })

  // reference image: "食 堂 入 口" glowing white-glass transom sign next to 蜜雪冰城
  const shiTangRuKouSign = makeTex(512, 128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0)
    grad.addColorStop(0, '#f4f6f7')
    grad.addColorStop(0.7, '#f8f2ee')
    grad.addColorStop(1, '#ffe4dc')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    // Dark vertical glass mullion dividers dividing the 4 transom panes
    ctx.fillStyle = '#2d343b'
    for (const x of [0, w * 0.25, w * 0.5, w * 0.75, w - 6]) {
      ctx.fillRect(x, 0, 6, h)
    }
    ctx.fillRect(0, 0, w, 6)
    ctx.fillRect(0, h - 6, w, 6)
    ctx.fillStyle = '#1d1e20'
    ctx.font = 'bold 76px "KaiTi", "STKaiti", "SimHei", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const chars = ['食', '堂', '入', '口']
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, w * (0.125 + idx * 0.25), h / 2 + 4)
    })
  })

  // reference image: "青春饭堂 活力满满" glowing warm cream-gold 1F main entrance banner
  const qingChunBannerSign = makeTex(768, 160, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#fff9e6')
    grad.addColorStop(1, '#f8e6b8')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#d48a46'
    ctx.lineWidth = 6
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = '#d4482c'
    ctx.font = 'bold 74px "Microsoft YaHei", "SimHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('青春饭堂   活力满满', w / 2, h / 2 - 8)
    ctx.fillStyle = '#c46238'
    ctx.font = '600 22px "Microsoft YaHei", sans-serif'
    ctx.fillText('湖北恩施学院 · 食光里阳光餐饮中心', w / 2, h - 26)
  })

  // Authentic bright cool light-grey flamed granite plaza paving (daytime VR reference calibrated)
  const plazaPaverTex = makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#aeb3b8'
    ctx.fillRect(0, 0, w, h)
    let s = 212735
    const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const rows = 8
    const cols = 4
    const rh = h / rows
    const cw = w / cols
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5)
      for (let col = -1; col <= cols; col++) {
        const shade = Math.round(202 + (rng() - 0.5) * 18)
        ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 4})`
        ctx.fillRect(col * cw + shift + 2, r * rh + 2, cw - 4, rh - 4)
        ctx.fillStyle = 'rgba(255,255,255,0.18)'
        ctx.fillRect(col * cw + shift + 2, r * rh + 2, cw - 4, 2)
      }
    }
    for (let i = 0; i < 6500; i++) {
      const bright = rng() > 0.45
      ctx.fillStyle = bright ? 'rgba(255,255,255,0.12)' : 'rgba(65,72,78,0.11)'
      ctx.fillRect(rng() * w, rng() * h, 2, 2)
    }
  })
  plazaPaverTex.wrapS = plazaPaverTex.wrapT = THREE.RepeatWrapping

  return {
    taoLiYuan,
    wangFuJi,
    icbc,
    baoZiPu,
    shutter,
    sortingStation,
    noticeBoard,
    yangGuangSign,
    huiPaiSign,
    rouJiaMoSign,
    changFenSign,
    reGanMianSign,
    laoGaoSign,
    luoSiFenSign,
    miXueSign,
    yangGuangWestSign,
    shiTangRuKouSign,
    qingChunBannerSign,
    plazaPaverTex,
  }
}
