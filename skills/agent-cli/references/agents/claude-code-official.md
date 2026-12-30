# Claude Code

先核对 `claude --version`。在目标目录用 `claude` 开始交互，`claude --resume <会话ID>` 恢复指定会话，`claude --continue` 延续当前目录最近的会话。单次执行用 `claude -p "任务说明" --output-format json`。验收插件可先读 `claude plugin list`，再在对应的交互会话检查技能与工具。[官方 CLI 手册](https://code.claude.com/docs/en/cli-reference) · [插件参考](https://code.claude.com/docs/en/plugins-reference)

**MCP 客户端。** 交互界面 `/mcp` 显示当前会话的连接。命令行 `claude mcp list` 会对已批准的条目做健康检查，`claude mcp get <名称>` 只查一项。在核对用户已启用的连接时，先确认其项目、用户或本地作用域。Claude Code 的共享项目文件为 `.mcp.json`，插件也能随包提供 MCP 声明。[连接、作用域与项目审批](https://code.claude.com/docs/en/mcp)

**本机服务端。** Claude Code 官方提供 `claude mcp serve`，让另一个 MCP 客户端以 stdio 调用 Claude Code 工具。该配置的命令是已安装的 `claude`，参数是分开的 `mcp`、`serve`。由已获准的本地客户端管理进程；从目标目录启动决定可读写文件所在的上下文。[Claude Code 的 MCP 服务端模式](https://code.claude.com/docs/en/mcp#use-claude-code-as-an-mcp-server)

**可选云端服务。** Anthropic 的 Claude Platform Docs MCP 在 `https://platform.claude.com/docs/mcp` 提供平台和 API 文档查询。使用前确认当前宿主已经启用这条连接。[官方文档索引](https://platform.claude.com/docs/llms.txt)

离线原文选自 Anthropic 官方插件库中单独附 Apache-2.0 许可的 `plugin-dev`，包含 stdio/HTTP 配置、鉴权和 manifest 字段。CLI 手册用上方官方入口查阅。[文件、许可与提交清单](../upstream/agents/claude-plugins/SOURCE.json)

Git 市场安装的版本栏可能显示提交短哈希。核对安装记录里的提交与目标标签，再看该安装目录的 `skills/xjb-coding/SKILL.md` 中的版本号。分支上的提交可能沿用上一版的版本号。非敏感配置保存在对应市场和插件的 `pluginConfigs` 中，敏感项由 Claude Code 的凭证存储管理。[插件选项](https://code.claude.com/docs/en/plugins/manifest-reference#user-configuration)

**更新插件。** 本插件在市场清单中用 `./` 与市场同仓，`/plugin` 界面对它单独选 Update 会提示 `Local plugins can't be updated from here`。先运行 `claude plugin marketplace update <市场名>`，再运行 `claude plugin update <插件>@<市场名>`，重启或 `/reload-plugins` 后在新会话核对版本。市场刷新本身不改已安装版本。第三方市场默认不自动更新，开关在 `/plugin` → **Marketplaces**，也可由设置文件 `extraKnownMarketplaces` 条目的 `autoUpdate` 决定。[CLI 命令](https://code.claude.com/docs/en/plugins/cli-reference) · [自动更新规则](https://code.claude.com/docs/en/plugins/loading#which-marketplaces-and-plugins-auto-update)

## Claude Cage

先分清用户说的「插件」在哪个界面。

- **环境内 Claude Code** 用 `/plugin` 管理 `xjb-coding@xjb-coding-marketplace`。未登录时可在环境内用 `claude plugin` 子命令[安装并核对公开插件](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#claude-cage)。主机的安装记录只代表主机。登录后在目标账号的新会话核对实际加载的 Skill 路径和工具。
- **Cage 工作台侧栏**用[自己的市场](https://claude-cage.com/plugins/)管理工作台页面和主机或环境内的工具。已授权的 Blender 等工具可由当前会话的 `computer` MCP 提供，按实际工具清单选用。Claude Code 已支持 `xjb-code` 的 HTTP 连接，无需另建 stdio 转接。[插件与授权](https://claude-cage.com/docs/plugins/) · [清单规范](https://github.com/Lee-xeo/Claude-Cage/blob/main/docs/plugins.md)

同一环境的公开市场、插件缓存和启用状态通常跨账号同步，卸载也会影响其他账号。私有市场、同名来源冲突和账号各自的修改按 [Cage 共享规则](https://claude-cage.com/docs/accounts/) 核对。插件可见不代表当前账号已配置服务。

需要 `xjb-code` 时，先在目标会话用 `/mcp` 核对来源。[环境内的回环地址](https://claude-cage.com/docs/network/)只指向该环境。沿用已授权的可达地址，私有密钥在相应账号的插件选项中填写。默认配置 `~/.claude.json` 的用户级 MCP 定义可能连同静态请求头和环境变量一起共享，勿在这里写入单个账号的密钥。换账号后用实际连接的 `auth.jwt_token.check` 核实身份，再读取原项目或断点。
