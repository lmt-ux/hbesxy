# 运行资产与许可清单
此源代码快照不直接发布大型二进制素材。必要资源放在 web/public/，用户须拥有公开分发权利；不能以原始校园照片或私人采集材料替代公开许可记录。

| 类别 | 位置 | 说明 |
| --- | --- | --- |
| 默认 PBR 贴图 | web/public/assets/pbr-1k/ | 正常画面使用，低分辨率版本；查看原素材出处与许可 |
| 水底材质 | web/public/assets/pbr/pebble_ground/diffuse.jpg | 现有直接加载路径，默认运行需提供 |
| 天空和光照 | web/public/assets/light/、web/public/assets/hdri/ | HDRI 部分来自 Poly Haven(CC0)，保留出处及许可；普通场景用前者 |
| 植被和 LOD | web/public/assets/summer/ | EZ Tree MIT、Poly Haven/ambientCG CC0 的生成/派生材质和 GLB，分发时保留相应通知；高分辨率 lawn 非普通模式必须 |
| 建筑细部 | web/public/assets/architecture/ | Poly Haven CC0 的构件，保留 source.json |
| 水面与天空基础 | web/public/assets/water/、web/public/assets/sky/ | 核验来源后再公开 |
| 校园照片类纹理 | web/public/assets/campus/ | 未经权利与隐私审核不发布；本机合法使用时可恢复对应纹理 |
| 高精度原始 PBR | web/public/assets/pbr/ | 仅可选超高清捕获预设使用；体积大，不随源代码上传 |

资源的下载与预处理工具见 web/tools/；外部资源下载时按来源许可操作。本仓库不包含原始图片、视频、访问凭据或未核验的第三方生成资产。

已移除外部生成的日晷模型依赖。植被结构 LOD 可用 `web/tools/lighting/silhouettes.mjs` 重新生成；源代码仅引用 avenue/garden/lakeside 三种树干的索引，原始项目的旧索引包中不再需要其后缀数据。
