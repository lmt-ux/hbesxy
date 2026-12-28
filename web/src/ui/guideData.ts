import { CAMPUS_SCENE_MODULES } from '../scenes/registry'
import { dormPlaces } from '../config/residences'
import type { SelectedLandmark } from '../domain/campus'

export const landmarks = CAMPUS_SCENE_MODULES.flatMap((m) => m.getLandmarks())
export const guidePlaces = [...landmarks, ...dormPlaces]
export const byId = new Map(guidePlaces.map((l) => [l.id, l]))
export const groups = [
  {
    title: '西门与中轴',
    ids: [
      'west-gate',
      'shuangzhi-avenue',
      'zhijing-north',
      'sundial-plaza',
      'zhijing-building',
      'zhishan-building',
      'times-library',
      'exhibition-walk',
    ],
  },
  {
    title: '生活区',
    ids: [
      'shuangzhi-roundabout',
      'canteen',
      'theme-post',
      'box-plaza',
      'entrepreneurship-street',
      'parcel-station',
      'dorm-15-17',
      'market-arcade',
      'charging-court',
      'dorm-cluster',
    ],
  },
  {
    title: '湖畔与运动区',
    ids: [
      'ruqin-lake',
      'brick-arcade',
      'medical-labs-gym',
      'laboratories',
      'basic-medical',
      'east-stadium',
      'north-basketball',
      'south-basketball',
      'gym-descent',
      'south-hill-complex',
    ],
  },
  { title: '学生公寓', ids: dormPlaces.map((p) => p.id) },
]
export function matches(p: SelectedLandmark, filter: string) {
  const key = filter.trim().replace(/\s/g, '').normalize('NFKC').toLowerCase()
  const n = key.match(/^(?:第)?(\d+)(?:号)?[楼栋]?$/)
  if (n) return n[1] === '18' ? p.id === 'south-hill-complex' : p.id === 'residence-' + Number(n[1])
  return (p.name + p.subtitle + p.description).replace(/\s/g, '').toLowerCase().includes(key)
}
