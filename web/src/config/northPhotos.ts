import { westGrade } from './westGrade'
import { southPhotos } from './southPhotos'
import { westPhotos } from './westPhotos'
import { canteenOuterPhotos } from './canteenOuter'
import type { XYZ } from './planScale'
// Camera centre (plan coordinates, eye elevation in metres), aim and vertical field at 4:3.
// Numbered like the original uploads. The walk runs from 12 down to 1.
export const northPhotos: { eye: XYZ; target: XYZ; fov: number }[] = [
  { eye: [249.65, 1.76, -167.5], target: [245.9, 2.48, -133], fov: 28 },
  { eye: [249.45, 1.76, -172.1], target: [268, 2.42, -180.84], fov: 53 },
  { eye: [242.45, 1.76, -171.42], target: [246.72, 1.88, -181.25], fov: 53 },
  { eye: [226, 1.76, -172.28], target: [261, 1.86, -172.4], fov: 53 },
  { eye: [218.8, 1.76, -172.3], target: [224, 1.67, -178], fov: 53 },
  { eye: [218, 1.76, -171.1], target: [219.2, 1.55, -180.5], fov: 53 },
  { eye: [203.2, 1.76, -173.34], target: [226, 1.7, -173.65], fov: 53 },
  { eye: [193, 1.76, -177.6], target: [216, 1.52, -179.85], fov: 53 },
  { eye: [169, 1.76, -175.17], target: [194, 1.9, -180.55], fov: 53 },
  { eye: [143, 1.76, -175.73], target: [187, 1.83, -179.55], fov: 53 },
  { eye: [134.18, 1.76, -164.08], target: [112, 1.07, -182], fov: 53 },
  { eye: [134.55, 1.76, -161.8], target: [112, 0.76, -161.28], fov: 53 },
]
// Additional inspection cameras along the two stairs and the descent to 14/7/11.
export const terraceViews: typeof northPhotos = [
  { eye: [444, 18, -98], target: [508, 3.4, -54], fov: 50 },
  { eye: [449, 8.5, -158], target: [447, 1.9, -195], fov: 53 },
  { eye: [440, 6.31, -127.55], target: [378, 6.29, -128.6], fov: 54 },
  { eye: [438, 6.31, -110.75], target: [438, 1.42, -99], fov: 59 },
  { eye: [437, 1.76, -90], target: [438.3, 3.3, -105], fov: 55 },
  { eye: [350, 1.76, -127.5], target: [378, 9.6, -127.5], fov: 59 },
  { eye: [359.15, 1.84, -127.5], target: [390, 1.39, -127.5], fov: 52 },
  { eye: [370.7, 1.78, -127.48], target: [388, 1.75, -127.5], fov: 60 },
  { eye: [359.9, 1.81, -161.48], target: [387, 5.31, -160.9], fov: 53 },
  // 10: Matches reference image (open corner stair, undercroft, rubble wall, 5栋 乐观楼)
  { eye: [438.8, 1.76, -86.0], target: [441.5, 5.2, -114.0], fov: 58 },
  // 11: Matches reference image (x=449 driveway ascending from Chongde South toward 5/6/3栋)
  { eye: [449.0, 1.76, -86.0], target: [449.0, 6.2, -165.0], fov: 55 },
  // 12: Matches reference image (4/5栋 courtyard looking east with snack trailer & white-trunk trees)
  { eye: [449.5, 6.2, -114.0], target: [518.0, 6.0, -115.5], fov: 58 },
  // 13: Matches reference image (x=545 lane descending north from 8/9栋 toward 10/11栋)
  { eye: [545.0, 6.3, -108.0], target: [545.0, 2.2, -198.0], fov: 56 },
  // 14: Matches reference image (8/9栋 courtyard looking east with retro caravan & drying racks)
  { eye: [545.5, 6.2, -114.0], target: [612.0, 6.0, -115.5], fov: 58 },
  // 15: Wide Chongde South Road corridor (user screenshot angle / reference image)
  { eye: [460.0, 3.2, -83.6], target: [545.0, 3.5, -83.6], fov: 58 },
  // 16: North 13-step Stadium Granite Staircase (reference image / 144922)
  { eye: [529.0, 2.35, -85.8], target: [529.0, 4.1, -74.0], fov: 58 },
  // 17: NW stadium landing across track, 3 flagpoles & arched East Sports Hall (reference image)
  { eye: [530.0, 4.4, -71.0], target: [586.0, 6.8, -32.0], fov: 58 },
  // 18: Track looking west at West Grandstand north wing & big sloped stairwell (reference image / 145048)
  { eye: [534.0, 4.4, -30.5], target: [506.0, 6.2, -28.0], fov: 58 },
  // 19: Track looking SW at south grandstand big sloped stairwell in front of 帮助学生成 (media_1798019938355)
  { eye: [533.0, 4.4, 21.5], target: [506.5, 6.2, 18.2], fov: 58 },
  // 20: West badminton promenade along grandstand colonnade & main 16-step stairs (reference image / 145244)
  { eye: [496.5, 4.4, -33.0], target: [501.0, 5.2, 12.0], fov: 58 },
  // 21: Direct west view of red-brick rostrum facade (confirm NO through-tunnel & NO red banner bleed!)
  { eye: [493.5, 4.4, -4.0], target: [505.0, 5.4, -4.0], fov: 62 },
  // 22: Looking STRAIGHT EAST up south grandstand 16-step golden-yellow stairwell (media_1798019952513)
  { eye: [503.8, 4.1, 18.5], target: [515.0, 6.2, 18.5], fov: 60 },
]
// December service lane walk, in filename order. 143658 and 143658_1 are a burst.
export const postPhotos: typeof northPhotos = [
  { eye: [263.21, 1.75, -173.93], target: [259.04, 2.68, -126], fov: 52 },
  { eye: [257.17, 1.75, -181.16], target: [239, 1.08, -181.22], fov: 52 },
  { eye: [261.3, 1.75, -181.24], target: [291, 3.21, -194.78], fov: 52 },
  { eye: [274.6, 1.75, -188.94], target: [293, 5.35, -182.2], fov: 52 },
  { eye: [274.61, 1.75, -188.94], target: [293, 5.35, -182.2], fov: 52 },
  { eye: [274.8, 1.75, -188.54], target: [337, 4.96, -195.56], fov: 52 },
  { eye: [282, 1.75, -189.98], target: [293.2, 4.55, -182], fov: 52 },
  { eye: [285.65, 1.75, -192.01], target: [343, 5.78, -205.6], fov: 52 },
  { eye: [286.65, 1.75, -191.57], target: [341, 5.86, -184.4], fov: 52 },
  { eye: [290.72, 1.76, -193.61], target: [292.36, 3.16, -182], fov: 52 },
  { eye: [308.9, 1.75, -192.12], target: [348.8, 5.36, -204.62], fov: 52 },
  { eye: [310.8, 1.75, -189.19], target: [320.09, 4.84, -182], fov: 52 },
  { eye: [310.7, 1.75, -188.9], target: [306.98, 3.52, -182], fov: 52 },
  { eye: [323.49, 1.75, -192.23], target: [325.02, 2.51, -185.1], fov: 58 },
  { eye: [331.45, 1.75, -188.82], target: [367, 6.15, -192.18], fov: 52 },
  { eye: [337.79, 1.77, -186.95], target: [332.66, 4.54, -179.5], fov: 55 },
  { eye: [345.8, 1.78, -183.78], target: [374, 4.2, -188.8], fov: 52 },
  { eye: [341.37, 1.78, -184.33], target: [341.63, 5.76, -131], fov: 52 },
  { eye: [353.98, 1.77, -159.86], target: [335, 5.39, -158.33], fov: 55 },
  { eye: [360.47, 1.76, -161.74], target: [383, 5.52, -161.12], fov: 52 },
  { eye: [352.48, 1.77, -148.08], target: [350.9, 2.56, -106], fov: 52 },
]
export const postStart = northPhotos.length + terraceViews.length
export const southStart = postStart + postPhotos.length
export const westStart = southStart + southPhotos.length
export const avenuePhotos: typeof northPhotos = [
  [91, -38, 91, 0, -90],
  [91, -40, 60, 0, -55],
  [91, -75, 91, 1, -113],
  [90, -86, 73, 1, -108],
  [91, -99, 87, -0.55, -137],
  [87, -118, 51, -1, -140],
  [85, -115, 49, -1, -123],
  [91, -121, 91, -2, -159],
  [91, -146, 76, -1, -162],
  [91, -149, 91.8, -3, -150],
  [107, -162, 143, 2, -163],
  [100.5, -160, 112, -1, -154],
  [113, -162, 138, 1, -150],
  [122, -157, 123, -0.7, -111],
  [123, -152, 140, 3, -128],
  [126, -143, 141, 3, -123],
].map(([x, z, tx, ty, tz]) => ({ eye: [x, westGrade(x, z) + 1.72, z], target: [tx, ty, tz], fov: 53 }))
// 双创—篮球场—操场高低差实拍，filename order. eye/target in plan units, eye height in metres.
export const gradePhotos: typeof northPhotos = [
  // 1 reference image 北侧毛石墙、通信杆、机柜
  { eye: [466.9, 1.7, -86.45], target: [466.75, 2.25, -80.85], fov: 60 },
  // 2 reference image 同墙面略偏
  { eye: [466.55, 1.66, -86.7], target: [466.4, 2.15, -80.8], fov: 58 },
  // 3 reference image 仰视墙顶、围网与通信杆
  { eye: [467.55, 1.52, -85.9], target: [468.2, 4.55, -80.75], fov: 66 },
  // 4 reference image 顺路向东，左宿舍右挡墙，通信杆在右侧
  { eye: [461.2, 2.15, -84.15], target: [518, 2.05, -83.55], fov: 62 },
  // 5 reference image 路面下坡、岗亭、过水槽；挡墙在画面左侧
  { eye: [558.2, 1.76, -83.7], target: [512, 1.2, -84.05], fov: 64 },
  // 6 reference image 4/5 栋院落，左侧电瓶车、右侧停车
  { eye: [524.5, 2.95, -112.6], target: [478, 3.2, -114.8], fov: 64 },
  // 7 reference image 院落向尽端
  { eye: [522.8, 2.95, -113.5], target: [468, 4.0, -113.7], fov: 62 },
  // 8 reference image 西侧低路看高台球场
  { eye: [448.8, 1.68, -80.5], target: [449.6, 2.05, -50], fov: 62 },
  // 9 reference image 篮球场近景篮架
  { eye: [499.3, 5.05, -54.2], target: [499.3, 6.4, -74.5], fov: 58 },
  // 10 reference image 球场中圈与对面楼
  { eye: [492, 5.08, -58], target: [510, 5.4, -74], fov: 64 },
  // 11 reference image 隔网俯视西侧陡坡
  { eye: [464.2, 5.05, -68], target: [452, 1.4, -68], fov: 58 },
  // 12 reference image 乒乓球台望 4 栋山墙
  { eye: [488.5, 5.2, -71.2], target: [470.5, 7.4, -90.5], fov: 64 },
  // 13 reference image 场内望北侧球台与山墙
  { eye: [505, 5.08, -58.5], target: [478, 6.0, -82], fov: 60 },
  // 14 reference image 球台正对 4 栋山墙
  { eye: [484, 5.02, -74.2], target: [466.5, 8.4, -90], fov: 58 },
  // 15 reference image 排球场与室内馆
  { eye: [478, 5.1, -52], target: [500, 5.6, -42], fov: 64 },
  // 16 reference image 西侧围网外草坡低路
  { eye: [463.4, 5.12, -64], target: [448, 1.6, -58], fov: 62 },
  // 17 reference image 隔网看低路与远处楼
  { eye: [463.6, 5.15, -70], target: [430, 2.2, -78], fov: 60 },
  // 18 reference image 隔网看西侧矮墙与坡
  { eye: [463.2, 5.08, -72], target: [450, 1.8, -78], fov: 60 },
  // 19 reference image 排球场隔网与馆
  { eye: [486, 5.05, -48], target: [482, 5.4, -38], fov: 62 },
]
export const avenueStartIndex = westStart + westPhotos.length
export const gradeStart = avenueStartIndex + avenuePhotos.length
export const canteenStart = gradeStart + gradePhotos.length
export const photoViews = [
  ...northPhotos,
  ...terraceViews,
  ...postPhotos,
  ...southPhotos,
  ...westPhotos,
  ...avenuePhotos,
  ...gradePhotos,
  ...canteenOuterPhotos,
]
export function readNorthPhoto() {
  const canteen = Number(new URLSearchParams(location.search).get('canteenPhoto'))
  if (Number.isInteger(canteen) && canteenOuterPhotos[canteen - 1]) return canteenStart + canteen
  const grade = Number(new URLSearchParams(location.search).get('gradePhoto'))
  if (Number.isInteger(grade) && gradePhotos[grade - 1]) return gradeStart + grade
  const avenue = Number(new URLSearchParams(location.search).get('avenuePhoto'))
  if (Number.isInteger(avenue) && avenuePhotos[avenue - 1]) return avenueStartIndex + avenue
  const west = Number(new URLSearchParams(location.search).get('westPhoto'))
  if (Number.isInteger(west) && westPhotos[west - 1]) return westStart + west
  const south = Number(new URLSearchParams(location.search).get('southPhoto'))
  if (Number.isInteger(south) && southPhotos[south - 1]) return southStart + south
  const post = Number(new URLSearchParams(location.search).get('postPhoto'))
  if (Number.isInteger(post) && postPhotos[post - 1]) return postStart + post
  const index = Number(new URLSearchParams(location.search).get('terraceView'))
  if (Number.isInteger(index) && terraceViews[index - 1]) return northPhotos.length + index
  const n = Number(new URLSearchParams(location.search).get('northPhoto'))
  return Number.isInteger(n) && northPhotos[n - 1] ? n : 0
}
