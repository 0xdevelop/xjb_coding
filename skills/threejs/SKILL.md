---
name: threejs
description: Use for Three.js and three/addons in Web projects, including scenes, cameras, shaders, WebGL or WebGPU, particles, glTF/GLB loading, animation, interaction, performance and debugging. Works without a 3D authoring tool. Skip ordinary 2D Web tasks.
---

# Three.js

本仓链接供预览。执行时从本次加载的 Skill 目录读取 `skills/threejs/` 下的相对路径。跨目录引用优先查同版插件，单装时先核实目标是否可用。包外原文按下文的固定提交查阅。

沿用目标项目的依赖、锁文件、构建方式和目标设备。程序化几何体、粒子、着色器、相机和已有模型都可以直接开发与验收，无需安装 Blender 或连接 MCP。尺寸异常先对照源资产检查单位、坐标轴和父级缩放。只有确实要改源设计、编辑源场景、烘焙或重新导出时，才按需引用 [blender](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/SKILL.md)。接回更新的资产后在原页面复验，保留页面已有的交互和显示设置。

## 先核对同版官方原文

先确认项目实际加载的 `three` 版本，核心库与 `three/addons/` 使用同一版本。以下索引对应插件固定的 Three.js 官方提交。版本不同时按项目版本查[官方源码](https://github.com/mrdoob/three.js)、API 与导入方式，不为套用示例升级项目。

1. [SOURCE.json](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/SOURCE.json) 的 `pages` 覆盖该提交 `docs/pages/` 的**全部 API 页**，键是官方 Markdown 路径，值是 Git blob ID。按类名、模块名或父类检索，注意 `module-` 前缀。`files` 仅列随包正文与许可。查相对链接时把 `.html` 映射到 `.html.md`，保留锚点。`depth_limit` 只描述随包范围。
2. **查全文。** 命中 `files` 时读 `references/threejs/` 中对应原文，按 `sha256` 校验。其余条目从 `repository` 的 `commit` 读取。在有子模块的工作区用 `git -C vendor/three.js show <commit>:<path>`。仅安装插件时按 `https://raw.githubusercontent.com/mrdoob/three.js/<commit>/<path>` 读取同一原件。存入项目 `tmp/` 后用 `git hash-object --no-filters <文件>` 对照 `pages`。校验失败或读取不完整时，保留未验项。
3. 读完相关签名、参数、默认值、限制、父类与返回值，长文按路径和行号续读。Markdown 缺少上下文、链接失效或与运行结果不符时，核对同提交的 `.html` 和 `src/` 或 `examples/jsm/` 实现。离线缺原文时，优先核对项目已有同版本源码并实际运行，不能从索引推断行为。

以下是常用入口。完整目录可检索随包 [SOURCE.tsv](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/SOURCE.tsv) 的 `page` 行，例如 `Box3.html.md`、`Raycaster.html.md`。目录保留官方首页 `index.html.md`，统计有正文的 API 条目时排除空页。

| 当前问题 | 按需读取 |
| --- | --- |
| GLB 加载、压缩扩展、失败回调 | [GLTFLoader](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/GLTFLoader.html.md) |
| 动画推进、暂停与重播 | [AnimationMixer](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/AnimationMixer.html.md)、[AnimationAction](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/AnimationAction.html.md) |
| 帧时间、后台标签页恢复 | [Timer](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/Timer.html.md) |
| 色彩空间、UV、纹理释放 | [Texture](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/Texture.html.md) |
| 旋转、缩放、相机控制 | [OrbitControls](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/OrbitControls.html.md) |
| 粒子绘制、形态重组、粒子景深 | [Points](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/Points.html.md)、[BufferGeometry](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/BufferGeometry.html.md)、[ShaderMaterial](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/ShaderMaterial.html.md) |
| GLB 静态网格表面采样 | [MeshSurfaceSampler](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/MeshSurfaceSampler.html.md) |

## 实现与验收

1. 确认页面交互、坐标、视口、性能要求和渲染器能力。先验证相机、尺寸、光照和基础渲染，再加材质、粒子、景深等效果。沿用已有技术栈，避免引入无关框架。
2. 加载外部模型时用 `GLTFLoader`。检查资源请求、场景层级、尺寸、朝向、纹理、实际动画片段与时长。按包围盒适配相机，按文件实际使用的扩展配置解码器并验证 JS/WASM 请求。glTF 使用米和 Y-up，避免二次轴转换或固定缩放。
3. 按 [web-browser-debug](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/web-browser-debug/SKILL.md) 在目标浏览器验证实际模型、交互、缩放、窗口变化、刷新和错误恢复。动画连续回放，核对播放、暂停、恢复和循环。记录控制台、资源、帧时间与 `renderer.info`，对照目标设备要求。视觉改动再验受影响的行为和性能。
4. 交付代码和必要资源，释放本任务创建的资源，关闭本任务启动的实例。失败或未验时说明具体步骤。浏览器缺项可继续做资产和代码检查，保留真实页面验收。

## 接入检查

- `GLTFLoader` 已处理 glTF 材质与纹理。不要遍历后把所有贴图设为 sRGB：base color / emissive 是颜色数据，normal / roughness / metalness 等数据贴图使用 `NoColorSpace`。单独替换 glTF 贴图时核对 `flipY`、UV channel 和色彩空间。参考 [官方色彩管理](https://threejs.org/manual/en/color-management.html)。
- 先用实际包围盒、相机 near/far、灯光和曝光诊断空白或过暗画面；不要无依据缩小模型或灯光强度。
- 一个渲染循环驱动 controls 与动画。使用 Timer 时先 `update()` 再 `getDelta()`；旧项目继续使用其支持的计时 API，避免无关升级。
- 动画不存在时禁用播放按钮；加载失败时结束 loading 并允许重试；重试或切换模型时释放上一份资源。不要用渲染画布出现来替代模型加载成功。
- 释放操作要尊重共享资源所有权。卸载模型时停止 mixer、清除缓存并释放不再被使用的 geometry、material、texture；ImageBitmap 还需在不再共享时 `close()`。同时移除事件监听、停止循环和释放 controls/renderer。参考 [官方资源清理](https://threejs.org/manual/en/cleanup.html)。

## 粒子场景

用户要求粒子、景深、缩放或重组时，可从 [assets/particles/](https://github.com/0xdevelop/xjb_coding/tree/latest/skills/threejs/assets/particles/) 的可运行示例开始，再按目标场景修改。它只依赖固定版本 Three.js，包含球体、环形、散开、GLB 静态网格采样、连续重组、拖动旋转、平滑滚轮缩放、景深调节及播放/暂停。无需 Blender 即可运行内置形态。

接入已有项目时沿用其依赖、锁文件与开发服务，按项目实际版本核对 API。示例自带的锁文件只用于复现实例，随包参考的上游版本不要求项目同步升级。宿主浏览器可验证交互，渲染仍使用页面实际加载的 Three.js。

独立试用时将完整示例复制到目标项目的合适目录，在副本内按授权安装锁定依赖并启动本地服务。

```bash
npm ci --ignore-scripts
python3 -m http.server 8080 --bind 127.0.0.1
```

依赖缓存放目标项目 `tmp/`，验证后关闭服务。示例可独立使用，也可以把对应粒子代码接入已有页面。

- 重组保留同一批粒子，用当前位置作为下一次过渡起点，避免连续点击时跳变；缓动覆盖起止速度。
- 示例景深按相机空间深度改变点精灵的模糊半径和透明度。若需要模型、遮挡和背景共同参与景深，应按任务改用合适的后处理，并实际检查性能。
- 保留暂停和 reduced-motion 行为；缩放使用平滑相机移动，不通过突然切换粒子数量模拟镜头。
- GLB 采样仅支持内嵌资源的普通静态 mesh，按世界空间表面积采样并归一化显示尺度，不保留贴图。带动画、骨架、实例或形变目标的文件会提示重新选择。要播放动画用 `GLTFLoader` 和 `AnimationMixer`，不要把静态采样结果当作动画验收。
- 验收至少覆盖景深调节、滚轮/滑杆缩放、拖动旋转、连续重组、暂停恢复、无效 GLB 后重试、重复导入与资源释放。
