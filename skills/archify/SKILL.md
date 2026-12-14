---
name: archify
description: Create explorable standalone HTML diagrams from descriptions, Mermaid, or repository evidence with Archify. Use for architecture, workflows, sequence diagrams, data flows, state transitions, ER diagrams, class diagrams, trees, timelines, and execution waterfalls. Not for numeric charts, website implementation, or requirement planning prototypes.
---

# Archify

本页仓库链接供人工浏览；执行时优先从本次加载的插件目录读取 URL 中 `blob/latest/` 后的同路径文件，不依赖固定安装目录或线上正文。单独安装时，URL 中 `skills/archify/` 对应当前 Skill 目录。

使用 [Archify](https://archify.si) 生成可交互的独立 HTML 图表。兼容 Codex、Claude Code、Hermes Agent；不依赖 xjb_code MCP 或某个宿主的插件 API。

先核对本机已有的官方工具和版本。只查用法无需下载运行包。用户选择下载后，维护仓可用 `git submodule update --init --checkout --depth 1 -- vendor/archify` 取得本版代码。官方入口是 `vendor/archify/archify/SKILL.md`。先从其中的 `Choose the artifact` 找到任务对应的方式，画图再按 `Type router` 读该类型的规则、示例和 schema。产物路径和验收见[本仓库适配](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/extend/local.md)。

宿主只安装插件文件时，令 `plugin_ref` 为安装记录中的 xjb_coding 提交。按发布标签安装的插件也可从随包 `xjb-coding/SKILL.md` 的 `version` 取得 `v<版本>`。用 `gh api "repos/0xdevelop/xjb_coding/contents/vendor/archify?ref=$plugin_ref" --jq .sha` 取上游提交，到 `https://github.com/tt-a1i/archify/blob/<上游提交>/archify/SKILL.md` 查对应条目。已有该提交的官方安装即可调用。需要运行却缺少工具时，提示[官方下载入口](https://github.com/tt-a1i/archify)，经授权才在目标项目的 `tmp/` 下取得同版工具。用户不下载时，若目标允许，使用项目已有的图表工具交付同样可验收的产物。指定 Archify 验收的，先完成可核实的结构和来源，保留出图与校验缺口。

长文按标题和行号读完所需条目。上下文压缩后，凭上游提交、路径和上次行号续读原文。运行时从目标项目调用官方 CLI，输入、输出与 `--repo-root` 均指向目标项目。Node.js 版本见官方 `package.json` 的 `engines`。先用 `node <官方Skill目录>/bin/archify.mjs doctor` 检查可用性，再生成和校验实际图表。

```bash
node <官方Skill目录>/bin/archify.mjs finalize <type> <candidate.json> <output.html> --quality showcase --json
```

真实仓库图还需按官方 Repository authoring 规则提供源码证据，并加 `--repo-root <目标仓库>`。不要把官方示例当作当前系统事实。

用户要求 draw.io 或可编辑 `.drawio` 时使用同包的 [drawio Skill](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/drawio/SKILL.md)；需要「规划原型」时使用该项目对应 Skill，Archify 只负责图表。普通独立图表不额外初始化自驱编码工作区或后端工作流。

