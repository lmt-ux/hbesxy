# 运行素材出处、作者与授权记录

> 本页区分项目自制内容、第三方原始资源及其加工副本。**项目整合成果禁止未经权利人许可的商用与二次收费**；第三方 CC0、MIT、Apache-2.0、ODbL 等原许可不受项目方额外限制。见 [NOTICE.md](NOTICE.md)。

## 1. 发布范围与核验

当前发行树只留正常运行、构建及来源/版权/校验必要文件。资源的相对路径、大小、SHA-256 记录于 web/runtime-assets.json；web 下运行 node tools/check-runtime-assets.mjs。文件完整性校验不等于对于现实建筑、品牌、素材等全部权利的保证。

| assets/ 相对目录 | 数量 | 运行功能 |
| --- | ---: | --- |
| architecture/ | 37 | 建筑构件库、墙面材质、模型纹理和来源 |
| campus/ | 2 | 项目生成的加载图及石碑字面 |
| hdri/ | 2 | 2K 阴天 HDR 与源记录 |
| light/ | 13 | 环境光、云层、烘焙纹理、PNG 备用图、转码器及许可 |
| pbr-1k/ | 112 | 28 组优化 PBR 材质，每组 4 张图 |
| pbr/ | 1 | 湖底直接引用的碎石漫反射图 |
| summer/ | 26 | 树木、植物、岩石、树冠图、索引及出处许可 |
| water/ | 1 | 项目生成的水面法线 |
| **合计** | **194** | 必要运行与授权记录 |

旧 light/cloud.png、light/cloud.ktx2 未找到当前运行引用且记录不足，已排除；真正使用的 cumulus.png、cumulus.ktx2 和其他备用资源保留。不提交原始实拍、未核实输入模型、原始超高清纹理、缓存或安装包。

较早的安全提交 9893e152 保留素材处理流程的部分制作证据；当前发行树排除开发生成工具与测试，不含私有参考资料和原始输入。

## 2. 地图数据

