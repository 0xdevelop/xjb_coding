---
name: blender-threejs
description: Use the Blender CLI or a connected Blender MCP to create and inspect assets. Use for Blender to Three.js tasks, GLB export and loading, materials, animation, or interactive particles with depth effects, camera zoom and reassembly. Ordinary 2D Web work does not need this skill.
metadata:
  version: "0.2.0"
---

# Blender + Three.js

本页仓库链接供人工浏览；执行时优先从本次加载的插件目录读取 URL 中 `blob/latest/` 后的同路径文件，不依赖固定安装目录或线上正文。单独安装时，URL 中 `skills/blender-threejs/` 对应当前 Skill 目录。

完成 Blender 资产到 Three.js 页面中的真实使用流程。沿用目标项目的技术栈、目录、命名和验收要求，默认面向桌面 Web。已有 GLB 时直接从加载与验证开始，不要求重新建模。

## Blender 的 CLI、MCP 与版本

- **处理磁盘文件、后台渲染或批量导出**，先查执行机的 `blender --version`、`blender --help`。CLI 可直接用 `-b` 启动独立后台进程。如果该版本提供 `-c`，用 `blender -b -c help` 查本机注册的命令。
- **操作正在编辑的场景、当前选择或视口**，先查 MCP 的版本和工具，再用只读场景查询确认它连到目标实例。已连接的远端实例也可用，本机无需另有 CLI。
- **按当前步骤切换**。一端缺少所需操作或连接失败，就在另一端核对同一输入和能力后继续。需要在 CLI 复用未保存的编辑时，先取得包含这些修改的场景副本。写入后断线，先回读现场或产物，再补做未完成的步骤。两端都不可用时，已有 GLB 的加载和验证仍可继续。[按环境选择入口](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/blender.md#选择操作入口) · [查同版 CLI 和 API](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/blender.md#按-blender-版本查原文)

缺少 Blender 时提示[官方下载入口](https://www.blender.org/download/)。用户不下载时，可用已有 GLB 和目标项目的 Three.js 完成加载与交互验证。涉及 `.blend` 编辑或重新导出的部分保留未验项。

需要核对 Blender 界面或操作已打开的场景时，按 [computer-use](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/computer-use/SKILL.md) 绑定正确的窗口和文件。未保存的场景不能用磁盘副本代验。

## 边界与来源

- 本 Skill 属于 `xjb_coding`。Blender 由运行 CLI 或提供 MCP 场景的机器安装。Three.js 是目标项目依赖，用现有包管理器和 lockfile 固定版本。不要把 Blender 本体、额外渲染框架或模型生成服务加入 plugin。
- Blender 手册与 API 按上述执行端版本查阅。下表的 Three.js API 原文由对应子模块生成，来源提交、版本和文件哈希记录在 [SOURCE.json](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/SOURCE.json)。
- 全量 API 在 `vendor/three.js` 的 `docs/pages/`。随包只带常用条目和必要引用。查表外的类时，从 `references/threejs/SOURCE.json` 取 `repository` 和 `commit`。子模块 `HEAD` 与该提交一致时可用 `git -C vendor/three.js show HEAD:docs/pages/Box3.html.md`。仅安装插件时到该上游提交读同一路径。读完所需方法的签名、参数和返回值，遇到截断按提交、路径和行号续读。
- 文档对应固定版本，不代表目标项目也必须升级。先检查项目实际 `three` 版本；若 API 不同，以该版本源码及官方文档为准。官方文档中的示例服务、额外插件和可选解码器不等于本任务的依赖或授权。

| 当前问题 | 按需读取 |
| --- | --- |
| GLB 加载、压缩扩展、失败回调 | [GLTFLoader](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/GLTFLoader.html.md) |
| 动画推进、暂停与重播 | [AnimationMixer](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/AnimationMixer.html.md)、[AnimationAction](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/AnimationAction.html.md) |
| 帧时间、后台标签页恢复 | [Timer](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/Timer.html.md) |
| 色彩空间、UV、纹理释放 | [Texture](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/Texture.html.md) |
| 旋转、缩放、相机控制 | [OrbitControls](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/OrbitControls.html.md) |
| 粒子绘制、形态重组、粒子景深 | [Points](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/Points.html.md)、[BufferGeometry](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/BufferGeometry.html.md)、[ShaderMaterial](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/ShaderMaterial.html.md) |
| GLB 静态网格表面采样 | [MeshSurfaceSampler](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/MeshSurfaceSampler.html.md) |

遇到 `.html` 相对链接时，先查 [SOURCE.json](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/SOURCE.json) 中的 `references`。`bundled` 条目的 `local` 指向随包的 `.html.md` 原文。其余链接按需查对应的官方来源并核对版本。

## 执行

1. **确认使用场景。** 读取指定 `.blend` / GLB、页面和说明；明确资产对象、单位、朝向、动画片段、用户操作和性能要求。盘点已有进程与未保存场景；只操作本任务的文件、集合和进程。
2. **制作或检查资产。** Blender 中保留可编辑源文件。使用明确命名的集合组织导出对象；材质先采用 glTF 可表示的 Principled BSDF，程序纹理按需烘焙。不要为了导出任意应用骨架修改器、重置姿态或统一缩放全部模型。
3. **导出 GLB。** 用当前入口调用官方 glTF 导出器，限定集合或所选对象，写入新的 GLB 路径。界面操作用 File → Export → glTF 2.0 → glTF Binary (.glb)。重新打开 GLB，核对层级、材质、贴图和动画。[导出选项与校验](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/blender.md#导出检查)
4. **接入 Three.js。** 使用与 `three` 相同版本的 `three/addons/`；`GLTFLoader` 加载 GLB，以包围盒适配相机。按实际片段名控制 `AnimationMixer`，每帧只计算一次 delta。页面提供加载中、可交互、加载失败和重试状态。普通原型无需新增 React Three Fiber、GSAP 或后处理依赖。
5. **真实验证。** 浏览器执行层按 `web-browser-debug` Skill 的当前官方指南与实际能力选定。在目标浏览器看到实际模型，操作旋转/缩放和任务所需交互；有动画时验证播放、暂停、恢复。检查刷新、窗口缩放、资源失败后的重试；记录控制台、资源请求、材质/动画结果以及实测帧时间和 `renderer.info`。性能阈值来自目标设备与需求，不由示例的固定数字代替。
6. **交付与清理。** 交付源资产、GLB、接入代码和必要的使用说明；有现有产物登记流程时沿用。页面卸载时释放模型、纹理、动画、controls 和 renderer；关闭本任务启动的服务与 Blender/浏览器实例并复查。所有缓存和中间文件放目标项目 `tmp/`。主流程未通过时明确剩余问题，不能只凭文件存在或构建通过宣称完成。

## 粒子场景

用户要求粒子、景深、缩放或重组时，可从 [assets/particles/](https://github.com/0xdevelop/xjb_coding/tree/latest/skills/blender-threejs/assets/particles/) 的可运行示例开始，再按目标场景修改。它只依赖固定版本 Three.js，包含球体、环形、散开、GLB 静态网格采样、连续重组、拖动旋转、平滑滚轮缩放、景深调节及播放/暂停。无需 Blender 即可运行内置形态。

接入已有项目时沿用其依赖、锁文件与开发服务，按项目实际版本核对 API。示例自带的锁文件只用于复现实例，随包参考的上游版本不要求项目同步升级。宿主浏览器可验证交互，渲染仍使用页面实际加载的 Three.js。

独立试用时将完整示例复制到目标项目的合适目录，在副本内按授权安装锁定依赖并启动本地服务：

```bash
npm ci --ignore-scripts
python3 -m http.server 8080 --bind 127.0.0.1
```

依赖缓存放目标项目 `tmp/`；验证后关闭服务。示例可独立使用，也可以把对应粒子代码接入已有页面，不要求替换项目框架。

- 重组保留同一批粒子，用当前位置作为下一次过渡起点，避免连续点击时跳变；缓动覆盖起止速度。
- 示例景深是按粒子相机空间深度改变点精灵的模糊半径和透明度，不是整个场景的光学后处理。若需要模型、遮挡和背景共同参与景深，应按任务改用合适的后处理，并实际检查性能。
- 保留暂停和 reduced-motion 行为；缩放使用平滑相机移动，不通过突然切换粒子数量模拟镜头。
- GLB 采样仅支持内嵌资源的普通静态 mesh，按世界空间表面积采样并归一化显示尺度；不保留贴图、骨架、实例或形变动画。这不改变源文件。复杂资产先在 Blender 中整理后再导出。
- 验收至少覆盖景深调节、滚轮/滑杆缩放、拖动旋转、连续重组、暂停恢复、无效 GLB 后重试、重复导入与资源释放。
