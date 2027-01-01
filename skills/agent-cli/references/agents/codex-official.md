# Codex CLI

在目标仓库执行 `codex --version` 和 `codex --help`。交互使用 `codex`，继续指定会话用 `codex resume <会话ID>`。需要脚本输出时用 `codex exec --json "任务说明"`，按 JSONL 事件读取，并保留退出码。若已知登录配置需要检查，可用 `codex login status`。[CLI 命令参考](https://developers.openai.com/codex/cli/reference) · [非交互执行](https://developers.openai.com/codex/noninteractive)

**MCP 客户端。** `codex mcp list` 查看已配服务，`codex mcp get <名称>` 可检查指定条目。后者可能输出连接参数，在本机查看并隐去敏感字段。用户级设置通常在 `~/.codex/config.toml`，项目级设置在受信任项目的 `.codex/config.toml`。沿用宿主加载的插件和项目作用域，已有 xjb_code 时先读它在当前会话提供的工具。[Codex MCP](https://developers.openai.com/codex/mcp) · [配置参考](https://developers.openai.com/codex/config-reference)

**Windows 用户连接与插件连接。** 桌面“来自插件”里的 `xjb-code` 由插件清单提供。该条目的 URL 和传输方式随插件发布，宿主配置管理启用状态、认证和工具策略。个人条目的 URL 和请求头由当前机器的 Codex 配置保存，原生 Windows 默认在 `%USERPROFILE%\.codex\config.toml`。WSL 或自定义 `CODEX_HOME` 要核对实际运行的客户端。`codex mcp get xjb-code` 可以验证 CLI 读到的个人配置，同名的插件条目仍可能出现。[Windows 宿主目录](https://learn.chatgpt.com/docs/windows/windows-app) · [插件 MCP 配置规范](https://github.com/openai/codex/blob/50c90d2e9294930c2a5ee77eb106498f1e2a096e/codex-rs/core/config.schema.json#L4533)

从目标会话核对实际公开的工具，用预期连接调用 `auth.jwt_token.check`，检查返回的账号和认证来源。手工 HTTP 握手、工具列表、直接鉴权成功各自只说明那次请求。若原生客户端的 `initialize` 仍失败，记录它返回的原始错误和执行位置，再查该客户端到配置地址的网络、重定向目标、TLS 或代理。只有证据指向某一项时才调整对应设置。

**本机服务端。** OpenAI 已移除旧的 `codex mcp-server`。识别旧环境时用 `codex help mcp-server` 验证子命令是否存在。新版可用 CLI 或官方 App Server 协议集成 Codex，不能把 `codex app-server` 填进标准 MCP 的 stdio 配置。部分第三方手册仍列有旧写法。[OpenAI 迁移说明](https://developers.openai.com/codex/mcp-server)

**可选云端服务。** OpenAI Docs MCP 提供文档检索。仅在当前已启用该服务时用于查文档。它与本机运行的 Codex 和 xjb_code 分别配置。[云端端点](https://developers.openai.com/mcp) · [官方 Docs MCP](https://developers.openai.com/resources/docs-mcp)

其他命令和配置从[官方文档目录](https://developers.openai.com/codex/llms.txt)找页面，地址末尾加 `.md` 可读原文，例如 `https://developers.openai.com/codex/cli/reference.md`。官网只有最新版，和本机 `codex --help` 不一致时以本机为准。
