---
name: blender
description: Use for Blender 3D modeling, UVs, materials, geometry nodes, rigging, animation, camera work, rendering, asset checks and export via CLI or an existing Blender MCP. Also for parametric parts, technical drawings and CAD redraw (按尺寸建模、工程图、照片或 PDF 转 DXF/DWG、源 DWG 重绘). For Web rendering of existing assets use threejs directly.
---

# Blender 制作、工程制图与验收

本仓链接供预览。执行时从本次加载的 Skill 目录读取 `skills/blender/` 下的相对路径。跨目录引用优先查同版插件，单装时先核实目标是否可用。

按尺寸设计零件、从模型出工程图、重绘图纸或交付 STEP 时，先看 [CAD 输入、工具选择与回读](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/references/cad.md)。纯图纸任务直接使用匹配的制图工具，无需启动 Blender。普通场景制作、动画、渲染和资产检查直接走下文。

**先保证数据、行为和交付规格正确，再做视觉优化。** 以执行端同版的 Blender 手册、Python API、实际工具参数和目标格式规范为准。第三方建议若与这些依据或项目要求冲突，保留已验证的做法并指出差异。

## 动手前按版本查资料

写脚本或命令前，先列出要用的全部操作、成员和手册页，用下面两条命令查完，读打印出来的原文。各版本的参数和默认值不同，不能凭记忆写，运行成功也不代表参数选对了。下面命令里的尖括号换成这份 SKILL.md 所在目录的绝对路径，不是项目目录。Windows 用 Git Bash。

```bash
sh "<这份 SKILL.md 所在的技能目录>/scripts/api.sh" bpy.ops.export_scene.gltf bpy.ops.wm.save_as_mainfile bpy.types.Mesh.from_pydata 5.3
sh "<这份 SKILL.md 所在的技能目录>/scripts/docs.sh" manual scene_gltf2 arguments 5.3
```

- 最后写实际执行端的版本，用 `blender --version` 查，由 MCP 执行时查它连到的 Blender。省略时用本机安装的版本。
- **`api.sh` 查 Python API。** 名字写到操作或成员，只打印这一项。写类或模块，例如 `bpy.types.Collection`，会打印整页。打印的是官网这个版本的页面，可以直接采用，不必再翻源码核对。
- **`docs.sh manual` 查手册。** 关键词可以是页面名，例如 `scene_gltf2`（glTF 导出）、`arguments`（命令行参数），也可以是正文里的词，例如 `Draco`。没有同名页面时只列出相关文件，按路径读原文。输出被截断时，按开头列出的路径续读。
- 命令报告没有的名字不要照写。成员也可能来自父类，例如 `bpy.types.ID`，先打印整页看继承关系。
- 手册缺少个别老版本，取不到时改看 `https://docs.blender.org/manual/en/<主.次>/`。都读不到时，命令行参数用本机 `blender --help` 核对，并告诉用户没有读到哪份资料。

## 选择入口

- **macOS 沙箱里启动 Blender 就崩溃**，退出码 139 或 134，日志里有 `metal_is_supported`。这和脚本无关，换参数也没用。遇到就停下，向用户申请在沙箱外运行，不反复重试。
- 已保存文件、批处理、独立渲染或回读优先用 CLI。查 `blender --version` 和 `blender --help`，支持 `-c` 时再用 `blender -b -c help` 查本机命令。
- 当前选择、视口、未保存修改用已授权的 Blender MCP。先查版本、工具和只读场景，确认是目标实例。操作窗口时沿用 [computer-use](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/computer-use/SKILL.md)。未保存编辑只能从现场或包含它们的副本验证。
- 切换入口先确认同一份输入，写入中断先回读。工具缺失时提示[官方下载](https://www.blender.org/download/)。用户不下载就用现有可用入口，列明无法验证的部分。[入口切换、第三方参考与导出检查](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/references/blender.md)

## 先制作和校验

1. 明确交付范围、对象、单位、坐标轴、用途和允许误差。动画另核对帧率、区间、镜头安全区与循环要求。保留可编辑源文件，只改本任务的对象和集合。
2. 按需读 [EL4CTEO 的技术参考](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/references/blender.md#技术校验)。静态资产检查实际尺寸、拓扑、法线、UV、材质和贴图。骨骼或形变资产再核对权重、动作、关节弯曲和变形，保留必要的层级和修改器。
3. 要求全程不出框时，逐帧检查投影与裁切。抽帧只证明所测帧。连续播放实渲视频或动图，检查运动、遮挡、穿插、闪烁、转场和循环接缝。几何检测和静态截图都不能代替回放。
4. 需要导出时，用同版导出器限定对象并写入新路径。在独立后台场景重新导入，与源资产核对范围、比例、材质、动画和任务要求的变形。按目标应用的实际导入结果验收。仅交付渲染时直接核对输出规格和画面。

## 再优化视觉

需要参考图匹配、镜头语言、风格或灯光时，按[视觉参考](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/references/blender.md#视觉参考)查 arjun988。用户指定的轮廓、比例和构图从第一步起就是验收条件。先对齐这些条件，再在副本里调整风格。改镜头重查全段取景，改几何或材质重查相关资产和导出，改动画重查时序和实际回放。

## 按交付目标衔接

仅当目标是 Three.js 页面时，把验证过的文件路径、单位和朝向、材质与纹理、片段名和时长、所需解码器及未验项交给 [threejs](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/SKILL.md)。已有可用资产直接从接收端开始。其他目标沿用各自的工具和验收方式，不引入 Web 依赖。
