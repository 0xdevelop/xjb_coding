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

**接入其他 MCP。** `xjb-code` 的个人连接默认在 Mira 的智能体之间共享。先区分 `stdio` 子进程、本机或局域网 URL、远端模式，再从目标会话检查工具。用户可以主动限定某个连接的适用范围。桌面 4970 端口是 Mira 控制接口，xjb_code 使用个人连接的服务地址。[官方 Skills、插件与 MCP 手册](https://mira.pro/docs/zh/skills-tools)

本页为可离线阅读的操作索引。产品发布的详细指南另可在已安装宿主的 `mirasim-guide` Skill 读取。本次核对的官方文档入口没有指向带可再分发许可的 Git 文档仓，版本细节以本机 CLI 帮助和官网为准。[官方文档目录](https://mira.pro/llms.txt)
