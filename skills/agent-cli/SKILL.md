---
name: agent-cli
description: 按产品和执行位置查编码智能体及其宿主的官方 CLI、插件和 MCP 用法。适合核对命令、续接指定会话、查看已启用的服务或排查接线问题，覆盖 Codex、Claude Code、Claude Cage、Grok Build（原 Cursor）、Hermes、Orca、Mira 与 Magpie。
---

# 编码智能体与宿主 CLI

先确定要操作的机器、工作目录、智能体和宿主。一台机器可能同时有独立 CLI、桌面应用自带的 CLI 和远程会话。已有会话优先使用其实际工具清单和原项目、会话 ID。需要查命令时，用已发现的可执行文件查看版本和对应子命令的帮助。示例里的提示词或启动命令供用户要求执行该项工作时使用。

| 编码智能体 | 按需查阅 |
| --- | --- |
| Codex | [非交互执行、恢复会话、MCP 客户端和旧服务端迁移](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/agents/codex-official.md) |
| Claude Code | [交互命令、项目插件与本地 stdio MCP 服务](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/agents/claude-code-official.md) |
| Grok Build（原 Cursor） | [桌面插件、云端 Agent、终端与 ACP](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/agents/grok-build-official.md) |
| Hermes Agent | [profile、会话、原生插件、MCP 客户端和可选服务端](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/agents/hermes-official.md) |

