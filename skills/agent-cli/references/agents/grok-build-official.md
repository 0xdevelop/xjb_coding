# Grok Build 与原 Cursor CLI

Grok Build Terminal UI 使用 `grok`。官方保留 `agent` 对已有脚本的兼容性。机器上也可能安装旧的 `cursor-agent`。先从实际可执行文件核对版本和帮助，保留原项目启动器、脚本及已有配置。[品牌与终端变更](https://docs.grok.com/build/whats-new)

**Terminal UI。** 交互用 `grok`，单次执行用 `grok -p "任务说明" --output-format json`，继续已知会话用 `grok -r <会话ID>`。本机 CLI 的 `grok mcp list` 列出服务，`grok mcp doctor <名称>` 可检查用户已启用的指定连接。原生配置在 `~/.grok/config.toml` 的 `[mcp_servers.<名称>]`，也支持受信任项目的 `.grok/config.toml`。[MCP 配置与诊断](https://docs.grok.com/build/features/mcp-servers)

排查 `xjb-code` 时，`grok mcp list --json` 可查看原生配置。对于插件提供的同名服务，用 `grok inspect` 定位加载的插件，再看 `grok mcp doctor xjb-code --json` 返回的 `servers` 中该服务的 `source`、`healthy` 和握手结果。`sources` 记录 Grok 查过哪些配置文件。遇到指向旧 Claude 插件缓存、URL 占位符未展开的情况，要在当前 Grok 引擎核对连接并重新验证。业务验证用该引擎当前会话的 `auth.jwt_token.check`。

**Agents Window 与已有的 Cursor 自动化。** 窗口沿用项目 `.cursor/mcp.json` 和用户 `~/.cursor/mcp.json`，Terminal UI 也读取兼容配置。若本机只有旧命令，以其 `mcp --help` 为准；支持时可用 `cursor-agent mcp list-tools <名称>` 查看某个已授权服务的工具。避免在两套配置内重复写入同名条目。[两种界面的 MCP 配置](https://docs.grok.com/build/agents-window/mcp)

**MCP 位置。** 本机 Grok Build 是 MCP 客户端。stdio 在运行 Grok 的机器上启动指定服务，HTTP 服务可以位于本机、局域网或云端。厂商的云端文档搜索仅在已配置并启用时使用。Grok Cloud Agents 的运行位置、MCP 凭据及工作区应单独核对。[云端搜索端点](https://docs.x.ai/api/mcp) · [官方 Docs MCP](https://docs.grok.com/developers/docs-mcp) · [Agents Window 与云端作用域](https://docs.grok.com/build/agents-window/mcp)

随包原文涵盖入门、单次执行、会话恢复、插件和 MCP。[文件与提交清单](../upstream/agents/grok-build/SOURCE.json)
