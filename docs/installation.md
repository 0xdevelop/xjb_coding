# 安装、更新与连接

先选择实际运行会话的宿主。安装来源是同一个 Git 仓库，各宿主读取自己的插件清单。安装或更新后，新开该宿主的会话，确认能读取已安装的 `xjb-coding/SKILL.md`。在本机检出的仓库以外，Skill 中的仓库链接可以用安装目录里的同路径文件打开。

## Codex

```bash
codex plugin marketplace add git@github.com:0xdevelop/xjb_coding.git --ref latest
codex plugin add xjb-coding@xjb-coding-codex-marketplace
```

更新时运行 `codex plugin marketplace upgrade xjb-coding-codex-marketplace`，再执行上面的 `plugin add`，用 `codex plugin list` 核对版本。本地 marketplace 先更新它指向的检出目录。

Windows Codex 在“来自插件”中显示的 `xjb-code` 使用随包声明的回环地址。要填写自己的地址和 API key，在“设置 → MCP 服务器”编辑已有个人条目或添加 `xjb-code`，类型选 **Streamable HTTP**。在 **Headers** 填 `Authorization`，值为 `Bearer <API_KEY>`。原生 Windows 的用户配置默认是 `%USERPROFILE%\.codex\config.toml`。保存后，在目标会话用这条连接调用 `auth.jwt_token.check` 核对身份。[Codex 连接排查](../skills/agent-cli/references/agents/codex-official.md) · [官方 MCP 设置](https://learn.chatgpt.com/docs/extend/mcp?surface=app)

## Claude Code

```text
/plugin marketplace add git@github.com:0xdevelop/xjb_coding.git
/plugin install xjb-coding@xjb-coding-marketplace
/reload-plugins
```

更新时依次执行 `/plugin marketplace update xjb-coding-marketplace`、`/plugin update xjb-coding@xjb-coding-marketplace` 和 `/reload-plugins`。

## Grok Build 与 Cursor

Grok Terminal 安装仓库的 `skills` 子目录。第一条命令预览来源和权限，核对后执行第二条。在新会话用 `grok plugin details xjb-coding` 看技能及 MCP，用 `grok mcp doctor xjb-code --json` 看连接状态。

```bash
grok plugin install 'git@github.com:0xdevelop/xjb_coding.git#skills'
grok plugin install 'git@github.com:0xdevelop/xjb_coding.git#skills' --trust
```

Cursor Agents Window 的团队管理员在 Dashboard → Plugins & MCPs → Team Marketplaces → Import from Repo 导入 `https://github.com/0xdevelop/xjb_coding`。开启 Auto Refresh 并授权仓库的 Cursor GitHub App 后，成员即可在 Customize 中安装。团队市场跟随被跟踪的分支，新会话加载重新索引的版本。本机试装可将仓库复制进 `~/.cursor/plugins/local/`。[Cursor 插件规范](https://cursor.com/docs/reference/plugins) · [Grok 使用说明](../skills/agent-cli/references/agents/grok-build-official.md)

## Orca

Orca 1.4.276 及以上可在设置 → 插件 → 目录源添加 `git@github.com:0xdevelop/xjb_coding.git`，ref 选 `main`，安装 `0xdevelop.xjb-coding`。本机开发可在仓库根运行 `orca plugin install ./skills --json`。核对原生安装预览中的版本、内容哈希和权限，用 `orca plugin list --json` 和 `orca mcp list --json` 查看实际安装与 MCP 投放范围。

命令面板的「显示 Skills 读取提示」用于 Chat。「填入唯一终端（草稿）」把提示写入当前工作区的唯一终端，按回车才会执行。远程 agent 需要能在自己的机器上读取提示中的 Skills 路径。[Orca 插件说明](../skills/agent-cli/references/hosts/orca-official.md)

## Mira

在设置 → 插件 → 添加插件源中填 `git@github.com:0xdevelop/xjb_coding.git`，安装 **xjb-coding**，选择需要的智能体和项目。本机开发可选择本地仓库根目录。更新时先刷新插件源，再更新插件包，随后在项目新会话中查看 Skills。通过 Claude Code 或 Codex 安装的副本由原宿主管理。[Mira 插件与 Skills](https://mira.pro/docs/zh/skills-tools)

## Magpie

```bash
magpie library plugin import git@github.com:0xdevelop/xjb_coding.git xjb-coding
magpie library plugin update xjb-coding
```

Magpie 通过仓库根的 Claude marketplace 安装 Skills。私有 MCP 地址和认证头在 Magpie 自己的库中登记。[Magpie 资源库](https://usemagpie.ai/docs/zh/library)

## Hermes Agent

支持 Agent Plugins v1 的 Hermes 安装仓库根目录。先检查安装输出中的实际插件 ID 和权限，再启用。

```bash
hermes plugins install git@github.com:0xdevelop/xjb_coding.git --no-enable
hermes plugins list
hermes plugins enable <实际插件ID>
hermes plugins doctor <实际插件ID> --ci
```

更新用 `hermes plugins check-updates` 和 `hermes plugins update <实际插件ID>`。完整 SSH 地址沿用现有 Git 路由，默认跟随分支。需要锁定版本时，`--ref` 接受完整提交 SHA。在新会话核对可读取的技能。[Hermes 插件说明](https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins)

单装时用 `hermes skills install 0xdevelop/xjb_coding/skills/<Skill 名>`。复用已有仓库时，可把 `skills/` 的绝对路径加入 `~/.hermes/config.yaml` 的 `skills.external_dirs`，用 `hermes skills list` 检查。其他兼容宿主也可加载单个 Skill 的完整目录，保留它的 `references/`、`extend/` 和脚本。[Hermes 外部 Skills 目录](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills#external-skill-directories)

## 连接 xjb_code

跨会话或跨设备共享项目状态时，使用执行端可达的后端 URL。同机默认 MCP 地址为 `http://127.0.0.1:12100/`。登录 Dashboard，在「账号与 key」签发用户级 API key。各 agent 使用同一用户的 key，在一个 HTTP 头中传 `Authorization: Bearer <API_KEY>`。需要部署服务或从旧版 SQLite 迁移时，按后端手册操作。[xjb_code 后端与配置](https://github.com/0xdevelop/xjb_code) · [工作流连接与断点](../skills/xjb-coding/SKILL.md#xjb_code-怎么连)

| 宿主 | 私有服务的填写位置 |
| --- | --- |
| Codex | 在 `~/.codex/config.toml` 的 `[mcp_servers.xjb-code]` 填 `url` 和 `http_headers = { Authorization = "Bearer <API_KEY>" }`。 |
| Claude Code | 在 `/plugin` 里的本插件配置填写 `mcp_url` 和敏感项 `mcp_api_key`。用户配置的 `pluginConfigs` 键名随安装市场而定。旧的 `claude mcp add --scope user` 条目先核对地址，新连接可用后再迁移。 |
| Grok Terminal | 在 `~/.grok/config.toml` 的 `[mcp_servers.xjb-code]` 填 `url` 和 `headers`。 |
| Cursor | 在插件 Configure 填 `XJB_CODE_MCP_URL` 和 `XJB_CODE_API_KEY`，或沿用 `~/.cursor/mcp.json` 中已有的同名可用连接。 |
| Orca | 优先沿用该引擎和工作区已有的同名原生项。插件贡献的地址只读时，在命令面板选「显示 Orca MCP 导入模板」，导入 Custom server，填写 URL 和 Bearer，使用 `xjb-code-personal`。按相同范围关闭冲突的回环项。[导入模板](../skills/orca-mcp-import.json) |
| Mira | 在 MCP 服务中编辑全局个人 `xjb-code`，填写 URL 和预置的 Bearer 头。各引擎共享这一项，保留用户明确指定的项目或引擎范围。 |
| Magpie | 同机地址只补 key 可用 `magpie library mcp set xjb-code "header=Authorization=Bearer <API_KEY>"`。更换地址时先记录旧配置，再用 `magpie library mcp rm xjb-code` 和 `magpie library mcp add xjb-code <URL> "header=Authorization=Bearer <API_KEY>"` 重新登记。 |
| Hermes | 在 `hermes plugins config <实际插件ID>` 填服务地址和 key，保存于当前 profile。已有的同名 profile 连接优先。[Hermes MCP](https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp) |

用该工作区的新会话调用 `auth.jwt_token.check` 核对实际身份，再读取原项目或原任务。保留已可用的私有连接和宿主原先的授权范围。后端不可达时，可从目标项目 `.auto_coding/tasks/TRACKER.md` 续做，连接恢复后接回原任务。[离线接回步骤](../skills/xjb-coding/.auto_coding/start_coding.md)