| 桌面宿主 | 按需查阅 |
| --- | --- |
| Claude Cage | [环境内 Claude Code 的插件、跨账号共享和 MCP 连接](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/agents/claude-code-official.md#claude-cage) |
| Orca | [当前 host、worktree、终端、插件贡献的 MCP](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/hosts/orca-official.md) |
| Mira（Mirasim） | [在指定桌面实例查看会话、插件、连接器与 MCP](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/agent-cli/references/hosts/mira-official.md) |
| Magpie | [资源库插件的安装、迁移和项目分发范围](https://github.com/0xdevelop/xjb_coding/blob/latest/docs/installation.md#magpie)。分别用 `magpie library plugin help` 和 `magpie library project help` 核对当前版本的命令。 |

查阅随包收录的产品时，在本机 `references/upstream/agents/<产品标识>/` 或 `references/upstream/hosts/<产品标识>/` 打开 `SOURCE.json`，按 `roots` 读取同目录中的官方入门、CLI 与 MCP 文档。只有在线资料的产品按上表的官方链接查阅。操作宿主时仍以当前安装版本支持的命令和插件清单为准。

随包的只是节选。查其他页面，或核对另一个版本时，用下面的命令取完整文档。下面命令里的尖括号换成这份 SKILL.md 所在目录的绝对路径，不是项目目录。Windows 用 Git Bash：

```bash
sh "<这份 SKILL.md 所在的技能目录>/scripts/docs.sh" hermes cli-commands
```

来源有 `hermes`、`orca`、`grok`、`claude-plugins`。`hermes` 和 `orca` 可以在最后写上实际安装的版本，例如 `docs.sh hermes cli-commands 1.1.2`。另两个没有版本标签，只有随插件固定的提交，要用本机的 `--help` 核对。命令参数一律以本机子命令帮助为准。可以一次写多个页面名。输出被截断时按开头的路径续读，命令报错时告诉用户没有读到哪份资料。

## 选择执行位置

查询、配置或续接指定宿主时使用本 Skill。已授权交给 Grok Build 的独立任务按 [grok-delegation](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/grok-delegation/SKILL.md) 执行。确需操作宿主窗口时按 [computer-use](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/computer-use/SKILL.md) 核对目标。仅询问命令或连接状态时不创建会话、不派发任务。

先分清操作对象。要查当前会话能用什么，就看本会话实际暴露的工具。要修改特定宿主的插件、连接或会话，就用该宿主的原生入口。桌面、终端、远程执行器和云端即使同名，也要分别核对登录与安装范围。宿主能完成一次操作时直接复用，只有项目需要自行运行该能力时才检查项目依赖。

1. 先读随包 `skills/xjb-coding/SKILL.md` 的[数据与隐私边界](https://github.com/0xdevelop/xjb_coding/blob/latest/skills/xjb-coding/SKILL.md#数据与隐私边界)，核对仓库访问、连接器和凭证的使用范围。再看当前宿主已启用的工具，分开核对宿主、执行引擎、工作区和连接来源。
2. 在实际执行端核对 CLI、已注册的 stdio 服务或用户配置的 HTTP 地址。`127.0.0.1` 指向该执行环境，可能连到调试进程。同名 MCP 表现不一致时，逐端核对生效来源、地址和 `initialize` 返回的 `result.serverInfo.version`。服务版本不可见时记为未知，不用插件版本推断，也不自动改连或重启。
3. 厂商云上的 Docs MCP 或管理服务是可选项。仅在上述范围内使用已配置、已启用且与任务相符的服务。没有配置时，先读随包参考或已有 CLI 的帮助。插件文档里的示例不会启动 CLI、开通云端或授权连接器。
4. 按目标会话实际允许的工具验证身份和业务结果。区分配置缺失、连接失败、工具未准入、身份未验证、认证失败和业务拒绝。握手、公开探针及其他连接的成功都不能证明该连接通过认证。没有新证据就停止重复试验，说明卡在哪一步。

## 各宿主的加载验收

验收安装或跨宿主加载时，只对本次涉及的每个实际运行组合单独记一行，例如「Mira / Grok」「Mira / Codex」「独立 Grok CLI」。保留工作目录、引擎版本、插件实际加载版本、Skill 路径，以及下面各项的结果。

| 项目 | 核对方法 |
| --- | --- |
| 安装来源与版本 | Codex 用 `codex plugin list`，Claude Code 用 `claude plugin list`，Hermes 在目标 profile 用 `hermes plugins list`。Grok Build 桌面在 **Customize** 检查安装范围，托管云端在目标会话核对实际加载的 Skill，终端按版本用 `grok plugin details xjb-coding`。记录版本或固定提交。 |
| 工作区与引擎 | Orca 在选定 host 查询 `orca plugin list --json`、`orca mcp list --json`，确认投放的工作区与智能体。Mira 在当前实例用 `listPlugins`、`listProjectPlugins` 核对，再到该项目的引擎会话查看实际公开的工具。 |
| Skill 加载 | 在目标会话读取被测 `SKILL.md`。同名时核对实际来源、链接最终路径、提交与调用标识，按用户指定或已验证的来源选一份。核对更新要分别看上游、市场缓存、已安装包和新会话。仅凭缓存或一次升级不推断以后会自动更新或保留配置。 |
| 私有服务 | 用该会话提供的 `xjb-code` 调 `auth.jwt_token.check`，核对账号，再读取目标项目或原会话断点。记录实际返回及身份来源。发现工具、回环监听、其他引擎的成功结果，各自单列。 |
| 离线续做 | 仅在服务不可用时沿用原离线进度，恢复后接回原任务和断点。认证失败或权限拒绝时暂停受影响的写入，不能借其他凭证或另建账本。 |

对共用 Agent Skills 目录的其他工具，先查实际发现结果。例如 OpenCode 2.4 的 `opencode api skill.list` 可列出技能名称与实际来源路径，即使它自己的 `skills` 目录里没有这个包。

## 官方资料与新增来源

阅读本页仓库链接时，在当前安装的 Skill 中解析 `skills/agent-cli/` 后面的相对路径。获准再分发的原文收录于 `references/upstream/agents/<id>/` 和 `references/upstream/hosts/<id>/`。每个来源的 `SOURCE.json` 记录官方仓库、固定提交、原始路径、SHA-256 及链接的收录情况。`files` 只列随包文件。缺工具时说明用途和官方下载入口，用户不下载就复用已有获准入口，不能把某个 CLI 缺失判成整个宿主不可用。

维护者核实官方仓库、文档许可和引用文件后，从框架源码根目录运行下面一条命令。下面以 Orca 为可复用的实际示例。依次替换分类（`agents` 或 `hosts`）、产品标识、官方仓库、文档及许可声明路径。若官方仓仅公开手册的一部分，可在文档路径前加 `--scope-dir 公开手册目录`，仍会核验该目录内的引用。修改后的 `.gitmodules`、gitlink 和生成目录一起评审交付。新增有专门命令或作用域的产品时，可在对应分类下写一页用法。

```bash
bash skills/agent-cli/scripts/add-source.sh hosts orca https://github.com/stablyai/orca.git --scope-dir docs docs/site/content/docs/cli/overview.mdx docs/reference/plugin-authoring.md
```

登记中断后可重跑原命令。Git 已登记、文档尚未生成时会恢复登记的提交。已有完整快照时重跑会检查该来源的最新版本。

日常发版由 `git_tag.sh` 调用仓库的上游更新器统一刷新原文。维护者用 `bash scripts/update_upstreams.sh --check` 离线核验固定版本。仅发布在官网、未找到可再分发 Git 来源的资料以自写操作索引及官方链接留存。
