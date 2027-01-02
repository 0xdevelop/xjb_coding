---
name: archify
description: Create explorable standalone HTML diagrams from descriptions, Mermaid, or repository evidence with Archify. Use for architecture, workflows, sequence diagrams, data flows, state transitions, ER diagrams, class diagrams, trees, timelines, and execution waterfalls. Not for numeric charts, website implementation, or requirement planning prototypes.
---

# Archify

用 [Archify](https://archify.si) 生成可交互的独立 HTML 图表。明确要可编辑的 `.drawio` 时选 [drawio](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/drawio/SKILL.md)。规划原型、可点击 UX 原型和生产页面各走原有流程，需要结构图时才引用本 Skill。出图无需初始化编码工作区或连接 xjb_code。

## 取本版工具

先从本次加载的 `SKILL.md` 同目录读 [extend/local.md](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/extend/local.md)。官方工具不随包，不能凭同名 Skill 认定已安装官方 CLI。

本机没有官方工具时，先告诉用户要从 [tt-a1i/archify](https://github.com/tt-a1i/archify) 下载约 30 MB，获准后运行。下面命令里的尖括号换成这份 SKILL.md 所在目录的绝对路径，不是项目目录。Windows 用 Git Bash：

```bash
sh "<这份 SKILL.md 所在的技能目录>/scripts/docs.sh" archify SKILL
```

它取回本版固定的官方工具并打印官方 `SKILL.md`，第一行是该文件的路径，同目录的 `bin/archify.mjs` 就是 CLI。取过的直接用。已有官方工具的版本不同时，以这一份为准。

用户不下载且验收目标允许时，复用已有图表工具。明确要求 Archify 时先交付能核实的结构和来源，列明没有完成的出图和检查。

## 选图与验收

读官方 `archify/SKILL.md` 的 `Choose the artifact`，画图按 `Type router` 查相应规则、示例和 schema。长文按标题和行号读完条目，续做保留上游提交、路径和已读范围。按官方 `package.json` 的 `engines` 核对 Node.js。下文 `$cli` 为官方 `archify/bin/archify.mjs` 的绝对路径。从目标项目执行 `node "$cli" doctor`，输入、输出及源码证据均指向目标项目。

- **真实仓库图**按 `Repository diagrams` 和 `Repository authoring`，用 `node "$cli" draft <type> --repo-root <目标仓库> --brief "<问题>"` 获取候选证据。核实调用方、条件、写入和错误路径。适用时用 `node "$cli" build --session <最新会话文件> --patch <补丁.json>`，检查交付回执。官方示例不能作为项目事实。
- **直接提供图表 JSON** 时用 `node "$cli" finalize <type> <candidate.json> <output.html> --quality <质量档> --json`。质量档与 `meta.quality_profile` 一致。涉及真实仓库时还要带 `--repo-root <目标仓库>` 和可核实的源码引用。

同一输出目录串行交付。官方回执已包含通过的门禁时无需重复运行。按本地适配区分自动检查与用户另行要求的实际交互验收。

