# Codex CLI

在目标仓库执行 `codex --version` 和 `codex --help`。交互使用 `codex`，继续指定会话用 `codex resume <会话ID>`。需要脚本输出时用 `codex exec --json "任务说明"`，按 JSONL 事件读取，并保留退出码。若已知登录配置需要检查，可用 `codex login status`。[CLI 命令参考](https://developers.openai.com/codex/cli/reference) · [非交互执行](https://developers.openai.com/codex/noninteractive)

**MCP 客户端。** `codex mcp list` 查看已配服务，`codex mcp get <名称>` 可检查指定条目。后者可能输出连接参数，在本机查看并隐去敏感字段。用户级设置通常在 `~/.codex/config.toml`，项目级设置在受信任项目的 `.codex/config.toml`。沿用宿主加载的插件和项目作用域，已有 xjb_code 时先读它在当前会话提供的工具。[Codex MCP](https://developers.openai.com/codex/mcp) · [配置参考](https://developers.openai.com/codex/config-reference)

**本机服务端。** OpenAI 已移除旧的 `codex mcp-server`。识别旧环境时用 `codex help mcp-server` 验证子命令是否存在。新版可用 CLI 或官方 App Server 协议集成 Codex，不能把 `codex app-server` 填进标准 MCP 的 stdio 配置。部分第三方手册仍列有旧写法。[OpenAI 迁移说明](https://developers.openai.com/codex/mcp-server)

**可选云端服务。** OpenAI Docs MCP 提供文档检索。仅在当前已启用该服务时用于查文档。它与本机运行的 Codex 和 xjb_code 分别配置。[云端端点](https://developers.openai.com/mcp) · [官方 Docs MCP](https://developers.openai.com/resources/docs-mcp)

随包固定原文包括官方仓库使用入口、配置说明、许可与 NOTICE。[文件与提交清单](../upstream/agents/codex/SOURCE.json)
