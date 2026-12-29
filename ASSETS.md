# 运行素材与授权记录

本私有项目仓库包含正常运行所需的已核验素材（约 120 MiB），不上传原始参考照片、展示板人物图文、生成服务原图、受限生成模型、访问密钥与大型构建产物。程序化日晷与校园图形仅在此上传副本中替代原输入，原项目本地文件不受影响。

## 来源与许可

- [Poly Haven CC0](https://polyhaven.com/license)：HDRI、植物、建筑细部和官方目录可确认标识的 PBR 材质。建筑细部保留各套件 source.json；HDRI 的原始 SHA-256 和来源见 web/public/assets/hdri/sources.json。必要阴天环境从获准源图降至 2K，保持线性 HDR；非必要 8K 原图未随仓库提交，来源仍记录。
- [ambientCG CC0](https://docs.ambientcg.com/license/)：Grass005 草地贴图；蓝瓦程序化材质由项目工具生成。默认低分辨率 PBR 由 web/tools/optimize-pbr.mjs 根据合法原图制作。
- [EZ Tree MIT](https://github.com/dgreenheck/ez-tree)：程序化树植被，许可证及 Poly Haven 植物的来源记录保留在 web/public/assets/summer/；未包含原始超高清草地素材。
- Basis 解码器：Apache-2.0 通知见 web/public/assets/light/。天气光照与深度/植被索引由项目源代码生成；已移除旧外部日晷模型的索引尾部。
- 校园载入背景、石碑文字和水波法线均由本仓库内 web/tools/generate-neutral-assets.py 新生成，不包含实拍人物、学校展板、官方校徽或未核查照片。

## 来源不明确的材质替代

为保留路径与正常渲染，使用可确认的同类 CC0 材质代替以下无独立来源记录的素材：bark_camphor / bark_sycamore → bark_platanus；brown_soil / red_earth → brown_mud；flower_mulch → forest_floor；grass_worn → sparse_grass；large_square_paving → precast_stone_paving；pebble_ground → rocky_gravel；red_slate_roof → grey_roof_tiles。水底直接贴图路径使用同一授权碎石材质。建筑构件预览共用获授权的 day.hdr。未把原这些文件直接上传。

## 可选超高清素材
正常流畅、均衡、高画质、极致等档位均用已提供的 1K/512 纹理，无需另行下载。隐藏原始 4K/8K 捕获模式默认关闭；仅在本地补齐全部拥有许可的 web/public/assets/pbr/ 与 web/public/assets/summer/lawn/ 后，可在 web/.env.local 设置 VITE_ENABLE_RAW_ULTRA=true，再使用 ?preset=ultra。完整原始素材和大型安装程序应通过独立授权渠道交付，勿提交到 Git。

## 2026-12-29 运行素材校验

本次同步沿用已核验素材与获准替代，不重新引入原始图片和受限模型。轻量版运行树已按安装包同版便携 ZIP 核对；软件所需文件的相对路径、大小和 SHA-256 见 `web/runtime-assets.json`，可在 `web` 下运行 `node tools/check-runtime-assets.mjs` 检查。

清单以 Git 中的原始字节为准；仅对明确标为 `git-lf` 的文本兼容 Windows 检出的 CRLF 换行。纹理、二进制模型和解码器 WASM 仍按逐字节校验。
