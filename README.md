# xjb_coding

一套供编码智能体按需加载的 Skills，覆盖需求、实现、验收和跨会话续做。可整包安装，也可只用一个 Skill。

给项目接入 GitHub Actions 发布时，`xjb-coding` 按[打包发布指南](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/release.md) 只读识别项目，校验版本和脚本后生成预览。普通服务、CLI、桌面应用按需选择平台和产物。原生 SDK 需写回时启用前置编译，遇到 runner 资源不足可选自动重排。日常发版沿用项目已有入口。

维护本仓的新会话先读 [AGENTS.md](https://github.com/0xdevelop/xjb_coding/blob/latest/AGENTS.md) 或 [CLAUDE.md](https://github.com/0xdevelop/xjb_coding/blob/latest/CLAUDE.md)。两份约定内容相同，说明子模块、按需引用和发版验收方式。

## 支持的 Skills 与领域

| Skill | 领域 | 支持的工作 | 引用来源与许可证 |
| --- | --- | --- | --- |
| [xjb-coding](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/SKILL.md) | 软件开发 | 需求细化、拆任务、质量门禁与断点续做 | 本仓自有，BSD-3-Clause |
| [agent-rule-audit](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-rule-audit/SKILL.md) | 智能体规则 | 跨模型审查指令、迁移规则和验证改动，可选 GPT-6.3 Astra 个人偏好 | 本仓自有，BSD-3-Clause。宿主行为参照 [Codex 指令文档](https://developers.openai.com/codex/guides/agents-md) |
| [agent-cli](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/SKILL.md) | 智能体与宿主 | 查 CLI、插件、MCP 及其运行位置 | Codex、Claude plugin-dev、Grok Build 原文为 Apache-2.0，Hermes、Orca 原文为 MIT。Claude Cage、Mira 仅在线引用。[随包声明](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/licenses.md#随包的上游原文) |
| [grok-delegation](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/grok-delegation/SKILL.md) | Grok Build 委派 | 指定 Grok 接手任务时复用原会话或通过 `acpx grok-build` 委派，主 agent 复核结果 | [acpx（MIT）](https://github.com/openclaw/acpx/blob/main/LICENSE)，[Grok CLI](https://docs.grok.com/build/cli/headless-scripting) 按产品条款 |
| [computer-use](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/computer-use/SKILL.md) | 界面操作 | 需要操作真实窗口时复用已授权入口，核对目标、避免争用并交接 | 本仓自有约定，BSD-3-Clause。控制工具由宿主提供 |
| [bruno-api-tests](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/bruno-api-tests/SKILL.md) | 接口测试 | 指定 Bruno 或已有集合交付任务时，验证导入、请求和业务流程 | [Bruno 应用（MIT）](https://github.com/usebruno/bruno/blob/main/license.md)。官方 Skills 单独提供，插件只链接原文 |
| [sketch-to-prototype](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/sketch-to-prototype/SKILL.md) | Web 原型 | 从草图或截图生成可点击原型 | 本仓自有，BSD-3-Clause |
| [planning-prototype](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/planning-prototype/SKILL.md) | 需求规划 | 明确要求「规划原型」时，按参与端对照界面、调用链、参数和验收项 | 本仓自有，BSD-3-Clause |
| [blender](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/SKILL.md) | 3D 制作与工程图 | 建模、渲染、动画、导出与回读，按需处理[参数化零件和 CAD 重绘](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender/references/cad.md) | [Blender（GPL，外部安装）](https://www.blender.org/about/license/)、[EL4CTEO（MIT）](https://github.com/EL4CTEO/blender-skills)、[arjun988（MIT）](https://github.com/arjun988/blender-skills)、[pengxiaoan 重绘参考（仅指针）](https://github.com/pengxiaoan/autocad-dwg-redraw-skill) |
| [threejs](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/SKILL.md) | Web 3D | 独立制作与验证场景、模型、动画、着色器和粒子交互 | [Three.js 官方原文（MIT）](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/LICENSE)，[全量 API 索引](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/threejs/references/threejs/SOURCE.tsv) |
| [comfyui-workflow](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/comfyui-workflow/SKILL.md) | 本地生成工作流 | 查询本机模型和节点，编辑与保存 ComfyUI 画布 | 随包 [Comfy Skills（MIT）](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/comfyui-workflow/references/upstream/comfy-skills/LICENSE)。外部 ComfyUI、comfy-cli 为 GPLv3，[comfy-mcp 为 AGPL-3.0-or-later 或商业许可](https://github.com/Comfy-Org/comfy-mcp/blob/main/LICENSE) |
| [xjb-extends-jetbrains](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-extends-jetbrains/SKILL.md) | IDE 调试 | 在指定项目核对 Run/Debug 配置与进程 | 本仓指引为 BSD-3-Clause，官方在线文档及 IDE 按 JetBrains 条款 |
| [web-browser-debug](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/web-browser-debug/SKILL.md) | 浏览器验收 | 默认用 ego lite，缺项时复用宿主 Playwright MCP 等已授权入口 | ego lite 按产品条款，[外部 Playwright MCP（Apache-2.0）](https://github.com/microsoft/playwright-mcp/blob/main/LICENSE) |
| [ubuntu-shell-tools](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/ubuntu-shell-tools/SKILL.md) | Ubuntu 运维 | 按任务取得并使用当次 shell_tools 提交 | [shell_tools（MIT）](https://github.com/0xdevelop/shell_tools/blob/main/LICENSE)，使用时获取 |
| [archify](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/SKILL.md) | 交互图表 | 用同版官方工具生成可探索的独立 HTML | 主体为 Apache-2.0。[本版声明与素材许可](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/licenses.md) |
| [drawio](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/drawio/SKILL.md) | 可编辑图表 | 生成原生 `.drawio`，用 Desktop CLI 导出图片或 PDF | 随包 [drawio-mcp 参考（Apache-2.0）](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/drawio/references/.upstream/drawio/LICENSE)，[外部 draw.io Desktop（GPLv3）](https://github.com/jgraph/drawio-desktop/blob/dev/LICENSE) |

## 安装与更新

| 宿主 | 安装入口 |
| --- | --- |
| Codex、Claude Code | 按各自的 marketplace 安装 `xjb-coding`。[Codex](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#codex) · [Claude Code](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#claude-code) · [Claude Cage 环境内的 Claude Code](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#claude-cage) |
| Grok Build（原 Cursor） | 桌面「自定义」从 GitHub 导入本仓。云端使用账号或团队安装的插件，终端按其版本安装。[安装说明](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#grok-build) |
| Orca、Mira、Magpie | 使用各宿主的插件目录或插件源。[Orca](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#orca) · [Mira](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#mira) · [Magpie](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#magpie) |
| Hermes、其他 Skills 宿主 | 可整包安装，或加载单个 Skill 的完整目录。[Hermes 与单项安装](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#hermes-agent) |

## 开始使用

按要交付的结果选上表中的 Skill。用户或项目指定工具时遵守指定条件。只验页面时，默认优先用 ego lite，缺项再用当前宿主已授权的 Playwright MCP 等真实浏览器入口。要交付可重复运行的用例时，沿用项目的语言、依赖和测试命令。查官方用法无需安装运行工具。详见[工具选择与缺项](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/.auto_coding/AGENT_COLLABORATION.md#工具选择与缺项)。

直接描述任务或点名表中的 Skill。要在目标项目部署自驱编码模板，发送 `使用 xjb_coding 初始化当前项目`。随后发送 `读 .auto_coding/start_coding.md` 并附上需求。已有进度时发送 `读 .auto_coding/start_coding.md，从断点续做`。

获准修改可写 fork 时，先 [Sync fork](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/projects.md#改动前同步可写-fork)，再核对本地工作分支。只读检查不触发同步。

只细化需求用 `--refine`，只拆任务用 `--task_plan`，指定执行者用 `--worker <agent-id>`，单轮最多处理 N 项用 `--tick [N]`。[工作流与验收约定](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/.auto_coding/start_coding.md)

已有项目按[升级说明](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#已有项目升级)保留原绑定、定制规则和任务记录。查看需求正文、步骤依赖、交付物和目标轮次，见[工作台查询示例](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/mcp.md#从工作台核对执行情况)。

## 连接 xjb_code（可选）

跨会话、跨设备共享项目状态时，连接执行端可达的 `xjb_code` 地址。各引擎优先通过自己的连接使用独立 API key，只有获用户授权才共用连接。账号凭证走 `Authorization: Bearer`，每个执行实例单独登记。按 [MCP 场景调用说明](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/mcp.md)核对身份、方法、任务锁和断点。[各宿主连接配置](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#连接-xjb_code) · [后端部署](https://github.com/0xdevelop/xjb_code)

## 上游引用与维护

API、CLI、MCP 和界面操作都是工具的用法。Skill 随包提供常用入口和必要参考，其余按需查阅同一版本的上游原文。缺工具时提示官方下载途径。用户不下载就用项目已有的可用方式继续，明确未验项。

`vendor/` 的 Git 子模块固定完整上游索引。安装插件时不需要下载 `vendor/` 的第三方仓库。更新上游时默认读取 GitHub 标为 Latest 的 release 的完整 `tag_name`，只有确认没有 release 才回退到提交。开发者提交前运行 `./build.sh`。发版用 `git_tag.sh` 从 `agents.public.json` 统一升版。脚本只推送 `main`，Actions 多平台测试和源码包核验通过后才发布版本标签和 Release。安装正式版选 `latest`。GitHub 保留最近两版正式 Release 和对应标签，更早版本可按 Git 提交复现，历次 changelog 保留。[更新、校验与发版](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/maintenance.md)

## 许可证与依赖边界

自有代码采用 [BSD-3-Clause](https://github.com/0xdevelop/xjb_coding/blob/latest/LICENSE)。随包上游文件保留各自许可证和声明。Blender、ComfyUI、comfy-mcp 和 draw.io Desktop 由用户独立安装。以后自有部分改用 MIT，仍须保留第三方声明。对外分发含第三方字体、标识的图表或修改过的外部服务时，按实际交付物核对。[许可证、NOTICE 与 GPL/AGPL 的适用范围](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/licenses.md)
