# Blender 导出与 Three.js 接入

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
| 两端都不可用 | 已有 GLB 可直接用 Three.js 加载、检查或展示。确实要编辑或重新导出时，指出具体缺少什么，例如能打开源文件的 Blender 可执行程序，或能读取未保存场景的 MCP 连接。 |

例如，从目标项目目录给已保存的场景渲染第 1 帧，可用 `blender -b "scene.blend" -o "$PWD/tmp/frame_####" -F PNG -f 1`。选择未占用的输出名，把帧号放在输出选项之后，再读取生成的 PNG 核对尺寸和内容。[官方后台渲染示例](https://docs.blender.org/manual/en/latest/advanced/command_line/render.html)

**切换时保留工作进度。** 两端沿用同一任务的授权、目标和输出要求。如果 CLI 需要 MCP 所在实例尚未保存的编辑，先在原实例另存工作副本，核对 CLI 可读取该文件及其外部贴图和库。若原实例已断线且取不到最新编辑，先继续不依赖那些编辑的步骤。从 CLI 转到 MCP，核对服务端能读取本次产物。要打开新场景时，先保留原场景的编辑，再打开指定副本。活动选择、当前视口等依赖原窗口的操作留给能访问该状态的入口。

**写入后失联或超时。** 先查目标对象或输出文件。导出文件能重新载入且符合要求，就直接继续。结果残缺时保留已有文件，用新路径重做该步。创建或修改场景对象后，核对对象及其实际状态再决定是否重试。两端依次交接同一场景。

Blender 及其扩展由用户安装。需要向外分发模型、贴图、脚本时，分别核对资产授权以及使用 Blender Python API 的脚本条款。[Blender 许可证](https://www.blender.org/about/license/) · [官方 FAQ](https://www.blender.org/support/faq/)

## 导出检查

- 先核对导出入口能否指定目标集合或选区、GLB 格式和输出路径。MCP 若提供专用工具，可直接使用。标准 Blender 5.3 的 `-c help` 没有独立 GLB 子命令。任务允许 Python 时，CLI 的 `--python-exit-code 1 --python-expr` 或 MCP 暴露的 `execute_blender_code` 都能调用已启用的官方 `bpy.ops.export_scene.gltf`。需要免写脚本时，可在 File → Export → glTF 2.0 中选 glTF Binary (.glb)，按需勾选 Active Collection、Include Nested Collections 或 Selected Objects。
- 用独立场景重新导入生成的 GLB，对照导出范围核对对象、材质、贴图和动画片段，再在目标 Three.js 项目加载。
- 单位、原点和朝向依据资产约定。glTF 采用米和 Y-up；Blender 导出器处理轴转换，不在 Three.js 中再惯性旋转一次或乘固定比例。
- 确认集合包含所需 mesh、骨架、父节点及动画关联对象。相机与灯光默认不导出；若任务明确需要，单独核对导出参数和接收端光照单位。
- 默认保留骨架与动画，不用 `export_apply` 作为通用修复。检查预期片段名、时长、循环边界和绑定；静态资产允许没有动画。
- glTF 不等同于完整 Blender 着色器图。先使用可表达的 PBR 材质；需要程序材质时烘焙并验证 UV 和贴图，避免把 Blender 视口结果当作浏览器效果保证。
- 先导出不压缩的 GLB 验证资产。加入 Draco、Meshopt 或 KTX2 后，按实际扩展配置解码器并验证对应 JS/WASM 资源请求。

## 接入检查

- `GLTFLoader` 已处理 glTF 材质与纹理。不要遍历后把所有贴图设为 sRGB：base color / emissive 是颜色数据，normal / roughness / metalness 等数据贴图使用 `NoColorSpace`。单独替换 glTF 贴图时核对 `flipY`、UV channel 和色彩空间。参考 [官方色彩管理](https://threejs.org/manual/en/color-management.html)。
- 先用实际包围盒、相机 near/far、灯光和曝光诊断空白或过暗画面；不要无依据缩小模型或灯光强度。
- 一个渲染循环驱动 controls 与动画。使用 Timer 时先 `update()` 再 `getDelta()`；旧项目继续使用其支持的计时 API，避免无关升级。
- 动画不存在时禁用播放按钮；加载失败时结束 loading 并允许重试；重试或切换模型时释放上一份资源。不要用渲染画布出现来替代模型加载成功。
- 释放操作要尊重共享资源所有权。卸载模型时停止 mixer、清除缓存并释放不再被使用的 geometry、material、texture；ImageBitmap 还需在不再共享时 `close()`。同时移除事件监听、停止循环和释放 controls/renderer。参考 [官方资源清理](https://threejs.org/manual/en/cleanup.html)。
