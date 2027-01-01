---
name: drawio
description: 生成、修改和验收可编辑的 draw.io 图表及 PNG/SVG/PDF 导出。用户指定 draw.io、drawio、.drawio 或要求用 draw.io 导出时使用；交互式独立 HTML 图表使用 archify。
---

# draw.io 图表

支持架构图、流程图、时序图、ER 图、类图、网络图及现有 `.drawio` 的继续编辑。无需另装插件市场、插件或 MCP。

官方资料不随包，由脚本按固定版本取到本机缓存，取过的直接用。下面的 `$SKILL_DIR` 换成本文件所在目录，Windows 用 Git Bash 运行。

1. **动手前**运行下面的命令，读完打印出来的官方编写规则。凭记忆写不算完成这一步。

   ```bash
   sh "$SKILL_DIR/scripts/docs.sh" xml
   ```

   按任务把 `xml` 换成其他参数再读：

   | 参数 | 什么时候读 |
   | --- | --- |
   | `full` | 复杂图表、图标库、容器或特殊样式 |
   | `mermaid` | 用 Mermaid 编写 |
   | `skill` | 转换 Mermaid、自动布局、导出图片或 PDF、生成分享链接 |

   开头几行是文件路径。输出被截断时，按路径续读到结尾。

2. 读同目录的 [extend/local.md](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/drawio/extend/local.md)，按它和官方规则编写。两者不一致时以 `extend/local.md` 为准。

3. **交付前**对每个生成或改过的 `.drawio` 运行检查：

   ```bash
   sh "$SKILL_DIR/scripts/check.sh" 文件.drawio
   ```

   - 显示“通过”：官方 Schema、编号、父级和连线都没有问题。
   - 显示“不通过”：按提示改好，再检查一次。
   - 显示“没有全部检查”：图可以交付，同时告诉用户缺了哪一项。

第 1 步取不到资料时，告诉用户“没有读到官方资料，这张图没有按官方规则编写”。用户仍要图就继续，不能说已按官方规则验证。

检查通过只说明文件结构正确，不代表排版和导出没问题。这两项要在 draw.io 里实际打开或导出后再确认。
