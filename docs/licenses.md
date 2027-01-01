# 许可证与依赖边界

本插件的自有代码采用 BSD-3-Clause。核对第三方许可时，先看发布给宿主的文件，再区分随包原文、Git 子模块指针、用户另外安装的程序，以及最终交付的 HTML、字体或图像。主仓以后若对有权重授的自有部分改用 MIT，第三方原有授权、署名和通知仍须保留。[本仓许可证](../LICENSE)

新增随包依赖优先 MIT，其次 BSD、Apache-2.0。GPL、AGPL 工具保持独立安装和调用。引入库、复制示例或附带运行时，先核对文件级许可和交付范围。

核对旧包时应查看对应发布标签。v0.0.43 曾随包提供调用 `bpy` 的导出脚本，该版本需按当时的文件单独评估。[v0.0.43 原文件](https://github.com/0xdevelop/xjb_coding/blob/v0.0.43/skills/blender-threejs/scripts/export_glb.py)

## 随包的上游原文

来源提交、原始路径和校验值见对应的 `SOURCE.json` 或 `SOURCE.tsv`。下列许可证适用于所选文件，宿主产品、其他插件和第三方素材须另看各自条款。

| 随包内容 | 许可证和随附声明 |
| --- | --- |
| Comfy Skills 选定的命令原文 | [MIT](../skills/comfyui-workflow/references/upstream/comfy-skills/LICENSE) |
| Codex 的选定说明 | [Apache-2.0](../skills/agent-cli/references/upstream/agents/codex/LICENSE)，随附 [NOTICE](../skills/agent-cli/references/upstream/agents/codex/NOTICE) |
| Claude 官方插件库的 plugin-dev 示例与文档 | [仓库许可证](../skills/agent-cli/references/upstream/agents/claude-plugins/LICENSE)和 [plugin-dev 许可证](../skills/agent-cli/references/upstream/agents/claude-plugins/plugins/plugin-dev/LICENSE)均为 Apache-2.0 |
| Grok Build CLI 的选定手册 | [Apache-2.0](../skills/agent-cli/references/upstream/agents/grok-build/LICENSE) |
| Hermes Agent、Orca 的选定手册 | [Hermes MIT](../skills/agent-cli/references/upstream/agents/hermes-agent/LICENSE) · [Orca MIT](../skills/agent-cli/references/upstream/hosts/orca/LICENSE) |

维护者更新来源时对照本次提交的目录级许可证、文件头、版权及 NOTICE。MIT、BSD 要求在相应副本中保留声明。Apache-2.0 还要求随分发附许可证、标明对上游文件的修改，并保留适用的 NOTICE 内容。上游换证或新增文件含单独授权时，重新确定可收录范围。[Apache-2.0 第 4 条](https://www.apache.org/licenses/LICENSE-2.0#redistribution)

## 外部调用与 GPL、AGPL

| 来源 | 插件实际使用的内容或接口 |
| --- | --- |
| [ComfyUI](https://github.com/Comfy-Org/ComfyUI/blob/master/LICENSE)、[comfy-cli](https://github.com/Comfy-Org/comfy-cli/blob/main/LICENSE)（GPLv3） | 用户另行安装。插件提供操作说明，自有辅助脚本通过标准库 HTTP 查询本机服务。 |
| [comfy-mcp](https://github.com/Comfy-Org/comfy-mcp/blob/main/LICENSE)（AGPL-3.0-or-later 或商业许可） | 宿主连接用户安装的独立 stdio MCP 服务。该服务的源码、环境和二进制均由外部安装提供。 |
| [Comfy 官方文档](https://github.com/Comfy-Org/docs/blob/main/LICENSE)（GPLv3） | 随包指引链接到官网。上表的 MIT Comfy Skills 是另一个仓库。 |
| [draw.io Desktop](https://github.com/jgraph/drawio-desktop/blob/dev/LICENSE)（GPLv3） | 可编辑图表是 XML，需要导出时调用用户已有的 Desktop CLI。 |
| [Blender](https://www.blender.org/about/license/)（GPL） | 插件给出同版 CLI、MCP 和官方 glTF 导出器的[操作指引](../skills/blender/references/blender.md)。Blender 和扩展由用户安装。`bpy` 是 Blender 的 Python API，今后若公开分发调用它的脚本，Blender 官方要求按 GPL 提供。[Blender 官方 FAQ](https://www.blender.org/support/faq/) |

按上表的发布方式，插件交付本仓说明、客户端代码和随包参考。调用用户独立安装的程序本身，不要求本仓自有代码改用 GPL 或 AGPL。今后若内嵌、链接、改编或代打包程序及运行时镜像，要按实际形成的作品及交付方式重新核对。分发 GPL 覆盖的代码须保留许可和版权声明，分发目标码通常还须向接收者提供取得对应源码的途径。独立进程的实际通信与耦合方式也影响判断。[GPLv3 第 4–6 条](https://opensource.org/license/gpl-3.0) · [GNU 关于独立程序与组合的说明](https://www.gnu.org/licenses/gpl-faq.html#MereAggregation)

修改 AGPL 程序并让用户通过网络与该修改版交互时，第 13 条要求向这些用户显著提供免费取得相应版本完整对应源码的途径。comfy-mcp 也提供商业许可，适用范围取决于另行取得的授权。使用第三方网络服务的客户端应按自身实际包含的代码判断。[AGPLv3 第 13 条](https://opensource.org/license/agpl-3.0) · [comfy-mcp 的双重许可](https://github.com/Comfy-Org/comfy-mcp/blob/main/LICENSE)

## 子模块、在线资料与生成物

Blender 专项按固定提交引用 [EL4CTEO/blender-skills（MIT）](https://github.com/EL4CTEO/blender-skills/blob/main/LICENSE) 的技术说明和校验工具、[arjun988/blender-skills（MIT）](https://github.com/arjun988/blender-skills/blob/main/LICENSE) 的视觉参考。两项在主仓只留子模块指针和本仓操作指引。插件不打包这些仓库中的脚本、示例资产或其他宿主配置。引用第三方内容时以对应提交的 LICENSE 和文件声明为准。

[CAD 制图与重绘](../skills/blender/references/cad.md)按需引用 [pengxiaoan/autocad-dwg-redraw-skill](https://github.com/pengxiaoan/autocad-dwg-redraw-skill)。登记时未在该提交找到明确的再分发许可。仅记录 gitlink 和本仓使用说明，不随包分发上游技能、脚本或样图。Blender 扩展、CAD 软件、字体和图纸分别核对实际版本及授权，交付前另查模板、图框和素材的使用范围。

`agent-rule-audit` 的审计方法和可选个人指令为本仓自写内容，采用 BSD-3-Clause。关于指令加载和账户设置的说明链接到 [Codex 官方指南](https://developers.openai.com/codex/guides/agents-md)和 [ChatGPT 官方帮助](https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions)。

- **Claude Cage** 仅引用[宿主文档](https://claude-cage.com/docs/plugins/)和[上游项目](https://github.com/Lee-xeo/Claude-Cage)（[主仓 MIT](https://github.com/Lee-xeo/Claude-Cage/blob/v0.2.8/LICENSE)）。随包提供本仓使用说明，不分发 Cage 程序或市场插件。
- **Archify** 的插件入口按本版 `vendor/archify` 提交取得官方工具。v3.5.0 的主体为 Apache-2.0，历史 MIT 授权和第三方权利由上游分别列出。重新分发完整运行包或独立 HTML/SVG 时要检查实际嵌入的模板、字体和标识。例如 JetBrains Mono 为 OFL-1.1，Vue 标识标注为 CC-BY-NC-SA-4.0，其他品牌还可能有商标限制。[该版 NOTICE](https://github.com/tt-a1i/archify/blob/v3.5.0/NOTICE) · [该版第三方声明](https://github.com/tt-a1i/archify/blob/v3.5.0/archify/THIRD_PARTY_NOTICES.md)
- **按需读取的官方资料**不随包分发。`docs.sh` 在用户本机从官方仓库取原文，存放在用户缓存目录，使用和再分发按所取版本的许可证执行。来源有 [Three.js（MIT）](https://github.com/mrdoob/three.js/blob/dev/LICENSE)、[Blender 手册（CC-BY-SA 4.0）](https://docs.blender.org/manual/en/latest/copyright.html)、[drawio-mcp](https://github.com/jgraph/drawio-mcp)、上面的 Blender 参考仓和 Archify。drawio-mcp 自 [49a92fb](https://github.com/jgraph/drawio-mcp/commit/49a92fbb879509072b206e686fdd7102d0a2563e) 起由 Apache-2.0 改为 AGPLv3。
- **Bruno、JetBrains、Grok CLI 委派、ego lite** 的操作入口以本仓自写说明和官方链接为主。Bruno 应用主仓的 [MIT](https://github.com/usebruno/bruno/blob/main/license.md) 不代表另一仓的 [Bruno 官方 Skills](https://github.com/bruno-collections/bruno-agent-skills) 已授予相同权利。对于尚未确认可再分发的文档，仅保留链接。
- **computer-use** 的操作约定为本仓自写内容，采用 BSD-3-Clause。宿主提供的界面控制工具和按需使用的设计插件各自沿用原许可，随包不分发这些运行程序。
- **按需取用的工具**包括 [shell_tools（MIT）](https://github.com/0xdevelop/shell_tools/blob/main/LICENSE)、[acpx（MIT）](https://github.com/openclaw/acpx/blob/main/LICENSE) 和 [Playwright MCP（Apache-2.0）](https://github.com/microsoft/playwright-mcp/blob/main/LICENSE)。发布可执行程序、容器、内含子模块的源码包，或第三方模型、贴图、字体时，按该交付物重新核对。[维护流程](maintenance.md)
