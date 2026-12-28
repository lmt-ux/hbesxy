import { local } from '../../config/planScale'
import { residenceAt } from '../../config/residences'
import { Html } from '@react-three/drei'
import { useSceneContext } from '../../context/SceneContext'
import { eastPlaces } from './eastCampus.config'
import { RuqinLakeAndPlaza } from './components/RuqinLakeAndPlaza'
import { AcademicAndGymCluster } from './components/AcademicAndGymCluster'
import { Descent } from './components/Descent'
import { Stadium } from './components/Stadium'
import { Dormitories } from './components/DormitoriesAndStadium'
import { EntrepreneurshipStreet } from './components/EntrepreneurshipStreet'

type PlaceId = keyof typeof eastPlaces
const tags: Record<PlaceId, [string, number]> = {
  'ruqin-lake': ['知音桥', 5],
  'brick-arcade': ['拾光连廊', 8],
  'basic-medical': ['基础医学实验楼', 23],
  laboratories: ['综合实验楼', 23],
  'medical-labs-gym': ['体育馆', 22],
  'south-hill-complex': ['18 栋', 27],
  'dorm-cluster': ['学生公寓', 26],
  'entrepreneurship-street': ['双创商业街', 9],
  'north-basketball': ['北篮球场', 5],
  'south-basketball': ['南篮球场', 5],
  'east-stadium': ['田径场', 6],
  'gym-descent': ['下坡', 6],
}
export function EastCampusScene() {
  const { selectedItem, showLabels, enableLighting, selectLandmark } = useSceneContext()
  const night = false
  const select = (id: PlaceId) => selectLandmark(eastPlaces[id])
  const groups: Partial<Record<PlaceId, React.ReactNode>> = {
    'ruqin-lake': <RuqinLakeAndPlaza selectArcade={() => select('brick-arcade')} />,
    'medical-labs-gym': (
      <AcademicAndGymCluster
        night={night}
        selectLabs={(south) => select(south ? 'basic-medical' : 'laboratories')}
      />
    ),
    'dorm-cluster': <Dormitories night={night} />,
    'entrepreneurship-street': <EntrepreneurshipStreet night={night} enableLighting={enableLighting} />,
    'east-stadium': <Stadium />,
  }
  return (
    <>
      <Descent
        night={night}
        selectRoad={() => select('gym-descent')}
        selectBuilding={() => select('south-hill-complex')}
      />
      {(Object.keys(eastPlaces) as PlaceId[]).map((id) => {
        const [x, y, z] = eastPlaces[id].position
        const [name, height] = tags[id]
        return (
          <group
            key={id}
            onClick={(e) => {
              e.stopPropagation()
              const dorm = residenceAt(e.point.x, e.point.z, e.point.y)
              if (dorm) selectLandmark(dorm)
              else if (id === 'east-stadium' && local(e.point.z) < -51 && local(e.point.x) < 523)
                select('north-basketball')
              else if (
                id === 'east-stadium' &&
                local(e.point.z) > 67 &&
                local(e.point.z) < 128 &&
                local(e.point.x) < 610
              )
                select('south-basketball')
              else select(id)
            }}
          >
            {groups[id]}
            {showLabels && (
              <Html
                zIndexRange={[12, 1]}
                position={[x, y + height, z]}
                center
                style={{ pointerEvents: 'none' }}
              >
                <div className={'landmark-tag ' + (selectedItem?.id === id ? 'active' : '')}>{name}</div>
              </Html>
            )}
          </group>
        )
      })}
    </>
  )
}
