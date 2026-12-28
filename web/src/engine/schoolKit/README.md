# 学校风格素材库（School Kit）

面向湖北恩施学院校园的统一建筑细部资产库，目标是让所有区域的建筑保持同一种“学校风格”，
同时与具体场景/地标代码解耦。

## 目录结构

```
web/src/engine/schoolKit/
  palette.ts          取样自实拍照片的统一色板（墙、基座、百叶、瓦、金属、空调…）
  parts.ts            纯函数构件：addAcUnit / addDownpipe / addLouverPanel / addStonePlinth
  SchoolWingDressing.tsx  通用楼栋外立面装配组件，按翼的平面尺寸自动生成细部
  index.ts            统一出口
web/public/assets/school-kit/
  manifest.json       素材索引：材质及程序化构件来源
```

## 设计原则（解耦）

1. **不依赖场景**：`schoolKit` 不导入任何 `scenes/` 下的文件，不读取地标、相机、时间状态。
2. **数据驱动**：场景只需要传入 `SchoolWing[]`（中心、长宽、高度、层数、开关项），
   由 `SchoolWingDressing` 统一生成细节；建筑自身仍由原场景负责体量与开窗。
3. **批处理友好**：所有构件写入 `Kit.boxes`，经 `SiteKit` 合并为 InstancedMesh，不增加材质或 draw call。
4. **可逐步扩展**：新构件先进入 `parts.ts` + `manifest.json`，需要时再组合成新的装配组件。

## 已有构件

| 构件 | 函数 | 说明 |
| --- | --- | --- |
| 空调外机 | `addAcUnit` | 壳体、百叶格栅、 L 型支架、冷媒管 |
| 落水管 | `addDownpipe` | 立管、顶部弯头、底部出水、管卡 |
| 百叶板 | `addLouverPanel` | 外框 + 水平叶片，用于设备遮挡/装饰带 |
| 石材勒脚 | `addStonePlinth` | 四面 0.68 m 灰色石材基座 + 深灰压顶 |
| 圆柱 | `addColumn` | 圆柱身 + 圆形柱础 + 柱帽，使用 `Kit.cylinders` 批量渲染 |
| 圆角盒体 | `getRoundedBoxGeometry` | 基于 three 的 `RoundedBoxGeometry`，真实圆角 + 平滑法线；已用于屋脊/戗脊 |
| 倒角线脚环 | `getMouldingRingGeometry` | `ExtrudeGeometry` 带倒角的矩形环，用于檐口/层间线脚 |
| 拱券墙板 | `getArchWallGeometry` | `Shape.holes` 挖出半圆拱洞，无需布尔运算 |
| 檐口线脚组件 | `<SchoolCornice />` | 双层次倒角檐口，已接入至精楼/至善楼 |
| 水生植物 | `<WaterReeds clusters={...} />` | InstancedMesh 芦苇/鸢尾叶丛，已用于如琴湖岸线 |
| 中式挑檐细部 | `buildSchoolEaves` | 封檐板、檐沟、挑檐底板、檐椽、瓦口条，随曲檐起翘分段贴合；`PitchedRoof` 已默认启用 |
| 楼栋外立面装配 | `<SchoolWingDressing wings={...} />` | 根据翼体自动挂空调、落水管、勒脚；支持 `bands`（层间腰线）与 `pilasters`（转角角柱） |

## 使用示例

```tsx
import { SchoolWingDressing } from '../../engine/schoolKit'

<SchoolWingDressing
  wings={[
    { x: -28, z: 0, w: 20, d: 52, height: 19, floors: 5, plinth: true },
    { x: 28, z: 0, w: 20, d: 52, height: 19, floors: 5, plinth: true },
  ]}
/>
```

## 素材来源与许可

- 程序化构件：本项目原创，随项目代码发布。
- 第三方 CC0 素材（Poly Haven）按各自 `source.json` 记录，不混入本目录。
