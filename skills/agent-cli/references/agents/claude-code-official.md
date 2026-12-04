# Claude Code

先核对 `claude --version`。在目标目录用 `claude` 开始交互，`claude --resume <会话ID>` 恢复指定会话，`claude --continue` 延续当前目录最近的会话。单次执行用 `claude -p "任务说明" --output-format json`。验收插件可先读 `claude plugin list`，再在对应的交互会话检查技能与工具。[官方 CLI 手册](https://code.claude.com/docs/en/cli-reference) · [插件参考](https://code.claude.com/docs/en/plugins-reference)

**MCP 客户端。** 交互界面 `/mcp` 显示当前会话的连接。命令行 `claude mcp list` 会对已批准的条目做健康检查，`claude mcp get <名称>` 只查一项。在核对用户已启用的连接时，先确认其项目、用户或本地作用域。Claude Code 的共享项目文件为 `.mcp.json`，插件也能随包提供 MCP 声明。[连接、作用域与项目审批](https://code.claude.com/docs/en/mcp)

**本机服务端。** Claude Code 官方提供 `claude mcp serve`，让另一个 MCP 客户端以 stdio 调用 Claude Code 工具。该配置的命令是已安装的 `claude`，参数是分开的 `mcp`、`serve`。由已获准的本地客户端管理进程；从目标目录启动决定可读写文件所在的上下文。[Claude Code 的 MCP 服务端模式](https://code.claude.com/docs/en/mcp#use-claude-code-as-an-mcp-server)

**可选云端服务。** Anthropic 的 Claude Platform Docs MCP 在 `https://platform.claude.com/docs/mcp` 提供平台和 API 文档查询。使用前确认当前宿主已经启用这条连接。[官方文档索引](https://platform.claude.com/docs/llms.txt)

离线原文选自 Anthropic 官方插件库中单独附 Apache-2.0 许可的 `plugin-dev`，包含 stdio/HTTP 配置、鉴权和 manifest 字段。CLI 手册用上方官方入口查阅。[文件、许可与提交清单](../upstream/agents/claude-plugins/SOURCE.json)
