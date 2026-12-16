# Grok Build 桌面、云端与终端

**桌面 Agents Window。** 在 **Customize → From GitHub Repository** 导入仓库根地址。在目标项目的新会话读取一个已安装的 Skill，并检查插件命令。仅使用 Skills 时无需密钥。需要协同时优先复用已验证的用户或项目连接。插件独立连接默认指向 `http://127.0.0.1:12100/`，私有部署在 **Configure** 设置 `XJB_CODE_MCP_URL` 和 `XJB_CODE_API_KEY`。审批提示中的 `plugin-xjb-coding-xjb-code` 用于辨认插件来源，实际调用按会话工具列表确认。[仓库导入](https://docs.grok.com/build/agents-window/skills#installing-skills-from-a-repository) · [插件格式](https://docs.grok.com/build/agents-window/reference/plugins)

**桌面个人市场。** 用 `grok-build agent plugin marketplace list --format json` 核对仓库、范围、市场名和 `gitRef`。更新时按实际名称执行 `grok-build agent plugin marketplace update <市场名>`。固定旧提交的来源仍指向旧版，保留用户选择。回读列表，核对已安装插件详情和新会话实际加载的版本。同一仓库可能登记多次，不按仓库 URL 批量操作。

**托管 Cloud Agent。** 在会话中核对已安装的账号或团队插件，以及已同步的个人 Skills。云端 VM 有自己的文件系统。个人 HTTP MCP 在 Agents 页的 **MCP** 下拉菜单登记，地址须能从云端访问。配置 Bearer 后，在同一云端会话调用 `auth.jwt_token.check` 验证身份。团队共享服务由管理员在 **Dashboard → Plugins & MCPs** 配置。[运行环境与插件范围](https://docs.grok.com/build/agents-window/customize-cursor) · [云端 MCP](https://docs.grok.com/build/agents-window/cloud-agent/capabilities#custom-mcp-servers)

**Terminal UI。** 先看 `grok --version`、`grok --help` 和 `grok plugin install --help`。支持 `--trust`、`#subdir` 的版本安装本仓 `skills` 子目录。支持相应参数时，单次执行用 `grok -p "任务说明" --output-format json`，继续会话用 `grok -r <会话ID>`。使用 TOML 的版本从 `~/.grok/config.toml` 的 `[mcp_servers.<名称>]` 或受信任项目的 `.grok/config.toml` 读取 MCP。[版本与兼容命令](https://docs.grok.com/build/whats-new) · [MCP 配置与诊断](https://docs.grok.com/build/features/mcp-servers)

**Mira 中的 Grok。** 核对 Mira 项目范围和目标会话实际收到的工具。沿用已验证的原生连接，选择 Mira 共享项时核对 [Mira 个人连接](../hosts/mira-official.md)。Mira 的可见性、独立终端的安装和桌面 Configure 的认证结果各自核对。

**独立终端插件。** 用 `grok plugin details xjb-coding` 和 `grok inspect --json` 核对 `skills[].source`、`invocableAs` 和实际路径。同名时优先选本机原生插件的 `xjb-coding:xjb-coding`。`user:xjb-coding` 可能只是 Mira 的链接，不能作为终端插件已安装的证据。获准更新终端插件时用 `grok plugin update xjb-coding`，不改 Mira 的插件。

**终端 MCP。** `grok mcp list --json` 查原生配置，`grok inspect --json` 的 `mcpServers[].source` 查目标连接来自哪里，只输出脱敏后的必要字段。插件自带的回环条目没有密钥。用户和项目的同名 TOML 配置优先，项目条目整项替换用户条目。Mira 启动的会话还要核对宿主实际提供的连接。桌面 Configure 的值不能当作终端的认证依据。私有配置留在宿主，不修改插件缓存。

对目标连接执行 `grok mcp doctor xjb-code --json`，核对 `servers` 中的 `source`、`healthy` 和 `checks`。`grok mcp list-tools xjb-code` 列的是服务目录。出现 `skipped by session admission` 时先查被跳过的工具及原因，重新登录无法修复名称限制。

Grok CLI 不接收含点的工具名。支持该适配的服务对默认 `grok-cli/` 客户端提供下划线名称，例如 `auth.jwt_token.check` 对应 `auth_jwt_token_check`。使用 `search_tool` / `use_tool` 时按实际目录键调用，例如 `xjb-code__auth_jwt_token_check`。先核对身份，再按需恢复原会话。若仍只列出带点名称，核对运行中的服务版本和客户端标识是否被覆盖。其他引擎按各自目录调用。[随包 MCP 手册](../upstream/agents/grok-build/crates/codegen/xai-grok-pager/docs/user-guide/07-mcp-servers.md#what-grok-admits)

桌面读取项目 `.cursor/mcp.json` 和用户 `~/.cursor/mcp.json`。终端也可能加载兼容配置。已有可用连接时直接复用，避免在两处重复登记同名服务。桌面仍使用 `.cursor-plugin/` 的清单路径，委派命令以终端的 `grok` 为准。[桌面 MCP 与兼容配置](https://docs.grok.com/build/agents-window/mcp)

**独立委派。** `grok agent stdio --help` 验证 ACP 入口，`acpx grok-build --help` 验证客户端。仅当当前 `grok --help` 列出 `whoami` 时，用 `grok whoami --format json` 核对 `isAuthenticated`，不输出原响应。缺少该命令时，沿用 [grok-delegation](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/grok-delegation/SKILL.md) 的 ACP 认证检查。桌面启动器的账号状态不能代替终端认证，模型登录也不能证明 `xjb-code` 已认证。[官方 CLI 参考](https://docs.grok.com/build/cli/reference) · [ACP 与单次调用](https://docs.grok.com/build/cli/headless-scripting)

查询厂商文档可使用当前宿主已启用的 Docs MCP。[官方 Docs MCP](https://docs.grok.com/developers/docs-mcp)

随包原文涵盖入门、单次执行、会话恢复、插件和 MCP。[文件与提交清单](../upstream/agents/grok-build/SOURCE.json)
