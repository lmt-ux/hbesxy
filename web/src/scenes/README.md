# 场景模块开发规范（SPI 插件化机制）

每个校园区域 / 功能场景拥有**完全独立的自治目录**，内部自包含配置、子组件、主场景、碰撞盒与地标元数据：

| 场景目录 | 对应位置 / 职责 | 对应参考图目录 |
| :--- | :--- | :--- |
| `environment/` | 基础地形与远景恩施青山、全局光照预设与体积云 | `image/00_campus_overview_map/` |
| `westGate/` | 学校西大门、金龙大道与半环车道、西广场、停车场、双至大道第一个弯道 | `image/01_west_gate/`、`01-学校正门.png` |
| `shuangzhiAvenue/` | 双至大道坡道和北段、16 栋入口、4连拱门公园、外侧实训小楼、圆形环岛与方形综合楼 | `image/双至大道/`、`00_campus_overview_map/` |
| `centralAxis/` | 西广场至日晷广场台阶、日晷广场（方尖碑与交叉步道）、对称工字形至精楼/至善楼、时光图书馆 | `image/日晷广场/`、`image/图书馆门口/` |
| `eastCampus/` | 如琴湖及双桥、拾光连廊广场、综合体育馆、医学院楼、11栋宿舍与东区运动场 | `image/00_campus_overview_map/` (03~15) |
| `customModels/` | 外部 `.glb` 精细模型挂载点 | `web/public/models/` |

## 新增一个精修场景只需 3 步（零侵入其他代码）

1. 新建目录 `src/scenes/<areaName>/`，包含 `<areaName>.config.ts`、`components/`、`<AreaName>Scene.tsx`、`<areaName>.module.ts` 和 `index.ts`。
2. 在 `<areaName>.module.ts` 中实现 `CampusSceneModule` 接口（暴露 `Component`、`getLandmarks`、`getColliders`）。
3. 在 `src/scenes/registry.ts` 的 `CAMPUS_SCENE_MODULES` 数组注册即可，**3D 挂载、碰撞体检测、左侧导览列表全部自动生效**。

## 西侧高差校准

用 `config/westGrade.ts` 统一调整标高。日晷广场地坪取 0 米，西门地坪从台阶级数和级高推导。双至大道坡度由起坡点与终点控制，16 栋前的小平台接回低地坪。默认值依据实景比例估算，尚无实测高程。修改后可运行 `tests/avenue.test.ts` 检查路面、台阶、碰撞和漫游高度。
