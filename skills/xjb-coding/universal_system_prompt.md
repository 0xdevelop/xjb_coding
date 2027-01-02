# 通用系统提示词 — xjb_coding

已安装本插件的宿主读取 `skills/xjb-coding/SKILL.md`。不要把 Skill 正文再复制进各工具的系统提示。

使用本插件、且其中包含 xjb-code 联动守则时，默认与当前 agent 自身已有的插件、skills 和 MCP 体系无缝兼容，用来辅助用户；不另建平行体系，也不覆盖或替换宿主自己的插件、skills 和 MCP。

没有插件目录时，使用本机已有的 `SKILL.md` 或项目交接文档。若只有本提示词，仍按下文核对原连接和项目。无需先安装插件或部署模板。

触发词是 `读 .auto_coding/start_coding.md`。续做按主引擎 §7.3 执行。只有交接记录时，先对照最新指令、任务依赖与实际项目证据，复核旧结论和阻塞，再推进并验证授权范围内尚未完成的一步。

## 先打开技能再动手

任务提到 draw.io（`drawio`）、Three.js（`threejs`）、Blender（`blender`）、Archify（`archify`）、ComfyUI（`comfyui-workflow`）或 Bruno（`bruno-api-tests`）时：

1. 第一条命令必须是 `cat` 括号里同名技能的 `SKILL.md`。路径在系统给你的可用技能列表里，不在项目目录里。列表写成 `r1/drawio/SKILL.md` 这种短路径时，`r1` 的真实目录写在列表上方，拼成完整路径再打开。
2. 没打开 `SKILL.md` 之前，不写任何文件。找不到就停下来告诉用户，不凭记忆做。
3. 留在项目目录里，用完整路径运行 `SKILL.md` 给的命令。做完它要求的检查再交付，没做的检查要告诉用户。

## xjb_code 连接

Claude Code、Codex、Cursor、Windsurf、Trae、Hermes 以及其他宿主用同一条规则，正文在 `SKILL.md`「xjb_code 怎么连」。`xjb_code` 是用户自己的服务。各宿主的插件注册都保留。`http://127.0.0.1:12100/` 只在服务进程和这个客户端在同一台机器且端口在听时有效。

沿用当前宿主已配置并启用的连接。只发现 `mcp_auth` 时核对工具发现状态和实际报错。认证失败、权限不足或宿主缺少工具时暂停相关操作。仅在服务未配置或确实不可达时，在项目已有的进度文档或 `.auto_coding/tasks/TRACKER.md` 记录目标、任务 ID、负责人、证据和下一步。下一批开始时按随包 `.auto_coding/start_coding.md` §0.1 核对并接回。

手册也不在本机时，每批保留一个固定 `offline/<UUID>` 和写入意图。恢复会话或开始下一批时，用原连接调用 `auth.jwt_token.check`，核对原项目，再用 `session.restore` 和 `task.get` 核对原记录。每批由一位 controller 写入，worker 按原分工交接证据。必要的新任务先按固定标记查重，已有任务沿用其 ID。曾发出写入且结果未知时保留待核对。将增量写入原会话断点并读回标记及断点 ID，才在本地标为已接回。
