# Mira 宿主

Mira 原名 Mirasim，随应用提供的命令仍叫 `mirasim`。先看 `mirasim version` 和 `mirasim ui-cli --help`。macOS 的常见入口是 `~/.mirasim/bin/mirasim`。需要某个正式桌面实例时，指定它实际监听的端口。安装版通常使用 4970，端口已占用时按该实例登记的端口调整。无参行为受发起会话的环境影响，在普通终端还可能拉起临时实例。[官方 CLI 与实例选择](https://mira.pro/docs/zh/cli) · [命令与端口参考](https://mira.pro/docs/zh/reference)

以下示例以已确认的桌面端口 4970 为例。使用现有项目的实际路径替换 `<目录>`。

| 想确认什么 | 命令 |
| --- | --- |
| 当前宿主和已安装智能体 | `mirasim ui-cli --port 4970 state`、`mirasim ui-cli --port 4970 agents` |
| 指定工作区的既有会话 | `mirasim ui-cli --port 4970 sessions --cwd <目录> --limit 10` |
| 安装到目标作用域的 Skill | `mirasim ui-cli --port 4970 skill list --cwd <目录>` |
| 自定义 MCP、市场连接器 | `mirasim ui-cli --port 4970 mcp list --cwd <目录>`、`mirasim ui-cli --port 4970 connectors list` |
| 对已启用的自定义服务做握手 | `mirasim ui-cli --port 4970 mcp health --name <名称> --cwd <目录>` |

**本机内置 MCP。** Mira 为自己启动的智能体提供回环 `mirasim` MCP 服务，凭据随启动绑定。当前会话若公布同名工具，使用 `list` 查宿主操作、`describe` 查字段，按实际任务和身份使用已授权的操作。详细契约见桌面应用随附的 `mirasim-operate` 第 1.1 节。查命令与插件无需启用 Computer Use。[Mira 官方 CLI 与宿主协议](https://mira.pro/docs/zh/cli)

**Git 插件更新。** 用 `listPlugins` 和 `listProjectPlugins` 核对来源、启用范围和固定项。获准更新时，先对指定市场调用 `refreshPluginMarket`，确认源提交，再对 Mira 管理的目标插件调用 `updatePlugin`。回读安装路径、版本和目标引擎的 Skill 链接。市场版本为空时用实际提交对照包内版本。刷新市场不等于更新已安装包，固定引用和其他宿主管理的安装保持原样。Mira 给引擎建立的 Skill 链接也可能出现在独立终端，用实际路径区分同名来源。

**接入其他 MCP。** 先核对会话已启用的原生连接。Mira 的个人 `xjb-code` 可以按用户选择的项目和引擎范围共享。只使用原生连接时无需新增 Mira 全局项。桌面 4970 端口是 Mira 控制接口，`xjb_code` 使用对应服务的地址。[官方 Skills、插件与 MCP 手册](https://mira.pro/docs/zh/skills-tools)

用 `listMcp` 的 `origin`、`managed`、`plugin` 和 `scope` 区分个人、插件与引擎原生项。只输出来源和状态。若 `xjb-code-xjb-coding` 来自插件且仍带 `${user_config.mcp_url}`，跳过该模板。需要共享时只在 Mira 的个人 `xjb-code` 填写，保留各引擎原生连接。用目标会话的身份检查和原项目读取结果验收。

本页为可离线阅读的操作索引。产品发布的详细指南另可在已安装宿主的 `mirasim-guide` Skill 读取。本次核对的官方文档入口没有指向带可再分发许可的 Git 文档仓，版本细节以本机 CLI 帮助和官网为准。[官方文档目录](https://mira.pro/llms.txt)
