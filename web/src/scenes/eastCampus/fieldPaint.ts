import { CanvasTexture, SRGBColorSpace } from 'three'
import { northFenceZ } from '../../config/northCurve'
import { local } from '../../config/planScale'
import { southCourtOutline,southCourtWest,southCourtEast,southCourtEnd,southBadmintonNorth } from '../../config/southCourtPlan'
import {
  track,
  lane,
  inner,
  radius,
  straight,
  southCourts,
  westCourtEdge,
  standBank,
  northCourts,
  courtAisles,
  tennis,
  volley,
  badminton,
} from '../../config/sportsPlan'

export const paintArea = [461, -81.25, 140, 204.25] as const
// Keep a denser paint grid for the close-up courts without scaling the entire stadium atlas.
export const northPaintArea = [461, -82, 61, 42] as const
export const southPaintArea=[southCourtWest,southBadmintonNorth,southCourtEast-southCourtWest,southCourtEnd-southBadmintonNorth] as const
export function fieldPaint(north = false,south = false) {
  const canvas = document.createElement('canvas'), px = north ? 48 : 16
  const [left, top, width, height] = north ? northPaintArea : south ? southPaintArea : paintArea
  canvas.width = width * px
  canvas.height = height * px
  const c = canvas.getContext('2d')!
  c.scale(px, px)
  c.translate(-left, -top)
  c.strokeStyle = '#fff9ed'
  c.lineWidth = 0.103
  const rect = (x: number, y: number, w: number, d: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x - w / 2, y - d / 2, w, d)
  }
  const line = (x: number, y: number, a: number, b: number) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.stroke()
  }
  const circle = (x: number, y: number, r: number, start = 0, end = Math.PI * 2) => {
    c.beginPath()
    c.arc(x, y, r, start, end)
    c.stroke()
  }
  const crest = (r: number, color: string) => {
    c.save()
    c.scale(r, r)
    c.lineWidth = 0.049
    c.fillStyle = color
    c.beginPath()
    c.arc(0, 0, 1, 0, Math.PI * 2)
    c.fill()
    circle(0, 0, 0.97)
    circle(0, 0, 0.76)
    for (const s of [-1, 1]) {
      line(0.47 * s, -0.43, 0.47 * s, 0.34)
      line(0.47 * s, 0.34, 0, 0.55)
      line(0.25 * s, -0.39, 0.25 * s, 0.23)
      line(0.47 * s, -0.07, 0.25 * s, -0.07)
    }
    line(-0.26, -0.39, 0.26, -0.39)
    line(0, -0.39, 0, 0.4)
    for (let i = 0; i < 32; i++) {
      c.rotate(Math.PI / 16)
      line(0, -0.835, 0, -0.889)
    }
    c.restore()
  }
  const finish = () => {
    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = 8
    return tex
  }
  function basketball() {
    for (const p of north ? northCourts : southCourts) {
      const [x, z] = p
      c.save()
      c.translate(x, z)
      rect(0, 0, 15, north ? 28.9 : 27, north ? '#33705a' : '#d45351')
      c.scale(local(1), local(1))
      c.lineWidth = north ? 0.059 : 0.095
      rect(0, 0, 15, 28, north ? '#326d55' : '#148669')
      c.strokeRect(-7.5, -14, 15, 28)
      line(-7.5, 0, 7.5, 0)
      circle(0, 0, 1.8)
      crest(1.74, north ? '#556c84' : '#c54642')
      for (const s of [-1, 1]) {
        c.save()
        c.translate(0, s * 14)
        c.scale(1, -s)
        rect(0, 2.9, 4.9, 5.8, north ? '#ad5550' : '#ce4e4d')
        c.strokeRect(-2.45, 0, 4.9, 5.8)
        circle(0, 5.8, 1.8, 0, Math.PI)
        circle(0, 1.575, 1.25, 0, Math.PI)
        const a = Math.acos(6.6 / 6.75)
        circle(0, 1.575, 6.75, a, Math.PI - a)
        for (const dx of [-6.6, 6.6]) line(dx, 0, dx, 1.575 + 6.75 * Math.sin(a))
        c.restore()
      }
      c.restore()
    }
  }
  if (north) {
    c.beginPath()
    for (const [x, z] of westCourtEdge) c.lineTo(x, z)
    c.lineTo(standBank.curb, standBank.fence)
    c.lineTo(standBank.curb, -51)
    c.lineTo(521.8, -51)
    for (let x = 521.8; x >= 467.2; x -= 1.5) c.lineTo(x, northFenceZ(x))
    c.closePath()
    c.clip()
    rect(491, -61, 62, 42, '#33705a')
    basketball()
    for (const x of courtAisles) {
      rect(x, -65.5, 0.24, 29, '#8b998b')
      rect(x, -65.5, 0.2, 29, '#32584c')
      for (let i = 0; i < 241; i++) rect(x, -79.9 + i * 0.12, 0.16, 0.05, '#182e29')
    }
    // The table end drains into the grating between the tables and the first court.
    rect(469.1, -52.6, 14.2, 0.2, '#32584c')
    for (let i = 0; i < 118; i++) rect(462.1 + i * 0.12, -52.6, 0.05, 0.16, '#182e29')
    return finish()
  }
  if(south){
    c.beginPath()
    for(const [x,z] of southCourtOutline)c.lineTo(x,z)
    c.closePath();c.clip()
    basketball()
  }
  if(!south){
  c.save()
  c.translate(track[0], track[1])
  function oval(r: number) {
    c.beginPath()
    c.arc(0, -straight / 2, r, Math.PI, 2 * Math.PI)
    c.arc(0, straight / 2, r, 0, Math.PI)
    c.closePath()
  }
  oval(radius)
  c.fillStyle = '#9c3a32'
  c.fill()
  c.lineWidth = 0.071
  for (let j = 0; j <= 8; j++) {
    const r = inner + j * lane
    oval(r)
    c.stroke()
    if (j < 8) {
      const angle = (Math.PI * j * lane) / (r + 0.22)
      line(
        -r * Math.cos(angle),
        -straight / 2 - r * Math.sin(angle),
        -(r + lane) * Math.cos(angle),
        -straight / 2 - (r + lane) * Math.sin(angle),
      )
      c.font = 'bold .76px Arial'
      c.fillStyle = '#fff'
      c.fillText(String(j + 1), -r - 0.7, straight / 2 - 0.3)
    }
  }
  line(-radius, straight / 2, -inner, straight / 2)
  const w = local(68),
    l = local(105)
  rect(0, 0, w + 1.5, l + 1.4, '#467b4d')
  for (let i = 0; i < 16; i++)
    rect(0, ((i + 0.5) / 16 - 0.5) * l, w, l / 16 + 0.012, i % 2 ? '#448259' : '#38734d')
  c.lineWidth = 0.116
  c.strokeRect(-w / 2, -l / 2, w, l)
  line(-w / 2, 0, w / 2, 0)
  circle(0, 0, local(9.15))
  crest(5.56, '#497659')
  for (const s of [-1, 1]) {
    c.save()
    c.translate(0, (s * l) / 2)
    c.scale(local(1), -s * local(1))
    c.strokeRect(-20.16, 0, 40.32, 16.5)
    c.strokeRect(-9.16, 0, 18.32, 5.5)
    const a = Math.asin(5.5 / 9.15)
    circle(0, 11, 9.15, a, Math.PI - a)
    circle(0, 11, 0.12)
    circle(-34, 0, 1, 0, Math.PI / 2)
    circle(34, 0, 1, Math.PI / 2, Math.PI)
    c.restore()
  }
  rect(-8, 50.5, 10.1, 4.77, '#e2c398')
  rect(-8, 48.53, 28, 0.44, '#e2dfcf')
  rect(7, -50, 9.2, 4.14, '#d8bf99')
  c.restore()
  }
  for (const [i, points] of [tennis, badminton, volley].entries()) {
    if(south?i!==1:i===1)continue
    const [w, d, single, service] = [
      [10.97, 23.77, 8.23, 6.4],
      [6.1, 13.4, 5.18, 1.98],
      [9, 18, 9, 3],
    ][i]
    for (const [x, z] of points) {
      c.save()
      if(south&&i===1){c.beginPath();c.rect(southCourtWest,southBadmintonNorth,southCourtEast-southCourtWest,58.6-southBadmintonNorth);c.clip()}
      c.translate(x, z)
      if (x === 482) c.rotate(Math.PI / 2)
      c.scale(local(1), local(1))
      const [outerW, outerD] = [
        [15.2, 30.5],
        [9.24, 15.6],
        [11.7, 20],
      ][i]
      rect(0, 0, outerW, outerD, i === 2 ? '#1c5a46' : i === 0 ? '#2a6a50' : '#cc504e')
      rect(0, 0, w, d, i === 0 ? '#1b5b45' : i === 2 ? '#1a5644' : '#148667')
      c.strokeRect(-w / 2, -d / 2, w, d)
      line(-w / 2, 0, w / 2, 0)
      for (const sign of [-1, 1]) {
        line(-single / 2, sign * service, single / 2, sign * service)
        if (i < 2) line((sign * single) / 2, -d / 2, (sign * single) / 2, d / 2)
        if (i === 1) {
          line(-w / 2, sign * 5.94, w / 2, sign * 5.94)
          line(0, sign * service, 0, (sign * d) / 2)
        }
      }
      if (!i) line(0, -service, 0, service)
      c.restore()
    }
  }
  if(south)return finish()
  // North promenade markings follow the portable nets directly in Stadium.
  c.strokeStyle = 'rgba(245,244,238,0.82)'
  c.lineWidth = 0.075
  for (const bz of [16]) {
    c.save()
    c.translate(499.15, bz)
    c.scale(local(1), local(1))
    c.strokeRect(-3.05, -6.7, 6.1, 13.4)
    line(-3.05, 0, 3.05, 0)
    for (const s of [-1, 1]) {
      line(-2.59, s * 1.98, 2.59, s * 1.98)
      line(-2.59, -6.7, -2.59, 6.7)
      line(2.59, -6.7, 2.59, 6.7)
    }
    c.restore()
  }
  return finish()
}
