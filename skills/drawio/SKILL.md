---
name: drawio
description: 生成、修改和验收可编辑的 draw.io 图表及 PNG/SVG/PDF 导出。用户指定 draw.io、drawio、.drawio 或要求用 draw.io 导出时使用；交互式独立 HTML 图表使用 archify。
---

# draw.io 图表

支持架构图、流程图、时序图、ER 图、类图、网络图及现有 `.drawio` 的继续编辑。无需另装插件市场、插件或 MCP。

下面的 `$SKILL_DIR` 换成本文件所在目录，Windows 用 Git Bash 运行。

1. **动手前**取官方编写规则，读完打印出来的原文。凭记忆写不算完成这一步。

   ```bash
   sh "$SKILL_DIR/scripts/docs.sh" drawio xml-essentials
   ```

   按任务把最后一个词换成其他资料再读：

   | 资料 | 什么时候读 |
   | --- | --- |
   | `xml-reference`、`style-reference` | 复杂图表、图标库、容器或特殊样式 |
   | `mermaid-reference` | 用 Mermaid 编写 |
   | `SKILL` | 转换 Mermaid、自动布局、导出图片或 PDF、生成分享链接 |

   输出被截断时，按第一行的路径续读到结尾。

2. 读同目录的 [extend/local.md](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/drawio/extend/local.md)，按它和官方规则编写。两者不一致时以 `extend/local.md` 为准。

3. **交付前**检查每个生成或改过的 `.drawio` 的文件结构：

   ```bash
   sh "$SKILL_DIR/scripts/check.sh" 文件.drawio
   ```

   - “结构检查通过”：文件符合官方 Schema，编号不重复，父级和连线两端都存在。
   - “不通过”：按提示改好再检查。取不到官方 Schema 也算不通过。
   - “没有全部检查”：这台机器缺工具，告诉用户缺了哪一项。

4. **自己核对图的内容。** 第 3 步不看内容，画错了也会通过。对照需求或代码，逐个核对节点、连线方向和文字有没有漏、多、错。能在 draw.io 里打开或导出时，再看有没有重叠、遮挡和出框。

交付时分开说明：结构检查的结果，内容对照了什么，排版有没有实际看过。没看过排版就直说，不能用“检查通过”代表图没有问题。

第 1 步取不到资料时，告诉用户“没有读到官方资料，这张图没有按官方规则核对”。用户仍要图就继续。
