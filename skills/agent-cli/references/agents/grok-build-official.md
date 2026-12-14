# Grok Build 桌面、云端与终端

**桌面 Agents Window。** 在 **Customize → From GitHub Repository** 导入仓库根地址，安装后查看 Skills 和 MCP。插件 MCP 地址默认 `http://127.0.0.1:12100/`，同机服务直接用；私有部署在 **Configure** 改 `XJB_CODE_MCP_URL` 并填写 `XJB_CODE_API_KEY`。用户或项目 `.cursor/mcp.json` 里已有的连接另行核对。从已选项目的新会话读取一个 Skill，记录其安装来源。[仓库导入](https://docs.grok.com/build/agents-window/skills#installing-skills-from-a-repository) · [插件格式](https://docs.grok.com/build/agents-window/reference/plugins)

**托管 Cloud Agent。** 在会话中核对已安装的账号或团队插件，以及已同步的个人 Skills。云端 VM 有自己的文件系统。个人 HTTP MCP 在 Agents 页的 **MCP** 下拉菜单登记，地址须能从云端访问。配置 Bearer 后，在同一云端会话调用 `auth.jwt_token.check` 验证身份。团队共享服务由管理员在 **Dashboard → Plugins & MCPs** 配置。[运行环境与插件范围](https://docs.grok.com/build/agents-window/customize-cursor) · [云端 MCP](https://docs.grok.com/build/agents-window/cloud-agent/capabilities#custom-mcp-servers)

**Terminal UI。** 先看 `grok --version`、`grok --help` 和 `grok plugin install --help`。支持 `--trust`、`#subdir` 的版本安装本仓 `skills` 子目录。支持相应参数时，单次执行用 `grok -p "任务说明" --output-format json`，继续会话用 `grok -r <会话ID>`。使用 TOML 的版本从 `~/.grok/config.toml` 的 `[mcp_servers.<名称>]` 或受信任项目的 `.grok/config.toml` 读取 MCP。[版本与兼容命令](https://docs.grok.com/build/whats-new) · [MCP 配置与诊断](https://docs.grok.com/build/features/mcp-servers)

排查 `xjb-code` 时，`grok mcp list --json` 可查看原生配置。对于插件提供的同名服务，用 `grok inspect` 定位加载的插件，再看 `grok mcp doctor xjb-code --json` 返回的 `servers` 中该服务的 `source`、`healthy` 和握手结果。`sources` 记录 Grok 查过哪些配置文件。遇到指向旧 Claude 插件缓存、URL 占位符未展开的情况，要在当前 Grok 引擎核对连接并重新验证。业务验证用该引擎当前会话的 `auth.jwt_token.check`。

桌面读取项目 `.cursor/mcp.json` 和用户 `~/.cursor/mcp.json`。终端也可能加载兼容配置。已有可用连接时直接复用，避免在两处重复登记同名服务。桌面仍使用 `.cursor-plugin/` 的清单路径，委派命令以终端的 `grok` 为准。[桌面 MCP 与兼容配置](https://docs.grok.com/build/agents-window/mcp)

**独立委派。** `grok whoami --format json` 只核对 `isAuthenticated`，不要输出原响应。`grok agent stdio --help` 验证 ACP 入口，`acpx grok-build --help` 验证客户端。单次提示可以用 `grok --prompt-file <任务文件>`，工具范围和 MCP 权限分别核对。需要独立会话时按 [grok-delegation](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/grok-delegation/SKILL.md) 复用当前授权的执行方式。[官方 CLI 参考](https://docs.grok.com/build/cli/reference) · [ACP 与单次调用](https://docs.grok.com/build/cli/headless-scripting)

查询厂商文档可使用当前宿主已启用的 Docs MCP。[官方 Docs MCP](https://docs.grok.com/developers/docs-mcp)

随包原文涵盖入门、单次执行、会话恢复、插件和 MCP。[文件与提交清单](../upstream/agents/grok-build/SOURCE.json)
