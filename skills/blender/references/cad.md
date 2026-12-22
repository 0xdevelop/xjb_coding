# 按尺寸建模、工程制图与重绘

先看要交付的文件和接收方怎样验收。优先沿用项目可编辑的设计源、单位、基准、图层和制图标准。新做参数化零件、打印模型或从模型出图时，已有 Blender 能满足要求就直接用。已有工程图要改孔距，回到设计源改一次，重新生成受影响的图纸和模型。仅改变网页展示比例、材质或镜头时保留工程尺寸。

## 从尺寸到模型和图纸

- 先核实单位、轴向、尺寸基准、孔位、配合和允许误差。新建模型可用自定义属性配合驱动器、修改器或几何节点。需要相切、同心、直径等草图约束时可用 [CAD Sketcher](https://extensions.blender.org/add-ons/cad-sketcher/)，量距可用 [MeasureIt](https://extensions.blender.org/add-ons/measureit/)。核对求解结果和世界坐标下的实际尺寸，留意对象缩放。
- 保留可编辑源文件。保存改动后重开，检查哪些尺寸应保持、哪些应联动。例如以左边为横向零点，板宽从 100 改成 120 mm，孔心距相邻边 10 mm，右孔横坐标应从 90 变为 110 mm，孔径和板厚保持原值。
- [Ichno](https://extensions.blender.org/add-ons/ichno/) 可从模型生成 PDF、SVG。按所用版本核对投影法、视图、比例、图框、尺寸和孔表。检查实际页上的重叠、漏标、剖视和公差。要求原生标注或可编辑 CAD 工程图时，用项目制图工具或 [FreeCAD TechDraw](https://www.freecad.org/news/tutorial-getting-started-with-techdraw/) 补齐并按指定格式验收。建筑项目要求 IFC 构件及属性时再查 [Bonsai](https://docs.bonsaibim.org/)。

## 按接收端回读

只导出目标对象。先检查计算完修改器的几何，排除切刀和辅助体。导出器只读基础网格时，在工作副本上应用修改器或取求值结果。用新路径输出，在独立场景或接收端重开，核实单位、范围、孔槽数量、位置和通断。

| 交付 | 还要检查什么 |
| --- | --- |
| STL | 与接收方约定单位，检查闭合、法线和曲面离散误差。网格圆孔检查最小内径，避免只量外接直径。[Blender 5.3 导出选项](https://docs.blender.org/manual/en/5.3/files/import_export/stl.html) |
| GLB | 按米交接，核对坐标轴、层级和显示比例。网页只要展示已验证模型时直接交给 Three.js。 |
| STEP | 先区分接收方要求的网格与精确实体。[StepForge](https://extensions.blender.org/add-ons/step-forge/) 的三角化输出保留网格，曲面拟合另查面类型、半径与公差。用目标 CAD 内核检查实体有效性、方向、体积和孔内外。要求解析曲面或拟合未通过时，沿用原 CAD 实体，或由 [支持 STEP 的工具](https://www.freecad.org/features.php) 按同一组已确认参数构造并回读。 |

例如，StepForge 4.2.7 直接导出带布尔修改器的四孔板时可能丢孔，拟合网格时也可能把孔壁识别成球面。即使实体检查显示有效，仍要确认孔壁为圆柱面、孔中心处为空、板材内部为实。保留通过验证的源版本，避免多次拟合累积误差。

## 从已有图纸重绘

只在重绘时查 [pengxiaoan/autocad-dwg-redraw-skill](https://github.com/pengxiaoan/autocad-dwg-redraw-skill)。按[固定提交取原文](blender.md#按需查第三方原文)，子模块名为 `autocad-dwg-redraw-skill`。以下路径相对该仓库。两份参考按输入选用，宿主已有同等能力时直接复用。只需二维图纸时无需转成三维。

| 可靠输入 | 取用范围 |
| --- | --- |
| 源 DWG 或已检查的中间 DWG | 读 `skills/autocad-dwg-redraw/SKILL.md`。从原生实体开始，核对单位、坐标、模型空间和各布局。保留用户要求的图层、块、文字、尺寸、引线、外部参照与样式。中间图只能证明从该中间版本复制的范围。 |
| 照片、扫描图、截图或带尺寸草图 | 读 `skills/autocad-image-redraw/SKILL.md`。先用明确尺寸约束几何，像素辅助识别结构。仅当目标需要时才由已核实的规格生成 DWG。已有可信源 DWG 的部分直接沿用实体，避免重复描线。 |
| PDF | 逐页区分路径、文字和扫描区域。矢量部分先查 `skills/autocad-image-redraw/scripts/pdf_vector_to_dxf.py`，仅对缺失的栅格部分描线。另核对文字和被分段的曲线。该脚本只取 DXF，跳过 `--dwg-output`，避免删除已有目标并另存错误的活动文档。 |

**定尺与去重。** 每个视图独立定尺，尽量留另一处已知尺寸复测。PDF 脚本的 `--scale` 表示每点对应的输出单位数，默认值 1 会把点数直接写成毫米。标准 PDF 点换算到纸面毫米用 25.4 ÷ 72，再按该视图的出图比例还原。无可靠尺度时只作无单位参考，不能沿用错误的毫米标记。区分实测、换算、推断和未读清的值。关键尺寸冲突时列出冲突并继续不受影响的部分。在副本中按视图、图层、线型和几何核对正反向重复线，保留不同语义的共线对象。

**照片转 DXF。** 从 `skills/autocad-image-redraw/references/photo-workflow.md` 查本版命令和依赖。下文的 `scripts/` 相对图像重绘 Skill。用 `scripts/preflight_image_redraw.py` 预检，平整纸张可用 `scripts/rectify_photo.py` 按四角和已知宽高比校正。装配图用 `scripts/trace_sheet.py` 分层描绘，只在已标定的视图区量距。独立板件的闭合直边轮廓、圆孔及水平或竖直长圆槽可用 `scripts/trace_plate.py` 提取。复核文字框，防止清除相交线条。已有语义规格先用 `scripts/validate_image_redraw_spec.py` 校验，试运行后再按需写入。只需要 DXF 就跳过 DWG 输出。

**验收 DXF。** 用 [ezdxf](https://ezdxf.readthedocs.io/en/stable/) 回读单位、图层、圆和闭合轮廓，用 `scripts/render_dxf_preview.py` 预览模型空间并与原图对照，图纸布局单独检查。要求可编辑标注时检查原生尺寸实体。结构审计通过、预览相似或一个测点合格，都不能消除描线报告中未核实的项目。

**DWG 写入与验收。** 上游 COM 脚本需要 Windows 桌面 [AutoCAD ActiveX](https://help.autodesk.com/cloudhelp/2025/ENU/AutoCAD-ActiveX-Reference/files/GUID-EFC848F1-26BE-4EFA-BC0E-11F874D73842.htm)、Python 和 pywin32。只在已授权且能确认实例、打开的文档对象与目标完整路径一致时操作，另存新文件。保留已打开的文档和未保存编辑。

- `skills/autocad-dwg-redraw/scripts/dwg_prompt_builder.py` 和 `skills/autocad-dwg-redraw/scripts/dwg_redraw.py` 会转用活动图纸。只参考其提取和核对方法，执行用能核对文档完整路径的入口。跳过示例和生成提示中的 `--restart-autocad`，该选项会强制终止所有同名进程。
- 从图像规格生成时可给 `scripts/draw_image_spec.py` 传 `--dry-run --spec <规格文件>` 检查对象范围。对已有 DXF，使用能核对输入文件且拒绝覆盖的转换入口。

重开实际 DWG，逐布局核对关键坐标、标注值、块、文字与图面。实体计数相同仍可能错图。仅验证规格、预览或 DXF 时明确实际交付范围，保留 DWG 待验项。缺工具时提示对应制图软件的官方来源，用户选择不安装就复用其他已授权工具，沿用原验收标准。
