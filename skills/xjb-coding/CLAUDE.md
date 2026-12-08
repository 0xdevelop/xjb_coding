# CLAUDE.md — AI 编码规范

本文件只做 Claude Code 项目入口。工作流、约束和验收读已安装插件里的 `skills/xjb-coding/SKILL.md`。

收到 `读 .auto_coding/start_coding.md` 后，读取该文件，按用户指定范围和模式执行。读取、审计和续做不触发部署、覆盖已有状态或重复追加宿主规则。

多 agent 协作或断点恢复时，先读 `.auto_coding/AGENT_COLLABORATION.md`，再执行 `.auto_coding/start_coding.md`。

## /advisor

执行宿主是 Claude Code 且会话有 `/advisor` 时，按 `SKILL.md`「各宿主如何调用同一份工作流」里的 Claude Code 规则查漏。只查漏，不另起流程。

## xjb_code 连接

与 Codex、Cursor、Windsurf、Trae、Hermes 相同，正文在 `SKILL.md`「xjb_code 怎么连」。`xjb_code` 是用户自己的服务。插件注册保留。`http://127.0.0.1:12100/` 只在服务进程和这个客户端在同一台机器且端口在听时有效。

沿用 Claude 的 `pluginConfigs`。先检查实际连接的工具，再用 `auth.jwt_token.check` 核对身份。返回 `10004` 时先核对所选端点和 Bearer。服务暂时不可用时按本机 `.auto_coding/start_coding.md` §0.1 保存进度并接回。
