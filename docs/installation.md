# 安装、更新与连接

`xjb-coding` 的名称、公共版本和 Skills 在同一仓库维护。每个宿主用自己的插件市场或原生导入入口安装、更新和卸载，独立保存配置与凭证。从 GitHub 安装时由宿主下载插件，用户无需预先克隆开发仓库或手工复制文件。`vendor/` 子模块默认跳过下载。在各自的新会话核对实际来源，确认 `xjb-coding/SKILL.md` 在该宿主自己的安装目录。

正式版以 `latest` 标签为准。需要多台机器严格一致时，先用 `git ls-remote https://github.com/0xdevelop/xjb_coding.git refs/tags/latest` 取得发布提交，按同一个版本标签或完整提交安装。只支持默认分支的入口可能读到未发布改动，核对宿主安装记录中的提交。

## Codex

**首次安装**前准备好 Codex CLI 和 Git，在任意目录运行以下命令。公开仓库通过 HTTPS 下载，无需 GitHub SSH 密钥。

```bash
codex plugin marketplace add https://github.com/0xdevelop/xjb_coding.git --ref latest
codex plugin add xjb-coding@xjb-coding-codex-marketplace
```

**更新时**，已通过 HTTPS 或 SSH 注册的市场沿用原地址和版本引用。首次安装时指定了 `--ref latest` 的市场会跟随正式版。

```bash
codex plugin marketplace upgrade xjb-coding-codex-marketplace
codex plugin add xjb-coding@xjb-coding-codex-marketplace
```

**核对来源时**，运行 `codex plugin list -m xjb-coding-codex-marketplace --json`，查看已安装版本、启用状态和 `marketplaceSource` 中的 GitHub 地址。插件与市场同仓，清单中的 `./` 指向市场根目录，所以 `source.path` 会显示 Codex 下载的市场缓存路径。在新会话中检查能否找到 `xjb-coding:xjb-coding`。

**使用技能时**，在任务里点名，例如“用 `$xjb-coding:drawio` 画登录流程图”。Codex 默认只给模型看技能名和路径，看不到说明，不点名时模型可能直接凭记忆做。点名后，Codex 会直接把技能内容放进对话。

