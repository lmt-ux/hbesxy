# 湖北恩施学院 · 3D 数字校园漫游
基于 React、TypeScript、Vite、Three.js 和 React Three Fiber 的校园漫游项目，包含程序化建筑、地形建模、鸟瞰/第一人称导航、光照与 Windows 离线封装源代码。

## 运行
在 `web/` 内执行：
```sh
npm ci
npm run dev
```
本仓库为经过筛选的源代码版本。默认场景仍需静态贴图和模型，先阅读 [ASSETS.md](ASSETS.md)。未授权的素材、实拍照片、视频和本机环境变量不属于公开仓库。可选外部实景网址使用 `web/.env.example` 配置，留空可离线使用。

## Windows 离线构建
装好 Node.js 并安装 web 和 desktop 的依赖，准备运行资源后，进入 `desktop/` 执行 `npm run make:light` 构建轻量版。安装器、便携 ZIP 和构建输出不进 Git。

## 来源
校园地图原始轮廓基于 OpenStreetMap，© OpenStreetMap contributors（ODbL），参见 https://www.openstreetmap.org/copyright 。第三方纹理、模型及其许可另见 ASSETS.md。源代码不包含任何私有访问密钥或生成服务集成。
