import { dorms, training, Footprint } from './sitePlan'
import { SelectedLandmark } from '../domain/campus'
import { local } from './planScale'
import { terrainService } from '../service/terrainService'
export const dormBlocks: Record<number, Footprint> = {
  ...dorms,
  15: training[2],
  16: training[0],
  17: training[1],
}
const dormTitles: Record<number, string> = {
  1: ' · 梦想楼',
  2: ' · 勤学楼',
  5: ' · 乐观楼',
  8: ' · 感恩楼',
  9: ' · 责任楼',
  10: ' · 奉献楼',
}
export const dormPlaces = Object.entries(dormBlocks).map(([n, [x, z, , d]]): SelectedLandmark => {
  const i = Number(n)
  const title = dormTitles[i] ?? ''
  const area =
    i <= 3 ? '双创商业街东侧' : i <= 11 || i === 14 ? '北区宿舍群' : i <= 13 ? '如琴湖东岸' : '双至大道北侧'
  const side = [1, 4, 8, 12, 15].includes(i) ? -1 : 1
  const entranceZ = z + side * (d / 2 + 5)
  const ground = terrainService.getHeight(x, z)
  return {
    id: 'residence-' + n,
    name: n + ' 栋' + title,
    subtitle: area,
    description:
      area +
      '的学生公寓。' +
      (i <= 2
        ? '位于双创商业街上方，可从宣传栏旁室外宽阶或 1 栋东侧双跑楼梯进入宿舍台地。'
        : [7, 11, 14].includes(i)
          ? '位于崇德北路北侧的低地，向南经坡道上行到宿舍院落。'
          : i === 16
            ? '东侧台阶通往 15 栋与 17 栋之间的草坪中庭。'
            : i === 12 || i === 13
              ? '从西侧连接楼可沿湖岸走到知音桥。'
              : '可在小地图查看与附近道路和其他楼栋的相对位置。'),
    position: [x, ground + 7, z],
    viewPoint:
      i === 16
        ? [128, terrainService.getWalkHeight(128, -134) + 1.72, -134]
        : [x, terrainService.getWalkHeight(x, entranceZ) + 1.78, entranceZ],
    aerialOffset: i === 16 ? [37, 26, 12] : [-20, 29, side * 46],
  }
})
export function residenceAt(worldX: number, worldZ: number, worldY: number) {
  const x = local(worldX),
    z = local(worldZ)
  const entry = Object.entries(dormBlocks).find(([id, [cx, cz, w, d]]) => {
    if (Number(id) < 3 && worldY < terrainService.getHeight(cx, cz) && x < 387) return false
    return Math.abs(x - cx) <= w / 2 + 0.95 && Math.abs(z - cz) <= d / 2 + 0.95
  })
  return entry ? dormPlaces.find((p) => p.id === 'residence-' + entry[0]) : undefined
}