作为补充，可以把[「先打开技能再动手」](../skills/xjb-coding/universal_system_prompt.md#先打开技能再动手)一节复制到项目根 `AGENTS.md`，保留已有内容。它不保证有效，重要的任务仍要点名。

以上用 Codex CLI 0.180.0 加本地小模型 qwen3.5:9b 实测。点名 8 次，技能内容每次都进了对话，但从查资料到最后检查都做完的只有 3 次。其余 5 次：2 次 Blender 任务没有完成导出，Blender 在 macOS 沙箱里启动就崩溃；1 次因旧的命令写法有歧义没找到脚本，写法已改；1 次查资料的命令被拒绝后凭记忆写完；1 次最后改完没有再检查，却说检查通过。只靠规则 4 次，打开了 2 次。两样都没有时，4 次都没打开。用小模型时，交付前请自己再跑一遍技能里的检查命令。GPT 官方模型没有测过。

**本地开发时**，如果用本地源码目录注册市场，开发者需自行维护该目录。在此目录调试通过，仍需另行验证用户能否从 GitHub 安装和更新。

Windows Codex 在“来自插件”中显示的 `xjb-code` 使用随包声明的回环地址。要填写自己的地址和 API key，在“设置 → MCP 服务器”编辑已有个人条目或添加 `xjb-code`，类型选 **Streamable HTTP**。在 **Headers** 填 `Authorization`，值为 `Bearer <API_KEY>`。原生 Windows 的用户配置默认是 `%USERPROFILE%\.codex\config.toml`。保存后，在目标会话用这条连接调用 `auth.jwt_token.check` 核对身份。[Codex 连接排查](../skills/agent-cli/references/agents/codex-official.md) · [官方 MCP 设置](https://learn.chatgpt.com/docs/extend/mcp?surface=app)

## Claude Code

```text
/plugin marketplace add git@github.com:0xdevelop/xjb_coding.git#latest
/plugin install xjb-coding@xjb-coding-marketplace
/reload-plugins
```

更新时在终端依次运行下面两条命令。第一条刷新市场，第二条更新已安装的插件。CLI 提示需要重启才能生效，已打开的会话可运行 `/reload-plugins`。已有市场先检查来源的 ref，更新不会改变原先选择的分支。[市场来源和标签](https://code.claude.com/docs/en/plugins/install) · [CLI 命令](https://code.claude.com/docs/en/plugins/cli-reference)

```bash
claude plugin marketplace update xjb-coding-marketplace
```

```bash
claude plugin update xjb-coding@xjb-coding-marketplace
```

本插件在市场清单中写作 `"source": "./"`，与市场同仓，版本取安装目录的提交。`/plugin` 界面里对这个插件单独选 Update 会提示 `Local plugins can't be updated from here`，改用上面的命令即可，不需要改成 HTTPS 地址。第三方市场默认不自动更新。需要时在 `/plugin` → **Marketplaces** 选 `xjb-coding-marketplace` 打开 auto-update，启动时检查更新，之后同样重启或 `/reload-plugins`。[自动更新规则](https://code.claude.com/docs/en/plugins/loading#which-marketplaces-and-plugins-auto-update)

### Claude Cage

在 **Cage 环境内的普通终端** 用 `claude plugin marketplace list` 和 `claude plugin list` 检查已有记录。主机上的安装和 SSH 私钥不会自动带入隔离环境。环境内 Claude Code 即使还没登录，也可以通过 HTTPS 安装本仓公开插件。已有同源市场时跳过第一条。

```bash
claude plugin marketplace add 'https://github.com/0xdevelop/xjb_coding.git#latest' --scope user
claude plugin install xjb-coding@xjb-coding-marketplace --scope user
```

用 `claude plugin details xjb-coding@xjb-coding-marketplace` 核对 Skills 和 MCP 声明。登录后在目标账号的新会话里确认加载，更新和重载沿用上面的 Claude Code 步骤。同一环境中的账号通常共用公开市场和插件缓存，换账号先核对，避免重复安装。

只使用 Skills 无需开启 Cage 侧栏插件或主机模式。需要协同时，在当前账号核对 [Claude Code 的连接配置](#连接-xjb_code)和[多账号共享范围](../skills/agent-cli/references/agents/claude-code-official.md#claude-cage)。

<a name="grok-build-与-cursor"></a>

## Grok Build

**桌面 App。** 在侧栏 **Customize（自定义）** 的插件来源中选 **From GitHub Repository**，填仓库根地址 `https://github.com/0xdevelop/xjb_coding`。选 **xjb-coding → Install**，按需要选择用户或项目范围。在 **Customize → Skills** 查看 `archify`，新开会话让它读取已安装的 Skill。插件已提供工作流规则时直接复用。Grok Build 仍用 `.cursor-plugin/marketplace.json` 发现插件，读取 `.cursor-plugin/plugin.json` 中的 Skills、规则和 MCP 配置。[从 GitHub 导入](https://docs.grok.com/build/agents-window/skills#installing-skills-from-a-repository) · [Grok Build 插件规范](https://docs.grok.com/build/agents-window/reference/plugins)

**云端 Agent。** 托管环境加载账号或团队安装的插件以及已同步的个人 Skills，本机插件目录只供本机使用。团队分发可由管理员在 **Dashboard → Plugins & MCPs → Team marketplaces** 导入同一仓库，成员从 **Customize** 安装。GitHub 源的自动刷新要先给该仓库装上 Cursor GitHub App，重新索引最多约 10 分钟一次。云端使用私有 `xjb-code` 时，按下方连接表配置。[云端加载范围](https://docs.grok.com/build/agents-window/customize-cursor) · [团队市场](https://docs.grok.com/build/agents-window/plugins)

**桌面命令。** 在会话中输入 `/` 查看插件提供的命令，按宿主显示的名称选择。`xjb-refine` 只细化需求，`xjb-plan` 只规划任务，`xjb-resume` 从原断点续做，`xjb-audit` 只读审计规则。未提供命令的宿主可直接使用对应 Skill。

**终端。** 先用 `grok --version` 和 `grok plugin install --help` 核对当前版本。支持 `#subdir` 和 `--trust` 的终端从 `skills` 子目录安装。下面两条命令选一条。常规安装用第一条，已确认信任来源时可用第二条跳过信任提示。在新会话用 `grok plugin details xjb-coding` 检查加载项。[终端插件手册](https://docs.grok.com/build/features/skills-plugins-marketplaces)

```bash
grok plugin install 'git@github.com:0xdevelop/xjb_coding.git@latest#skills'
grok plugin install 'git@github.com:0xdevelop/xjb_coding.git@latest#skills' --trust
```

**已有安装。** 桌面市场更新前先核对实际安装范围、仓库和固定引用。终端单独更新。按[各端更新与连接诊断](../skills/agent-cli/references/agents/grok-build-official.md)核对新会话的版本、同名来源和可用工具。只用 Skills 时无需配置服务。

**Grok Bot。** 若只想连接自己的服务，在桌面 **Connect apps → Add a custom connector** 填写名称，类型选 **Remote HTTPS**，填服务地址和请求头，再选 **Add plugin** 保存。这一步提供 MCP 工具。面向 Grok Bot 或 Grok Build 公共市场分发整包，可用本仓的公开 GitHub 地址申请审核。[Grok Bot 官方连接说明](https://docs.grok.com/grok-bot/computer-and-apps) · [市场提交填写稿](grok-marketplace.md)

## Orca

建议从仓库直接安装。在 Orca 所在的机器上检出 `latest` 标签，在仓库根目录运行 `orca plugin install ./skills --json`。更新时重新检出 `latest`，再运行一次。

Orca 1.4.276 及以上也能在目录源里读到本仓的 `orca-catalog.json`，但目录停在 v0.0.49，不再更新，从那里装到的是旧版。已经用目录安装的，先检查插件标识和范围，避免重复安装。核对预览中的版本、内容哈希和权限，用 `orca plugin list --json` 和 `orca mcp list --json` 查看实际投放范围。

命令面板的「显示 Skills 读取提示」用于 Chat。「填入唯一终端（草稿）」把提示写入当前工作区的唯一终端，按回车才会执行。远程 agent 需要能在自己的机器上读取提示中的 Skills 路径。[Orca 插件说明](../skills/agent-cli/references/hosts/orca-official.md)

## Mira

在「设置 → 插件 → 添加插件源」填 `git@github.com:0xdevelop/xjb_coding.git`，安装 **xjb-coding**。更新时先刷新插件源，再更新插件包。按需选择项目和引擎。已有原生插件的引擎优先使用自己的安装，避免 Mira 再向同一用户目录投放同名 Skill。用链接实际指向核对来源，在 Mira 调整投放范围时保留原生安装和用户文件。[Mira 插件与 Skills](https://mira.pro/docs/zh/skills-tools)

仅使用 Skills 时，也可导入本地检出的 `skills/` 目录，更新沿用该检出。两种来源选一份即可。若仓库根目录带入的 Claude 模板仍显示 `${user_config.mcp_url}`，跳过该项，沿用目标会话已认证的连接。

## Magpie

在「资源库 → Claude 插件」导入同仓的 [skills 目录](https://github.com/0xdevelop/xjb_coding/tree/latest/skills)。Magpie 读这里的 `.claude-plugin/plugin.json`，只分发 Skills。`xjb-code` 的实际地址、认证头和分发范围由「资源库 → MCP 服务器」的独立条目管理。

从仓库根地址迁移时，先用 `magpie library plugin list --json` 核对原插件的 `agents` 和开关，再用同名插件重新导入一次。下例的 `agents=none` 只把插件放入资源库，适用于原来 `agents` 为空或只按项目分发的安装。原来指定了智能体的，沿用原名单，例如 `agents=claude,codex`。省略此参数会分发给全部智能体。

```bash
magpie library plugin import https://github.com/0xdevelop/xjb_coding/tree/latest/skills xjb-coding agents=none
magpie library plugin list --json
```

已有 SSH 检出时也可以在仓库根目录将上面的来源换成 `"$PWD/skills"`，更新前先同步该检出。后续沿用原生更新命令。

```bash
magpie library plugin update xjb-coding
```

确认资源库只有一条 `xjb-coding`，版本、Skills、开关和分发范围正确。按项目分发时，在目标项目根目录用 `magpie library project plugin list "$PWD"` 核对插件，用 `magpie library project server list "$PWD"` 单独核对连接范围。新装后若只给该项目的 Codex 使用，在已登记的项目中执行 `magpie library project plugin on "$PWD" xjb-coding agents=codex`。已有分发范围的保留原设置。

旧来源出现 `the URL has to start with http:// or https://` 时，Magpie 读到了 Claude 专用的 `${user_config.mcp_url}`。更新旧来源不会切换安装目录。保留独立连接，在已获分发的实际会话中调用 `auth.jwt_token.check` 核对身份。[Magpie 资源库](https://usemagpie.ai/docs/zh/library)

## Hermes Agent

支持 Agent Plugins v1 的 Hermes 安装仓库根目录。先检查安装输出中的实际插件 ID 和权限，再启用。

```bash
release_commit=$(git ls-remote --exit-code git@github.com:0xdevelop/xjb_coding.git refs/tags/latest | cut -f1)
test -n "$release_commit" && hermes plugins install git@github.com:0xdevelop/xjb_coding.git --ref "$release_commit" --no-enable
hermes plugins list
hermes plugins enable <实际插件ID>
hermes plugins doctor <实际插件ID> --ci
```

用 `--ref` 固定提交后，升级时重新查询 `latest`，核对来源及权限后用 `hermes plugins install --force --ref "$release_commit" git@github.com:0xdevelop/xjb_coding.git` 更新原安装。已有分支安装仍可用 `hermes plugins check-updates` 和 `hermes plugins update <实际插件ID>`。在新会话核对可读取的技能。[Hermes 插件说明](https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins)

单装时用 `hermes skills install 0xdevelop/xjb_coding/skills/<Skill 名>`。复用已有仓库时，可把 `skills/` 的绝对路径加入 `~/.hermes/config.yaml` 的 `skills.external_dirs`，用 `hermes skills list` 检查。其他兼容宿主也可加载单个 Skill 的完整目录，保留它的 `references/`、`extend/` 和脚本。[Hermes 外部 Skills 目录](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills#external-skill-directories)

原来单装 `blender-threejs` 的用户，按交付物改选 [blender](../skills/blender/SKILL.md) 或 [threejs](../skills/threejs/SKILL.md)。跨端交付可以同时加载两项。整包更新后核对宿主实际发现的名称，无需另装上游参考技能包。

## 已有项目升级

先确认宿主加载的插件版本、当前服务版本和原项目。两者单独编号。安装插件只更新宿主提供的技能，已有项目里的规则和服务端已登记的工作流清单要分别核对。

1. **找回原进度。** 执行 `读 .auto_coding/start_coding.md，从断点续做`。按[项目识别](../skills/xjb-coding/references/projects.md)核对仓库与 `project_id`。有原会话时用 `session.restore`，用 `task.get` 复查进行中的任务和锁。即使本机没有工作目录，也先查服务端已有记录。
2. **按差异更新。** 获准更新目标项目时，对比本版 [主引擎](../skills/xjb-coding/.auto_coding/start_coding.md)、[协作规则](../skills/xjb-coding/.auto_coding/AGENT_COLLABORATION.md)和[需求模板](../skills/xjb-coding/.auto_coding/requirements/0_template.md)。只合入适用变化，保留项目定制、`project.json`、现有需求、任务、离线回执和执行结果。旧项目只有 `auto_coding/` 时先核对它的用途和原入口，勿整目录改名或覆盖。
3. **核对新旧记录。** 按[工作台查询示例](../skills/xjb-coding/references/mcp.md#从工作台核对执行情况)用已有 ID 查回一条历史记录。缺少正文或关系时保留未知，只有原始记录能证实且获准时才补齐。新任务按现行模板登记关联。续做工作流沿用原 `workflow_run_id` 和固定清单。

首次使用且确无项目状态时，按需启用 [xjb-coding](../skills/xjb-coding/SKILL.md)。只查看 Dashboard 或核对连接无需部署工作目录。

## 连接 xjb_code

跨会话或跨设备共享项目状态时，使用执行端可达的后端 URL。同机默认 MCP 地址为 `http://127.0.0.1:12100/`。账号协同要求服务启用 `jwt` 鉴权。账号凭证只在一个 HTTP 头中传 `Authorization: Bearer <API_KEY>`。核对项目绑定后，需要实例凭据的执行者各自通过 `agent.create` 登记。只查连接无需登记。

**接入其他人前先升级服务。** 旧服务可能向全员开放公司项目，更新插件无法改变服务端权限。按[后端接入步骤](https://github.com/0xdevelop/xjb_code/blob/latest/README.md#接入其他用户和设备)为每个人创建普通账号，由平台管理员逐项目授权，按设备或引擎签发该账号的独立密钥。撤销项目授权对该普通账号所有密钥生效，吊销单把密钥只停用这把密钥。

从 xjb_code v0.1.26 起，MCP、JSON-RPC、WebSocket 和 gRPC 只提供项目接口。升级后在宿主刷新工具列表。账号和密钥管理、成员授权、技能目录维护、审批答复和运维统计均需本人登录 Dashboard 并具备相应权限。管理员的 API key 也不能代办。已有密钥继续用于项目协作，无需换发。

管理员可在「账户中心 → 绑定 Google 验证器」绑定 Google Authenticator。绑定后每次密码登录都需动态码，其他设备要重新登录。换机前保留旧验证器并完成换绑。不要把密码、二维码、动态码或登录令牌交给执行端。详见[管理员登录保护](https://github.com/0xdevelop/xjb_code/blob/latest/README.md#管理员登录保护)。

在新机器的实际连接上先用 `auth.jwt_token.check` 确认账号和角色，再用 `project.list` 核对可见范围。新账号可以没有项目。已知项目缺失时，保留原 ID 并联系平台管理员核对[项目授权](../skills/xjb-coding/references/projects.md)，不借用管理员密钥或创建同名项目。

升级时先存档并交接旧锁，再同步更新服务、使用中的 [Runloop 执行端](../skills/xjb-coding/references/runloop.md)和各宿主的插件。重新加载 MCP 后，核对 `task.lock` 接收 `agent_token`、`task.complete` 要求 `claim_id`。需要部署服务或从旧版 SQLite 迁移时，按后端手册操作。[xjb_code 后端与配置](https://github.com/0xdevelop/xjb_code) · [工作流连接与断点](../skills/xjb-coding/SKILL.md#xjb_code-怎么连) · [按场景查 MCP 方法与参数](../skills/xjb-coding/references/mcp.md)

| 宿主 | 私有服务的填写位置 |
| --- | --- |
| Codex | 在 `~/.codex/config.toml` 的 `[mcp_servers.xjb-code]` 填 `url` 和 `http_headers = { Authorization = "Bearer <API_KEY>" }`。 |
| Claude Code（含 Cage 环境） | 在 `/plugin` 中选择本插件的 **Configure options**，`mcp_url` 填执行环境可达的完整地址，敏感项 `mcp_api_key` 只填密钥，插件添加 `Bearer`。Cage 中的 `127.0.0.1` 指隔离环境。已有 `claude mcp add --scope user` 条目先核对地址和身份，确需迁移时先验证新连接。[配置与凭证存储](https://code.claude.com/docs/en/plugins/manifest-reference#user-configuration) |
| Grok Build 桌面（本机执行） | 优先沿用已认证的用户或项目连接。使用插件连接时，在 **Configure** 核对 `XJB_CODE_MCP_URL`（默认 `http://127.0.0.1:12100/`）并填写 `XJB_CODE_API_KEY`。插件自动添加 `Bearer`，同机服务也需凭证。 |
| Grok Build 托管云端 | 在 Agents 页的 **MCP** 下拉菜单添加并启用个人 HTTP 服务，填写云端可达的 HTTPS 地址及 `Authorization` 请求头。团队共享服务由管理员在 **Dashboard → Plugins & MCPs** 配置。本仓默认回环地址只适用于同机服务。[云端 MCP](https://docs.grok.com/build/agents-window/cloud-agent/capabilities#custom-mcp-servers) |
| Grok Build 终端 | 插件提供不带密钥的同机默认地址。独立终端优先沿用已有原生连接。需要配置时在 `~/.grok/config.toml` 的 `[mcp_servers.xjb-code]` 一起设置 `url` 和 `headers`，不要直接改插件缓存。用 [终端 MCP 检查](../skills/agent-cli/references/agents/grok-build-official.md) 核对实际生效来源。 |
| Orca | 优先沿用该引擎和工作区已有的同名原生项。插件贡献的地址只读时，在命令面板选「显示 Orca MCP 导入模板」，导入 Custom server，填写 URL 和 Bearer，使用 `xjb-code-personal`。按相同范围关闭冲突的回环项。[导入模板](../skills/orca-mcp-import.json) |
| Mira | 仅使用 Skills 无需配置。需要 Mira 管理的连接时，在 Mira 的个人 `xjb-code` 项中填写服务 URL 和 Bearer 头，按用户选择设置范围。保留各引擎原生项和已有授权。 |
| Magpie | 在资源库的 MCP 服务器中使用已有 `xjb-code`，缺失时才新增。填完整 HTTP(S) 地址和 `Authorization` 请求头，值为 `Bearer <API_KEY>`，按需选择智能体或项目。私有连接可设为仅本机。 |
| Hermes | 沿用当前 profile 已有的 `xjb-code`。缺失时在 `hermes plugins config <实际插件ID>` 填服务地址和 API key。在同一 profile 中将 `SKILL_DIR` 指向已安装的 `skills/xjb-coding`，执行 `sh "$SKILL_DIR/scripts/prepare-hermes-mcp.sh"` 让原生连接引用这两项，再新开会话。[Hermes MCP](https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp) |

用该工作区的新会话调用 `auth.jwt_token.check` 核对实际身份，再读取原项目或原任务。保留已可用的私有连接和宿主原先的授权范围。后端不可达时，可从目标项目 `.auto_coding/tasks/TRACKER.md` 续做，连接恢复后接回原任务。[离线接回步骤](../skills/xjb-coding/.auto_coding/start_coding.md)
