# 场景模块开发规范

每个校园区域或功能场景在独立目录内维护配置、子组件、主场景、碰撞和地标元数据。

| 场景目录 | 位置与职责 |
| --- | --- |
| environment/ | 基础地形、远景群山、全局光照与云层 |
| westGate/ | 西门、金龙大道、广场、停车场及邻近道路 |
| shuangzhiAvenue/ | 双至大道、宿舍入口、环岛、集装箱商业区等 |
| centralAxis/ | 日晷广场、至精楼、至善楼及图书馆等 |
| eastCampus/ | 如琴湖、桥梁、拾光连廊、体育馆、实验楼、宿舍与东区运动场 |
| customModels/ | 可选的外部 .glb 模型挂载接口；当前发行树不包含未核实原始模型 |

## 新增模块

1. 按现有模式创建场景目录，维护配置、components、主场景、module 与 index。
2. 实现 CampusSceneModule 接口，提供 Component、getLandmarks、getColliders。
3. 在 src/scenes/registry.ts 注册，使3D挂载、碰撞、地标索引与导览集成。

西侧高差统一由 config/westGrade.ts 等配置控制，默认值依据参考场景比例估算而非实地测绘。修改时应通过实际场景检查路面、台阶、墙体和通行，并验证生产构建。原始参考资料、生成工具与开发测试不随发布树分发。

素材和第三方权利说明参阅仓库根 ASSETS.md 与 NOTICE.md。
