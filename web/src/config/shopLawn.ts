// Ground floor of Dorm 1. Plan coordinates run west to east. Use the
// concrete stair bay as a fixed end when fitting the uneven shop widths.
export const shopLine = { west: 386.5, east: 433.75, face: -104.3, apron: -100.55, y: .144 }
const bays: [string, number, string, string][] = [
  ['福鼎肉片', 2.92, '#dec8c0', '#822631'],
  ['蓉燕百味鸡', 3.05, '#722229', '#fff8e6'],
  ['正新鸡排', 2.53, '#535255', '#fffde4'],
  ['川渝美食', 2.40, '#d2b7b2', '#522024'],
  ['7-ELEVEN', 3.12, '#fff9ea', '#006541'],
  ['酱香饼', 1.96, '#ebd6cb', '#8a2730'],
  ['恒恒大药房', 1.88, '#119360', '#fcfff6'],
  ['木桶饭', 1.73, '#e6cdba', '#5e2221'],
  ['', 1.88, '#d2b9ae', '#792525'],
  ['药房', 1.55, '#118e4f', '#f2ffd1'],
  ['匠心卤肉饭', 2.52, '#26333d', '#f6ffff'],
  ['万州包点', 2.67, '#e0bab0', '#7c2526'],
  ['古茗 GOODME', 3.97, '#2c2422', '#ffe5b3'],
  ['', 2.63, '#ccafa6', '#712321'],
  ['', 2.68, '#604643', '#ffffff'],
  ['隆江猪脚饭', 3.82, '#862f27', '#ffebbc'],
  ['', 3.04, '#45515a', '#ffffff'],
  ['', 2.90, '#aa9287', '#ffffff'],
]
let right = shopLine.east
export const shopBays = bays.map(([name, width, color, ink]) => {
  right -= width
  return { name, width, color, ink, x: right + width / 2 }
})
export const shopBikes = [
  { x: 414.4, y: shopLine.y, z: -101.42, yaw: 1.53, seed: 5 },
  { x: 421.5, y: shopLine.y, z: -101.33, yaw: -1.51, seed: 8 },
]
export const lawnPath = { shopX: 425.23, streetX: 422.18, half: 1.23 }
