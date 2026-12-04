# Hermes Agent

用 `hermes --version` 确认已安装版本。指定已有 profile 可用 `hermes -p <profile> ...`。交互用 `hermes`，按 ID 续做用 `hermes --resume <会话ID>`，脚本单次提问用 `hermes -z "任务说明"`。在 TTY 中，`hermes chat -q` 默认会在第一轮后继续交互。[官方 CLI 命令](https://hermes-agent.nousresearch.com/docs/reference/cli-commands)

**插件与 MCP 客户端。** 在同一 profile 下用 `hermes plugins list` 看安装与启用状态，`hermes plugins doctor <插件ID> --ci` 会实际加载并校验选定插件。用 `hermes mcp list` 查已配服务，再用 `hermes mcp test <名称>` 检验指定已启用的连接。原生插件可声明 MCP；如果服务由插件提供，优先从当前会话的工具清单验证。[官方插件手册](https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins) · [官方 MCP 手册](https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp)

**本机服务端。** Nous Research 发布了官方 `mcp-serve` 插件。已经在目标 profile 安装启用时，stdio 启动命令为 `hermes mcp-serve`。这项服务可以读取该 profile 的消息及代其发送消息；按任务和已授予的权限选择工具。早期 `hermes mcp serve` 的拼写已迁移。Hermes 的 `codex` 预设仍可能指向 OpenAI 已移除的 `codex mcp-server`，遇到它核对本机双方版本。[Hermes 服务端模式](https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp#running-hermes-as-an-mcp-server) · [OpenAI 迁移说明](https://developers.openai.com/codex/mcp-server)

**可选云端服务。** Nous Portal 提供 Hermes Cloud 实例管理。仅在用户已有已启用的 Portal 连接、任务明确指向相应云端组织时使用。本机 Hermes 和局域网 xjb_code 的检查沿用它们自己的地址。[云端端点](https://portal.nousresearch.com/mcp) · [官方 Hermes Cloud MCP 手册](https://hermes-agent.nousresearch.com/docs/guides/manage-hermes-cloud-with-mcp)

固定原文包含 CLI、MCP、插件和官方 `mcp-serve` 目录项，后者记录对应插件提交和所需 Hermes 版本。[文件与提交清单](../upstream/agents/hermes-agent/SOURCE.json)