**© OpenStreetMap contributors**。部分校园地图轮廓及 web/src/data/osmCampus.json 派生数据依据 OpenStreetMap，遵循 [ODbL 版权与许可](https://www.openstreetmap.org/copyright)。场景模型另有人为建模与校准估算，不能代替正式测绘。完整地图与常驻小地图显示 OSM 出处，完整地图提供官方版权链接。项目非商用声明不对 ODbL 许可数据施加额外限制。

学校/商户名称、建筑外观和标识用于场景说明，不等于获取其商标、素材、正式校方授权或商业化权利。

## 3. 天空、光照、水面

以下来源已按项目元数据及原素材公开页面核实。Poly Haven 资源原许可均为 [CC0](https://polyhaven.com/license)。

| 实际运行文件 | 上游及作者 | 加工方式 |
| --- | --- | --- |
| hdri/summer_overcast.hdr | [kloofendal_overcast_puresky](https://polyhaven.com/a/kloofendal_overcast_puresky) · Greg Zaal | 从 8K 降为 2K HDR |
| light/day.hdr | [qwantani_noon_puresky](https://polyhaven.com/a/qwantani_noon_puresky) · Greg Zaal（摄影）、Jarod Guest（处理） | 2048×1024、太阳高度重映射、高亮处理 |
| light/sunset.hdr | [qwantani_sunset_puresky](https://polyhaven.com/a/qwantani_sunset_puresky) · Greg Zaal（摄影）、Jarod Guest（处理） | 同上，黄昏环境 |
| light/cumulus.png、cumulus.ktx2 | [kloofendal_48d_partly_cloudy_puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) · Greg Zaal（原素材）、Jarod Guest（天空处理） | 上半球云层提取及转纹理 |
| light/irradiance.*、local.*、jitter.png | 本项目烘焙/程序生成 | 校园代理场景的光照、接触及采样数据 |
| light/basis_transcoder.js、basis_transcoder.wasm | [Basis Universal](https://github.com/BinomialLLC/basis_universal)，Apache-2.0 | Three.js 随附转码器；保留 [原许可](web/public/assets/light/LICENSE-Apache-2.0.txt) 及 [说明](web/public/assets/light/BASIS.md) |
| water/waternormals.jpg | 本项目程序生成 | 可平铺的周期水面法线 |

[HDRI 原始记录](web/public/assets/hdri/sources.json) 中 included:false 的 8K 日景、黄昏、夜景源图不随发行。

## 4. PBR 材质

pbr-1k/ 下有 28 个运行目录，每组 4 张优化图（漫反射、法线、粗糙度及环境遮蔽）。实际目录名不等于原素材名；来源未能独立核实的旧材质采用可核实的同类 CC0 资源替代。第三方衍生版本不可统称为本项目原创。

除 Grass005 为 ambientCG CC0 外，以下实际第三方源为 [Poly Haven CC0](https://polyhaven.com/license)。

| 运行目录及替代名 | 上游、作者、处理 |
| --- | --- |
| asphalt_02 | [asphalt_02](https://polyhaven.com/a/asphalt_02) · Rob Tuytel |
| bark_platanus / bark_camphor / bark_sycamore | [bark_platanus](https://polyhaven.com/a/bark_platanus) · Dimitrios Savva；后两项为同源替代 |
| beige_wall_001 | [beige_wall_001](https://polyhaven.com/a/beige_wall_001) · Dimitrios Savva（摄影）、Rico Cilliers（处理） |
| brown_mud / brown_soil / red_earth | [brown_mud_02](https://polyhaven.com/a/brown_mud_02) · Rob Tuytel；后两项为同源替代 |
| ceramic_roof_01 | [ceramic_roof_01](https://polyhaven.com/a/ceramic_roof_01) · Rob Tuytel；发行四张纹理已按原图与优化参数逐字节复现，无证据表明程序生成蓝瓦图进入本发行 |
| concrete_pavement | [concrete_pavement](https://polyhaven.com/a/concrete_pavement) · Charlotte Baglioni |
| concrete_pavers | [concrete_pavers_03](https://polyhaven.com/a/concrete_pavers_03) · Charlotte Baglioni |
| dirty_concrete | [dirty_concrete](https://polyhaven.com/a/dirty_concrete) · Rob Tuytel |
| forest_floor / flower_mulch | [forest_floor](https://polyhaven.com/a/forest_floor) · eye-candy.xyz；后者为同源替代 |
| grass_ground | ambientCG [Grass005](https://ambientcg.com/a/Grass005)（[CC0](https://docs.ambientcg.com/license/)）；原始草地贴图优化所得 |
| grey_roof_tiles / red_slate_roof | [grey_roof_tiles](https://polyhaven.com/a/grey_roof_tiles) · Rob Tuytel；后者为同源替代 |
| leafy_grass | [leafy_grass](https://polyhaven.com/a/leafy_grass) · Charlotte Baglioni |
| metal_plate | [metal_plate](https://polyhaven.com/a/metal_plate) · Rob Tuytel |
| mossy_cobblestone | [mossy_cobblestone](https://polyhaven.com/a/mossy_cobblestone) · Sơn Nguyễn |
| precast_stone_paving / large_square_paving | [precast_stone_paving](https://polyhaven.com/a/precast_stone_paving) · Dimitrios Savva；后者为同源替代 |
| red_brick | [red_brick](https://polyhaven.com/a/red_brick) · Rob Tuytel |
| rocky_gravel / pebble_ground | [rocky_gravel](https://polyhaven.com/a/rocky_gravel) · Dimitrios Savva（摄影）、Dario Barresi（处理）；后者及 pbr/pebble_ground/diffuse.jpg 为同源替代/必要运行副本 |
| sparse_grass / grass_worn | [sparse_grass](https://polyhaven.com/a/sparse_grass) · Amal Kumar；后者为同源替代 |
| stone_tiles | [stone_tiles_03](https://polyhaven.com/a/stone_tiles_03) · eye-candy.xyz |

## 5. 建筑构件库

[建筑构件清单](web/public/assets/architecture/manifest.json) 及各资源的 source.json 保留原始信息、作者及下载记录。构件预览是现有功能，因此其 GLTF、模型数据、必要纹理均被保留。第三方资产均为 Poly Haven CC0。

| 实际资源 | 上游及作者 |
| --- | --- |
| architecture/models/modular_urban_apartments_facade/ | [modular_urban_apartments_facade](https://polyhaven.com/a/modular_urban_apartments_facade) · James Ray Cock |
| architecture/models/modular_airduct_rectangular_01/ | [modular_airduct_rectangular_01](https://polyhaven.com/a/modular_airduct_rectangular_01) · James Ray Cock |
| architecture/models/modular_metal_gutter/ | [modular_metal_gutter](https://polyhaven.com/a/modular_metal_gutter) · Maxim Domnin |
| architecture/materials/beige_wall_001/ | [beige_wall_001](https://polyhaven.com/a/beige_wall_001) · Dimitrios Savva（摄影）、Rico Cilliers（处理） |

## 6. 植物、树木及岩石

### EZ Tree 生成变体

summer/avenue.glb、garden.glb、lakeside.glb 及相应 .webp 树冠图为使用 [EZ Tree](https://github.com/dgreenheck/ez-tree) 1.1.0 制作的校园树木变体。原工具 Copyright (c) 2024 Daniel Greenheck，MIT，[保留许可证原文](web/public/assets/summer/ez-tree-LICENSE.txt)。树皮采用 [bark_brown_02](https://polyhaven.com/a/bark_brown_02) · Rob Tuytel（CC0）；因此不是完全独立原创。

### 第三方模型

部分 GLB 经过减面、贴图压缩及透明通道处理，仍标注实际上游。旧有元数据见 [植物说明](web/public/assets/summer/README.md) 与 [模型来源清单](web/public/assets/summer/models/sources.json)。

| 运行文件 | 原素材及作者（Poly Haven CC0） |
| --- | --- |
| summer/models/shrub_03.glb | [shrub_03](https://polyhaven.com/a/shrub_03) · Rico Cilliers |
| summer/models/shrub_04.glb | [shrub_04](https://polyhaven.com/a/shrub_04) · Rico Cilliers |
| summer/shrub_02.glb | [shrub_02](https://polyhaven.com/a/shrub_02) · Rico Cilliers |
| summer/models/grass_medium_02.glb | [grass_medium_02](https://polyhaven.com/a/grass_medium_02) · Rico Cilliers |
| summer/models/fern_02.glb | [fern_02](https://polyhaven.com/a/fern_02) · Rico Cilliers（建模）、Rob Tuytel（扫描） |
| summer/models/dandelion_01.glb | [dandelion_01](https://polyhaven.com/a/dandelion_01) · Rico Cilliers（建模）、Rob Tuytel（摄影） |
| summer/models/nettle_plant.glb | [nettle_plant](https://polyhaven.com/a/nettle_plant) · Rico Cilliers（建模）、Rob Tuytel（摄影） |
| summer/models/celandine_01.glb | [celandine_01](https://polyhaven.com/a/celandine_01) · Rico Cilliers（建模）、Rob Tuytel（摄影） |
| summer/models/pine_low.glb | [pine_sapling_small](https://polyhaven.com/a/pine_sapling_small) · Rico Cilliers（建模）、Rob Tuytel（摄影） |
| summer/models/fir_low.glb | [fir_sapling](https://polyhaven.com/a/fir_sapling) · Rico Cilliers（建模）、Rob Tuytel（摄影） |
| summer/models/flower_gazania.glb | [flower_gazania](https://polyhaven.com/a/flower_gazania) · James Ray Cock（建模）、Jenelle van Heerden（摄影） |
| summer/models/flower_ursinia.glb | [flower_ursinia](https://polyhaven.com/a/flower_ursinia) · Rico Cilliers（建模）、Jenelle van Heerden（摄影） |
| summer/periwinkle_plant.glb | [periwinkle_plant](https://polyhaven.com/a/periwinkle_plant) · Amal Kumar |
| summer/rock_07.glb | [rock_07](https://polyhaven.com/a/rock_07) · Jenelle van Heerden |
| summer/models/rock_shore.glb | [Rock 07](https://polyhaven.com/a/rock_07) · Jenelle van Heerden；经网格与材质核对确认系同一母版的减面量化和纹理优化副本（14,844 → 2,066 三角），不是独立原创。 |

summer/plant-lod.bin、summer/structure-lod.bin 是从相关模型生成的运行精简索引；应综合所涉及模型原许可考虑，不包含不随发行的外部日晷模型索引。

## 7. 项目程序生成与手工制作

- 场景中的主要建筑、道路、楼梯、看台、湖岸景观、家具布置和交互逻辑是按校园参考手工/程序化建模与调整；外部输入不可据此声明为原创。
- 日晷采用 Three.js 程序化几何，不依赖未核明来源的外部日晷原模型。
- campus/library-front.webp 是项目生成的抽象建筑加载图，未采用原实拍照片。
- campus/motto.png 为项目生成的中性石碑文字图，不是官方校徽或原展示板。
- 水波法线、部分光照和几何索引为程序生成，依照上文的实际出处标注。
- 本发行的 ceramic_roof_01 四张纹理从 Poly Haven 原始素材实际优化得到；原始素材文件大小与既有来源记录一致，按旧优化参数复现后与发行文件四张逐字节一致。Grass005 四张优化纹理亦已按 ambientCG 源图复现一致。不将它们归为项目自制。

## 8. 获取及使用边界

默认四档画质使用随附优化资源，原始 4K/8K 可选捕获资源未入库且默认关闭。只有在本机合法取得并补齐相应资源时，才按 web/.env.example 自行开启。不可重新提交未经核明的模型、原始拍摄资料或凭据。

来源待核实的文件不等于获许可，也不能仅凭文件名或加工手段推断作者。若有归属疑问，应查证原始来源；必要时替换或移除。第三方原许可独立有效，项目自有与整合成果的非商用使用说明见 [NOTICE.md](NOTICE.md)。
