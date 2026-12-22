# Blender 操作与资产交付

## 按 Blender 版本查原文

在实际执行端运行 `blender --version`，记录完整版本和构建提交。若任务由 MCP 执行，用连接状态工具取得它连到的 Blender 版本。两者可能在不同机器或指向不同版本。

| 要查什么 | 怎么定位同版原文 |
| --- | --- |
| CLI 参数、后台渲染、命令顺序 | 运行 `blender --help`。在[官方手册](https://docs.blender.org/manual/en/latest/)选择该主次版本，然后进入 **Advanced → Command Line**。进入 **Command Line Arguments** 可查各选项和参数顺序。 |
| glTF / GLB 导出选项 | 在同版手册索引搜索 **glTF 2.0**，进入 **Export**，按任务查 Include、Data、Animation 等选项。界面和选项以本机启用的导出器为准。[5.3 版完整条目](https://docs.blender.org/manual/en/5.3/addons/scene_gltf2.html) |
| 场景、集合、导出 API | 在[完整 Python API 索引](https://docs.blender.org/api/current/)选择相同主次版本，并核对页首版本。按符号查 `bpy.types.Collection`、`bpy.ops.export_scene.gltf` 等条目，读完所用参数、默认值与限制。对具体补丁版有疑问时，在[官方源码](https://github.com/blender/blender)选择与构建对应的标签或提交。 |

版本入口通常为 `https://docs.blender.org/manual/en/<主.次>/` 和 `https://docs.blender.org/api/<主.次>/`。在线手册无法访问时，CLI 用本机帮助，导出选项用该版本已安装的 glTF 导出器核对。记录版本、页面或符号以及已读小节，输出截断后从同一条目续读。

## 选择操作入口

先确定这一步需要磁盘上的 `.blend`、当前实例尚未保存的场景，还是已经导出的 GLB，再按实际环境选择。

| 实际环境 | 怎样完成这一步 |
| --- | --- |
| 本机有 CLI，供 MCP 连接的实例尚未启动或端点不可达 | 用 `blender --version` 验证可执行文件，必要时使用安装目录中的完整路径。`-b` 会自行启动后台进程，可打开已保存的文件和渲染。若本版提供 `-c`，用 `blender -c <命令> --help` 查已注册命令的选项。 |
| 只有 MCP 可用，例如工作机没有 CLI，Blender 运行在另一台机器 | 查看该端点的工具列表和连接状态，实调只读操作确认目标场景。MCP for Blender 可用 `get_addon_status` 查版本和连接，用 `get_scene_info` 核对场景、选择或对象，然后在该实例完成支持的步骤。连接到用户窗口的服务要求该实例和插件端点正在运行。[MCP for Blender 的连接方式](https://www.mcp-for-blender.com/docs/concepts/how-it-works) |
| 两端都可用，支持的操作不同 | 读取当前选择、查看用户视口优先用连接该场景的 MCP。对已保存资产批量渲染优先用 CLI。一端缺少所需命令、工具或选项，就检查另一端能否在同一份数据上完成该步，再继续后面的步骤。 |
| 两端都不可用 | 只有当目标为 Web 展示时，已有 GLB 可交给 `threejs`。确实要编辑或重新导出时，指出具体缺少什么，例如能打开源文件的 Blender 可执行程序，或能读取未保存场景的 MCP 连接。 |

例如，从目标项目目录给已保存的场景渲染第 1 帧，可用 `blender -b "scene.blend" -o "$PWD/tmp/frame_####" -F PNG -f 1`。选择未占用的输出名，把帧号放在输出选项之后，再读取生成的 PNG 核对尺寸和内容。[官方后台渲染示例](https://docs.blender.org/manual/en/latest/advanced/command_line/render.html)

**切换时保留工作进度。** 两端沿用同一任务的授权、目标和输出要求。如果 CLI 需要 MCP 所在实例尚未保存的编辑，先在原实例另存工作副本，核对 CLI 可读取该文件及其外部贴图和库。若原实例已断线且取不到最新编辑，先继续不依赖那些编辑的步骤。从 CLI 转到 MCP，核对服务端能读取本次产物。要打开新场景时，先保留原场景的编辑，再打开指定副本。活动选择、当前视口等依赖原窗口的操作留给能访问该状态的入口。

**写入后失联或超时。** 先查目标对象或输出文件。导出文件能重新载入且符合要求，就直接继续。结果残缺时保留已有文件，用新路径重做该步。创建或修改场景对象后，核对对象及其实际状态再决定是否重试。两端依次交接同一场景。

**主程序可用但 MCP 不通。** 核对扩展所在的 Blender 主次版本和实际运行实例。使用 MCP for Blender 时按[该扩展安装说明](https://www.mcp-for-blender.com/docs/installation)检查安装位置、启用状态和连接。升级主程序不能证明扩展已迁移。无需修改其他宿主的连接。

Blender 及其扩展由用户安装。需要向外分发模型、贴图、脚本时，分别核对资产授权以及使用 Blender Python API 的脚本条款。[Blender 许可证](https://www.blender.org/about/license/) · [官方 FAQ](https://www.blender.org/support/faq/)

## 按需查第三方原文

两个 Blender 仓库同名，按作者和路径区分。[CAD 重绘](cad.md)的两个入口共用 `vendor/autocad-dwg-redraw-skill`。只读本步所需的完整条目及所引参考，按固定提交和行号续读。复用宿主已有工具，不安装第二套 Skill、MCP 或调度器，不照搬外部权限、执行顺序和命名要求。

- 维护仓用 `git ls-tree <发布标签或提交> -- vendor/<名称>` 查对应版本的指针，开发中的暂存指针用 `git ls-files --stage -- vendor/<名称>`。需要检出时仅对所需来源运行 `git submodule update --init --checkout --depth 1 -- vendor/<名称>`。核对 `git -C vendor/<名称> rev-parse HEAD` 后再用 `git -C vendor/<名称> show HEAD:<路径>`。
- 只装了插件时，`plugin_ref` 取宿主安装的 xjb_coding 提交或发布标签。按发布版安装也可从同包 `xjb-coding/SKILL.md` 的 `version` 得到 `v<版本>`。用 `gh api "repos/0xdevelop/xjb_coding/contents/vendor/<名称>?ref=$plugin_ref" --jq '[.submodule_git_url,.sha]'` 或相同的 GitHub REST 接口核对仓库与提交，按 `https://github.com/<作者>/<仓库>/blob/<sha>/<路径>` 读原文。无法确认版本时不借用其他版本的脚本。用户不下载或环境不匹配时，用同版官方 API 和已有入口完成相同检查，列出剩余缺口。

## 技术校验

[EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) 对应 `vendor/blender-el4cteo`。从 `skills/blender-core/SKILL.md` 核对支持版本，在其任务表里定位 `skills/<专项名>/SKILL.md`。以下按实际需求组合。

| 任务 | 优先查阅 | 验证重点 |
| --- | --- | --- |
| 场景、机械建模、拓扑 | `blender-scene-setup`、`blender-hardsurface-modeling`、`blender-retopology-uv` | 尺寸、变换、法线、UV 与网格质量 |
| 材质与烘焙 | `blender-pbr-materials`、`blender-texture-baking` | 纹理路径、色彩空间、贴图通道 |
| 骨骼与动画 | `blender-character-rigging`、`blender-animation` | 权重、关节形变、动作边界及循环 |
| 镜头、灯光、渲染 | `blender-camera-framing`、`blender-lighting-lookdev`、`blender-rendering` | 取景安全区、焦距、裁切、曝光与连续回放 |
| 交付 | `blender-asset-qa`、`blender-export-pipelines` | 物体范围、三角面预算、贴图、导出前后对照 |

需要执行且已取得可信的同版工具时，令 `runner` 为该仓 `skills/blender-core/scripts/run_in_blender.py` 的绝对路径。核对宿主 Python、Blender 的路径和版本后，从目标项目执行。下例的文件名、对象名和帧区间要换成实际输入。

```bash
python3 "$runner" --which
python3 "$runner" --list
python3 "$runner" --tool camera_frame -- --help
python3 "$runner" --blend shot.blend --tool camera_frame --require-pass -- --objects Body --frames 1-25 --vertices
python3 "$runner" --blend shot.blend --tool check_export --require-pass -- --file scene.glb --source-objects Body --require uv animation --frames 1-25
```

`--vertices` 仅用于网格。核对 `samples`、`failed_count`、失败帧和实际取景。`ok` 只表示工具执行成功，检查结果还要看 `pass` 和覆盖范围。只在可丢弃的后台进程运行会重置场景的 `check_export`，禁止对用户当前 MCP 场景执行。先对齐动作、起始帧和帧率，再比较变形。具体参数见 `skills/blender-export-pipelines/references/verify-delivery.md`。

## 视觉参考

[arjun988/blender-skills](https://github.com/arjun988/blender-skills) 对应 `vendor/blender-arjun988`。使用 `.claude/skills/` 这一份，不重复加载另一宿主的同名副本。匹配参考图查 `references/reference-image-match.md` 和 `references/visual-match-checklist.md`。镜头查 `camera-cinematography/SKILL.md`，灯光与材质表现查 `lighting/SKILL.md` 和 `lookdev/SKILL.md`。指定风格再从 `blender-director/references/skill-routing.md` 定位具体条目。沿用本次交付范围，按同视角对照轮廓、材质和光照，不能以局部观感或首中尾三帧代替完整验收。

## 导出检查

- 先核对导出入口能否指定目标集合或选区、GLB 格式和输出路径。MCP 若提供专用工具，可直接使用。标准 Blender 5.3 的 `-c help` 没有独立 GLB 子命令。任务允许 Python 时，CLI 的 `--python-exit-code 1 --python-expr` 或 MCP 暴露的 `execute_blender_code` 都能调用已启用的官方 `bpy.ops.export_scene.gltf`。需要免写脚本时，可在 File → Export → glTF 2.0 中选 glTF Binary (.glb)，按需勾选 Active Collection、Include Nested Collections 或 Selected Objects。
- 用独立场景重新导入生成的 GLB，对照导出范围核对对象、材质、贴图和动画片段，需要下游接入时再到指定应用核验。
- 单位、原点和朝向依据资产约定。glTF 采用米和 Y-up；Blender 导出器处理轴转换，核实接收端设置再决定是否需要额外处理。
- 确认集合包含所需 mesh、骨架、父节点及动画关联对象。相机与灯光默认不导出；若任务明确需要，单独核对导出参数和接收端光照单位。
- 默认保留骨架与动画，不用 `export_apply` 作为通用修复。检查预期片段名、时长、循环边界和绑定；静态资产允许没有动画。
- glTF 不等同于完整 Blender 着色器图。先使用可表达的 PBR 材质；需要程序材质时烘焙并验证 UV 和贴图，避免把 Blender 视口结果当作浏览器效果保证。
- 先导出不压缩的 GLB 验证资产。需要 Draco、Meshopt 或 KTX2 时，核对接收端支持情况并重新验证。
