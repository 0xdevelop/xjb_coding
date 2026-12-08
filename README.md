# xjb_coding

`xjb_coding` 是通用 Agents 协同编码框架。一份工作流覆盖需求、分工、实现、验收和断点续做。Codex、Claude Code、Grok Build（原 Cursor）、Hermes Agent、Orca 和 Mira 按各自的原生入口加载。

安装 plugin 后，宿主根据任务匹配对应 Skill，再按需读取其参考资料和脚本。需要跨会话、跨设备或多 Agent 共享状态时，连接独立部署的 [xjb_code](https://github.com/0xdevelop/xjb_code) 后端：每人一账号；agent 共用一把 `xjbk_` API key，只放在 `Authorization: Bearer`；公司项目全实例可读、个人项目仅成员可读，编辑限记录归属人或管理员；看板实时显示任务、待批决策点与工具调用统计。

模型可访问且 agent 能读写工作区时，协作可以留在本机。部署在本机或局域网的 `xjb_code` 可在多个执行端共享任务与会话。厂商云端 MCP 在已配置、已启用且当前任务用到时才接入。官方命令与服务的实际运行位置见下方 `agent-cli`。

## 支持的 Skills 与领域

| Skill | 领域 | 支持的工作 |
| --- | --- | --- |
| [xjb-coding](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/SKILL.md) | 软件开发 | 项目初始化、需求细化、任务分解、编码、四层质量门禁、断点续做 |
| [agent-cli](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/SKILL.md) | 智能体与宿主 CLI、官方 MCP | 核对六种产品的命令、运行位置、连接方式和可选云端服务，支持离线查阅随包资料 |
| [cursor-delegation](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/cursor-delegation/SKILL.md) | Cursor 任务委派 | 把有界实现委派给独立 Cursor 会话；配套脚本检查 acpx / CLI / 认证，主 agent 收回验收 |
| [bruno-api-tests](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/bruno-api-tests/SKILL.md) | 接口与业务流程测试 | 关联 Bruno 官方 skills 与文档，生成完整集合、接通参数和文件，由 Agent 验证全新导入及真实场景 |
| [sketch-to-prototype](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/sketch-to-prototype/SKILL.md) | 产品与 Web 原型 | 从草图、截图和零散说明整理产品模型、UX 交互、可点击原型及编码交接 |
| [planning-prototype](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/planning-prototype/SKILL.md) | 需求规划原型 | 把一个需求做成可落码的自包含 HTML：两端界面对照、调用链与传参、各端 check 项、路径差异；综合 / 产品 / 技术三个视角同源生成；开工前按八项清单交互问询补齐必备项 |
| [blender-threejs](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/SKILL.md) | 3D 资产与 Web 展示 | Blender 集合导出 GLB，接入 Three.js 材质、动画、粒子景深、缩放、重组与交互并在浏览器验收 |
| [comfyui-workflow](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/comfyui-workflow/SKILL.md) | 本机生成工作流 | 官方 Comfy Skills 原文 + 本机扩展，查询模型/节点、设计和保存可人工优化的 ComfyUI 画布 |
| [xjb-extends-jetbrains](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-extends-jetbrains/SKILL.md) | JetBrains IDE 调试 | 独立管理官方知识库引用、`.run` 集成、Run/Debug 与项目窗口边界，覆盖 Windows / macOS / Linux |
| [web-browser-debug](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/web-browser-debug/SKILL.md) | Web 调试与验收 | 按当前官方指南与实际能力选择 ego-browser（ego lite）或宿主 Playwright MCP；按确认契约与实际链路验收 |
| [ubuntu-shell-tools](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/ubuntu-shell-tools/SKILL.md) | Ubuntu 20.04+ 运维 | 使用时获取 shell_tools 当次 main；其他 Skill 装软件也优先用当次已有安装脚本 |
| [archify](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/SKILL.md) | 交互图表 | 从描述、Mermaid 或源码证据生成独立 HTML：架构、流程、时序、数据流、状态、ER、类、树、时间线与执行瀑布图 |
| [drawio](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/drawio/SKILL.md) | 可编辑图表 | 随包提供 draw.io 官方 Skill 与 XML / Mermaid 参考，生成和修改原生 `.drawio`，通过已有 Desktop CLI 导出 PNG/SVG/PDF |

自驱编码流程不绑定单一编程语言。原型与 3D 页面默认面向桌面 Web，用户指定其他平台时按实际需求处理。普通 2D Web 任务不需要加载 Blender + Three.js Skill。

读取、审计 Skill 不会部署到目标项目；首次启用才按授权初始化，已有项目先恢复原项目、任务与会话，不覆盖状态或重复追加宿主规则。各宿主共用主引擎的恢复、锁与存档协议，MCP 可用且已认证时沿用服务端状态，确实不可用才用既有 markdown 回退。断点保存与提交、推送、发版解耦，各项 Git 操作分别遵守用户授权。验证按改动范围增量执行，最终验收仍满足项目既定标准；技能不能覆盖宿主安全要求、用户现行授权与已确认项目约定。

## 安装与更新

各宿主只读自己的清单。公共字段（名称、版本、作者、仓库、MCP 默认地址）只写在 `agents.public.json`，由 `scripts/sync_public_infos.sh` 按各宿主格式写入对应键。`git_tag.sh` 先改这份 version，再调同步。Claude 的 Git marketplace 清单不写 `version`，更新跟随仓库提交。工作流正文是 `skills/xjb-coding/SKILL.md`。

Skill、参考资料和脚本随插件一起安装、更新，用户无需逐个安装 Skill 或修改资料路径。README 与公开 Skill 入口的仓库链接使用 HTTPS，供人在插件预览中直接打开；Agent 执行时优先从宿主实际加载的插件目录读取 URL 中 `blob/latest/` 后的同路径文件，使用随包版本，不依赖线上正文、用户名、主目录、默认缓存位置或固定版本。单独安装某个 Skill 时，URL 中 `skills/<名称>/` 对应当前 Skill 目录。文档中的 `~/...` 仅标明宿主配置文件等约定位置。

### Codex

首次安装：

```bash
codex plugin marketplace add git@github.com:0xdevelop/xjb_coding.git --ref latest
codex plugin add xjb-coding@xjb-coding-codex-marketplace
```

从 Git marketplace 更新：

```bash
codex plugin marketplace upgrade xjb-coding-codex-marketplace
codex plugin add xjb-coding@xjb-coding-codex-marketplace
codex plugin list
```

若 marketplace 指向本地 checkout，先更新该 checkout，再执行 `codex plugin add`。安装或更新后新建一个 Codex 任务，让宿主发现新版 Skills。

### Claude Code

首次安装：

```text
/plugin marketplace add git@github.com:0xdevelop/xjb_coding.git
/plugin install xjb-coding@xjb-coding-marketplace
/reload-plugins
```

更新：

```text
/plugin marketplace update xjb-coding-marketplace
/plugin update xjb-coding@xjb-coding-marketplace
/reload-plugins
```

### Grok Build（原 Cursor）

**Terminal UI。** 使用 Grok CLI 从 GitHub 安装仓库的 `skills` 子目录。Grok 在这里读取 `.grok-plugin/plugin.json`。先查看安装预览，确认该来源后再执行带 `--trust` 的安装命令。

```bash
grok plugin install 'git@github.com:0xdevelop/xjb_coding.git#skills'
grok plugin install 'git@github.com:0xdevelop/xjb_coding.git#skills' --trust
```

在新会话用 `grok plugin details xjb-coding` 查看技能与 MCP，用 `grok mcp doctor xjb-code --json` 检查 `servers` 中的实际连接。插件注册本机默认地址。私有部署在个人 `~/.grok/config.toml` 的 `[mcp_servers.xjb-code]` 中填写 `url` 和 `headers = { Authorization = "Bearer <API_KEY>" }`。当前项目的工作会话用 `auth.jwt_token.check` 核对身份。用户已配置同名连接时，Grok 优先使用该项。[Grok Terminal 使用与配置](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/agents/grok-build-official.md)

**Agents Window。**

仓库根的 `.cursor-plugin/marketplace.json` 是 Cursor 的源索引，`.cursor-plugin/plugin.json` 是 Cursor 自己读的插件描述。安装源是 GitHub 上的本仓库，不使用某台机器的 `~/.cursor/skills` 符号链接，也不使用 Claude 插件缓存里的版本目录。发布脚本同步这份清单的 `version`。

团队：Dashboard → Plugins & MCPs → Team Marketplaces → Import from Repo，粘贴 `https://github.com/0xdevelop/xjb_coding`。Marketplace Settings 里打开 Auto Refresh，并给该仓库装上 Cursor GitHub App。成员在 Customize 里安装 `xjb-coding`，范围选用户。推送到被跟踪的分支后由 Auto Refresh 重新索引，最多约 10 分钟一批；正在跑的对话仍用启动时的版本，新开对话才读到新版本。

本机试装把仓库拷进 `~/.cursor/plugins/local/`，不要用指向仓库外的符号链接。官方 Marketplace 上架仍要单独提交审核；审核通过前，以上述 Git 导入为准。

地址和 key 不写进仓库正文。Cursor 与 Claude、Codex 一样保留插件注册；同一台机器上的地址是 `http://127.0.0.1:12100/`。Configure 的 `XJB_CODE_MCP_URL`、`XJB_CODE_API_KEY`，或 `~/.cursor/mcp.json` 里已经写好的私有地址，连得上就用那一条。连不上的注册不覆盖它，也不要因此走宿主登录。不要改 Codex、Claude 已经写好的配置。

官方依据：[Plugins](https://cursor.com/docs/plugins)、[Plugins reference](https://cursor.com/docs/reference/plugins)。

### Orca

从 GitHub 安装时，在 **设置 → 插件 → 目录源** 添加 `git@github.com:0xdevelop/xjb_coding.git`，ref 选 `main`，安装 `0xdevelop.xjb-coding`。Orca 显示目录记录的版本和内容哈希。在本机开发插件时，也可在仓库根运行 `orca plugin install ./skills --json`。本版需要 Orca 1.4.276 或以上版本。原生预览列出 `trusted-worker`、`workspace:read`、`terminal:send` 及 `xjb-code` MCP。确认后可用 `orca plugin list --json` 和 `orca mcp list --json` 检查安装状态。

在 Orca 命令面板选 **xjb_coding：显示 Skills 读取提示**，可把提示复制到选定的本机 Chat。选 **xjb_coding：填入唯一终端（草稿）** 会把提示写入当前工作区唯一的终端，由你检查后按回车。工作区有多个终端时使用显示命令。提示引用安装包的实际路径，SSH 或远程 agent 需要执行机器上也能读到这些 Skills。

安装后 **设置 → MCP servers → From plugins** 会出现 `xjb-code`。Orca 1.4.288 把插件贡献的地址设为只读，清单也不接受 `headers`。实际引擎已有同名原生连接时会整条沿用。首次配置私有服务时，在命令面板选 **xjb_coding：显示 Orca MCP 导入模板**，复制到 **Custom server**，只替换 URL 和 Bearer 后面的 API key，保存为模板预填的 `xjb-code-personal`。已有这个个人条目时直接编辑。插件回环项已经投放到同一 agent 和工作区时，在该范围关闭回环项，保留私有项。可在这个 agent 的新会话中通过该服务调用 `auth.jwt_token.check` 核对身份。[随包导入模板](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/orca-mcp-import.json) · [Orca MCP 设置](https://api.onorca.dev/docs/agents/mcp-servers)

维护者发布标签后运行 `bash orca/update-catalog.sh`，将该版本的固定提交和内容哈希写入目录。[Orca 插件清单](https://github.com/stablyai/orca/blob/main/docs/reference/plugin-manifest.md) · [Orca 目录规范](https://github.com/stablyai/orca/blob/main/docs/reference/plugin-catalog.md)

### Mira

在 **设置 → 插件 → 添加** 打开市场，选 **添加插件源**，填 `git@github.com:0xdevelop/xjb_coding.git`，安装 **xjb-coding**。本机开发时也可添加仓库根目录作为市场源，或在 **从本地目录装插件包** 中选择仓库根目录。[Mira 插件与 Skills](https://mira.pro/docs/zh/skills-tools)

在插件包详情中选择需要的智能体和项目范围。只给一个项目使用时，选择该项目。新开该工作区的会话，输入 `/` 查看技能，或直接点名 `xjb-coding`。通过市场安装的插件，先刷新插件源，再更新插件包。卸载后，如项目仍显示固定的插件，再到该项目的插件列表取消固定。本机已通过 Claude Code 或 Codex 安装的副本会显示其原宿主来源，可继续由原宿主更新。

Mira 使用一条全局共享的个人 `xjb-code`。首次启用工作流时会准备这条连接。在 **MCP 服务 → 个人 `xjb-code` → 编辑** 填服务 URL，并在预置的 `Authorization` 值 `Bearer ` 后填 API key，保存一次即可。新建连接默认对 Mira 中的智能体开放，无需选择引擎。在项目的新会话调用 `auth.jwt_token.check` 可核对实际身份。工作流保留用户已有的连接、停用状态和显式限定的范围。来源标为 Codex 或 Claude Code 的原生配置仍由对应引擎管理。

在 Mira 的 Codex 和 Grok 会话中，共享 HTTP 条目填好后都使用这组地址和凭证。共享地址留空时，Codex 可继续使用已有的同名原生 HTTP 连接。从 0.0.41 升级时，如果旧版已经创建了仅限一个引擎的个人条目，可在原项清除范围限制，保留已有地址和授权头。

### Magpie

Magpie 读取仓库根目录的 `.claude-plugin/marketplace.json`，安装 **xjb-coding**。Skills 与其他宿主共用这一套，不另放一份。`.mcp.claude.json` 的地址和 API key 使用 Claude 的 `${user_config.*}`。Magpie 不展开这两个变量，私有服务按下面的命令单独登记。

```bash
magpie library plugin import git@github.com:0xdevelop/xjb_coding.git xjb-coding
```

仓库更新后执行 `magpie library plugin update xjb-coding`。Mira 安装同一份 `xjb-coding`，连接由 Mira 自己的个人 `xjb-code` 条目登记，不使用 Claude 的地址变量。

`xjb-code` 的默认地址是 `http://127.0.0.1:12100/`。`magpie library mcp set` 只改 header、env 和超时，不改地址。服务在别的机器上时，删掉再加，地址和 key 一次给全：

```bash
magpie library mcp rm xjb-code
magpie library mcp add xjb-code http://<可达地址>:12100/ header=Authorization=Bearer\ <API\ key>
```

地址仍是本机、只补 key 时，不用删：

```bash
magpie library mcp set xjb-code header=Authorization=Bearer\ <API\ key>
```

新开会话后调用 `auth.jwt_token.check` 核对身份。Magpie 不进社区 `registry.json`，git 地址直接安装。[Magpie 资源库](https://usemagpie.ai/docs/zh/library)

### Hermes Agent

支持 Agent Plugins v1 的 Hermes 可通过根级 `plugin.json` 安装整个 Skills 包；不需要 Python 注册脚本，也不需要挂载工作区 checkout。清单的名称、版本、作者与仓库地址继续由 `agents.public.json` 和 `scripts/sync_public_infos.sh` 统一同步，`git_tag.sh` 发版时自动执行，不单独维护 Hermes 版本。

首次通过 GitHub SSH 安装：

```bash
hermes plugins install git@github.com:0xdevelop/xjb_coding.git --no-enable
hermes plugins list
```

按安装输出或列表里的实际插件 ID 启用、检查与更新，不硬编码宿主生成的命名空间：

```bash
hermes plugins enable <实际插件ID>
hermes plugins doctor <实际插件ID> --ci
hermes plugins check-updates
hermes plugins update <实际插件ID>
```

这里安装仓库根目录，跟随默认分支；完整 SSH 地址保留为更新来源，`owner/repo` 简写在 Hermes 中使用 HTTPS。`--ref` 是固定完整提交 SHA，不是 `latest` 分支/标签选择器，固定后不会随普通更新漂移。安装或更新后新开 Hermes 会话，确认全部直属 `skills/*/SKILL.md` 都出现在技能列表并可读取；仅下载成功、插件出现在列表不算加载验收。

首次使用前在运行 Hermes 的账号下核对 GitHub SSH 认证和主机指纹。扫描出现 `caution` 时查看 findings 并按宿主提示确认。可用 `hermes plugins doctor` 复核插件。Blender、ComfyUI、模型和浏览器按需要在各自环境准备。

启用后，Hermes 从根级 `mcp.json` 发现 `xjb-code`。已有同名 profile 连接继续生效。首次配置私有服务时，在安装提示或 `hermes plugins config <实际插件ID>` 的插件设置中填 **xjb_code 服务地址** 和 **xjb_code API key**。两项都保存在当前 profile 的 `.env`，地址也会被遮盖。首次工作流会话生成只含变量引用的原生 HTTP 配置，之后在插件设置中改值即可。新开会话后调用 `auth.jwt_token.check` 验证身份。旧的单 Skill Hub 安装可在整包验证后按原标识迁移。[Hermes 插件设置](https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins) · [Hermes MCP 配置](https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp)

### 其他 Agent Skills 宿主 / 按需单独安装

可按需安装单个 Skill，或把本仓库 `skills/` 加入宿主的外部 Skills 路径。例如：

```bash
hermes skills install 0xdevelop/xjb_coding/skills/xjb-coding
hermes skills install 0xdevelop/xjb_coding/skills/agent-cli
hermes skills install 0xdevelop/xjb_coding/skills/cursor-delegation
hermes skills install 0xdevelop/xjb_coding/skills/bruno-api-tests
hermes skills install 0xdevelop/xjb_coding/skills/sketch-to-prototype
hermes skills install 0xdevelop/xjb_coding/skills/planning-prototype
hermes skills install 0xdevelop/xjb_coding/skills/blender-threejs
hermes skills install 0xdevelop/xjb_coding/skills/comfyui-workflow
hermes skills install 0xdevelop/xjb_coding/skills/xjb-extends-jetbrains
hermes skills install 0xdevelop/xjb_coding/skills/web-browser-debug
hermes skills install 0xdevelop/xjb_coding/skills/ubuntu-shell-tools
hermes skills install 0xdevelop/xjb_coding/skills/archify
hermes skills install 0xdevelop/xjb_coding/skills/drawio
```

单独分发 Skill 时保留其完整目录，包括 `references/` 和 `scripts/`。没有 Skills 加载机制的宿主，可直接读取对应 `SKILL.md`。Hermes 与其他宿主连接 `xjb_code` 的规则和 Codex、Claude Code、Cursor 相同，见 `skills/xjb-coding/SKILL.md`「xjb_code 怎么连」：本机地址只在端口在听时有效，已经写好的私有地址优先，连不上不走宿主登录，也不改其他宿主的配置。

已有本地 checkout（包括私有仓库）时，也可在 Hermes 的 `~/.hermes/config.yaml` 合并以下配置，路径替换为实际目录：

```yaml
skills:
  external_dirs:
    - /absolute/path/to/xjb_coding/skills
```

用 `hermes skills list` 确认发现结果。外部目录若可写，Hermes 也可能修改其中的 Skill；业务工作流仍保存在目标项目，官方快照的改动会在维护校验时拒绝覆盖。入口依据见 [Hermes 官方 Skills 文档](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills#external-skill-directories)。

### 工具与参考资料

- 安装 plugin 即包含上述 Skills；直接描述相关任务即可由宿主匹配，也可以点名 Skill。
- Bruno 测试由 `bruno-api-tests` 入口按任务读取官方 skills 和当前文档；维护沿原上游链接检查，用户更新插件后按原宿主加载方式使用，不需要另装官方 skills、运行维护脚本或同步后端。
- draw.io 官方 Skill、XML / Mermaid 参考和许可随本聚合包分发，沿现有上游快照机制更新，不需要另加 draw.io 插件市场或插件。原生 `.drawio` 生成不依赖 Desktop；Mermaid 转换、自动布局和图片/PDF 导出复用本机 draw.io Desktop。
- `ubuntu-shell-tools` 每次工具任务浅克隆 [shell_tools](https://github.com/0xdevelop/shell_tools) 当次 `main` 到当前项目 `tmp/shell-tools/`，记录并沿用该 commit，不复制到插件或注册 Git submodule。其他 Skill 在 Ubuntu 上安装软件时先核对当次已有安装脚本，没有再走官方入口。上游脚本更新无需等待插件发版。获取失败明确报错，不自动执行旧副本。Skill 规则自身更新仍随插件发布，Ubuntu 各版本的适用性按选中脚本和目标机器核实。
- Blender + Three.js Skill 以十份 Three.js 官方 API 文档为入口，并附带固定版本的同仓库次级引用，覆盖 GLB 加载、动画、计时、纹理、相机控制、粒子与网格采样。资料按问题读取，不要求用户下载官方源码或初始化 submodule。
- 未收录内容或与目标项目版本不同的 API，再核对相应版本的官方资料。附带文档不等于完整离线知识库。
- Blender 本体需在本机安装，Blender MCP 可选；Three.js 是目标项目依赖，使用该项目的包管理器与 lockfile。安装 plugin 不会自动安装这些运行工具。

## 使用方法

### 自驱编码

已有协同状态的项目直接续做。项目尚未部署模板、只能读写本机文档时，在已有进度文档或 `.auto_coding/tasks/TRACKER.md` 留下目标、原任务和会话 ID、负责人、验证证据和下一步。同一批离线记录使用固定标记 `offline/<UUID>`。每次恢复会话或结束一个离线批次，执行中的 agent 检查原连接。身份和项目核对成功后，由该批次的一位 controller 接回原任务并读回断点，其他 worker 按原分工继续。详见随包手册 §0.1。[文档接回步骤](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/.auto_coding/start_coding.md)

需要在目标项目部署完整模板时运行

```text
使用 xjb_coding 初始化当前项目
```

开始工作：

```text
读 .auto_coding/start_coding.md
需求：实现邮箱登录，并验证真实登录主流程。
```

流程为：需求细化 → 按依赖拆任务 → 编码与验证 → 工程、架构、业务、专项门禁 → 交付或保存断点。controller / worker 协作规则，以及意图与既有演进、对用户的交付和原则底线，统一在 `.auto_coding/AGENT_COLLABORATION.md`，Claude Code / Codex / Hermes 只是执行层不同（见 Skill「宿主差异」）。对由 [`project_template_go`](https://github.com/0xdevelop/project_template_go) 实例化，或带 GitHub Release 安装与 systemd 服务的项目，产品验收闭环是强制项目约束，见 [产品验收闭环](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/references/product-acceptance.md)；工作流在 `start_coding.md` 的 L4 / §9 引用该约束。

| 模式 | 用法 | 结果 |
| --- | --- | --- |
| 完整流程 | `读 .auto_coding/start_coding.md` | 从需求推进到实现与验收 |
| 只细化需求 | `读 .auto_coding/start_coding.md --refine` | 细化需求后等待确认 |
| 只拆任务 | `读 .auto_coding/start_coding.md --task_plan` | 完成任务分解后停止 |
| Worker | `读 .auto_coding/start_coding.md --worker <agent-id>` | 执行一个有界任务 |
| 单轮驱动 | `读 .auto_coding/start_coding.md --tick [N]` | 最多处理 N 个任务后保存状态 |
| 断点续做 | `读 .auto_coding/start_coding.md，从断点续做` | 恢复未完成任务 |

### 草图生成 Web 原型

```text
使用 sketch-to-prototype。
读取 sketches/ 下全部草图和说明，输出产品模型、完整 UX 交互和可点击 Web 原型，并在浏览器走通主流程。
```

流程为：理解输入 → 产品模型 → UX 设计 → 可点击原型 → 浏览器验证 → 编码交接。阶段与必需产物见 [workflow.yaml](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/sketch-to-prototype/references/workflow.yaml)。

默认产物：

```text
product/
  PRODUCT.yaml
  UX_DECISIONS.md
  CODING_HANDOFF.md
prototype/
review/
  UX_REPORT.md
  screenshots/
```

`PRODUCT.yaml` 是产品模型事实源。页面、状态、动作和用户流使用稳定 ID，原型与审核结果需要对应这些 ID。面向用户的说明跟随对话主语言，机器字段和稳定 ID 不翻译。

### Bruno 接口与流程测试

```text
基于当前项目生成 Bruno 导入即用测试用例，覆盖已确认的业务流程。
复用现有配置与素材，接好鉴权、前后请求参数、附件和异步状态；由你验证全新导入与真实执行。
```

宿主匹配 [bruno-api-tests](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/bruno-api-tests/SKILL.md)，读取 [本仓库约定](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/bruno-api-tests/extend/local.md) 及 [官方知识索引](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/bruno-api-tests/references/official-docs.md)。不初始化额外工作区、创建后端工作流或另造执行器。已有集合按原格式和原入口修改；新集合提供完整文件与确定的 Send / Runner 入口，避免让用户补参数、脚本或附件。

Agent 在已有授权内复用真实配置、秘密引用和业务输入，核对目标 App / CLI 版本及沙箱。交付前验证目标 App 的全新导入、空运行状态下的真实流程及业务终态，CLI 补充回归；接口清单、静态检查、HTTP 2xx 或 mock 通过均不能作为“导入即用”的依据。确实缺少不可推导的凭证、业务输入、工具或权限时明确说明，不能交付占位集合并宣称可用。Bruno 是用户独立安装的工具，更新插件不修改其配置。

### Blender + Three.js

```text
使用 blender-threejs。
把 assets/product.blend 中的 Asset 集合导出为 GLB，接入现有 Three.js 页面，验证模型显示、旋转缩放和动画播放/暂停。
```

已有 GLB 时可以直接描述接入需求：

```text
把 assets/product.glb 接入当前页面，保留材质与动画，并处理加载失败和重试。
```

流程为：检查或制作资产 → 指定集合导出 GLB → Three.js 加载与交互 → 浏览器验收。保留可编辑 `.blend`，导出脚本拒绝覆盖已有 GLB；通过主流程后交付源资产、GLB 和接入代码。

需要粒子场景时：

```text
使用 blender-threejs，做一个有前后景深的粒子场景，支持平滑缩放和球体、环形之间的连续重组。
```

内置 [粒子示例](https://github.com/0xdevelop/xjb_coding/tree/latest/skills/blender-threejs/assets/particles) 可直接运行，支持拖动、滚轮、景深滑杆、暂停和静态 GLB 采样；具体启动方法与支持边界见 Skill。

### 本机 ComfyUI 工作流

```text
使用 comfyui-workflow，连接本机 ComfyUI。
基于我最后保存的 workflows/restore/v1/workflow.json 优化照片修复流程。
优先已有模型，保留画布布局和备注，只设计并检查，另存为 v2，交给我在 ComfyUI 里调整。
```

`comfyui-workflow` 入口明确加载 `extend/local.md`，再按任务参考随包附带的官方 `Comfy-Org/comfy-skills` 原文。`extend/` 是本项目的目录约定，不依赖宿主提供继承机制。官方原版当前面向 Comfy Cloud，保留为参考文件；插件只暴露本机入口，不注册官方云端命令或 MCP。

优先使用用户独立安装的官方 `comfy-mcp` / `comfy-cli`。运行 Skill 内 `scripts/check_tools.sh` 检查工具；缺失时按 [安装与关联说明](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/comfyui-workflow/references/local-api.md#官方工具安装与关联) 提示 Agent/用户，不自动安装。可选 Python 标准库辅助脚本支持本机查询、UI 基本检查与按字节保存。没有接入官方工具时不能宣称已关联；基本检查通过不等于实际生成成功。

可编辑画布保存在目标项目 `workflows/<用途>/<版本>/workflow.json`，人工调整后保存为下一轮输入。需要程序运行时，再从同版 ComfyUI 画布导出 `workflow.api.json`；环境与实际验证信息记入 `environment.json`。缓存放目标项目 `tmp/comfyui/`。关闭 Agent 后仍可在 ComfyUI 独立反复运行。

### Archify 交互图表

```text
使用 archify，按当前仓库的真实源码画一张请求调用链图，输出可独立打开的 HTML，保留 JSON 供后续修改。
```

来源为 [archify.si](https://archify.si) / [tt-a1i/archify](https://github.com/tt-a1i/archify)。本包通过 [archify Skill](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/SKILL.md) 加载完整官方运行包和独立的 [本仓库适配](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/extend/local.md)，无需另装全局 Archify、初始化 submodule 或 npm install；运行需 Node.js 18+。可按描述、Mermaid 或仓库证据生成十种图表；数值统计图、网站实现和需求规划原型使用各自对应工具。

官方 `finalize` 依次执行验证、生成、严格 provenance 检查和内置 Chrome/Chromium 浏览器检查。浏览器缺失或任一门禁失败须报告实际缺口；ego-browser 的人工交互/视觉检查另留证据，不替代官方自动检查回执。CLI 更新提示不授权覆盖随包版本，原文仍由本仓库统一维护。正式 HTML 与 JSON 保存在目标项目，缓存、临时截图与浏览器临时目录放目标项目 `tmp/`。

### draw.io 可编辑图表

```text
使用 drawio，按当前仓库画一张请求调用链图，保留可逐节点编辑的 .drawio；本机支持时同时导出 PNG。
```

通过 [drawio Skill](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/drawio/SKILL.md) 使用 [draw.io 官方 Skill](https://github.com/jgraph/drawio-mcp/tree/main/plugins/codex/drawio) 和同版参考资料。只安装、更新本聚合包即可加载，无需单独安装官方插件或 MCP。用到转换、布局或导出时才检测本机 Desktop CLI 及版本；缺少能力则说明影响，给出对应系统的官方安装/升级与续做步骤，同时先完成可生成的原生 XML。源文件始终保留，已有图表可继续人工或由 Agent 修改；交互式独立 HTML 图表沿用 Archify。验收区分源文件结构检查、实际导出与视觉/编辑检查，不把未运行的部分报为通过。

### Web 调试与浏览器验收

Web 类任务的真浏览器验证统一走 [web-browser-debug](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/web-browser-debug/SKILL.md)：先运行 `scripts/check_tools.sh`，读取 `ego-browser skill` 输出的完整当前指南，按实际能力选择官方 ego-browser 或宿主 Playwright MCP；没有可用层时报告缺口，经用户授权再安装。执行时按确认契约核对实际经过的服务、数据层、字段转换与落点，不因验收新增表、字段或写路径。结果页、证据目录和进程生命周期服从当前用户及目标项目约定，保留法律条款确认与用户空间接管等安全要求。`sketch-to-prototype` 的 UX Review 与 `blender-threejs` 的浏览器验证阶段都由它提供执行层。

## 连接 xjb_code（可选）

`xjb_coding` 定义工作步骤、约束和验收规则；`xjb_code` 管理确定性的任务、运行和产物状态。两者独立，未连接 MCP 时仍可使用项目本地文件完成工作。

使用已部署的后端地址。从 `v0.1.8` 升级时，先按服务端说明把原 SQLite 路径填入新配置段。[xjb_code 存储配置与回退说明](https://github.com/0xdevelop/xjb_code/blob/main/README.md#配置)

首次部署可在服务端检出代码后启动。

```bash
git clone git@github.com:0xdevelop/xjb_code.git
cd xjb_code
go run .
```

使用实际执行 agent 可达的 MCP 地址。在服务与 agent 同机时，默认地址为 `http://127.0.0.1:12100/`。服务部署在局域网时，填部署机器的可达地址。Dashboard 的浏览器地址只用于登录管理和签发 key。各宿主的配置与首次安装入口见上文。

### 用户体系与凭证

调用 `xjb_code` 的受保护方法只走一条门禁，一次只带一种凭证，只放一个位置。MCP 只写 HTTP 头 `Authorization: Bearer <凭证>`。`xjbk_` 前缀是该服务签发的用户级 API key（明文 sha256 查库，不是 JWT 校验）；没有这个前缀的是密码登录签发的自签 JWT。两种各自解开，通过后加载同一个用户。不要把模板前缀 `key_` 写进发给 xjb_code 的请求。工具参数里不要再放 `jwt_token`，也不要加第二套认证头。JSON-RPC、WebSocket、gRPC 在无法带头时，才把同一份凭证放进兼容字段 `arguments.jwt_token`（优先于头；字段名不表示 API key 走 JWT 校验）。浏览器原生 WebSocket 用这个字段。本插件的宿主连接不走兼容字段。

签发、吊销、删除 API key 只走已登录 session。API key 不能再签发、吊销或删除 key，也不能代替 refresh token，也不能退出 session。管理员登录 Dashboard `http://<host>:12101/`，右上「账号与 key」用 session 建号并代签一把 `xjbk_` key；成员用自己的登录 session 在同一入口自签。明文只显示一次。**同一用户的所有 agent（Claude Code、Codex、多台机器）共用这一把 key**。`agent_id` 只区分是哪一个 agent 在干活。授权规则：公司项目（`company`）本实例所有账号可查看任务详情与历史记忆；个人项目（`private`，新建默认）只有活跃成员可查看，管理员也不绕过；编辑只允许记录归属人或管理员；技能目录写操作（`skills.sync` 等）仅管理员。

Codex：在 `~/.codex/config.toml` 中添加或修改同名条目，用户配置优先于插件默认值。插件自带的 MCP 定义不能携带请求头，所以凭证只写在这一处 `http_headers`：

```toml
[mcp_servers.xjb-code]
url = "http://127.0.0.1:12100/"
http_headers = { Authorization = "Bearer xjbk_..." }
```

Claude Code：在用户级 `~/.claude/settings.json` 中合并地址；key 是 `sensitive` 配置项，通过 `/plugin` 的配置对话框填写（存入系统钥匙串，不落 `settings.json`）：

```json
{
  "pluginConfigs": {
    "xjb-coding@xjb-coding-marketplace": {
      "options": {
        "mcp_url": "http://127.0.0.1:12100/"
      }
    }
  }
}
```

这是 Claude 官方 `userConfig` / `pluginConfigs` 机制。`.mcp.claude.json` 引用 `${user_config.mcp_url}` 和 `${user_config.mcp_api_key}`。`/plugin` 里改这两项后，新开会话才使用新地址和 `Authorization: Bearer`。设置在用户目录，不放项目 `.claude/settings.json`。从其他 marketplace 安装时，键名使用实际的 `插件名@marketplace名`。Mira 不展开这两个变量，使用自己的个人 `xjb-code` 条目。Codex 的地址和凭证写在自己的 `config.toml`。

Cursor：`.mcp.cursor.json` 把 `${XJB_CODE_MCP_URL}` 用作地址，把 `${XJB_CODE_API_KEY}` 放进 `Authorization: Bearer`。未改 Configure 时，同一台机器的地址是 `http://127.0.0.1:12100/`。Configure 或 `~/.cursor/mcp.json` 里已经写好私有 URL 和这一份 `Authorization`、并且连得上时，用那一条。插件注册名 `plugin-xjb-coding-xjb-code` 没有连上时，不要用它覆盖已写好的配置，也不要调用宿主的 `mcp_auth`。这条限制同样适用于 Claude 和 Codex：连不上就改地址或密钥，不走宿主登录，也不改写其他宿主已经写好的配置。

先前通过 `claude mcp add --scope user` 添加的独立服务存放在 `~/.claude.json` 的顶层 `mcpServers.xjb-code`，直接在 `settings.json` 顶层写 `mcpServers` 无效。迁移到插件配置时，先复制原 URL 到上述 `mcp_url`。旧条目里的其他认证头或 token 字段不要原样搬过来，插件只保留这一份 `Authorization: Bearer`。核对后移除旧条目。仅 URL 的旧条目迁移后可运行 `claude mcp remove --scope user xjb-code`，防止以后改地址时加载两条连接。不要移除其他 MCP 服务。

修改后重启宿主；Codex 新开任务加载更新后的插件。保留其他配置，不编辑插件缓存。`127.0.0.1` 指运行客户端的电脑，独立服务器必须通过可达地址、代理或隧道连接。

在实际宿主查看连接与工具列表，再调 `auth.jwt_token.check` 核对账号和认证来源。工具发现失败时保留该宿主返回的错误，核对连接启用范围、URL 和传输。`initialize`、`tools/list` 可以在尚未认证时成功。身份检查返回 `10004` 时，核对该地址实际使用的 Bearer，确需换 key 才在用户自己的 Dashboard 签发。

配置行为以 [Codex 官方 MCP 文档](https://developers.openai.com/codex/mcp)、[Claude Code 插件用户配置](https://code.claude.com/docs/en/plugins-reference#user-configuration) 和 [Claude Code 官方 MCP 文档](https://code.claude.com/docs/en/mcp) 为准。

支持 MCP 状态管理的工作流按需使用 `skills.source_status` / `skills.sync`，再通过 `workflow.*`、`requirement.*`、`task.*` 和 `artifact.add` 推进。不要为独立资产导出强制创建后端工作流。

- `xjb_coding` 是 Skills 和 workflow manifest 的唯一第一源，各宿主共享规则；`xjb_code` 保存固定运行快照和状态，不维护另一份可编辑规则。
- `project_id` 是工作空间。调用方不传 `user_id`、`device_id`、`jwt_token`；身份由门禁从这一份 Bearer 写入。
- MCP 原型流程显式传入 `workflow.start.language`。`workflow.complete` 要求阶段任务完成且必需产物全部 `ready`。
- 不再使用时，关闭自己启动的后端进程。

## 上游引用与维护

新增智能体或宿主的官方 CLI 资料，使用随仓 `skills/agent-cli/scripts/add-source.sh`。一次登记分类、产品名、官方 Git 仓库和入口文件，后续发版统一更新固定提交、随包原文与 SHA-256。[新增官方来源示例](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/SKILL.md)

`git_tag.sh` 发版前自动调用现有上游更新脚本；维护时也可单独运行：

```bash
bash scripts/update_upstreams.sh
```

macOS、Linux 和 Windows Git Bash 使用同一命令。更新链路只依赖 Bash 3.2+、Git、awk、grep、sed、curl、常用 Unix 工具，以及 `sha256sum` 或 `shasum`，不调用 jq、Python 或 Node；缺少工具时明确报错，不自动安装。脚本动态读取 `.gitmodules` 和 `skills/` 下已有 `SOURCE.tsv`，逐个更新原文、许可、API 文档及一层同仓库引用，不在脚本中维护来源名单。submodule 按已声明的 branch 更新；未声明 branch 且已有 revision 数字标签的快照延续该标签策略（Three.js 当前为 `rN`），其他来源跟随远端 HEAD（Comfy Skills 当前为 main）。非 submodule 的 Git 缓存放本项目 `tmp/upstreams/`。

首次接入 submodule 时，在它已有的 `.gitmodules` 段中声明 `references = skills/<skill>/references/<名称>` 作为引用输出目录；`referenceRoot` 可重复声明上游文件或目录，限定引用范围。不声明 `referenceRoot` 时默认选择 LICENSE、README、SKILL.md 和 commands 中的 Markdown；`referenceUrl` 可声明官方文档网址前缀，用于同仓库链接映射。这些是本仓库的自定义字段，不是 Git 原生更新选项。`SOURCE.tsv` 和 `SOURCE.json` 均由脚本生成，不需手写；之后会自动发现并更新。目录根保留为目录声明，每轮重新枚举其文件，使完整运行包的新模块和资源能随上游进入快照；每个包最多 512 个文件、单文件最多 4 MiB，超限停止。已有快照直接沿用当前目录，不要求重新登记。缺少输出位置、许可不符合要求或目录已有其他内容时停止，保留现状。

先准备全部候选文件、校验旧快照，再替换生成文件；人工修改过的原版、额外文件或 submodule 改动会被拒绝覆盖。只有旧清单登记且哈希未变的过期生成文件会被移除。`extend/`、业务工作流和用户独立安装的外部工具不在更新范围内；脚本不会暂存、提交、安装插件或下载模型。当前官方 Skills/文档的许可或入口结构不满足要求时停止，不能承诺未来每个上游版本无需适配。

更新或预演在 `tmp/upstreams/<时间>/report.tsv` 和 `report.json` 留下前后 commit、文件增删改、引用状态和官方 API 链接可达性；同目录保留候选及旧快照。在线链接的 HTTP 错误记为 `unavailable`，TLS/超时等网络错误记为 `unknown`，在终端和报告里提示，不阻止已经校验完整的本地快照更新。失败会明确报告是否已部分应用，不自动 reset/clean。版本变化后仍需检查官方步骤与 `extend/` 是否冲突，更新成功不代表模型生成效果或业务主流程已验证。

```bash
# 只校验本地快照与引用，不联网
bash scripts/update_upstreams.sh --check
# 下载候选并查看差异，不替换分发文件或移动 submodule HEAD
bash scripts/update_upstreams.sh --dry-run
# 需要更深的同仓库引用时（0–3 层，默认 1）
bash scripts/update_upstreams.sh --reference-depth 2
# 指定版本，适合重现一次已选定的更新
bash scripts/update_upstreams.sh --ref threejs r185 --ref comfy-skills <完整commit>
```

Three.js 文档原样保存到 `skills/blender-threejs/references/threejs/`；`SOURCE.tsv` 是维护清单，记录 revision、commit、文件哈希和引用映射；`SOURCE.json` 从清单生成供 Skill 按需读取，不作为脚本输入。Comfy Skills 原文保存到 `skills/comfyui-workflow/references/upstream/comfy-skills/`，保留 MIT LICENSE、README、全部 `claude-code/commands/*.md` 和范围内引用的资源；不注册其中的云端命令/MCP。本机差异只放 `extend/`。

Archify 完整官方 `archify/` 目录保存在 `skills/archify/references/.upstream/archify/archify/`，原始目录结构、字节内容与许可说明保持不变；清单位于上一级，来源为缓存型 Git 仓库，更新自动发现，无新增 submodule。隐藏的 `.upstream/` 随 Skill 一并分发，对跳过隐藏目录的发现器隔离原始入口；指定公开入口为顶层 `skills/archify/SKILL.md`。包含隐藏目录的递归扫描须另行验收，目录结构检查不代表真实宿主发现或安装通过。运行包内的开发 npm scripts 可能引用未分发的上游开发仓库，只使用 Skill 文档中的运行命令；本仓库适配保留在 `skills/archify/extend/`，不随原文更新覆盖。

**次级引用有明确边界。** 支持 Markdown 链接、引用式链接、HTML/MDX 的 `href`/`src`，按同一个 commit 递归收录允许的同仓库文档和小型图片/JSON 等资源，循环引用去重。单文件上限 4 MiB，每个来源上限 512 文件。缺失的相对链接会阻止更新；跨站链接、超出深度或范围的文件列在 `SOURCE.json`，不假装已经离线收录。源码不靠文档链接自动收录，完整运行包通过目录根显式纳入。复杂 MDX import、动态路由及隐含的类型名称不属于链接解析范围。

Comfy 官方 `Comfy-Org/docs` 文档仓库采用 GPL，按本项目规则只保留在线 API 引用，并检查 `local-api.md` 中 `docs.comfy.org` 链接的可达性，不随插件打包其正文。HTTP 可达不代表内容与当前本机版本一致；现场 `/object_info` 等接口仍是运行能力的依据。

Bruno 官方 skills 与文档通过 `skills/bruno-api-tests/references/official-docs.md` 在线关联，自动进入同一个官方链接检查，不新增来源分支或专用更新器。生成任务按需读取当前原文并核对目标版本；维护时的 HEAD 检查只记录可达性，不代表正文已同步或流程已验证。未经确认允许再分发的上游原文不随插件复制，用户无需额外执行维护命令。

普通 plugin 使用者无需运行这些维护命令。更新与校验统一使用 `update_upstreams.sh`，引用提取和 TSV 到 JSON 输出由同目录 `upstream_text.awk` 完成，不使用 JSON 解析器。清单和 JSON 都会校验，不要直接编辑生成文档。Git 属性固定脚本换行并禁止转换官方原文，避免 Windows autocrlf 破坏哈希。

## 仓库结构与发版

```text
agents.public.json               各宿主共用的名称、版本、作者、仓库与 MCP 默认地址
plugin.json                      Hermes / Agent Plugins v1 整包清单与私有配置表单
mcp.json                         Hermes 随包的 xjb-code HTTP 服务
.claude-plugin/                  Claude、Mira、Magpie 共用的一套插件清单和市场目录
.codex-plugin/                   Codex manifest
.cursor-plugin/                  Cursor manifest / marketplace
.grok-plugin/                    Grok Terminal 市场入口
.agents/plugins/                 Codex marketplace
.mcp.codex.json                  Codex MCP 默认地址
.mcp.claude.json                 Claude 的 xjb-code 地址和 API key，均由用户配置替换
.mcp.cursor.json                 Cursor MCP 变量占位
skills/
  .grok-plugin/plugin.json      Grok Terminal 安装项，注册随包 Skills 与 HTTP MCP
  xjb-coding/                    协同编码与文档断点
  agent-cli/                     编码智能体与宿主 CLI、官方 MCP、随包参考
  cursor-delegation/             Cursor 委派技能；配套检查与一次派发脚本
  bruno-api-tests/               Bruno 官方知识关联、完整集合生成与真实导入验收
  sketch-to-prototype/           草图生成 Web 原型
  planning-prototype/            需求规划原型（两端界面、调用链、check 项）
  blender-threejs/               Blender + Three.js 工作流、脚本与官方参考资料
  comfyui-workflow/              官方 Comfy Skills 原版、本机 extend 和查询/保存脚本
  xjb-extends-jetbrains/         独立 JetBrains IDE 调试、官方知识库引用与跨平台约定
  web-browser-debug/             真浏览器执行层选择（ego-browser 优先）、官方 Skill 引用与检查脚本
  ubuntu-shell-tools/            Ubuntu 运维；获取并沿用 shell_tools 当次 commit
  archify/                       Archify 官方完整运行包、交互图表入口与本仓库适配
vendor/                          固定提交的官方 submodule，供维护者更新和校验资料
scripts/
  claude_worker_bridge.sh        可选 Claude worker 桥接
  sync_public_infos.sh           把 agents.public.json 写入各宿主清单
  update_upstreams.sh            一键更新与校验官方来源、submodule 和次级引用
  upstream_text.awk              文本引用提取与 TSV 到 JSON 输出
git_tag.sh                       改公共 version、调同步、changelog、提交与标签推送
```

先校验改动并提交功能，再在干净的工作区发版：

```bash
bash scripts/update_upstreams.sh --check
./git_tag.sh
```

发版脚本先自动更新引用，上游获取或校验失败即停止，然后同步 plugin 与编码 Skill 版本、生成 changelog 并推送版本标签和 `latest`；GitHub Actions 只校验发布 commit 的固定快照后创建 Release。保留历次 changelog、版本标签和 Release，执行前应核对脚本与工作区状态。

某个上游的新版本暂时无法随包分发时，可用 `./git_tag.sh --ref archify <已验收的完整提交>` 为本次发布选择快照。其他上游照常更新，全部快照仍须通过校验。下次无参数发版会重新检查上游。

## 许可证与依赖边界

本仓库自有代码采用 [BSD-3-Clause](https://github.com/0xdevelop/xjb_coding/blob/latest/LICENSE)。随包引用的 Three.js 文档和 Comfy Skills 原文分别保留 [Three.js MIT](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/blender-threejs/references/threejs/LICENSE) 与 [Comfy Skills MIT](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/comfyui-workflow/references/upstream/comfy-skills/LICENSE)，来源及 commit 见各自的 `SOURCE.json`。

Archify 自有代码保留 [MIT LICENSE](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/references/.upstream/archify/archify/LICENSE)。其品牌图标和嵌入字体分别适用 [第三方说明](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/archify/references/.upstream/archify/archify/THIRD_PARTY_NOTICES.md) 中的各自许可与商标条款（包括部分图标的非商业/相同方式共享条件及字体 OFL），不能将所有素材统一视为 MIT。

以下是用户单独安装的外部工具，不复制、链接其代码或随本仓库打包二进制；本仓库仅提供操作指引及标准接口调用：

| 外部工具 | 官方来源 / 许可证 |
| --- | --- |
| ComfyUI | [Comfy-Org/ComfyUI](https://github.com/Comfy-Org/ComfyUI) · [GPL-3.0](https://github.com/Comfy-Org/ComfyUI/blob/master/LICENSE) |
| comfy-cli | [Comfy-Org/comfy-cli](https://github.com/Comfy-Org/comfy-cli) · [GPL-3.0](https://github.com/Comfy-Org/comfy-cli/blob/main/LICENSE) |
| comfy-mcp | [Comfy-Org/comfy-mcp](https://github.com/Comfy-Org/comfy-mcp) · [AGPL-3.0-or-later 或商业许可](https://github.com/Comfy-Org/comfy-mcp/blob/main/LICENSE) |

外部工具按各自许可证使用。来源声明不替代许可证义务；将来复制、修改或重新分发其代码时，应重新评估许可要求。

新增开源依赖优先 MIT，其次 BSD、Apache-2.0，不引入 GPL/AGPL 库或隐式接入付费服务。Blender 作为外部工具使用，不在 plugin 中分发其 GPL 本体；第三方模型、贴图和扩展分别检查许可证。
