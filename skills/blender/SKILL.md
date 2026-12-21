---
name: blender
description: Use for Blender 3D modeling, UVs, materials, geometry nodes, rigging, animation, camera work, rendering, asset checks and export via CLI or an existing Blender MCP. For Web rendering of existing assets use threejs directly.
---

# Blender 制作与验收

本页仓库链接供人工浏览。执行时优先从已加载插件读取 `blob/latest/` 后的同路径文件。单独安装时，`skills/blender/` 对应当前 Skill 目录。

按交付物选步骤。制作或检查场景、渲染图像与动画、交付模型都能在这里独立完成。**先保证数据、行为和交付规格正确，再做视觉优化。** 以执行端同版的 [Blender 手册](https://docs.blender.org/manual/en/latest/)、[Python API](https://docs.blender.org/api/current/)、实际工具参数和目标格式规范为准。第三方建议若与这些依据或项目要求冲突，保留已验证的做法并指出差异。

## 选择入口

- 已保存文件、批处理、独立渲染或回读优先用 CLI。查 `blender --version` 和 `blender --help`，支持 `-c` 时再用 `blender -b -c help` 查本机命令。
- 当前选择、视口、未保存修改用已授权的 Blender MCP。先查版本、工具和只读场景，确认是目标实例。操作窗口时沿用 [computer-use](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/computer-use/SKILL.md)。未保存编辑只能从现场或包含它们的副本验证。
- 切换入口先确认同一份输入，写入中断先回读。工具缺失时提示[官方下载](https://www.blender.org/download/)。用户不下载就用现有可用入口，列明无法验证的部分。[同版原文、入口切换与导出检查](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/references/blender.md)

## 先制作和校验

1. 明确交付范围、对象、单位、坐标轴、用途和允许误差。动画另核对帧率、区间、镜头安全区与循环要求。保留可编辑源文件，只改本任务的对象和集合。
2. 按需读 [EL4CTEO 的技术参考](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/references/blender.md#技术校验)。静态资产检查实际尺寸、拓扑、法线、UV、材质和贴图。骨骼或形变资产再核对权重、动作、关节弯曲和变形，保留必要的层级和修改器。
3. 要求全程不出框时，逐帧检查投影与裁切。抽帧只证明所测帧。连续播放实渲视频或动图，检查运动、遮挡、穿插、闪烁、转场和循环接缝。几何检测和静态截图都不能代替回放。
4. 需要导出时，用同版导出器限定对象并写入新路径。在独立后台场景重新导入，与源资产核对范围、比例、材质、动画和任务要求的变形。按目标应用的实际导入结果验收。仅交付渲染时直接核对输出规格和画面。

## 再优化视觉

需要参考图匹配、镜头语言、风格或灯光时，按[视觉参考](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/references/blender.md#视觉参考)查 arjun988。用户指定的轮廓、比例和构图从第一步起就是验收条件。先对齐这些条件，再在副本里调整风格。改镜头重查全段取景，改几何或材质重查相关资产和导出，改动画重查时序和实际回放。

## 按交付目标衔接

仅当目标是 Three.js 页面时，把验证过的文件路径、单位和朝向、材质与纹理、片段名和时长、所需解码器及未验项交给 [threejs](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/SKILL.md)。已有可用资产直接从接收端开始。其他目标沿用各自的工具和验收方式，不引入 Web 依赖。
